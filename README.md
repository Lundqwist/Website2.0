# lundqwist.se

The personal website of **Bjarne M. Lundqwist**: Portfolio, Projects and About, at https://lundqwist.se. **C# / ASP.NET Core 10**,
**Entity Framework Core**, **MariaDB** and **React**, self-hosted on a Synology DS220+.

The first version of the site (CV, stories, projects, gaming and an admin area, ASP.NET Core MVC) was retired in
December 2026. Its code is kept at the [`v1-final`](https://github.com/Lundqwist/Website2.0/tree/v1-final/v1) tag.

## Architecture

```mermaid
flowchart TB
    visitor["Browser"]
    proxy["DSM reverse proxy on the NAS<br/>ends HTTPS"]

    subgraph front["Container personalsite · 127.0.0.1:8090"]
        static["React app<br/>wwwroot"]
        api["/api/...<br/>minimal API"]
        files["/showcase files<br/>/media images"]
        redirects["Redirects of old addresses"]
    end

    subgraph maria["MariaDB · database personal_site"]
        own[("PortfolioItems, PageViews<br/>owned by the site")]
        media[("MediaImages<br/>read only")]
    end

    visitor -- "https://lundqwist.se" --> proxy -- "http" --> front
    api -- "EF Core" --> own
    files -- "EF Core" --> media
```

Everything comes in through one door. DSM's reverse proxy ends HTTPS and hands the request to the `personalsite`
container, which serves the React app, answers `/api/...` itself, serves the showcase folder and the uploaded images,
or redirects an old address. The container listens only on `127.0.0.1`, so the only way in is through the proxy.

What happens when someone opens a portfolio item:

```mermaid
sequenceDiagram
    actor V as Browser
    participant S as personalsite
    participant D as MariaDB

    V->>S: GET /portfolio/lunar-journal
    S->>D: is there an item with that slug?
    S-->>V: _pages/portfolio/lunar-journal.html (no-cache), rendered at build time:<br/>text, title, description, share tags, and the API answer as JSON
    V->>S: GET /assets/index-[hash].js
    S-->>V: the React app (cached for a year: the name changes with every build)
    Note over V: React takes over the HTML (hydration) from the same JSON
    V->>S: GET /api/portfolio/lunar-journal (a quiet refresh)
    S->>D: the row with that slug
    D-->>S: title, summary, links, Body
    Note over S: Body empty? read Content/portfolio/lunar-journal.md<br/>Markdown → HTML (Markdig) → sanitised (HtmlSanitizer)
    S-->>V: JSON with bodyHtml
```

- **`site/`** is one small ASP.NET Core app (`Program.cs`). It answers `/api/portfolio`,
  `/api/portfolio/{slug}` and `/api/about`, serves the built React app from `wwwroot/`, the `/showcase` folder and the
  `/media` images, and redirects old addresses. (`/wowcharacters/...` and `/bacchusshipping/...`, apps that were
  archived, redirect to their portfolio pages.)
- **`site/client/`** is the React app (Vite, React Router). Pages are in `src/pages`,
  the look of the whole site is in `src/styles.css`.
- Old addresses from the first version (`/CV`, `/CV/Pdf`, `/Stories`, `/Gaming`, `/v1/...`) are redirected with a
  301 to About, the CV PDFs or the first version's portfolio page, so links that are already out there keep
  working. `/Admin` answers 404. The privacy policy for all of it is `/privacy` (Swedish: `/sv/integritet`).

### Design decisions

**Put the new site in front of the old one instead of rewriting it, then retire the old one.** The first version had an
admin area, a CV that built PDFs and a lot of content, and it worked. Rewriting all of that first would have held the
new site back, so the new site went live in front of it in November 2026 and the old site ran unchanged behind it
under `/v1`. Old addresses, such as the CV link in job applications, were redirected rather than broken. What still
mattered (the About text, the images, the files and the CV PDFs) was then moved over one piece at a time, in three
stages, and the old container was removed in December 2026. The cost of the approach was two apps to run and deploy
for a while.

**One front door, with the routes in code.** Redirects and proxy rules are in `Program.cs`, version-controlled and
reviewable, not in DSM's reverse proxy. YARP is still in the project for one rule (Let's Encrypt's checks for DSM's
certificates, passed back to DSM), and a new app behind the site costs one route and one cluster. The cost of one
front door is a single point of failure.

**One database, with tables the site only reads.** The site keeps its own migration history
(`__EFMigrationsHistory_Site`). Tables the first version created, such as `MediaImages`, are mapped with
`ExcludeFromMigrations()`, so the site's migrations can never change a table it doesn't own. They stay in the
database untouched.

**The API serves the React app itself.** The built React app is static files in the C# app's `wwwroot`, so pages and
API share one origin. That means no CORS, one container and one deploy. Caching follows from Vite's file names:
`/assets/*` contain a fingerprint, so they are cached for a year as `immutable`, and the pages are `no-cache` so a
deploy shows up at once.

