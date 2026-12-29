import type { Prisma } from '@/generated/prisma/client';

/**
 * Verzeichnis der gespeicherten Daten nach Personenbezug (E04B/ENT-B04).
 *
 * Grundlage des Selbstexports. Es richtet sich bewusst nicht nach den
 * Fremdschlüsseln: `AuditEvent` hat keinen auf `User` und nennt trotzdem die
 * Person.
 *
 * Beide Verzeichnisse sind über die Typen des Datenmodells vollständig. Ein
 * neues Modell oder eine neue Spalte ohne Eintrag scheitert beim Typecheck.
 */
export type Personenbezug = 'PERSONENBEZOGEN' | 'ANONYM' | 'BETRIEBLICH_OHNE_PERSONENBEZUG';

export const PERSONENBEZUG = {
  User: 'PERSONENBEZOGEN',
  AuthSession: 'PERSONENBEZOGEN',
  LearningPath: 'PERSONENBEZOGEN',
  LessonProgress: 'PERSONENBEZOGEN',
  Attempt: 'PERSONENBEZOGEN',
  HintReveal: 'PERSONENBEZOGEN',
  ConceptMastery: 'PERSONENBEZOGEN',
  ReviewQueueItem: 'PERSONENBEZOGEN',
  LabAttempt: 'PERSONENBEZOGEN',
  LearningSession: 'PERSONENBEZOGEN',
  MilestoneAward: 'PERSONENBEZOGEN',
  AuditEvent: 'PERSONENBEZOGEN',

  // Ohne Bezug zum Konto erhoben. Eine Zuordnung über zeitliche Nähe wäre
  // genau die Verknüpfung, die das Modell vermeidet.
  AnalyticsEvent: 'ANONYM',

  // Nur ein Digest des Grenzenschlüssels, der mit dem Zeitfenster verfällt
  // (docs/SECURITY.md).
  RateLimitBucket: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Course: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  CourseModule: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Lesson: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  LessonConcept: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Concept: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Exercise: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  ExerciseConcept: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
  Lab: 'BETRIEBLICH_OHNE_PERSONENBEZUG',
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
    selfAssessment: 'selbsteinschaetzung',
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
  LearningPath: {
    id: null,
    userId: null,
    courseId: null, // als Titel
    title: 'titel',
    lessonSlugs: 'lektionen',
    rationale: 'begruendung',
    createdAt: 'erstelltAm',
    updatedAt: 'geaendertAm',
  },
  LessonProgress: {
    id: null,
    userId: null,
    lessonId: null, // als Titel
    state: 'status',
    lastSection: 'letzterAbschnitt',
    completedAt: 'abgeschlossenAm',
    startedAt: 'begonnenAm',
    updatedAt: 'geaendertAm',
  },
  Attempt: {
    id: null,
    userId: null,
    exerciseId: null, // als Titel
    submittedAnswer: 'antwort',
    result: 'ergebnis',
    errorType: 'fehlerart',
    hintsUsed: 'hinweiseGenutzt',
    durationMs: 'dauerMs',
    confidenceBefore: 'sicherheitVorher',
    confidenceAfter: 'sicherheitNachher',
    isReview: 'wiederholung',
    createdAt: 'zeitpunkt',
  },
  HintReveal: {
    id: null,
    userId: null,
    exerciseId: null, // als Titel
    level: 'stufe',
    revealedAt: 'zeitpunkt',
  },
  ConceptMastery: {
    id: null,
    userId: null,
    conceptId: null, // als Name
    masteryScore: 'wert',
    stability: 'stabilitaet',
    difficulty: 'schwierigkeit',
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
    repetition: 'durchgang',
    reason: 'begruendung',
    completedAt: 'erledigtAm',
    createdAt: 'geplantAm',
  },
  LabAttempt: {
    id: null,
    userId: null,
    labId: null, // als Titel
    result: 'ergebnis',
    completed: 'abgeschlossen',
    startedAt: 'begonnenAm',
    completedAt: 'abgeschlossenAm',
  },
  LearningSession: {
    id: null,
    userId: null,
    startedAt: 'begonnenAm',
    lastActivityAt: 'letzteAktivitaetAm',
    endedAt: 'beendetAm',
    activitiesCompleted: 'erledigteAktivitaeten',
    activeMinutes: 'aktiveMinuten',
  },
  MilestoneAward: {
    id: null,
    userId: null,
    key: 'meilenstein',
    awardedAt: 'erreichtAm',
  },
  AuditEvent: {
    id: null,
    action: 'vorgang',
    actorUserId: null, // die Person selbst
    organizationId: 'organisation',
    targetType: 'zielart',
    targetId: 'ziel',
    metadata: 'angaben',
    occurredAt: 'zeitpunkt',
  },
} as const satisfies {
  [M in PersonenbezogenesModell]: Feldplan<Spalten[M]>;
};

/** Spalten je personenbezogenem Modell, aus dem generierten Datenmodell. */
interface Spalten {
  User: Prisma.UserScalarFieldEnum;
  AuthSession: Prisma.AuthSessionScalarFieldEnum;
  LearningPath: Prisma.LearningPathScalarFieldEnum;
  LessonProgress: Prisma.LessonProgressScalarFieldEnum;
  Attempt: Prisma.AttemptScalarFieldEnum;
  HintReveal: Prisma.HintRevealScalarFieldEnum;
  ConceptMastery: Prisma.ConceptMasteryScalarFieldEnum;
  ReviewQueueItem: Prisma.ReviewQueueItemScalarFieldEnum;
  LabAttempt: Prisma.LabAttemptScalarFieldEnum;
  LearningSession: Prisma.LearningSessionScalarFieldEnum;
  MilestoneAward: Prisma.MilestoneAwardScalarFieldEnum;
  AuditEvent: Prisma.AuditEventScalarFieldEnum;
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
