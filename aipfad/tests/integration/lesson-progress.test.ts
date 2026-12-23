import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import { startLesson, checkLessonCompletion } from '@/server/services/lesson-service';
import { getNextStep } from '@/server/services/path-service';
import { submitAttempt } from '@/server/services/exercise-service';
import type { ExercisePayload } from '@/domain/content/exercise-payload';
import { musterloesung } from '../musterloesung';

/** Besteht die Aufgaben einer Lektion, auf Wunsch nur die ersten `anzahl`. */
async function besteheAufgaben(userId: string, lessonId: string, anzahl?: number): Promise<void> {
  const aufgaben = await prisma.exercise.findMany({
    where: { lessonId },
    orderBy: { order: 'asc' },
    ...(anzahl === undefined ? {} : { take: anzahl }),
  });
  for (const aufgabe of aufgaben) {
    await submitAttempt(userId, {
      exerciseSlug: aufgabe.slug,
      submission: musterloesung(aufgabe.payload as unknown as ExercisePayload),
      durationMs: 1000,
      isReview: false,
    });
  }
}

/**
 * Regressionstest für den Codex-Fund "Completed Lesson Regression" (PR #29):
 * `startLesson()` durfte eine bereits `COMPLETED` Lektion nicht mehr auf
 * `IN_PROGRESS` zurückstufen, nur weil sie erneut geöffnet wird.
 */
describe('Lektionsfortschritt bleibt beim erneuten Öffnen erhalten', () => {
  const email = 'lesson-progress@integrationtest.local';
  let userId: string;
  let lessonId: string;

  beforeEach(async () => {
    await prisma.user.deleteMany({ where: { email } });
    const user = await prisma.user.create({
      data: {
        email,
        name: 'Lektionstest',
        passwordHash: await hashPassword('ein-testpasswort-123'),
      },
    });
    userId = user.id;

    const lesson = await prisma.lesson.findUniqueOrThrow({ where: { slug: 'was-ist-aipfad' } });
    lessonId = lesson.id;
  });

  it('bleibt COMPLETED und behält completedAt, wenn eine abgeschlossene Lektion erneut geöffnet wird', async () => {
    await startLesson(userId, lessonId);

    await besteheAufgaben(userId, lessonId);
    const completion = await checkLessonCompletion(userId, lessonId);
    expect(completion.completed).toBe(true);

    const afterCompletion = await prisma.lessonProgress.findUniqueOrThrow({
      where: { userId_lessonId: { userId, lessonId } },
    });
    expect(afterCompletion.state).toBe('COMPLETED');
    expect(afterCompletion.completedAt).not.toBeNull();
    const completedAt = afterCompletion.completedAt;

    // Erneutes Öffnen (z. B. zum Nachschlagen) darf den Abschluss nicht zurücksetzen.
    await startLesson(userId, lessonId);

    const afterReopen = await prisma.lessonProgress.findUniqueOrThrow({
      where: { userId_lessonId: { userId, lessonId } },
    });
    expect(afterReopen.state).toBe('COMPLETED');
    expect(afterReopen.completedAt).toEqual(completedAt);

    const completionAfterReopen = await checkLessonCompletion(userId, lessonId);
    expect(completionAfterReopen.completed).toBe(true);
  });

  it('behält den Abschluss, wenn eine Lektion später mehr Aufgaben bekommt', async () => {
    // Der Stand von früher: abgeschlossen, als es erst eine Aufgabe gab.
    await prisma.lessonProgress.create({
      data: { userId, lessonId, state: 'COMPLETED', completedAt: new Date('2026-12-01') },
    });
    await besteheAufgaben(userId, lessonId, 1);

    const stand = await checkLessonCompletion(userId, lessonId);
    expect(stand).toMatchObject({
      completed: false,
      passedExercises: 1,
      frueherAbgeschlossen: true,
    });
    const zeile = await prisma.lessonProgress.findUniqueOrThrow({
      where: { userId_lessonId: { userId, lessonId } },
    });
    expect(zeile.state).toBe('COMPLETED');
    expect(zeile.completedAt).toEqual(new Date('2026-12-01'));

    // Wer die neuen Aufgaben auch besteht, sieht wieder den normalen Abschluss.
    await besteheAufgaben(userId, lessonId);
    expect(await checkLessonCompletion(userId, lessonId)).toMatchObject({
      completed: true,
      frueherAbgeschlossen: false,
    });
  });

  it('nennt eine nur begonnene Lektion nicht früher abgeschlossen', async () => {
    await startLesson(userId, lessonId);
    await besteheAufgaben(userId, lessonId, 1);
    expect(await checkLessonCompletion(userId, lessonId)).toMatchObject({
      completed: false,
      frueherAbgeschlossen: false,
    });
  });

  it('legt eine neue Lektion normal als IN_PROGRESS an', async () => {
    await startLesson(userId, lessonId);
    const progress = await prisma.lessonProgress.findUniqueOrThrow({
      where: { userId_lessonId: { userId, lessonId } },
    });
    expect(progress.state).toBe('IN_PROGRESS');
  });
});

