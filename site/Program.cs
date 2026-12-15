// Program.cs: the starting point of the new lundqwist.se.
//
// One small ASP.NET Core app does three jobs:
//   1. /api/...   JSON for the React app, read from MariaDB with EF Core
//   2. /v1/...    passed on to the first version of the site (../v1), which
//                 runs as its own app on another port
//   3. the rest   the built React app in wwwroot (see client/)

using Lundqwist.Site.Data;
using Lundqwist.Site.Models;
using Lundqwist.Site.Services;
using System.Xml.Linq;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.EntityFrameworkCore;
using Yarp.ReverseProxy.Configuration;
using Yarp.ReverseProxy.Transforms;

var builder = WebApplication.CreateBuilder(args);

// ── Services ────────────────────────────────────────────────────────────────

// On the NAS, DSM's reverse proxy handles HTTPS and passes requests on over
// plain http. These headers tell us the visitor's real address and that they
// used HTTPS. Only a proxy on the same machine is trusted (the default).
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
});

// The database: the same MariaDB database as v1. This site keeps its own
// list of applied migrations, so the two sites never mix theirs up.
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<SiteDbContext>(options =>
    options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString),
        mysql => mysql.MigrationsHistoryTable("__EFMigrationsHistory_Site")));

builder.Services.AddSingleton<MarkdownRenderer>();

// HTTPS: browsers are told to use only HTTPS for a year (HSTS), and a plain
// http request gets a permanent redirect (308) to the same https address.
// The https port (443) comes from ASPNETCORE_HTTPS_PORT in docker-compose.yml.
builder.Services.AddHsts(options => options.MaxAge = TimeSpan.FromDays(365));
builder.Services.AddHttpsRedirection(options => options.RedirectStatusCode = StatusCodes.Status308PermanentRedirect);

// Pages, scripts, styles, JSON and SVG are sent compressed (Brotli or gzip)
// when the browser accepts it. DSM's proxy passes them on as they are.
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
    options.MimeTypes = ResponseCompressionDefaults.MimeTypes.Concat(["image/svg+xml"]);
});

// The Status page (/status): counters, the job that saves page views once a
// minute, and the checks that ask the database and v1 if they answer
builder.Services.AddSingleton<SiteStatistics>();
builder.Services.AddHostedService<StatisticsFlusher>();
builder.Services.AddSingleton<StatusService>();
builder.Services.AddHttpClient("status", client => client.Timeout = TimeSpan.FromSeconds(5))
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });

// The first version of the site. Requests are passed on to it with YARP
// ("Yet Another Reverse Proxy", Microsoft's proxy library).
//   /v1/...        sent as it is; v1 knows it lives under /v1 (its PathBase)
//   /media/...     images uploaded in v1's admin; texts link to them like this
//   /showcase/...  v1's showcase folder; same reason
//
// Let's Encrypt's checks for DSM's certificates (/.well-known/acme-challenge/...):
// DSM's reverse proxy sends port 80 here too, so they are passed back to DSM's
// own web server on port 80, which answers them from /var/lib/letsencrypt. They
// are let through before the HTTPS and www redirects below. The Host header
// becomes 127.0.0.1, so DSM's default server answers instead of this proxy rule.
var v1Address = builder.Configuration["V1:Address"] ?? "http://127.0.0.1:8091";
var bacchusAddress = builder.Configuration["Bacchus:Address"] ?? "http://127.0.0.1:8092";
var dsmHttpAddress = builder.Configuration["Acme:Address"] ?? "http://127.0.0.1:80";
builder.Services.AddReverseProxy().LoadFromMemory(
    routes:
    [
        new RouteConfig { RouteId = "v1", ClusterId = "v1", Match = new RouteMatch { Path = "/v1/{**rest}" } }
            .WithTransformUseOriginalHostHeader(),
        new RouteConfig { RouteId = "v1-media", ClusterId = "v1", Match = new RouteMatch { Path = "/media/{**rest}" } }
            .WithTransformPathPrefix("/v1").WithTransformUseOriginalHostHeader(),
        new RouteConfig { RouteId = "v1-showcase", ClusterId = "v1", Match = new RouteMatch { Path = "/showcase/{**rest}" } }
            .WithTransformPathPrefix("/v1").WithTransformUseOriginalHostHeader(),
        // Bacchus Shipping (school project, own container). It knows it lives under /bacchusshipping (PathBase).
        new RouteConfig { RouteId = "bacchusshipping", ClusterId = "bacchusshipping", Match = new RouteMatch { Path = "/bacchusshipping/{**rest}" } }
            .WithTransformUseOriginalHostHeader(),
        new RouteConfig { RouteId = "bacchusshipping-root", ClusterId = "bacchusshipping", Match = new RouteMatch { Path = "/bacchusshipping" } }
            .WithTransformUseOriginalHostHeader(),
        new RouteConfig { RouteId = "acme", ClusterId = "dsm-http", Match = new RouteMatch { Path = "/.well-known/acme-challenge/{**rest}" } },
    ],
    clusters:
    [
        new ClusterConfig
        {
            ClusterId = "dsm-http",
            Destinations = new Dictionary<string, DestinationConfig>
            {
                ["dsm"] = new() { Address = dsmHttpAddress },
            },
        },
        new ClusterConfig
        {
            ClusterId = "bacchusshipping",
            Destinations = new Dictionary<string, DestinationConfig>
            {
                ["bacchusshipping"] = new() { Address = bacchusAddress },
            },
        },
        new ClusterConfig
        {
            ClusterId = "v1",
            Destinations = new Dictionary<string, DestinationConfig>
            {
                ["v1"] = new() { Address = v1Address },
            },
        },
    ]);

