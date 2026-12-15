import { Link } from 'react-router-dom'
import { useTitle } from '../useApi.js'

const sections = [
  { to: '/portfolio', label: 'Portfolio', image: '/images/portfolio.webp' },
  { to: '/projects', label: 'Projects', image: '/images/projects.webp' },
  { to: '/about', label: 'About', image: '/images/about.webp' },
]

// The front page: three framed pictures, one per section, and the
// Lundqwist artwork and a short introduction under them
export default function Home() {
  useTitle('')

  return (
    <>
      {/* The page's heading, for screen readers and search engines; the
          pictures below say the same to everyone else */}
      <h1 className="visually-hidden">Bjarne M. Lundqwist: developer portfolio, projects and CV</h1>

      <nav className="tiles" aria-label="Sections">
        {sections.map((section) => (
          <Link key={section.to} to={section.to} className="tile">
            <span className="tile-frame">
              <img src={section.image} alt="" width="494" height="504" />
            </span>
            <span className="tile-label">{section.label}</span>
          </Link>
        ))}
      </nav>

      <img
        className="home-art"
        src="/images/lundqwist-emblem.webp"
        alt="Lundqwist, written in bronze letters among clockwork, a moon and a tree"
        width="1024"
        height="572"
      />

      <section className="home-intro" aria-labelledby="home-intro-title">
        <h2 id="home-intro-title">Teacher turned developer</h2>
        <p>
          I&apos;m Bjarne M. Lundqwist from Nässjö, Sweden. I taught programming and game development
          for more than ten years, and I&apos;m now moving into building software full time: web applications in C#,
          ASP.NET Core and React, from the database all the way to the browser.
        </p>
        <p>
          The <Link to="/portfolio">portfolio</Link> has my work, with the technology behind each
          piece: websites, comic and picture apps for Android and Windows, World of Warcraft addons
          and tools for my home lab. <Link to="/projects">Projects</Link> is what I&apos;m working on
          over time, such as Urworld, a moddable multiplayer RPG in Godot. Under{' '}
          <Link to="/about">About</Link> you can read more about me and download my CV in English or
          Swedish.
        </p>
      </section>
    </>
  )
}
