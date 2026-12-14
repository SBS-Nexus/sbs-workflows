import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, test } from 'node:test';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import { EINLADUNG_BLEIBT_TAGE, EINLADUNG_GUELTIG_TAGE } from '../../domain/organisation/regeln.ts';
import { einladungsLauf, starteEinladungsLauf } from './einladungsfrist.ts';

/**
 * Frist der Einladungen ohne Datenbank: Fehlerverhalten, Start und die Zusage
 * in den Texten. Was gelöscht wird, prüft gegen Postgres
 * `einladungsfrist.integration.test.ts`.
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

test('scheitert ein Lauf, bleibt es bei einer Fehlerzeile ohne Inhalt', async () => {
  const db = {
    invitation: {
      deleteMany: async () => {
        throw new TypeError('Verbindung verloren: postgresql://geheim@host');
      },
    },
  } as unknown as PrismaClient;

  await einladungsLauf(db)();

  assert.deepEqual(zeilen.map((z) => JSON.parse(z)), [
    { level: 'error', message: 'Einladungen nicht aufgeräumt', bereich: 'organisation', errorType: 'TypeError' },
  ]);
});

test('ohne Datenbank startet nichts, und je Prozess nur ein Lauf', () => {
  const vorher = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    starteEinladungsLauf();
    assert.equal(globalThis.lernpfadeEinladungsLauf, undefined);

    const bestehend = () => {};
    globalThis.lernpfadeEinladungsLauf = bestehend;
    process.env.DATABASE_URL = 'postgresql://niemand@127.0.0.1:1/keine';
    starteEinladungsLauf();
    assert.equal(globalThis.lernpfadeEinladungsLauf, bestehend);
  } finally {
    globalThis.lernpfadeEinladungsLauf = undefined;
    if (vorher === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = vorher;
  }
});

test('Datenschutzhinweise und AVV nennen die Fristen aus dem Code', () => {
  assert.equal(EINLADUNG_GUELTIG_TAGE, 14);
  assert.equal(EINLADUNG_BLEIBT_TAGE, 30);
  const text = (datei: string) =>
    readFileSync(new URL(`../../../src/app/${datei}/page.tsx`, import.meta.url), 'utf8').replace(/\s+/g, ' ');
  assert.match(text('datenschutz'), /Eine Einladung gilt 14 Tage\./);
  assert.match(text('datenschutz'), /angenommen, zurückgezogen oder abgelaufen, löschen wir die Adresse darin innerhalb eines Tages/);
  assert.match(text('datenschutz'), /Die Einladung selbst löschen wir 30 Tage nach ihrem Ablauf/);
  assert.match(text('avv'), /Einladungen 30 Tage nach ihrem Ablauf/);
});
