// routes.jsx: the site's pages (routes). Used by main.jsx in the browser and
// by entry-server.jsx when the pages are rendered to HTML at build time.
// A new page also goes in SitePages.Paths (site/Services/SitePages.cs), so the
// C# app serves it with 200 instead of 404 and lists it in sitemap.xml.
import Layout from './Layout.jsx'
import Home from './pages/Home.jsx'
import Portfolio from './pages/Portfolio.jsx'
import PortfolioItem from './pages/PortfolioItem.jsx'
import Projects from './pages/Projects.jsx'
import LunarMods from './pages/LunarMods.jsx'
import LunarJournal from './pages/LunarJournal.jsx'
import AiWorkbench from './pages/AiWorkbench.jsx'
import StoryMakerPrivacy from './pages/StoryMakerPrivacy.jsx'
import LunaLoungePrivacy from './pages/LunaLoungePrivacy.jsx'
import LunaLoungePrivacySv from './pages/LunaLoungePrivacySv.jsx'
import About from './pages/About.jsx'
import Status from './pages/Status.jsx'
import Privacy from './pages/Privacy.jsx'
import PrivacySv from './pages/PrivacySv.jsx'
import NotFound from './pages/NotFound.jsx'

// Every page is shown inside Layout (the header and footer)
export const routes = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/portfolio', element: <Portfolio /> },
      { path: '/portfolio/:slug', element: <PortfolioItem /> },
      { path: '/projects', element: <Projects /> },
      { path: '/projects/lunarmods', element: <LunarMods /> },
      { path: '/projects/lunar-journal', element: <LunarJournal /> },
      { path: '/projects/ai-workbench', element: <AiWorkbench /> },
      { path: '/storymaker/privacy', element: <StoryMakerPrivacy /> },
      { path: '/lunalounge/privacy', element: <LunaLoungePrivacy /> },
      { path: '/lunalounge/integritet', element: <LunaLoungePrivacySv /> },
      { path: '/about', element: <About /> },
      { path: '/status', element: <Status /> },
      { path: '/privacy', element: <Privacy /> },
      { path: '/sv/integritet', element: <PrivacySv /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]
