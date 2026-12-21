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
//
// Let's Encrypt's checks for DSM's certificates (/.well-known/acme-challenge/...):
// DSM's reverse proxy sends port 80 here too, so they are passed back to DSM's
// own web server on port 80, which answers them from /var/lib/letsencrypt. They
// are let through before the HTTPS and www redirects below. The Host header
// becomes 127.0.0.1, so DSM's default server answers instead of this proxy rule.
var v1Address = builder.Configuration["V1:Address"] ?? "http://127.0.0.1:8091";
var dsmHttpAddress = builder.Configuration["Acme:Address"] ?? "http://127.0.0.1:80";
builder.Services.AddReverseProxy().LoadFromMemory(
    routes:
    [
        new RouteConfig { RouteId = "v1", ClusterId = "v1", Match = new RouteMatch { Path = "/v1/{**rest}" } }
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

// ── The showcase folder: files and small websites at /showcase ──────────────
// A folder on the NAS (/volume1/docker/personalsite/showcase, which deploys
// never touch) mounted into the container. Examples:
//   showcase/files/Bjarne_Lundqwist_CV_EN.pdf -> /showcase/files/Bjarne_Lundqwist_CV_EN.pdf
//   showcase/sites/hello/index.html           -> /showcase/sites/hello/
// "Showcase:Path" is set in docker-compose.yml; empty (e.g. when running
// locally) means this step is skipped.
var showcasePath = builder.Configuration["Showcase:Path"];
if (!string.IsNullOrWhiteSpace(showcasePath) && Directory.Exists(showcasePath))
{
    var showcaseFiles = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(showcasePath);

    // Folder addresses like /showcase/sites/hello/ show that folder's index.html
    app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = showcaseFiles, RequestPath = "/showcase" });

    // "sandbox" makes the browser treat the showcase's HTML pages as a separate,
    // anonymous site, so their scripts can't act as part of lundqwist.se (those
    // pages can't use cookies or localStorage). Set Showcase__Sandbox=false to
    // allow it, but only for sites whose code is fully trusted.
    var sandbox = builder.Configuration.GetValue("Showcase:Sandbox", true);
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = showcaseFiles,
        RequestPath = "/showcase",
        OnPrepareResponse = ctx =>
        {
            ctx.Context.Response.Headers.XContentTypeOptions = "nosniff";
            var ext = Path.GetExtension(ctx.File.Name).ToLowerInvariant();
            if (sandbox && ext is ".html" or ".htm")
            {
                ctx.Context.Response.Headers.ContentSecurityPolicy =
                    "sandbox allow-scripts allow-forms allow-popups allow-modals allow-downloads";
            }
        },
    });
}

// Routing comes after the files. Without this call ASP.NET puts routing first,
// the React fallback below then claims every address without a dot, and
// UseDefaultFiles and UseStaticFiles skip those, so plain pages such as the
// Urworld ones would get the React app instead.
app.UseRouting();

// ── Uploaded images ─────────────────────────────────────────────────────────
// The images in the MediaImages table (uploaded earlier through v1's admin; the
// About text links to them). /media/12 is the full image, /media/12/thumb its
// thumbnail. An uploaded image never changes (a new upload gets a new id), so
// browsers may keep it for a year.
app.MapGet("/media/{id:int}", async (int id, SiteDbContext db, HttpContext http) =>
{
    var image = await db.MediaImages.AsNoTracking().Where(m => m.Id == id)
        .Select(m => new { m.Data, m.ContentType }).FirstOrDefaultAsync();
    return image is null ? Results.NotFound() : CachedImage(http, image.Data, image.ContentType);
});

app.MapGet("/media/{id:int}/thumb", async (int id, SiteDbContext db, HttpContext http) =>
{
    var image = await db.MediaImages.AsNoTracking().Where(m => m.Id == id)
        .Select(m => new { m.ThumbData, m.ThumbContentType }).FirstOrDefaultAsync();
    return image is null ? Results.NotFound() : CachedImage(http, image.ThumbData, image.ThumbContentType);
});

static IResult CachedImage(HttpContext http, byte[] data, string contentType)
{
    http.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
    http.Response.Headers.XContentTypeOptions = "nosniff";
    return Results.File(data, contentType);
}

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

// The About page: the text is the Markdown file Content/about.md, and the CVs
// are PDF files in the showcase folder on the NAS (kept out of git, since they
// hold my phone number).
const string CvEnUrl = "/showcase/files/Bjarne_Lundqwist_CV_EN.pdf";
const string CvSvUrl = "/showcase/files/Bjarne_Lundqwist_CV_SV.pdf";
app.MapGet("/api/about", async (MarkdownRenderer markdown, IWebHostEnvironment env) =>
{
    var file = Path.Combine(env.ContentRootPath, "Content", "about.md");
    var body = File.Exists(file) ? await File.ReadAllTextAsync(file) : null;

    return new
    {
        Title = "Short text about me",
        BodyHtml = markdown.Render(body),
        CvLinks = new[]
        {
            new { Label = "CV in English", Url = CvEnUrl },
            new { Label = "CV på svenska", Url = CvSvUrl },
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

    var dates = await SitePages.ReadLastModifiedAsync(env);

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

// The Bacchus Shipping demo (/bacchusshipping/...) was taken offline on
// 2026-12-17: its links go to its portfolio page, in the same way.
app.MapGet("/bacchusshipping/{**rest}", () => Results.Redirect("/portfolio/bacchus-shipping"));

app.MapReverseProxy();

// Nothing answered this address: a real 404, with the site's "Page not found"
// page (the React app's own pages were already served by SitePagesMiddleware)
app.MapFallback(SitePages.WriteNotFoundAsync);

app.Run();
