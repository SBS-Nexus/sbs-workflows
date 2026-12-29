import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { hashPassword } from '@/server/auth/password';
import { createSession } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { __resetRateLimits, RATE_LIMITS } from '@/server/security/rate-limit';
import { deleteAccountAction } from '@/server/actions/account-actions';

/**
 * Kontolöschung gegen eine echte Datenbank.
 *
 * Nachgebildet sind nur Cookies, Weiterleitung und die Schalter der Umgebung.
 * Sitzung, Passwortprüfung und die Prüfung der frischen Anmeldung beim
 * gemeinsamen Konto laufen echt: Sie sind die Grenze, um die es geht.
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
}));

vi.mock('next/cache', () => ({ revalidatePath: () => undefined }));

vi.mock('@/server/env', async (original) => {
  const echt = await original<typeof import('@/server/env')>();
  return { ...echt, getEnv: () => ({ ...echt.getEnv(), ...schalter }) };
});

const DOMAIN = '@konto-loeschen.integrationtest.local';
const PASSWORT = 'ein-sicheres-testpasswort-123';

/** ID-Token mit Anmeldezeit. Gelesen wird nur der Inhalt, deshalb ohne Signatur. */
function idToken(vorMinuten: number): string {
  const authTime = Math.floor(Date.now() / 1000) - vorMinuten * 60;
  const teil = (wert: object) => Buffer.from(JSON.stringify(wert)).toString('base64url');
  return `${teil({ alg: 'none' })}.${teil({ auth_time: authTime })}.x`;
}

function formular(felder: Record<string, string>): FormData {
  const daten = new FormData();
  for (const [name, wert] of Object.entries(felder)) daten.set(name, wert);
  return daten;
}

let ada: string;
let bob: string;

async function legePersonAn(name: string, passwort: string | null): Promise<string> {
  const { id } = await prisma.user.create({
    data: {
      email: `${name}${DOMAIN}`,
      name,
      passwordHash: passwort ? await hashPassword(passwort) : null,
      onboardingCompleted: true,
    },
  });
  await prisma.learningSession.create({ data: { userId: id } });
  return id;
}

beforeEach(async () => {
  cookieSpeicher.clear();
  __resetRateLimits();
  for (const name of Object.keys(schalter)) delete schalter[name];
  ada = await legePersonAn('ada', PASSWORT);
  bob = await legePersonAn('bob', PASSWORT);
});

afterEach(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
});

const eingabe = { confirmation: 'LÖSCHEN', passwort: PASSWORT };

async function erwarteNichtGeloescht(
  meldung: RegExp,
  felder: Record<string, string> = eingabe,
): Promise<void> {
  const ergebnis = await deleteAccountAction({ ok: false }, formular(felder));
  expect(ergebnis.ok).toBe(false);
  expect(ergebnis.error).toMatch(meldung);
  expect(await prisma.user.count({ where: { id: ada } })).toBe(1);
}

describe('Kontolöschung', () => {
  it('löscht mit Wort und richtigem Passwort alles der Person, nichts von anderen', async () => {
    await createSession(ada);
    await createSession(bob);
    cookieSpeicher.clear();
    await createSession(ada);

    await expect(deleteAccountAction({ ok: false }, formular(eingabe))).rejects.toThrow(
      'WEITERLEITUNG /?geloescht=1',
    );

    expect(await prisma.user.count({ where: { id: ada } })).toBe(0);
    expect(await prisma.authSession.count({ where: { userId: ada } })).toBe(0);
    expect(await prisma.learningSession.count({ where: { userId: ada } })).toBe(0);
    expect(cookieSpeicher.size).toBe(0);

    expect(await prisma.user.count({ where: { id: bob } })).toBe(1);
    expect(await prisma.authSession.count({ where: { userId: bob } })).toBe(1);
    expect(await prisma.learningSession.count({ where: { userId: bob } })).toBe(1);
  });

  it('verlangt das Wort und das richtige Passwort', async () => {
    await createSession(ada);
    await erwarteNichtGeloescht(/genau das Wort LÖSCHEN/, { ...eingabe, confirmation: 'ja' });
    await erwarteNichtGeloescht(/Passwort stimmt nicht/, { ...eingabe, passwort: 'falsch' });
    await erwarteNichtGeloescht(/Passwort stimmt nicht/, { confirmation: 'LÖSCHEN' });
  });

  it('verlangt mit dem gemeinsamen Konto eine frische Anmeldung, nicht das Passwort', async () => {
    schalter.FEATURE_ZENTRALE_ANMELDUNG = 'an';

    // Das Passwort zählt hier nicht, auch wenn es stimmt.
    await createSession(ada);
    await erwarteNichtGeloescht(/zuerst mit deinem Lernpfade-Konto/);
    await createSession(ada, { sid: 'alt', idToken: idToken(11) });
    await erwarteNichtGeloescht(/zuerst mit deinem Lernpfade-Konto/);

    await createSession(ada, { sid: 'frisch', idToken: idToken(1) });
    await expect(
      deleteAccountAction({ ok: false }, formular({ confirmation: 'löschen ' })),
    ).rejects.toThrow('WEITERLEITUNG /?geloescht=1');
    expect(await prisma.user.count({ where: { id: ada } })).toBe(0);
  });

  it('verlangt auch ohne Schalter eine frische Anmeldung, wenn das Konto kein Passwort hat', async () => {
    const ohne = await legePersonAn('ohne-passwort', null);
    await createSession(ohne, { sid: 'alt', idToken: idToken(30) });
    const ergebnis = await deleteAccountAction(
      { ok: false },
      formular({ confirmation: 'LÖSCHEN' }),
    );
    expect(ergebnis.error).toMatch(/zuerst mit deinem Lernpfade-Konto/);
    expect(await prisma.user.count({ where: { id: ohne } })).toBe(1);
  });

  it('bremst nach zu vielen Versuchen, auch mit richtigem Passwort', async () => {
    await createSession(ada);
    for (let i = 0; i < RATE_LIMITS.kontoLoeschen.limit; i += 1) {
      await erwarteNichtGeloescht(/Passwort stimmt nicht/, { ...eingabe, passwort: 'falsch' });
    }
    await erwarteNichtGeloescht(/Zu viele Versuche/);
  });
});
