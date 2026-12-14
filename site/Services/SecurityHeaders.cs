namespace Lundqwist.Site.Services;

// www.lundqwist.se (and any other www. address) -> the same page on the bare
// domain, over https, with a permanent 301. Runs before the HTTPS redirect, so
// http://www.lundqwist.se/x needs one hop, not two.
public class CanonicalHostMiddleware(RequestDelegate next)
{
    public Task InvokeAsync(HttpContext context)
    {
        var request = context.Request;
        var host = request.Host.Host;
        if (host.StartsWith("www.", StringComparison.OrdinalIgnoreCase))
        {
            context.Response.Redirect($"https://{host[4..]}{request.Path}{request.QueryString}", permanent: true);
            return Task.CompletedTask;
        }
        return next(context);
    }
}

// Security headers on every answer: the React app's pages and files, the API,
// and the sites passed on with YARP (v1, WoW characters). A header the answer
// already has (set by v1, for example) is left as it is.
public class SecurityHeadersMiddleware(RequestDelegate next)
{
    // Enforced: nobody else may show the site in a frame (clickjacking), no
    // <base> tricks, no plugins
    private const string Csp = "frame-ancestors 'self'; base-uri 'self'; object-src 'none'";

    // Only reported in the browser console, not enforced (yet): what the site
    // is expected to load. v1 still takes its fonts from Google Fonts, and the
    // WoW characters pages use Wowhead's tooltip script and icons (wow.zamimg.com).
    // Once the console stays quiet on every part of the site, this can become
    // part of the enforced Content-Security-Policy.
    private const string CspReportOnly =
        "default-src 'self'; script-src 'self' https://wow.zamimg.com; " +
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
        "font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; " +
        "connect-src 'self'; form-action 'self'; frame-ancestors 'self'; base-uri 'self'; object-src 'none'";

    public Task InvokeAsync(HttpContext context)
    {
        context.Response.OnStarting(() =>
        {
            var headers = context.Response.Headers;
            headers.TryAdd("X-Content-Type-Options", "nosniff");
            headers.TryAdd("X-Frame-Options", "SAMEORIGIN");
            headers.TryAdd("Referrer-Policy", "strict-origin-when-cross-origin");
            headers.TryAdd("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
            headers.TryAdd("Content-Security-Policy", Csp);
            headers.TryAdd("Content-Security-Policy-Report-Only", CspReportOnly);
            return Task.CompletedTask;
        });
        return next(context);
    }
}
