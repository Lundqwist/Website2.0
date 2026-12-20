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
//
// snapshot.mjs keeps a frozen copy of the pages (for example /week-1/). Run it
// before this script, and add the week to WEEKS below.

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
const article = (word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${esc(word)}`
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const signed = (n) => (n >= 0 ? `+${n}` : `${n}`)

const icon = (color, extra = '') =>
  `<span class="icon ${extra}" style="background:${esc(color ?? '#555')}" aria-hidden="true"></span>`

// An item's rendered picture (made by icons.py), or its colour where there is none
const picture = (item, extra = '') => {
  const file = `images/items/${slug(item.id)}.webp`
  return fs.existsSync(path.join(OUT, file))
    ? `<img class="pic ${extra}" src="${BASE}/${file}" alt="" width="96" height="96"${extra ? '' : ' loading="lazy"'}>`
    : icon(item.icon_color, extra)
}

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
const moveStates = Object.fromEntries(load('movement_states').map((s) => [short(s.id), s]))
const progression = load('progression')[0]
const materials = load('materials')
const enchants = load('enchants')
const itemMods = load('item_mods')
const stations = load('stations')
const recipes = load('recipes')
const statusEffects = load('status_effects')
const creatures = load('creatures').sort((a, b) => a.xp - b.xp)
const areas = fs
  .readdirSync(path.join(PACK, 'areas'))
  .filter((f) => f.endsWith('.json') && !f.startsWith('example_'))
  .map((f) => readJson(path.join(PACK, 'areas', f)))
  // The area the game starts in first, then the other islands, then the rest
  .sort((a, b) => (short(b.id) === 'start') - (short(a.id) === 'start') || !!b.island - !!a.island)

const materialById = new Map(materials.map((m) => [m.id, m]))
// Stations share their IDs with the items that place them, so they have a map of their own
const stationById = new Map(stations.map((s) => [s.id, s]))
const byId = new Map([...items, ...skills, ...stats, ...powers, ...nodes, ...containers, ...creatures].map((o) => [o.id, o]))

const url = {
  item: (id) => `${BASE}/wiki/items/${slug(id)}/`,
  skill: (id) => `${BASE}/wiki/skills/${slug(id)}/`,
  stat: (id) => `${BASE}/wiki/stats/${slug(id)}/`,
  power: (id) => `${BASE}/wiki/powers/${slug(id)}/`,
  node: (id) => `${BASE}/wiki/resources/${slug(id)}/`,
  map: (id) => `${BASE}/wiki/maps/${slug(id)}/`,
  creature: (id) => `${BASE}/wiki/creatures/${slug(id)}/`,
}

const link = (kind, id) => {
  const o = byId.get(id)
  return o ? `<a href="${url[kind](id)}">${esc(nameOf(o))}</a>` : esc(id)
}
const itemLink = (id) => {
  const o = byId.get(id)
  return o ? `${picture(o)}<a href="${url.item(id)}">${esc(nameOf(o))}</a>` : esc(id)
}

// Equipment slots in the order the character panel uses
const SLOT_ORDER = [
  'head', 'necklace', 'shoulders', 'back', 'chest', 'wrist', 'hands', 'belt', 'legs', 'boots', 'ring', 'earring',
  'trinket', 'melee_weapon', 'ranged_weapon', 'thrown_weapon', 'pickaxe', 'axe', 'sickle', 'skinning_knife', 'cleaver',
]
const slotOf = (item) => item.components?.equippable?.slot
const slotName = (slot) => titleCase(slot)
const toolOf = (item) => item.components?.tool
const modifiersOf = (item) => item.components?.modifiers ?? []
const skillBonusesOf = (item) => item.components?.skill_bonuses ?? []

const nodesDropping = (itemId) => nodes.filter((n) => n.item === itemId)
const nodesForSkill = (skillId) =>
  nodes.filter((n) => n.skill === skillId).sort((a, b) => a.xp - b.xp || nameOf(a).localeCompare(nameOf(b)))
const recipesForSkill = (skillId) => recipes.filter((r) => r.skill === skillId).sort((a, b) => a.xp - b.xp)
const gatheringSkills = skills.filter((s) => nodesForSkill(s.id).length)
const toolsForSkill = (skillId) =>
  items.filter((i) => toolOf(i)?.skill === skillId).sort((a, b) => toolOf(a).damage - toolOf(b).damage)
// What creatures give when skinned or butchered: [creature, harvest step, yield]
const harvestYields = creatures.flatMap((c) => (c.harvests ?? []).flatMap((h) => h.yields.map((y) => [c, h, y])))
const creatureHarvests = (skillId) => creatures.filter((c) => c.harvests?.some((h) => h.skill === skillId))
const toolWord = (skillId) => {
  const n = nodes.find((x) => x.skill === skillId)
  const h = creatures.flatMap((c) => c.harvests ?? []).find((x) => x.skill === skillId)
  return t((n ?? h)?.tool_key, 'tool')
}

// Items a node gives when used up, worked out the same way as the game
// (resource_node.gd): one per health_per_item of health, plus bonus_yield.
const nodeYield = (n) => Math.floor(n.health / (n.health_per_item ?? 20)) + (n.bonus_yield ?? 1)
const hits = (n, damage) => Math.ceil(n.health / damage)
// The multiplier of the Hearty Harvesting power for a skill (1 if there is none)
const hearty = (skillId) =>
  powers.find((p) => short(p.id).startsWith('hearty_') && p.effect?.type === 'harvest' && p.effect.skill === skillId)?.effect.multiplier ?? 1
const heartyHits = (n, damage) => hits(n, Math.round(damage * hearty(n.skill)))

// ── Skill progression: the same sums as skill_progression.gd ────────────────

const rankOf = (id) => progression.ranks.find((r) => r.id === id)
const rankName = (id) => t(rankOf(id)?.name_key, String(id).toUpperCase())
// Experience needed in all for each level
const xpTotals = (() => {
  const { base, tiers } = progression.curve
  const totals = [0]
  for (let l = 1; l <= base.to_level; l++) totals.push(base.xp * (l / base.to_level) ** base.exponent)
  for (const tier of tiers) {
    const levels = tier.to_level - (totals.length - 1)
    let weights = 0
    for (let i = 0; i < levels; i++) weights += tier.growth ** i
    for (let i = 0; i < levels; i++) totals.push(totals.at(-1) + (tier.xp / weights) * tier.growth ** i)
  }
  const whole = []
  for (const total of totals) whole.push(Math.max(Math.round(total), whole.length ? whole.at(-1) + 1 : 0))
  return whole
})()
const secs = (n) => (n >= 60 && n % 60 === 0 ? plural(n / 60, 'minute', 'minutes') : plural(n, 'second', 'seconds'))
const number = (n) => n.toLocaleString('en-US')
// A power unlocks at a skill level, or at the level a skill rank starts at
const unlockLevel = (p) => (p.unlock?.rank ? rankOf(p.unlock.rank).level : (p.unlock?.level ?? 0))
const unlockText = (p) => (p.unlock.rank ? `rank ${rankName(p.unlock.rank)} (level ${unlockLevel(p)})` : `level ${p.unlock.level}`)

// ── Items: what they are made of and used for ───────────────────────────────

const materialOf = (item) => materialById.get(item.components?.physical?.material)
const weightOf = (item) => item.components?.physical?.weight
const ammoOf = (item) => item.components?.ammo
const weaponOf = (item) => item.components?.weapon
const upgradeOf = (item) => {
  const m = item.components?.modification
  return m && { kind: m.kind, def: (m.kind === 'enchant' ? enchants : itemMods).find((x) => x.id === m.id) }
}
const stationOf = (item) => stationById.get(item.components?.placeable?.station)
const capacityOf = (item) => materialOf(item)?.properties?.enchant_capacity ?? 0
// What feeding one to an island is worth (ItemDefinition.growth_worth)
const growthWorth = (item) => +((materialOf(item)?.properties?.growth_value ?? 0) * (weightOf(item) ?? 0)).toFixed(2)
const recipesMaking = (itemId) => recipes.filter((r) => r.output.item === itemId)
const recipesUsing = (itemId) => recipes.filter((r) => r.inputs.some((i) => i.item === itemId))
const inputsText = (r) => r.inputs.map((i) => `${i.count} × ${itemLink(i.item)}`).join(', ')
const modifierText = (list) =>
  list.map((m) => (m.operation === 'add' ? `${signed(m.value)} ${link('stat', m.stat)}` : `×${m.value} ${link('stat', m.stat)}`)).join(', ')

const buildableOf = (item) => item.components?.buildable
const furnishingOf = (item) => item.components?.furnishing
const isSpell = (item) => item.tags?.includes('basegame:spell')
const yieldsOf = (itemId) => harvestYields.filter(([, , y]) => y.item === itemId)

function itemKind(item) {
  if (toolOf(item)) return 'Tool'
  if (ammoOf(item)) return ammoOf(item).weapon === 'thrown' ? 'Thrown weapon' : 'Ammunition'
  if (upgradeOf(item)) return 'Enchant or modification'
  if (stationOf(item)) return 'Crafting station'
  const slot = slotOf(item)
  if (slot?.endsWith('_weapon')) return 'Weapon'
  if (slot) return ['necklace', 'ring', 'earring', 'trinket'].includes(slot) ? 'Jewellery' : 'Armour'
  if (buildableOf(item)) return 'Building part'
  if (furnishingOf(item)) return 'Furniture'
  if (isSpell(item)) return 'Spell'
  if (nodesDropping(item.id).length) return 'Gathered material'
  if (yieldsOf(item.id).length) return 'Animal part'
  if (recipesMaking(item.id).length) return 'Crafted material'
  return 'Other'
}

// Islands with a box of every item to try out (the showcase chests)
const showcases = areas.filter((a) => new Set((a.containers ?? []).flatMap((c) => (c.items ?? []).map((x) => x.item))).size >= items.length * 0.9)

// The building part an item places, and what kind of part it is
const partOf = (item) => {
  const id = buildableOf(item)?.part
  return id && readJson(path.join(PACK, 'data', 'building_parts', `${short(id)}.json`))
}
const PART_WORDS = { foundation: 'foundation', floor: 'floor', wall: 'wall', stairs: 'stairs', roof: 'roof', ground: 'ground tile or road' }
const partWord = (item) => {
  const p = partOf(item)
  if (!p) return 'part'
  if (p.door) return 'door'
  if (/window/.test(short(p.id))) return 'window'
  return PART_WORDS[p.slot] ?? p.slot
}

function bonusText(item) {
  const parts = modifiersOf(item).length ? [modifierText(modifiersOf(item))] : []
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
  for (const r of recipesMaking(item.id)) list.push(`Made at the <a href="${BASE}/wiki/crafting/">${esc(nameOf(stationById.get(r.station)).toLowerCase())}</a> from ${inputsText(r)}`)
  for (const [c, h, y] of yieldsOf(item.id)) {
    const n = y.min === y.max ? y.min : `${y.min}–${y.max}`
    list.push(`${h.skill.endsWith(':skinning') ? 'Skinned' : 'Butchered'} from a dead <a href="${url.creature(c.id)}">${esc(nameOf(c).toLowerCase())}</a> with a ${esc(t(h.tool_key, 'tool'))}: ${n}${y.chance < 1 ? `, ${Math.round(y.chance * 100)}% of the time` : ''} (${link('skill', h.skill)})`)
  }
  for (const s of stations.filter((x) => x.hand_out && item.tags?.includes(x.hand_out.tag))) {
    const where = areas.filter((a) => a.stations?.some((x) => x.station === s.id))
    list.push(`Given by the ${esc(nameOf(s).toLowerCase())}${where.length ? ` on ${where.map((a) => esc(nameOf(a))).join(', ')}` : ''}, one at a time, when the island's rank is ${esc(rankName(item.rank))} or higher`)
  }
  // Islands whose boxes hold one of everything (the showcase chests) are named on the items page instead
  for (const a of areas.filter((x) => !showcases.includes(x))) {
    for (const c of a.containers ?? []) {
      const e = (c.items ?? []).find((x) => x.item === item.id)
      if (e) list.push(`In a box on ${esc(nameOf(a))}${e.count > 1 ? ` (${e.count})` : ''}`)
    }
  }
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

