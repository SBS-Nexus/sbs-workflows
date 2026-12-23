import type { Metadata } from 'next';
import { SeitenKopf } from '@/components/app/seiten-kopf';
import { SeitenTitel } from '@/components/ui/primitives';
import { ContextGraph } from '@/components/context-graph';
import { concepts } from '@/content/concepts';

export const metadata: Metadata = {
  title: 'Wissenslandkarte',
  description: 'Alle Konzepte dieser Ausbaustufe und wie sie aufeinander aufbauen.',
  alternates: { canonical: '/wissenslandkarte' },
};

export default function WissenslandkartePage(): React.ReactElement {
  return (
    <>
      <SeitenKopf />
      <main id="hauptinhalt" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <SeitenTitel
          etikett="Wissenslandkarte"
          beschreibung={
            <>
              {concepts.length} Konzepte,{' '}
              {concepts.filter((c) => (c.prerequisiteSlugs ?? []).length === 0).length} davon ohne
              Voraussetzung. Kein Diagramm zur Zierde — jede Linie ist eine echte Voraussetzung,
              jeder Knoten führt zum Begriff im Glossar.
            </>
          }
        >
          Jedes Konzept baut auf einem anderen auf
        </SeitenTitel>

        <div className="mt-8 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-raised)] p-4 sm:p-6">
          <ContextGraph concepts={concepts} basePath="/glossar" />
        </div>

        <p className="mt-6 max-w-2xl text-sm text-[var(--fg-muted)]">
          Alphabetische Liste stattdessen? Sieh dir das{' '}
          <a
            href="/glossar"
            className="font-medium text-signal-600 underline underline-offset-4 dark:text-signal-300"
          >
            Glossar
          </a>{' '}
          an.
        </p>
      </main>
    </>
  );
}
