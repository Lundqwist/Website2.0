import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTitle } from '../useApi.js'
import { GitHubButton } from '../BrandButtons.jsx'

// The Projects page: things I am working on right now. Finished work goes
// on the Portfolio page instead. Add a project by adding an entry here.
const projects = [
  {
    // The anchor other pages link to: /projects#urworld (Urworld's portfolio page does)
    id: 'urworld',
    title: 'Urworld',
    status: 'Ongoing',
    summary:
      'A moddable multiplayer 3D RPG in Godot 4 that Andreas Johansson and I are building. ' +
      'Everything in it, from items and skills to whole areas, is data that Lua mods can add to or ' +
      'change, and the base game is itself a mod. The first playable test has movement and ' +
      'climbing, gathering skills, powers on an action bar, a first melee fight and saving. Its own ' +
      'site has a wiki built from the game\'s data and a timeline of where it stands.',
    // The portfolio item's page on this site; the repository is private, so no GitHub link.
    pageUrl: '/portfolio/urworld',
    // Its own site (urworld.lundqwist.se), served as plain files, so a plain link.
    links: [{ label: 'Visit the Urworld site', url: 'https://urworld.lundqwist.se' }],
  },
  {
    title: 'LunarMods',
    status: 'On hold',
    summary:
      'My own World of Warcraft: Forever addons, written in Lua, each a small addon of its own: ' +
      'Lunar Journal writes down your adventures, Quest XP Tracker shows how far your quests take ' +
      'you and where they are done, and FavoriteItems guards the items you care about. The mods are ' +
      'archived for now; they can still be downloaded from CurseForge and GitHub.',
    // A page of its own on this site (a route in main.jsx). Each mod has its own repository.
    pageUrl: '/projects/lunarmods',
    gitHubUrls: [
      { label: 'Lunar Journal', url: 'https://github.com/Lundqwist/LunarJournal' },
      { label: 'Quest XP Tracker', url: 'https://github.com/Lundqwist/WoW_Forever_QuestXPTracker' },
      { label: 'FavoriteItems', url: 'https://github.com/Lundqwist/FavoriteItems' },
    ],
  },
  {
    title: 'Lunar Journal & StoryMaker',
    status: 'On hold',
    summary:
      'A WoW: Forever addon that keeps a journal while I play: the quests and who gave them, the ' +
      'people I met, the hours spent running, fishing and crafting, and the in-game time of day. ' +
      'StoryMaker, a Windows program in C# dressed in this site\'s navy and gold, hands the journal ' +
      'to an AI of my choosing (a free model on my own graphics card, or Claude), which writes a ' +
      'chapter of the character\'s life as his own memories, years later. I edit it as Markdown and ' +
      'add screenshots from the game and sounds. Both are archived for now, together with the WoW ' +
      'characters pages where the chapters were posted.',
    pageUrl: '/projects/lunar-journal',
    links: [
      { label: 'Download StoryMaker', url: 'https://github.com/Lundqwist/StoryMaker/releases/download/v1.0.0/StoryMaker-1.0.0-Setup.exe' },
    ],
    gitHubUrls: [
      { label: 'Lunar Journal', url: 'https://github.com/Lundqwist/LunarJournal' },
      { label: 'StoryMaker', url: 'https://github.com/Lundqwist/StoryMaker' },
    ],
  },
  {
    title: 'AI Workbench',
    status: 'On hold',
    summary:
      'A Windows program in Python (PySide6), dressed in this site\'s navy and gold, that runs AI ' +
      'entirely on my own PC with Ollama: no cloud, no API keys. It answers questions from my own ' +
      'documents with sources, turns invoice PDFs and photos into checked spreadsheet rows, writes ' +
      'cited research reports from the web, makes songs with singing and narrated short movies from ' +
      'one sentence, and has a voice assistant I wake with "Hey Luna", in ' +
      'English or Swedish. The assistant can run the TV, read my tasks and check my servers, and ' +
      'it asks on screen before anything more. Test suites with promptfoo keep the answers honest.',
    pageUrl: '/projects/ai-workbench',
    gitHubUrls: [{ label: 'View on GitHub', url: 'https://github.com/Lundqwist/AiProjects' }],
  },
  {
    title: 'My WoW characters',
    status: 'On hold',
    summary:
      'The World of Warcraft characters I play, with what the Armory knew about them: gear, ' +
      'stats and professions, read live from Blizzard\'s API. Retail and WoW: Forever are two ' +
      'different worlds, so each had its own page. The characters\' stories were told there too, in ' +
      'chapters with pictures and sounds, written with Lunar Journal and StoryMaker. The pages are ' +
      'archived for now; the portfolio describes what they did.',
    // The site itself (/wowcharacters) is archived; its portfolio page tells about it
    pageUrl: '/portfolio/wow-characters',
    gitHubUrls: [{ label: 'View on GitHub', url: 'https://github.com/Lundqwist/WowCharacters' }],
  },
]

export default function Projects() {
  useTitle(
    'Projects',
    'Ongoing and paused projects by Bjarne M. Lundqwist: the Urworld game, LunarMods, Lunar Journal and StoryMaker, AI Workbench and the WoW characters pages.',
  )

  // A link such as /projects#urworld: the browser looks for the anchor before
  // React has drawn the list, so scroll to it once it is there
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  }, [hash])

  return (
    <>
      <h1 className="page-title">Projects</h1>

      <ul className="project-list">
        {projects.map((project) => (
          <li key={project.title} id={project.id} className="project-card">
            <div className="project-head">
              <h2 className="project-title">{project.title}</h2>
              <span className="project-status">{project.status}</span>
            </div>
            <p>{project.summary}</p>
            {(project.pageUrl || project.links || project.gitHubUrls) && (
              <div className="project-links">
                {project.pageUrl && (
                  <Link className="button" to={project.pageUrl}>
                    Read more
                  </Link>
                )}
                {project.links?.map((link) => (
                  <a key={link.url} className="button" href={link.url}>
                    {link.label}
                  </a>
                ))}
                {project.gitHubUrls?.map((repo) => (
                  <GitHubButton key={repo.url} href={repo.url}>
                    {repo.label}
                  </GitHubButton>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
