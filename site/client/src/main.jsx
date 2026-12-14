// main.jsx: where the React app starts in the browser. The pages are listed
// in routes.jsx.
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'

// The Raleway typeface, bundled with the site (no request to Google)
import '@fontsource/raleway/300.css'
import '@fontsource/raleway/400.css'
import '@fontsource/raleway/500.css'
import './styles.css'

import { routes } from './routes.jsx'

const router = createBrowserRouter(routes)
const app = (
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
)

// The page usually arrives already rendered (scripts/prerender.mjs): React
// then "hydrates" it, taking over the HTML that is there. A page that has no
// pre-rendered file yet comes as the empty app and is drawn from scratch.
const root = document.getElementById('root')
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