var app = builder.Build();

// ── Database: apply new migrations and insert the first portfolio items ─────
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<SiteDbContext>();
    db.Database.Migrate();
    await SeedData.EnsureSeededAsync(db);
}

// ── Middleware: the steps every request passes through, in this order ───────
app.UseForwardedHeaders();

// Times every request and counts page views for the Status page. Early, so it
// also sees pages served as files and those passed on to v1.
app.UseMiddleware<StatisticsMiddleware>();

// www.lundqwist.se -> lundqwist.se (Services/SecurityHeaders.cs), and plain
// http -> https. Not for Let's Encrypt's checks, which must be answered on
// port 80 as they are (the "acme" route above).
app.UseWhen(
    ctx => !ctx.Request.Path.StartsWithSegments("/.well-known/acme-challenge"),
    branch =>
    {
        branch.UseMiddleware<CanonicalHostMiddleware>();
        if (!app.Environment.IsDevelopment())
        {
            branch.UseHsts();   // tell browsers to always use HTTPS
        }
        branch.UseHttpsRedirection();
    });

// nosniff, frame and referrer rules, CSP (Services/SecurityHeaders.cs)
app.UseMiddleware<SecurityHeadersMiddleware>();

// Compression, except in v1's admin area: its pages hold the login and form
// tokens, and compressing secrets next to text an attacker can influence is
// what the BREACH attack needs.
app.UseWhen(
    ctx => !ctx.Request.Path.StartsWithSegments("/v1/Admin", StringComparison.OrdinalIgnoreCase),
    branch => branch.UseResponseCompression());

// urworld.lundqwist.se: the Urworld pages, and old /urworld links sent there
// (Services/UrworldSite.cs)
app.UseMiddleware<UrworldSiteMiddleware>();

// A page of the React app gets its pre-rendered HTML file (Services/SitePages.cs)
app.UseMiddleware<SitePagesMiddleware>();

// The React app's files. Vite puts a fingerprint in every file name under
// /assets, so those can be cached for a long time; index.html must always be
// fetched fresh, because it names the current files.
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        var path = ctx.Context.Request.Path.Value ?? "";
        ctx.Context.Response.Headers.CacheControl = path.StartsWith("/assets/")
            ? "public, max-age=31536000, immutable"
            : "no-cache";
    },
});

// Routing comes after the files. Without this call ASP.NET puts routing first,
// the React fallback below then claims every address without a dot, and
// UseDefaultFiles and UseStaticFiles skip those, so plain pages such as the
// Urworld ones would get the React app instead.
app.UseRouting();

// ── API ─────────────────────────────────────────────────────────────────────

// The list on the Portfolio page
app.MapGet("/api/portfolio", async (SiteDbContext db) =>
    await db.PortfolioItems
        .OrderByDescending(p => p.Date).ThenByDescending(p => p.SortOrder).ThenBy(p => p.Title)
        .Select(p => new { p.Slug, p.Title, p.Summary, p.ImageUrl, p.Status })
        .ToListAsync());

