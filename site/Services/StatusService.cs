using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore;

namespace Lundqwist.Site.Services;

// Builds what the Status page (/status, from /api/status) shows: whether each
// part of the site answers, the site's version and uptime, how much content
// there is and how many page views. No addresses, settings or secrets.
//
// The result is kept for 30 seconds, so reloading the page (or someone
// hammering /api/status) never runs the checks more than twice a minute.
public class StatusService(
    SiteStatistics stats,
    IServiceScopeFactory scopes,
    IHttpClientFactory httpClients,
    IConfiguration config,
    ILogger<StatusService> log)
{
    private static readonly TimeSpan CacheFor = TimeSpan.FromSeconds(30);
    private readonly SemaphoreSlim _gate = new(1, 1);
    private object? _cached;
    private DateTime _cachedAtUtc;

    public async Task<object> GetAsync()
    {
        if (_cached is not null && DateTime.UtcNow - _cachedAtUtc < CacheFor) return _cached;

        await _gate.WaitAsync();
        try
        {
            if (_cached is null || DateTime.UtcNow - _cachedAtUtc >= CacheFor)
            {
                _cached = await BuildAsync();
                _cachedAtUtc = DateTime.UtcNow;
            }
            return _cached;
        }
        finally
        {
            _gate.Release();
        }
    }

    private async Task<object> BuildAsync()
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<SiteDbContext>();

        // The checks run at the same time; the database one uses its own scope
        var databaseCheck = CheckDatabaseAsync();
        var v1Check = CheckWebAsync(config["V1:Address"] ?? "http://127.0.0.1:8091", "/v1/");
        var wowCheck = CheckWebAsync(config["WowCharacters:Address"] ?? "http://127.0.0.1:8096", "/wowcharacters/");
        await Task.WhenAll(databaseCheck, v1Check, wowCheck);

        var database = databaseCheck.Result;
        var components = new[]
        {
            new Component("Website", "The site you are on now", "up", null),
            new Component("Database", "MariaDB: portfolio, texts, CV and visitor counts", database.State, database.Ms),
            new Component("First version", "The first lundqwist.se, under /v1", v1Check.Result.State, v1Check.Result.Ms),
            new Component("WoW characters", "My World of Warcraft characters, under /wowcharacters", wowCheck.Result.State, wowCheck.Result.Ms),
        };

        // Content and visitor numbers come from the database; leave them out
        // when it doesn't answer instead of failing the whole page
        object? content = null, traffic = null;
        if (database.State == "up")
        {
            try
            {
                content = await GetContentAsync(db);
                traffic = await GetTrafficAsync(db);
            }
            catch (Exception e)
            {
                log.LogWarning(e, "Could not read the numbers for the Status page");
            }
        }

        var process = Process.GetCurrentProcess();
        var requests = stats.GetRequests();
        var (version, commit) = GetVersion();

        return new
        {
            CheckedAt = DateTimeOffset.Now,
            Overall = components.All(c => c.State == "up") ? "up"
                : components.Any(c => c.State == "down") ? "partial" : "degraded",
            Components = components,
            Site = new
            {
                Version = version,
                Commit = commit,
                CommitUrl = commit is null ? null : $"https://github.com/Lundqwist/Website2.0/commit/{commit}",
                Built = File.GetLastWriteTimeUtc(typeof(StatusService).Assembly.Location),
                Started = stats.StartedUtc,
                UptimeSeconds = (long)(DateTime.UtcNow - stats.StartedUtc).TotalSeconds,
                Runtime = RuntimeInformation.FrameworkDescription,
                Platform = $"{(OperatingSystem.IsLinux() ? "Linux container" : OperatingSystem.IsWindows() ? "Windows" : "other OS")}, {RuntimeInformation.ProcessArchitecture.ToString().ToLowerInvariant()}",
                MemoryMb = Math.Round(process.WorkingSet64 / 1024.0 / 1024.0, 1),
                Frontend = "React 19 + Vite",
                Backend = "ASP.NET Core 8, EF Core, MariaDB",
                Hosting = "Docker on a Synology DS220+ at home",
            },
            Requests = new
            {
                requests.Total,
                requests.ClientErrors,
                requests.ServerErrors,
                AverageMs = Math.Round(requests.AverageMs, 1),
                MedianMs = Math.Round(requests.MedianMs, 1),
                P95Ms = Math.Round(requests.P95Ms, 1),
            },
            Content = content,
            Traffic = traffic,
        };
    }

    private record Component(string Name, string Description, string State, double? Ms);

    private record Check(string State, double? Ms);

    private async Task<Check> CheckDatabaseAsync()
    {
        try
        {
            using var scope = scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SiteDbContext>();
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(5));
            var started = Stopwatch.GetTimestamp();
            var ok = await db.Database.CanConnectAsync(timeout.Token);
            return new Check(ok ? "up" : "down", Math.Round(Stopwatch.GetElapsedTime(started).TotalMilliseconds, 1));
        }
        catch
        {
            return new Check("down", null);
        }
    }

    // Asks one of the other sites for its start page. Any answer below 500
    // means it is running (a redirect to https or to a sign-in page is fine:
    // the "status" client doesn't follow redirects, see Program.cs). A slow
    // answer (over 2 seconds) counts as "slow"; no answer or a server error
    // as "down".
    private async Task<Check> CheckWebAsync(string address, string path)
    {
        try
        {
            var client = httpClients.CreateClient("status");
            var started = Stopwatch.GetTimestamp();
            using var response = await client.GetAsync(new Uri(new Uri(address), path), HttpCompletionOption.ResponseHeadersRead);
            var ms = Math.Round(Stopwatch.GetElapsedTime(started).TotalMilliseconds, 1);
            if ((int)response.StatusCode >= 500) return new Check("down", ms);
            return new Check(ms > 2000 ? "slow" : "up", ms);
        }
        catch
        {
            return new Check("down", null);
        }
    }

    private static async Task<object> GetContentAsync(SiteDbContext db)
    {
        // Posts, MediaImages and CvEntries belong to v1; read with plain SQL
        // (this site has no models for them). Only published posts count.
        var posts = await db.Database.SqlQuery<CategoryCount>($"""
            SELECT Category, COUNT(*) AS Count, MAX(UpdatedAt) AS LastUpdated
            FROM Posts WHERE IsPublished = 1 GROUP BY Category
            """).ToListAsync();

        long Posts(string category) => posts.FirstOrDefault(p => p.Category == category)?.Count ?? 0;

        var lastPortfolio = await db.PortfolioItems.MaxAsync(p => (DateOnly?)p.Date);
        var lastPost = posts.Max(p => p.LastUpdated) is { } updated ? DateOnly.FromDateTime(updated) : (DateOnly?)null;

        return new
        {
            PortfolioItems = await db.PortfolioItems.CountAsync(),
            LatestPortfolioItem = lastPortfolio,
            Stories = Posts("Story"),
            ProjectPosts = Posts("Project"),
            GamingPosts = Posts("Gaming"),
            LatestPostUpdate = lastPost,
            Images = await db.Database.SqlQuery<long>($"SELECT COUNT(*) AS Value FROM MediaImages").SingleAsync(),
            CvEntries = await db.Database.SqlQuery<long>($"SELECT COUNT(*) AS Value FROM CvEntries").SingleAsync(),
            DatabaseSizeMb = Math.Round(await db.Database.SqlQuery<decimal>($"""
                SELECT COALESCE(SUM(data_length + index_length), 0) / 1048576 AS Value
                FROM information_schema.tables WHERE table_schema = DATABASE()
                """).SingleAsync(), 1),
        };
    }

    private record CategoryCount(string Category, long Count, DateTime? LastUpdated);

    private async Task<object> GetTrafficAsync(SiteDbContext db)
    {
        var today = DateOnly.FromDateTime(DateTime.Now);
        var from = today.AddDays(-29);

        // What the database has, plus what hasn't been saved yet
        var rows = await db.PageViews.Where(p => p.Day >= from)
            .Select(p => new { p.Day, p.Path, p.Views, p.BotViews })
            .ToListAsync();
        var recent = rows.Select(r => (r.Day, r.Path, r.Views, r.BotViews))
            .Concat(stats.GetPending().Where(p => p.Day >= from))
            .ToList();

        var olderViews = await db.PageViews.Where(p => p.Day < from).SumAsync(p => (long)p.Views);
        var firstDay = await db.PageViews.MinAsync(p => (DateOnly?)p.Day);

        var days = Enumerable.Range(0, 30).Select(i => from.AddDays(i)).Select(day => new
        {
            Day = day,
            Views = recent.Where(r => r.Day == day).Sum(r => r.Views),
            BotViews = recent.Where(r => r.Day == day).Sum(r => r.BotViews),
        }).ToList();

        return new
        {
            CountingSince = firstDay ?? (recent.Count > 0 ? today : null),
            Today = days[^1].Views,
            Last7Days = days.TakeLast(7).Sum(d => d.Views),
            Last30Days = days.Sum(d => d.Views),
            AllTime = days.Sum(d => d.Views) + olderViews,
            BotsLast30Days = days.Sum(d => d.BotViews),
            Days = days,
            TopPages = recent.GroupBy(r => r.Path)
                .Select(g => new { Path = g.Key, Views = g.Sum(r => r.Views) })
                .Where(p => p.Views > 0)
                .OrderByDescending(p => p.Views).ThenBy(p => p.Path)
                .Take(10)
                .ToList(),
        };
    }

    // The version from the build, for example "1.0.0+3f2a1c9...": the part
    // after "+" is the git commit the site was built from
    private static (string Version, string? Commit) GetVersion()
    {
        var info = typeof(StatusService).Assembly
            .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "1.0.0";
        var parts = info.Split('+', 2);
        var commit = parts.Length == 2 && parts[1].Length >= 7 ? parts[1][..7] : null;
        return (parts[0], commit);
    }
}
