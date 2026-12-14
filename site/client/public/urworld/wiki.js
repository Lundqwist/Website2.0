// wiki.js: search box and small-screen menu on the Urworld wiki pages.
// The index (wiki/search.json) is made by tools/urworld/build.mjs.
(() => {
  const input = document.getElementById('wiki-q')
  const results = document.getElementById('wiki-results')
  const side = document.getElementById('wiki-side')
  const toggle = side?.querySelector('.wiki-menu-toggle')

  toggle?.addEventListener('click', () => {
    const open = side.classList.toggle('open')
    toggle.setAttribute('aria-expanded', String(open))
  })

  if (!input || !results) return
  let index = null
  let active = -1

  const load = () =>
    index
      ? Promise.resolve(index)
      : fetch('/urworld/wiki/search.json').then((r) => r.json()).then((d) => (index = d))

  function show(query) {
    const q = query.trim().toLowerCase()
    results.replaceChildren()
    active = -1
    if (!q) return
    const hits = index
      .filter((p) => p.t.toLowerCase().includes(q) || p.c.toLowerCase().includes(q))
      .sort((a, b) => a.t.toLowerCase().indexOf(q) - b.t.toLowerCase().indexOf(q) || a.t.localeCompare(b.t))
      .slice(0, 10)
    if (!hits.length) {
      const li = document.createElement('li')
      li.className = 'muted small'
      li.textContent = 'Nothing found'
      results.append(li)
      return
    }
    for (const p of hits) {
      const li = document.createElement('li')
      const a = document.createElement('a')
      a.href = p.u
      a.textContent = p.t
      const cat = document.createElement('span')
      cat.className = 'cat'
      cat.textContent = p.c
      a.append(cat)
      li.append(a)
      results.append(li)
    }
  }

  input.addEventListener('input', () => load().then(() => show(input.value)))
  input.addEventListener('keydown', (e) => {
    const links = [...results.querySelectorAll('a')]
    if (!links.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length
      links.forEach((l, i) => l.classList.toggle('active', i === active))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      location.href = links[Math.max(active, 0)].href
    } else if (e.key === 'Escape') {
      input.value = ''
      show('')
    }
  })
})()