// One item's own page
app.MapGet("/api/portfolio/{slug}", async (string slug, SiteDbContext db, MarkdownRenderer markdown, IWebHostEnvironment env) =>
{
    var item = await db.PortfolioItems.FirstOrDefaultAsync(p => p.Slug == slug);
    if (item is null) return Results.NotFound();

    // The longer text: the Body column if it has been written, otherwise the
    // Markdown file Content/portfolio/{slug}.md (which started as a copy of
    // the project's README on GitHub). The slug comes from the database row
    // found above, not straight from the address.
    var body = item.Body;
    if (string.IsNullOrWhiteSpace(body))
    {
        var file = Path.Combine(env.ContentRootPath, "Content", "portfolio", item.Slug + ".md");
        if (File.Exists(file)) body = await File.ReadAllTextAsync(file);
    }

    return Results.Ok(new
    {
        item.Slug,
        item.Title,
        item.Summary,
        item.ImageUrl,
        item.Status,
        BodyHtml = markdown.Render(body),
        item.GitHubUrl,
        item.CurseForgeUrl,
        item.LinkUrl,
        item.LinkLabel,
    });
});

// The About page: the text is the one edited on /v1/Admin/About, and the CVs
// are the PDFs v1 builds from the CV in the database.
app.MapGet("/api/about", async (SiteDbContext db, MarkdownRenderer markdown) =>
{
    var page = await db.PageContents.FirstOrDefaultAsync(p => p.Key == PageContent.AboutKey);

    return new
    {
        Title = string.IsNullOrWhiteSpace(page?.Title) ? "About me" : page.Title,
        BodyHtml = markdown.Render(page?.Body),
        CvLinks = new[]
        {
            new { Label = "CV in English", Url = "/v1/CV/Pdf?lang=en" },
            new { Label = "CV på svenska", Url = "/v1/CV/Pdf?lang=sv" },
        },
    };
});

// The Status page: whether each part answers, version, uptime, content and
// page views. Kept for 30 seconds (see StatusService); never cached by browsers.
app.MapGet("/api/status", async (StatusService status, HttpContext http) =>
{
    http.Response.Headers.CacheControl = "no-store";
    return Results.Ok(await status.GetAsync());
});

// An /api address that doesn't exist is a plain 404, not the React app
app.Map("/api/{**rest}", () => Results.NotFound());

// ── For search engines ──────────────────────────────────────────────────────

// Every page, the portfolio items included, with the date it last changed
// (robots.txt points here)
app.MapGet("/sitemap.xml", async (SiteDbContext db, IWebHostEnvironment env) =>
{
    XNamespace ns = "http://www.sitemaps.org/schemas/sitemap/0.9";
    var slugs = await db.PortfolioItems.OrderBy(p => p.Slug).Select(p => p.Slug).ToListAsync();
    var paths = SitePages.Paths.Where(p => !SitePages.NotInSitemap.Contains(p))
        .Concat(slugs.Select(slug => $"/portfolio/{slug}"));

    // The About text is edited in v1's admin, so its date comes from the database
    var dates = await SitePages.ReadLastModifiedAsync(env);
    var aboutUpdated = await db.PageContents.Where(p => p.Key == PageContent.AboutKey)
        .Select(p => (DateTime?)p.UpdatedAt).FirstOrDefaultAsync();
    if (aboutUpdated?.ToString("yyyy-MM-dd") is { } about &&
        string.CompareOrdinal(about, dates.GetValueOrDefault("/about")) > 0)
        dates["/about"] = about;

    var xml = new XDocument(new XDeclaration("1.0", "utf-8", null),
        new XElement(ns + "urlset", paths.Select(p => new XElement(ns + "url",
            new XElement(ns + "loc", SitePages.Origin + p),
            dates.TryGetValue(p, out var date) ? new XElement(ns + "lastmod", date) : null))));
    return Results.Text(xml.Declaration + "\n" + xml.Root, "application/xml; charset=utf-8");
});

// ── Old addresses ───────────────────────────────────────────────────────────
// Links to the first version that are already out there (the CV PDF in job
// applications, bookmarks) are sent on to their new home under /v1.
foreach (var section in new[] { "CV", "Stories", "Gaming", "Admin" })
{
    app.MapGet($"/{section}/{{**rest}}", (HttpContext http) =>
        Results.Redirect("/v1" + http.Request.Path + http.Request.QueryString));
}

// The WoW characters site (/wowcharacters/...) is archived and on hold since
// 2026-12-14: its links go to its portfolio page. A temporary redirect, since
// it may come back.
app.MapGet("/wowcharacters/{**rest}", () => Results.Redirect("/portfolio/wow-characters"));

app.MapReverseProxy();

// Nothing answered this address: a real 404, with the site's "Page not found"
// page (the React app's own pages were already served by SitePagesMiddleware)
app.MapFallback(SitePages.WriteNotFoundAsync);

app.Run();
