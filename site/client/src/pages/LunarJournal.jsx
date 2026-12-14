import { Link } from 'react-router-dom'
import { useTitle } from '../useApi.js'
import { GitHubButton } from '../BrandButtons.jsx'

// The Lunar Journal project page: /projects/lunar-journal. The WoW addon that keeps a journal,
// and StoryMaker, the Windows program that turns the journal into a character's story.
// Screenshots are in public/images/projects/lunar-journal.
const img = (file) => `/images/projects/lunar-journal/${file}`

// The StoryMaker installer on GitHub. Change both when a new version is released.
const storyMakerVersion = '1.0.0'
const storyMakerDownload = `https://github.com/Lundqwist/StoryMaker/releases/download/v${storyMakerVersion}/StoryMaker-${storyMakerVersion}-Setup.exe`

export default function LunarJournal() {
  useTitle(
    'Lunar Journal & StoryMaker',
    'Lunar Journal, a World of Warcraft: Forever addon that keeps a journal while you play, and StoryMaker, a Windows program that lets an AI turn it into a story.',
  )

  return (
    <>
      <p className="breadcrumb">
        <Link to="/projects">← Projects</Link>
      </p>

      <article className="item">
        <div className="mods-head">
          <img className="mods-logo" src={img('lunar-journal-icon.png')} alt="" />
          <div>
            <h1 className="page-title">Lunar Journal &amp; StoryMaker</h1>
            <span className="project-status">On hold</span>
          </div>
        </div>

        <p className="item-summary">
          A World of Warcraft: Forever addon that keeps a journal of my characters' adventures, and
          a Windows program that lets an AI turn that journal into each character's story, told by
          the character himself, many years later, remembering. Every chapter ends up on this site.
        </p>

        <nav className="mods-toc" aria-label="The parts">
          <a href="#addon">The addon</a>
          <a href="#storymaker">StoryMaker</a>
          <a href="#website">On the website</a>
        </nav>

        <section id="addon" className="mod">
          <div className="project-head">
            <h2 className="project-title">Lunar Journal, the addon</h2>
            <span className="mod-meta">
              v0.1.2 · Lua · <code>/lj</code>
            </span>
          </div>
          <p className="mod-tagline">Writes down what happens while I play, so it can be told later.</p>
          <div className="prose">
            <p>
              The addon quietly keeps a journal for every play session: which quests I took, who
              gave them to me and what they said, who I handed them in to; the people I talked to
              and the players I grouped with; how long I ran, rode, swam and flew; the time spent
              fishing, crafting and gathering and what came of it; level ups, deaths and what
              killed me. Every entry has the real time and the in-game time of day, so a story can
              say that a quest was handed in after dark.
            </p>
            <ul>
              <li>
                <code>/lj note</code> adds my own line to the journal: the one thing a log can't
                know, and the thing the story uses first
              </li>
              <li>Never records chat; other players only appear by name when we group, trade or duel</li>
              <li>
                The modern WoW client doesn't let addons read the combat log, so kills are counted
                from what the game shows: the target, focus, mouseover and nameplates
              </li>
              <li>
                One of my <Link to="/projects/lunarmods">LunarMods</Link>, with its own minimap
                button and options page
              </li>
            </ul>
          </div>
          <div className="project-links">
            <GitHubButton href="https://github.com/Lundqwist/LunarJournal" />
          </div>
        </section>

        <section id="storymaker" className="mod">
          <div className="project-head">
            <h2 className="project-title">StoryMaker</h2>
            <span className="mod-meta">v{storyMakerVersion} · C# · .NET 8 · WinForms</span>
          </div>
          <p className="mod-tagline">Pick a character, pick an AI, shape the chapter, post it.</p>
          <div className="prose">
            <p>
              StoryMaker reads the journals the game saves, lists the play sessions that aren't in
              the story yet, and sends them to an AI together with the story so far, so each chapter
              carries on from the last. The AI writes as the character, old and looking back, and is
              told what it may add (feelings, weather, the smell of a place) and what it may not
              (quests, people or deaths that never happened). I read every chapter and can edit it
              before it's posted.
            </p>
            <p>
              The chapter is Markdown, with a bar for bold, italics, titles, quotes, scene dividers
              and links, and a preview that looks like this site. <b>Picture</b> opens the game's
              screenshots folder as thumbnails, newest first; <b>Sound</b> adds a sound with a
              caption. When the chapter is posted, the pictures (made smaller first) and sounds are
              uploaded with it; <b>Save as Markdown</b> keeps it on the PC instead, with its pictures
              in a folder next to it, and without a website the saved chapters are the story so far.
            </p>
            <ul>
              <li>
                Works with the AI of my choosing: Ollama with a model running on my own graphics
                card (free and offline, the default), Claude through Anthropic's official C# SDK,
                OpenAI, Gemini, or any OpenAI-compatible server
              </li>
              <li>
                Reads WoW's saved-variables files (Lua tables) with a small parser of its own
              </li>
              <li>
                Talks to Ollama through its own API, so the model's context is sized to each chapter;
                its OpenAI-compatible address would quietly cut a long journal short
              </li>
              <li>
                Keys are never stored: they are read from Windows environment variables, and a key
                that clearly belongs elsewhere is refused before anything is sent
              </li>
              <li>
                Dressed in this site's navy and gold, with the Lundqwist emblem on its front page; its
                icon, an old leather-bound book with a crescent moon, is drawn by a script
              </li>
            </ul>
          </div>
          <div className="item-image">
            <img
              src={img('storymaker.png')}
              alt="StoryMaker's front page: the Lundqwist emblem and a card for each character with a journal"
              loading="lazy"
            />
          </div>
          <div className="item-image">
            <img
              src={img('storymaker-preview.png')}
              alt="A chapter in StoryMaker's preview, with a screenshot from the game"
              loading="lazy"
            />
          </div>
          <div className="project-links">
            <a className="button" href={storyMakerDownload}>
              Download StoryMaker {storyMakerVersion} for Windows
            </a>
            <GitHubButton href="https://github.com/Lundqwist/StoryMaker" />
          </div>
          <p className="mod-note">
            A normal Windows installer (68 MB, .NET included) for Windows 10 and 11. No admin rights
            needed; uninstall it from Settings → Apps. It isn't signed, so Windows may warn about it:
            choose <i>More info → Run anyway</i>.{' '}
            <a href="https://github.com/Lundqwist/StoryMaker/releases">All versions</a> ·{' '}
            <Link to="/storymaker/privacy">Privacy policy</Link>
          </p>
        </section>

        <section id="website" className="mod">
          <div className="project-head">
            <h2 className="project-title">On the website</h2>
          </div>
          <div className="prose">
            <p>
              Posting goes through a small token-protected API on{' '}
              <a href="/wowcharacters/">my WoW characters pages</a>: each post becomes the next
              chapter of the character's story, the character's page lists the chapters, and every
              chapter has its own page with links to the one before and after. Pictures get their
              caption under them, sounds a player, and scene dividers a row of gold stars. Uploaded
              files are stored under safe, unique names, and a chapter that is replaced is kept, so
              nothing posted can be lost.
            </p>
          </div>
          <div className="item-image">
            <img src={img('chapter-page.jpg')} alt="A chapter of a character's story on this site" loading="lazy" />
          </div>
          <div className="project-links">
            <a className="button" href="/wowcharacters/forever/chapter.html?c=gilded-gobsong&n=1">
              Read the first chapter
            </a>
            <GitHubButton href="https://github.com/Lundqwist/WowCharacters">
              Website on GitHub
            </GitHubButton>
          </div>
        </section>
      </article>
    </>
  )
}
