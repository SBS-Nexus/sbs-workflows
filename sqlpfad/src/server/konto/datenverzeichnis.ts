import type { Prisma } from '@/generated/prisma/client';

/**
 * Verzeichnis der gespeicherten Daten nach Personenbezug, Grundlage der
 * Datenauskunft. Dieselbe Bauweise wie in AIPfad (E04B).
 *
 * Beide Verzeichnisse sind über die Typen des Datenmodells vollständig. Ein
 * neues Modell oder eine neue Spalte ohne Eintrag scheitert beim Typecheck.
 */
export type Personenbezug = 'PERSONENBEZOGEN' | 'ANONYM' | 'BETRIEBLICH_OHNE_PERSONENBEZUG';

export const PERSONENBEZUG = {
  User: 'PERSONENBEZOGEN',
  AuthSession: 'PERSONENBEZOGEN',
  Sandbox: 'PERSONENBEZOGEN',
  LearningPath: 'PERSONENBEZOGEN',
  LessonProgress: 'PERSONENBEZOGEN',
  Attempt: 'PERSONENBEZOGEN',
  ConceptMastery: 'PERSONENBEZOGEN',
  ReviewQueueItem: 'PERSONENBEZOGEN',
  ProjectSubmission: 'PERSONENBEZOGEN',
  LearningSession: 'PERSONENBEZOGEN',
  MilestoneAward: 'PERSONENBEZOGEN',
  // Organisationen und Kohorten haben keine Oberfläche, in diese vier Tabellen
  // schreibt heute nichts (README, Abschnitt 15). Sie gehören trotzdem hinein,
  // solange es sie gibt.
  Membership: 'PERSONENBEZOGEN',
  CohortMembership: 'PERSONENBEZOGEN',
  Invitation: 'PERSONENBEZOGEN',
  AuditEntry: 'PERSONENBEZOGEN',

  // Ohne Bezug zum Konto erhoben.
  AnalyticsEvent: 'ANONYM',

  Organization: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Cohort: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  PracticeSchema: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Course: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  CourseModule: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Lesson: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Concept: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  LessonConcept: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Exercise: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  ExerciseConcept: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Project: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
} as const satisfies Record<Prisma.ModelName, Personenbezug>;

export type PersonenbezogenesModell = {
  [M in Prisma.ModelName]: (typeof PERSONENBEZUG)[M] extends 'PERSONENBEZOGEN' ? M : never;
}[Prisma.ModelName];

/**
 * Spalte → Name in der Exportdatei. `null` heißt: nicht in der Datei. Das gilt
 * für Geheimnisse, interne Zeilenkennungen und Verweise, die stattdessen mit
 * Titel erscheinen.
 */
export type Feldplan<Feld extends string> = Readonly<Record<Feld, string | null>>;

