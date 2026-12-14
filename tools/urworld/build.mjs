// build.mjs: makes the Urworld pages at https://urworld.lundqwist.se.
//
//   node tools/urworld/build.mjs [path to the Urworld repo]
//
// The repo defaults to E:\ProjectsCoding\Urworld (next to this repo). The wiki
// is built from the game's own data (packs/basegame), the timeline from its git
// history and the system list from its docs, so running this again after work
// on the game brings the site up to date. Hand-written parts are in content\.
//
// Output: site/client/public/urworld/ (Vite copies it into wwwroot, and the
// site serves it as plain files at https://urworld.lundqwist.se/). The pages
// are committed, so deploying does not need the Urworld repo. Fonts, images
// and urworld.css there are kept; every generated page is written again.

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const GAME = path.resolve(process.argv[2] ?? path.join(here, '..', '..', '..', 'Urworld'))
const PACK = path.join(GAME, 'packs', 'basegame')
const OUT = path.join(here, '..', '..', 'site', 'client', 'public', 'urworld')
const CONTENT = path.join(here, 'content')
// The pages are served at the root of urworld.lundqwist.se (the site maps that
// host onto the files in /urworld, see Program.cs), so links start at /
const BASE = ''

if (!fs.existsSync(path.join(PACK, 'manifest.json'))) {
  console.error(`No Urworld pack found at ${PACK}. Pass the repo path as the first argument.`)
  process.exit(1)
}

// ── Helpers ─────────────────────────────────────────────────────────────────

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Markdown `code` and **bold** in a line of doc text, everything else escaped
const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))

// All content files of one type. Files named example_* are format examples,
// not game content, and are left out.
function load(type) {
  const dir = path.join(PACK, 'data', type)
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('example_'))
    .map((f) => readJson(path.join(dir, f)))
}

const text = readJson(path.join(PACK, 'text', 'en.json')).entries
const t = (key, fallback = '') => text[key] ?? fallback

const short = (id) => id.split(':')[1]
const slug = (id) => short(id).replace(/_/g, '-')
const titleCase = (s) => s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
const nameOf = (obj) => t(obj.name_key, titleCase(short(obj.id)))
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const signed = (n) => (n >= 0 ? `+${n}` : `${n}`)

const icon = (color, extra = '') =>
  `<span class="icon ${extra}" style="background:${esc(color ?? '#555')}" aria-hidden="true"></span>`

