import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { OrbitMark } from '@/components/learning-os/orbit';
import { ButtonLink } from '@/components/ui/primitives';
import { TESTPHASE_PLAETZE } from '@/domain/organisation/regeln';
import {
  BILDUNG_RABATT_PROZENT,
  ersparnisProzent,
  euro,
  jahresbetragCent,
  TEAM,
  TESTPHASE_TAGE,
  UNTERNEHMEN,
} from '@/domain/preise/preise';
import { ANBIETER } from '@/lib/rechtliches';

/**
 * E7.1 — Preise (docs/E7-PLAN.md, entschieden am 30.11.2026). Lernen ist für
 * Privatpersonen kostenlos; das Team-Abo richtet sich an Unternehmen und
 * Organisationen. Die Online-Bestellung folgt mit E7.2; bis dahin per E-Mail.
 */

export const metadata: Metadata = {
  title: 'Preise',
  description: `Lernen ist kostenlos. Für Teams: Organisation, Lernpläne und Teamstand ab ${euro(TEAM.jaehrlichJeMonatCent)} je Lernende und Monat, ${TESTPHASE_TAGE} Tage kostenlos testen.`,
};

const anfrage = (betreff: string) => `mailto:${ANBIETER.email}?subject=${encodeURIComponent(betreff)}`;

const KOSTENLOS = [
  'Alle Lernpfade: Python, SQL, AI und Vokabeln',
  'Wiederholen und Fortschritt über alle Pfade',
  'Ein Lernpfade-Konto für alles',
];

const IM_TEAM = [
  'Organisation mit Rollen für Admins, Lehrkräfte und Lernende',
  'Teams und Lernpläne mit Ziel und Fälligkeit',
  'Teamstand über alle Pfade, als CSV exportierbar',
  'Beitritt per Firmendomain',
  'Prüfprotokoll und Vorlage zur Auftragsverarbeitung',
];

const IM_UNTERNEHMEN = [
  'Kauf auf Rechnung mit Bestellnummer',
  'Jahresvertrag mit Mengenpreis',
  'Unterschriebene Auftragsverarbeitung',
  'Anmeldung über euren Identitätsanbieter (SSO), auf Anfrage',
  'Begleitung beim Start',
];

const FRAGEN: ReadonlyArray<{ frage: string; antwort: React.ReactNode }> = [
  {
    frage: 'Wer zählt als lernende Person?',
    antwort: (
      <>
        Nur Mitglieder mit der Rolle „Lernend“. Admins und Lehrkräfte, die einladen, Lernpläne vergeben und den Stand
        sehen, sind frei.
      </>
    ),
  },
  {
    frage: 'Was kostet Lernen für Privatpersonen?',
    antwort: <>Nichts. Alle Pfade, Wiederholen und Fortschritt sind kostenlos, mit demselben Konto wie im Team.</>,
  },
  {
    frage: 'Wie funktioniert die Testphase?',
    antwort: (
      <>
        Legt eure Organisation an und ladet bis zu {TESTPHASE_PLAETZE} Lernende ein, {TESTPHASE_TAGE} Tage lang und ohne
        Zahlungsdaten. Danach lernen alle weiter, und alle Daten bleiben erhalten; neue Einladungen und Beitritte
        gibt es mit einem Abo – dafür meldet ihr euch bei uns.
      </>
    ),
  },
  {
    frage: 'Wie wird abgerechnet?',
    antwort: (
      <>
        Jährlich oder monatlich je lernende Person. Alle Preise sind netto zuzüglich Umsatzsteuer; Unternehmen in
        anderen EU-Ländern mit gültiger USt-IdNr. zahlen ohne Umsatzsteuer (Reverse Charge). Bis die Online-Bestellung
        kommt, schließt ihr das Abo per E-Mail ab und zahlt auf Rechnung.
      </>
    ),
  },
  {
    frage: 'Was sieht unsere Organisation vom Lernen?',
    antwort: (
      <>
        Ohne Einwilligung der Person nur Summen über Teams, und erst ab drei Personen. Namentlich nur, wer es selbst
        erlaubt, und nie Versuche, Zeiten oder Code. Der Lernstand bleibt bei der Person, auch wenn sie austritt.
      </>
    ),
  },
  {
    frage: 'Wo liegen die Daten?',
    antwort: (
      <>
        In der EU. Wie wir Daten verarbeiten, steht in den <a href="/datenschutz">Datenschutzhinweisen</a>; für
        Organisationen gibt es eine <a href="/avv">Vorlage zur Auftragsverarbeitung</a>.
      </>
    ),
  },
];

