import { Link, useParams } from 'react-router-dom'
import { useApi, useTitle } from '../useApi.js'
import NotFound from './NotFound.jsx'
import { CurseForgeButton, GitHubButton } from '../BrandButtons.jsx'

// One portfolio item's own page: /portfolio/{slug}
export default function PortfolioItem() {
  const { slug } = useParams()
  const { data: item, error, loading } = useApi(`/api/portfolio/${encodeURIComponent(slug)}`)
  useTitle(item?.title ?? 'Portfolio', item?.summary)

  if (error === 'notfound') return <NotFound />

  return (
    <>
      <p className="breadcrumb">
        <Link to="/portfolio">← Portfolio</Link>
      </p>

      {loading && <p className="status">Loading…</p>}
      {error && <p className="status">This page could not be loaded. Try again in a moment.</p>}

      {item && (
        <article className="item">
          {item.status ? (
            <div className="item-head">
              <h1 className="page-title">{item.title}</h1>
              <span className="project-status">{item.status}</span>
            </div>
          ) : (
            <h1 className="page-title">{item.title}</h1>
          )}

          {/* The links come first: the source on GitHub, the download on
              CurseForge, then the thing itself if it can be opened. Normal links, not React ones: they leave the
              React app (to another website or another part of lundqwist.se). */}
          {(item.gitHubUrl || item.curseForgeUrl || item.linkUrl) && (
            <div className="item-links">
              {item.gitHubUrl && <GitHubButton href={item.gitHubUrl} />}
              {item.curseForgeUrl && <CurseForgeButton href={item.curseForgeUrl} />}
              {item.linkUrl && (
                <a className="button" href={item.linkUrl}>
                  {item.linkLabel || 'Take a look'}
                </a>
              )}
            </div>
          )}

          <div className="item-image">
            <img src={item.imageUrl} alt="" />
          </div>
          <p className="item-summary">{item.summary}</p>

          {/* The longer text comes from the database as ready-made, cleaned HTML */}
          {item.bodyHtml && <div className="prose" dangerouslySetInnerHTML={{ __html: item.bodyHtml }} />}
        </article>
      )}
    </>
  )
}
