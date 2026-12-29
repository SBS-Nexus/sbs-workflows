import 'server-only';
import { LEHRPLAN } from '@/content';
import { passenderAuftrag, type BetriebsPerson } from '@/lib/betrieb';
import type { LernZustand } from '@/lib/learning-stage';
import { prisma } from '@/server/db/prisma';

/**
 * Projekte mit dem Stand einer Person.
 *
 * Titel und Stand kommen aus der Datenbank, Absender und Kurztext aus dem
 * Lehrplan: Sie gehören zum Text und haben keine eigene Spalte.
 *
 * Nichts ist gesperrt. `empfohlen` sagt nur, welches Projekt jetzt passt: ein
 * begonnenes, sonst das, für dessen Modul schon am meisten gelernt ist.
 */
export interface ProjektEintrag {
  slug: string;
  titel: string;
  von: BetriebsPerson;
  kurz: string;
  modul: { titel: string; order: number } | null;
  zustand: LernZustand;
  empfohlen: boolean;
}

/** Wer den Auftrag gibt. Ein Projekt, das der Lehrplan nicht mehr kennt, kommt von der Chefin. */
export function absenderVon(slug: string): BetriebsPerson {
  return LEHRPLAN.projekte.find((projekt) => projekt.slug === slug)?.von ?? 'chefin';
}

export async function ladeProjekte(userId: string): Promise<ProjektEintrag[]> {
  const [projekte, abgeschlossen] = await Promise.all([
    prisma.project.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: [{ module: { order: 'asc' } }, { order: 'asc' }],
      select: {
        slug: true,
        title: true,
        brief: true,
        module: {
          select: {
            title: true,
            order: true,
            lessons: { where: { status: 'PUBLISHED' }, select: { id: true } },
          },
        },
        submissions: { where: { userId }, select: { status: true }, take: 1 },
      },
    }),
    prisma.lessonProgress.findMany({
      where: { userId, state: 'COMPLETED' },
      select: { lessonId: true },
    }),
  ]);
  const fertig = new Set(abgeschlossen.map((eintrag) => eintrag.lessonId));

  const eintraege = projekte.map((projekt) => {
    const status = projekt.submissions[0]?.status;
    const lektionen = projekt.module?.lessons ?? [];
    const zustand: LernZustand =
      status === 'SUBMITTED' ? 'fertig' : status === undefined ? 'offen' : 'begonnen';
    return {
      slug: projekt.slug,
      titel: projekt.title,
      von: absenderVon(projekt.slug),
      kurz:
        LEHRPLAN.projekte.find((eintrag) => eintrag.slug === projekt.slug)?.kurz ?? projekt.brief,
      modul: projekt.module ? { titel: projekt.module.title, order: projekt.module.order } : null,
      zustand,
      bekannt: lektionen.filter((lektion) => fertig.has(lektion.id)).length,
      gesamt: Math.max(1, lektionen.length),
    };
  });
  const passend = passenderAuftrag(eintraege);

  return eintraege.map(({ bekannt: _bekannt, gesamt: _gesamt, ...eintrag }) => ({
    ...eintrag,
    empfohlen: eintrag.slug === passend,
  }));
}

/** Das nächste Projekt, das noch offen ist: erst die späteren, dann die früheren. */
export async function naechstesProjekt(
  userId: string,
  slug: string,
): Promise<{ slug: string; titel: string } | null> {
  const projekte = await ladeProjekte(userId);
  const stelle = projekte.findIndex((projekt) => projekt.slug === slug);
  const reihe = [...projekte.slice(stelle + 1), ...projekte.slice(0, Math.max(0, stelle))];
  const naechstes = reihe.find((projekt) => projekt.zustand !== 'fertig');
  return naechstes ? { slug: naechstes.slug, titel: naechstes.titel } : null;
}