export default function PreiseSeite(): React.ReactElement {
  const ersparnis = ersparnisProzent(TEAM.jaehrlichJeMonatCent, TEAM.monatlichCent);
  return (
    <>
      <SiteHeader />
      <main id="hauptinhalt" className="los-app los-flow preise-page">
        <header className="los-head">
          <div className="los-head-grid">
            <div className="los-head-copy">
              <p className="eyebrow">Preise</p>
              <h1>
                Kostenlos <em>lernen</em>, gemeinsam weiterkommen
              </h1>
              <p>
                Für Privatpersonen sind alle Pfade kostenlos. Teams und Unternehmen bekommen Organisation, Lernpläne und
                den Stand über alle Pfade – datensparsam, in der EU, mit Einwilligung statt Überwachung.
              </p>
            </div>
            <div className="los-head-side">
              <OrbitMark />
            </div>
          </div>
        </header>

        <section className="los-section" aria-labelledby="preise-plaene">
          <h2 id="preise-plaene" className="visually-hidden">
            Pläne
          </h2>
          <ul className="preis-plaene" aria-label="Pläne">
            <li className="preis-plan">
              <h3>Kostenlos</h3>
              <p className="preis-fuer">Für Privatpersonen</p>
              <p className="preis-betrag">
                <strong>0 €</strong>
              </p>
              <ul className="preis-liste">
                {KOSTENLOS.map((punkt) => (
                  <li key={punkt}>{punkt}</li>
                ))}
              </ul>
              <ButtonLink href="/#lernpfade" variant="secondary">
                Jetzt lernen
              </ButtonLink>
            </li>

            <li className="preis-plan preis-plan-hervor" aria-describedby="preis-team-hinweis">
              <h3>Team</h3>
              <p className="preis-fuer">
                Für Unternehmen und Organisationen, {TEAM.minLernende} bis {TEAM.maxLernende} Lernende
              </p>
              <p className="preis-betrag">
                <strong>{euro(TEAM.jaehrlichJeMonatCent)}</strong> je Lernende und Monat
              </p>
              <p className="preis-zusatz">
                bei Jahreszahlung ({euro(jahresbetragCent(TEAM.jaehrlichJeMonatCent))} im Jahr) · monatlich{' '}
                {euro(TEAM.monatlichCent)} · jährlich spart ihr {ersparnis} % · netto
              </p>
              <ul className="preis-liste">
                {IM_TEAM.map((punkt) => (
                  <li key={punkt}>{punkt}</li>
                ))}
                <li>Admins und Lehrkräfte frei</li>
              </ul>
              <ButtonLink href="/organisation">{TESTPHASE_TAGE} Tage kostenlos testen</ButtonLink>
              <p id="preis-team-hinweis" className="preis-zusatz">
                Ohne Zahlungsdaten, bis zu {TESTPHASE_PLAETZE} Lernende. Abo danach per{' '}
                <a href={anfrage('Team-Abo Lernpfade')}>E-Mail</a>; die Online-Bestellung folgt.
              </p>
            </li>

            <li className="preis-plan">
              <h3>Unternehmen</h3>
              <p className="preis-fuer">Ab {UNTERNEHMEN.abLernende} Lernenden</p>
              <p className="preis-betrag">
                ab <strong>{euro(UNTERNEHMEN.abJeMonatCent)}</strong> je Lernende und Monat
              </p>
              <p className="preis-zusatz">Jahresvertrag, auf Angebot · netto</p>
              <ul className="preis-liste">
                <li>Alles aus Team</li>
                {IM_UNTERNEHMEN.map((punkt) => (
                  <li key={punkt}>{punkt}</li>
                ))}
              </ul>
              <ButtonLink href={anfrage('Angebot Lernpfade für Unternehmen')} variant="secondary">
                Angebot anfordern
              </ButtonLink>
            </li>
          </ul>
          <p className="org-text preis-bildung">
            <strong>Bildung:</strong> Schulen, Hochschulen und gemeinnützige Organisationen erhalten{' '}
            {BILDUNG_RABATT_PROZENT} % auf das Team-Abo. <a href={anfrage('Bildungspreis Lernpfade')}>Schreibt uns</a>.
          </p>
        </section>

        <section className="los-section" aria-labelledby="preise-fragen">
          <h2 id="preise-fragen">Häufige Fragen</h2>
          <dl className="preis-fragen">
            {FRAGEN.map((f) => (
              <div key={f.frage}>
                <dt>{f.frage}</dt>
                <dd>{f.antwort}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </>
  );
}
