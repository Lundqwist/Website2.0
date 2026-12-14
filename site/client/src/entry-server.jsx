// entry-server.jsx: renders one page to HTML at build time (used by
// scripts/prerender.mjs, never in the browser).
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router-dom'

import { routes } from './routes.jsx'
import { PrerenderContext } from './useApi.js'
import { SITE } from './seo.js'

const handler = createStaticHandler(routes)

// path: the page's address, data: the /api answers it may use ({ url: json }).
// Returns the page's HTML and the title and description the page set.
export async function render(path, data) {
  const context = await handler.query(new Request(SITE + path))
  if (context instanceof Response) throw new Error(`${path} answered with a redirect`)
  const router = createStaticRouter(handler.dataRoutes, context)

  const meta = {}
  const html = renderToString(
    <StrictMode>
      <PrerenderContext.Provider value={{ data, meta }}>
        <StaticRouterProvider router={router} context={context} hydrate={false} />
      </PrerenderContext.Provider>
    </StrictMode>,
  )
  return { html, meta }
}