export const EXPORTFELDER = {
  User: {
    id: 'kontoId',
    email: 'email',
    name: 'name',
    passwordHash: null, // Geheimnis
    authSubject: 'kennungLernpfadeKonto',
    authLinkedAt: 'mitLernpfadeKontoVerbundenAm',
    kontoEntferntAm: null, // nur gesetzt, wenn das Konto gelöscht ist; dann kann niemand exportieren
    role: 'rolle',
    locale: 'sprache',
    timezone: 'zeitzone',
    onboardingCompleted: 'einstiegAbgeschlossen',
    experience: 'erfahrung',
    learningGoal: 'lernziel',
    dailyTimeBudget: 'minutenProTag',
    pace: 'tempo',
    currentPathId: null, // steht als `aktuell` am Lernpfad
    placementCompleted: 'einstufungAbgeschlossen',
    placementScore: 'einstufungErgebnis',
    reduceMotion: 'wenigerBewegung',
    theme: 'farbschema',
    createdAt: 'erstelltAm',
    updatedAt: 'geaendertAm',
  },
  AuthSession: {
    id: null,
    userId: null,
    tokenHash: null, // Geheimnis
    csrfSecret: null, // Geheimnis
    userAgent: 'browserkennung',
    expiresAt: 'gueltigBis',
    createdAt: 'angemeldetAm',
    lastSeenAt: 'zuletztAktivAm',
    oidcSid: 'kennungSitzungLernpfadeKonto',
    oidcIdToken: null, // Geheimnis
  },
  Sandbox: {
    id: null,
    userId: null,
    practiceSchemaId: null, // als Titel
    databaseName: 'datenbankname',
    schemaVersion: 'schemaVersion',
    state: 'zustand',
    stateReason: 'zustandsgrund',
    createdAt: 'erstelltAm',
    lastUsedAt: 'zuletztBenutztAm',
    lastResetAt: 'zuletztZurueckgesetztAm',
    expiresAt: 'verfaelltAm',
  },
  LearningPath: {
    id: null,
    userId: null,
    courseId: null, // als Titel
    order: 'reihenfolge',
    createdAt: 'erstelltAm',
    updatedAt: 'geaendertAm',
  },
  LessonProgress: {
    id: null,
    userId: null,
    lessonId: null, // als Titel
    state: 'status',
    startedAt: 'begonnenAm',
    completedAt: 'abgeschlossenAm',
    updatedAt: 'geaendertAm',
  },
  Attempt: {
    id: null,
    userId: null,
    exerciseId: null, // als Titel
    submittedSql: 'abfrage',
    result: 'ergebnis',
    errorType: 'fehlerart',
    errorNumber: 'fehlernummer',
    errorSignature: 'fehlersignatur',
    returnedRows: 'zeilen',
    hintsUsed: 'hinweiseGenutzt',
    durationMs: 'dauerMs',
    executionMs: 'ausfuehrungMs',
    confidenceBefore: 'sicherheitVorher',
    confidenceAfter: 'sicherheitNachher',
    isReview: 'wiederholung',
    createdAt: 'zeitpunkt',
  },
  ConceptMastery: {
    id: null,
    userId: null,
    conceptId: null, // als Titel
    masteryScore: 'wert',
    stability: 'stabilitaet',
    difficulty: 'schwierigkeit',
    repetitions: 'wiederholungen',
    lastPracticedAt: 'zuletztGeuebtAm',
    nextReviewAt: 'naechsteWiederholungAm',
    successfulRetrievals: 'erfolgreicheAbrufe',
    failedRetrievals: 'fehlgeschlageneAbrufe',
    transferSuccesses: 'erfolgreicheUebertragungen',
    algorithmVersion: 'algorithmusVersion',
    updatedAt: 'geaendertAm',
  },
  ReviewQueueItem: {
    id: null,
    userId: null,
    exerciseId: null, // als Titel
    dueAt: 'faelligAm',
    completedAt: 'erledigtAm',
    createdAt: 'geplantAm',
  },
  ProjectSubmission: {
    id: null,
    userId: null,
    projectId: null, // als Titel
    sql: 'abfrage',
    notes: 'notizen',
    status: 'status',
    submittedAt: 'eingereichtAm',
    updatedAt: 'geaendertAm',
    createdAt: 'begonnenAm',
  },
  LearningSession: {
    id: null,
    userId: null,
    startedAt: 'begonnenAm',
    lastActiveAt: 'letzteAktivitaetAm',
    endedAt: 'beendetAm',
    activeMinutes: 'aktiveMinuten',
  },
  MilestoneAward: {
    id: null,
    userId: null,
    key: 'meilenstein',
    awardedAt: 'erreichtAm',
  },
  Membership: {
    id: null,
    organizationId: null, // als Name
    userId: null,
    role: 'rolle',
    createdAt: 'seit',
  },
  CohortMembership: {
    id: null,
    cohortId: null, // als Name
    userId: null,
    shareProgress: 'fortschrittTeilen',
    createdAt: 'seit',
  },
  Invitation: {
    id: null,
    organizationId: null, // als Name
    email: 'email',
    role: 'rolle',
    tokenHash: null, // Geheimnis
    expiresAt: 'gueltigBis',
    acceptedAt: 'angenommenAm',
    createdAt: 'erstelltAm',
  },
  AuditEntry: {
    id: null,
    organizationId: null, // als Name
    actorId: null, // die Person selbst
    action: 'vorgang',
    target: 'ziel',
    detail: 'angaben',
    createdAt: 'zeitpunkt',
  },
} as const satisfies {
  [M in PersonenbezogenesModell]: Feldplan<Spalten[M]>;
};

/** Spalten je personenbezogenem Modell, aus dem generierten Datenmodell. */
interface Spalten {
  User: Prisma.UserScalarFieldEnum;
  AuthSession: Prisma.AuthSessionScalarFieldEnum;
  Sandbox: Prisma.SandboxScalarFieldEnum;
  LearningPath: Prisma.LearningPathScalarFieldEnum;
  LessonProgress: Prisma.LessonProgressScalarFieldEnum;
  Attempt: Prisma.AttemptScalarFieldEnum;
  ConceptMastery: Prisma.ConceptMasteryScalarFieldEnum;
  ReviewQueueItem: Prisma.ReviewQueueItemScalarFieldEnum;
  ProjectSubmission: Prisma.ProjectSubmissionScalarFieldEnum;
  LearningSession: Prisma.LearningSessionScalarFieldEnum;
  MilestoneAward: Prisma.MilestoneAwardScalarFieldEnum;
  Membership: Prisma.MembershipScalarFieldEnum;
  CohortMembership: Prisma.CohortMembershipScalarFieldEnum;
  Invitation: Prisma.InvitationScalarFieldEnum;
  AuditEntry: Prisma.AuditEntryScalarFieldEnum;
}

/** Überträgt nur die Spalten, die der Plan für die Datei vorsieht. */
export function exportzeile<Plan extends Feldplan<string>>(
  plan: Plan,
  zeile: Readonly<Record<keyof Plan, unknown>>,
): Record<string, unknown> {
  const ausgabe: Record<string, unknown> = {};
  for (const feld of Object.keys(plan) as Array<keyof Plan>) {
    const name = plan[feld];
    if (typeof name === 'string') ausgabe[name] = zeile[feld];
  }
  return ausgabe;
}
