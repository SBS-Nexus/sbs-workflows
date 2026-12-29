import 'server-only';
import { BETRIEBS_AUFTRAEGE, type BetriebsAuftrag } from '@/content/betrieb-projekte';
import { passenderAuftrag } from '@/lib/betrieb';
import type { LernZustand } from '@/lib/learning-stage';
import { prisma } from '@/server/db/prisma';
import { listProjects, type ProjectListItem } from './project-service';

/**
 * Projekte aus dem Betrieb, mit dem Stand einer Person.
 *
 * Nichts ist gesperrt. Der Dienst sagt nur, welches Projekt jetzt passt: ein
 * begonnenes, sonst das, für dessen Modul schon am meisten gelernt ist.
 */
export interface BetriebsProjekt {
  slug: string;
  titel: string;
  von: BetriebsAuftrag['von'];
  kurz: string;
  zustand: LernZustand;
  /** Stand oder Umfang in Worten. */
  angabe: string;
  empfohlen: boolean;
}

function zustandVon(status: string): LernZustand {
  if (status === 'ACCEPTED') return 'fertig';
  return status === 'NOT_STARTED' ? 'offen' : 'begonnen';
}

function angabeVon(projekt: ProjectListItem, modul: string | undefined): string {
  if (projekt.status === 'ACCEPTED') return 'Abgenommen';
  if (projekt.status === 'SUBMITTED') return 'Es fehlt nur noch deine Reflexion';
  if (projekt.status !== 'NOT_STARTED') {
    return `${projekt.milestonesDone} von ${projekt.milestoneCount} Meilensteinen`;
  }
  const dauer = `etwa ${projekt.estimatedMinutes} Minuten`;
  return modul ? `Braucht: ${modul} · ${dauer}` : dauer;
}

export async function listBetriebsProjekte(userId: string): Promise<BetriebsProjekt[]> {
  const [projekte, module, abgeschlossen] = await Promise.all([
    listProjects(userId),
    prisma.courseModule.findMany({
      where: { slug: { in: BETRIEBS_AUFTRAEGE.map((auftrag) => auftrag.modul) } },
      select: {
        slug: true,
        title: true,
        lessons: { where: { status: 'PUBLISHED' }, select: { id: true } },
      },
    }),
    prisma.lessonProgress.findMany({
      where: { userId, state: 'COMPLETED' },
      select: { lessonId: true },
    }),
  ]);
  const fertig = new Set(abgeschlossen.map((eintrag) => eintrag.lessonId));

  const eintraege = BETRIEBS_AUFTRAEGE.flatMap((auftrag) => {
    const projekt = projekte.find((eintrag) => eintrag.slug === auftrag.slug);
    return projekt
      ? [{ auftrag, projekt, modul: module.find((mod) => mod.slug === auftrag.modul) }]
      : [];
  });
  const passend = passenderAuftrag(
    eintraege.map(({ projekt, modul }) => ({
      slug: projekt.slug,
      zustand: zustandVon(projekt.status),
      bekannt: modul?.lessons.filter((lektion) => fertig.has(lektion.id)).length ?? 0,
      gesamt: Math.max(1, modul?.lessons.length ?? 0),
    })),
  );

  return eintraege.map(({ auftrag, projekt, modul }) => ({
    slug: projekt.slug,
    titel: projekt.title,
    von: auftrag.von,
    kurz: auftrag.kurz,
    zustand: zustandVon(projekt.status),
    angabe: angabeVon(projekt, modul?.title),
    empfohlen: projekt.slug === passend,
  }));
}

/** Das nächste Projekt, das noch offen ist: erst die späteren, dann die früheren. */
export async function naechstesProjekt(
  userId: string,
  slug: string,
): Promise<{ slug: string; title: string } | null> {
  const projekte = await listProjects(userId);
  const stelle = projekte.findIndex((projekt) => projekt.slug === slug);
  const reihe = [...projekte.slice(stelle + 1), ...projekte.slice(0, Math.max(0, stelle))];
  const naechstes = reihe.find((projekt) => projekt.status !== 'ACCEPTED');
  return naechstes ? { slug: naechstes.slug, title: naechstes.title } : null;
}
