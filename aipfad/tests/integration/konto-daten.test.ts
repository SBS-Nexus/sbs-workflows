import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { Prisma } from '@/generated/prisma/client';
import { hashPassword } from '@/server/auth/password';
import { createSession } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { PERSONENBEZUG, type PersonenbezogenesModell } from '@/server/konto/datenverzeichnis';
import { ABSCHNITTE, erstelleDatenauskunft } from '@/server/konto/datenauskunft';
import { datenauskunftAction, loescheKontoAction } from '@/server/actions/konto-actions';

/**
 * Datenauskunft (E04B) und Kontolöschung (E04C) gegen eine echte Datenbank.
 *
 * Nachgebildet sind nur Cookies und Weiterleitung. Sitzung, Passwortprüfung und
 * die Prüfung der frischen Anmeldung laufen echt: Sie sind die Grenze.
 */

const { cookieSpeicher, schalter } = vi.hoisted(() => ({
  cookieSpeicher: new Map<string, string>(),
  schalter: {} as Record<string, string>,
}));

vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'user-agent': 'Testbrowser' }),
  cookies: async () => ({
    get: (name: string) =>
      cookieSpeicher.has(name) ? { name, value: cookieSpeicher.get(name) } : undefined,
    set: (name: string, wert: string) => void cookieSpeicher.set(name, wert),
    delete: (name: string) => void cookieSpeicher.delete(name),
  }),
}));

vi.mock('next/navigation', () => ({
  redirect: (ziel: string) => {
    throw new Error(`WEITERLEITUNG ${ziel}`);
  },
  // Wie bei Next.js: Steuersignale (hier die nachgebildete Weiterleitung)
  // gehen weiter, alles andere nicht (E06, `server/observability/aktion.ts`).
  unstable_rethrow: (fehler: unknown) => {
    if (fehler instanceof Error && fehler.message.startsWith('WEITERLEITUNG ')) throw fehler;
  },
}));

vi.mock('@/server/env', async (original) => {
  const echt = await original<typeof import('@/server/env')>();
  return { getEnv: () => ({ ...echt.getEnv(), ...schalter }) };
});

const DOMAIN = '@konto-daten.integrationtest.local';
const PASSWORT = 'ein-sicheres-testpasswort-123';
const PERSONENBEZOGEN = (Object.keys(PERSONENBEZUG) as Prisma.ModelName[]).filter(
  (modell): modell is PersonenbezogenesModell => PERSONENBEZUG[modell] === 'PERSONENBEZOGEN',
);

/** ID-Token mit Anmeldezeit. Gelesen wird nur der Inhalt, deshalb ohne Signatur. */
function idToken(vorMinuten: number): string {
  const authTime = Math.floor(Date.now() / 1000) - vorMinuten * 60;
  const teil = (wert: object) => Buffer.from(JSON.stringify(wert)).toString('base64url');
  return `${teil({ alg: 'none' })}.${teil({ auth_time: authTime })}.x`;
}

/** Legt eine Person an, die in jedem personenbezogenen Modell eine Zeile hat. */
async function legePersonAn(name: string): Promise<string> {
  const [kurs, lektion, aufgabe, konzept, lab] = await Promise.all([
    prisma.course.findFirstOrThrow(),
    prisma.lesson.findFirstOrThrow(),
    prisma.exercise.findFirstOrThrow(),
    prisma.concept.findFirstOrThrow(),
    prisma.lab.findFirstOrThrow(),
  ]);
  const { id: userId } = await prisma.user.create({
    data: { email: `${name}${DOMAIN}`, name, passwordHash: await hashPassword(PASSWORT) },
  });
  const pfad = await prisma.learningPath.create({
    data: { userId, courseId: kurs.id, title: 'Pfad', lessonSlugs: [lektion.slug], rationale: '' },
  });
  await prisma.user.update({ where: { id: userId }, data: { currentPathId: pfad.id } });
  await prisma.lessonProgress.create({ data: { userId, lessonId: lektion.id } });
  await prisma.attempt.create({
    data: {
      userId,
      exerciseId: aufgabe.id,
      submittedAnswer: { text: `Antwort von ${name}` },
      result: 'PASSED',
    },
  });
  await prisma.hintReveal.create({ data: { userId, exerciseId: aufgabe.id, level: 1 } });
  await prisma.conceptMastery.create({ data: { userId, conceptId: konzept.id } });
  await prisma.reviewQueueItem.create({
    data: { userId, exerciseId: aufgabe.id, dueAt: new Date() },
  });
  await prisma.labAttempt.create({ data: { userId, labId: lab.id, result: {} } });
  await prisma.learningSession.create({ data: { userId } });
  await prisma.milestoneAward.create({ data: { userId, key: 'test' } });
  await prisma.auditEvent.create({
    data: { action: 'PERSONAL_DATA_EXPORTED', actorUserId: userId, targetType: 'User' },
  });
  return userId;
}

/** Zeilen einer Person je Modell. Jedes nutzereigene Modell hat `userId`. */
async function zeilenVon(userId: string): Promise<Record<string, number>> {
  const anzahl: Record<string, number> = {};
  for (const modell of PERSONENBEZOGEN) {
    const tabelle = prisma[(modell[0]!.toLowerCase() + modell.slice(1)) as 'user'] as unknown as {
      count: (abfrage: object) => Promise<number>;
    };
    const spalte = { User: 'id', AuditEvent: 'actorUserId' }[modell as string] ?? 'userId';
    anzahl[modell] = await tabelle.count({ where: { [spalte]: userId } });
  }
  return anzahl;
}

