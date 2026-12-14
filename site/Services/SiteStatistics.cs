using System.Collections.Concurrent;
using System.Diagnostics;
using System.Text.RegularExpressions;
using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore;

namespace Lundqwist.Site.Services;

// Counts what the site does, for the Status page (/status).
//
// Two kinds of numbers:
//   - Since the site started (in memory only): requests, errors, response times.
//   - Page views per day and page, saved in the PageViews table. They are
//     collected in memory and written to the database once a minute (and when
//     the site stops), so a page load never waits for the database.
//
// Nothing that identifies a visitor is kept: no IP address, no cookie, no
// browser details. Only "page X was loaded N times on day D".
public partial class SiteStatistics
{
    public DateTime StartedUtc { get; } = Process.GetCurrentProcess().StartTime.ToUniversalTime();

    // ── Since start ──
    private long _requests, _clientErrors, _serverErrors, _totalMicroseconds;

    // The response times of the latest requests, for the median and the 95th
    // percentile. A fixed-size ring: the oldest is overwritten.
    private readonly double[] _recentMs = new double[2000];
    private int _recentNext, _recentCount;
    private readonly object _recentLock = new();

    // ── Page views not yet written to the database: (day, path) -> counts ──
    private ConcurrentDictionary<(DateOnly Day, string Path), Counts> _pending = new();

    private sealed class Counts
    {
        public int Views;
        public int BotViews;
    }

    public void RecordRequest(int statusCode, double milliseconds)
    {
        Interlocked.Increment(ref _requests);
        if (statusCode >= 500) Interlocked.Increment(ref _serverErrors);
        else if (statusCode >= 400) Interlocked.Increment(ref _clientErrors);
        Interlocked.Add(ref _totalMicroseconds, (long)(milliseconds * 1000));

        lock (_recentLock)
        {
            _recentMs[_recentNext] = milliseconds;
            _recentNext = (_recentNext + 1) % _recentMs.Length;
            if (_recentCount < _recentMs.Length) _recentCount++;
        }
    }

    public void RecordPageView(string path, bool isBot)
    {
        var counts = _pending.GetOrAdd((DateOnly.FromDateTime(DateTime.Now), path), _ => new Counts());
        if (isBot) Interlocked.Increment(ref counts.BotViews);
        else Interlocked.Increment(ref counts.Views);
    }

    public RequestSnapshot GetRequests()
    {
        double[] recent;
        lock (_recentLock) recent = _recentMs.Take(_recentCount).Order().ToArray();

        var count = Interlocked.Read(ref _requests);
        return new RequestSnapshot(
            count,
            Interlocked.Read(ref _clientErrors),
            Interlocked.Read(ref _serverErrors),
            count == 0 ? 0 : Interlocked.Read(ref _totalMicroseconds) / 1000.0 / count,
            Percentile(recent, 0.50),
            Percentile(recent, 0.95));
    }

    private static double Percentile(double[] sorted, double p) =>
        sorted.Length == 0 ? 0 : sorted[(int)Math.Min(sorted.Length - 1, Math.Floor(p * sorted.Length))];

    // Page views still waiting to be saved, so the Status page can add them
    // to what the database has (today's count is then always current)
    public IReadOnlyList<(DateOnly Day, string Path, int Views, int BotViews)> GetPending() =>
        _pending.Select(p => (p.Key.Day, p.Key.Path, p.Value.Views, p.Value.BotViews)).ToList();

    // Writes the collected page views to the database and starts a new collection
    public async Task FlushAsync(SiteDbContext db, CancellationToken cancel = default)
    {
        var batch = Interlocked.Exchange(ref _pending, new());
        if (batch.IsEmpty) return;

        // Give requests that were counting into the old collection a moment to finish
        await Task.Delay(50, CancellationToken.None);

        try
        {
            foreach (var ((day, path), counts) in batch)
            {
                // Add to the day's row, or create it. The values are passed as
                // parameters, never pasted into the SQL text.
                await db.Database.ExecuteSqlAsync($"""
                    INSERT INTO PageViews (Day, Path, Views, BotViews)
                    VALUES ({day}, {path}, {counts.Views}, {counts.BotViews})
                    ON DUPLICATE KEY UPDATE Views = Views + VALUES(Views), BotViews = BotViews + VALUES(BotViews)
                    """, cancel);
                batch.TryRemove((day, path), out _);
            }
        }
        catch
        {
            // The database couldn't be reached: put back what wasn't saved,
            // so it is tried again at the next flush
            foreach (var ((day, path), counts) in batch)
            {
                var into = _pending.GetOrAdd((day, path), _ => new Counts());
                Interlocked.Add(ref into.Views, counts.Views);
                Interlocked.Add(ref into.BotViews, counts.BotViews);
            }
            throw;
        }
    }

