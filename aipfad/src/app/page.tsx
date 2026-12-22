import { ButtonLink } from '@/components/ui/primitives';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { ContextGraph } from '@/components/context-graph';
import { SiteHeader } from '@/components/marketing/site-header';
import { TokenizerStrip } from '@/components/marketing/tokenizer-strip';
import { concepts } from '@/content/concepts';
import { course } from '@/content/course';
import { feldStil, kurzTitel, nachThemenfeld } from '@/domain/design/themenfelder';
import type { Metadata } from 'next';

/**
 * Kanonische Adresse, wie in PythonPfad und SQLPfad.
 *
 * Die Startseite ist über mehrere Wege erreichbar – mit und ohne `www`, mit
 * und ohne Anhängsel in der Adresse. Ohne diesen Verweis behandeln
 * Suchmaschinen jede Variante als eigene Seite. Er gehört auf die Seite und
 * nicht ins Layout, sonst würde jede Unterseite behaupten, sie sei die
 * Startseite. Gefunden hat die Lücke `sqlpfad/scripts/pruefe-auslieferung.mts`
 * beim ersten Ausrollen auf Railway.
 */
export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

/*
 * Die Module stehen im Kurs, nicht hier: Eine zweite, von Hand gepflegte Liste
 * nannte bis 16.12.2026 noch vier Stufen, als längst zehn Module live waren.
 */
const MODULE = course.modules.map((modul) => ({
  slug: modul.slug,
  titel: kurzTitel(modul.title),
  minuten: modul.lessons.reduce((summe, lektion) => summe + lektion.estimatedMinutes, 0),
}));
const THEMEN = nachThemenfeld(MODULE, (modul) => modul.slug);
const LEKTIONEN = course.modules.reduce((summe, modul) => summe + modul.lessons.length, 0);

/** Umfang eines Themenfelds, auf halbe Stunden gerundet: „etwa 2,5 Stunden“. */
function dauer(minuten: number): string {
  const stunden = Math.max(1, Math.round(minuten / 30)) / 2;
  return `etwa ${stunden.toLocaleString('de-DE')} ${stunden === 1 ? 'Stunde' : 'Stunden'}`;
}

/*
 * Ausschnitt der Wissenslandkarte für die Startseite: die LLM- und
 * Prompting-Konzepte bilden eine zusammenhängende, gut lesbare Kette. Die
 * vollständige Karte (alle Module) steht unter /wissenslandkarte.
 */
const HERO_GRAPH_SLUGS = new Set([
  'token',
  'tokenisierung',
  'embedding',
  'transformer-aufmerksamkeit',
  'context-window',
  'nachrichtenrollen',
  'prompt-ziel-und-kontext',
  'prompt-constraints-und-beispiele',
]);
const heroGraphConcepts = concepts.filter((c) => HERO_GRAPH_SLUGS.has(c.slug));

export default function LandingPage(): React.ReactElement {
  return (
    <>
      <SiteHeader aufDunkel />
      <main id="hauptinhalt">
        {/* --------------------------------------------------------------- */}
        {/* Hero: These + funktionierender Tokenizer, keine Illustration.    */}
        {/* Auf der Tinte des Learning OS, wie bei SQLPfad und PythonPfad;   */}
        {/* die Kopfzeile darüber hat dieselbe Fläche.                       */}
        {/* --------------------------------------------------------------- */}
        <section className="gradient-hero los-dunkel">
          <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
            <p className="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-signal-300">
              Interaktive AI-Kompetenz · Deutsch
            </p>
            <h1 className="max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Wie AI wirklich funktioniert —
              <br />
              <span className="los-akzentzeile">nicht, wie sie beworben wird.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-[var(--fg-muted)]">
              AIPfad zeigt dir Tokens, Kontextfenster und Prompts als das, was sie sind:
              nachvollziehbare Mechanik. Kein Kurs mit dreißig Folien pro Bildschirm — ein Werkzeug,
              das du bedienst.
            </p>

            <div className="mt-8 max-w-2xl">
              <TokenizerStrip />
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/registrieren" variant="onDark" size="lg">
                Kostenlos starten
              </ButtonLink>
              <ButtonLink href="/lernen" variant="onDarkGhost" size="lg">
                Bibliothek durchsuchen
              </ButtonLink>
            </div>
          </div>
        </section>

        {/* --------------------------------------------------------------- */}
        {/* Was du lernst: Themenfelder mit ihren Modulen, keine lange Liste. */}
        {/* --------------------------------------------------------------- */}
        <section className="border-t border-[var(--border)] bg-[var(--bg-raised)]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight">Was du lernst</h2>
            <p className="mt-2 max-w-2xl text-lg text-[var(--fg-muted)]">
              {MODULE.length} Module mit {LEKTIONEN} kurzen Lektionen, geordnet nach Themen.
            </p>
            <ul className="mt-8 divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {THEMEN.map(({ feld, eintraege }) => (
                <li
                  key={feld?.id ?? 'weitere'}
                  style={feld ? feldStil(feld) : undefined}
                  className="grid gap-x-8 gap-y-4 py-6 md:grid-cols-[17rem_1fr]"
                >
                  <div>
                    <h3 className="text-xl font-bold tracking-tight text-[var(--akzent)]">
                      {feld?.titel ?? 'Weitere Themen'}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--fg-muted)]">{feld?.text}</p>
                    <p className="mt-1 text-sm text-[var(--fg-muted)]">
                      {dauer(eintraege.reduce((summe, modul) => summe + modul.minuten, 0))}
                    </p>
                  </div>
                  <ul className="grid content-start gap-x-6 gap-y-3 sm:grid-cols-2">
                    {eintraege.map((modul) => (
                      <li key={modul.slug} className="flex items-center gap-3">
                        <ModulZeichen modul={modul.slug} groesse="sm" />
                        <span className="font-medium">{modul.titel}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <p className="mt-6 max-w-2xl text-sm text-[var(--fg-muted)]">
              Dein Lernziel bestimmt, welche dieser Module dein geführter Pfad enthält. Alle übrigen
              bleiben für dich offen.
            </p>
          </div>
        </section>

        {/* --------------------------------------------------------------- */}
        {/* Signatur: Wissenslandkarte, echte Konzeptbeziehungen.            */}
        {/* --------------------------------------------------------------- */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">Die Wissenslandkarte</h2>
          <p className="mt-3 max-w-2xl text-[var(--fg-muted)]">
            Jedes Konzept baut sichtbar auf anderen auf. Kein Diagramm zur Zierde — jeder Knoten ist
            eine echte Seite, jede Linie eine echte Voraussetzung.
          </p>
          <div className="mt-6 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-raised)] p-4 sm:p-6">
            <ContextGraph concepts={heroGraphConcepts} />
          </div>
          <div className="mt-4">
            <ButtonLink href="/wissenslandkarte" variant="ghost" size="sm">
              Vollständige Karte ansehen →
            </ButtonLink>
          </div>
        </section>

        <footer className="border-t border-[var(--border)] py-8">
          <div className="mx-auto max-w-6xl px-4 text-sm text-[var(--fg-muted)] sm:px-6">
            <p>AIPfad · Deterministische Übungen, keine Übertragung an externe AI-Anbieter.</p>
          </div>
        </footer>
      </main>
    </>
  );
}