/**
 * Regressionstest für den Codex-Fund "Make first-time lesson starts atomic"
 * (PR #29, exakter Head fdfa141): die Absicherung des Abschlusses hatte das
 * ursprüngliche `upsert` durch ein `findUnique` + `create` ersetzt. Zwei
 * gleichzeitige Aufrufe — zwei Tabs, überlappende Navigation — sahen dann
 * beide "keine Zeile vorhanden" und liefen beide ins `create`; der
 * Unique-Index auf (userId, lessonId) ließ einen davon mit P2002 scheitern
 * und die Seite mit 500 antworten.
 */
describe('Gleichzeitiges Öffnen derselben Lektion', () => {
  const email = 'lesson-progress-race@integrationtest.local';
  let userId: string;
  let lessonId: string;

  beforeEach(async () => {
    await prisma.user.deleteMany({ where: { email } });
    const user = await prisma.user.create({
      data: {
        email,
        name: 'Wettlauftest',
        passwordHash: await hashPassword('ein-testpasswort-123'),
      },
    });
    userId = user.id;
    const lesson = await prisma.lesson.findUniqueOrThrow({ where: { slug: 'was-ist-aipfad' } });
    lessonId = lesson.id;
  });

  it('legt bei parallelen Erstaufrufen genau eine Zeile an, ohne zu scheitern', async () => {
    // Mit der früheren Lesen-dann-Schreiben-Folge scheiterte hier mindestens
    // einer der Aufrufe an der Unique-Bedingung.
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => startLesson(userId, lessonId)),
    );

    const rejected = results.filter((r) => r.status === 'rejected');
    expect(rejected).toEqual([]);

    const rows = await prisma.lessonProgress.findMany({ where: { userId, lessonId } });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.state).toBe('IN_PROGRESS');
  });

  it('behält COMPLETED auch bei parallelen Aufrufen bei', async () => {
    await prisma.lessonProgress.create({
      data: { userId, lessonId, state: 'COMPLETED', completedAt: new Date() },
    });

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => startLesson(userId, lessonId)),
    );
    expect(results.filter((r) => r.status === 'rejected')).toEqual([]);

    const row = await prisma.lessonProgress.findUniqueOrThrow({
      where: { userId_lessonId: { userId, lessonId } },
    });
    expect(row.state).toBe('COMPLETED');
  });
});

/**
 * Regressionstests für zwei Codex-Funde auf PR #29 (Head f8931c9):
 *  - "Preserve the original lesson completion timestamp": Der
 *    Reflexionsschritt ruft `checkLessonCompletion()` bei jedem Aufruf erneut
 *    auf. Bei einer bereits abgeschlossenen Lektion ist die Bedingung
 *    weiterhin erfüllt, sodass der ursprüngliche Abschlusszeitpunkt jedes Mal
 *    durch den aktuellen ersetzt wurde.
 *  - "Resume an in-progress lesson at its saved step": `lastSection` wurde
 *    nirgends geschrieben, jede unterbrochene Lektion begann wieder bei
 *    Schritt 1.
 */
