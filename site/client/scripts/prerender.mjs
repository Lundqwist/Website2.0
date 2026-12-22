// scripts/prerender.mjs: renders every page of the React app to plain HTML,
// the last step of "npm run build".
//
// Why: the browser builds the pages with JavaScript, so without this the HTML
// a search engine or AI assistant fetches is an empty <div>. Now each page
// arrives with its text, its own title, description, canonical address and
// share tags (Open Graph), and React takes over in the browser ("hydration").
//
// Reads  ../wwwroot/index.html (Vite's build) and dist-ssr/entry-server.js
//        (the same app built for Node: vite build --ssr)
// Writes ../wwwroot/index.html            the home page
//        ../wwwroot/_pages/<path>.html    every other page
//        ../wwwroot/_pages/_shell.html    the empty app, for pages with no file
//        ../wwwroot/_pages/404.html       "Page not found"
//        ../wwwroot/_pages/lastmod.json   when each page last changed, for sitemap.xml
// The C# app picks the right file for each address (Services/SitePages.cs).
//
// The portfolio and About texts are read from the live site's API (or from
// PRERENDER_API, e.g. http://localhost:5080). If it can't be reached, those
// pages are written without their texts and load them in the browser instead.
import { execFileSync } from 'node:child_process'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const wwwroot = join(here, '..', '..', 'wwwroot')
const ssrEntry = join(here, '..', 'dist-ssr', 'entry-server.js')

const { render } = await import(pathToFileURL(ssrEntry).href)
const { SITE, NAME, DEFAULT_DESCRIPTION, SHARE_IMAGE, TRANSLATIONS, pageTitle, person, website } = await import(
  pathToFileURL(join(here, '..', 'src', 'seo.js')).href
)

const api = (process.env.PRERENDER_API ?? SITE).replace(/\/$/, '')
// Vite's index.html is the template. It is kept in dist-ssr too, so this
// script can be run again on its own after index.html became the home page.
const templateCopy = join(here, '..', 'dist-ssr', 'template.html')
let template = await readFile(join(wwwroot, 'index.html'), 'utf8')
if (template.includes('<div id="root"></div>')) await writeFile(templateCopy, template)
else template = await readFile(templateCopy, 'utf8')

async function getJson(path) {
  try {
    const response = await fetch(api + path, { signal: AbortSignal.timeout(15000) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (e) {
    console.warn(`  prerender: could not read ${api}${path} (${e.message}); that page loads it in the browser`)
    return null
  }
}

// The pages: [address, the /api answers it uses]
const pages = [
  ['/', {}],
  ['/projects', {}],
  ['/projects/lunarmods', {}],
  ['/projects/lunar-journal', {}],
  ['/projects/ai-workbench', {}],
  ['/storymaker/privacy', {}],
  ['/lunalounge/privacy', {}],
  ['/lunalounge/integritet', {}],
  ['/status', {}],
  ['/privacy', {}],
  ['/sv/integritet', {}],
]

const portfolio = await getJson('/api/portfolio')
pages.push(['/portfolio', portfolio ? { '/api/portfolio': portfolio } : {}])
for (const { slug } of portfolio ?? []) {
  const url = `/api/portfolio/${encodeURIComponent(slug)}`
  const item = await getJson(url)
  if (item) pages.push([`/portfolio/${slug}`, { [url]: item }])
}
const about = await getJson('/api/about')
pages.push(['/about', about ? { '/api/about': about } : {}])

// ── Building one HTML file ──────────────────────────────────────────────────

const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// JSON inside <script>: "<" written as <, so no text can end the script early
const scriptJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c')

// Search engines show about 160 characters of a description
function shorten(text, max = 160) {
  const clean = String(text).replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return clean.slice(0, clean.lastIndexOf(' ', max - 1)).replace(/[,.;:]$/, '') + '…'
}

// schema.org data for the page (JSON-LD)
function structuredData(path) {
  if (path === '/') return { '@context': 'https://schema.org', '@graph': [website, person] }
  if (path === '/about') {
    return {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: `${SITE}/about`,
      isPartOf: { '@id': `${SITE}/#website` },
      mainEntity: person,
    }
  }
  return null
}

function page(path, rendered, data, { notFound = false } = {}) {
  const { meta } = rendered
  // React puts <link rel="preload"> hints for the page's images first; they
  // belong in <head>
  const hints = rendered.html.match(/^(?:<link [^>]*\/>)*/)[0]
  const html = rendered.html.slice(hints.length)
  const title = pageTitle(meta.title)
  const description = shorten(meta.description ?? DEFAULT_DESCRIPTION)
  const url = SITE + path
  const lang = path.startsWith('/sv/') ? 'sv' : 'en'
  const ld = structuredData(path)
  const translations = TRANSLATIONS.find((t) => Object.values(t).includes(path)) ?? {}

  const head = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    notFound ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${url}" />`,
    ...Object.entries(translations).map(
      ([code, to]) => `<link rel="alternate" hreflang="${code}" href="${SITE}${to}" />`,
    ),
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Lundqwist.se" />`,
    `<meta property="og:locale" content="${lang === 'sv' ? 'sv_SE' : 'en_GB'}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    notFound ? '' : `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SHARE_IMAGE}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Lundqwist, written in bronze letters among clockwork, a moon and a tree" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ld ? `<script type="application/ld+json">${scriptJson(ld)}</script>` : '',
    ...(hints.match(/<link [^>]*\/>/g) ?? []),
  ]
    .filter(Boolean)
    .map((line) => `    ${line}\n`)
    .join('')

  let out = template
    .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace(/\s*<title>[\s\S]*?<\/title>/, '')
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace(/\n\s*<\/head>/, `\n${head}  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${html}</div>`)
  if (Object.keys(data).length) {
    out = out.replace('</body>', `  <script id="page-data" type="application/json">${scriptJson(data)}</script>\n  </body>`)
  }
  for (const check of ['<title>', `<div id="root">${html}`]) {
    if (!out.includes(check)) throw new Error(`prerender: the template changed, could not place ${check.slice(0, 20)} for ${path}`)
  }
  return out
}

async function write(file, content) {
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, content)
}

