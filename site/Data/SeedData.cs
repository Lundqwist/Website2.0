using Lundqwist.Site.Models;
using Microsoft.EntityFrameworkCore;

namespace Lundqwist.Site.Data;

// The first portfolio items. They are inserted once, when the table is empty;
// after that the rows in the database are the truth (edit them there, for
// example with phpMyAdmin on the NAS).
public static class SeedData
{
    // Shared with the migrations that added these two to the live database and later updated them.
    // Their longer texts are in Content/portfolio/lunar-journal.md and storymaker.md.
    public const string LunarJournalSummary =
        "A World of Warcraft: Forever addon in Lua that keeps a journal while you play: quests and who gave them, " +
        "the people you meet, time spent running, riding, fishing and crafting, deaths, your own notes, and the " +
        "in-game time of day. StoryMaker turns the journal into the character's story.";

    public const string StoryMakerSummary =
        "A Windows program in C# (.NET 8, WinForms) that turns the Lunar Journal into a character's story. It hands " +
        "the journal to an AI of your choosing (free and offline through Ollama, or Claude through Anthropic's C# " +
        "SDK, OpenAI or Gemini), which writes a chapter as the character's own memories, years later. Edit it as " +
        "Markdown with a live preview, add screenshots from the game and sounds, then save it on your PC. Posting it " +
        "as the next chapter on the WoW characters pages is paused while they are archived.";

    // Added on 2026-11-24 (migration LatestProjectsNoCourseWork); longer texts in Content/portfolio.
    public const string LundqwistSeSummary =
        "This site: a React (Vite) front end on a C# / ASP.NET Core 8 minimal API with Entity Framework Core and " +
        "MySQL. It also acts as the front door for my other apps, passing their addresses on with YARP, and keeps " +
        "the first version of the site running under /v1. Self-hosted in Docker on a Synology NAS.";

    public const string WowCharactersSummary =
        "Pages for my World of Warcraft characters, retail and WoW: Forever: picture, gear, stats and professions " +
        "read live from Blizzard's official API (OAuth2, cached an hour), a crafting page with every known recipe, " +
        "and each character's story told in chapters. ASP.NET Core 8 with plain HTML, CSS and JavaScript.";

    public const string HomeLabTvSummary =
        "A Samsung Smart TV (Tizen) app that puts my home lab on the living-room TV: Raspberry Pi and NAS health, " +
        "Pi-hole, websites and services, network, camera, weather and news, driven by the remote. Plain HTML, CSS " +
        "and JavaScript for the TV's older browser engine, fed by a read-only Network Dashboard server in Docker.";

    // Added on 2026-11-24 (migration AiWorkbenchPortfolioItem), updated the same day for songs and movies
    // (migration AiWorkbenchCreateSummary); longer text in Content/portfolio/ai-workbench.md.
    public const string AiWorkbenchSummary =
        "A Windows program in Python (PySide6) that runs AI entirely on my own PC with Ollama: answers from my own " +
        "documents with sources, invoices read into checked rows, cited research reports from the web, songs with " +
        "singing and narrated short movies made from one sentence, and a voice assistant woken with \"Hey Luna\" " +
        "that asks on screen before doing anything more. Tested with promptfoo.";

    // Added on 2026-12-07 (migration LunaDisplayPortfolioItem); longer text in Content/portfolio/lunadisplay.md.
    // The repository is private, so the item has no GitHub link.
    public const string LunaDisplaySummary =
        "An Android tablet app in C# (.NET MAUI) that turns the tablet into a picture frame: a random slideshow from " +
        "tablet folders and a NAS share over SMB. A small SQLite database counts every show, and the picker favors " +
        "the images furthest behind, so all of them get their turn. A tap in a corner marks an image as a favorite " +
        "or shows it less.";

    // Added on 2026-12-08 (migration BacchusShippingPortfolioItem); longer text in
    // Content/portfolio/bacchus-shipping.md. The live demo (on Azure, then on this site) was taken offline on
    // 2026-12-17 (migration BacchusShippingDemoOffline); the GitHub link stays.
    public const string BacchusShippingSummary =
        "An online drinks shop with home delivery, built as a group project of three: ASP.NET Core 10 Web API, " +
        "Entity Framework Core and React with TypeScript. Customers order, shop staff prepare, drivers deliver and " +
        "check ID; age checks, delivery zones, time slots and campaigns are business rules covered by xUnit tests.";

