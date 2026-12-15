// seo.js: the site's name, page titles and the facts search engines and AI
// assistants read about it. Used by the pages (useTitle) and by
// scripts/prerender.mjs, which writes them into each page's <head>.

export const SITE = 'https://lundqwist.se'
export const NAME = 'Bjarne M. Lundqwist'

// "Portfolio" -> "Portfolio · Bjarne M. Lundqwist"; the home page has its own
export function pageTitle(title) {
  return title ? `${title} · ${NAME}` : `${NAME}: developer portfolio, projects and CV`
}

// Used when a page gives no description of its own
export const DEFAULT_DESCRIPTION =
  'Bjarne M. Lundqwist, programming teacher turned developer: portfolio, projects and CV. C#, ASP.NET Core, React, game development and a home lab.'

// The picture shown when a page is shared (1200 × 630)
export const SHARE_IMAGE = `${SITE}/images/share.jpg`

// Who the site is about, as schema.org data (JSON-LD) for search engines.
// Only the town is given, not the street address.
export const person = {
  '@type': 'Person',
  '@id': `${SITE}/#person`,
  name: NAME,
  url: `${SITE}/`,
  image: `${SITE}/images/lundqwist-logo.webp`,
  // A person has no "logo" in schema.org, but their brand does: the tree and
  // moon in the middle of the header
  brand: {
    '@type': 'Brand',
    '@id': `${SITE}/#brand`,
    name: 'Lundqwist.se',
    url: `${SITE}/`,
    logo: `${SITE}/images/lundqwist-logo.webp`,
  },
  email: 'mailto:bjarne@lundqwist.se',
  address: { '@type': 'PostalAddress', addressLocality: 'Nässjö', addressCountry: 'SE' },
  knowsAbout: ['C#', 'ASP.NET Core', 'React', 'JavaScript', 'Game development', 'Teaching programming'],
  sameAs: [
    'https://www.linkedin.com/in/lundqwist',
    'https://github.com/Lundqwist',
    'https://buymeacoffee.com/lundqwist',
  ],
}

// Pages that exist in two languages, for <link rel="alternate" hreflang>
export const TRANSLATIONS = [{ en: '/privacy', sv: '/sv/integritet' }]

export const website = {
  '@type': 'WebSite',
  '@id': `${SITE}/#website`,
  url: `${SITE}/`,
  name: 'Lundqwist.se',
  inLanguage: 'en',
  publisher: { '@id': `${SITE}/#person` },
}
