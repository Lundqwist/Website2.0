import { Link } from 'react-router-dom'
import { useTitle } from '../useApi.js'

// LunaLounge's privacy policy: /lunalounge/privacy. The games' "Create an account" screen links here.
// Swedish translation: LunaLoungePrivacySv.jsx (/lunalounge/integritet). Change both together, and when
// the server starts keeping something new (github.com/Lundqwist/LunaLounge).
export default function LunaLoungePrivacy() {
  useTitle(
    'LunaLounge privacy policy',
    'What a LunaLounge account keeps, why and for how long, who else gets it, and your GDPR rights.',
  )

  return (
    <article className="item">
      <h1 className="page-title">LunaLounge privacy policy</h1>
      <p className="item-summary">
        LunaLounge is the login and lounge in my games. It keeps what your account needs to work. No
        ads, no analytics, and nothing is sold.
      </p>
      <p lang="sv">
        <Link to="/lunalounge/integritet">Läs på svenska</Link>
      </p>

      <div className="prose">
        <h2>Who is responsible</h2>
        <p>
          I run LunaLounge as a private person, on my own server at home in Sweden, and I am the
          controller for the data described here. My name and address are in the{' '}
          <Link to="/privacy">privacy policy for lundqwist.se</Link>. Write to{' '}
          <a href="mailto:bjarne@lundqwist.se">bjarne@lundqwist.se</a>.
        </p>

        <h2>What your account keeps</h2>
        <ul>
          <li>Your name, your e-mail address and when the account was made.</li>
          <li>Your password, only as a salted hash that cannot be read back.</li>
          <li>Your games, and the last characters of the game keys you have used.</li>
          <li>Your friends and friend requests.</li>
          <li>Your logins, each for at most 30 days.</li>
          <li>If I ban the account: when that happened.</li>
          <li>
            If you host a game server: its name, its player count, its port, and the internet and
            home network addresses of the computer it runs on.
          </li>
        </ul>
        <p>Who is online is only held in memory and is gone when the server restarts.</p>

        <h2>Why, and on what legal basis</h2>
        <p>
          To give you the account and the lounge you asked for (GDPR article 6(1)(b)). To keep the
          service secure and stop abuse, which is my legitimate interest (article 6(1)(f)): the
          server counts requests by IP address, in memory only, and bans are kept with the account.
        </p>

        <h2>Who else sees it</h2>
        <ul>
          <li>
            <b>Other players</b> of the same game see your name, whether you are online and whether
            you own the game. Your friends also see which game server you are on.
          </li>
          <li>
            <b>Game servers.</b> Anyone with an account may run one. When you join, its host gets your
            name, an account number, whether you own the game, and your IP address, because your
            game connects directly to their computer. They are responsible for what they do with it.
          </li>
          <li>
            <b>Brevo</b>, a French company, sends the e-mails with your codes. It gets your e-mail
            address and the mail itself, and works on my behalf.
          </li>
          <li>
            If you e-mail me, Google handles that mail, as described in the{' '}
            <Link to="/privacy">policy for lundqwist.se</Link>.
          </li>
        </ul>

        <h2>How long</h2>
        <ul>
          <li>Your account: until you delete it.</li>
          <li>
            After you delete it: your name, e-mail address and games are kept for 90 days, so the
            account can be restored after a mistake or a break-in. Ask me and I erase them at once.
          </li>
          <li>Requests for a code by mail: 24 hours.</li>
          <li>
            A game server&apos;s addresses: erased about a day after it was last heard from. The
            server&apos;s name stays until it is replaced or your account is deleted.
          </li>
          <li>Database backups: 14 days.</li>
          <li>
            Failed requests: the web server in front writes them to its error log with the IP
            address, as described in the <Link to="/privacy">policy for lundqwist.se</Link>.
          </li>
        </ul>

        <h2>On your computer</h2>
        <p>
          If you choose to stay logged in, the game saves a login file in your user folder, encrypted
          on Windows. Logging out removes it. The game never saves your password.
        </p>

        <h2>Your rights</h2>
        <p>
          You can see your profile and delete your account in the game, under Settings. Under the
          GDPR you can also ask me for a copy of your data, to correct or erase it, to limit how I
          use it, to get it in a machine-readable form, and you can object to processing based on my
          legitimate interest. I answer within a month. You can complain to the Swedish Authority for
          Privacy Protection (IMY),{' '}
          <a href="https://www.imy.se" target="_blank" rel="noopener noreferrer">
            imy.se
          </a>
          , or to the authority where you live.
        </p>

        <p className="mod-note">Last updated 22 December 2026.</p>
      </div>
    </article>
  )
}
