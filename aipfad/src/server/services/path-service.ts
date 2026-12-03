import 'server-only';
import { prisma } from '@/server/db/prisma';
import { bandZuPunktzahl, pfadBegruendung } from '@/domain/placement/placement';
import { pfadModulSlugs, type Lernziel } from '@/domain/path/lernziel';
import { veroeffentlichteAufgabe, veroeffentlichteLektion } from '@/server/content/publication';
import type { LearningPathModel } from '@/generated/prisma/models';

/**
 * Pfad-Dienst: verwaltet den individuellen Lernpfad (`LearningPath`, mit
 * Begründungstext — pythonpfad/docs/LERNMODELL.md §7 "Pfadaufbau") und bestimmt den
 * nächsten sinnvollen Schritt. Priorität: fällige Wiederholungen → begonnene
 * Lektion → nächste offene Lektion → alles erledigt.
 *
 * Diese Ausbaustufe hat genau einen Kurs. Welche Module der Pfad enthält,
 * bestimmt das Lernziel der Person (`domain/path/lernziel.ts`); innerhalb
 * dieser Module wird nie eine Lektion übersprungen. Das Ziel wird bei jedem
 * Aufruf frisch gelesen, nicht aus `LearningPath.lessonSlugs`: So gilt ein
 * geändertes Ziel sofort, und neue Lektionen erscheinen ohne Umbau des
 * gespeicherten Pfads.
 */

export type NextStep =
  | { kind: 'review'; reviewCount: number }
  | { kind: 'lesson'; lessonSlug: string; lessonTitle: string; step: number }
  | { kind: 'all-done' };

export async function getNextStep(userId: string): Promise<NextStep> {
  // Nur Wiederholungen zu weiterhin veröffentlichten Aufgaben zählen. Wird
  // eine eingeplante Aufgabe redaktionell auf DRAFT zurückgesetzt, wies
  // `getNextStep()` sonst dauerhaft auf das Wiederholungscenter, das die
  // Aufgabe gar nicht mehr anzeigen kann — eine Sackgasse, aus der der
  // Lernpfad nicht mehr herausfand (Codex-Review auf PR #29).
  const reviewCount = await prisma.reviewQueueItem.count({
    where: {
      userId,
      completedAt: null,
      dueAt: { lte: new Date() },
      exercise: veroeffentlichteAufgabe,
    },
  });
  if (reviewCount > 0) return { kind: 'review', reviewCount };

  // Ebenso nur Lektionen, die es noch gibt: Eine begonnene Lektion, die
  // inzwischen auf DRAFT steht, führte über "Weiterlernen" auf eine
  // 404-Seite (Codex-Review auf PR #29).
  const inProgress = await prisma.lessonProgress.findFirst({
    where: { userId, state: 'IN_PROGRESS', lesson: { is: veroeffentlichteLektion } },
    include: { lesson: true },
    orderBy: { updatedAt: 'desc' },
  });
  if (inProgress) {
    // Der zuletzt geöffnete Schritt, damit eine unterbrochene Lektion dort
    // weitergeht, wo sie verlassen wurde (Codex-Review auf PR #29). Steht
    // nichts Verwertbares darin, beginnt sie regulär bei Schritt 1.
    const gespeicherterSchritt = Number.parseInt(inProgress.lastSection, 10);
    return {
      kind: 'lesson',
      lessonSlug: inProgress.lesson.slug,
      lessonTitle: inProgress.lesson.title,
      step:
        Number.isInteger(gespeicherterSchritt) && gespeicherterSchritt > 0
          ? gespeicherterSchritt
          : 1,
    };
  }

  const completed = await prisma.lessonProgress.findMany({
    where: { userId, state: 'COMPLETED' },
    select: { lessonId: true },
  });
  const completedIds = completed.map((l) => l.lessonId);

  const { slugs } = await pfadModuleFuer(userId);
  const nextLesson = await prisma.lesson.findFirst({
    where: {
      AND: [veroeffentlichteLektion, { module: { is: { slug: { in: slugs } } } }],
      id: { notIn: completedIds },
    },
    orderBy: [{ module: { order: 'asc' } }, { order: 'asc' }],
  });
  if (nextLesson) {
    return { kind: 'lesson', lessonSlug: nextLesson.slug, lessonTitle: nextLesson.title, step: 1 };
  }

  return { kind: 'all-done' };
}

