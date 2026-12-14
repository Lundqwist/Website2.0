import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTitle } from '../useApi.js'

// The Status page (/status): whether each part of the site answers, the
// site's version and uptime, how much content there is and how many page
// views. Everything comes from /api/status and is fetched again every minute.

const REFRESH_MS = 60_000

const stateInfo = {
  up: { label: 'Operational', icon: '✓' },
  slow: { label: 'Slow', icon: '!' },
  down: { label: 'Not answering', icon: '✕' },
}

const overallInfo = {
  up: { label: 'All systems operational', state: 'up' },
  degraded: { label: 'Some parts are slow', state: 'slow' },
  partial: { label: 'Some parts are not answering', state: 'down' },
}

// The page names in the "most visited" list
const pageNames = {
  '/': 'Home',
  '/portfolio': 'Portfolio',
  '/projects': 'Projects',
  '/projects/lunarmods': 'Projects: LunarMods',
  '/projects/lunar-journal': 'Projects: Lunar Journal',
  '/projects/ai-workbench': 'Projects: AI Workbench',
  '/storymaker/privacy': 'StoryMaker privacy',
  '/about': 'About',
  '/status': 'Status',
  '/v1': 'First version (all pages)',
  '/wowcharacters': 'WoW characters (all pages)',
  '/urworld': 'Urworld (all pages)',
}

const number = new Intl.NumberFormat('en-GB')
const dayShort = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const dayLong = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const dateOnly = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })

// "2026-12-06" as a local date (new Date("2026-12-06") would be UTC midnight)
function parseDay(day) {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (days > 0) return `${days} d ${hours} h`
  if (hours > 0) return `${hours} h ${minutes} min`
  return `${minutes} min`
}

function pageName(path) {
  if (pageNames[path]) return pageNames[path]
  if (path.startsWith('/portfolio/')) return `Portfolio: ${path.slice('/portfolio/'.length)}`
  return path
}

function StateBadge({ state }) {
  const info = stateInfo[state] ?? stateInfo.down
  return (
    <span className={`health-badge health-${state}`}>
      <span className="health-icon" aria-hidden="true">{info.icon}</span>
      {info.label}
    </span>
  )
}

function Stat({ label, value, note }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {note && <div className="stat-note">{note}</div>}
    </div>
  )
}