**Pages are pre-rendered at build time.** `npm run build` also builds the app for Node (`src/entry-server.jsx`) and
`scripts/prerender.mjs` renders every page to HTML: `wwwroot/index.html` for the home page and
`wwwroot/_pages/<path>.html` for the rest, each with its own title, description, canonical link, Open Graph tags and,
on the home and About pages, schema.org data (JSON-LD). Pages that show database texts get them from the live API
(or `PRERENDER_API`) at build time and carry them as JSON, so React hydrates the same HTML without a "Loading…" flash
and then refreshes the texts quietly. `SitePagesMiddleware` (`Services/SitePages.cs`) serves a page's file for a
known address (the list is `SitePages.Paths`, plus portfolio slugs in the database), the empty app (`_shell.html`)
for a portfolio item added since the last build, and anything else gets `_pages/404.html` with a real 404 status.
A new page goes in `src/routes.jsx` and in `SitePages.Paths`. The same list feeds `/sitemap.xml`; `robots.txt`,
`llms.txt` and `.well-known/security.txt` are plain files in `client/public`.

**Small API, shaped for its pages.** Three GET endpoints, each returning exactly what one page needs as an anonymous
object (the list doesn't send the long texts). There are no DTO classes or services until there is something to share.

**Markdown is turned into HTML on the server and sanitised there.** Texts are written in Markdown (in the database or
in `Content/`). `MarkdownRenderer` converts them with Markdig and then runs HtmlSanitizer, which removes
scripts and event attributes and allows only `http`, `https` and `mailto` links. React can then insert the HTML as it
is. Doing it in one place on the server means the browser never gets unsafe HTML, and the settings are the same as
the first version's, so the texts that came from it look the same.

**The database is the truth, the repository is the starting point.** `SeedData` only fills an empty table. Changes to
live rows, such as new items, new columns or moved links, are EF Core migrations, so the local and the live database
go through the same steps. A long text can live in the repository as a Markdown file (often a copy of the project's
README) and is used when the row's `Body` is empty. The file is looked up from the row's slug, never straight from the
address.

**Deploys without an image or a registry.** The container runs Microsoft's `aspnet:10.0` image with the published app
mounted read-only and `network_mode: host`, listening on localhost only. Secrets (the database connection string) live
only in a `.env` file on the NAS. `deploy.ps1` publishes and mirrors the files to the share. Before copying, it
*deletes* every file it will replace. Overwriting files in place under the running site made it fail with empty 500
errors, while a deleted file stays readable for the running process until the restart.

**Security where it matters.** Forwarded headers are trusted only from the proxy on the same machine, so HTTPS
redirects (308) and secure cookies work behind it, `www.` addresses get a 301 to the bare domain, and HSTS (one year)
is on in production. `SecurityHeadersMiddleware` adds `nosniff`, `X-Frame-Options`, `Referrer-Policy`,
`Permissions-Policy` and a CSP with `frame-ancestors`, plus a fuller CSP in report-only mode to be enforced once the
browser console stays quiet on every part of the site. Responses are compressed (Brotli or gzip). HTML files in
`/showcase` get a `sandbox` Content-Security-Policy, so pages uploaded there can't act as part of lundqwist.se even
though they share the domain.

### What I would change next

- Tests and a CI build: at least the API endpoints (with an in-memory or container database) and the YARP routes and
  redirects, which are easy to break without noticing.
- Restart the containers from the deploy script, instead of by hand in DSM.
- Prerender the pages that rarely change (Home, Projects, the portfolio items), for search engines and a faster first
  view.
- A small editor for the About text, now that it is a file in the repository.

## Content

| What | Where it comes from | How to change it |
|---|---|---|
| Portfolio items | Table `PortfolioItems` | Edit the rows in the database (phpMyAdmin on the NAS). `site/Data/SeedData.cs` only fills an empty table |
| Portfolio pictures | `site/client/public/images/portfolio/` | Add the file, set the row's `ImageUrl` to `/images/portfolio/<file>`, deploy |
| A portfolio item's page text | Column `Body` (Markdown) | Edit the row |
| About text | `site/Content/about.md` (Markdown) | Edit the file, deploy |
| CV PDFs (English, Swedish) | `showcase/files/` on the NAS (`\\LUNARBASE\docker\personalsite\showcase\files`), not in git because they hold a phone number | Replace the two files; no deploy needed |
| Showcase files and small websites | `showcase/` on the NAS, served at `/showcase/` | Copy files there; no deploy needed |
| Front page pictures | `site/client/public/images/{portfolio,projects,about}.webp` | Replace the files (square-ish, about 500 px wide or more), deploy |

## Running locally

The database connection string is read from `dotnet user-secrets`
(`ConnectionStrings:DefaultConnection`).

```powershell
# 1. The site's C# app
dotnet run --project site          # http://localhost:5080

# 2. The React app with live reload while you edit
cd site\client
npm install
npm run dev                        # http://localhost:5173 (passes /api, /media and /showcase on to 5080)
```

Without step 2, run `npm run build` once in `site\client`; the C# app then serves
the built React app itself on port 5080.

Database changes: edit the models in `site/Models`, then
`dotnet ef migrations add <Name> --project site`. Migrations are applied when the
site starts. The site keeps its migration list in `__EFMigrationsHistory_Site`.

## Deploying

```powershell
.\deploy.ps1
```

It builds the React app, publishes the site and copies it to `\\LUNARBASE\docker\personalsite\site`, together with
`deploy/docker-compose.yml`. Then restart the container: in DSM, Container Manager → Project → *personalsite* →
Action → **Restart**. When `docker-compose.yml` has changed, run `docker compose up -d` in that folder on the NAS (or
Stop the project and **Build** it) so the container is recreated.

## Copyright

© 2026 Bjarne M. Lundqwist. All rights reserved.
