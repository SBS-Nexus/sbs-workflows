import 'server-only';
import { prisma } from '@/server/db/prisma';
import { istSqlRunnerVerfuegbar } from '@/server/env';
import { ausDatenmodellArt } from '@/domain/aufgabe/art';
import { fasseLektionZusammen, type AufgabenStand } from '@/domain/aufgabe/abschluss';
import { amErgebnisPruefbar } from '@/domain/aufgabe/ausfuehrung';

/**
 * Wo eine Person in einer Lektion steht – für die Zählung im Kopf und den
 * Abschluss im Rückblick.
 *
 * Gezählt wird nach derselben Regel wie beim Abschluss
 * (`src/domain/aufgabe/abschluss.ts`): Was sich unter den gegebenen
 * Bedingungen beurteilen lässt, zählt; was nur den Übungsserver bräuchte,
 * nicht. Eine Zählung, die nie voll werden kann, sähe aus wie ein eigenes
 * Versäumnis.
 */
export interface Lektionsstand {
  geloest: number;
  gesamt: number;
  /** Einmal abgeschlossen bleibt abgeschlossen – siehe pruefeLektionsAbschluss. */
  abgeschlossen: boolean;
  /** Aufgaben, deren letzter Versuch gelöst war – für die Marke an der Karte. */
  geloesteAufgaben: string[];
  /** Die nächste Lektion im Kurs, oder null nach der letzten. */
  naechste: {
    slug: string;
    titel: string;
    minuten: number;
    modul: { slug: string; titel: string; order: number };
  } | null;
  /** Am Ende eines Moduls: das Projekt, das genau dieses Modul braucht. */
  projekt: { slug: string; titel: string } | null;
  /** Abgeschlossene Lektionen des Moduls, zu dem diese Lektion gehört. */
  modul: { fertig: number; gesamt: number };
}

export type AufgabenStandMitSlug = AufgabenStand & { slug: string };

/** Die Aufgaben einer Lektion mit dem letzten eigenen Ergebnis. */
export async function ladeAufgabenstaende(
  userId: string,
  lektionId: string,
): Promise<AufgabenStandMitSlug[]> {
  const aufgaben = await prisma.exercise.findMany({
    where: { lessonId: lektionId, status: 'PUBLISHED' },
    orderBy: { order: 'asc' },
    select: {
      slug: true,
      type: true,
      allowedStatementClasses: true,
      expectedResultset: true,
      attempts: {
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { result: true },
      },
    },
  });

  const staende: AufgabenStandMitSlug[] = [];
  for (const aufgabe of aufgaben) {
    const art = ausDatenmodellArt(aufgabe.type);
    if (!art) continue;
    staende.push({
      slug: aufgabe.slug,
      art,
      letztesErgebnis: aufgabe.attempts[0]?.result as AufgabenStand['letztesErgebnis'],
      amErgebnisPruefbar: amErgebnisPruefbar({
        art,
        erlaubteKlassen: aufgabe.allowedStatementClasses,
        hatErwartetesErgebnis: aufgabe.expectedResultset !== null,
      }),
    });
  }
  return staende;
}

export async function ladeLektionsstand(userId: string, lektionId: string): Promise<Lektionsstand> {
  const [staende, fertige, lektionen, projekt] = await Promise.all([
    ladeAufgabenstaende(userId, lektionId),
    prisma.lessonProgress.findMany({
      where: { userId, state: 'COMPLETED' },
      select: { lessonId: true },
    }),
    // Kursreihenfolge: Modul, dann Lektion – dieselbe Ordnung wie /lernen.
    prisma.lesson.findMany({
      where: { status: 'PUBLISHED', module: { status: 'PUBLISHED' } },
      orderBy: [{ module: { order: 'asc' } }, { order: 'asc' }],
      select: {
        id: true,
        slug: true,
        title: true,
        estimatedMinutes: true,
        module: { select: { slug: true, title: true, order: true } },
      },
    }),
    prisma.project.findFirst({
      where: { status: 'PUBLISHED', module: { lessons: { some: { id: lektionId } } } },
      orderBy: { order: 'asc' },
      select: { slug: true, title: true },
    }),
  ]);

  const { geloest, gesamt } = fasseLektionZusammen(staende, {
    uebungsserver: istSqlRunnerVerfuegbar(),
  });
  const abgeschlossene = new Set(fertige.map((eintrag) => eintrag.lessonId));
  const position = lektionen.findIndex((lektion) => lektion.id === lektionId);
  const naechste = position >= 0 ? lektionen[position + 1] : undefined;
  const imModul = lektionen.filter(
    (lektion) => lektion.module.slug === lektionen[position]?.module.slug,
  );

  return {
    geloest,
    gesamt,
    abgeschlossen: abgeschlossene.has(lektionId),
    geloesteAufgaben: staende
      .filter((stand) => stand.letztesErgebnis === 'PASSED')
      .map((stand) => stand.slug),
    naechste: naechste
      ? {
          slug: naechste.slug,
          titel: naechste.title,
          minuten: naechste.estimatedMinutes,
          modul: {
            slug: naechste.module.slug,
            titel: naechste.module.title,
            order: naechste.module.order,
          },
        }
      : null,
    projekt:
      projekt && naechste?.module.slug !== lektionen[position]?.module.slug
        ? { slug: projekt.slug, titel: projekt.title }
        : null,
    modul: {
      fertig: imModul.filter((lektion) => abgeschlossene.has(lektion.id)).length,
      gesamt: imModul.length,
    },
  };
}