// Page views per day for the last 30 days: one bar per day, with a tooltip
// on hover or keyboard focus, and the same numbers as a table below
function DailyChart({ days }) {
  const [active, setActive] = useState(null)
  const max = Math.max(1, ...days.map((d) => d.views))
  // Up to about four gridlines at round numbers (1, 2, 5, 10, 20, 50, ...)
  const rough = Math.max(1, max / 4)
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)
  const ticks = []
  for (let t = step; t <= max; t += step) ticks.push(t)

  return (
    <figure className="chart">
      <div className="chart-plot" onMouseLeave={() => setActive(null)}>
        {ticks.map((t) => (
          <div key={t} className="chart-grid" style={{ bottom: `${(t / max) * 100}%` }}>
            <span>{number.format(t)}</span>
          </div>
        ))}
        <div className="chart-bars">
          {days.map((d, i) => (
            <button
              key={d.day}
              type="button"
              className={`chart-col${active === i ? ' active' : ''}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              aria-label={`${dayLong.format(parseDay(d.day))}: ${d.views} page views`}
            >
              <span className="chart-bar" style={{ height: `${(d.views / max) * 100}%` }} />
            </button>
          ))}
        </div>
        {active !== null && (
          <div
            className="chart-tooltip"
            role="status"
            style={{ left: `${((active + 0.5) / days.length) * 100}%` }}
          >
            <strong>{dayLong.format(parseDay(days[active].day))}</strong>
            <span>{number.format(days[active].views)} page views</span>
            {days[active].botViews > 0 && (
              <span className="muted">{number.format(days[active].botViews)} by robots</span>
            )}
          </div>
        )}
      </div>
      <div className="chart-axis" aria-hidden="true">
        <span>{dayShort.format(parseDay(days[0].day))}</span>
        <span>{dayShort.format(parseDay(days[Math.floor(days.length / 2)].day))}</span>
        <span>Today</span>
      </div>
      <figcaption>
        <details>
          <summary>Show as a table</summary>
          <table className="data-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Page views</th>
                <th>Robots</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.day}>
                  <td>{dayLong.format(parseDay(d.day))}</td>
                  <td>{number.format(d.views)}</td>
                  <td>{number.format(d.botViews)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </figcaption>
    </figure>
  )
}

export default function Status() {
  useTitle(
    'Site status',
    'Live status of lundqwist.se: whether the site, its database and the sites behind it answer, plus version, uptime, response times and anonymous page-view counts.',
  )
  const [state, setState] = useState({ data: null, error: false })

  // Fetch now and then once a minute while the page is open
  useEffect(() => {
    let cancelled = false
    const load = () =>
      fetch('/api/status')
        .then((r) => {
          if (!r.ok) throw new Error('failed')
          return r.json()
        })
        .then((data) => !cancelled && setState({ data, error: false }))
        .catch(() => !cancelled && setState((s) => ({ data: s.data, error: true })))
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  const { data, error } = state
  const overall = data && (overallInfo[data.overall] ?? overallInfo.partial)

  return (
    <>
      <p className="breadcrumb">
        <Link to="/about">← About</Link>
      </p>
      <h1 className="page-title">Status</h1>

      {!data && !error && <p className="status">Loading…</p>}
      {!data && error && <p className="status">The status could not be loaded. Try again in a moment.</p>}

      {data && (
        <div className="status-page">
          <section className={`health-overall health-${overall.state}`}>
            <span className="health-icon" aria-hidden="true">{stateInfo[overall.state].icon}</span>
            <div>
              <strong>{overall.label}</strong>
              <span className="muted">
                Checked {dateTime.format(new Date(data.checkedAt))} · updates every minute
                {error && ' · the latest update failed'}
              </span>
            </div>
          </section>

          <section>
            <h2 className="section-title">Components</h2>
            <ul className="health-list">
              {data.components.map((c) => (
                <li key={c.name}>
                  <div>
                    <div className="health-name">{c.name}</div>
                    <div className="muted">{c.description}</div>
                  </div>
                  <div className="health-right">
                    {c.ms != null && <span className="muted">{number.format(c.ms)} ms</span>}
                    <StateBadge state={c.state} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {data.traffic && (
            <section>
              <h2 className="section-title">Visitors</h2>
              <div className="stats">
                <Stat label="Page views today" value={number.format(data.traffic.today)} />
                <Stat label="Last 7 days" value={number.format(data.traffic.last7Days)} />
                <Stat label="Last 30 days" value={number.format(data.traffic.last30Days)} />
                <Stat
                  label="All time"
                  value={number.format(data.traffic.allTime)}
                  note={data.traffic.countingSince && `since ${dateOnly.format(parseDay(data.traffic.countingSince))}`}
                />
              </div>

              <h3 className="sub-title">Page views per day, last 30 days</h3>
              {data.traffic.countingSince ? (
                <DailyChart days={data.traffic.days} />
              ) : (
                <p className="muted">Counting has just started: the first page views show here within a minute.</p>
              )}

              {data.traffic.topPages.length > 0 && (
                <>
                  <h3 className="sub-title">Most visited pages, last 30 days</h3>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Page</th>
                        <th>Views</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.traffic.topPages.map((p) => (
                        <tr key={p.path}>
                          <td>{pageName(p.path)}</td>
                          <td>{number.format(p.views)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}

              <p className="muted small">
                Robots (search engines and other automated visitors) loaded{' '}
                {number.format(data.traffic.botsLast30Days)} pages in the last 30 days; they are not in the numbers
                above. Only counts per page and day are kept: no IP addresses, cookies or anything else that could
                identify a visitor.
              </p>
            </section>
          )}

          <section>
            <h2 className="section-title">The site</h2>
            <div className="stats">
              <Stat label="Uptime" value={formatUptime(data.site.uptimeSeconds)} note={`since ${dateTime.format(new Date(data.site.started))}`} />
              <Stat label="Requests since start" value={number.format(data.requests.total)} />
              <Stat label="Median response" value={`${number.format(data.requests.medianMs)} ms`} note={`95% under ${number.format(data.requests.p95Ms)} ms`} />
              <Stat label="Server errors since start" value={number.format(data.requests.serverErrors)} note={`${number.format(data.requests.clientErrors)} not-found and other 4xx`} />
            </div>

            <dl className="facts">
              <dt>Version</dt>
              <dd>
                {data.site.version}
                {data.site.commit && (
                  <>
                    {' · commit '}
                    <a href={data.site.commitUrl} target="_blank" rel="noopener noreferrer">
                      <code>{data.site.commit}</code>
                    </a>
                  </>
                )}
              </dd>
              <dt>Built</dt>
              <dd>{dateTime.format(new Date(data.site.built))}</dd>
              <dt>Frontend</dt>
              <dd>{data.site.frontend}</dd>
              <dt>Backend</dt>
              <dd>{data.site.backend}</dd>
              <dt>Runtime</dt>
              <dd>{data.site.runtime}, {data.site.platform}</dd>
              <dt>Memory in use</dt>
              <dd>{number.format(data.site.memoryMb)} MB</dd>
              <dt>Hosting</dt>
              <dd>{data.site.hosting}</dd>
            </dl>
          </section>

          {data.content && (
            <section>
              <h2 className="section-title">Content</h2>
              <div className="stats">
                <Stat
                  label="Portfolio items"
                  value={number.format(data.content.portfolioItems)}
                  note={data.content.latestPortfolioItem && `newest from ${dateOnly.format(parseDay(data.content.latestPortfolioItem))}`}
                />
                <Stat label="Stories" value={number.format(data.content.stories)} note="in the first version" />
                <Stat label="Images" value={number.format(data.content.images)} />
                <Stat label="Database size" value={`${number.format(data.content.databaseSizeMb)} MB`} />
              </div>
              <p className="muted small">
                The first version also has {number.format(data.content.projectPosts)} project and{' '}
                {number.format(data.content.gamingPosts)} gaming posts and a CV of {number.format(data.content.cvEntries)}{' '}
                entries
                {data.content.latestPostUpdate && `; last updated ${dateOnly.format(parseDay(data.content.latestPostUpdate))}`}.
              </p>
            </section>
          )}
        </div>
      )}
    </>
  )
}
