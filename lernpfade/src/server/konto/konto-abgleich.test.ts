import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import type { Fehlerangaben } from '../fehlerbericht/fehlerbericht.ts';
import {
  ABGLEICH_ABSTAND_MS,
  abgleichLauf,
  auffaelligViele,
  HOECHSTENS_FEHLEND,
  starteKontoAbgleich,
} from './konto-abgleich.ts';
import { KontoUnklar, type KontoBefund } from './konto-auskunft.ts';
import { ERSTER_LAUF_MS, planeRegelmaessig } from './vermerk-zeitplan.ts';

/**
 * Abgleich mit dem Konto: Grenze, Zeitplan und Meldungen, ohne Datenbank. Was
 * er in Postgres ändert und was nicht, prüft `konto-abgleich.integration.test.ts`.
 */

let zeilen: Record<string, unknown>[] = [];
let meldungen: Fehlerangaben[] = [];
const melden = async (angaben: Fehlerangaben) => void meldungen.push(angaben);
const original = { info: console.info, warn: console.warn, error: console.error };

beforeEach(() => {
  zeilen = [];
  meldungen = [];
  // Nur Protokollzeilen (JSON); Node meldet die nachgebildete Uhr als Warnung.
  for (const stufe of ['info', 'warn', 'error'] as const) {
    console[stufe] = (zeile: unknown) => {
      if (typeof zeile === 'string' && zeile.startsWith('{')) zeilen.push(JSON.parse(zeile));
    };
  }
});
afterEach(() => {
  Object.assign(console, original);
  mock.timers.reset();
});

/**
 * Datenbank, in der nur das Lesen der Kennungen vorgesehen ist. Jeder andere
 * Zugriff, also auch jedes Löschen, lässt den Test scheitern.
 */
function nurLesen(subs: string[], anfragende: string[] = []): PrismaClient {
  return new Proxy(
    {
      membership: { findMany: async () => subs.map((sub) => ({ sub })) },
      offerRequest: { findMany: async () => anfragende.map((requestedBySub) => ({ requestedBySub })) },
    },
    {
      get(ziel, name) {
        if (name in ziel) return ziel[name as keyof typeof ziel];
        throw new Error(`nicht vorgesehen: ${String(name)}`);
      },
    },
  ) as unknown as PrismaClient;
}

const befunde =
  (je: Record<string, KontoBefund>) =>
  async (sub: string): Promise<KontoBefund> =>
    je[sub] ?? { art: 'vorhanden' };
const WEG: KontoBefund = { art: 'geloescht', um: new Date('2026-12-14T09:30:00Z') };

test('auffällig viele: über fünf oder ab zweien mehr als die Hälfte', () => {
  assert.equal(HOECHSTENS_FEHLEND, 5);
  const faelle: [number, number, boolean][] = [
    [0, 0, false],
    [0, 10, false],
    [1, 1, false], // ein einzelnes fehlendes Konto ist der Normalfall
    [1, 2, false],
    [2, 2, true],
    [2, 3, true],
    [2, 4, false],
    [5, 10, false],
    [5, 9, true],
    [5, 1000, false],
    [6, 1000, true],
  ];
  for (const [fehlend, geprueft, soll] of faelle) {
    assert.equal(auffaelligViele(fehlend, geprueft), soll, `${fehlend} von ${geprueft}`);
  }
});

test('ist alles in Ordnung, steht nur eine Zeile im Protokoll und nichts geht hinaus', async () => {
  await abgleichLauf(nurLesen(['a', 'b']), befunde({}), melden)();
  assert.deepEqual(zeilen, [
    {
      level: 'info',
      message: 'Konto-Abgleich',
      bereich: 'hub-konto-abgleich',
      geprueft: 2,
      geloescht: 0,
      ohneBeleg: 0,
      mitgliedschaften: 0,
    },
  ]);
  assert.deepEqual(meldungen, []);
});

