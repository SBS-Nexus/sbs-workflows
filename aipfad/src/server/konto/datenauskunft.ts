import 'server-only';
import { appendAuditEvent } from '@/server/audit/service';
import { prisma } from '@/server/db/prisma';
import {
  EXPORTFELDER,
  exportzeile,
  type PersonenbezogenesModell,
} from '@/server/konto/datenverzeichnis';

/**
 * Datenauskunft: alles, was AIPfad zu einer Person speichert (E04B/ENT-B04).
 *
 * `userId` kommt aus der Sitzung, nie aus einer Eingabe. Welche Modelle und
 * Spalten hineingehören, legt `datenverzeichnis.ts` fest.
 */

type Zeile = Record<string, unknown>;

interface Abschnitt {
  /** Schlüssel in der Exportdatei. */
  name: string;
  lade: (userId: string) => Promise<Zeile | Zeile[]>;
}

const aufgabe = { exercise: { select: { slug: true, title: true } } } as const;

export const ABSCHNITTE = {
  User: {
    name: 'konto',
    lade: async (userId) =>
      exportzeile(
        EXPORTFELDER.User,
        await prisma.user.findUniqueOrThrow({ where: { id: userId } }),
      ),
  },
  AuthSession: {
    name: 'sitzungen',
    lade: async (userId) => {
      const zeilen = await prisma.authSession.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      });
      return zeilen.map((z) => exportzeile(EXPORTFELDER.AuthSession, z));
    },
  },
  LearningPath: {
    name: 'lernpfade',
    lade: async (userId) => {
      const zeilen = await prisma.learningPath.findMany({
        where: { userId },
        include: { course: { select: { title: true } }, currentOf: { select: { id: true } } },
        orderBy: { createdAt: 'asc' },
      });
      return zeilen.map((z) => ({
        kurs: z.course.title,
        aktuell: z.currentOf.some((person) => person.id === userId),
        ...exportzeile(EXPORTFELDER.LearningPath, z),
      }));
    },
  },
  LessonProgress: {
    name: 'lektionen',
    lade: async (userId) => {
      const zeilen = await prisma.lessonProgress.findMany({
        where: { userId },
        include: { lesson: { select: { slug: true, title: true } } },
        orderBy: { startedAt: 'asc' },
      });
      return zeilen.map((z) => ({
        lektion: z.lesson.slug,
        titel: z.lesson.title,
        ...exportzeile(EXPORTFELDER.LessonProgress, z),
      }));
    },
  },
  Attempt: {
    name: 'versuche',
    lade: async (userId) => {
      const zeilen = await prisma.attempt.findMany({
        where: { userId },
        include: aufgabe,
        orderBy: { createdAt: 'asc' },
      });
      return zeilen.map((z) => ({
        aufgabe: z.exercise.slug,
        titel: z.exercise.title,
        ...exportzeile(EXPORTFELDER.Attempt, z),
      }));
    },
  },
  HintReveal: {
    name: 'hinweise',
    lade: async (userId) => {
      const zeilen = await prisma.hintReveal.findMany({
        where: { userId },
        include: aufgabe,
        orderBy: { revealedAt: 'asc' },
      });
      return zeilen.map((z) => ({
        aufgabe: z.exercise.slug,
        titel: z.exercise.title,
        ...exportzeile(EXPORTFELDER.HintReveal, z),
      }));
    },
  },
  ConceptMastery: {
    name: 'kompetenzstand',
    lade: async (userId) => {
      const zeilen = await prisma.conceptMastery.findMany({
        where: { userId },
        include: { concept: { select: { slug: true, name: true } } },
        orderBy: { updatedAt: 'asc' },
      });
      return zeilen.map((z) => ({
        konzept: z.concept.slug,
        name: z.concept.name,
        ...exportzeile(EXPORTFELDER.ConceptMastery, z),
      }));
    },
  },
  ReviewQueueItem: {
    name: 'wiederholungen',
    lade: async (userId) => {
      const zeilen = await prisma.reviewQueueItem.findMany({
        where: { userId },
        include: aufgabe,
        orderBy: { dueAt: 'asc' },
      });
      return zeilen.map((z) => ({
        aufgabe: z.exercise.slug,
        titel: z.exercise.title,
        ...exportzeile(EXPORTFELDER.ReviewQueueItem, z),
      }));
    },
  },
  LabAttempt: {
    name: 'labs',
    lade: async (userId) => {
      const zeilen = await prisma.labAttempt.findMany({
        where: { userId },
        include: { lab: { select: { slug: true, title: true } } },
        orderBy: { startedAt: 'asc' },
      });
      return zeilen.map((z) => ({
        lab: z.lab.slug,
        titel: z.lab.title,
        ...exportzeile(EXPORTFELDER.LabAttempt, z),
      }));
    },
  },
  LearningSession: {
    name: 'lernzeiten',
    lade: async (userId) => {
      const zeilen = await prisma.learningSession.findMany({
        where: { userId },
        orderBy: { startedAt: 'asc' },
      });
      return zeilen.map((z) => exportzeile(EXPORTFELDER.LearningSession, z));
    },
  },
  MilestoneAward: {
    name: 'meilensteine',
    lade: async (userId) => {
      const zeilen = await prisma.milestoneAward.findMany({
        where: { userId },
        orderBy: { awardedAt: 'asc' },
      });
      return zeilen.map((z) => exportzeile(EXPORTFELDER.MilestoneAward, z));
    },
  },
  AuditEvent: {
    name: 'protokoll',
    // Nicht über `readAuditEvents`: Dessen Obergrenze schnitte eine lange
    // Liste still ab, und eine Auskunft muss vollständig sein.
    lade: async (userId) => {
      const zeilen = await prisma.auditEvent.findMany({
        where: { actorUserId: userId },
        orderBy: { occurredAt: 'asc' },
      });
      return zeilen.map((z) => exportzeile(EXPORTFELDER.AuditEvent, z));
    },
  },
} as const satisfies Record<PersonenbezogenesModell, Abschnitt>;

export interface Datenauskunft {
  dateiname: string;
  inhalt: string;
}

/**
 * Stellt die Datei zusammen und hält den Vorgang im Protokoll fest. Scheitert
 * der Protokolleintrag, gibt es auch keine Datei.
 */
export async function erstelleDatenauskunft(
  userId: string,
  jetzt: Date = new Date(),
): Promise<Datenauskunft> {
  const abschnitte = await Promise.all(
    Object.values(ABSCHNITTE).map(async ({ name, lade }) => [name, await lade(userId)] as const),
  );

  await appendAuditEvent({
    action: 'PERSONAL_DATA_EXPORTED',
    actorUserId: userId,
    targetType: 'User',
    targetId: userId,
  });

  const datei = {
    format: 'aipfad-datenauskunft',
    version: 1,
    erstelltAm: jetzt,
    hinweis:
      'Diese Datei enthält die Daten, die AIPfad zu deinem Konto speichert. Passwort und Sitzungsschlüssel fehlen, weil sie geheim sind. Dein Lernpfade-Konto und die anderen Lernpfade speichern ihre Daten getrennt.',
    ...Object.fromEntries(abschnitte),
  };

  return {
    dateiname: `aipfad-daten-${jetzt.toISOString().slice(0, 10)}.json`,
    inhalt: JSON.stringify(datei, null, 2),
  };
}
