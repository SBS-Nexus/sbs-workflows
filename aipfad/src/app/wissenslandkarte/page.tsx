import type { Metadata } from 'next';
import Link from 'next/link';
import { SeitenKopf } from '@/components/app/seiten-kopf';
import { Landkarte } from '@/components/landkarte/landkarte';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { SeitenTitel } from '@/components/ui/primitives';
import { concepts } from '@/content/concepts';
import { course } from '@/content/course';
import { baueLandkarte, knotenpunkte } from '@/domain/content/landkarte';
import { feldStil, THEMENFELDER } from '@/domain/design/themenfelder';

export const metadata: Metadata = {
  title: 'Wissenslandkarte',
  description: 'Alle Begriffe nach Themenfeldern und wie sie aufeinander aufbauen.',
  alternates: { canonical: '/wissenslandkarte' },
};

const karte = baueLandkarte(course, concepts);

export default function WissenslandkartePage(): React.ReactElement {
  return (
    <>
      <SeitenKopf />
      <main id="hauptinhalt" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <SeitenTitel
          etikett="Wissenslandkarte"
          beschreibung={`${concepts.length} Begriffe in ${THEMENFELDER.length} Themenfeldern. Jede Verbindung ist eine echte Voraussetzung aus dem Kurs.`}
        >
          So hängt alles zusammen
        </SeitenTitel>
        <Landkarte
          karte={karte}
          stile={Object.fromEntries(THEMENFELDER.map((feld) => [feld.id, feldStil(feld)]))}
          zeichen={Object.fromEntries(
            course.modules.map((modul) => [
              modul.slug,
              <ModulZeichen key={modul.slug} modul={modul.slug} zustand="fertig" groesse="sm" />,
            ]),
          )}
          einstiege={knotenpunkte(karte, 4)}
        />
        <p className="mt-8 text-[var(--fg-muted)]">
          Lieber von A bis Z?{' '}
          <Link href="/glossar" className="font-semibold underline underline-offset-4">
            Zum Glossar
          </Link>
        </p>
      </main>
    </>
  );
}
