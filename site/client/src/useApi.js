import { createContext, useContext, useEffect, useState } from 'react'
import { pageTitle } from './seo.js'

// Answers from the C# app that came with the page. "npm run build" renders
// every page to HTML in advance (scripts/prerender.mjs) and puts the /api
// answers it used into the page as JSON. React starts from the same answers,
// so the page in the browser matches the HTML and doesn't flash "Loading…".
// While pre-rendering, entry-server.jsx passes them in through PrerenderContext.
const pageData = {}
const dataElement = typeof document !== 'undefined' && document.getElementById('page-data')
if (dataElement) {
  try {
    Object.assign(pageData, JSON.parse(dataElement.textContent))
  } catch {
    // A broken data block only means the page fetches its data itself
  }
}

// Used only while pre-rendering: { data, meta } for the page being rendered
export const PrerenderContext = createContext(null)

// Fetches JSON from the C# app, for example useApi('/api/portfolio').
// Returns { data, error, loading }; "error" is 'notfound' for a 404.
export function useApi(url) {
  const prerender = useContext(PrerenderContext)
  const known = (prerender ? prerender.data : pageData)[url]

  const [state, setState] = useState(() =>
    known ? { data: known, error: null, loading: false } : { data: null, error: null, loading: true },
  )

  useEffect(() => {
    // If the page is left before the answer arrives, ignore the answer
    let cancelled = false
    // An answer that came with the page is shown at once and only quietly
    // refreshed: it is from the last deploy, and the texts are edited live
    const have = pageData[url]
    setState(have ? { data: have, error: null, loading: false } : { data: null, error: null, loading: true })

    fetch(url)
      .then((response) => {
        if (response.status === 404) throw new Error('notfound')
        if (!response.ok) throw new Error('failed')
        return response.json()
      })
      .then((data) => {
        pageData[url] = data
        if (!cancelled) setState({ data, error: null, loading: false })
      })
      .catch((e) => {
        if (e.message === 'notfound') delete pageData[url]
        // Keep showing what came with the page if only the refresh failed
        if (!cancelled && (!have || e.message === 'notfound')) setState({ data: null, error: e.message, loading: false })
      })

    return () => {
      cancelled = true
    }
  }, [url])

  return state
}

// Sets the browser tab's title while a page is shown. While pre-rendering it
// hands the title and the page's description to the HTML's <head> instead.
export function useTitle(title, description) {
  const prerender = useContext(PrerenderContext)
  if (prerender) {
    prerender.meta.title = title
    if (description) prerender.meta.description = description
  }

  useEffect(() => {
    document.title = pageTitle(title)
  }, [title])
}
