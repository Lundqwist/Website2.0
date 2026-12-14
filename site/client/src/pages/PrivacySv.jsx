import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTitle } from '../useApi.js'

// Integritetspolicyn på svenska: /sv/integritet. A translation of Privacy.jsx
// (/privacy); change both together.
export default function PrivacySv() {
  useTitle(
    'Integritetspolicy',
    'Så hanterar lundqwist.se personuppgifter: ingen spårning, analys eller reklam; vad servern ser, e-post via Google, dina GDPR-rättigheter och vart du klagar.',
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
      <h1 className="page-title">Integritetspolicy</h1>
      <p className="item-summary">
        Kort sagt: den här webbplatsen spårar dig inte. Det finns ingen analys, ingen reklam och
        inga kakor för besökare. Här står vad som faktiskt händer med personuppgifter, och vad du kan
        begära av mig.
      </p>
      <p lang="en">
        <Link to="/privacy">Read in English</Link>
      </p>

      <div className="prose">
        <h2>Vem som är ansvarig</h2>
        <p>
          lundqwist.se är min personliga webbplats. Jag driver den som privatperson, inte som företag,
          och jag är personuppgiftsansvarig för de uppgifter som beskrivs här:
        </p>
        <address>
          Bjarne M. Lundqwist
          <br />
          Gustavsbergsgatan 6B
          <br />
          571 33 Nässjö
          <br />
          Sverige
          <br />
          <a href="mailto:bjarne@lundqwist.se">bjarne@lundqwist.se</a>
        </address>
        <p>
          Policyn gäller lundqwist.se med den första versionen under <code>/v1</code>, sidorna om mina
          WoW-karaktärer under <code>/wowcharacters</code> och urworld.lundqwist.se. Programmet
          StoryMaker har <Link to="/storymaker/privacy">en egen integritetspolicy</Link> (på engelska).
        </p>

        <h2>När du besöker webbplatsen</h2>
        <p>
          För att kunna skicka en sida till dig måste servern ta emot din IP-adress och det som din
          webbläsare berättar för alla webbplatser: adressen du begär, webbläsaren och dess språk.
          Webbplatsen körs på min egen server hemma i Sverige; inget webbhotell är inblandat.
        </p>
        <ul>
          <li>
            <b>Webbplatsen för ingen besökslogg.</b> Den räknar sidvisningar bara som ett antal per
            sida och dag, och besök av sökmotorer och andra robotar räknas för sig. Inget som kan
            identifiera dig sparas för det: ingen IP-adress, ingen kaka, inga uppgifter om
            webbläsaren. Resultatet visas öppet på <Link to="/status">statussidan</Link>.
          </li>
          <li>
            <b>Fellogg.</b> När en förfrågan misslyckas skriver webbservern framför webbplatsen (en
            del av serverns operativsystem) en rad i sin fellogg, med IP-adressen. Loggen byts ut när
            den når en viss storlek och bara de fyra senaste sparas, vilket i praktiken betyder från
            några dagar till några månader.
          </li>
        </ul>
        <p>
          Ändamål och rättslig grund: att visa webbplatsen för dig och hålla den igång och säker,
          vilket är mitt berättigade intresse (artikel 6.1 f i GDPR).
        </p>

        <h2>Kakor och lokal lagring</h2>
        <p>Besökare får inga kakor. De enda kakorna finns i adminläget i den första versionen, för mig:</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Kaka</th>
              <th scope="col">Ändamål</th>
              <th scope="col">Sparas</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>PersonalSite.Admin</code>
              </td>
              <td>Håller webbplatsens ägare inloggad i adminläget.</td>
              <td>8 timmar utan aktivitet</td>
            </tr>
            <tr>
              <td>
                <code>.AspNetCore.Antiforgery.*</code>
              </td>
              <td>Skyddar inloggningen och adminformulären mot attacker från andra webbplatser.</td>
              <td>Tills webbläsaren stängs</td>
            </tr>
            <tr>
              <td>
                <code>.AspNetCore.Mvc.CookieTempData</code>
              </td>
              <td>Visar ett bekräftelsemeddelande i adminläget när något har sparats.</td>
              <td>Raderas när meddelandet har visats</td>
            </tr>
          </tbody>
        </table>
        <p>
          Den första versionen visar en liten notis om kakor. När du klickar OK sparas det i
          webbläsarens lokala lagring (inte som en kaka), så att notisen inte visas igen. Allt detta
          behövs för något du själv använder, så inget samtycke efterfrågas.
        </p>

        <h2>Innehåll från andra företag</h2>
        <p>
          Hela webbplatsen, typsnitt och bilder inräknade, skickas från min egen server. Din webbläsare
          kontaktar bara ett annat företag om du själv ber om det:
        </p>
        <ul>
          <li>
            <b>Beskrivningar från Wowhead.</b> Sidorna om mina WoW-karaktärer och deras yrken kan visa
            en beskrivning när du håller muspekaren över ett föremål eller ett recept. Beskrivningarna
            kommer från Wowhead (<code>wow.zamimg.com</code>) och är avstängda tills du klickar på{' '}
            <i>Show tooltips</i>. Då hämtar din webbläsare Wowheads skript och skickar din IP-adress
            och sidans adress till Wowhead. Wowhead bestämmer själv hur det används; Wowheads egen
            integritetspolicy beskriver hur. Ikonerna för föremål på de sidorna kommer också från
            Wowhead, men min server hämtar dem, så din webbläsare kontaktar aldrig Wowhead för dem.
          </li>
        </ul>
        <p>
          Rättslig grund: ditt samtycke (artikel 6.1 a i GDPR). Om du klickar på <i>Always show
          tooltips</i> sparas valet i webbläsarens lokala lagring (inte som en kaka); <i>Turn off</i>{' '}
          på samma sidor tar tillbaka det.
        </p>

        <h2>När du mejlar mig</h2>
        <p>
          Om du skriver till mig får jag din e-postadress, ditt namn om du anger det, och det du
          skriver. Jag använder det bara för att svara dig och hantera det du skrev om.
        </p>
        <ul>
          <li>
            Rättslig grund: mitt berättigade intresse av att svara på meddelanden (artikel 6.1 f i
            GDPR), eller, när du skriver om att arbeta tillsammans, åtgärder som du har bett om innan
            ett avtal ingås (artikel 6.1 b).
          </li>
          <li>
            Min e-post hanteras av Google (Google Workspace), som behandlar den för min räkning. Google
            kan behandla uppgifter utanför EU/EES, bland annat i USA. Sådana överföringar stöds av
            EU–US Data Privacy Framework, där Google LLC är certifierat, och av EU:s
            standardavtalsklausuler.
          </li>
          <li>Sparas: tills ärendet är klart, och högst ett år efter det senaste meddelandet.</li>
        </ul>

        <h2>Länkar till andra webbplatser</h2>
        <p>
          Länkarna till LinkedIn, GitHub, Discord, CurseForge och Buy Me a Coffee är vanliga länkar:
          inget skickas till de webbplatserna förrän du klickar på en, och då gäller deras egna
          integritetspolicyer.
        </p>

        <h2>Vilka som mer får uppgifterna</h2>
        <p>
          Google, enligt ovan, och Wowhead om du slår på dess beskrivningar. Jag säljer inte och delar inte personuppgifter, och jag fattar inga
          automatiserade beslut och gör inga profiler om någon.
        </p>

        <h2>Dina rättigheter</h2>
        <p>Enligt GDPR kan du kostnadsfritt begära:</p>
        <ul>
          <li>att få veta vilka personuppgifter jag har om dig, och få en kopia (artikel 15)</li>
          <li>att uppgifter som är fel rättas (artikel 16)</li>
          <li>att dina uppgifter raderas (artikel 17)</li>
          <li>att jag begränsar hur jag använder dem (artikel 18)</li>
          <li>att få uppgifter som du har gett mig i maskinläsbar form (artikel 20)</li>
          <li>och du kan invända mot behandling som grundar sig på mitt berättigade intresse (artikel 21)</li>
        </ul>
        <p>
          Skriv till <a href="mailto:bjarne@lundqwist.se">bjarne@lundqwist.se</a>. Jag svarar inom en
          månad.
        </p>
        <p>
          Om du anser att jag hanterar dina uppgifter fel kan du klaga hos Integritetsskyddsmyndigheten
          (IMY),{' '}
          <a href="https://www.imy.se" target="_blank" rel="noopener noreferrer">
            imy.se
          </a>
          , eller hos dataskyddsmyndigheten där du bor eller arbetar.
        </p>

        <h2>Säkerhet</h2>
        <p>
          Webbplatsen visas bara över HTTPS. För att rapportera ett säkerhetsproblem, se{' '}
          <a href="/.well-known/security.txt">security.txt</a>.
        </p>

        <p className="mod-note">Senast uppdaterad 14 december 2026.</p>
      </div>
    </article>
  )
}