function formular(felder: Record<string, string>): FormData {
  const daten = new FormData();
  for (const [name, wert] of Object.entries(felder)) daten.set(name, wert);
  return daten;
}

let ada: string;
let bob: string;

beforeEach(async () => {
  cookieSpeicher.clear();
  for (const name of Object.keys(schalter)) delete schalter[name];
  schalter.FEATURE_KONTO_LOESCHEN = 'an';
  ada = await legePersonAn('ada');
  bob = await legePersonAn('bob');
});

afterEach(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  await prisma.auditEvent.deleteMany({ where: { actorUserId: { in: [ada, bob] } } });
});

describe('Datenauskunft', () => {
  it('enthält jedes personenbezogene Modell und sonst keines', async () => {
    await createSession(ada);
    const datei = JSON.parse((await erstelleDatenauskunft(ada)).inhalt) as Record<string, unknown>;

    const { format, version, erstelltAm, hinweis, ...abschnitte } = datei;
    expect({ format, version }).toEqual({ format: 'aipfad-datenauskunft', version: 1 });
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
    expect(abschnitte.lernpfade).toMatchObject([{ titel: 'Pfad', aktuell: true }]);
  });

  it('enthält weder Geheimnisse noch Daten anderer Personen', async () => {
    await createSession(ada, { sid: 'sid-ada', idToken: idToken(0) });
    const konto = await prisma.user.findUniqueOrThrow({
      where: { id: ada },
      include: { sessions: true },
    });
    const { inhalt } = await erstelleDatenauskunft(ada);

    expect(inhalt).toContain('Antwort von ada');
    expect(inhalt).not.toContain('Antwort von bob');
    expect(inhalt).not.toContain(bob);
    const sitzung = konto.sessions[0]!;
    for (const geheimnis of [
      konto.passwordHash!,
      sitzung.tokenHash,
      sitzung.csrfSecret,
      sitzung.oidcIdToken!,
    ]) {
      expect(inhalt).not.toContain(geheimnis);
    }
  });

  it('gibt nur die Daten der angemeldeten Person heraus und protokolliert das', async () => {
    await expect(datenauskunftAction()).rejects.toThrow('Nicht angemeldet');

    await createSession(ada);
    const ergebnis = await datenauskunftAction();
    expect(ergebnis).toMatchObject({
      ok: true,
      dateiname: expect.stringMatching(/^aipfad-daten-\d{4}-\d{2}-\d{2}\.json$/),
    });
    expect(
      await prisma.auditEvent.count({
        where: { action: 'PERSONAL_DATA_EXPORTED', actorUserId: ada, targetId: ada },
      }),
    ).toBe(1);
  });
});

describe('Kontolöschung', () => {
  const eingabe = { bestaetigung: 'löschen', passwort: PASSWORT };

  async function erwarteNichtGeloescht(meldung: RegExp, felder = eingabe): Promise<void> {
    const ergebnis = await loescheKontoAction({}, formular(felder));
    expect(ergebnis.meldung).toMatch(meldung);
    expect(await prisma.user.count({ where: { id: ada } })).toBe(1);
    expect(
      await prisma.auditEvent.count({ where: { action: 'ACCOUNT_DELETED', actorUserId: ada } }),
    ).toBe(0);
  }

  it('entfernt alle Zeilen der Person und behält nur das Protokoll', async () => {
    const bobVorher = await zeilenVon(bob);
    await createSession(ada);
    expect(Object.values(await zeilenVon(ada)).every((anzahl) => anzahl > 0)).toBe(true);

    await expect(loescheKontoAction({}, formular(eingabe))).rejects.toThrow(
      'WEITERLEITUNG /konto-geloescht',
    );

    const { AuditEvent, ...nutzereigen } = await zeilenVon(ada);
    expect(Object.values(nutzereigen).every((anzahl) => anzahl === 0)).toBe(true);
    expect(AuditEvent).toBe(2);
    expect(
      await prisma.auditEvent.findFirst({ where: { action: 'ACCOUNT_DELETED', actorUserId: ada } }),
    ).toMatchObject({ targetType: 'User', targetId: ada, organizationId: null, metadata: {} });

    expect(cookieSpeicher.size).toBe(0);
    expect(await zeilenVon(bob)).toEqual(bobVorher);
  });

  it('verlangt das Wort und das richtige Passwort', async () => {
    await createSession(ada);
    await erwarteNichtGeloescht(/Tippe zur Bestätigung/, { ...eingabe, bestaetigung: 'ja' });
    await erwarteNichtGeloescht(/Passwort stimmt nicht/, { ...eingabe, passwort: 'falsch' });
  });

  it('verlangt mit dem gemeinsamen Konto eine frische Anmeldung', async () => {
    schalter.FEATURE_ZENTRALE_ANMELDUNG = 'an';

    // Das Passwort zählt hier nicht, auch wenn es stimmt.
    await createSession(ada);
    await erwarteNichtGeloescht(/Bestätigung ist abgelaufen/);
    await createSession(ada, { sid: 'alt', idToken: idToken(11) });
    await erwarteNichtGeloescht(/Bestätigung ist abgelaufen/);

    await createSession(ada, { sid: 'frisch', idToken: idToken(1) });
    await expect(loescheKontoAction({}, formular({ bestaetigung: 'Löschen ' }))).rejects.toThrow(
      'WEITERLEITUNG /konto-geloescht',
    );
    expect(await prisma.user.count({ where: { id: ada } })).toBe(0);
  });

  it('löscht nichts, solange der Schalter aus ist', async () => {
    schalter.FEATURE_KONTO_LOESCHEN = 'aus';
    await createSession(ada);
    await erwarteNichtGeloescht(/gerade nicht möglich/);
  });
});