// Docs that describe a part that works, in a system that is not in the game yet
const PARTLY = ['networking.md']

// "Status:" paragraph of every docs/systems/*.md
function systemStatuses() {
  const dir = path.join(GAME, 'docs', 'systems')
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const md = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r/g, '')
      const title = (md.match(/^# (.+)$/m)?.[1] ?? f).trim()
      const para = (md.match(/^Status: ([\s\S]*?)(?:\n\n|$(?![\s\S]))/m)?.[1] ?? md.match(/^# .+\n\n([^#\n][\s\S]*?)(?:\n\n|$(?![\s\S]))/)?.[1] ?? '')
        .replace(/\n/g, ' ').replace(/\*\*/g, '').trim()
      const level = /^not implemented/i.test(para) ? 'planned' : /stub/i.test(para) || PARTLY.includes(f) ? 'partial' : 'built'
      // Two sentences are enough for the table, not counting a bare "first version."
      const note = para.replace(/^first version\. (?=\S)/i, '').split(/(?<=\.) (?=[A-Z`])/).slice(0, 2).join(' ')
      return { title, status: note.charAt(0).toUpperCase() + note.slice(1), level }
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

// The ones already decided are struck through (~~) in the doc
const openQuestions = () =>
  (fs.readFileSync(path.join(GAME, 'docs', 'open-questions.md'), 'utf8').match(/^\d+\. (?!~~)/gm) ?? []).length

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
    ['Enchants and modifications', '/wiki/upgrades/'],
    ['Skills', '/wiki/skills/'],
    ['Powers (spells)', '/wiki/powers/'],
    ['Stats', '/wiki/stats/'],
    ['Resources', '/wiki/resources/'],
    ['Crafting', '/wiki/crafting/'],
    ['Storage boxes', '/wiki/storage/'],
  ]],
  ['Building', [
    ['Building', '/wiki/building/'],
    ['Furniture', '/wiki/furniture/'],
  ]],
  ['World', [
    ['Characters', '/wiki/characters/'],
    ['Animals', '/wiki/creatures/'],
    ['Maps', '/wiki/maps/'],
    ['Floating islands', '/wiki/islands/'],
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

// The weeks of work, newest first: name, first day, and the address of the
// snapshot of the pages as they were at its end
const WEEKS = [
  ['Week 2', '2026-12-15'],
  ['Week 1', '2026-12-12', '/week-1/'],
]
const weekOf = (date) => WEEKS.find(([, from]) => date >= from) ?? WEEKS.at(-1)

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
  const badge = { built: ['badge-built', 'Built'], partial: ['badge-partial', 'Partly'], planned: ['badge-planned', 'Planned'] }
  const systemRows = systems.map((s) => [
    esc(s.title),
    `<span class="badge ${badge[s.level][0]}">${badge[s.level][1]}</span>`,
    inline(s.status),
  ])
  const progress = `<div class="progress" role="img" aria-label="${counts.built} of ${total} systems built, ${counts.partial} partly built, ${counts.planned} planned"><span class="p-built" style="width:${pct(counts.built)}%"></span><span class="p-partial" style="width:${pct(counts.partial)}%"></span></div>
<div class="legend"><span><i style="background:var(--green)"></i>${counts.built} built</span><span><i style="background:var(--amber)"></i>${counts.partial} partly built</span><span><i style="background:var(--navy-light)"></i>${counts.planned} planned</span></div>`

  // Done so far, newest first, one heading per day
  let done = ''
  let day = ''
  let week = null
  for (const e of timeline) {
    const [d, time] = e.date.split(' ')
    if (d !== day) {
      if (day) done += '</ol>'
      day = d
      if (weekOf(d) !== week) {
        week = weekOf(d)
        const n = timeline.filter((x) => weekOf(x.date) === week).length
        done += `<h3>${week[0]}</h3><p>${plural(n, 'change', 'changes')}.${week[2] ? ` <a href="${BASE}${week[2]}">See the site as it was after ${week[0].toLowerCase()}</a>.` : ''}</p>`
      }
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

  page({
    at: '/status/',
    title: 'Current status',
    section: 'status',
    description: 'Where Urworld is right now: what is built, the timeline so far and the plan ahead.',
    body: content('status', {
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
    recipes: String(recipes.length),
    upgrades: String(enchants.length + itemMods.length),
    maps: String(areas.length),
    creatures: String(creatures.length),
    parts: String(new Set(items.filter(buildableOf).map((i) => buildableOf(i).part)).size),
    furniture: String(new Set(items.filter(furnishingOf).map((i) => furnishingOf(i).piece)).size),
  }),
})
wikiPage({ at: '/wiki/how-it-works/', title: 'How the game works', category: 'Guide', body: content('how-it-works') })
wikiPage({ at: '/wiki/controls/', title: 'Controls', category: 'Guide', body: content('controls') })
wikiPage({ at: '/wiki/modding/', title: 'Modding', category: 'Guide', body: content('modding') })

// ── Wiki: items ─────────────────────────────────────────────────────────────

const WEAPON_NOTE = `<p class="note">Combat is an early test: you fight with the club, revolver or bow you hold with <kbd>F1</kbd>, <kbd>F2</kbd> and <kbd>F4</kbd>. A weapon worn on the character panel shows on the character and adds its bonuses, but the damage, reach and speed on it are not used yet.</p>`

// What ammunition and thrown items do besides their damage
function ammoEffect(i) {
  const a = ammoOf(i)
  const parts = []
  if (a.blast_radius) parts.push(`hits every hostile within ${a.blast_radius} m`)
  const status = statusEffects.find((x) => x.id === a.status_effect)
  if (status) parts.push(`leaves ${esc(nameOf(status))}${status.tick ? ` (${status.tick.amount} damage a second for ${secs(status.duration_seconds)})` : ''}`)
  if (a.glow_seconds) parts.push(`lights up where it lands for ${secs(a.glow_seconds)}`)
  const all = parts.join(' and ')
  return all.charAt(0).toUpperCase() + all.slice(1)
}

{
  const kinds = ['Armour', 'Jewellery', 'Weapon', 'Thrown weapon', 'Ammunition', 'Tool', 'Enchant or modification', 'Spell', 'Gathered material', 'Animal part', 'Crafted material', 'Building part', 'Furniture', 'Crafting station', 'Other']
  const byName = (a, b) => nameOf(a).localeCompare(nameOf(b))
  const groups = kinds.map((k) => [k, items.filter((i) => itemKind(i) === k)]).filter(([, l]) => l.length)
  const sortBySlot = (a, b) =>
    SLOT_ORDER.indexOf(slotOf(a)) - SLOT_ORDER.indexOf(slotOf(b)) || nameOf(a).localeCompare(nameOf(b))
  let body = `<p class="lead">Every item in the base game: ${plural(items.length, 'item', 'items')}. Equipment is worn in a slot on the character panel (<kbd>C</kbd>); everything else sits in the inventory (<kbd>I</kbd>).</p>${showcases.length ? `
<p>To try them out, the showcase chests on ${showcases.map((a) => esc(nameOf(a))).join(' and ')} hold one of every item.</p>` : ''}
<ul class="chips">${groups.map(([k]) => `<li><a href="#${k.toLowerCase().replace(/ /g, '-')}">${k}</a></li>`).join('')}</ul>`
  for (const [kind, list] of groups) {
    list.sort(['Armour', 'Jewellery', 'Weapon', 'Tool'].includes(kind) ? sortBySlot : byName)
    body += `<h2 id="${kind.toLowerCase().replace(/ /g, '-')}">${kind}</h2>`
    if (kind === 'Tool') {
      body += table(['Item', 'Slot', 'Skill', 'Damage per hit'], list.map((i) => [
        itemLink(i.id), slotName(slotOf(i)), link('skill', toolOf(i).skill), toolOf(i).damage,
      ]), [3])
    } else if (kind === 'Gathered material') {
      body += table(['Item', 'Gathered from', 'Stack'], list.map((i) => [
        itemLink(i.id), nodesDropping(i.id).map((n) => link('node', n.id)).join(', '), i.max_stack,
      ]), [2])
    } else if (kind === 'Animal part') {
      body += table(['Item', 'From', 'Rank', 'Stack'], list.map((i) => [
        itemLink(i.id), [...new Set(yieldsOf(i.id).map(([c]) => link('creature', c.id)))].join(', '), esc(rankName(i.rank)), i.max_stack,
      ]), [3])
    } else if (kind === 'Building part') {
      body += table(['Item', 'Part', 'Rank', 'Stack'], list.map((i) => [itemLink(i.id), titleCase(partWord(i)), esc(rankName(i.rank)), i.max_stack]), [3])
    } else if (kind === 'Spell') {
      body += table(['Item', 'Rank'], list.map((i) => [itemLink(i.id), esc(rankName(i.rank))]))
    } else if (kind === 'Crafted material') {
      body += table(['Item', 'Made from', 'Stack'], list.map((i) => [
        itemLink(i.id), recipesMaking(i.id).map(inputsText).join(' or '), i.max_stack,
      ]), [2])
    } else if (kind === 'Thrown weapon' || kind === 'Ammunition') {
      const ammo = kind === 'Ammunition'
      body += table(['Item', ammo ? 'Fits' : 'Range', 'Damage', 'Effect'], list.map((i) => [
        itemLink(i.id), ammo ? titleCase(ammoOf(i).weapon) : `${ammoOf(i).range} m`, ammoOf(i).damage || '–', ammoEffect(i) || '–',
      ]), [2])
    } else if (kind === 'Enchant or modification') {
      body += table(['Item', 'Kind', 'Adds'], list.map((i) => [
        itemLink(i.id), upgradeOf(i).kind === 'enchant' ? 'Enchant' : 'Modification', modifierText(upgradeOf(i).def.modifiers),
      ])) + `<p>How they work: <a href="${BASE}/wiki/upgrades/">Enchants and modifications</a>.</p>`
    } else if (kind === 'Other' || kind === 'Crafting station' || kind === 'Furniture') {
      body += table(['Item', 'Stack'], list.map((i) => [itemLink(i.id), i.max_stack]), [1])
    } else {
      body += table(['Item', 'Slot', 'Bonuses', 'Material', 'Weight'], list.map((i) => [
        itemLink(i.id), slotName(slotOf(i)), bonusText(i) || '–', materialOf(i) ? esc(nameOf(materialOf(i))) : '–', weightOf(i) === undefined ? '–' : `${weightOf(i)} kg`,
      ]), [4])
    }
    if (kind === 'Weapon') body += WEAPON_NOTE
  }
  body += `<h2>Equipment slots</h2><p>The character has these slots: ${SLOT_ORDER.map((s) => slotName(s).toLowerCase()).join(', ')}. There are two ring, two earring and two trinket slots. Pickaxe, axe, sickle, skinning knife and cleaver have slots of their own, so tools never take the place of a weapon.</p>`
  wikiPage({ at: '/wiki/items/', title: 'Items', category: 'Category', body })

  for (const i of items) {
    const kind = itemKind(i)
    const tool = toolOf(i)
    const slot = slotOf(i)
    const box = infobox(esc(nameOf(i)), picture(i, 'big'), [
      ['Type', kind],
      ['Rank', esc(rankName(i.rank))],
      buildableOf(i) && ['Part', titleCase(partWord(i))],
      slot && ['Slot', slotName(slot)],
      tool && ['Skill', link('skill', tool.skill)],
      tool && ['Damage per hit', tool.damage],
      bonusText(i) && ['Bonuses', bonusText(i)],
      weaponOf(i) && ['Weapon', `${weaponOf(i).base_damage} damage, ${weaponOf(i).range} m, ${weaponOf(i).attack_speed} a second`],
      ammoOf(i)?.damage && ['Damage', ammoOf(i).damage],
      ammoOf(i)?.range && ['Range', `${ammoOf(i).range} m`],
      materialOf(i) && ['Material', esc(nameOf(materialOf(i)))],
      weightOf(i) !== undefined && ['Weight', `${weightOf(i)} kg`],
      i.components?.mod_slots?.length && ['Room for', i.components.mod_slots.map(esc).join(', ')],
      slot && capacityOf(i) > 0 && ['Enchant capacity', capacityOf(i)],
      ['Stack size', i.max_stack],
      ['ID', `<code>${esc(i.id)}</code>`],
    ])
    let body = box
    const name = esc(nameOf(i))
    if (tool && creatureHarvests(tool.skill).length) {
      const verb = tool.skill.endsWith(':skinning') ? 'skin' : 'butcher'
      body += `<p><strong>${name}</strong> is a ${esc(toolWord(tool.skill))} for ${link('skill', tool.skill)}. Wear it in the ${esc(slotName(slot).toLowerCase())} slot and press <kbd>E</kbd> at a dead animal to ${verb} it.</p>`
      body += `<h2>What it gives</h2>${table(['Animal', 'Gives'], creatureHarvests(tool.skill).sort((a, b) => a.xp - b.xp).map((c) => [
        link('creature', c.id), c.harvests.find((h) => h.skill === tool.skill).yields.map((y) => `${y.min === y.max ? y.min : `${y.min}–${y.max}`} × ${itemLink(y.item)}${y.chance < 1 ? ` (${Math.round(y.chance * 100)}%)` : ''}`).join(', '),
      ]))}`
    } else if (tool) {
      body += `<p><strong>${name}</strong> is a ${esc(toolWord(tool.skill))} for ${link('skill', tool.skill)}. Wear it in the ${esc(slotName(slot).toLowerCase())} slot and press <kbd>E</kbd> by a node to hit it for ${tool.damage} damage.</p>`
      const list = nodesForSkill(tool.skill)
      if (list.length) {
        body += `<h2>Hits per node</h2>${table(['Node', 'Health', 'Hits', 'With Hearty Harvesting'], list.map((n) => [
          link('node', n.id), n.health, hits(n, tool.damage), heartyHits(n, tool.damage),
        ]), [1, 2, 3])}`
      }
    } else if (ammoOf(i)) {
      const a = ammoOf(i)
      body += `<p class="lead">${esc(t(i.description_key))}</p>`
      body +=
        a.weapon === 'thrown'
          ? `<p>Put <strong>${name}</strong> on the action bar from the list under <kbd>P</kbd>, and press its number to throw one at the crosshair. ${a.hold_to_aim ? 'Hold the key to see where it will land; let go to throw, or right-click to cancel. ' : ''}It flies in an arc, up to ${a.range} m.</p>`
          : `<p><strong>${name}</strong> is ammunition for the ${esc(a.weapon)}. Put it on the action bar from the list under <kbd>P</kbd>, hold the ${esc(a.weapon)} (<kbd>${a.weapon === 'bow' ? 'F4' : 'F2'}</kbd>) and press its number: each press fires one.</p>`
      if (ammoEffect(i)) body += `<p>${ammoEffect(i)}.</p>`
      if (bonusText(i)) body += `<p>Worn in the ${esc(slotName(slot).toLowerCase())} slot it gives ${bonusText(i)}.</p>`
    } else if (upgradeOf(i)) {
      const u = upgradeOf(i)
      body +=
        u.kind === 'enchant'
          ? `<p><strong>${name}</strong> puts the enchant ${esc(nameOf(u.def))} on an item: ${modifierText(u.def.modifiers)} while the item is worn. Its power is ${u.def.power}, so the item's material needs at least that much enchant capacity left.</p>`
          : `<p><strong>${name}</strong> is fitted to an item with room for a ${esc(u.def.socket)}: ${modifierText(u.def.modifiers)} while the item is worn. It changes the item's weight by ${signed(u.def.weight_change)} kg.</p>`
      body += `<p>Drag it onto the item, in the bag or worn. It is used up. See <a href="${BASE}/wiki/upgrades/">Enchants and modifications</a>.</p>`
    } else if (stationOf(i)) {
      body += `<p><strong>${name}</strong> is a crafting station. Right-click it in the inventory to set it down in front of you, and press <kbd>E</kbd> next to it to use it. "Pick up" in its window takes it back. See <a href="${BASE}/wiki/crafting/">Crafting</a>.</p>`
    } else if (slot) {
      body += `<p><strong>${name}</strong> is worn in the ${esc(slotName(slot).toLowerCase())} slot.${bonusText(i) ? ` While it is worn it gives ${bonusText(i)}.` : ''}</p>`
      if (skillBonusesOf(i).length) {
        body += `<p>A skill bonus adds levels while the item is worn. They count towards powers that need a skill level, but are not trained levels and go away when the item comes off.</p>`
      }
      if (kind === 'Weapon') body += WEAPON_NOTE
      if (i.max_stack > 1) body += `<p>Up to ${i.max_stack} stack in one slot.</p>`
    } else if (kind === 'Gathered material') {
      body += `<p><strong>${name}</strong> is gathered with ${nodesDropping(i.id).map((n) => `${link('skill', n.skill)} from ${link('node', n.id)}`).join(' and ')}. Up to ${i.max_stack} stack in one slot.</p>`
    } else if (kind === 'Crafted material') {
      body += `<p><strong>${name}</strong> is made by crafting. Up to ${i.max_stack} stack in one slot.${recipesUsing(i.id).length ? '' : ' Nothing is made from it yet.'}</p>`
    } else if (kind === 'Building part') {
      body += `<p><strong>${name}</strong> is a ${esc(partWord(i))} for building. Building is allowed only where an island allows it, at first only on the building island: press <kbd>B</kbd> for the building menu, pick the part and left-click to place it. Up to ${i.max_stack} stack in one slot, and any number fit in the building inventory. See <a href="${BASE}/wiki/building/">Building</a>.</p>`
    } else if (kind === 'Furniture') {
      body += `<p><strong>${name}</strong> is furniture. Press <kbd>B</kbd> for the menu, pick it, turn it with <kbd>Q</kbd> and left-click to set it down; <kbd>X</kbd> takes it back. Up to ${i.max_stack} stack in one slot. See <a href="${BASE}/wiki/furniture/">Furniture</a>.</p>`
    } else if (kind === 'Spell') {
      body += `<p><strong>${name}</strong> is a rank ${esc(rankName(i.rank))} spell. Spells have no use of their own in the game yet.</p>`
    } else if (kind === 'Animal part') {
      body += `<p><strong>${name}</strong> comes from <a href="${BASE}/wiki/creatures/">hunting</a>. Up to ${i.max_stack} stack in one slot.${recipesUsing(i.id).length ? '' : ' Nothing is made from it yet.'}</p>`
    } else {
      body += `<p><strong>${name}</strong> stacks up to ${i.max_stack}. It has no use of its own in the game yet.</p>`
    }
    if (recipesUsing(i.id).length) {
      body += `<h2>Used for</h2>${table(['Makes', 'From', 'At'], recipesUsing(i.id).map((r) => [itemLink(r.output.item), inputsText(r), `<a href="${BASE}/wiki/crafting/">${esc(nameOf(stationById.get(r.station)))}</a>`]))}`
    }
    if (growthWorth(i)) body += `<p>Fed to a <a href="${BASE}/wiki/islands/">floating island</a>, one is worth ${growthWorth(i)} growth.</p>`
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

const skillCategory = (s) => t(`basegame:skill_category.${s.category}`, titleCase(s.category))
// What a skill is trained on
const trainedOn = (s) => {
  if (nodesForSkill(s.id).length) return nodesForSkill(s.id).map((n) => link('node', n.id)).join(', ')
  if (recipesForSkill(s.id).length) return `Making ${recipesForSkill(s.id).map((r) => link('item', r.output.item)).join(', ')}`
  if (movement.roll_skill === s.id) return 'Rolling'
  const hunted = creatureHarvests(s.id)
  if (hunted.length) return `${s.id.endsWith(':skinning') ? 'Skinning' : 'Butchering'} dead <a href="${BASE}/wiki/creatures/">animals</a>`
  if (Object.values(player.kill_skills ?? {}).includes(s.id)) return `Killing <a href="${BASE}/wiki/creatures/">animals</a> with ${s.id === player.kill_skills.melee ? 'melee' : 'shots and thrown items'}`
  return '–'
}
{
  const ranks = progression.ranks
  const src = progression.source_rank
  const percent = (n) => `${n * 100}%`
  const sorted = skills.slice().sort((a, b) => a.category.localeCompare(b.category) || nameOf(a).localeCompare(nameOf(b)))
  const body = `<p class="lead">Skills are trained by doing. Using one earns experience, experience gives levels from 0 to ${progression.max_level}, and levels give ranks from ${rankName(ranks[0].id)} up to ${rankName(ranks.at(-1).id)}.</p>
${table(['Skill', 'Category', 'Trained on'], sorted.map((s) => [link('skill', s.id), esc(skillCategory(s)), trainedOn(s)]))}
<p>Every skill belongs to one of five categories: Arcane, Warfare, Crafting, Adventure or Divinity. So far there are skills in ${[...new Set(skills.map(skillCategory))].join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>
<h2 id="ranks">Levels and ranks</h2>
<p>Each level costs at least as much experience as the one before. Below level ${ranks[0].level} a skill has no rank yet.</p>
${table(['Rank', 'From level', 'Experience in all'], ranks.map((r) => [esc(rankName(r.id)), r.level, number(xpTotals[r.level])]), [1, 2])}
<p>Level ${progression.max_level} takes ${number(xpTotals[progression.max_level])} experience.</p>
<h2>Experience depends on rank</h2>
<p>Everything you train on has a rank too, such as a copper vein (H) or forging a platinum blade (D). How it compares with the rank of your skill decides how much of its experience you get:</p>
${table(['What you train on is', 'You get'], [
    ['one or more ranks above your skill', percent(src.higher)],
    ['the same rank', percent(src.same)],
    ['one rank below', percent(src.one_lower)],
    ['two or more ranks below', src.two_or_more_lower ? percent(src.two_or_more_lower) : 'nothing'],
  ], [1])}
<p>So harder work always pays best, and easy work stops paying once you have outgrown it. A worn item can add levels on top (the ${link('item', 'basegame:silver_ring')} adds 5 Mining); those count towards powers but are not trained.</p>
<h2>Powers by rank</h2>
${table(['Skill', 'Rank', 'Level', 'Power'], powers.filter((p) => p.unlock).sort((a, b) => a.unlock.skill.localeCompare(b.unlock.skill) || unlockLevel(a) - unlockLevel(b)).map((p) => [link('skill', p.unlock.skill), p.unlock.rank ? esc(rankName(p.unlock.rank)) : '–', unlockLevel(p), link('power', p.id)]), [2])}
<p class="note">Experience goes into the save file (<kbd>Ctrl</kbd>+<kbd>S</kbd>, and when the game closes) and comes back with <kbd>Ctrl</kbd>+<kbd>L</kbd>.</p>
<p class="note planned">Skills in Arcane and Divinity, and bonuses for each level, are planned.</p>`
  wikiPage({ at: '/wiki/skills/', title: 'Skills', category: 'Category', body })

  for (const s of skills) {
    const list = nodesForSkill(s.id)
    const made = recipesForSkill(s.id)
    const tools = toolsForSkill(s.id)
    const unlocks = powers.filter((p) => p.unlock?.skill === s.id).sort((a, b) => unlockLevel(a) - unlockLevel(b))
    const boosts = items.filter((i) => skillBonusesOf(i).some((b) => b.skill === s.id))
    const station = made.length ? stationById.get(made[0].station) : null
    const name = esc(nameOf(s))
    let body = infobox(name, '', [
      ['Category', esc(skillCategory(s))],
      ['Max level', s.max_level],
      list.length && ['Tool', esc(titleCase(toolWord(s.id)))],
      list.length && ['Nodes', list.length],
      station && ['Station', esc(nameOf(station))],
      station && ['Recipes', made.length],
      ['ID', `<code>${esc(s.id)}</code>`],
    ])
    if (list.length) {
      body += `<p><strong>${name}</strong> is a gathering skill. Wear ${/^[aeiou]/i.test(toolWord(s.id)) ? 'an' : 'a'} ${esc(toolWord(s.id))}, walk up to a node and press <kbd>E</kbd> to hit it. Every 20 health knocks an item loose and the last hit gives one more. When the node is used up, ${name} earns the node's experience. Nodes come back after a minute.</p>`
      body += `<h2>Nodes</h2>${table(['Node', 'Gives', 'Rank', 'Experience', 'Health', 'Items'], list.map((n) => [
        link('node', n.id), itemLink(n.item), esc(rankName(n.rank)), n.xp, n.health, nodeYield(n),
      ]), [3, 4, 5])}`
    }
    if (station) {
      body += `<p><strong>${name}</strong> is a crafting skill. It is trained at the <a href="${BASE}/wiki/crafting/">${esc(nameOf(station).toLowerCase())}</a>: every success earns the recipe's experience.</p>`
      body += `<h2>Recipes</h2>${table(['Makes', 'From', 'Rank', 'Experience'], made.map((r) => [itemLink(r.output.item), inputsText(r), esc(rankName(r.rank)), r.xp]), [3])}`
    }
    if (movement.roll_skill === s.id) {
      const winded = statusEffects.find((x) => x.id === movement.roll_debuff)
      body += `<p><strong>${name}</strong> is trained by rolling: press the same direction twice, quickly, to roll that way. Each roll is rank ${esc(rankName(movement.roll_rank))} and worth ${movement.roll_xp} experience. It leaves you ${esc(nameOf(winded))} for ${secs(winded.duration_seconds)}, which blocks the next roll.</p>`
    }
    body += `<p class="note">The experience shown is for a skill of the same rank. Higher-ranked work gives double, and work two ranks below gives nothing. See <a href="${BASE}/wiki/skills/#ranks">Levels and ranks</a>.</p>`
    if (tools.length) {
      body += `<h2>Tools</h2>${table(['Tool', 'Damage', ...list.map((n) => `Hits: ${esc(nameOf(n))}`)], tools.map((i) => [
        itemLink(i.id), toolOf(i).damage, ...list.map((n) => hits(n, toolOf(i).damage)),
      ]), [1, ...list.map((_, k) => k + 2)])}`
    }
    if (unlocks.length) {
      body += `<h2>Powers</h2>${table(['Rank', 'Level', 'Power', 'Effect'], unlocks.map((p) => [
        p.unlock.rank ? esc(rankName(p.unlock.rank)) : '–', unlockLevel(p), link('power', p.id), esc(t(p.description_key)),
      ]), [1])}<p>An unlocked power goes into the first free action bar slot. It locks again if the level drops below what it needs (for example when an item that adds levels comes off).</p>`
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
const effectName = { speed: 'Speed', jump: 'Jump', recall: 'Recall', reveal: 'Reveal', harvest: 'Harvest', xp_boost: 'Experience' }
{
  const rows = powers
    .slice()
    .sort((a, b) => (a.unlock ? 1 : 0) - (b.unlock ? 1 : 0) || unlockLevel(a) - unlockLevel(b) || nameOf(a).localeCompare(nameOf(b)))
    .map((p) => [
      `${icon(p.icon_color, 'round')}${link('power', p.id)}`,
      esc(categoryOf(p)),
      esc(t(p.description_key)),
      secs(p.cooldown_seconds),
      p.unlock ? `${esc(nameOf(byId.get(p.unlock.skill)))}, ${unlockText(p)}` : 'From the start',
    ])
  const body = `<p class="lead">Powers are the game's abilities (its spells). Put them on the action bar and press <kbd>1</kbd>–<kbd>9</kbd> to use them. <kbd>P</kbd> lists every power you know, with a tab per category.</p>
${table(['Power', 'Category', 'Effect', 'Cooldown', 'Unlocked by'], rows)}
<h2>Using powers</h2>
<ul>
<li>The action bar along the bottom has 9 slots. Drag a power from the powers list (<kbd>P</kbd>) onto a slot, drag between slots, and right-click a slot to empty it.</li>
<li>A power that needs a skill rank unlocks by itself and goes into the first free slot.</li>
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
    ['Experience', 'Multiplies the experience one skill earns for a while.'],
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
      ['Unlocked by', p.unlock ? `${link('skill', p.unlock.skill)}, ${unlockText(p)}` : 'Known from the start'],
      t(p.short_name_key) && ['Short name', esc(t(p.short_name_key))],
      ['ID', `<code>${esc(p.id)}</code>`],
    ])
    body += `<p class="lead">${esc(t(p.description_key))}</p>`
    if (p.unlock) {
      body += `<p><strong>${esc(nameOf(p))}</strong> unlocks when ${link('skill', p.unlock.skill)} reaches ${unlockText(p)}, and then goes into the first free slot on the action bar. Levels from worn items count.</p>`
    } else {
      body += `<p>The character knows <strong>${esc(nameOf(p))}</strong> from the start.${player.action_bar.includes(p.id) ? ` It starts in slot ${player.action_bar.indexOf(p.id) + 1} of the action bar.` : ' Drag it from the powers list (<kbd>P</kbd>) onto the action bar to use it.'}</p>`
    }
    if (e.type === 'reveal') {
      body += `<p>While it runs, the ${esc(nameOf(byId.get(e.skill)))} nodes nearby show on the minimap: ${nodesForSkill(e.skill).map((n) => link('node', n.id)).join(', ')}. Without a reveal power running, nodes do not show on the minimap at all.</p>`
    }
    if (e.type === 'harvest') {
      body += `<p>While it runs, every ${esc(toolWord(e.skill))} hit does ${e.multiplier} times its damage, so nodes are used up in fewer hits. See the hit counts on the ${link('skill', e.skill)} page.</p>`
    }
    if (e.type === 'xp_boost') {
      body += `<p>While it runs, everything you make with ${link('skill', e.skill)} earns ${e.multiplier} times the experience.</p>`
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
<p>Value = (base + bonuses from worn items, their enchants and modifications, and mods) × multipliers from items and mods, kept within the stat's lowest and highest value. Additions always come before multipliers.</p>
<p class="note planned">The first combat test does not use stats yet, the resistances included: the player and enemies have 100 hit points, animals their own, and each weapon you hold always hits for the same damage. Mods can already read and change every stat (see <a href="${BASE}/wiki/modding/">Modding</a>).</p>`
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
      body += `<p>No item adds to it by itself.</p>`
    }
    const upgrades = items.filter((i) => upgradeOf(i)?.def.modifiers.some((m) => m.stat === s.id))
    if (upgrades.length) {
      body += `<h2>Enchants and modifications that add to it</h2><ul>${upgrades.map((i) => `<li>${itemLink(i.id)}: ${upgradeOf(i).def.modifiers.filter((m) => m.stat === s.id).map((m) => signed(m.value)).join(', ')}</li>`).join('')}</ul>`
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
<li>When its health is gone the node is used up and the skill earns its experience, more or less depending on <a href="${BASE}/wiki/skills/#ranks">rank</a>. It comes back after its respawn time, but not while you stand on its spot.</li>
<li>A hit whose items would not fit in the inventory is refused.</li>
<li>Spots pick a random node type each time they spawn, avoiding types already standing at the other spots of their group.</li>
</ul>`
  for (const s of gatheringSkills) {
    body += `<h2>${esc(nameOf(s))}</h2>${table(['Node', 'Gives', 'Rank', 'Experience', 'Health', 'Items', 'Respawn'], nodesForSkill(s.id).map((n) => [
      `${icon(n.color)}${link('node', n.id)}`, itemLink(n.item), esc(rankName(n.rank)), n.xp, n.health, nodeYield(n), secs(n.respawn_seconds),
    ]), [3, 4, 5])}`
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
      ['Rank', esc(rankName(n.rank))],
      ['Experience', n.xp],
      ['Respawn', secs(n.respawn_seconds)],
      ['Reach', `${n.reach} m`],
      ['ID', `<code>${esc(n.id)}</code>`],
    ])
    body += `<p><strong>${esc(nameOf(n))}</strong> is gathered with ${link('skill', n.skill)}. ${esc(t(n.action_key, 'Hit'))} it with a ${esc(t(n.tool_key, 'tool'))} (<kbd>E</kbd> within ${n.reach} m). It has ${n.health} health and gives ${nodeYield(n)} ${link('item', n.item)} in all: one per ${n.health_per_item ?? 20} health and ${n.bonus_yield ?? 1} more when it is used up. It is rank ${esc(rankName(n.rank))}, and using it up is worth ${n.xp} ${esc(nameOf(byId.get(n.skill)))} experience at that <a href="${BASE}/wiki/skills/#ranks">rank</a>.</p>`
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

// ── Wiki: crafting ──────────────────────────────────────────────────────────

{
  const game = {
    heat: 'Keep the heat inside the moving zone for 8 seconds, with <kbd>Space</kbd>.',
    strike: 'Strike five times with <kbd>Space</kbd>, each time when the marker is in the middle.',
  }
  // In the order things are made: smelter, anvil, workbench, then the scribing desk
  const ORDER = ['smelter', 'anvil', 'workbench', 'scribing_desk']
  const crafting = stations
    .filter((s) => s.minigame && recipes.some((r) => r.station === s.id))
    .sort((a, b) => (ORDER.indexOf(short(a.id)) + 1 || 99) - (ORDER.indexOf(short(b.id)) + 1 || 99))
  const standsOn = (s) => areas.filter((a) => a.stations?.some((x) => x.station === s.id))
  const carried = crafting.filter((s) => player.inventory.some((e) => stationOf(byId.get(e.item))?.id === s.id))
  const fixed = crafting.filter((s) => standsOn(s).length)
  let body = `<p class="lead">Smelt ore into ingots, forge blades and heads at the anvil, saw wood, tan and sew leather and put tools and weapons together at the workbench, and turn flowers into scrolls at the scribing desk, with a small test of skill each time.</p>
<h2>How it works</h2>
<ul>
${carried.length ? `<li>The character carries ${carried.map((s) => article(nameOf(s).toLowerCase())).join(' and ')} from the start. Right-click one in the inventory to set it down, and press <kbd>E</kbd> next to it to open it. "Pick up" in its window takes it back.</li>` : ''}
${fixed.map((s) => `<li>${article(nameOf(s).toLowerCase()).replace(/^a/, 'A')} stands on ${standsOn(s).map((a) => `<a href="${url.map(a.id)}">${esc(nameOf(a))}</a>`).join(' and ')}. Press <kbd>E</kbd> next to it to open it.</li>`).join('\n')}
<li>Pick a recipe and play its minigame. While it runs the character stands still and takes no damage.</li>
<li>A score under half fails and uses up the materials. Giving up or closing the window costs nothing.</li>
<li>A success earns experience in the recipe's skill, more or less depending on <a href="${BASE}/wiki/skills/#ranks">rank</a>.</li>
</ul>`
  for (const s of crafting) {
    const list = recipes.filter((r) => r.station === s.id).sort((a, b) => a.xp - b.xp)
    const trains = [...new Set(list.map((r) => r.skill))].map((id) => link('skill', id)).join(' and ')
    body += `<h2>${esc(nameOf(s))}</h2><p>${game[s.minigame]} Trains ${trains}.</p>${table(['Makes', 'From', 'Rank', 'Experience'], list.map((r) => [itemLink(r.output.item), inputsText(r), esc(rankName(r.rank)), r.xp]), [3])}`
  }
  body += `<p>A few recipes make something a rank higher than what goes in, such as bronze from copper and tin.</p>
<p class="note planned">Recipes that take any fitting material, and results whose quality depends on material, minigame and skill, are planned.</p>`
  wikiPage({ at: '/wiki/crafting/', title: 'Crafting', category: 'Category', body })
}

// ── Wiki: enchants and modifications ────────────────────────────────────────

{
  const carrier = (def) => items.find((i) => upgradeOf(i)?.def === def)
  const room = (socket) => items.filter((i) => i.components?.mod_slots?.includes(socket)).map((i) => itemLink(i.id)).join(', ')
  const sockets = [...new Set(itemMods.map((m) => m.socket))]
  const byCapacity = materials.slice().sort((a, b) => b.properties.enchant_capacity - a.properties.enchant_capacity || nameOf(a).localeCompare(nameOf(b)))
  wikiPage({
    at: '/wiki/upgrades/',
    title: 'Enchants and modifications',
    category: 'Category',
    body: `<p class="lead">An item can be changed after it is made: enchants add magic to it, modifications add something physical. Both count while the item is worn, and both are saved with the character.</p>
<p>Drag a scroll, plate, lining or coating onto another item, in the bag or worn. It is used up, or the game says why it does not fit.</p>
<h2>Enchants</h2>
${table(['Scroll', 'Adds', 'Power'], enchants.map((e) => [itemLink(carrier(e).id), modifierText(e.modifiers), e.power]), [2])}
<p>What an item can hold depends on its material. The powers of its enchants may add up to the material's capacity, the same enchant cannot be put on twice, and an enchant cannot be taken off again.</p>
<h2>Modifications</h2>
${table(['Modification', 'Goes in', 'Adds', 'Weight'], itemMods.map((m) => [itemLink(carrier(m).id), esc(titleCase(m.socket)), modifierText(m.modifiers), `${signed(m.weight_change)} kg`]), [3])}
<p>These items have room, for one of each kind at most:</p>
<ul>${sockets.map((x) => `<li><strong>${esc(titleCase(x))}:</strong> ${room(x) || 'no item yet'}</li>`).join('')}</ul>
<h2 id="materials">Materials</h2>
<p>Most items are made of a material. It decides how much enchanting the item can take, and what it is worth when it is fed to a <a href="${BASE}/wiki/islands/">floating island</a>.</p>
${table(['Material', 'Enchant capacity', 'Growth per kg'], byCapacity.map((m) => [esc(nameOf(m)), m.properties.enchant_capacity || 'Cannot be enchanted', m.properties.growth_value]), [1, 2])}
<p class="note planned">Fire, cold and acid resistance are shown on the character panel, but nothing uses them yet. Taking a modification out again, and items that wear out, are not in the game yet.</p>`,
  })
}

// ── Wiki: floating islands ──────────────────────────────────────────────────

// The words on each area's page
const AREA_TEXT = {
  start: {
    short: 'Where the game starts: the Growth Engine, a workbench, hares, boars and wolves, the showcase chests, and portals to every other island',
    intro: `<p>The floating island where the game starts. The Growth Engine beside the starting point makes it bigger, and a workbench stands next to it. Hares and boars graze here and wolves hunt; the showcase chests hold one of every item. Portals lead to <a href="${BASE}/wiki/maps/next/">Next</a>, the <a href="${BASE}/wiki/maps/arcane-library/">Arcane Library</a>, the <a href="${BASE}/wiki/maps/highlands/">Highlands</a> and the <a href="${BASE}/wiki/maps/building-island/">Building Island</a>. See <a href="${BASE}/wiki/islands/">Floating islands</a>.</p>`,
    obstacles: '<p>Mind the rim: there is nothing below it. The climbing wall can be climbed. Loose stones lie about the top; mined, they are gone for good.</p>',
    spots: 'Up the ramp, the blue platform has rows of spots for ore, stone, trees and flowers.',
  },
  next: {
    short: 'Iron, mithril, platinum and silver ore, and trees; no Growth Engine',
    intro: `<p>A smaller, rockier island, reached through the portal on <a href="${BASE}/wiki/maps/start/">Start</a>. The portal here leads back. Its ore is of the better kinds: iron, mithril, platinum and silver. There is no Growth Engine on it.</p>`,
    spots: 'There is a row of ore on one side and a row of trees on the other.',
  },
  arcane_library: {
    short: 'A library that grows a rank with each size, the scribing desk and the librarian',
    intro: `<p>A small island with a library, reached through a portal on <a href="${BASE}/wiki/maps/start/">Start</a>. Its Growth Engine takes only scrolls and spells, and each time it grows the island moves up a rank and the library gets bigger. The scribing desk makes scrolls from flowers, and from the second growth the librarian hands out spells. See <a href="${BASE}/wiki/islands/#library">Floating islands</a>.</p>`,
    obstacles: '<p>The map shows the library at the first size.</p>',
    spots: 'Flower patches for the scribing desk.',
  },
  highlands: {
    short: 'Ranks B to Legendary: the rarest ore, stone, trees and flowers, bears to dragons, and a smelter, anvil and workbench',
    intro: `<p>The island for ranks B to Legendary, reached through a portal on <a href="${BASE}/wiki/maps/start/">Start</a> and seen from nowhere else. Its resources are the rarest kinds, and Legendary ones appear a tenth as often and come back after 10 minutes. Bears, basilisks, mammoths, wyverns and a dragon live here, and a smelter, an anvil and a workbench stand ready.</p>`,
    spots: 'Ore, stone, trees and flowers, each of the high ranks.',
  },
  building_island: {
    short: 'An empty island where building is allowed, with a box of parts',
    intro: `<p>A wide, empty island for <a href="${BASE}/wiki/building/">building</a>, reached through a portal on <a href="${BASE}/wiki/maps/start/">Start</a>. It is the only place where building parts can be placed so far. A box by the portal holds oak and granite parts and ground tiles to begin with.</p>`,
    spots: '',
  },
  test_yard: {
    intro: '<p>A flat, grassy yard with obstacles for trying out movement, and a raised platform with resource nodes for trying out gathering. The game started here at first; now it opens only when the game is run with <code>-- --area=basegame:test_yard</code>.</p>',
    obstacles: '<p>The red tunnel can only be passed crawling (<kbd>Z</kbd>) and the beam on two posts only sneaking (<kbd>Ctrl</kbd>). The crates and the platform edge are good for practising climbing onto ledges.</p>',
    spots: 'Up the ramp, the blue platform has three rows of spots.',
  },
}

{
  const islands = areas.filter((a) => a.island)
  const start = islands[0]
  const { radius, growth_percent: percent, base_cost: cost, max_growths: most = 5 } = start.island
  // The same sums as island_growth.gd: the cost follows the island's area
  const growths = [...Array(most + 1).keys()].map((n) => {
    const scale = (1 + percent / 100) ** n
    return [n, `${(radius * scale).toFixed(1)} m`, n < most ? Math.round(cost * scale ** 2) : 'Fully grown']
  })
  const library = islands.find((a) => a.island.ranks)
  const rankRows = library?.island.ranks.map((r, n) => [n, `${(library.island.radius * (1 + library.island.growth_percent / 100) ** n).toFixed(1)} m`, esc(rankName(r))])
  const librarian = library && stations.find((s) => s.function === 'hand_out' && library.stations?.some((x) => x.station === s.id))
  const librarianFrom = librarian && library.stations.find((x) => x.station === librarian.id).from_growth
  const hidden = islands.filter((a) => a !== start && !islands.some((b) => b.islands?.some((i) => i.type === a.id)))
  const feed = ['copper_ore', 'iron_ore', 'iron_ingot', 'mithril_ore', 'platinum_ingot', 'oak_log']
    .map((x) => byId.get(`basegame:${x}`))
    .filter(Boolean)
  wikiPage({
    at: '/wiki/islands/',
    title: 'Floating islands',
    category: 'Guide',
    body: `<p class="lead">The game starts on an island in the sky, with portals to ${plural(islands.length - 1, 'other', 'others')}. You can make an island grow by sacrificing items to it.</p>
<p>An island has a grassy top with rocks round the edge, over a cone of earth and rock with vines hanging from it, under a starry sky. There is nothing below: fall more than 5 m below the lowest island and you start over at the island's starting point.</p>
<h2>Making an island grow</h2>
<ul>
<li>Near the starting point stands the Growth Engine. Press <kbd>E</kbd> next to it to open its window.</li>
<li>Drag items from the bags into its 10 slots, or right-click them in the inventory. Right-click a slot to take an item back. Then press <strong>Sacrifice</strong>: everything in the slots is used up.</li>
<li>An item is worth its weight times the growth value of its <a href="${BASE}/wiki/upgrades/#materials">material</a>. Enchanted and modified items cannot be placed, and neither can an item worth nothing.</li>
<li>When the bar is full the island's radius grows by ${percent}%. What is left over counts towards the next time, so one big sacrifice can grow it more than once, up to ${plural(most, 'time', 'times')}. A fully grown island takes nothing more.</li>
<li>What is left in the slots when you close the window stays there, and is kept in the save.</li>
</ul>
${table(['Times grown', 'Radius', 'Cost of the next'], growths, [0, 1, 2])}
<p>The cost follows the island's area, so every step costs more than the one before. The table is for ${esc(nameOf(start))}, which begins with a radius of ${radius} m.</p>
<h2>What things are worth</h2>
${table(['Item', 'Growth for one'], feed.map((i) => [itemLink(i.id), growthWorth(i)]), [1])}
<h2>Portals</h2>
<p>A violet ring is a portal. Press <kbd>E</kbd> within 2.5 m of it to travel. You take along what you carry, your skills, what you hold and your health.</p>
<p>An island you leave keeps its size, its resource nodes, its animals, the stations set down on it and what is in its boxes, and the save keeps them too. Enemies you called up are not kept.</p>
<h2>Jumping between islands</h2>
<p>The islands you can see from the one you are on are solid. A running jump that lands on one takes you there, at the same spot, though most are too far apart for that.</p>
<h2>The islands</h2>
${table(['Island', 'Radius', 'Grows', 'What is there'], islands.map((a) => [
    `<a href="${url.map(a.id)}">${esc(nameOf(a))}</a>`, `${a.island.radius} m`,
    a.island.growth_percent && a.stations?.some((x) => stationById.get(x.station)?.function === 'island_growth') ? `${a.island.growth_percent}%, up to ${a.island.max_growths ?? 'any number of'} times` : '–',
    AREA_TEXT[short(a.id)]?.short ?? '',
  ]), [1])}
${hidden.length ? `<p>${hidden.map((a) => esc(nameOf(a))).join(' and ')} cannot be seen from the other islands; the way there is the portal.</p>` : ''}
${library ? `<h2 id="library">${esc(nameOf(library))}</h2>
<p>The library island grows by its own rules. Its Growth Engine takes only scrolls and spells, and each size gives the island a rank and a bigger library:</p>
${table(['Times grown', 'Radius', 'Rank'], rankRows, [0, 1])}
<p>The scribing desk turns flowers into scrolls, to feed it with.${librarian ? ` From rank ${esc(rankName(library.island.ranks[librarianFrom ?? 0]))} the ${esc(nameOf(librarian).toLowerCase())} stands there: press <kbd>E</kbd> by it and it gives you a spell of the island's rank or lower, one each time you ask.` : ''} See ${items.filter(isSpell).map((i) => itemLink(i.id)).join(', ')}.</p>` : ''}`,
  })
}

// ── Wiki: storage boxes ─────────────────────────────────────────────────────

// The boxes on an island, counted by kind
const boxCount = (a) => {
  const n = new Map()
  for (const c of a.containers ?? []) n.set(c.container, (n.get(c.container) ?? 0) + 1)
  return [...n].map(([id, k]) => `${k > 1 ? `${k} × ` : ''}${esc(nameOf(byId.get(id)))}`).join(', ')
}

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
<p>What is in a box stays there when you leave the island, and the save keeps it.</p>
<h2>Where</h2>
<ul>${areas.filter((a) => a.containers?.length).map((a) => `<li><a href="${url.map(a.id)}">${esc(nameOf(a))}</a>: ${boxCount(a)}</li>`).join('')}</ul>`,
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
  return { cap: num('MAX_HOSTILES'), near: num('ANCHOR_MIN'), far: num('ANCHOR_MAX') }
})()
const hp = constants('combat', 'hit_points.gd')('DEFAULT_MAX')

wikiPage({
  at: '/wiki/characters/',
  title: 'Characters',
  category: 'Category',
  body: `<p class="lead">The people and creatures of Urworld: the player character, a test enemy, a wanderer and ${plural(creatures.length, 'kind', 'kinds')} of animal.</p>
<div class="cat-grid">
<a class="card" href="${BASE}/wiki/characters/player/"><h3>The player character</h3><p>Your character: stats, starting gear, skills, powers and how it moves.</p></a>
<a class="card" href="${BASE}/wiki/creatures/"><h3>Animals</h3><p>${plural(creatures.length, 'animal', 'animals')} to hunt, from the hare to the dragon, and what their bodies give.</p></a>
<a class="card" href="${BASE}/wiki/characters/hostile/"><h3>Hostile</h3><p>An enemy with a club, which you call up yourself.</p></a>
<a class="card" href="${BASE}/wiki/characters/red-blob/"><h3>Red blob</h3><p>A small wanderer that does nothing else.</p></a>
</div>
<p class="note planned">AI with senses and goals, and more kinds of people and monsters, are planned.</p>`,
})

{
  const m = movement
  const st = moveStates
  const body = `${infobox('Player character', icon('#d8a13a', 'big round'), [
    hp && ['Hit points', hp],
    ['Inventory', `${player.inventory_slots} slots`],
    ['Stats', player.stats.length],
    ['Skills', player.skills.length],
    ['Powers', player.powers.length],
    ['Height', `${m.stand_height} m`],
  ])}
<p>The character you play: an animated model on the skeleton that all humanoid characters share. Walking, running, jumping, rolling, sneaking, climbing onto ledges, chopping and harvesting are recorded animations. Worn weapons, tools, armour and clothes show on it. <kbd>F1</kbd> holds the club, <kbd>F2</kbd> the revolver, <kbd>F3</kbd> nothing and <kbd>F4</kbd> the bow. Below ${Math.round((movement.wounded_below ?? 0.3) * 100)}% of its hit points it limps.</p>
<h2>Fighting</h2>
<p>Left-click to swing the club, or to shoot the revolver or bow at the crosshair; hold the right mouse button to aim first. Special ammunition, thrown weapons and grenades are used from the action bar. The character has ${hp ?? 100} hit points${player.healing ? ` and heals ${player.healing.per_second} a second once it has not been hurt for ${secs(player.healing.delay_seconds)}` : ''}. At 0 the screen says "You died" and the character starts over at the area's starting point. See <a href="${BASE}/wiki/characters/hostile/">Hostile</a> and <a href="${BASE}/wiki/creatures/">Animals</a>.</p>
${player.kill_skills ? `<p>Killing an animal gives its experience to ${link('skill', player.kill_skills.melee)} or ${link('skill', player.kill_skills.ranged)}, by what hit it last. Both are learned on the first kill.</p>` : ''}
<h2>Stats</h2>
${table(['Stat', 'Base value'], player.stats.map((id) => [link('stat', id), byId.get(id)?.base ?? '']), [1])}
<h2>Starting equipment</h2>
${table(['Item', 'Slot'], player.equipped.map((id) => [itemLink(id), slotName(slotOf(byId.get(id)) ?? '')]))}
<h2>Starting inventory</h2>
<ul class="columns">${player.inventory.map((e) => `<li>${itemLink(e.item)}${e.count > 1 ? ` ×${e.count}` : ''}</li>`).join('')}</ul>
<h2>Skills and powers</h2>
<p>Skills: ${player.skills.map((id) => link('skill', id)).join(', ')}, all starting at 0.</p>
<p>Powers: ${player.powers.map((id) => link('power', id)).join(', ')}. ${player.action_bar.filter((id) => powers.some((p) => p.id === id)).map((id) => link('power', id)).join(' and ')} start on the action bar, together with ${player.action_bar.filter((id) => items.some((i) => i.id === id)).map((id) => link('item', id)).join(', ')}. ${powers.filter((p) => !p.unlock).length} powers are known from the start; the rest unlock with skill ranks.</p>
<h2>Movement</h2>
${table(['', 'Speed', 'Height'], [
    ['Walk', `${st.walk.speed} m/s`, `${st.walk.height} m`],
    ['Run (<kbd>Shift</kbd>)', `${st.run.speed} m/s`, `${st.run.height} m`],
    ['Sneak (<kbd>Ctrl</kbd>)', `${st.sneak_walk.speed} m/s`, `${st.sneak_walk.height} m`],
    ['Crawl (<kbd>Z</kbd>)', `${st.crawl_move.speed} m/s`, `${st.crawl_move.height} m`],
    ['Roll (a direction twice)', `${st.roll.speed} m/s for ${st.roll.duration} s`, `${st.roll.height} m`],
    ['Climb onto a ledge', `${st.climb_up.speed} m/s`, `up to ${m.climb_reach} m above the feet`],
  ])}
<p>Jumping (<kbd>Space</kbd>) works only while standing. In the air you can still steer a little. Moving towards a flat top no higher than ${m.climb_reach} m above your feet (about your middle) while falling or at the top of a jump grabs the edge and climbs up. You can only stand up from sneaking or crawling where there is room.</p>
<p class="muted small">All of these numbers come from the movement profile <code>${esc(m.id)}</code> and its movement states, so a mod can change them or add new ways to move.</p>
<p class="note">Wall and ladder climbing and flying work in the movement system. The start island has a climbing wall to try climbing on; there is no key for flying yet.</p>`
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
<p>The first enemy: the character model in red, with a club in its hand. None appear by themselves. Press <kbd>H</kbd>, or choose Spawn enemy in the <kbd>Esc</kbd> menu, and one appears ${hostile.near && hostile.far ? `${+hostile.near}–${+hostile.far} m from the start` : 'near the start'}${hostile.cap ? `, up to ${hostile.cap} at a time` : ''}.</p>
<p>A hostile notices you within 10 m, runs up to club reach and swings for as long as you stay close. For now most of its strikes miss. It moves by the same rules as you do and has the same ${hp ?? 100} hit points, but does not heal. When its hit points run out it falls, lies a moment and is gone. It gives no experience.</p>
<h2>Fighting back</h2>
<p>Hold the club with <kbd>F1</kbd> and left-click to swing (the mouse must be captured). A hit does 20 damage, so five hits take a hostile down. The revolver (<kbd>F2</kbd>), the bow (<kbd>F4</kbd>), thrown weapons and grenades work too; see <a href="${BASE}/wiki/controls/">Controls</a>. If your own hit points run out, you start over at the area's starting point.</p>
<p class="note planned">This is a first test of fighting. The full damage pipeline, with resistances from stats, the numbers on the weapons and magic attacks, is planned, and so are enemies that appear by themselves.</p>`,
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
<p>A small red creature that wanders around near the start. It was the first test of creatures in the game: one appears near you as soon as the game starts${npc.min && npc.max ? `, and another every ${npc.min}–${npc.max} seconds` : ', and more appear over time'}${npc.cap ? `, up to ${npc.cap}` : ''}.</p>
<p>Each blob picks a random direction now and then and walks. It bumps into walls, obstacles and you, but does nothing else: no goals, no fighting, no talking. For an enemy that fights back, see <a href="${BASE}/wiki/characters/hostile/">Hostile</a>.</p>
<p>For creatures that can be hunted, see <a href="${BASE}/wiki/creatures/">Animals</a>.</p>`,
})

// ── Wiki: animals ───────────────────────────────────────────────────────────

const homesOf = (c) => areas.filter((a) => a.beasts?.some((b) => b.creature === c.id))
const yieldText = (y) => `${y.min === y.max ? y.min : `${y.min}–${y.max}`} × ${itemLink(y.item)}${y.chance < 1 ? ` (${Math.round(y.chance * 100)}% of the time)` : ''}`
const manner = (c) =>
  c.aggressive ? 'Attacks on sight' : c.damage ? 'Fights back when hurt' : 'Harmless'

wikiPage({
  at: '/wiki/creatures/',
  title: 'Animals',
  category: 'Category',
  body: `<p class="lead">${plural(creatures.length, 'kind', 'kinds')} of animal live on the islands, one rank each from E to Legendary. They are hunted with the weapons you fight with, and their bodies are skinned and butchered for hides, meat and more.</p>
${table(['Animal', 'Rank', 'Hit points', 'Damage', 'Behaviour', 'Lives on', 'Experience'], creatures.map((c) => [
    `${icon(c.shape?.color, 'round')}${link('creature', c.id)}`, esc(rankName(c.rank)), c.hit_points, c.damage || '–', manner(c),
    homesOf(c).map((a) => `<a href="${url.map(a.id)}">${esc(nameOf(a))}</a>`).join(', ') || '–', c.xp,
  ]), [2, 3, 6])}
<h2>Hunting</h2>
<p>Animals are hit by the club, shots and thrown items like any enemy. A calm animal only notices you once it is hurt. One that is far from its spot (its leash) gives up and walks home. Those that graze wander about and stop now and then to eat. A dead animal is back at its spot after its respawn time.</p>
<p>A kill gives no items by itself, but it does give the animal's experience to ${player.kill_skills ? `${link('skill', player.kill_skills.melee)} or ${link('skill', player.kill_skills.ranged)}` : 'Melee or Ranged'}, by what hit it last.</p>
<h2>Skinning and butchering</h2>
<p>The body stays where it fell for ${secs(creatures[0].corpse_seconds ?? 300)}. Press <kbd>E</kbd> at it to take the next part: first skin it with a skinning knife worn in its slot (pelt, hide or scale), then butcher it with a cleaver (meat, and a chance of a bone, tooth, claw, tusk or fang). Each step trains ${link('skill', 'basegame:skinning')} or ${link('skill', 'basegame:butchering')} and gives the animal's experience. You need room in the bags for the most it can give. After the last step the body is gone.</p>
<p>Hides, pelts and scales are tanned into leather at the workbench, then cut into sword grips or sewn into leather caps and bracers; see <a href="${BASE}/wiki/crafting/">Crafting</a>.</p>`,
})

for (const c of creatures) {
  const homes = homesOf(c)
  let body = infobox(esc(nameOf(c)), icon(c.shape?.color, 'big round'), [
    ['Rank', esc(rankName(c.rank))],
    ['Hit points', c.hit_points],
    ['Damage', c.damage || '–'],
    c.damage && ['Misses', `${Math.round(c.miss_chance * 100)}% of its strikes`],
    ['Behaviour', manner(c)],
    c.aggressive && ['Notices you', `within ${c.detect_radius} m`],
    ['Leash', `${c.leash_radius} m`],
    ['Back after', secs(c.respawn_seconds)],
    ['Experience', c.xp],
    ['ID', `<code>${esc(c.id)}</code>`],
  ])
  const name = esc(nameOf(c))
  body += `<p>The <strong>${name.toLowerCase()}</strong> is a rank ${esc(rankName(c.rank))} animal${homes.length ? ` on ${homes.map((a) => `<a href="${url.map(a.id)}">${esc(nameOf(a))}</a>`).join(' and ')}` : ''}. `
  body += c.aggressive
    ? `It attacks anyone who comes within ${c.detect_radius} m, for ${c.damage} damage a strike, and chases no further than ${c.leash_radius} m from its spot.`
    : c.damage
      ? `It leaves you alone until it is hurt; then it fights back for ${c.damage} damage a strike, no further than ${c.leash_radius} m from its spot.`
      : 'It never attacks.'
  if (c.grazes) body += ' When nothing troubles it, it wanders about and grazes.'
  body += `</p><p>It has ${c.hit_points} hit points and is back at its spot ${secs(c.respawn_seconds)} after it dies. A kill gives ${c.xp} experience in Melee or Ranged.</p>`
  if (c.harvests?.length) {
    body += `<h2>Its body</h2><p>Press <kbd>E</kbd> at the body, within ${secs(c.corpse_seconds ?? 300)}, for each step in turn:</p>`
    body += table(['Step', 'Tool', 'Skill', 'Gives', 'Experience'], c.harvests.map((h) => [
      esc(t(h.action_key, titleCase(short(h.skill)))), esc(t(h.tool_key, 'tool')), link('skill', h.skill), h.yields.map(yieldText).join(', '), h.xp,
    ]), [4])
  }
  if (c.drops?.length) body += `<p>A kill also puts ${c.drops.map((d) => itemLink(d.item)).join(', ')} straight into the bags.</p>`
  wikiPage({ at: `/wiki/creatures/${slug(c.id)}/`, title: nameOf(c), crumbs: [['Animals', '/wiki/creatures/']], category: 'Animal', body })
}

// ── Wiki: building and furniture ────────────────────────────────────────────

{
  const parts = load('building_parts')
  const madeBy = (partId) => items.filter((i) => buildableOf(i)?.part === partId).sort((a, b) => rankOf(a.rank).level - rankOf(b.rank).level)
  const SLOT_TEXT = {
    foundation: 'Fills a cell; its top, at 0.6 m, is the floor of level 0',
    floor: 'Fills a cell on levels 1–4',
    wall: 'Stands on the edge between two cells, on levels 0–3',
    stairs: 'Runs over two cells and climbs one storey',
    roof: 'Fills a cell on levels 1–4',
    ground: 'Fills a cell flush with the ground; needs no support',
  }
  const order = ['foundation', 'floor', 'wall', 'stairs', 'roof', 'ground']
  const partName = (p) => titleCase(short(p.id))
  const rows = parts
    .filter((p) => madeBy(p.id).length)
    .sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot) || partName(a).localeCompare(partName(b)))
    .map((p) => [esc(partName(p)), SLOT_TEXT[p.slot] ?? titleCase(p.slot), madeBy(p.id).map((i) => itemLink(i.id)).join(', ')])
  const where = areas.filter((a) => a.building)
  wikiPage({
    at: '/wiki/building/',
    title: 'Building',
    category: 'Guide',
    body: `<p class="lead">Houses are built from parts on a grid: foundations, floors, walls, windows, doors, stairs and roofs: ${plural(items.filter(buildableOf).length, 'building item', 'building items')} in woods and stones of every rank. Ground tiles and roads are laid the same way.</p>
<p>Building is allowed only on islands that allow it${where.length ? `: ${where.map((a) => `<a href="${url.map(a.id)}">${esc(nameOf(a))}</a>`).join(', ')}, through the portal on the start island. A box there holds the first parts` : ''}.</p>
<h2>Build mode</h2>
${table(['Key', 'Action'], [
    ['<kbd>B</kbd>', 'Open the building menu with the parts you carry; pick one'],
    ['Left click', 'Place the part where the see-through preview is: green where it fits, red where not'],
    ['<kbd>Q</kbd>', 'Turn the part'],
    ['<kbd>T</kbd> / <kbd>G</kbd>', 'Move the preview a storey up / down (it starts on the storey you stand on)'],
    ['<kbd>X</kbd>', 'Take down the part under the crosshair; it goes back to the bags'],
    ['Right click', 'Leave build mode'],
    ['<kbd>E</kbd> at a door', 'Open or close it'],
  ])}
<h2>The grid</h2>
<p>Cells are 2 m and storeys 3 m. A part must be within 8 m, over the ground and free of characters, machines and obstacles.</p>
<ul>
<li>A wall needs a foundation or floor on one side.</li>
<li>A floor or roof needs a wall under one of its sides, or a neighbouring floor or roof that has one.</li>
<li>Stairs need a foundation or floor in both cells, with no floor above them and no wall across them.</li>
<li>A part that holds another up, or has furniture on it, cannot be taken down.</li>
<li>A ground tile shares its cell with a foundation, so a cell has one or the other. Roads join up by themselves: straight, bend, T or crossing.</li>
</ul>
<p>An open door does not block the way, and it will not close on anyone. What is built, and whether doors are open, is kept with the island in the save.</p>
<h2>Building inventory</h2>
<p>Parts are heavy, so the character has a second inventory just for them, with no limit. Right-click a part in the bags and choose <em>Add to building inventory</em> to move the whole stack. Building takes from the bags first, then from the building inventory, and the building menu can take parts back out.</p>
<h2>Parts</h2>
${table(['Part', 'Where it goes', 'Built with'], rows)}`,
  })
}

{
  const pieces = load('furnishings')
  const madeBy = (pieceId) => items.filter((i) => furnishingOf(i)?.piece === pieceId)
  const placed = (p) => (p.mount === 'wall' ? 'On a wall' : p.small ? (p.flat ? 'Flat, on a floor or a surface' : 'On a floor or a surface') : 'On a floor')
  const limit = areas.find((a) => a.furnishing_limit)?.furnishing_limit ?? 200
  wikiPage({
    at: '/wiki/furniture/',
    title: 'Furniture',
    category: 'Guide',
    body: `<p class="lead">Beds, tables, chairs, bookcases, rugs and small things like candles and books can be set down anywhere, inside a house or out in the open, on every island.</p>
<h2>Setting it down</h2>
${table(['Key', 'Action'], [
    ['<kbd>B</kbd>', 'Open the menu (furniture is listed with the building parts); pick a piece'],
    ['<kbd>Q</kbd>', 'Turn it 15 degrees'],
    ['Left click', 'Set it down where the see-through preview is: green where it fits, red where not'],
    ['<kbd>X</kbd>', 'Take back the piece under the crosshair'],
    ['Right click', 'Leave'],
  ])}
<p>A piece rests on the ground, on a building part or on another piece, within 8 m. Small things also stand on the tops of tables, shelves and the like. Wall pieces, such as curtains, hang flat against the wall you aim at. Taking a piece back takes back everything standing on it. An island holds at most ${limit} pieces, and they are kept with it in the save.</p>
<h2>Pieces</h2>
${table(['Piece', 'Stands', 'Items'], pieces
    .filter((p) => madeBy(p.id).length)
    .sort((a, b) => !!a.small - !!b.small || short(a.id).localeCompare(short(b.id)))
    .map((p) => [esc(titleCase(short(p.id))), placed(p), madeBy(p.id).map((i) => itemLink(i.id)).join(', ')]))}`,
  })
}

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
  stone_a: 'Standing stone',
  stone_b: 'Standing stone',
  climbing_wall: 'Climbing wall',
}

const LIBRARY_PARTS = { back: 'Library wall', side: 'Library wall', front: 'Library wall', shelf: 'Bookshelf', books: 'Books' }
const obstacleNote = (o) => {
  const part = o.name.match(/^library_\d+_([a-z]+)/)?.[1]
  return (part && LIBRARY_PARTS[part]) ?? OBSTACLE_NOTES[o.name.replace(/^start_/, '')] ?? titleCase(o.name)
}
// An island that changes as it grows is shown at its first size
const atStart = (o) => !(o.from_growth > 0) && !(o.until_growth <= 0)


function mapSvg(area) {
  // An island may reach past its chunks: make room for its whole circle
  const size = area.island ? 2 * area.island.radius + 4 : area.chunk_size_m * Math.max(area.size_chunks.x, area.size_chunks.z)
  const h = size / 2
  const shapes = (area.obstacles ?? [])
    .filter(atStart)
    .map((o) => {
      const [x, , z] = o.position
      const [w, , d] = o.size
      const tilt = o.rotation_deg?.[0] ?? 0
      const depth = d * Math.cos((tilt * Math.PI) / 180)
      const yaw = o.rotation_deg?.[1] ?? 0
      return `<rect x="${x - w / 2}" y="${z - depth / 2}" width="${w}" height="${depth}" fill="${o.color}" stroke="#081428" stroke-width="0.15"${yaw ? ` transform="rotate(${-yaw} ${x} ${z})"` : ''}><title>${esc(obstacleNote(o))}</title></rect>`
    })
    .join('')
  // Ore, trees and flowers, by the skill of what can stand there
  const spotColor = (g) => ({ mining: '#d07a3a', woodcutting: '#5fa04e', herbalism: '#c468b8' })[short(byId.get(g.pool[0].node).skill)] ?? '#4fc3f7'
  const spots = (area.resource_groups ?? [])
    .flatMap((g) => g.spots.map(([x, , z]) => `<circle cx="${x}" cy="${z}" r="0.8" fill="${spotColor(g)}" stroke="#081428" stroke-width="0.2"><title>Resource spot</title></circle>`))
    .join('')
  const boxes = (area.containers ?? [])
    .map((c) => {
      const def = byId.get(c.container)
      const [x, , z] = c.position
      return `<rect x="${x - 0.55}" y="${z - 0.4}" width="1.1" height="0.8" fill="${def?.color ?? '#888'}" stroke="#e0c79d" stroke-width="0.12"><title>${esc(def ? nameOf(def) : c.container)}</title></rect>`
    })
    .join('')
  const machines = (area.stations ?? [])
    .filter(atStart)
    .map(({ station, position: [x, , z] }) => `<rect x="${x - 0.8}" y="${z - 0.8}" width="1.6" height="1.6" fill="#4ff0f0" stroke="#081428" stroke-width="0.2"><title>${esc(nameOf(stationById.get(station)))}</title></rect>`)
    .join('')
  const portals = (area.portals ?? [])
    .map(({ target, position: [x, , z] }) => `<circle cx="${x}" cy="${z}" r="1.1" fill="none" stroke="#d58cff" stroke-width="0.6"><title>Portal to ${esc(nameOf(areas.find((a) => a.id === target)))}</title></circle>`)
    .join('')
  const animals = (area.beasts ?? [])
    .map(({ creature, position: [x, , z] }) => {
      const c = byId.get(creature)
      return `<circle cx="${x}" cy="${z}" r="1" fill="${esc(c?.shape?.color ?? '#a33')}" stroke="#f4e9d8" stroke-width="0.25"><title>${esc(c ? nameOf(c) : creature)}</title></circle>`
    })
    .join('')
  const [sx, , sz] = area.spawn ?? [0, 0, 0]
  const grid = []
  for (let v = -h; v <= h; v += area.chunk_size_m / 4) {
    grid.push(`<line x1="${v}" y1="${-h}" x2="${v}" y2="${h}"/><line x1="${-h}" y1="${v}" x2="${h}" y2="${v}"/>`)
  }
  return `<figure class="screenshot" style="max-width:34rem"><svg viewBox="${-h} ${-h} ${size} ${size}" role="img" aria-label="Top-down map of ${esc(nameOf(area))}" style="display:block;background:${area.island ? '#0a1a3a' : '#2f5d34'}">
${area.island ? `<circle r="${area.island.radius}" fill="${esc(area.island.top_color ?? '#2f5d34')}"/>` : `<g stroke="#3d7043" stroke-width="0.08">${grid.join('')}</g>`}${shapes}${spots}${boxes}${machines}${animals}${portals}
<path d="M${sx} ${sz - 1.4} l1 2.2 h-2 z" fill="#d8a13a" stroke="#081428" stroke-width="0.15"><title>Start</title></path>
</svg><figcaption>Seen from above, ${area.island ? `${2 * area.island.radius} m across` : `${size} × ${size} m`}. Yellow arrow: start. Dots: resource spots (orange ore, green trees, pink flowers). Small framed boxes: storage boxes.${portals ? ' Violet ring: portal.' : ''}${machines ? ' Cyan square: a machine or crafting station.' : ''}${animals ? ' Light-ringed dots: animals.' : ''} Hover a shape for its name.</figcaption></figure>`
}

{
  const cards = areas
    .map((a) => `<a class="card" href="${url.map(a.id)}"><h3>${esc(nameOf(a))}</h3><p>${a.island ? `A floating island, ${2 * a.island.radius} m across` : `A flat yard, ${a.chunk_size_m * a.size_chunks.x} × ${a.chunk_size_m * a.size_chunks.z} m`}</p></a>`)
    .join('')
  wikiPage({
    at: '/wiki/maps/',
    title: 'Maps',
    category: 'Category',
    body: `<p class="lead">The world of Urworld is made of areas. Right now there are ${plural(areas.filter((a) => a.island).length, 'floating island', 'floating islands')} joined by portals, and the test yard where everything was tried out first.</p>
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
      .filter(atStart)
      .map(obstacleNote)
      .filter((n) => (seen.has(n) ? false : seen.add(n)))
    const body = `${infobox(esc(nameOf(a)), '', [
      a.island ? ['Radius', `${a.island.radius} m`] : ['Size', `${a.chunk_size_m * a.size_chunks.x} × ${a.chunk_size_m * a.size_chunks.z} m`],
      ['Chunks', `${a.size_chunks.x} × ${a.size_chunks.z} of ${a.chunk_size_m} m`],
      ['Obstacles', (a.obstacles ?? []).filter(atStart).length],
      ['Resource spots', (a.resource_groups ?? []).reduce((n, g) => n + g.spots.length, 0)],
      ['Storage boxes', (a.containers ?? []).length],
      a.beasts?.length && ['Animals', a.beasts.length],
      a.building && ['Building', 'Allowed'],
      ['ID', `<code>${esc(a.id)}</code>`],
    ])}
${AREA_TEXT[short(a.id)]?.intro ?? ''}
${mapSvg(a)}
<h2>What is there</h2>
<ul class="columns">${obstacleRows.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
${AREA_TEXT[short(a.id)]?.obstacles ?? ''}
${groups.length ? `<h2>Resource spots</h2>
<p>${AREA_TEXT[short(a.id)]?.spots ?? ''} Each spot picks a random type from its row's list every time it spawns.</p>
${table(['Spots', 'Can be'], groups, [0])}` : ''}
${a.beasts?.length ? `<h2>Animals</h2><p>${[...new Set(a.beasts.map((b) => b.creature))].map((id) => link('creature', id)).join(', ')}. See <a href="${BASE}/wiki/creatures/">Animals</a>.</p>` : ''}
${a.containers?.length ? `<h2>Storage boxes</h2>
<p>${boxCount(a)}. See <a href="${BASE}/wiki/storage/">Storage boxes</a>.</p>` : ''}`
    wikiPage({ at: `/wiki/maps/${slug(a.id)}/`, title: nameOf(a), crumbs: [['Maps', '/wiki/maps/']], category: 'Map', body })
  }
}

// ── Search index ────────────────────────────────────────────────────────────

fs.writeFileSync(path.join(OUT, 'wiki', 'search.json'), JSON.stringify(searchIndex))

console.log(`Urworld site: ${written.length} pages written to ${path.relative(process.cwd(), OUT) || OUT}`)
