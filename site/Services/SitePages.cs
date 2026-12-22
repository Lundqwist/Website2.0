using System.Text.Json;
using System.Text.RegularExpressions;
using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;

namespace Lundqwist.Site.Services;

// The pages of the React app, and how they are served.
//
// "npm run build" pre-renders every page into plain HTML (client/scripts/
// prerender.mjs), so search engines and visitors without JavaScript get the
// text, headings and meta tags straight away; React then takes over in the
// browser. The files are:
//
//   wwwroot/index.html               the home page (served for /)
//   wwwroot/_pages/<path>.html       every other page, e.g. _pages/portfolio/urworld.html
//   wwwroot/_pages/_shell.html       the empty app, for a page with no file yet
//                                    (a portfolio item added after the last deploy)
//   wwwroot/_pages/404.html          the "Page not found" page
//   wwwroot/_pages/lastmod.json      when each page last changed, for sitemap.xml
//
// A known page gets its file with status 200; anything else that no other
// part of the site answers gets 404.html with status 404 (Program.cs, MapFallback).
public static partial class SitePages
{
    public const string Origin = "https://lundqwist.se";
    private const string Folder = "/_pages";

    // Every page in client/src/routes.jsx except the portfolio items, which
    // come from the database. A new React page goes here too: it is then served
    // with 200, counted on the Status page and listed in sitemap.xml.
    public static readonly string[] Paths =
    [
        "/", "/portfolio", "/projects", "/projects/lunarmods", "/projects/lunar-journal",
        "/projects/ai-workbench", "/storymaker/privacy", "/about", "/status",
        "/lunalounge/privacy", "/lunalounge/integritet",
        "/privacy", "/sv/integritet",
    ];

    private static readonly HashSet<string> PathSet = [.. Paths];

    // Pages left out of sitemap.xml: the status page changes every minute and
    // says nothing about me
    public static readonly HashSet<string> NotInSitemap = ["/status"];

    // When each page last changed ("/about" -> "2026-12-15"), written by the
    // build (client/scripts/prerender.mjs). Empty if the file isn't there.
    public static async Task<Dictionary<string, string>> ReadLastModifiedAsync(IWebHostEnvironment env)
    {
        var file = env.WebRootFileProvider.GetFileInfo(Folder + "/lastmod.json");
        if (!file.Exists) return [];
        await using var stream = file.CreateReadStream();
        return await JsonSerializer.DeserializeAsync<Dictionary<string, string>>(stream) ?? [];
    }

    [GeneratedRegex("^/portfolio/([a-z0-9-]{1,80})$")]
    public static partial Regex PortfolioItemPath();

    // "/Portfolio/" -> "/portfolio"
    public static string Normalize(string? path)
    {
        path = (path ?? "/").ToLowerInvariant();
        return path.Length > 1 ? path.TrimEnd('/') : path;
    }

    public static bool IsKnownPage(string normalizedPath) => PathSet.Contains(normalizedPath);

    // Sends the 404 page with status 404
    public static async Task WriteNotFoundAsync(HttpContext context)
    {
        var response = context.Response;
        response.StatusCode = StatusCodes.Status404NotFound;
        var request = context.Request;
        if (!HttpMethods.IsGet(request.Method) && !HttpMethods.IsHead(request.Method)) return;

        var file = context.RequestServices.GetRequiredService<IWebHostEnvironment>()
            .WebRootFileProvider.GetFileInfo(Folder + "/404.html");
        if (!file.Exists) return;
        response.ContentType = "text/html; charset=utf-8";
        response.Headers.CacheControl = "no-cache";
        if (HttpMethods.IsHead(request.Method))
        {
            response.ContentLength = file.Length;
            return;
        }
        await response.SendFileAsync(file);
    }
}

// Points the address of a known page at its pre-rendered file, which the
// static-file middleware further on then sends (with ETag and 304 like any file).
public class SitePagesMiddleware(RequestDelegate next, IWebHostEnvironment env)
{
    private readonly IFileProvider _files = env.WebRootFileProvider;

    public async Task InvokeAsync(HttpContext context)
    {
        var request = context.Request;
        var raw = request.Path.Value ?? "/";

        // The files are only reached through their page's own address
        if (raw.StartsWith("/_pages", StringComparison.OrdinalIgnoreCase))
        {
            await SitePages.WriteNotFoundAsync(context);
            return;
        }

        if (HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method))
        {
            var path = SitePages.Normalize(raw);
            // "/" is wwwroot/index.html, served by UseDefaultFiles
            if (path != "/" && await IsPageAsync(context, path))
            {
                var file = $"/_pages{path}.html";
                request.Path = _files.GetFileInfo(file).Exists ? file : "/_pages/_shell.html";
            }
        }

        await next(context);
    }

    private static async Task<bool> IsPageAsync(HttpContext context, string path)
    {
        if (SitePages.IsKnownPage(path)) return true;
        var match = SitePages.PortfolioItemPath().Match(path);
        if (!match.Success) return false;
        var db = context.RequestServices.GetRequiredService<SiteDbContext>();
        var slug = match.Groups[1].Value;
        return await db.PortfolioItems.AnyAsync(p => p.Slug == slug);
    }
}
