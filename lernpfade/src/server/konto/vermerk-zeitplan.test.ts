import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import { VERMERK_BLEIBT_MS } from './sperrliste.ts';
import {
  ERSTER_LAUF_MS,
  planeStuendlich,
  starteVermerkLauf,
  STUNDE_MS,
  vermerkLauf,
} from './vermerk-zeitplan.ts';

/**
 * Stündliches Löschen abgelaufener Sperrvermerke (E05B): startet kurz nach
 * dem Start, wiederholt stündlich, schluckt Fehler. Die Uhr ist nachgebildet;
 * gegen Postgres prüft `sperrliste.integration.test.ts`.
 */

let zeilen: string[] = [];
const original = { info: console.info, error: console.error };

beforeEach(() => {
  zeilen = [];
  // Nur Protokollzeilen (JSON); Node meldet die nachgebildete Uhr als Warnung.
  const merken = (zeile: unknown) => {
    if (typeof zeile === 'string' && zeile.startsWith('{')) zeilen.push(zeile);
  };
  console.info = merken;
  console.error = merken;
});
afterEach(() => {
  Object.assign(console, original);
  mock.timers.reset();
});

/** Lässt angestoßene Läufe (async) zu Ende laufen. */
const abwarten = () => new Promise<void>((fertig) => setImmediate(fertig));

test('der erste Lauf kommt kurz nach dem Start, danach stündlich; Anhalten beendet ihn', () => {
  mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  let laeufe = 0;
  const anhalten = planeStuendlich(async () => {
    laeufe += 1;
  });

  mock.timers.tick(ERSTER_LAUF_MS - 1);
  assert.equal(laeufe, 0);
  mock.timers.tick(1);
  assert.equal(laeufe, 1, 'eine Minute nach dem Start');
  mock.timers.tick(STUNDE_MS - ERSTER_LAUF_MS);
  assert.equal(laeufe, 2, 'nach einer Stunde');
  mock.timers.tick(2 * STUNDE_MS);
  assert.equal(laeufe, 4, 'jede weitere Stunde');

  anhalten();
  mock.timers.tick(5 * STUNDE_MS);
  assert.equal(laeufe, 4);
});

test('ein Lauf löscht mit der Bedingung der Sperrliste und protokolliert die Anzahl', async () => {
  const jetzt = new Date('2026-12-09T12:00:00Z');
  const aufrufe: unknown[] = [];
  const db = {
    sessionRevocation: {
      deleteMany: async (frage: unknown) => {
        aufrufe.push(frage);
        return { count: 2 };
      },
    },
  } as unknown as PrismaClient;

  await vermerkLauf(db, () => jetzt)();
  assert.deepEqual(aufrufe, [
    { where: { notBefore: { lt: new Date(jetzt.getTime() - VERMERK_BLEIBT_MS) } } },
  ]);
  const zeile = JSON.parse(zeilen.at(-1) ?? '{}');
  assert.equal(zeile.message, 'Abgelaufene Sperrvermerke gelöscht');
  assert.equal(zeile.anzahl, 2);
});

test('scheitert ein Lauf, bleibt es beim Protokoll; der nächste läuft trotzdem', async () => {
  mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  let versuche = 0;
  const db = {
    sessionRevocation: {
      deleteMany: async () => {
        versuche += 1;
        throw new Error('Datenbank weg');
      },
    },
  } as unknown as PrismaClient;

  const anhalten = planeStuendlich(vermerkLauf(db));
  mock.timers.tick(ERSTER_LAUF_MS);
  await abwarten();
  mock.timers.tick(STUNDE_MS);
  await abwarten();
  anhalten();

  assert.equal(versuche, 2);
  const fehler = zeilen.map((z) => JSON.parse(z)).filter((z) => z.level === 'error');
  assert.equal(fehler.length, 2);
  assert.equal(fehler[0].message, 'Sperrvermerke nicht aufgeräumt');
  assert.equal(fehler[0].errorType, 'Error');
});

test('ohne Datenbank startet nichts, und je Prozess nur ein Lauf', () => {
  const vorher = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    starteVermerkLauf();
    assert.equal(globalThis.lernpfadeVermerkLauf, undefined);

    let angehalten = false;
    globalThis.lernpfadeVermerkLauf = () => {
      angehalten = true;
    };
    process.env.DATABASE_URL = 'postgresql://niemand@127.0.0.1:1/keine';
    const bestehend = globalThis.lernpfadeVermerkLauf;
    starteVermerkLauf();
    assert.equal(globalThis.lernpfadeVermerkLauf, bestehend);
    assert.equal(angehalten, false);
  } finally {
    globalThis.lernpfadeVermerkLauf = undefined;
    if (vorher === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = vorher;
  }
});
