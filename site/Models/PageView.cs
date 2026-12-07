namespace Lundqwist.Site.Models;

// How many times one page was loaded on one day: one row per (Day, Path).
// Shown on the Status page. Only counts are kept: no IP address, cookie,
// browser or anything else that could tell visitors apart.
public class PageView
{
    // The day in Swedish time (the container runs with TZ=Europe/Stockholm)
    public DateOnly Day { get; set; }

    // The page, for example "/portfolio" or "/portfolio/storymaker".
    // The first version and the WoW characters site count as one page each
    // ("/v1" and "/wowcharacters").
    public string Path { get; set; } = string.Empty;

    // Loads by people's browsers
    public int Views { get; set; }

    // Loads by search engines and other robots (told apart by their User-Agent)
    public int BotViews { get; set; }
}
