import type { Metadata } from 'next';
import { SeitenKopf } from '@/components/app/seiten-kopf';
import { GlossarListe, type GlossarEintrag } from '@/components/glossar/glossar-liste';
import { SeitenTitel } from '@/components/ui/primitives';
import { concepts } from '@/content/concepts';
import { course } from '@/content/course';
import { einfuehrung } from '@/domain/content/landkarte';

export const metadata: Metadata = {
  title: 'Glossar',
  description: 'Alle AI-Begriffe dieser Ausbaustufe, alphabetisch und durchsuchbar.',
  alternates: { canonical: '/glossar' },
};

function anfangsbuchstabe(name: string): string {
  const erster = name.normalize('NFD').charAt(0).toUpperCase();
  return /[A-Z]/.test(erster) ? erster : '#';
}

export default function GlossarPage(): React.ReactElement {
  const eintraege: GlossarEintrag[] = [...concepts]
    .sort((a, b) => a.name.localeCompare(b.name, 'de'))
    .map((concept) => ({
      slug: concept.slug,
      name: concept.name,
      beschreibung: concept.description,
      buchstabe: anfangsbuchstabe(concept.name),
      lektion: einfuehrung(course, concept.slug)?.lektion ?? null,
    }));

  return (
    <>
      <SeitenKopf />
      <main id="hauptinhalt" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        <SeitenTitel
          etikett="Glossar"
          beschreibung={`${eintraege.length} Begriffe, kurz erklärt. Jeder führt zu der Lektion, in der du ihn übst.`}
        >
          Begriffe von A bis Z
        </SeitenTitel>
        <GlossarListe eintraege={eintraege} />
      </main>
    </>
  );
}