    // ── Which page a request was ─────────────────────────────────────────────

    // The React app's pages. Anything else that gets index.html is the
    // "page not found" page (often robots trying addresses), which isn't counted.
    // The name a page is counted under, or null when it isn't counted
    public static string? PageKey(string path)
    {
        path = SitePages.Normalize(path);

        if (path == "/v1" || path.StartsWith("/v1/")) return "/v1";
        if (path == "/wowcharacters" || path.StartsWith("/wowcharacters/")) return "/wowcharacters";
        // The Urworld pages are plain files (made by tools/urworld/build.mjs);
        // counted together, like the sites above
        if (path == "/urworld" || path.StartsWith("/urworld/")) return "/urworld";
        if (SitePages.IsKnownPage(path) || SitePages.PortfolioItemPath().IsMatch(path)) return path;
        return null;
    }

    [GeneratedRegex("bot|crawl|spider|slurp|scan|preview|fetch|monitor|uptime|curl|wget|python|java/|go-http|okhttp|headless|lighthouse|facebookexternalhit|embedly", RegexOptions.IgnoreCase)]
    private static partial Regex BotUserAgent();

    public static bool IsBot(string? userAgent) =>
        string.IsNullOrWhiteSpace(userAgent) || BotUserAgent().IsMatch(userAgent);
}

public record RequestSnapshot(long Total, long ClientErrors, long ServerErrors, double AverageMs, double MedianMs, double P95Ms);

// Times every request and counts page loads. Added first in Program.cs, so it
// also sees the pages served as files (index.html) and the ones passed on to
// v1 and the WoW characters site.
public class StatisticsMiddleware(RequestDelegate next, SiteStatistics stats, IConfiguration config, IWebHostEnvironment env)
{
    // Off when running on this PC (Development), so trying the site locally
    // doesn't add to the live database's numbers. Setting: Statistics:RecordPageViews
    private readonly bool _recordPageViews = config.GetValue("Statistics:RecordPageViews", !env.IsDevelopment());

    public async Task InvokeAsync(HttpContext context)
    {
        var started = Stopwatch.GetTimestamp();
        // The address as asked for: later steps point it at a file (/ ->
        // /index.html, /about -> /_pages/about.html). Pages on the Urworld
        // host are counted by the file they got, which starts with /urworld.
        var asked = context.Request.Path.Value ?? "/";
        await next(context);
        var served = context.Request.Path.Value ?? "/";
        var path = served.StartsWith("/urworld", StringComparison.OrdinalIgnoreCase) ? served : asked;
        var ms = Stopwatch.GetElapsedTime(started).TotalMilliseconds;

        var request = context.Request;
        var response = context.Response;
        stats.RecordRequest(response.StatusCode, ms);

        // A page view: a browser asked for a page (not an image, script or
        // /api call) and got one. 304 counts too: index.html is sent with
        // "no-cache", so a returning visitor's browser asks "has it changed?"
        // and gets 304 Not Modified instead of the page again.
        if (_recordPageViews
            && HttpMethods.IsGet(request.Method)
            && response.StatusCode is StatusCodes.Status200OK or StatusCodes.Status304NotModified
            && response.ContentType?.StartsWith("text/html", StringComparison.OrdinalIgnoreCase) == true
            && SiteStatistics.PageKey(path) is { } page)
        {
            stats.RecordPageView(page, SiteStatistics.IsBot(request.Headers.UserAgent));
        }
    }
}

// Saves the collected page views once a minute, and a last time when the site stops
public class StatisticsFlusher(SiteStatistics stats, IServiceScopeFactory scopes, ILogger<StatisticsFlusher> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken)) await FlushAsync(stoppingToken);
        }
        catch (OperationCanceledException) { }
    }

    public override async Task StopAsync(CancellationToken cancellationToken)
    {
        await base.StopAsync(cancellationToken);
        await FlushAsync(CancellationToken.None);
    }

    private async Task FlushAsync(CancellationToken cancel)
    {
        try
        {
            using var scope = scopes.CreateScope();
            await stats.FlushAsync(scope.ServiceProvider.GetRequiredService<SiteDbContext>(), cancel);
        }
        catch (Exception e) when (e is not OperationCanceledException)
        {
            // The numbers are only statistics: never let them take the site down
            log.LogWarning(e, "Could not save the page view counts");
        }
    }
}
