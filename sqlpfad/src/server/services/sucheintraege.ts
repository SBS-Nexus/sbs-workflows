import 'server-only';
import type { SearchEntry } from '@/lib/quick-search';
import { prisma } from '@/server/db/prisma';

/** So viele angefangene Lektionen stehen oben, bevor jemand etwas eintippt. */
const WEITERLERNEN = 3;

/**
 * Alles, was die Schnellsuche außer den festen Bereichen findet: Lektionen und
 * Projekte. Nur veröffentlichte Inhalte; vom Konto kommt allein der Stand
 * „begonnen" oder „abgeschlossen".
 */
export async function sucheintraege(userId: string): Promise<SearchEntry[]> {
  const [lektionen, stand, projekte] = await Promise.all([
    prisma.lesson.findMany({
      where: { status: 'PUBLISHED', module: { status: 'PUBLISHED' } },
      orderBy: [{ module: { order: 'asc' } }, { order: 'asc' }],
      select: {
        slug: true,
        title: true,
        leadingQuestion: true,
        module: { select: { title: true } },
        concepts: { select: { concept: { select: { title: true } } } },
      },
    }),
    prisma.lessonProgress.findMany({
      where: { userId, state: { not: 'NOT_STARTED' } },
      orderBy: { updatedAt: 'desc' },
      select: { state: true, lesson: { select: { slug: true } } },
    }),
    prisma.project.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { order: 'asc' },
      select: { slug: true, title: true, module: { select: { title: true } } },
    }),
  ]);

  const standVon = new Map(stand.map((eintrag) => [eintrag.lesson.slug, eintrag.state]));
  const zuletzt = stand
    .filter((eintrag) => eintrag.state === 'IN_PROGRESS')
    .slice(0, WEITERLERNEN)
    .map((eintrag) => eintrag.lesson.slug);

  return [
    ...lektionen.map((lektion): SearchEntry => {
      const zustand = standVon.get(lektion.slug);
      return {
        id: `lektion-${lektion.slug}`,
        kind: 'lektion',
        title: lektion.title,
        keywords: [
          lektion.module.title,
          lektion.leadingQuestion,
          ...lektion.concepts.map((c) => c.concept.title),
        ].join(' '),
        href: `/lernen/${lektion.slug}`,
        hint:
          zustand === 'IN_PROGRESS'
            ? 'begonnen'
            : zustand === 'COMPLETED'
              ? 'abgeschlossen'
              : lektion.module.title,
        resume: zuletzt.includes(lektion.slug),
      };
    }),
    ...projekte.map((projekt): SearchEntry => ({
      id: `projekt-${projekt.slug}`,
      kind: 'projekt',
      title: projekt.title,
      keywords: projekt.module?.title,
      href: `/projekte/${projekt.slug}`,
    })),
  ];
}