function table(headers, rows, numeric = []) {
  const th = headers.map((h, i) => `<th${numeric.includes(i) ? ' class="num"' : ''}>${h}</th>`).join('')
  const body = rows
    .map((r) => `<tr>${r.map((c, i) => `<td${numeric.includes(i) ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`)
    .join('\n')
  return `<div class="table-wrap"><table><thead><tr>${th}</tr></thead><tbody>\n${body}\n</tbody></table></div>`
}

function infobox(title, iconHtml, rows) {
  const trs = rows.filter(Boolean).map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')
  return `<aside class="infobox"><div class="ib-title">${title}</div>${
    iconHtml ? `<div class="ib-icon">${iconHtml}</div>` : ''
  }<table>${trs}</table></aside>`
}

// ── Game data ───────────────────────────────────────────────────────────────

const items = load('items')
const skills = load('skills')
const stats = load('stats')
const powers = load('powers')
const nodes = load('resource_nodes')
const containers = load('containers')
const player = load('characters').find((c) => short(c.id) === 'player')
const movement = load('movement_profiles')[0]
const areas = fs
  .readdirSync(path.join(PACK, 'areas'))
  .filter((f) => f.endsWith('.json') && !f.startsWith('example_'))
  .map((f) => readJson(path.join(PACK, 'areas', f)))

const byId = new Map([...items, ...skills, ...stats, ...powers, ...nodes, ...containers].map((o) => [o.id, o]))

const url = {
  item: (id) => `${BASE}/wiki/items/${slug(id)}/`,
  skill: (id) => `${BASE}/wiki/skills/${slug(id)}/`,
  stat: (id) => `${BASE}/wiki/stats/${slug(id)}/`,
  power: (id) => `${BASE}/wiki/powers/${slug(id)}/`,
  node: (id) => `${BASE}/wiki/resources/${slug(id)}/`,
  map: (id) => `${BASE}/wiki/maps/${slug(id)}/`,
}

const link = (kind, id) => {
  const o = byId.get(id)
  return o ? `<a href="${url[kind](id)}">${esc(nameOf(o))}</a>` : esc(id)
}
const itemLink = (id) => {
  const o = byId.get(id)
  return o ? `${icon(o.icon_color)}<a href="${url.item(id)}">${esc(nameOf(o))}</a>` : esc(id)
}

// Equipment slots in the order the character panel uses
const SLOT_ORDER = [
  'head', 'shoulders', 'back', 'chest', 'wrist', 'hands', 'belt', 'legs', 'boots', 'ring', 'earring',
  'trinket', 'melee_weapon', 'ranged_weapon', 'thrown_weapon', 'pickaxe', 'axe', 'sickle',
]
const slotOf = (item) => item.components?.equippable?.slot
const slotName = (slot) => titleCase(slot)
const toolOf = (item) => item.components?.tool
const modifiersOf = (item) => item.components?.modifiers ?? []
const skillBonusesOf = (item) => item.components?.skill_bonuses ?? []

const nodesDropping = (itemId) => nodes.filter((n) => n.item === itemId)
const nodesForSkill = (skillId) =>
  nodes.filter((n) => n.skill === skillId).sort((a, b) => a.skill_points - b.skill_points)
const toolsForSkill = (skillId) =>
  items.filter((i) => toolOf(i)?.skill === skillId).sort((a, b) => toolOf(a).damage - toolOf(b).damage)
const toolWord = (skillId) => {
  const n = nodes.find((x) => x.skill === skillId)
  return n ? t(n.tool_key, 'tool') : 'tool'
}

// Items a node gives when used up, worked out the same way as the game
// (resource_node.gd): one per health_per_item of health, plus bonus_yield.
const nodeYield = (n) => Math.floor(n.health / (n.health_per_item ?? 20)) + (n.bonus_yield ?? 1)
const hits = (n, damage) => Math.ceil(n.health / damage)
// The multiplier of the Hearty Harvesting power for a skill (1 if there is none)
const hearty = (skillId) =>
  powers.find((p) => p.effect?.type === 'harvest' && p.effect.skill === skillId)?.effect.multiplier ?? 1
const heartyHits = (n, damage) => hits(n, Math.round(damage * hearty(n.skill)))

function itemKind(item) {
  if (toolOf(item)) return 'Tool'
  const slot = slotOf(item)
  if (slot?.endsWith('_weapon')) return 'Weapon'
  if (slot) return ['ring', 'earring', 'trinket'].includes(slot) ? 'Jewellery' : 'Armour'
  if (nodesDropping(item.id).length) return 'Gathered material'
  return 'Other'
}

function bonusText(item) {
  const parts = modifiersOf(item).map((m) =>
    m.operation === 'add' ? `${signed(m.value)} ${link('stat', m.stat)}` : `×${m.value} ${link('stat', m.stat)}`,
  )
  for (const b of skillBonusesOf(item)) parts.push(`${signed(b.value)} ${link('skill', b.skill)}`)
  return parts.join(', ')
}

// Where an item comes from today
function sources(item) {
  const list = []
  if (player.equipped.includes(item.id)) list.push('Worn by the character from the start')
  const inv = player.inventory.find((e) => e.item === item.id)
  if (inv) list.push(`In the starting inventory${inv.count > 1 ? ` (${inv.count})` : ''}`)
  for (const n of nodesDropping(item.id)) list.push(`Gathered from ${link('node', n.id)}`)
  return list
}

// ── Urworld history (git) and docs ──────────────────────────────────────────

function gitTimeline() {
  let out
  try {
    out = execFileSync(
      'git',
      ['-C', GAME, 'log', '--first-parent', 'main', '--date=format:%Y-%m-%d %H:%M', '--format=%ad%x1f%s%x1f%b%x1e'],
      { encoding: 'utf8' },
    )
  } catch {
    console.warn('Could not read the Urworld git history; the timeline will be empty.')
    return []
  }
  return out
    .split('\x1e')
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => {
      const [date, subject, body] = r.split('\x1f')
      const pr = subject.match(/^Merge pull request #(\d+)/)
      const what = pr ? (body ?? '').split('\n')[0].trim() : subject
      return { date, what, pr: pr?.[1] }
    })
    .filter((e) => e.what && !/^Merge (branch|remote)/.test(e.what))
}

// "Status:" paragraph of every docs/systems/*.md
function systemStatuses() {
  const dir = path.join(GAME, 'docs', 'systems')
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const md = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r/g, '')
      const title = (md.match(/^# (.+)$/m)?.[1] ?? f).trim()
      const para = md.match(/^Status: ([\s\S]*?)(?:\n\n|$)/m)?.[1]?.replace(/\n/g, ' ').trim() ?? ''
      const level = /not implemented/i.test(para) ? 'planned' : /stub/i.test(para) ? 'partial' : 'built'
      return { title, status: para, level }
    })
    .sort((a, b) => ['built', 'partial', 'planned'].indexOf(a.level) - ['built', 'partial', 'planned'].indexOf(b.level) || a.title.localeCompare(b.title))
}

function roadmap() {
  const md = fs.readFileSync(path.join(GAME, 'docs', 'roadmap.md'), 'utf8').replace(/\r/g, '')
  return md
    .split(/^## /m)
    .slice(1)
    .map((sec) => {
      const [head, ...rest] = sec.split('\n')
      const lines = rest.join('\n').trim()
      const bullets = [...lines.matchAll(/^- (.+(?:\n  .+)*)/gm)].map((m) => m[1].replace(/\n\s+/g, ' '))
      const prose = lines
        .split('\n\n')
        .filter((p) => p && !p.startsWith('- '))
        .map((p) => p.replace(/\n/g, ' '))
      return { head: head.trim(), bullets, prose, built: /\(built\)/i.test(head) }
    })
}

const openQuestions = () =>
  (fs.readFileSync(path.join(GAME, 'docs', 'open-questions.md'), 'utf8').match(/^\d+\. /gm) ?? []).length

// ── Page frame ──────────────────────────────────────────────────────────────

const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14.5" fill="#0e2147" stroke="#c9a36b" stroke-width="1.5"/><path d="M3.5 19.5 10 12l4.5 5 4-4 10 6.5" fill="none" stroke="#7fb069" stroke-width="1.6" stroke-linejoin="round"/><circle cx="21.5" cy="9" r="2.3" fill="#c9a36b"/></svg>`

// Envelope icon: Bootstrap Icons 1.11.3 (https://icons.getbootstrap.com), MIT License.
const MAIL_ICON = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v.217l7 4.2 7-4.2V4a1 1 0 0 0-1-1zm13 2.383-4.708 2.825L15 11.105zm-.034 6.876-5.64-3.471L8 9.583l-1.326-.795-5.64 3.47A1 1 0 0 0 2 13h12a1 1 0 0 0 .966-.741M1 11.105l4.708-2.897L1 5.383z"/></svg>`

const NAV = [
  ['about', 'About', `${BASE}/about/`],
  ['wiki', 'Wiki', `${BASE}/wiki/`],
  ['status', 'Current status', `${BASE}/status/`],
]

const written = []
const searchIndex = []

function page({ at, title, section, body, description, wikiCategory }) {
  const fullTitle = at === '/' ? 'Urworld' : `${title} · Urworld`
  const nav = NAV.map(
    ([key, label, href]) => `<a href="${href}"${section === key ? ' aria-current="page"' : ''}>${label}</a>`,
  ).join('\n        ')
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(description ?? 'Urworld: a moddable multiplayer 3D RPG built with Godot.')}">
  <meta name="theme-color" content="#0e2147">
  <link rel="icon" type="image/svg+xml" href="${BASE}/favicon.svg">
  <link rel="preload" href="${BASE}/fonts/raleway-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${BASE}/urworld.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="site-header-inner">
      <a class="brand" href="${BASE}/">${LOGO}Urworld</a>
      <nav class="site-nav" aria-label="Main">
        ${nav}
      </nav>
    </div>
  </header>
  <main id="main">
${body}
  </main>
  <footer class="site-footer">
    <a href="mailto:bjarne@lundqwist.se">${MAIL_ICON}bjarne@lundqwist.se</a>
    <a class="home-link" href="https://lundqwist.se/">Lundqwist.se</a>
  </footer>
</body>
</html>
`
  const file = path.join(OUT, ...at.split('/').filter(Boolean), 'index.html')
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html)
  written.push(at)
  if (wikiCategory) searchIndex.push({ t: title, u: `${BASE}${at}`, c: wikiCategory })
}

// The hand-written fragment content/<name>.html, with <!-- @key --> markers
// replaced by generated HTML.
function content(name, parts = {}) {
  let html = fs.readFileSync(path.join(CONTENT, `${name}.html`), 'utf8')
  for (const [key, value] of Object.entries(parts)) html = html.replaceAll(`<!-- @${key} -->`, value)
  const left = html.match(/<!-- @\w+ -->/)
  if (left) throw new Error(`${name}.html: nothing given for ${left[0]}`)
  return html
}

// ── Wiki frame ──────────────────────────────────────────────────────────────

const WIKI_NAV = [
  ['Start', [
    ['Main page', '/wiki/'],
    ['How the game works', '/wiki/how-it-works/'],
    ['Controls', '/wiki/controls/'],
  ]],
  ['Game', [
    ['Items', '/wiki/items/'],
    ['Skills', '/wiki/skills/'],
    ['Powers (spells)', '/wiki/powers/'],
    ['Stats', '/wiki/stats/'],
    ['Resources', '/wiki/resources/'],
    ['Storage boxes', '/wiki/storage/'],
  ]],
  ['World', [
    ['Characters', '/wiki/characters/'],
    ['Maps', '/wiki/maps/'],
  ]],
  ['Making mods', [
    ['Modding', '/wiki/modding/'],
  ]],
]

function wikiPage({ at, title, crumbs = [], body, category, description }) {
  // The sidebar entry for this page, or for the list page it belongs to
  const current = WIKI_NAV.flatMap(([, l]) => l).map(([, h]) => h)
    .filter((h) => at.startsWith(h) && h !== '/wiki/' || at === h)
    .sort((a, b) => b.length - a.length)[0]
  const side = WIKI_NAV.map(
    ([head, list]) =>
      `<h2>${head}</h2><ul>${list
        .map(([label, href]) => `<li><a href="${BASE}${href}"${href === current ? ' aria-current="page"' : ''}>${label}</a></li>`)
        .join('')}</ul>`,
  ).join('')
  const crumbHtml = [['Wiki', '/wiki/'], ...crumbs]
    .map(([label, href]) => `<a href="${BASE}${href}">${esc(label)}</a>`)
    .join(' › ')
  page({
    at,
    title,
    section: 'wiki',
    description,
    wikiCategory: category,
    body: `    <div class="wiki">
      <div class="wiki-side" id="wiki-side">
        <div class="wiki-search">
          <label class="muted small" for="wiki-q">Search the wiki</label>
          <input id="wiki-q" type="search" placeholder="Copper, Mining, Sprint…" autocomplete="off">
          <ul class="search-results" id="wiki-results"></ul>
        </div>
        <button class="wiki-menu-toggle" type="button" aria-expanded="false" aria-controls="wiki-side">Wiki menu</button>
        <nav aria-label="Wiki">${side}</nav>
      </div>
      <article class="wiki-article">
        ${at === '/wiki/' ? '' : `<div class="breadcrumb">${crumbHtml}</div>`}
        <h1>${esc(title)}</h1>
${body}
      </article>
    </div>
    <script src="${BASE}/wiki.js" defer></script>`,
  })
}

// ── Build ───────────────────────────────────────────────────────────────────

// Remove the pages from the last build (keeps fonts, images and the stylesheet)
for (const entry of ['index.html', '404.html', 'about', 'status', 'wiki']) {
  fs.rmSync(path.join(OUT, entry), { recursive: true, force: true })
}

const timeline = gitTimeline()
const systems = systemStatuses()
const phases = roadmap()

// Landing page
{
  const latest = timeline
    .slice(0, 5)
    .map((e) => `<li><span class="when">${esc(e.date)}</span><span class="what">${esc(e.what)}</span></li>`)
    .join('\n')
  page({
    at: '/',
    title: 'Urworld',
    description: 'Urworld: a moddable multiplayer 3D RPG built with Godot. About the game, its wiki and its current status.',
    body: content('home', { latest }),
  })
}

// Sent with status 404 for addresses on urworld.lundqwist.se that don't exist
page({
  at: '/404/',
  title: 'Page not found',
  body: `    <h1>Page not found</h1>
    <p class="lead">There is no page at this address.</p>
    <p><a href="/">Urworld start page</a> · <a href="/wiki/">Wiki</a> · <a href="/status/">Current status</a></p>`,
})
fs.renameSync(path.join(OUT, '404', 'index.html'), path.join(OUT, '404.html'))
fs.rmdirSync(path.join(OUT, '404'))

page({ at: '/about/', title: 'About', section: 'about', description: 'What Urworld is and the ideas it is built on.', body: content('about') })

// Status page
{
  const counts = { built: 0, partial: 0, planned: 0 }
  for (const s of systems) counts[s.level]++
  const total = systems.length
  const pct = (n) => ((100 * n) / total).toFixed(1)
  const badge = { built: ['badge-built', 'Built'], partial: ['badge-partial', 'Stub'], planned: ['badge-planned', 'Planned'] }
  const systemRows = systems.map((s) => [
    esc(s.title),
    `<span class="badge ${badge[s.level][0]}">${badge[s.level][1]}</span>`,
    inline(s.status),
  ])
  const progress = `<div class="progress" role="img" aria-label="${counts.built} of ${total} systems built, ${counts.partial} stubs, ${counts.planned} planned"><span class="p-built" style="width:${pct(counts.built)}%"></span><span class="p-partial" style="width:${pct(counts.partial)}%"></span></div>
<div class="legend"><span><i style="background:var(--green)"></i>${counts.built} built</span><span><i style="background:var(--amber)"></i>${counts.partial} stubs</span><span><i style="background:var(--navy-light)"></i>${counts.planned} planned</span></div>`

  // Done so far, newest first, one heading per day
  let done = ''
  let day = ''
  for (const e of timeline) {
    const [d, time] = e.date.split(' ')
    if (d !== day) {
      if (day) done += '</ol>'
      day = d
      done += `<p class="day-heading">${esc(d)}</p><ol class="timeline">`
    }
    done += `<li><span class="when">${esc(time)}${e.pr ? ` · pull request ${esc(e.pr)}` : ''}</span><span class="what">${esc(e.what)}</span></li>`
  }
  if (day) done += '</ol>'

  const future = phases
    .filter((p) => !p.built)
    .map((p, i) => {
      const body = [...p.prose.map((x) => `<span class="detail">${inline(x)}</span>`)]
      if (p.bullets.length) body.push(`<ul>${p.bullets.map((b) => `<li>${inline(b)}</li>`).join('')}</ul>`)
      return `<li${i === 0 ? ' class="next"' : ''}>${i === 0 ? '<span class="when"><span class="badge badge-now">Next</span></span>' : ''}<span class="what">${inline(p.head)}</span>${body.join('')}</li>`
    })
    .join('\n')
  const current = phases.find((p) => p.built)

  page({
    at: '/status/',
    title: 'Current status',
    section: 'status',
    description: 'Where Urworld is right now: what is built, the timeline so far and the plan ahead.',
    body: content('status', {
      current: current ? `<p>${inline(current.prose.join(' '))}</p>` : '',
      progress,
      systems: table(['System', 'State', 'Notes'], systemRows),
      done,
      future,
      questions: String(openQuestions()),
      commits: String(timeline.length),
    }),
  })
}

// ── Wiki: main and hand-written pages ───────────────────────────────────────

wikiPage({
  at: '/wiki/',
  title: 'Urworld Wiki',
  category: 'Wiki',
  description: 'The Urworld wiki: items, skills, powers, stats, characters, maps and how the game works.',
  body: content('wiki-main', {
    items: String(items.length),
    skills: String(skills.length),
    powers: String(powers.length),
    stats: String(stats.length),
    nodes: String(nodes.length),
    boxes: String(containers.length),
    maps: String(areas.length),
  }),
})
wikiPage({ at: '/wiki/how-it-works/', title: 'How the game works', category: 'Guide', body: content('how-it-works') })
wikiPage({ at: '/wiki/controls/', title: 'Controls', category: 'Guide', body: content('controls') })
wikiPage({ at: '/wiki/modding/', title: 'Modding', category: 'Guide', body: content('modding') })

// ── Wiki: items ─────────────────────────────────────────────────────────────

{
  const kinds = ['Armour', 'Jewellery', 'Weapon', 'Tool', 'Gathered material', 'Other']
  const groups = kinds.map((k) => [k, items.filter((i) => itemKind(i) === k)]).filter(([, l]) => l.length)
  const sortBySlot = (a, b) =>
    SLOT_ORDER.indexOf(slotOf(a)) - SLOT_ORDER.indexOf(slotOf(b)) || nameOf(a).localeCompare(nameOf(b))
  let body = `<p class="lead">Every item in the base game: ${plural(items.length, 'item', 'items')}. Equipment is worn in a slot on the character panel (<kbd>C</kbd>); everything else sits in the inventory (<kbd>I</kbd>).</p>
<ul class="chips">${groups.map(([k]) => `<li><a href="#${k.toLowerCase().replace(/ /g, '-')}">${k}</a></li>`).join('')}</ul>`
  for (const [kind, list] of groups) {
    list.sort(kind === 'Gathered material' || kind === 'Other' ? (a, b) => nameOf(a).localeCompare(nameOf(b)) : sortBySlot)
    body += `<h2 id="${kind.toLowerCase().replace(/ /g, '-')}">${kind}</h2>`
    if (kind === 'Tool') {
      body += table(['Item', 'Slot', 'Skill', 'Damage per hit'], list.map((i) => [
        itemLink(i.id), slotName(slotOf(i)), link('skill', toolOf(i).skill), toolOf(i).damage,
      ]), [3])
    } else if (kind === 'Gathered material') {
      body += table(['Item', 'Gathered from', 'Stack'], list.map((i) => [
        itemLink(i.id), nodesDropping(i.id).map((n) => link('node', n.id)).join(', '), i.max_stack,
      ]), [2])
    } else if (kind === 'Other') {
      body += table(['Item', 'Stack'], list.map((i) => [itemLink(i.id), i.max_stack]), [1])
    } else {
      body += table(['Item', 'Slot', 'Bonuses'], list.map((i) => [itemLink(i.id), slotName(slotOf(i)), bonusText(i) || '–']))
    }
    if (kind === 'Weapon') body += `<p class="note">Combat is an early test: the fight uses the club you hold with <kbd>F1</kbd> (left click to swing), so worn weapon items do not take part in fighting yet.</p>`
  }
  body += `<h2>Equipment slots</h2><p>The character has these slots: ${SLOT_ORDER.map((s) => slotName(s).toLowerCase()).join(', ')}. There are two ring, two earring and two trinket slots. Pickaxe, axe and sickle have slots of their own, so gathering tools never take the place of a weapon.</p>`
  wikiPage({ at: '/wiki/items/', title: 'Items', category: 'Category', body })

  for (const i of items) {
    const kind = itemKind(i)
    const tool = toolOf(i)
    const slot = slotOf(i)
    const box = infobox(esc(nameOf(i)), icon(i.icon_color, 'big'), [
      ['Type', kind],
      slot && ['Slot', slotName(slot)],
      tool && ['Skill', link('skill', tool.skill)],
      tool && ['Damage per hit', tool.damage],
      bonusText(i) && ['Bonuses', bonusText(i)],
      ['Stack size', i.max_stack],
      ['ID', `<code>${esc(i.id)}</code>`],
    ])
    let body = box
    const name = esc(nameOf(i))
    if (tool) {
      body += `<p><strong>${name}</strong> is a ${esc(toolWord(tool.skill))} for ${link('skill', tool.skill)}. Wear it in the ${esc(slotName(slot).toLowerCase())} slot and press <kbd>E</kbd> by a node to hit it for ${tool.damage} damage.</p>`
      const list = nodesForSkill(tool.skill)
      if (list.length) {
        body += `<h2>Hits per node</h2>${table(['Node', 'Health', 'Hits', 'With Hearty Harvesting'], list.map((n) => [
          link('node', n.id), n.health, hits(n, tool.damage), heartyHits(n, tool.damage),
        ]), [1, 2, 3])}`
      }
    } else if (slot) {
      body += `<p><strong>${name}</strong> is worn in the ${esc(slotName(slot).toLowerCase())} slot.${bonusText(i) ? ` While it is worn it gives ${bonusText(i)}.` : ''}</p>`
      if (skillBonusesOf(i).length) {
        body += `<p>A skill bonus adds levels while the item is worn. They count towards powers that need a skill level, but are not trained levels and go away when the item comes off.</p>`
      }
      if (kind === 'Weapon') body += `<p class="note">Combat is an early test: the fight uses the club you hold with <kbd>F1</kbd> (left click to swing), so worn weapon items do not take part in fighting yet.</p>`
      if (i.max_stack > 1) body += `<p>Up to ${i.max_stack} stack in one slot.</p>`
    } else if (kind === 'Gathered material') {
      body += `<p><strong>${name}</strong> is gathered with ${nodesDropping(i.id).map((n) => `${link('skill', n.skill)} from ${link('node', n.id)}`).join(' and ')}. Up to ${i.max_stack} stack in one slot.</p>`
      body += `<p class="note planned">Crafting is planned but not in the game yet, so materials have no use so far.</p>`
    } else {
      body += `<p><strong>${name}</strong> stacks up to ${i.max_stack}. It has no use in the game yet.</p>`
    }
    const src = sources(i)
    if (src.length) body += `<h2>How to get it</h2><ul>${src.map((s) => `<li>${s}</li>`).join('')}</ul>`
    wikiPage({
      at: `/wiki/items/${slug(i.id)}/`,
      title: nameOf(i),
      crumbs: [['Items', '/wiki/items/']],
      category: 'Item',
      body,
    })
  }
}

// ── Wiki: skills ────────────────────────────────────────────────────────────

{
  const rows = skills.map((s) => {
    const list = nodesForSkill(s.id)
    return [
      link('skill', s.id),
      esc(titleCase(toolWord(s.id))),
      list.map((n) => link('node', n.id)).join(', '),
      s.max_level,
    ]
  })
  let body = `<p class="lead">Skills are trained by doing. Right now the three gathering skills exist; each is raised by using up resource nodes with the right tool.</p>
${table(['Skill', 'Tool', 'Trained on', 'Max level'], rows, [3])}
<h2>How skills rise</h2>
<p>Hit a node with the tool for its skill until its health runs out. When it is used up, the skill rises by the node's skill points: 1 for the easiest nodes and up to 5 for the hardest. A worn item can add levels on top (the ${link('item', 'basegame:silver_ring')} adds 5 Mining); those count towards powers but are not trained.</p>
<h2>Unlocks</h2>
${table(['Skill', 'Level', 'Power'], powers.filter((p) => p.unlock).sort((a, b) => a.unlock.skill.localeCompare(b.unlock.skill) || a.unlock.level - b.unlock.level).map((p) => [link('skill', p.unlock.skill), p.unlock.level, link('power', p.id)]), [1])}
<p class="note">Skill levels go into the save file (<kbd>Ctrl</kbd>+<kbd>S</kbd>, and when the game closes) and come back with <kbd>Ctrl</kbd>+<kbd>L</kbd>. Combat and crafting skills are planned (the skill system is generic, so they are just more data).</p>`
  wikiPage({ at: '/wiki/skills/', title: 'Skills', category: 'Category', body })

  for (const s of skills) {
    const list = nodesForSkill(s.id)
    const tools = toolsForSkill(s.id)
    const unlocks = powers.filter((p) => p.unlock?.skill === s.id).sort((a, b) => a.unlock.level - b.unlock.level)
    const boosts = items.filter((i) => skillBonusesOf(i).some((b) => b.skill === s.id))
    let body = infobox(esc(nameOf(s)), '', [
      ['Max level', s.max_level],
      ['Tool', esc(titleCase(toolWord(s.id)))],
      ['Nodes', list.length],
      ['ID', `<code>${esc(s.id)}</code>`],
    ])
    body += `<p><strong>${esc(nameOf(s))}</strong> is a gathering skill. Wear a ${esc(toolWord(s.id))}, walk up to a node and press <kbd>E</kbd> to hit it. Every 20 health knocks an item loose and the last hit gives one more. When the node is used up, ${esc(nameOf(s))} rises by the node's skill points. Nodes come back after a minute.</p>`
    body += `<h2>Nodes</h2>${table(['Node', 'Gives', 'Skill points', 'Health', 'Items'], list.map((n) => [
      link('node', n.id), itemLink(n.item), signed(n.skill_points), n.health, nodeYield(n),
    ]), [2, 3, 4])}`
    if (tools.length) {
      body += `<h2>Tools</h2>${table(['Tool', 'Damage', ...list.map((n) => `Hits: ${esc(nameOf(n))}`)], tools.map((i) => [
        itemLink(i.id), toolOf(i).damage, ...list.map((n) => hits(n, toolOf(i).damage)),
      ]), [1, ...list.map((_, k) => k + 2)])}`
    }
    if (unlocks.length) {
      body += `<h2>Powers</h2>${table(['Level', 'Power', 'Effect'], unlocks.map((p) => [
        p.unlock.level, link('power', p.id), esc(t(p.description_key)),
      ]), [0])}<p>An unlocked power goes into the first free action bar slot. It locks again if the level drops below what it needs (for example when an item that adds levels comes off).</p>`
    }
    if (boosts.length) {
      body += `<h2>Items that add to it</h2><ul>${boosts.map((i) => `<li>${itemLink(i.id)}: ${skillBonusesOf(i).filter((b) => b.skill === s.id).map((b) => signed(b.value)).join(', ')}</li>`).join('')}</ul>`
    }
    wikiPage({ at: `/wiki/skills/${slug(s.id)}/`, title: nameOf(s), crumbs: [['Skills', '/wiki/skills/']], category: 'Skill', body })
  }
}

// ── Wiki: powers ────────────────────────────────────────────────────────────

const categoryOf = (p) =>
  p.category_key ? t(p.category_key, 'Other') : p.unlock?.skill || p.effect?.skill ? nameOf(byId.get(p.unlock?.skill ?? p.effect.skill)) : 'Other'
const effectName = { speed: 'Speed', jump: 'Jump', recall: 'Recall', reveal: 'Reveal', harvest: 'Harvest' }
const secs = (n) => (n >= 60 && n % 60 === 0 ? plural(n / 60, 'minute', 'minutes') : plural(n, 'second', 'seconds'))
{
  const rows = powers
    .slice()
    .sort((a, b) => (a.unlock ? 1 : 0) - (b.unlock ? 1 : 0) || (a.unlock?.level ?? 0) - (b.unlock?.level ?? 0) || nameOf(a).localeCompare(nameOf(b)))
    .map((p) => [
      `${icon(p.icon_color, 'round')}${link('power', p.id)}`,
      esc(categoryOf(p)),
      esc(t(p.description_key)),
      secs(p.cooldown_seconds),
      p.unlock ? `${esc(nameOf(byId.get(p.unlock.skill)))} ${p.unlock.level}` : 'From the start',
    ])
  const body = `<p class="lead">Powers are the game's abilities (its spells). Put them on the action bar and press <kbd>1</kbd>–<kbd>9</kbd> to use them. <kbd>P</kbd> lists every power you know, with a tab per category.</p>
${table(['Power', 'Category', 'Effect', 'Cooldown', 'Unlocked by'], rows)}
<h2>Using powers</h2>
<ul>
<li>The action bar along the bottom has 9 slots. Drag a power from the powers list (<kbd>P</kbd>) onto a slot, drag between slots, and right-click a slot to empty it.</li>
<li>A power that needs a skill level unlocks by itself and goes into the first free slot.</li>
<li>Cooldowns count from when the power is used.</li>
<li>Running effects are listed left of the minimap with the time left and a shrinking bar.</li>
</ul>
<h2>Effect types</h2>
<p>A power is data: an effect type plus its numbers, a cooldown, a colour and texts. The effect types are part of the game's code, and packs and mods combine them with their own values.</p>
${table(['Type', 'What it does'], [
    ['Speed', 'Multiplies movement speed for a while.'],
    ['Jump', 'Multiplies jump strength for a while.'],
    ['Recall', 'Takes the character back to the starting point.'],
    ['Reveal', "Shows one skill's nodes on the minimap for a while."],
    ['Harvest', "Multiplies one skill's tool damage for a while."],
  ])}
<p class="note planned">Combat spells (damage, healing, buffs and debuffs on others) are planned with the combat phase.</p>`
  wikiPage({ at: '/wiki/powers/', title: 'Powers (spells)', category: 'Category', body })

  for (const p of powers) {
    const e = p.effect
    let body = infobox(esc(nameOf(p)), icon(p.icon_color, 'big round'), [
      ['Category', esc(categoryOf(p))],
      ['Effect type', effectName[e.type] ?? esc(e.type)],
      e.multiplier && ['Strength', `×${e.multiplier}`],
      e.duration_seconds && ['Lasts', secs(e.duration_seconds)],
      ['Cooldown', secs(p.cooldown_seconds)],
      e.skill && ['Skill', link('skill', e.skill)],
      ['Unlocked by', p.unlock ? `${link('skill', p.unlock.skill)} ${p.unlock.level}` : 'Known from the start'],
      p.short_name_key && ['Short name', esc(t(p.short_name_key))],
      ['ID', `<code>${esc(p.id)}</code>`],
    ])
    body += `<p class="lead">${esc(t(p.description_key))}</p>`
    if (p.unlock) {
      body += `<p><strong>${esc(nameOf(p))}</strong> unlocks when ${link('skill', p.unlock.skill)} reaches ${p.unlock.level}, and then goes into the first free slot on the action bar. Levels from worn items count.</p>`
    } else {
      body += `<p>The character knows <strong>${esc(nameOf(p))}</strong> from the start.${player.action_bar.includes(p.id) ? ` It starts in slot ${player.action_bar.indexOf(p.id) + 1} of the action bar.` : ' Drag it from the powers list (<kbd>P</kbd>) onto the action bar to use it.'}</p>`
    }
    if (e.type === 'reveal') {
      body += `<p>While it runs, the ${esc(nameOf(byId.get(e.skill)))} nodes nearby show on the minimap: ${nodesForSkill(e.skill).map((n) => link('node', n.id)).join(', ')}. Without a reveal power running, nodes do not show on the minimap at all.</p>`
    }
    if (e.type === 'harvest') {
      body += `<p>While it runs, every ${esc(toolWord(e.skill))} hit does ${e.multiplier} times its damage, so nodes are used up in fewer hits. See the hit counts on the ${link('skill', e.skill)} page.</p>`
    }
    wikiPage({ at: `/wiki/powers/${slug(p.id)}/`, title: nameOf(p), crumbs: [['Powers', '/wiki/powers/']], category: 'Power', body })
  }
}

// ── Wiki: stats ─────────────────────────────────────────────────────────────

{
  const givers = (statId) => items.filter((i) => modifiersOf(i).some((m) => m.stat === statId))
  const body = `<p class="lead">Every character has these stats. They are shown in the character panel (<kbd>C</kbd>).</p>
${table(['Stat', 'Base value', 'Items that add to it'], stats.map((s) => [link('stat', s.id), s.base, givers(s.id).length]), [1, 2])}
<h2>How a stat is worked out</h2>
<p>Value = (base + bonuses from worn items and mods) × multipliers from items and mods, kept within the stat's lowest and highest value. Additions always come before multipliers.</p>
<p class="note planned">The first combat test does not use stats yet: everyone has 100 hit points and the club always hits for the same damage. Mods can already read and change every stat (see <a href="${BASE}/wiki/modding/">Modding</a>).</p>`
  wikiPage({ at: '/wiki/stats/', title: 'Stats', category: 'Category', body })

  for (const s of stats) {
    const list = givers(s.id)
    let body = infobox(esc(nameOf(s)), '', [
      ['Base value', s.base],
      s.min !== undefined && ['Lowest', s.min],
      s.max !== undefined && ['Highest', s.max],
      ['ID', `<code>${esc(s.id)}</code>`],
    ])
    body += `<p><strong>${esc(nameOf(s))}</strong> starts at ${s.base}${s.min !== undefined ? ` and never goes below ${s.min}` : ''}.</p>`
    if (list.length) {
      const total = list.reduce((sum, i) => sum + modifiersOf(i).filter((m) => m.stat === s.id && m.operation === 'add').reduce((a, m) => a + m.value, 0), 0)
      body += `<h2>Items that add to it</h2>${table(['Item', 'Slot', 'Bonus'], list
        .sort((a, b) => SLOT_ORDER.indexOf(slotOf(a)) - SLOT_ORDER.indexOf(slotOf(b)))
        .map((i) => [itemLink(i.id), slotName(slotOf(i)), modifiersOf(i).filter((m) => m.stat === s.id).map((m) => (m.operation === 'add' ? signed(m.value) : `×${m.value}`)).join(', ')]), [2])}
<p class="muted small">All of them together add ${signed(total)}, but some share a slot, so not all can be worn at once.</p>`
    } else {
      body += `<p>No item adds to it yet.</p>`
    }
    wikiPage({ at: `/wiki/stats/${slug(s.id)}/`, title: nameOf(s), crumbs: [['Stats', '/wiki/stats/']], category: 'Stat', body })
  }
}

// ── Wiki: resource nodes ────────────────────────────────────────────────────

{
  let body = `<p class="lead">Resource nodes are the ore veins, trees and flower patches you gather from. Each needs its tool worn, takes several hits and comes back after a while.</p>
<h2>How gathering works</h2>
<ul>
<li>Wear the right tool (pickaxe, axe or sickle; each has its own slot) and press <kbd>E</kbd> near the node. Without the tool nothing happens.</li>
<li>Every hit takes the tool's damage from the node's health. Every 20 health lost knocks one item loose, and the last hit gives one extra.</li>
<li>When its health is gone the node is used up and the skill rises by its skill points. It comes back after its respawn time, but not while you stand on its spot.</li>
<li>A hit whose items would not fit in the inventory is refused.</li>
<li>Spots pick a random node type each time they spawn, avoiding types already standing at the other spots of their group.</li>
</ul>`
  for (const s of skills) {
    body += `<h2>${esc(nameOf(s))}</h2>${table(['Node', 'Gives', 'Skill points', 'Health', 'Items', 'Respawn'], nodesForSkill(s.id).map((n) => [
      `${icon(n.color)}${link('node', n.id)}`, itemLink(n.item), signed(n.skill_points), n.health, nodeYield(n), secs(n.respawn_seconds),
    ]), [2, 3, 4])}`
  }
  wikiPage({ at: '/wiki/resources/', title: 'Resources', category: 'Category', body })

  for (const n of nodes) {
    const tools = toolsForSkill(n.skill)
    let body = infobox(esc(nameOf(n)), icon(n.color, 'big'), [
      ['Skill', link('skill', n.skill)],
      ['Tool', esc(titleCase(t(n.tool_key, 'tool')))],
      ['Action', esc(t(n.action_key, ''))],
      ['Gives', itemLink(n.item)],
      ['Health', n.health],
      ['Items', nodeYield(n)],
      ['Skill points', signed(n.skill_points)],
      ['Respawn', secs(n.respawn_seconds)],
      ['Reach', `${n.reach} m`],
      ['ID', `<code>${esc(n.id)}</code>`],
    ])
    body += `<p><strong>${esc(nameOf(n))}</strong> is gathered with ${link('skill', n.skill)}. ${esc(t(n.action_key, 'Hit'))} it with a ${esc(t(n.tool_key, 'tool'))} (<kbd>E</kbd> within ${n.reach} m). It has ${n.health} health and gives ${nodeYield(n)} ${link('item', n.item)} in all: one per ${n.health_per_item ?? 20} health and ${n.bonus_yield ?? 1} more when it is used up. Then ${esc(nameOf(byId.get(n.skill)))} rises by ${n.skill_points}.</p>`
    if (n.solid_radius === 0) body += `<p>It is not solid: you can walk through it.</p>`
    if (tools.length) {
      body += `<h2>Hits needed</h2>${table(['Tool', 'Damage', 'Hits', 'With Hearty Harvesting'], tools.map((i) => [
        itemLink(i.id), toolOf(i).damage, hits(n, toolOf(i).damage), heartyHits(n, toolOf(i).damage),
      ]), [1, 2, 3])}`
    }
    const where = areas.filter((a) => (a.resource_groups ?? []).some((g) => g.pool.some((p) => p.node === n.id)))
    if (where.length) body += `<h2>Where</h2><p>Can spawn in: ${where.map((a) => `<a href="${url.map(a.id)}">${esc(nameOf(a))}</a>`).join(', ')}.</p>`
    wikiPage({ at: `/wiki/resources/${slug(n.id)}/`, title: nameOf(n), crumbs: [['Resources', '/wiki/resources/']], category: 'Resource', body })
  }
}

// ── Wiki: storage boxes ─────────────────────────────────────────────────────

wikiPage({
  at: '/wiki/storage/',
  title: 'Storage boxes',
  category: 'Category',
  body: `<p class="lead">Boxes hold items outside the inventory.</p>
${table(['Box', 'Slots'], containers.sort((a, b) => a.slots - b.slots).map((c) => [`${icon(c.color)}${esc(nameOf(c))}`, c.slots]), [1])}
<h2>Using a box</h2>
<ul>
<li>Press <kbd>E</kbd> near a box to open it together with the inventory. <kbd>E</kbd> again, the X, <kbd>Esc</kbd> or walking away closes it.</li>
<li>Drag stacks between the box and the inventory, or right-click a stack to move it across. A worn item is taken off into the inventory first.</li>
</ul>
<p class="note">Box contents are not saved yet: the boxes are empty every time the game starts.</p>
<p>The <a href="${BASE}/wiki/maps/test-yard/">Test yard</a> has one of each, on the ground beside the platform.</p>`,
})

// ── Wiki: characters ────────────────────────────────────────────────────────

// The creatures' numbers are constants in the game's code
function constants(...parts) {
  const file = path.join(GAME, 'project', 'simulation', ...parts)
  const src = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
  return (name) => src.match(new RegExp(`const ${name}: \\w+ = ([\\d.]+)`))?.[1]
}
const npc = (() => {
  const num = constants('ai', 'npc_spawn_point.gd')
  return { min: num('MIN_INTERVAL'), max: num('MAX_INTERVAL'), cap: num('MAX_NPCS'), speed: num('WANDER_SPEED') }
})()
const hostile = (() => {
  const num = constants('ai', 'hostile_spawn_point.gd')
  return { min: num('MIN_INTERVAL'), max: num('MAX_INTERVAL'), cap: num('MAX_HOSTILES'), near: num('ANCHOR_MIN'), far: num('ANCHOR_MAX') }
})()
const hp = constants('combat', 'hit_points.gd')('DEFAULT_MAX')

wikiPage({
  at: '/wiki/characters/',
  title: 'Characters',
  category: 'Category',
  body: `<p class="lead">The people and creatures of Urworld. So far there is the player character and two kinds of test creature.</p>
<div class="cat-grid">
<a class="card" href="${BASE}/wiki/characters/player/"><h3>The player character</h3><p>Your character: stats, starting gear, skills, powers and how it moves.</p></a>
<a class="card" href="${BASE}/wiki/characters/hostile/"><h3>Hostile</h3><p>A copy of the player that attacks you with a club.</p></a>
<a class="card" href="${BASE}/wiki/characters/red-blob/"><h3>Red blob</h3><p>A test creature that wanders around the yard.</p></a>
</div>
<p class="note planned">Animated characters on a shared skeleton, creature types defined as data, and AI with senses and goals are planned.</p>`,
})

{
  const m = movement
  const body = `${infobox('Player character', icon('#d8a13a', 'big round'), [
    hp && ['Hit points', hp],
    ['Inventory', `${player.inventory_slots} slots`],
    ['Stats', player.stats.length],
    ['Skills', player.skills.length],
    ['Powers', player.powers.length],
    ['Height', `${m.stand_height} m`],
  ])}
<p>The character you play. In the test build it is drawn as a simple capsule with an arm that holds the current weapon (<kbd>F1</kbd> club, <kbd>F2</kbd> revolver, <kbd>F3</kbd> nothing).</p>
<h2>Fighting</h2>
<p>Hold the club (<kbd>F1</kbd>) and left-click to swing. The character has ${hp ?? 100} hit points; at 0 it starts over at the beginning of the yard. See <a href="${BASE}/wiki/characters/hostile/">Hostile</a>.</p>
<h2>Stats</h2>
${table(['Stat', 'Base value'], player.stats.map((id) => [link('stat', id), byId.get(id)?.base ?? '']), [1])}
<h2>Starting equipment</h2>
${table(['Item', 'Slot'], player.equipped.map((id) => [itemLink(id), slotName(slotOf(byId.get(id)) ?? '')]))}
<h2>Starting inventory</h2>
<ul class="columns">${player.inventory.map((e) => `<li>${itemLink(e.item)}${e.count > 1 ? ` ×${e.count}` : ''}</li>`).join('')}</ul>
<h2>Skills and powers</h2>
<p>Skills: ${player.skills.map((id) => link('skill', id)).join(', ')}, all starting at 0.</p>
<p>Powers: ${player.powers.map((id) => link('power', id)).join(', ')}. ${player.action_bar.map((id) => link('power', id)).join(' and ')} start on the action bar; the rest unlock with skill levels.</p>
<h2>Movement</h2>
${table(['', 'Speed', 'Height'], [
    ['Walk', `${m.walk_speed} m/s`, `${m.stand_height} m`],
    ['Run (<kbd>Shift</kbd>)', `${m.run_speed} m/s`, `${m.stand_height} m`],
    ['Sneak (<kbd>Ctrl</kbd>)', `${m.sneak_speed} m/s`, `${m.sneak_height} m`],
    ['Crawl (<kbd>Z</kbd>)', `${m.crawl_speed} m/s`, `${m.crawl_height} m`],
    ['Climb onto a ledge', `${m.climb_speed} m/s`, `up to ${m.climb_reach} m above the feet`],
  ])}
<p>Jumping (<kbd>Space</kbd>) works only while standing. In the air you can still steer a little. Moving towards a flat top no higher than ${m.climb_reach} m above your feet (about your middle) while falling or at the top of a jump grabs the edge and climbs up. You can only stand up from sneaking or crawling where there is room.</p>
<p class="muted small">All of these numbers come from the movement profile <code>${esc(m.id)}</code>, so a mod can change them.</p>`
  wikiPage({ at: '/wiki/characters/player/', title: 'The player character', crumbs: [['Characters', '/wiki/characters/']], category: 'Character', body })
}

wikiPage({
  at: '/wiki/characters/hostile/',
  title: 'Hostile',
  crumbs: [['Characters', '/wiki/characters/']],
  category: 'Character',
  body: `${infobox('Hostile', icon('#8a8f98', 'big round'), [
    hp && ['Hit points', hp],
    ['Weapon', 'Club'],
    hostile.cap && ['At most', `${hostile.cap} at a time`],
    ['Hostile', 'Yes'],
  ])}
<p>The first enemy: a copy of the player's capsule that carries a club. One appears ${hostile.near && hostile.far ? `${hostile.near}–${hostile.far} m from the start` : 'near the start'} as soon as the game begins${hostile.min && hostile.max ? `, and another every ${hostile.min}–${hostile.max} seconds` : ''}${hostile.cap ? `, up to ${hostile.cap}` : ''}.</p>
<p>A hostile notices you within 10 m, runs up to club reach and swings for as long as you stay close. For now most of its strikes miss. It moves by the same rules as you do and has the same ${hp ?? 100} hit points. When its hit points run out it disappears.</p>
<h2>Fighting back</h2>
<p>Hold the club with <kbd>F1</kbd> and left-click to swing (the mouse must be captured). A hit does 20 damage, so five hits take a hostile down. If your own hit points run out, you start over at the beginning of the yard.</p>
<p class="note planned">This is a first test of melee fighting. The full damage pipeline, with damage types, resistances from stats, ranged and magic attacks, and status effects, is planned.</p>`,
})

wikiPage({
  at: '/wiki/characters/red-blob/',
  title: 'Red blob',
  crumbs: [['Characters', '/wiki/characters/']],
  category: 'Character',
  body: `${infobox('Red blob', icon('#c0392b', 'big round'), [
    npc.speed && ['Speed', `${npc.speed} m/s`],
    npc.cap && ['At most', `${npc.cap} at a time`],
    ['Hostile', 'No'],
  ])}
<p>A red ball that wanders around the yard. It is the first test of creatures in the game: one appears near you as soon as the game starts${npc.min && npc.max ? `, and another every ${npc.min}–${npc.max} seconds` : ', and more appear over time'}${npc.cap ? `, up to ${npc.cap}` : ''}.</p>
<p>Each blob picks a random direction now and then and walks. It bumps into walls, obstacles and you, but does nothing else: no goals, no fighting, no talking. For an enemy that fights back, see <a href="${BASE}/wiki/characters/hostile/">Hostile</a>.</p>
<p class="note planned">Real creature types, with senses, goals and combat, are planned for later phases.</p>`,
})

// ── Wiki: maps ──────────────────────────────────────────────────────────────

// What the test yard's obstacles are for
const OBSTACLE_NOTES = {
  wall: 'A long wall',
  crate_low: 'Low crate: jump onto it',
  crate_step: 'Taller crate next to the low one: a step up',
  pillar_a: 'Pillar',
  pillar_b: 'Pillar',
  ramp: 'Ramp up to the platform',
  platform: 'The blue platform with the resource nodes',
  tunnel_left: 'Low tunnel: crawl through',
  tunnel_right: 'Low tunnel: crawl through',
  tunnel_roof: 'Low tunnel: crawl through',
  beam: 'Beam on two posts: sneak under',
  beam_post_left: 'Beam post',
  beam_post_right: 'Beam post',
  boulder: 'Boulder',
  block_far: 'Big block',
}

function mapSvg(area) {
  const size = area.chunk_size_m * Math.max(area.size_chunks.x, area.size_chunks.z)
  const h = size / 2
  const shapes = (area.obstacles ?? [])
    .map((o) => {
      const [x, , z] = o.position
      const [w, , d] = o.size
      const tilt = o.rotation_deg?.[0] ?? 0
      const depth = d * Math.cos((tilt * Math.PI) / 180)
      const yaw = o.rotation_deg?.[1] ?? 0
      return `<rect x="${x - w / 2}" y="${z - depth / 2}" width="${w}" height="${depth}" fill="${o.color}" stroke="#081428" stroke-width="0.15"${yaw ? ` transform="rotate(${-yaw} ${x} ${z})"` : ''}><title>${esc(OBSTACLE_NOTES[o.name] ?? titleCase(o.name))}</title></rect>`
    })
    .join('')
  const groupColors = ['#d07a3a', '#5fa04e', '#c468b8', '#4fc3f7']
  const spots = (area.resource_groups ?? [])
    .flatMap((g, gi) => g.spots.map(([x, , z]) => `<circle cx="${x}" cy="${z}" r="0.8" fill="${groupColors[gi % groupColors.length]}" stroke="#081428" stroke-width="0.2"><title>Resource spot</title></circle>`))
    .join('')
  const boxes = (area.containers ?? [])
    .map((c) => {
      const def = byId.get(c.container)
      const [x, , z] = c.position
      return `<rect x="${x - 0.55}" y="${z - 0.4}" width="1.1" height="0.8" fill="${def?.color ?? '#888'}" stroke="#e0c79d" stroke-width="0.12"><title>${esc(def ? nameOf(def) : c.container)}</title></rect>`
    })
    .join('')
  const [sx, , sz] = area.spawn ?? [0, 0, 0]
  const grid = []
  for (let v = -h; v <= h; v += area.chunk_size_m / 4) {
    grid.push(`<line x1="${v}" y1="${-h}" x2="${v}" y2="${h}"/><line x1="${-h}" y1="${v}" x2="${h}" y2="${v}"/>`)
  }
  return `<figure class="screenshot" style="max-width:34rem"><svg viewBox="${-h} ${-h} ${size} ${size}" role="img" aria-label="Top-down map of ${esc(nameOf(area))}" style="display:block;background:#2f5d34">
<g stroke="#3d7043" stroke-width="0.08">${grid.join('')}</g>${shapes}${spots}${boxes}
<path d="M${sx} ${sz - 1.4} l1 2.2 h-2 z" fill="#d8a13a" stroke="#081428" stroke-width="0.15"><title>Start</title></path>
</svg><figcaption>Seen from above, ${size} × ${size} m. Yellow arrow: start. Dots: resource spots (orange ore, green trees, pink flowers). Small framed boxes: storage boxes. Hover a shape for its name.</figcaption></figure>`
}

{
  const cards = areas
    .map((a) => `<a class="card" href="${url.map(a.id)}"><h3>${esc(nameOf(a))}</h3><p>${a.chunk_size_m * a.size_chunks.x} × ${a.chunk_size_m * a.size_chunks.z} m</p></a>`)
    .join('')
  wikiPage({
    at: '/wiki/maps/',
    title: 'Maps',
    category: 'Category',
    body: `<p class="lead">The world of Urworld is made of areas. Right now there is one: the test yard where everything is tried out.</p>
<div class="cat-grid">${cards}</div>
<p class="note planned">The plan is a world made of areas split into chunks that stream in around players, zones with their own rules, terrain, and instanced dungeons (fixed or generated from a recipe and a seed). Changes to the world will be saved as a log on top of the authored area.</p>`,
  })

  for (const a of areas) {
    const groups = (a.resource_groups ?? []).map((g) => [
      g.spots.length,
      g.pool.map((p) => link('node', p.node)).join(', '),
    ])
    const seen = new Set()
    const obstacleRows = (a.obstacles ?? [])
      .map((o) => OBSTACLE_NOTES[o.name] ?? titleCase(o.name))
      .filter((n) => (seen.has(n) ? false : seen.add(n)))
    const body = `${infobox(esc(nameOf(a)), '', [
      ['Size', `${a.chunk_size_m * a.size_chunks.x} × ${a.chunk_size_m * a.size_chunks.z} m`],
      ['Chunks', `${a.size_chunks.x} × ${a.size_chunks.z} of ${a.chunk_size_m} m`],
      ['Obstacles', (a.obstacles ?? []).length],
      ['Resource spots', (a.resource_groups ?? []).reduce((n, g) => n + g.spots.length, 0)],
      ['Storage boxes', (a.containers ?? []).length],
      ['ID', `<code>${esc(a.id)}</code>`],
    ])}
<p>A flat, grassy yard with obstacles for trying out movement, and a raised platform with resource nodes for trying out gathering. The game starts here.</p>
${mapSvg(a)}
<h2>What is there</h2>
<ul class="columns">${obstacleRows.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
<p>The red tunnel can only be passed crawling (<kbd>Z</kbd>) and the beam on two posts only sneaking (<kbd>Ctrl</kbd>). The crates and the platform edge are good for practising climbing onto ledges.</p>
<h2>Resource spots</h2>
<p>Up the ramp, the blue platform has three rows of spots. Each spot picks a random type from its row's list every time it spawns.</p>
${table(['Spots', 'Can be'], groups, [0])}
<h2>Storage boxes</h2>
<p>${(a.containers ?? []).map((c) => `${esc(nameOf(byId.get(c.container)))} (${byId.get(c.container)?.slots} slots)`).join(', ')}, on the ground beside the platform. See <a href="${BASE}/wiki/storage/">Storage boxes</a>.</p>`
    wikiPage({ at: `/wiki/maps/${slug(a.id)}/`, title: nameOf(a), crumbs: [['Maps', '/wiki/maps/']], category: 'Map', body })
  }
}

// ── Search index ────────────────────────────────────────────────────────────

fs.writeFileSync(path.join(OUT, 'wiki', 'search.json'), JSON.stringify(searchIndex))

console.log(`Urworld site: ${written.length} pages written to ${path.relative(process.cwd(), OUT) || OUT}`)
