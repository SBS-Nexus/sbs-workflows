import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { hashPassword } from '@/server/auth/password';
import {
  __hashTokenForTests,
  aktiveSitzungen,
  createSession,
  getCurrentUser,
  pruneExpiredSessions,
  requirePageUser,
  SESSION_COOKIE_NAME,
  SESSION_IDLE_IN_DAYS,
  sitzungAbgelaufen,
  UnauthorizedError,
} from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { ueberallAbmeldenAction } from '@/server/actions/auth-actions';

/**
 * Sitzungslebenszyklus gegen eine echte Datenbank: Leerlauf-Ablauf,
 * Übersicht der Geräte und „Überall abmelden“. Nachgebildet sind nur Cookies
 * und Weiterleitung.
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

vi.mock('next/navigation', () => ({
  redirect: (ziel: string) => {
    throw new Error(`WEITERLEITUNG ${ziel}`);
  },
}));

const DOMAIN = '@sitzungen.integrationtest.local';
const TAG = 24 * 60 * 60 * 1000;
const RUHE = SESSION_IDLE_IN_DAYS * TAG;

let ada: string;
let bob: string;

async function legePersonAn(name: string): Promise<string> {
  const { id } = await prisma.user.create({
    data: { email: `${name}${DOMAIN}`, name, passwordHash: await hashPassword('x'.repeat(16)) },
  });
  return id;
}

/** Meldet die Person an und gibt die Zeile der neuen Sitzung zurück. */
async function anmelden(userId: string): Promise<string> {
  await createSession(userId);
  const token = cookieSpeicher.get(SESSION_COOKIE_NAME)!;
  const zeile = await prisma.authSession.findUniqueOrThrow({
    where: { tokenHash: __hashTokenForTests(token) },
  });
  return zeile.id;
}

async function ruhtSeit(sitzungId: string, millisekunden: number): Promise<void> {
  await prisma.authSession.update({
    where: { id: sitzungId },
    data: { lastSeenAt: new Date(Date.now() - millisekunden) },
  });
}

beforeEach(async () => {
  cookieSpeicher.clear();
  ada = await legePersonAn('ada');
  bob = await legePersonAn('bob');
});

afterEach(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
});

describe('Leerlauf-Ablauf', () => {
  it('beendet eine Sitzung nach sieben Tagen ohne Nutzung', async () => {
    const sitzung = await anmelden(ada);
    await ruhtSeit(sitzung, RUHE + 60_000);

    expect(await getCurrentUser()).toBeNull();
    expect(await prisma.authSession.count({ where: { id: sitzung } })).toBe(0);
  });

  it('lässt eine kürzer ruhende Sitzung gelten und schreibt die Nutzung fort', async () => {
    const sitzung = await anmelden(ada);
    await ruhtSeit(sitzung, RUHE - 60 * 60 * 1000);

    expect((await getCurrentUser())?.id).toBe(ada);
    const zeile = await prisma.authSession.findUniqueOrThrow({ where: { id: sitzung } });
    expect(Date.now() - zeile.lastSeenAt.getTime()).toBeLessThan(60_000);
  });

  it('kennt beide Grenzen: feste Laufzeit und Leerlauf', () => {
    const jetzt = Date.now();
    const frisch = { expiresAt: new Date(jetzt + TAG), lastSeenAt: new Date(jetzt) };
    expect(sitzungAbgelaufen(frisch, jetzt)).toBe(false);
    expect(sitzungAbgelaufen({ ...frisch, expiresAt: new Date(jetzt - 1) }, jetzt)).toBe(true);
    expect(sitzungAbgelaufen({ ...frisch, lastSeenAt: new Date(jetzt - RUHE - 1) }, jetzt)).toBe(
      true,
    );
  });

  it('leitet Seiten mit überholtem Cookie zur Anmeldung, statt zu werfen', async () => {
    // Das Cookie überlebt die Sitzung. Würfe die Seite, landete jede solche
    // Rückkehr als Serverfehler im Fehlerbericht.
    const sitzung = await anmelden(ada);
    await ruhtSeit(sitzung, RUHE + 60_000);

    await expect(requirePageUser()).rejects.toThrow('WEITERLEITUNG /anmelden');
  });

  it('räumt ruhende und abgelaufene Sitzungen ab, aktive nicht', async () => {
    const aktiv = await anmelden(ada);
    const ruhend = await anmelden(ada);
    const abgelaufen = await anmelden(bob);
    await ruhtSeit(ruhend, RUHE + 60_000);
    await prisma.authSession.update({
      where: { id: abgelaufen },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    expect(await pruneExpiredSessions()).toBeGreaterThanOrEqual(2);
    const uebrig = await prisma.authSession.findMany({
      where: { id: { in: [aktiv, ruhend, abgelaufen] } },
      select: { id: true },
    });
    expect(uebrig.map((zeile) => zeile.id)).toEqual([aktiv]);
  });
});

describe('Cookies der Anmeldung', () => {
  it('setzt nur das Sitzungscookie, kein Double-Submit-Cookie mehr', async () => {
    await anmelden(ada);
    expect([...cookieSpeicher.keys()]).toEqual([SESSION_COOKIE_NAME]);
  });
});

describe('Angemeldete Geräte und überall abmelden', () => {
  it('zeigt nur gültige Sitzungen der Person und markiert die aktuelle', async () => {
    const ruhend = await anmelden(ada);
    await ruhtSeit(ruhend, RUHE + 60_000);
    const anderes = await anmelden(ada);
    await ruhtSeit(anderes, 60 * 60 * 1000);
    await anmelden(bob);
    const diese = await anmelden(ada);

    const liste = await aktiveSitzungen(ada);
    expect(liste.map((sitzung) => sitzung.id)).toEqual([diese, anderes]);
    expect(liste.map((sitzung) => sitzung.aktuell)).toEqual([true, false]);
    expect(liste[0]).toMatchObject({ userAgent: 'Testbrowser' });
    expect(Object.keys(liste[0]!)).not.toContain('tokenHash');
  });

  it('beendet jede Sitzung der Person, auch die aktuelle, und keine fremde', async () => {
    await anmelden(ada);
    await anmelden(ada);
    await anmelden(bob);
    await anmelden(ada);

    await expect(ueberallAbmeldenAction()).rejects.toThrow('WEITERLEITUNG /');
    expect(await prisma.authSession.count({ where: { userId: ada } })).toBe(0);
    expect(await prisma.authSession.count({ where: { userId: bob } })).toBe(1);
    expect(cookieSpeicher.has(SESSION_COOKIE_NAME)).toBe(false);
  });

  it('verlangt eine Anmeldung', async () => {
    await expect(ueberallAbmeldenAction()).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
