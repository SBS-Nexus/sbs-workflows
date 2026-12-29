import 'server-only';
import { prisma } from '@/server/db/prisma';
import {
  EXPORTFELDER,
  exportzeile,
  type PersonenbezogenesModell,
} from '@/server/konto/datenverzeichnis';

/**
 * Datenauskunft: alles, was SQLPfad zu einer Person speichert.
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
const organisation = { organization: { select: { name: true } } } as const;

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
  Sandbox: {
    name: 'uebungsdatenbanken',
    lade: async (userId) => {
      const zeilen = await prisma.sandbox.findMany({
        where: { userId },
        include: { practiceSchema: { select: { slug: true, title: true } } },
        orderBy: { createdAt: 'asc' },
      });
      return zeilen.map((z) => ({
        schema: z.practiceSchema.slug,
        titel: z.practiceSchema.title,
        ...exportzeile(EXPORTFELDER.Sandbox, z),
      }));
    },
  },
  LearningPath: {
    name: 'lernpfade',
    lade: async (userId) => {
      const zeilen = await prisma.learningPath.findMany({
        where: { userId },
        include: { course: { select: { title: true } }, usedByUser: { select: { id: true } } },
        orderBy: { createdAt: 'asc' },
      });
      return zeilen.map((z) => ({
        kurs: z.course.title,
        aktuell: z.usedByUser.some((person) => person.id === userId),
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
        orderBy: { updatedAt: 'asc' },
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
  ConceptMastery: {
    name: 'kompetenzstand',
    lade: async (userId) => {
      const zeilen = await prisma.conceptMastery.findMany({
        where: { userId },
        include: { concept: { select: { slug: true, title: true } } },
        orderBy: { updatedAt: 'asc' },
      });
      return zeilen.map((z) => ({
        konzept: z.concept.slug,
        titel: z.concept.title,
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
  ProjectSubmission: {
    name: 'projekte',
    lade: async (userId) => {
      const zeilen = await prisma.projectSubmission.findMany({
        where: { userId },
        include: { project: { select: { slug: true, title: true } } },
        orderBy: { createdAt: 'asc' },
      });
      return zeilen.map((z) => ({
        projekt: z.project.slug,
        titel: z.project.title,
        ...exportzeile(EXPORTFELDER.ProjectSubmission, z),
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
  Membership: {
    name: 'mitgliedschaften',
    lade: async (userId) => {
      const zeilen = await prisma.membership.findMany({
        where: { userId },
        include: organisation,
        orderBy: { createdAt: 'asc' },
      });
      return zeilen.map((z) => ({
        organisation: z.organization.name,
        ...exportzeile(EXPORTFELDER.Membership, z),
      }));
    },
  },
  CohortMembership: {
    name: 'gruppen',
    lade: async (userId) => {
      const zeilen = await prisma.cohortMembership.findMany({
        where: { userId },
        include: { cohort: { select: { name: true } } },
        orderBy: { createdAt: 'asc' },
      });
      return zeilen.map((z) => ({
        gruppe: z.cohort.name,
        ...exportzeile(EXPORTFELDER.CohortMembership, z),
      }));
    },
  },
  Invitation: {
    name: 'einladungen',
    // Einladungen hängen an der Adresse, nicht am Konto.
    lade: async (userId) => {
      const { email } = await prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { email: true },
      });
      const zeilen = await prisma.invitation.findMany({
        where: { email: { equals: email, mode: 'insensitive' } },
        include: organisation,
        orderBy: { createdAt: 'asc' },
      });
      return zeilen.map((z) => ({
        organisation: z.organization.name,
        ...exportzeile(EXPORTFELDER.Invitation, z),
      }));
    },
  },
  AuditEntry: {
    name: 'protokoll',
    lade: async (userId) => {
      const zeilen = await prisma.auditEntry.findMany({
        where: { actorId: userId },
        include: organisation,
        orderBy: { createdAt: 'asc' },
      });
      return zeilen.map((z) => ({
        organisation: z.organization?.name ?? null,
        ...exportzeile(EXPORTFELDER.AuditEntry, z),
      }));
    },
  },
} as const satisfies Record<PersonenbezogenesModell, Abschnitt>;

export interface Datenauskunft {
  dateiname: string;
  inhalt: string;
}

export async function erstelleDatenauskunft(
  userId: string,
  jetzt: Date = new Date(),
): Promise<Datenauskunft> {
  const abschnitte = await Promise.all(
    Object.values(ABSCHNITTE).map(async ({ name, lade }) => [name, await lade(userId)] as const),
  );

  const datei = {
    format: 'sqlpfad-datenauskunft',
    version: 1,
    erstelltAm: jetzt,
    hinweis:
      'Diese Datei enthält die Daten, die SQLPfad zu deinem Konto speichert. Passwort und Sitzungsschlüssel fehlen, weil sie geheim sind. Die Inhalte deiner Übungsdatenbank sind erfundene Beispieldaten und nicht enthalten. Dein Lernpfade-Konto und die anderen Lernpfade speichern ihre Daten getrennt.',
    ...Object.fromEntries(abschnitte),
  };

  return {
    dateiname: `sqlpfad-daten-${jetzt.toISOString().slice(0, 10)}.json`,
    inhalt: JSON.stringify(datei, null, 2),
  };
}
