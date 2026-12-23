import type { Metadata } from 'next';
import { SeitenKopf } from '@/components/app/seiten-kopf';
import { SeitenTitel } from '@/components/ui/primitives';
import { ReferenceSearch } from '@/components/nachschlagen/reference-search';
import { buildReferenceIndex } from '@/lib/reference-index';

export const metadata: Metadata = {
  title: 'Nachschlagen',
  description: 'Terminalbefehle und AI-Begriffe schnell nachschlagen.',
  alternates: { canonical: '/nachschlagen' },
};

export default function NachschlagenPage(): React.ReactElement {
  const entries = buildReferenceIndex();

  return (
    <>
      <SeitenKopf />
      <main id="hauptinhalt" className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <SeitenTitel
          etikett="Nachschlagen"
          beschreibung={
            <>
              Alle Terminalbefehle und AI-Begriffe dieser Ausbaustufe an einem Ort. Die Suche findet
              auch dann, wenn Umlaute fehlen.
            </>
          }
        >
          Schnell finden statt neu lernen
        </SeitenTitel>

        <div className="mt-8">
          <ReferenceSearch entries={entries} />
        </div>
      </main>
    </>
  );
}
