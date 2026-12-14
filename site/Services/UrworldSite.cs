using Microsoft.Extensions.FileProviders;

namespace Lundqwist.Site.Services;

// The Urworld pages (https://urworld.lundqwist.se) are plain files in
// wwwroot/urworld, made by tools/urworld/build.mjs. DSM's reverse proxy sends
// that host here like lundqwist.se, keeping the Host header, so:
//
//   urworld.lundqwist.se/<path>   serves wwwroot/urworld/<path> (folders get
//                                 their index.html), and a 404 page for
//                                 anything else; never the main site
//   lundqwist.se/urworld/<path>   301 to urworld.lundqwist.se/<path>, for the
//                                 links made while it lived there
//
// urworld.localhost is accepted too, for trying it on this PC
// (http://urworld.localhost:5080/). Setting: Urworld:Host
public class UrworldSiteMiddleware(RequestDelegate next, IConfiguration config, IWebHostEnvironment env)
{
    private const string Folder = "/urworld";
    private readonly string _host = config["Urworld:Host"] ?? "urworld.lundqwist.se";
    private readonly IFileProvider _files = env.WebRootFileProvider;

    public async Task InvokeAsync(HttpContext context)
    {
        var request = context.Request;
        var path = request.Path.Value ?? "/";
        var host = request.Host.Host;

        if (host.Equals(_host, StringComparison.OrdinalIgnoreCase)
            || host.Equals("urworld.localhost", StringComparison.OrdinalIgnoreCase))
        {
            await ServeUrworld(context, path);
            return;
        }

        if (path.Equals(Folder, StringComparison.OrdinalIgnoreCase)
            || path.StartsWith(Folder + "/", StringComparison.OrdinalIgnoreCase))
        {
            var rest = path.Length > Folder.Length ? path[Folder.Length..] : "/";
            context.Response.Redirect($"https://{_host}{rest}{request.QueryString}", permanent: true);
            return;
        }

        await next(context);
    }

    private async Task ServeUrworld(HttpContext context, string path)
    {
        var request = context.Request;
        if (!HttpMethods.IsGet(request.Method) && !HttpMethods.IsHead(request.Method))
        {
            context.Response.StatusCode = StatusCodes.Status405MethodNotAllowed;
            return;
        }

        var file = path.EndsWith('/') ? path + "index.html" : path;
        if (!path.Contains("..") && _files.GetFileInfo(Folder + file).Exists)
        {
            // Hand the file to the static-file middleware further on. Routing
            // runs after it, so the React app never answers on this host.
            request.Path = Folder + file;
            await next(context);
            return;
        }

        // A folder asked for without its last slash: /wiki → /wiki/
        if (!path.EndsWith('/') && !path.Contains("..") && _files.GetFileInfo(Folder + path + "/index.html").Exists)
        {
            context.Response.Redirect(path + "/" + request.QueryString, permanent: true);
            return;
        }

        context.Response.StatusCode = StatusCodes.Status404NotFound;
        var notFound = _files.GetFileInfo(Folder + "/404.html");
        if (notFound.Exists)
        {
            context.Response.ContentType = "text/html; charset=utf-8";
            context.Response.Headers.CacheControl = "no-cache";
            await context.Response.SendFileAsync(notFound);
        }
    }
}