test('wer nur ein Angebot angefragt hat, wird mitgeprüft, jede Person einmal', async () => {
  const gefragt: string[] = [];
  const auskunft = async (sub: string): Promise<KontoBefund> => {
    gefragt.push(sub);
    return { art: 'vorhanden' };
  };
  await abgleichLauf(nurLesen(['a', 'c'], ['b', 'c']), auskunft, melden)();
  assert.deepEqual(gefragt, ['a', 'b', 'c']);
  assert.equal(zeilen[0]?.geprueft, 3);
});

test('eine unklare Antwort bricht ab, meldet den Grund und fasst keine Mitgliedschaft an', async () => {
  const gefragt: string[] = [];
  const auskunft = async (sub: string): Promise<KontoBefund> => {
    gefragt.push(sub);
    if (sub === 'b') throw new KontoUnklar('Berechtigung', 404);
    return WEG;
  };
  // `a` ist belegt gelöscht; trotzdem löscht der Lauf nichts (nurLesen wirft sonst).
  await abgleichLauf(nurLesen(['a', 'b', 'c']), auskunft, melden)();
  assert.deepEqual(gefragt, ['a', 'b'], 'nach der ersten unklaren Antwort keine weitere Anfrage');
  assert.deepEqual(zeilen, [
    {
      level: 'error',
      message: 'Konto-Abgleich abgebrochen, nichts gelöscht',
      bereich: 'hub-konto-abgleich',
      grund: 'Berechtigung',
      status: 404,
      geprueft: 1,
      geloescht: 1,
      ohneBeleg: 0,
    },
  ]);
  assert.equal(meldungen.length, 1);
  assert.equal(meldungen[0]?.meldung, 'Konto-Abgleich abgebrochen, nichts gelöscht (Berechtigung)');
});

test('auffällig viele fehlende Konten werden gemeldet, nicht gelöscht, auch wenn jede Löschung belegt ist', async () => {
  const subs = Array.from({ length: 40 }, (_, i) => `sub-${i}`);
  const sechs = Object.fromEntries(subs.slice(0, 6).map((s) => [s, WEG]));
  await abgleichLauf(nurLesen(subs), befunde(sechs), melden)();
  assert.equal(zeilen[0]?.grund, 'auffällig viele');
  assert.equal(zeilen[0]?.geloescht, 6);
  // Fehlende ohne Beleg zählen mit: Auch sie sprechen für ein verändertes Konto.
  const gemischt = Object.fromEntries(
    subs.slice(0, 6).map((s, i) => [s, i < 3 ? WEG : ({ art: 'ohne-beleg' } as const)]),
  );
  await abgleichLauf(nurLesen(subs), befunde(gemischt), melden)();
  assert.equal(zeilen[1]?.grund, 'auffällig viele');
  assert.equal(meldungen.length, 2);
});

test('ein Konto ohne Beleg behält seine Mitgliedschaft und wird gemeldet', async () => {
  await abgleichLauf(nurLesen(['a', 'b']), befunde({ a: { art: 'ohne-beleg' } }), melden)();
  assert.equal(zeilen.at(-1)?.message, 'Person ohne Konto, Löschung nicht belegt');
  assert.equal(zeilen.at(-1)?.anzahl, 1);
  assert.equal(meldungen.length, 1);
});

test('weder Protokoll noch Meldung nennen die Person', async () => {
  const sub = '351234567890123456';
  await abgleichLauf(nurLesen([sub]), befunde({ [sub]: { art: 'ohne-beleg' } }), melden)();
  await abgleichLauf(nurLesen([sub]), async () => Promise.reject(new KontoUnklar('nicht erreichbar')), melden)();
  await abgleichLauf(nurLesen([sub]), async () => Promise.reject(new Error(`kaputt ${sub}`)), melden)();
  assert.equal(zeilen.at(-1)?.message, 'Konto-Abgleich gescheitert');
  assert.ok(!JSON.stringify([zeilen, meldungen]).includes(sub));
});