// ── Write everything ────────────────────────────────────────────────────────

await rm(join(wwwroot, '_pages'), { recursive: true, force: true })

for (const [path, data] of pages) {
  const rendered = await render(path, data)
  const file = path === '/' ? join(wwwroot, 'index.html') : join(wwwroot, '_pages', `${path.slice(1)}.html`)
  await write(file, page(path, rendered, data))
}

await write(join(wwwroot, '_pages', '404.html'), page('/404', await render('/404', {}), {}, { notFound: true }))

// The empty app: the template with the site's own title and description
await write(
  join(wwwroot, '_pages', '_shell.html'),
  template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(NAME)}</title>`)
    .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${escapeHtml(DEFAULT_DESCRIPTION)}"`),
)

// ── When each page last changed ─────────────────────────────────────────────
// For <lastmod> in sitemap.xml: the date of the last commit that touched the
// page's own source files (today, for changes not committed yet). A page
// without a date is left out, and then gets no <lastmod>.

const site = join(here, '..', '..')
const git = (...args) => execFileSync('git', ['-C', site, ...args], { encoding: 'utf8' }).trim()

function lastChanged(files) {
  if (git('status', '--porcelain', '--', ...files)) return new Date().toISOString().slice(0, 10)
  return git('log', '-1', '--format=%cs', '--', ...files)
}

async function lastModified() {
  const page = (name) => `client/src/pages/${name}.jsx`
  const sources = {
    '/': [page('Home')],
    '/projects': [page('Projects')],
    '/projects/lunarmods': [page('LunarMods')],
    '/projects/lunar-journal': [page('LunarJournal')],
    '/projects/ai-workbench': [page('AiWorkbench')],
    '/storymaker/privacy': [page('StoryMakerPrivacy')],
    '/lunalounge/privacy': [page('LunaLoungePrivacy')],
    '/lunalounge/integritet': [page('LunaLoungePrivacySv')],
    '/about': [page('About'), 'Content/about.md'],
    '/privacy': [page('Privacy')],
    '/sv/integritet': [page('PrivacySv')],
  }

  // A portfolio item: its text file, and the migrations that name it
  const migrations = []
  for (const name of await readdir(join(site, 'Migrations'))) {
    if (!/^\d+_\w+\.cs$/.test(name)) continue
    migrations.push([`Migrations/${name}`, await readFile(join(site, 'Migrations', name), 'utf8')])
  }
  for (const { slug } of portfolio ?? []) {
    sources[`/portfolio/${slug}`] = [
      `Content/portfolio/${slug}.md`,
      ...migrations.filter(([, code]) => new RegExp(`["']${slug}["']`).test(code)).map(([file]) => file),
    ]
  }

  const dates = {}
  for (const [path, files] of Object.entries(sources)) {
    const date = lastChanged(files)
    if (date) dates[path] = date
  }
  // The list shows every item, so it is as new as the newest one
  const list = [lastChanged([page('Portfolio')]), ...Object.keys(dates).filter((p) => p.startsWith('/portfolio/')).map((p) => dates[p])]
  dates['/portfolio'] = list.sort().at(-1)
  return dates
}

try {
  await write(join(wwwroot, '_pages', 'lastmod.json'), JSON.stringify(await lastModified(), null, 2))
} catch (e) {
  console.warn(`  prerender: no dates for sitemap.xml (${e.message})`)
}

console.log(`  prerender: ${pages.length + 1} pages written (texts from ${api})`)