    // Added on 2026-12-09 (migration LunaReaderPortfolioItem); longer text in Content/portfolio/lunareader.md.
    // The repository is private, so the item has no GitHub link.
    public const string LunaReaderSummary =
        "A comic and book reader in C# with three versions on one shared .NET 10 core: an Android tablet app and a " +
        "Windows app in .NET MAUI, and LunaReader VR for the Valve Index in StereoKit. It reads cbz/cbr comics, PDFs " +
        "and EPUBs offline from local folders and my NAS, sorts by series and keeps a Continue list of the next " +
        "unread issue. In VR the page floats in a calm reading room, with a shelf of covers, manga mode and page " +
        "turns on the controllers.";

    // Added on 2026-12-14 (migration UrworldPortfolioItem); longer text in Content/portfolio/urworld.md.
    // The repository is private, so the item has no GitHub link. Its button goes to the install steps in the showcase folder.
    public const string AiJobsearchSummary =
        "A Windows program that finds jobs matching my experience with a local AI model (Ollama, Gemma 3), so my CV never " +
        "leaves my PC. It reads Platsbanken, Remotive and employers' own job feeds, filters and scores each ad, and every " +
        "claim the model makes about an ad must be backed by a quote from it. It learns from the jobs I keep and reject, " +
        "drafts cover letters that a checker compares with my real experience, and fills in application forms without " +
        "ever sending them. .NET 10, WPF, EF Core and SQLite, with over 300 tests.";

    // The repository is private, so the item has no GitHub link. Its button goes to the
    // game's own site.
    public const string UrworldSummary =
        "A moddable multiplayer 3D RPG in Godot 4, made with Andreas Johansson. Everything (items, skills, powers, " +
        "areas) is JSON data with namespaced IDs, the base game is itself a mod, and Lua 5.4 mods run sandboxed on " +
        "server and client. The first playable test has movement with ledge climbing, inventory and equipment, " +
        "mining, woodcutting and herbalism, skill powers on an action bar, a first melee fight and saving. Its site " +
        "has a wiki generated from the game's data.";

    // Added on 2026-12-23 (migration LunaStudyPortfolioItem); longer text in Content/portfolio/lunastudy.md.
    public const string LunaStudySummary =
        "A Windows study program for certification exams, first Microsoft AZ-900. It takes text and images from web " +
        "pages and your own files, and a local language model in Ollama writes a large pool of questions from them. " +
        "Random sessions that are never the same, every wrong answer explained at once, and several sessions at " +
        "90 % to pass. .NET 10, WPF and Blazor Hybrid.";

    // Added on 2026-12-24 (migration StopTheAiPortfolioItem); longer text in Content/portfolio/stoptheai.md.
    public const string StopTheAiSummary =
        "A 3D steampunk game made in Godot: place cannons beside a platform and knock off an AI runner that learns " +
        "from every shot, dodging, rolling and raising walls. Ten levels, three weapons and a top-down build phase. " +
        "All models are built in Blender from Python scripts.";

    // Added on 2026-12-24 (migration AiWorkforcePortfolioItem); longer text in Content/portfolio/aiworkforce.md.
    public const string AiWorkforceSummary =
        "A Windows program that shows live what a team of AI agents is doing while they work on a project: who is " +
        "working on what, the plan, the tests and why they exist, token use and the pictures they make. The agents' " +
        "rules live in one library shared by every project.";

    // Added on 2026-12-31 (migration CurrentProjectsInPortfolio); longer texts in Content/portfolio.
    public const string AiCouncilSummary =
        "The Alien Council: a private web app where several free AI models sit as a council of aliens, talk with " +
        "each other and with me, and solve missions. It runs on a Raspberry Pi, and a Windows PC or an Android " +
        "phone can join with an alien of its own. .NET 10, SignalR, React and Ollama.";

    public const string ReincarnatedHeroSummary =
        "A fantasy online role-playing game in Godot 4 with a touch of steampunk, for servers that players host " +
        "themselves. No classes: anyone can learn anything, and skills grow by use. Accounts, combat, gathering " +
        "and forging are in place; server and game rules are C# on .NET 10.";

