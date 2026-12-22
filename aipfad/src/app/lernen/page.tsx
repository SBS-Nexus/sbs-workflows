import type { Metadata } from 'next';
import Link from 'next/link';
import { SeitenKopf } from '@/components/app/seiten-kopf';
import {
  Bibliothek,
  type BibliothekLektion,
  type BibliothekModul,
} from '@/components/bibliothek/bibliothek';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { EmptyState, SeitenTitel } from '@/components/ui/primitives';
import { feldStil, nachThemenfeld } from '@/domain/design/themenfelder';
import { getCurrentUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { veroeffentlichtesModul } from '@/server/content/publication';

export const metadata: Metadata = {
  title: 'Lernen',
  description: 'Alle Module und Lektionen dieser Ausbaustufe — direkt nach Thema durchsuchbar.',
  alternates: { canonical: '/lernen' },
};

export const dynamic = 'force-dynamic';

export default async function LernenPage(): Promise<React.ReactElement> {
  const user = await getCurrentUser();
  const [modules, progress] = await Promise.all([
    prisma.courseModule.findMany({
      where: veroeffentlichtesModul,
      orderBy: { order: 'asc' },
      select: {
        slug: true,
        title: true,
        summary: true,
        lessons: {
          where: { status: 'PUBLISHED' },
          orderBy: { order: 'asc' },
          select: {
            slug: true,
            title: true,
            estimatedMinutes: true,
            concepts: { select: { concept: { select: { name: true } } } },
          },
        },
      },
    }),
    user
      ? prisma.lessonProgress.findMany({
          where: { userId: user.id },
          select: { state: true, lesson: { select: { slug: true } } },
        })
      : [],
  ]);

  const stand = new Map<string, BibliothekLektion['stand']>(
    progress.map((p) => [p.lesson.slug, p.state === 'COMPLETED' ? 'fertig' : 'begonnen']),
  );
  const bestand: BibliothekModul[] = modules.map((modul) => {
    const lektionen = modul.lessons.map((lesson) => ({
      slug: lesson.slug,
      title: lesson.title,
      minuten: lesson.estimatedMinutes,
      stand: stand.get(lesson.slug) ?? null,
      begriffe: lesson.concepts.map(({ concept }) => concept.name).join(' '),
    }));
    const fertig = lektionen.length > 0 && lektionen.every((l) => l.stand === 'fertig');
    return {
      slug: modul.slug,
      title: modul.title,
      summary: modul.summary,
      // Ohne Anmeldung gibt es keinen Stand; dann zeigt das Zeichen nur das Thema.
      zeichen: (
        <ModulZeichen modul={modul.slug} zustand={fertig || !user ? 'fertig' : 'begonnen'} />
      ),
      lektionen,
    };
  });

  const felder = nachThemenfeld(bestand, (modul) => modul.slug).map(({ feld, eintraege }) => ({
    id: feld?.id ?? 'weitere',
    titel: feld?.titel ?? 'Weitere Themen',
    text: feld?.text ?? 'Noch keinem Themenfeld zugeordnet.',
    stil: feld ? feldStil(feld) : {},
    module: eintraege,
  }));

  return (
    <>
      <SeitenKopf />
      <main id="hauptinhalt" className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <SeitenTitel
          etikett="Bibliothek"
          beschreibung={
            <>
              Hier springst du direkt zu einem Thema. Eine Reihenfolge schlägt dir dein{' '}
              <Link href="/pfad" className="underline underline-offset-4">
                Pfad
              </Link>{' '}
              vor. Beides zählt auf denselben Fortschritt.
            </>
          }
        >
          Direkt nach Thema
        </SeitenTitel>

        {felder.length === 0 ? (
          <EmptyState
            title="Gerade keine Lektionen"
            description="Die Inhalte werden vorbereitet. Schau in ein paar Minuten noch einmal vorbei."
          />
        ) : (
          <Bibliothek felder={felder} />
        )}
      </main>
    </>
  );
}
