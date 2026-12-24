import 'server-only';
import type { SearchEntry } from '@/lib/quick-search';
import { prisma } from '@/server/db/prisma';

/** So viele angefangene Lektionen stehen oben, bevor jemand etwas eintippt. */
const WEITERLERNEN = 3;

/**
 * Alles, was die Schnellsuche außer den festen Bereichen findet: Lektionen,
 * Projekte und Wiederholungssets. Nur veröffentlichte Inhalte; vom Konto kommt
 * allein der Stand „begonnen" oder „abgeschlossen".
 */
export async function sucheintraege(userId: string): Promise<SearchEntry[]> {
  const [lektionen, stand, projekte, sets] = await Promise.all([
    prisma.lesson.findMany({
      where: { status: 'PUBLISHED', module: { status: 'PUBLISHED' } },
      orderBy: [{ module: { order: 'asc' } }, { order: 'asc' }],
      select: {
        slug: true,
        title: true,
        module: { select: { title: true } },
        concepts: { select: { concept: { select: { name: true } } } },
      },
    }),
    prisma.lessonProgress.findMany({
      where: { userId, state: { not: 'NOT_STARTED' } },
      orderBy: { updatedAt: 'desc' },
      select: { state: true, lesson: { select: { slug: true } } },
    }),
    prisma.project.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { difficulty: 'asc' },
      select: { slug: true, title: true, description: true, difficulty: true },
    }),
    prisma.reviewSet.findMany({
      where: { status: 'PUBLISHED' },
      select: { slug: true, title: true, description: true },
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
        keywords: [lektion.module.title, ...lektion.concepts.map((c) => c.concept.name)].join(' '),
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
      keywords: projekt.description,
      href: `/projekte/${projekt.slug}`,
      hint: `Stufe ${projekt.difficulty}`,
    })),
    ...sets.map((set): SearchEntry => ({
      id: `wiederholung-${set.slug}`,
      kind: 'wiederholung',
      title: set.title,
      keywords: set.description,
      href: `/wiederholen/${set.slug}`,
    })),
  ];
}