    public static async Task EnsureSeededAsync(SiteDbContext db)
    {
        if (await db.PortfolioItems.AnyAsync()) return;

        db.PortfolioItems.AddRange(
            new PortfolioItem
            {
                Slug = "ai-council",
                Title = "AI Council",
                Summary = AiCouncilSummary,
                ImageUrl = "/images/portfolio/ai-council.jpg",
                Status = "Ongoing",
                Date = new DateOnly(2026, 12, 30),
                SortOrder = 90,
            },
            new PortfolioItem
            {
                Slug = "reincarnatedhero",
                Title = "ReincarnatedHero",
                Summary = ReincarnatedHeroSummary,
                ImageUrl = "/images/portfolio/reincarnatedhero.jpg",
                Status = "Ongoing",
                Date = new DateOnly(2026, 12, 24),
                SortOrder = 95,
            },
            new PortfolioItem
            {
                Slug = "aiworkforce",
                Title = "AIWorkforce",
                Status = "Ongoing",
                Summary = AiWorkforceSummary,
                ImageUrl = "/images/portfolio/aiworkforce.jpg",
                LinkUrl = "/showcase/files/aiworkforce/AIWorkforce-1.0.0-win-x64.zip",
                LinkLabel = "Download for Windows",
                Date = new DateOnly(2026, 12, 24),
                SortOrder = 90,
            },
            new PortfolioItem
            {
                Slug = "stoptheai",
                Title = "StopTheAI",
                Summary = StopTheAiSummary,
                ImageUrl = "/images/portfolio/stoptheai.jpg",
                GitHubUrl = "https://github.com/Lundqwist/StopTheAI",
                LinkUrl = "/showcase/files/stoptheai/StopTheAI_1.0.0.0_x64.zip",
                LinkLabel = "Download for Windows",
                Date = new DateOnly(2026, 12, 22),
                SortOrder = 90,
            },
            new PortfolioItem
            {
                Slug = "lunastudy",
                Title = "LunaStudy",
                Summary = LunaStudySummary,
                ImageUrl = "/images/portfolio/lunastudy.jpg",
                GitHubUrl = "https://github.com/Lundqwist/LunaStudy",
                LinkUrl = "/showcase/files/lunastudy/LunaStudy-2.0.0-win-x64.zip",
                LinkLabel = "Download for Windows",
                Date = new DateOnly(2026, 12, 23),
                SortOrder = 90,
            },
            new PortfolioItem
            {
                Slug = "lundqwist-se-v1",
                Title = "lundqwist.se, first version",
                Summary = "My first personal site: CV in English and Swedish with PDF export, stories, " +
                          "projects and gaming pages, and an admin area for editing it all. " +
                          "Built with C#, ASP.NET Core 8 MVC, Entity Framework Core and MariaDB, " +
                          "and hosted at home on a Synology NAS.",
                ImageUrl = "/images/portfolio/lundqwist-se-v1.jpg",
                GitHubUrl = "https://github.com/Lundqwist/Website2.0/tree/v1-final/v1",
                Date = new DateOnly(2026, 10, 12),
                SortOrder = 10,
            },
            new PortfolioItem
            {
                Slug = "network-dashboard",
                Title = "Network Dashboard",
                Summary = "A self-hosted dashboard for a side monitor that shows my home network at a glance: " +
                          "PC, Raspberry Pi, NAS, Pi-hole, websites, camera, printer, tasks and weather.",
                ImageUrl = "/images/portfolio/network-dashboard.jpg",
                GitHubUrl = "https://github.com/Lundqwist/NetworkDashboard",
                Date = new DateOnly(2026, 11, 11),
                SortOrder = 20,
            },
            new PortfolioItem
            {
                Slug = "lundqwist-se",
                Title = "lundqwist.se",
                Summary = LundqwistSeSummary,
                ImageUrl = "/images/portfolio/lundqwist-se.jpg",
                GitHubUrl = "https://github.com/Lundqwist/Website2.0",
                LinkUrl = "/",
                LinkLabel = "Open the site",
                Date = new DateOnly(2026, 11, 13),
                SortOrder = 30,
            },
            new PortfolioItem
            {
                Slug = "wow-characters",
                Title = "WoW characters",
                Summary = WowCharactersSummary,
                ImageUrl = "/images/portfolio/wow-characters.jpg",
                GitHubUrl = "https://github.com/Lundqwist/WowCharacters",
                Date = new DateOnly(2026, 11, 17),
                SortOrder = 52,
                Status = "On hold",
            },
            new PortfolioItem
            {
                Slug = "home-lab-tv",
                Title = "Home Lab TV app",
                Summary = HomeLabTvSummary,
                ImageUrl = "/images/portfolio/home-lab-tv.jpg",
                GitHubUrl = "https://github.com/Lundqwist/TvDashboard",
                Date = new DateOnly(2026, 11, 23),
                SortOrder = 60,
            },
            new PortfolioItem
            {
                Slug = "ai-workbench",
                Title = "AI Workbench",
                Summary = AiWorkbenchSummary,
                ImageUrl = "/images/portfolio/ai-workbench.jpg",
                GitHubUrl = "https://github.com/Lundqwist/AiProjects",
                LinkUrl = "/projects/ai-workbench",
                LinkLabel = "About the project",
                Date = new DateOnly(2026, 11, 24),
                SortOrder = 65,
            },
            new PortfolioItem
            {
                Slug = "quest-xp-tracker",
                Title = "Quest XP Tracker",
                Summary = "A World of Warcraft addon in Lua that tracks the XP of every quest in your log, " +
                          "shows how close it gets you to the next level and spots quest items you no longer need.",
                ImageUrl = "/images/portfolio/quest-xp-tracker.png",
                GitHubUrl = "https://github.com/Lundqwist/WoW_Forever_QuestXPTracker",
                CurseForgeUrl = "https://www.curseforge.com/wow/addons/qxp-tracker",
                Date = new DateOnly(2026, 11, 11),
                SortOrder = 40,
                Status = "On hold",
            },
            new PortfolioItem
            {
                Slug = "favorite-items",
                Title = "FavoriteItems",
                Summary = "A World of Warcraft: Forever addon in Lua for marking specific items as favorites with a heart. " +
                          "If a favorite is sold to a vendor, a warning pops up with a button to buy it back. " +
                          "Works with the Baganator bag addon through its plugin API, and with the default bags.",
                ImageUrl = "/images/portfolio/favorite-items.png",
                GitHubUrl = "https://github.com/Lundqwist/FavoriteItems",
                CurseForgeUrl = "https://www.curseforge.com/wow/addons/favoriteitems",
                Date = new DateOnly(2026, 11, 14),
                SortOrder = 45,
                Status = "On hold",
            },
            new PortfolioItem
            {
                Slug = "lunar-journal",
                Title = "Lunar Journal",
                Summary = LunarJournalSummary,
                ImageUrl = "/images/portfolio/lunar-journal.jpg",
                GitHubUrl = "https://github.com/Lundqwist/LunarJournal",
                LinkUrl = "/projects/lunar-journal",
                LinkLabel = "About the project",
                Date = new DateOnly(2026, 11, 17),
                SortOrder = 50,
                Status = "On hold",
            },
            new PortfolioItem
            {
                Slug = "storymaker",
                Title = "StoryMaker",
                Summary = StoryMakerSummary,
                ImageUrl = "/images/portfolio/storymaker.png",
                GitHubUrl = "https://github.com/Lundqwist/StoryMaker",
                LinkUrl = "/projects/lunar-journal",
                LinkLabel = "About the project",
                Date = new DateOnly(2026, 11, 17),
                SortOrder = 55,
                Status = "On hold",
            },
            new PortfolioItem
            {
                Slug = "lunadisplay",
                Title = "LunaDisplay",
                Summary = LunaDisplaySummary,
                ImageUrl = "/images/portfolio/lunadisplay.jpg",
                Date = new DateOnly(2026, 12, 7),
                SortOrder = 70,
            },
            new PortfolioItem
            {
                Slug = "lunareader",
                Title = "LunaReader",
                Summary = LunaReaderSummary,
                ImageUrl = "/images/portfolio/lunareader.jpg",
                Date = new DateOnly(2026, 12, 9),
                SortOrder = 75,
            },
            new PortfolioItem
            {
                Slug = "ai-jobsearch",
                Title = "AI Jobsearch",
                Summary = AiJobsearchSummary,
                ImageUrl = "/images/portfolio/ai-jobsearch.jpg",
                GitHubUrl = "https://github.com/Lundqwist/AI-Jobsearch-public",
                LinkUrl = "/showcase/files/aijobsearch/AIJobsearch-1.1.0-win-x64.zip",
                LinkLabel = "Download for Windows",
                Date = new DateOnly(2026, 12, 23),
                SortOrder = 85,
            },
            new PortfolioItem
            {
                Slug = "urworld",
                Title = "Urworld",
                Summary = UrworldSummary,
                ImageUrl = "/images/portfolio/urworld.jpg",
                LinkUrl = "https://urworld.lundqwist.se",
                LinkLabel = "Visit the Urworld site",
                Status = "On hold",
                Date = new DateOnly(2026, 12, 12),
                SortOrder = 80,
            },
            new PortfolioItem
            {
                Slug = "bacchus-shipping",
                Title = "Bacchus Shipping",
                Summary = BacchusShippingSummary,
                ImageUrl = "/images/portfolio/bacchus-shipping.jpg",
                GitHubUrl = "https://github.com/Lundqwist/Bacchus-Shipping",
                Date = new DateOnly(2026, 12, 1),
                SortOrder = 60,
            });

        await db.SaveChangesAsync();
    }
}
