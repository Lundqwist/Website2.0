import { Link } from 'react-router-dom'
import { useTitle } from '../useApi.js'

// The Projects page: things I am working on right now. Finished work goes
// on the Portfolio page instead. Add a project by adding an entry here.
const projects = [
  {
    title: 'AIWorkforce',
    status: 'Ongoing',
    summary:
      'A Windows program that shows live what a team of AI agents is doing while they work on a ' +
      'project: who is working on what, the plan, the tests and why they exist, token use and the ' +
      'pictures they make. The agents\' rules live in one library shared by every project.',
    // The portfolio item's page on this site; the repository is private, so no GitHub link.
    pageUrl: '/portfolio/aiworkforce',
  },
  {
    title: 'AI Council',
    status: 'Ongoing',
    summary:
      'The Alien Council: a private web app where several free AI models sit as a council of ' +
      'aliens, talk with each other and with me, and solve missions. It runs on a Raspberry Pi at ' +
      'home, and a Windows PC or an Android phone can join with an alien of its own.',
    pageUrl: '/portfolio/ai-council',
  },
  {
    title: 'ReincarnatedHero',
    status: 'Ongoing',
    summary:
      'A fantasy online role-playing game in Godot 4 with a touch of steampunk, for servers that ' +
      'players host themselves. There are no classes: anyone can learn anything, and skills grow ' +
      'by use. The server and the game rules are C# on .NET 10.',
    pageUrl: '/portfolio/reincarnatedhero',
  },
]

export default function Projects() {
  useTitle(
    'Projects',
    'Ongoing projects by Bjarne M. Lundqwist: AIWorkforce, AI Council and the game ReincarnatedHero.',
  )

  return (
    <>
      <h1 className="page-title">Projects</h1>

      <ul className="project-list">
        {projects.map((project) => (
          <li key={project.title} className="project-card">
            <div className="project-head">
              <h2 className="project-title">{project.title}</h2>
              <span className="project-status">{project.status}</span>
            </div>
            <p>{project.summary}</p>
            <div className="project-links">
              <Link className="button" to={project.pageUrl}>
                Read more
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