/**
 * Liefert den bestehenden Pfad der Person oder legt einen neuen an — alle
 * veröffentlichten Lektionen des (einzigen) Kurses, in Reihenfolge.
 */
export async function getOrCreatePath(userId: string): Promise<LearningPathModel> {
  const existing = await prisma.learningPath.findFirst({ where: { userId } });
  if (existing) return existing;

  const course = await prisma.course.findFirst({
    where: { status: 'PUBLISHED' },
    include: {
      modules: {
        where: { status: 'PUBLISHED' },
        orderBy: { order: 'asc' },
        include: { lessons: { where: { status: 'PUBLISHED' }, orderBy: { order: 'asc' } } },
      },
    },
  });

  if (!course) {
    throw new Error('Kein veröffentlichter Kurs vorhanden — wurde die Datenbank geseedet?');
  }

  const { learningGoal } = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { learningGoal: true },
  });
  const lessonSlugs = pfadLektionen(course.modules, learningGoal);

  const path = await prisma.learningPath.create({
    data: {
      userId,
      courseId: course.id,
      title: course.title,
      lessonSlugs,
      // Derselbe Text wie beim Abschluss des Onboardings — zwei Fassungen
      // desselben Satzes liefen auseinander.
      rationale: pfadBegruendung(null, learningGoal),
    },
  });

  await prisma.user.update({ where: { id: userId }, data: { currentPathId: path.id } });

  return path;
}

/** Lektionen des Pfads in Reihenfolge, als Momentaufnahme für `LearningPath`. */
export function pfadLektionen(
  module: readonly { slug: string; lessons: readonly { slug: string }[] }[],
  ziel: Lernziel,
): string[] {
  const imPfad = pfadModulSlugs(
    ziel,
    module.map((m) => m.slug),
  );
  return module
    .filter((m) => imPfad.includes(m.slug))
    .flatMap((m) => m.lessons.map((lesson) => lesson.slug));
}

/**
 * Lernziel der Person, die Module ihres Pfads in Kursreihenfolge und die
 * Punktzahl der Einstufung (für die Begründung auf der Pfadseite).
 */
export async function pfadModuleFuer(
  userId: string,
): Promise<{ ziel: Lernziel; slugs: string[]; punktzahl: number | null }> {
  const { learningGoal, placementScore } = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { learningGoal: true, placementScore: true },
  });
  const veroeffentlicht = await prisma.courseModule.findMany({
    where: { status: 'PUBLISHED', course: { status: 'PUBLISHED' } },
    orderBy: { order: 'asc' },
    select: { slug: true },
  });
  return {
    ziel: learningGoal,
    punktzahl: placementScore,
    slugs: pfadModulSlugs(
      learningGoal,
      veroeffentlicht.map((m) => m.slug),
    ),
  };
}

/**
 * Ändert das Lernziel. Der gespeicherte Pfad bekommt dieselbe Begründung
 * und Lektionsliste wie bei einem neuen Onboarding mit diesem Ziel; der
 * Fortschritt bleibt unberührt.
 */
export async function setzeLernziel(userId: string, ziel: Lernziel): Promise<void> {
  const course = await prisma.course.findFirst({
    where: { status: 'PUBLISHED' },
    include: {
      modules: {
        where: { status: 'PUBLISHED' },
        orderBy: { order: 'asc' },
        include: { lessons: { where: { status: 'PUBLISHED' }, orderBy: { order: 'asc' } } },
      },
    },
  });
  const user = await prisma.user.update({
    where: { id: userId },
    data: { learningGoal: ziel },
    select: { placementScore: true },
  });
  if (!course) return;
  const band = user.placementScore === null ? null : bandZuPunktzahl(user.placementScore);
  await prisma.learningPath.updateMany({
    where: { userId },
    data: {
      lessonSlugs: pfadLektionen(course.modules, ziel),
      rationale: pfadBegruendung(band, ziel),
    },
  });
}
