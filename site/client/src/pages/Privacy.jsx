import { Link } from 'react-router-dom'
import { useTitle } from '../useApi.js'

// The privacy policy for the whole of lundqwist.se: this site, the first
// version under /v1, the WoW characters pages and urworld.lundqwist.se.
// Swedish translation: PrivacySv.jsx (/sv/integritet). Change both together.
// Keep the cookie list in step with v1 (Program.cs, the admin forms).
export default function Privacy() {
  useTitle(
    'Privacy policy',
    'How lundqwist.se handles personal data: no tracking, analytics or ads; what the server sees, e-mail through Google, your GDPR rights and how to complain.',
  )

  return (
    <article className="item">
      <h1 className="page-title">Privacy policy</h1>
      <p className="item-summary">
        In short: this site does not track you. There are no analytics, no ads and no cookies for
        visitors. Below is what does happen with personal data, and what you can ask of me.
      </p>
      <p lang="sv">
        <Link to="/sv/integritet">Läs på svenska</Link>
      </p>

      <div className="prose">
        <h2>Who is responsible</h2>
        <p>
          lundqwist.se is my personal website. I run it as a private person, not as a company, and I
          am the controller for the personal data described here:
        </p>
        <address>
          Bjarne M. Lundqwist
          <br />
          Gustavsbergsgatan 6B
          <br />
          571 33 Nässjö
          <br />
          Sweden
          <br />
          <a href="mailto:bjarne@lundqwist.se">bjarne@lundqwist.se</a>
        </address>
        <p>
          This policy covers lundqwist.se with its first version under <code>/v1</code>, the WoW
          characters pages under <code>/wowcharacters</code>, and urworld.lundqwist.se. The StoryMaker
          program has <Link to="/storymaker/privacy">its own privacy policy</Link>.
        </p>

        <h2>When you visit the site</h2>
        <p>
          To send you a page, the server has to receive your IP address and what your browser tells
          every website: the address asked for, the browser and its language. The site runs on my own
          server at home in Sweden; no hosting company is involved.
        </p>
        <ul>
          <li>
            <b>The site keeps no visitor log.</b> It counts page views only as a number per page and
            day, with visits by search engines and other robots counted apart. Nothing that could
            identify you is saved for this: no IP address, no cookie, no browser details. The
            results are public on the <Link to="/status">status page</Link>.
          </li>
          <li>
            <b>Error log.</b> When a request fails, the web server in front of the site (part of the
            server's operating system) writes a line to its error log, with the IP address. The log is
            replaced once it reaches a set size and only the last four are kept, which in practice
            means from a few days to some months.
          </li>
        </ul>
        <p>
          Purpose and legal basis: showing you the site and keeping it running and secure, which is my
          legitimate interest (GDPR article 6(1)(f)).
        </p>

        <h2>Cookies and local storage</h2>
        <p>Visitors get no cookies. The only cookies are in the admin area of the first version, for me:</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Cookie</th>
              <th scope="col">Purpose</th>
              <th scope="col">Kept for</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>PersonalSite.Admin</code>
              </td>
              <td>Keeps the site owner logged in to the admin area.</td>
              <td>8 hours of inactivity</td>
            </tr>
            <tr>
              <td>
                <code>.AspNetCore.Antiforgery.*</code>
              </td>
              <td>Protects the login and admin forms against attacks from other websites.</td>
              <td>Until the browser closes</td>
            </tr>
            <tr>
              <td>
                <code>.AspNetCore.Mvc.CookieTempData</code>
              </td>
              <td>Shows a confirmation message in the admin area after something is saved.</td>
              <td>Deleted once the message is shown</td>
            </tr>
          </tbody>
        </table>
        <p>
          The first version shows a small notice about cookies. When you click OK, that is saved in
          your browser&apos;s local storage (not as a cookie), so the notice doesn&apos;t show again.
          All of this is needed for something you use yourself, so no consent is asked for.
        </p>

        <h2>Content from other companies</h2>
        <p>
          The whole site, its typefaces and pictures included, is served from my own server. Your
          browser only contacts another company if you ask it to:
        </p>
        <ul>
          <li>
            <b>Wowhead tooltips.</b> The WoW characters and crafting pages can show a tooltip when you
            hover an item or a recipe. The tooltips come from Wowhead (<code>wow.zamimg.com</code>),
            and they are off until you click <i>Show tooltips</i>. Then your browser loads
            Wowhead&apos;s script and sends Wowhead your IP address and the address of the page.
            Wowhead decides itself how it uses that; its own privacy policy says how. The item icons
            on those pages come from Wowhead too, but my server fetches them, so your browser never
            contacts Wowhead for them.
          </li>
        </ul>
        <p>
          Legal basis: your consent (GDPR article 6(1)(a)). If you click <i>Always show
          tooltips</i>, that choice is saved in your browser&apos;s local storage (not as a cookie);
          <i>Turn off</i> on the same pages takes it back.
        </p>

        <h2>When you e-mail me</h2>
        <p>
          If you write to me, I get your e-mail address, your name if you give it, and what you
          write. I use it only to answer you and to handle what you wrote about.
        </p>
        <ul>
          <li>
            Legal basis: my legitimate interest in answering messages (GDPR article 6(1)(f)), or, when
            you write about working together, steps you have asked for before an agreement (article
            6(1)(b)).
          </li>
          <li>
            My e-mail is handled by Google (Google Workspace), which processes it on my behalf. Google
            may process data outside the EU/EEA, including in the USA. Such transfers rely on the
            EU–US Data Privacy Framework, under which Google LLC is certified, and on the EU&apos;s
            standard contractual clauses.
          </li>
          <li>Kept for: until the matter is handled, and at most one year after the last message.</li>
        </ul>

        <h2>Links to other sites</h2>
        <p>
          The links to LinkedIn, GitHub, Discord, CurseForge and Buy Me a Coffee are plain links:
          nothing is sent to those sites until you click one, and then their own privacy policies
          apply.
        </p>

        <h2>Who else gets the data</h2>
        <p>
          Google, as described above, and Wowhead if you turn its tooltips on. I don&apos;t sell or share personal data, and I make no
          automated decisions or profiles about anyone.
        </p>

        <h2>Your rights</h2>
        <p>Under the GDPR you can ask me, free of charge:</p>
        <ul>
          <li>what personal data I have about you, and get a copy (article 15)</li>
          <li>to correct data that is wrong (article 16)</li>
          <li>to delete your data (article 17)</li>
          <li>to limit how I use it (article 18)</li>
          <li>to get data you gave me in a machine-readable form (article 20)</li>
          <li>
            and you can object to processing that is based on my legitimate interest (article 21)
          </li>
        </ul>
        <p>
          Write to <a href="mailto:bjarne@lundqwist.se">bjarne@lundqwist.se</a>. I answer within a
          month.
        </p>
        <p>
          If you think I handle your data wrongly, you can complain to the Swedish Authority for
          Privacy Protection (Integritetsskyddsmyndigheten, IMY),{' '}
          <a href="https://www.imy.se" target="_blank" rel="noopener noreferrer">
            imy.se
          </a>
          , or to the data protection authority where you live or work.
        </p>

        <h2>Security</h2>
        <p>
          The site is only served over HTTPS. To report a security problem, see{' '}
          <a href="/.well-known/security.txt">security.txt</a>.
        </p>

        <p className="mod-note">Last updated 14 December 2026.</p>
      </div>
    </article>
  )
}
