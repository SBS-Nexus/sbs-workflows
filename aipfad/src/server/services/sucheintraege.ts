import 'server-only';
import { AUFTRAEGE } from '@/content/auftraege';
import { concepts } from '@/content/concepts';
import { auftragsStand } from '@/domain/auftraege/auftrag';
import { PERSONEN } from '@/lib/betrieb';
import type { SearchEntry } from '@/lib/quick-search';
import { veroeffentlichteLektion } from '@/server/content/publication';
import { prisma } from '@/server/db/prisma';
import { vergebeneAuftragsSchluessel } from '@/server/services/auftrag-service';

/** So viele angefangene Lektionen stehen oben, bevor jemand etwas eintippt. */
const WEITERLERNEN = 3;

/**
 * Alles, was die Schnellsuche außer den festen Bereichen findet: Lektionen,
 * Labs, Aufträge und Begriffe. Nur veröffentlichte Inhalte; vom Konto kommt
 * allein der Stand „begonnen" oder „abgeschlossen".
 */
export async function sucheintraege(userId: string): Promise<SearchEntry[]> {
  const [lektionen, stand, labs, geschafft, vergeben] = await Promise.all([
    prisma.lesson.findMany({
      where: veroeffentlichteLektion,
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
      select: { state: true, lastSection: true, lesson: { select: { slug: true } } },
    }),
    prisma.lab.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { title: 'asc' },
      select: { id: true, slug: true, title: true, summary: true },
    }),
    prisma.labAttempt.findMany({
      where: { userId, completed: true },
      select: { labId: true },
      distinct: ['labId'],
    }),
    vergebeneAuftragsSchluessel(userId),
  ]);

  const standVon = new Map(stand.map((eintrag) => [eintrag.lesson.slug, eintrag]));
  const zuletzt = stand
    .filter((eintrag) => eintrag.state === 'IN_PROGRESS')
    .slice(0, WEITERLERNEN)
    .map((eintrag) => eintrag.lesson.slug);
  const fertigeLabs = new Set(geschafft.map((versuch) => versuch.labId));

  return [
    ...lektionen.map((lektion): SearchEntry => {
      const eintrag = standVon.get(lektion.slug);
      const begonnen = eintrag?.state === 'IN_PROGRESS';
      const schritt = begonnen ? Math.max(1, Number.parseInt(eintrag.lastSection, 10) || 1) : 1;
      return {
        id: `lektion-${lektion.slug}`,
        kind: 'lektion',
        title: lektion.title,
        keywords: [lektion.module.title, ...lektion.concepts.map((c) => c.concept.name)].join(' '),
        href: `/lektion/${lektion.slug}/${schritt}`,
        hint: begonnen
          ? 'begonnen'
          : eintrag?.state === 'COMPLETED'
            ? 'abgeschlossen'
            : lektion.module.title,
        resume: zuletzt.includes(lektion.slug),
      };
    }),
    ...labs.map((lab): SearchEntry => ({
      id: `lab-${lab.slug}`,
      kind: 'lab',
      title: lab.title,
      keywords: lab.summary,
      href: `/labs/${lab.slug}`,
      hint: fertigeLabs.has(lab.id) ? 'geschafft' : undefined,
    })),
    ...AUFTRAEGE.map((auftrag): SearchEntry => {
      const { zustand } = auftragsStand(auftrag, vergeben);
      return {
        id: `auftrag-${auftrag.slug}`,
        kind: 'auftrag',
        title: auftrag.titel,
        keywords: [
          'Auftrag Betrieb',
          PERSONEN[auftrag.von].name,
          auftrag.kurz,
          ...auftrag.ziele.map((ziel) => ziel.ziel),
        ].join(' '),
        href: `/auftraege/${auftrag.slug}/1`,
        hint: zustand === 'fertig' ? 'erledigt' : zustand === 'begonnen' ? 'begonnen' : undefined,
      };
    }),
    ...concepts.map((begriff): SearchEntry => ({
      id: `begriff-${begriff.slug}`,
      kind: 'begriff',
      title: begriff.name,
      href: `/glossar#${begriff.slug}`,
    })),
  ];
}
