// snapshot.mjs: keeps a frozen copy of the Urworld pages, to look back at.
//
//   node tools/urworld/snapshot.mjs <name> "<label>" "<period>"
//   node tools/urworld/snapshot.mjs week-1 "Week 1" "12–14 December 2026"
//
// Run it BEFORE build.mjs: it copies the pages as they are now in
// site/client/public/urworld/ to .../urworld/<name>/, served at
// https://urworld.lundqwist.se/<name>/. Links are changed to stay inside the
// copy, and every page gets a banner that leads back to the current site. The
// stylesheet, script and images are copied too, so later changes to the design
// do not touch the snapshot; only the fonts, the favicon and links to other
// snapshots are shared.
// build.mjs leaves snapshots alone, and an existing one is never overwritten.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const [name, label, period] = process.argv.slice(2)
if (!/^[a-z0-9-]+$/.test(name ?? '') || !label || !period) {
  console.error('Usage: node tools/urworld/snapshot.mjs <name> "<label>" "<period>"')
  process.exit(1)
}

const here = path.dirname(fileURLToPath(import.meta.url))
const SITE = path.join(here, '..', '..', 'site', 'client', 'public', 'urworld')
const OUT = path.join(SITE, name)
if (fs.existsSync(OUT)) {
  console.error(`${OUT} already exists; a snapshot is never overwritten.`)
  process.exit(1)
}

const PARTS = ['index.html', 'urworld.css', 'wiki.js', 'about', 'status', 'wiki', 'images']
for (const part of PARTS) fs.cpSync(path.join(SITE, part), path.join(OUT, part), { recursive: true })

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const banner = `  <div role="note" style="background:#c9a36b;color:#081428;padding:.6rem 1rem;text-align:center">
    ${esc(label)} (${esc(period)}): these pages are kept as they were.
    <a href="/" style="color:#081428;font-weight:500;text-decoration:underline">Go to the current site</a>
  </div>
`
// Earlier snapshots: links to them stay as they are
const others = fs
  .readdirSync(SITE, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== name && !PARTS.includes(d.name) && fs.existsSync(path.join(SITE, d.name, 'index.html')))
  .map((d) => d.name)
// Addresses from the root of the site, except the shared files and the other snapshots
const shared = ['/', 'fonts\\/', 'favicon\\.svg', ...others.map((o) => `${o}\\/`)].join('|')
const inside = (html) => html.replace(new RegExp(`\\b(href|src)="\\/(?!${shared})`, 'g'), `$1="/${name}/`)

let pages = 0
for (const file of fs.readdirSync(OUT, { recursive: true }).map((f) => path.join(OUT, f))) {
  if (file.endsWith('.html')) {
    const html = inside(fs.readFileSync(file, 'utf8'))
      .replace('</title>', ` (${esc(label)})</title>\n  <meta name="robots" content="noindex">`)
      .replace('  <header class="site-header">', `${banner}  <header class="site-header">`)
    fs.writeFileSync(file, html)
    pages++
  }
}

const search = path.join(OUT, 'wiki', 'search.json')
const index = JSON.parse(fs.readFileSync(search, 'utf8'))
fs.writeFileSync(search, JSON.stringify(index.map((p) => ({ ...p, u: `/${name}${p.u}` }))))

const script = path.join(OUT, 'wiki.js')
fs.writeFileSync(script, fs.readFileSync(script, 'utf8').replace("'/wiki/search.json'", `'/${name}/wiki/search.json'`))

console.log(`Snapshot ${name}: ${pages} pages in ${path.relative(process.cwd(), OUT)}`)