describe('Abschlusszeitpunkt und zuletzt geöffneter Schritt', () => {
  const email = 'lesson-progress-details@integrationtest.local';
  let userId: string;
  let lessonId: string;

  beforeEach(async () => {
    await prisma.user.deleteMany({ where: { email } });
    const user = await prisma.user.create({
      data: {
        email,
        name: 'Detailtest',
        passwordHash: await hashPassword('ein-testpasswort-123'),
      },
    });
    userId = user.id;
    const lesson = await prisma.lesson.findUniqueOrThrow({ where: { slug: 'was-ist-aipfad' } });
    lessonId = lesson.id;
  });

  it('behält den ursprünglichen Abschlusszeitpunkt bei erneuter Prüfung', async () => {
    await startLesson(userId, lessonId);
    await besteheAufgaben(userId, lessonId);

    await checkLessonCompletion(userId, lessonId);
    const ersterAbschluss = await prisma.lessonProgress.findUniqueOrThrow({
      where: { userId_lessonId: { userId, lessonId } },
    });
    expect(ersterAbschluss.completedAt).not.toBeNull();

    // Erneutes Öffnen des Reflexionsschritts ruft die Prüfung wieder auf.
    await new Promise((resolve) => setTimeout(resolve, 25));
    await checkLessonCompletion(userId, lessonId);

    const nachErneuterPruefung = await prisma.lessonProgress.findUniqueOrThrow({
      where: { userId_lessonId: { userId, lessonId } },
    });
    expect(nachErneuterPruefung.completedAt).toEqual(ersterAbschluss.completedAt);
  });

  it('merkt sich den zuletzt geöffneten Schritt', async () => {
    await startLesson(userId, lessonId, 1);
    await startLesson(userId, lessonId, 3);

    const fortschritt = await prisma.lessonProgress.findUniqueOrThrow({
      where: { userId_lessonId: { userId, lessonId } },
    });
    expect(fortschritt.lastSection).toBe('3');
  });

  it('rührt den gemerkten Schritt einer abgeschlossenen Lektion nicht an', async () => {
    await startLesson(userId, lessonId, 2);
    await prisma.lessonProgress.update({
      where: { userId_lessonId: { userId, lessonId } },
      data: { state: 'COMPLETED', completedAt: new Date() },
    });

    await startLesson(userId, lessonId, 1);

    const fortschritt = await prisma.lessonProgress.findUniqueOrThrow({
      where: { userId_lessonId: { userId, lessonId } },
    });
    expect(fortschritt.state).toBe('COMPLETED');
    expect(fortschritt.lastSection).toBe('2');
  });
});

/**
 * Regressionstests für zwei Codex-Funde auf PR #29 (Head 627e23a):
 * Zurückgezogene Inhalte dürfen den Lernpfad nicht blockieren.
 *  - "Exclude unpublished exercises from due reviews": Eine eingeplante,
 *    inzwischen auf DRAFT gesetzte Aufgabe ließ `getNextStep()` dauerhaft auf
 *    das Wiederholungscenter zeigen, das sie gar nicht mehr anzeigen kann.
 *  - "Skip unpublished lessons when resuming progress": Eine begonnene,
 *    inzwischen zurückgezogene Lektion führte über "Weiterlernen" auf 404.
 */
describe('Zurückgezogene Inhalte blockieren den Pfad nicht', () => {
  const email = 'unpublished-content@integrationtest.local';
  let userId: string;

  beforeEach(async () => {
    await prisma.user.deleteMany({ where: { email } });
    const user = await prisma.user.create({
      data: {
        email,
        name: 'Rückzugstest',
        passwordHash: await hashPassword('ein-testpasswort-123'),
      },
    });
    userId = user.id;
  });

  afterEach(async () => {
    // Inhalte sind geteilte Testdaten — der Ausgangszustand wird
    // wiederhergestellt, damit andere Tests nicht darauf stoßen.
    await prisma.exercise.updateMany({ data: { status: 'PUBLISHED' } });
    await prisma.lesson.updateMany({ data: { status: 'PUBLISHED' } });
  });

  it('zählt eine zurückgezogene Aufgabe nicht als fällige Wiederholung', async () => {
    const exercise = await prisma.exercise.findFirstOrThrow({
      where: { slug: 'was-ist-aipfad-single-choice' },
    });
    await prisma.reviewQueueItem.create({
      data: { userId, exerciseId: exercise.id, dueAt: new Date(Date.now() - 60_000) },
    });

    const mitVeroeffentlichter = await getNextStep(userId);
    expect(mitVeroeffentlichter.kind).toBe('review');

    await prisma.exercise.update({ where: { id: exercise.id }, data: { status: 'DRAFT' } });

    const nachRueckzug = await getNextStep(userId);
    expect(nachRueckzug.kind).not.toBe('review');
  });

  it('setzt eine zurückgezogene begonnene Lektion nicht fort', async () => {
    const lesson = await prisma.lesson.findUniqueOrThrow({ where: { slug: 'was-ist-aipfad' } });
    await startLesson(userId, lesson.id, 2);

    const vorRueckzug = await getNextStep(userId);
    expect(vorRueckzug.kind === 'lesson' && vorRueckzug.lessonSlug).toBe('was-ist-aipfad');

    await prisma.lesson.update({ where: { id: lesson.id }, data: { status: 'DRAFT' } });

    const nachRueckzug = await getNextStep(userId);
    // Es wird auf eine andere, weiterhin veröffentlichte Lektion verwiesen —
    // aber nicht mehr auf die zurückgezogene.
    expect(nachRueckzug.kind === 'lesson' && nachRueckzug.lessonSlug).not.toBe('was-ist-aipfad');
  });
});
