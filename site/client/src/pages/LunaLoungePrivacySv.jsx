import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTitle } from '../useApi.js'

// LunaLounge's integritetspolicy på svenska: /lunalounge/integritet. A translation of
// LunaLoungePrivacy.jsx (/lunalounge/privacy); change both together.
export default function LunaLoungePrivacySv() {
  useTitle(
    'LunaLounge integritetspolicy',
    'Vad ett LunaLounge-konto sparar, varför och hur länge, vem som mer får uppgifterna och dina GDPR-rättigheter.',
  )

  // The rest of the site is in English; this page is in Swedish
  useEffect(() => {
    document.documentElement.lang = 'sv'
    return () => {
      document.documentElement.lang = 'en'
    }
  }, [])

  return (
    <article className="item">
      <h1 className="page-title">LunaLounge integritetspolicy</h1>
      <p className="item-summary">
        LunaLounge är inloggningen och loungen i mina spel. Den sparar det som ditt konto behöver för
        att fungera. Ingen reklam, ingen analys och ingenting säljs.
      </p>
      <p lang="en">
        <Link to="/lunalounge/privacy">Read in English</Link>
      </p>

      <div className="prose">
        <h2>Vem som är ansvarig</h2>
        <p>
          Jag driver LunaLounge som privatperson, på min egen server hemma i Sverige, och är
          personuppgiftsansvarig för de uppgifter som beskrivs här. Mitt namn och min adress finns i{' '}
          <Link to="/sv/integritet">integritetspolicyn för lundqwist.se</Link>. Skriv till{' '}
          <a href="mailto:bjarne@lundqwist.se">bjarne@lundqwist.se</a>.
        </p>

        <h2>Vad ditt konto sparar</h2>
        <ul>
          <li>Ditt namn, din e-postadress och när kontot skapades.</li>
          <li>Ditt lösenord, bara som en saltad hash som inte kan läsas tillbaka.</li>
          <li>Dina spel, och de sista tecknen i de spelnycklar du har använt.</li>
          <li>Dina vänner och vänförfrågningar.</li>
          <li>Dina inloggningar, var och en i högst 30 dagar.</li>
          <li>Om jag stänger av kontot: när det hände.</li>
          <li>
            Om du kör en spelserver: dess namn, antal spelare, port, samt internet- och
            hemnätverksadressen till datorn den körs på.
          </li>
        </ul>
        <p>Vilka som är online hålls bara i minnet och försvinner när servern startas om.</p>

        <h2>Varför, och med vilken rättslig grund</h2>
        <p>
          För att ge dig kontot och loungen som du bett om (artikel 6.1 b i GDPR). För att hålla
          tjänsten säker och stoppa missbruk, vilket är mitt berättigade intresse (artikel 6.1 f):
          servern räknar förfrågningar per IP-adress, bara i minnet, och avstängningar sparas med
          kontot.
        </p>

        <h2>Vem som mer ser uppgifterna</h2>
        <ul>
          <li>
            <b>Andra spelare</b> i samma spel ser ditt namn, om du är online och om du äger spelet.
            Dina vänner ser också vilken spelserver du är på.
          </li>
          <li>
            <b>Spelservrar.</b> Alla med ett konto får köra en. När du går in får värden ditt namn,
            ett kontonummer, om du äger spelet och din IP-adress, eftersom spelet ansluter direkt
            till värdens dator. Värden ansvarar för vad den gör med uppgifterna.
          </li>
          <li>
            <b>Brevo</b>, ett franskt företag, skickar mejlen med dina koder. Det får din
            e-postadress och själva mejlet, och arbetar för min räkning.
          </li>
          <li>
            Om du mejlar mig hanteras mejlet av Google, som det beskrivs i{' '}
            <Link to="/sv/integritet">policyn för lundqwist.se</Link>.
          </li>
        </ul>

        <h2>Hur länge</h2>
        <ul>
          <li>Ditt konto: tills du tar bort det.</li>
          <li>
            Efter att du tagit bort det: namn, e-postadress och spel sparas i 90 dagar, så att kontot
            kan återställas efter ett misstag eller ett intrång. Be mig så raderar jag dem direkt.
          </li>
          <li>Förfrågningar om en kod på mejl: 24 timmar.</li>
          <li>
            En spelservers adresser: raderas ungefär ett dygn efter att den senast hördes av.
            Serverns namn finns kvar tills den ersätts eller ditt konto tas bort.
          </li>
          <li>Säkerhetskopior av databasen: 14 dagar.</li>
          <li>
            Misslyckade förfrågningar: webbservern framför skriver dem i sin fellogg med IP-adressen,
            som det beskrivs i <Link to="/sv/integritet">policyn för lundqwist.se</Link>.
          </li>
        </ul>

        <h2>På din dator</h2>
        <p>
          Om du väljer att förbli inloggad sparar spelet en inloggningsfil i din användarmapp,
          krypterad i Windows. Den tas bort när du loggar ut. Spelet sparar aldrig ditt lösenord.
        </p>

        <h2>Dina rättigheter</h2>
        <p>
          Du kan se din profil och ta bort ditt konto i spelet, under Settings. Enligt GDPR kan du
          också begära en kopia av dina uppgifter, få dem rättade eller raderade, begränsa hur jag
          använder dem, få dem i maskinläsbar form, och invända mot behandling som grundar sig på
          mitt berättigade intresse. Jag svarar inom en månad. Du kan klaga hos
          Integritetsskyddsmyndigheten (IMY),{' '}
          <a href="https://www.imy.se" target="_blank" rel="noopener noreferrer">
            imy.se
          </a>
          , eller hos myndigheten där du bor.
        </p>

        <p className="mod-note">Senast uppdaterad 22 december 2026.</p>
      </div>
    </article>
  )
}
