import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, test } from 'node:test';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import { PROTOKOLL_BLEIBT_TAGE, protokollGrenze, protokollLauf, starteProtokollLauf } from './protokollfrist.ts';

/**
 * Frist des Prüfprotokolls ohne Datenbank: Abfrage, Fehlerverhalten, Start
 * und die Zusage in den Texten. Gegen Postgres prüft
 * `protokollfrist.integration.test.ts`.
 */

let zeilen: string[] = [];
const original = { info: console.info, error: console.error };

beforeEach(() => {
  zeilen = [];
  const merken = (zeile: unknown) => {
    if (typeof zeile === 'string' && zeile.startsWith('{')) zeilen.push(zeile);
  };
  console.info = merken;
  console.error = merken;
});
afterEach(() => {
  Object.assign(console, original);
});

test('ein Lauf löscht allein nach Alter, über alle Organisationen', async () => {
  const jetzt = new Date('2027-12-10T12:00:00Z');
  const aufrufe: unknown[] = [];
  const db = {
    auditEntry: {
      deleteMany: async (frage: unknown) => {
        aufrufe.push(frage);
        return { count: 4 };
      },
    },
  } as unknown as PrismaClient;

  await protokollLauf(db, () => jetzt)();

  assert.deepEqual(aufrufe, [{ where: { createdAt: { lt: protokollGrenze(jetzt) } } }]);
  const zeile = JSON.parse(zeilen.at(-1) ?? '{}');
  assert.equal(zeile.message, 'Abgelaufene Einträge im Prüfprotokoll gelöscht');
  assert.equal(zeile.anzahl, 4);
});

test('scheitert ein Lauf, bleibt es bei einer Fehlerzeile ohne Inhalt', async () => {
  const db = {
    auditEntry: {
      deleteMany: async () => {
        throw new TypeError('Verbindung verloren: postgresql://geheim@host');
      },
    },
  } as unknown as PrismaClient;

  await protokollLauf(db)();

  assert.equal(zeilen.length, 1);
  const zeile = JSON.parse(zeilen[0]);
  assert.equal(zeile.level, 'error');
  assert.equal(zeile.message, 'Prüfprotokoll nicht aufgeräumt');
  assert.equal(zeile.errorType, 'TypeError');
  assert.doesNotMatch(zeilen[0], /geheim/);
});

test('ohne Datenbank startet nichts, und je Prozess nur ein Lauf', () => {
  const vorher = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    starteProtokollLauf();
    assert.equal(globalThis.lernpfadeProtokollLauf, undefined);

    const bestehend = () => {};
    globalThis.lernpfadeProtokollLauf = bestehend;
    process.env.DATABASE_URL = 'postgresql://niemand@127.0.0.1:1/keine';
    starteProtokollLauf();
    assert.equal(globalThis.lernpfadeProtokollLauf, bestehend);
  } finally {
    globalThis.lernpfadeProtokollLauf = undefined;
    if (vorher === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = vorher;
  }
});

test('Datenschutzhinweise, AVV und Organisationsseite nennen dieselbe Frist', () => {
  const frist = `${PROTOKOLL_BLEIBT_TAGE} Tage`;
  for (const datei of [
    'src/app/datenschutz/page.tsx',
    'src/app/avv/page.tsx',
    'src/app/organisation/[kuerzel]/page.tsx',
  ]) {
    const text = readFileSync(new URL(`../../../${datei}`, import.meta.url), 'utf8').replace(/\s+/g, ' ');
    assert.match(text, new RegExp(`Prüfprotokoll[^.]*${frist}|${frist}[^.]*Prüfprotokoll`), datei);
  }
});
