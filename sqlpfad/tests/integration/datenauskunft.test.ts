import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { Prisma } from '@/generated/prisma/client';
import { hashPassword } from '@/server/auth/password';
import { createSession } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { PERSONENBEZUG, type PersonenbezogenesModell } from '@/server/konto/datenverzeichnis';
import { ABSCHNITTE, erstelleDatenauskunft } from '@/server/konto/datenauskunft';
import { datenauskunftAction } from '@/server/actions/konto-actions';
import { __resetRateLimits } from '@/server/security/rate-limit';

/**
 * Datenauskunft gegen eine echte Datenbank. Nachgebildet sind nur die
 * Cookies; Sitzung und Zuordnung laufen echt.
 */

const { cookieSpeicher } = vi.hoisted(() => ({ cookieSpeicher: new Map<string, string>() }));

vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'user-agent': 'Testbrowser' }),
  cookies: async () => ({
    get: (name: string) =>
      cookieSpeicher.has(name) ? { name, value: cookieSpeicher.get(name) } : undefined,
    set: (name: string, wert: string) => void cookieSpeicher.set(name, wert),
    delete: (name: string) => void cookieSpeicher.delete(name),
  }),
}));

const DOMAIN = '@datenauskunft.integrationtest.local';
const ORGANISATION = 'datenauskunft-integrationstest';
const PERSONENBEZOGEN = (Object.keys(PERSONENBEZUG) as Prisma.ModelName[]).filter(
  (modell): modell is PersonenbezogenesModell => PERSONENBEZUG[modell] === 'PERSONENBEZOGEN',
);

/** Legt eine Person an, die in jedem personenbezogenen Modell eine Zeile hat. */
async function legePersonAn(name: string, organisationId: string): Promise<string> {
  const [kurs, lektion, aufgabe, konzept, schema, projekt, gruppe] = await Promise.all([
    prisma.course.findFirstOrThrow(),
    prisma.lesson.findFirstOrThrow(),
    prisma.exercise.findFirstOrThrow(),
    prisma.concept.findFirstOrThrow(),
    prisma.practiceSchema.findFirstOrThrow(),
    prisma.project.findFirstOrThrow(),
    prisma.cohort.findFirstOrThrow({ where: { organizationId: organisationId } }),
  ]);
  const email = `${name}${DOMAIN}`;
  const { id: userId } = await prisma.user.create({
    data: { email, name, passwordHash: await hashPassword('ein-sicheres-testpasswort-123') },
  });
  const pfad = await prisma.learningPath.create({ data: { userId, courseId: kurs.id } });
  await prisma.user.update({ where: { id: userId }, data: { currentPathId: pfad.id } });
  await prisma.sandbox.create({
    data: {
      userId,
      practiceSchemaId: schema.id,
      databaseName: `uebung_${name}_${Date.now()}`,
      schemaVersion: '1',
    },
  });
  await prisma.lessonProgress.create({ data: { userId, lessonId: lektion.id } });
  await prisma.attempt.create({
    data: {
      userId,
      exerciseId: aufgabe.id,
      submittedSql: `SELECT '${name}'`,
      result: 'PASSED',
    },
  });
  await prisma.conceptMastery.create({ data: { userId, conceptId: konzept.id } });
  await prisma.reviewQueueItem.create({
    data: { userId, exerciseId: aufgabe.id, dueAt: new Date() },
  });
  await prisma.projectSubmission.create({
    data: { userId, projectId: projekt.id, sql: `-- Projekt von ${name}` },
  });
  await prisma.learningSession.create({ data: { userId } });
  await prisma.milestoneAward.create({ data: { userId, key: 'test' } });
  await prisma.membership.create({ data: { userId, organizationId: organisationId } });
  await prisma.cohortMembership.create({ data: { userId, cohortId: gruppe.id } });
  await prisma.invitation.create({
    data: {
      organizationId: organisationId,
      email: email.toUpperCase(),
      tokenHash: `einladung-${name}-${Date.now()}`,
      expiresAt: new Date(Date.now() + 60_000),
    },
  });
  await prisma.auditEntry.create({
    data: { organizationId: organisationId, actorId: userId, action: 'test' },
  });
  return userId;
}