test('scheitern Datenbank oder Meldung, läuft der Prozess weiter', async () => {
  const weg = { findMany: async () => Promise.reject(new Error('weg')) };
  const db = { membership: weg, offerRequest: weg } as unknown as PrismaClient;
  await abgleichLauf(db, befunde({}), async () => Promise.reject(new Error('Sentry weg')))();
  assert.equal(zeilen[0]?.message, 'Konto-Abgleich gescheitert');
  assert.equal(zeilen[0]?.errorType, 'Error');
});

test('vier Läufe am Tag, der erste kurz nach dem Start', () => {
  mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  let laeufe = 0;
  const anhalten = planeRegelmaessig(async () => {
    laeufe += 1;
  }, ABGLEICH_ABSTAND_MS);
  mock.timers.tick(ERSTER_LAUF_MS);
  assert.equal(laeufe, 1);
  mock.timers.tick(24 * 60 * 60 * 1000 - ERSTER_LAUF_MS);
  assert.equal(laeufe, 5, 'vier weitere binnen eines Tages');
  anhalten();
});

test('ohne Datenbank oder Dienstkonto startet nichts; eine halbe Konfiguration verhindert den Start nicht', () => {
  const namen = [
    'DATABASE_URL',
    'AUTH_ISSUER',
    'AUTH_CLIENT_ID',
    'AUTH_CLIENT_SECRET',
    'HUB_SESSION_SECRET',
    'HUB_URL',
    'PLATTFORM_CLIENT_ID',
    'PLATTFORM_CLIENT_SECRET',
  ];
  const vorher = Object.fromEntries(namen.map((n) => [n, process.env[n]]));
  const setze = (werte: Record<string, string | undefined>) => {
    for (const n of namen) {
      const wert = werte[n];
      if (wert === undefined) delete process.env[n];
      else process.env[n] = wert;
    }
  };
  const DB = { DATABASE_URL: 'postgresql://niemand@127.0.0.1:1/keine' };
  const KONTO = {
    AUTH_ISSUER: 'https://konto.example',
    AUTH_CLIENT_ID: 'hub',
    AUTH_CLIENT_SECRET: 'x'.repeat(32),
    HUB_SESSION_SECRET: 'y'.repeat(32),
    HUB_URL: 'https://hub.example',
  };
  try {
    setze({});
    starteKontoAbgleich(melden);
    assert.equal(globalThis.lernpfadeKontoAbgleich, undefined);
    assert.equal(zeilen.length, 0);

    setze({ ...DB, ...KONTO });
    starteKontoAbgleich(melden);
    assert.equal(globalThis.lernpfadeKontoAbgleich, undefined);
    assert.equal(zeilen.at(-1)?.message, 'Konto-Abgleich aus: kein Dienstkonto');

    setze({ ...DB, AUTH_ISSUER: KONTO.AUTH_ISSUER });
    starteKontoAbgleich(melden);
    assert.equal(globalThis.lernpfadeKontoAbgleich, undefined);
    assert.equal(zeilen.at(-1)?.message, 'Konto-Abgleich nicht gestartet');

    setze({ ...DB, ...KONTO, PLATTFORM_CLIENT_ID: 'plattform', PLATTFORM_CLIENT_SECRET: 'z'.repeat(32) });
    starteKontoAbgleich(melden);
    const bestehend = globalThis.lernpfadeKontoAbgleich;
    assert.equal(typeof bestehend, 'function');
    starteKontoAbgleich(melden);
    assert.equal(globalThis.lernpfadeKontoAbgleich, bestehend, 'je Prozess nur ein Lauf');
  } finally {
    globalThis.lernpfadeKontoAbgleich?.();
    globalThis.lernpfadeKontoAbgleich = undefined;
    setze(vorher);
  }
});