let ada: string;
let bob: string;

beforeEach(async () => {
  cookieSpeicher.clear();
  __resetRateLimits();
  const organisation = await prisma.organization.create({
    data: {
      slug: ORGANISATION,
      name: 'Testfirma',
      cohorts: { create: { slug: 'gruppe', name: 'Testgruppe' } },
    },
  });
  ada = await legePersonAn('ada', organisation.id);
  bob = await legePersonAn('bob', organisation.id);
});

afterEach(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  await prisma.organization.deleteMany({ where: { slug: ORGANISATION } });
});

describe('Datenauskunft', () => {
  it('enthält jedes personenbezogene Modell und sonst keines', async () => {
    await createSession(ada);
    const datei = JSON.parse((await erstelleDatenauskunft(ada)).inhalt) as Record<string, unknown>;

    const { format, version, erstelltAm, hinweis, ...abschnitte } = datei;
    expect({ format, version }).toEqual({ format: 'sqlpfad-datenauskunft', version: 1 });
    expect(erstelltAm).toBeTruthy();
    expect(hinweis).toBeTruthy();

    expect(Object.keys(PERSONENBEZUG).sort()).toEqual(Object.keys(Prisma.ModelName).sort());
    expect(Object.keys(abschnitte).sort()).toEqual(
      PERSONENBEZOGEN.map((modell) => ABSCHNITTE[modell].name).sort(),
    );
    // Die Person hat überall eine Zeile, also darf kein Abschnitt leer sein.
    for (const [name, inhalt] of Object.entries(abschnitte)) {
      expect(Array.isArray(inhalt) ? inhalt.length : 1, name).toBeGreaterThan(0);
    }
    expect(abschnitte.lernpfade).toMatchObject([{ aktuell: true }]);
    expect(abschnitte.einladungen).toMatchObject([{ organisation: 'Testfirma' }]);
  });

  it('enthält weder Geheimnisse noch Daten anderer Personen', async () => {
    await createSession(ada, { sid: 'sid-ada', idToken: 'eyJ.geheimes.idtoken' });
    const konto = await prisma.user.findUniqueOrThrow({
      where: { id: ada },
      include: { sessions: true },
    });
    const einladung = await prisma.invitation.findFirstOrThrow({
      where: { email: konto.email.toUpperCase() },
    });
    const { inhalt } = await erstelleDatenauskunft(ada);

    expect(inhalt).toContain("SELECT 'ada'");
    expect(inhalt).not.toContain("SELECT 'bob'");
    expect(inhalt).not.toContain('Projekt von bob');
    expect(inhalt).not.toContain(bob);
    const sitzung = konto.sessions[0]!;
    for (const geheimnis of [
      konto.passwordHash!,
      sitzung.tokenHash,
      sitzung.csrfSecret,
      sitzung.oidcIdToken!,
      einladung.tokenHash,
    ]) {
      expect(inhalt).not.toContain(geheimnis);
    }
  });

  it('gibt nur die Daten der angemeldeten Person heraus', async () => {
    await expect(datenauskunftAction()).rejects.toThrow('Nicht angemeldet');

    await createSession(ada);
    const ergebnis = await datenauskunftAction();
    expect(ergebnis).toMatchObject({
      ok: true,
      dateiname: expect.stringMatching(/^sqlpfad-daten-\d{4}-\d{2}-\d{2}\.json$/),
    });
    if (!ergebnis.ok) throw new Error(ergebnis.meldung);
    expect(JSON.parse(ergebnis.inhalt).konto.kontoId).toBe(ada);
  });
});
