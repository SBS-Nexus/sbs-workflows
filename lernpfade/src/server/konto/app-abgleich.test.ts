import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import type { TeamSourceName } from '../../domain/team/contract.ts';
import type { Fehlerangaben } from '../fehlerbericht/fehlerbericht.ts';
import { appAbgleich, appAbgleichLauf, AppUnklar, appZugang, starteAppAbgleich, type AppZugang } from './app-abgleich.ts';
import { KontoUnklar, type KontoBefund } from './konto-auskunft.ts';

/**
 * Abgleich der Konten in den drei Apps, mit nachgebildeten Apps und
 * nachgebildetem Konto. Was eine App mit der Meldung tut, prüft der
 * Anmeldevertrag (docs/learning-auth/); Hub, AIPfad und ZITADEL zusammen prüft
 * `e2e-konto/hub-konto-abgleich.spec.ts`.
 */

let zeilen: Record<string, unknown>[] = [];
let meldungen: Fehlerangaben[] = [];
const melden = async (angaben: Fehlerangaben) => void meldungen.push(angaben);
const original = { info: console.info, warn: console.warn, error: console.error };

beforeEach(() => {
  zeilen = [];
  meldungen = [];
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

const WEG: KontoBefund = { art: 'geloescht', um: new Date('2026-12-14T09:30:00Z') };

/** Auskunft nach Liste; merkt sich, wer nachgeschlagen wurde. */
function konto(je: Record<string, KontoBefund | Error> = {}) {
  const gefragt: string[] = [];
  const auskunft = async (sub: string): Promise<KontoBefund> => {
    gefragt.push(sub);
    const befund = je[sub] ?? { art: 'vorhanden' };
    if (befund instanceof Error) throw befund;
    return befund;
  };
  return { gefragt, auskunft };
}

/** Eine App, die ihre Liste nennt und sich merkt, was ihr gemeldet wurde. */
function app(name: TeamSourceName, kennungen: string[] | Error, vormerkenFehler?: Error) {
  const gemeldet: string[][] = [];
  const zugang: AppZugang = {
    app: name,
    kennungen: async () => {
      if (kennungen instanceof Error) throw kennungen;
      return kennungen;
    },
    vormerken: async (subs) => {
      gemeldet.push([...subs]);
      if (vormerkenFehler) throw vormerkenFehler;
      return subs.length;
    },
  };
  return { zugang, gemeldet };
}

test('jede App erfährt nur ihre eigenen gelöschten Konten, jedes Konto wird einmal nachgeschlagen', async () => {
  const python = app('python', ['a', 'b', 'c']);
  const sql = app('sql', ['b', 'd']);
  const ai = app('ai', ['c', 'd', 'e']);
  const { gefragt, auskunft } = konto({ a: WEG, b: WEG });
  const ergebnis = await appAbgleich([python.zugang, sql.zugang, ai.zugang], auskunft);
  assert.deepEqual(gefragt, ['a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(python.gemeldet, [['a', 'b']]);
  assert.deepEqual(sql.gemeldet, [['b']]);
  assert.deepEqual(ai.gemeldet, [], 'ohne gelöschtes Konto keine Meldung');
  assert.deepEqual(ergebnis, {
    geprueft: 5,
    geloescht: 2,
    ohneBeleg: 0,
    vorgemerkt: { python: 2, sql: 1 },
    fehler: [],
    abbruch: null,
  });
});

test('eine unklare Antwort des Kontos bricht ab, bevor eine App etwas erfährt', async () => {
  const ai = app('ai', ['a', 'b', 'c']);
  const { gefragt, auskunft } = konto({ a: WEG, b: new KontoUnklar('Berechtigung', 404) });
  await appAbgleichLauf([ai.zugang], auskunft, melden)();
  assert.deepEqual(gefragt, ['a', 'b']);
  assert.deepEqual(ai.gemeldet, []);
  assert.deepEqual(zeilen, [
    {
      level: 'error',
      message: 'App-Abgleich abgebrochen, niemand vorgemerkt',
      bereich: 'hub-konto-abgleich',
      grund: 'Berechtigung',
      status: 404,
      geprueft: 1,
      geloescht: 1,
      ohneBeleg: 0,
    },
  ]);
  assert.equal(meldungen[0]?.meldung, 'App-Abgleich abgebrochen, niemand vorgemerkt (Berechtigung)');
});

test('auffällig viele zählt über alle Apps zusammen', async () => {
  const subs = (von: string, n: number) => Array.from({ length: n }, (_, i) => `${von}-${i}`);
  // Je App drei gelöschte von zwanzig: für sich unauffällig, zusammen sechs.
  const python = app('python', subs('p', 20));
  const ai = app('ai', subs('a', 20));
  const weg = Object.fromEntries([...subs('p', 3), ...subs('a', 3)].map((s) => [s, WEG]));
  await appAbgleichLauf([python.zugang, ai.zugang], konto(weg).auskunft, melden)();
  assert.equal(zeilen.at(-1)?.grund, 'auffällig viele');
  assert.deepEqual([python.gemeldet, ai.gemeldet], [[], []]);

  // Dieselben drei Personen in beiden Apps sind drei gelöschte Konten, nicht sechs.
  const beide = [app('python', subs('p', 20)), app('ai', subs('p', 20))];
  const ergebnis = await appAbgleich(
    beide.map((b) => b.zugang),
    konto(weg).auskunft,
  );
  assert.equal(ergebnis.abbruch, null);
  assert.deepEqual(ergebnis.vorgemerkt, { python: 3, ai: 3 });
});

test('ein Konto ohne Beleg wird gemeldet, aber nicht vorgemerkt', async () => {
  const ai = app('ai', ['a', 'b', 'c']);
  await appAbgleichLauf([ai.zugang], konto({ a: { art: 'ohne-beleg' } }).auskunft, melden)();
  assert.deepEqual(ai.gemeldet, []);
  assert.equal(zeilen.at(-1)?.message, 'App-Konto ohne gemeinsames Konto, Löschung nicht belegt');
  assert.equal(zeilen.at(-1)?.anzahl, 1);
  assert.equal(meldungen.length, 1);
});

test('eine ausgefallene App hält die anderen nicht auf', async () => {
  const python = app('python', new AppUnklar('nicht erreichbar'));
  const sql = app('sql', ['a', 'b', 'c'], new AppUnklar('unerwartete Antwort', 503));
  const ai = app('ai', ['a', 'b', 'c']);
  await appAbgleichLauf([python.zugang, sql.zugang, ai.zugang], konto({ a: WEG }).auskunft, melden)();
  assert.deepEqual(ai.gemeldet, [['a']]);
  assert.deepEqual(
    meldungen.map((m) => m.meldung),
    ['App-Abgleich, App ausgelassen (python, nicht erreichbar)', 'App-Abgleich, App ausgelassen (sql, unerwartete Antwort)'],
  );
  assert.equal(zeilen[1]?.status, 503);
  assert.deepEqual(zeilen.at(-1), {
    level: 'info',
    message: 'App-Abgleich',
    bereich: 'hub-konto-abgleich',
    geprueft: 3,
    geloescht: 1,
    ohneBeleg: 0,
    vorgemerkt: { ai: 1 },
  });
});

test('weder Protokoll noch Meldung nennen die Person, und kein Fehler verlässt den Lauf', async () => {
  const sub = '351234567890123456';
  const kaputt = new Error(`kaputt ${sub}`);
  const laeufe: [AppZugang, Record<string, KontoBefund | Error>][] = [
    [app('ai', [sub]).zugang, { [sub]: WEG }],
    [app('ai', [sub]).zugang, { [sub]: { art: 'ohne-beleg' } }],
    [app('ai', [sub]).zugang, { [sub]: kaputt }],
    [app('ai', [sub], kaputt).zugang, { [sub]: WEG }],
    [app('ai', kaputt).zugang, {}],
  ];
  for (const [zugang, je] of laeufe) {
    await appAbgleichLauf([zugang], konto(je).auskunft, async (m) => {
      meldungen.push(m);
      throw new Error('Sentry weg');
    })();
  }
  assert.ok(zeilen.some((z) => z.message === 'App-Abgleich gescheitert'));
  assert.ok(!JSON.stringify([zeilen, meldungen]).includes(sub));
});

/** Baut den Zugang zu einer App, die mit `antwort` antwortet, und zeichnet die Aufrufe auf. */
function weg(antwort: () => Response | Promise<Response>, token: string | null = 'dienst') {
  const aufrufe: { adresse: string; init: RequestInit }[] = [];
  const zugang = appZugang('ai', 'https://app.example', {
    token: async () => token,
    fetchImpl: async (adresse, init) => {
      aufrufe.push({ adresse, init });
      return antwort();
    },
    zeitlimitMs: 20,
  });
  return { aufrufe, zugang };
}

test('der Weg zur App: Diensttoken, feste Adresse, keine Weiterleitung', async () => {
  const lesen = weg(() => Response.json({ schemaVersion: 1, kennungen: ['a', 'b'] }));
  assert.deepEqual(await lesen.zugang.kennungen(), ['a', 'b']);
  const schreiben = weg(() => Response.json({ schemaVersion: 1, vorgemerkt: 1 }));
  assert.equal(await schreiben.zugang.vormerken(['a']), 1);

  for (const { adresse, init } of [...lesen.aufrufe, ...schreiben.aufrufe]) {
    assert.equal(adresse, 'https://app.example/auth/konto-abgleich');
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer dienst');
    assert.equal(init.redirect, 'error');
    assert.equal(init.cache, 'no-store');
  }
  assert.equal(lesen.aufrufe[0]?.init.method, 'GET');
  assert.equal(schreiben.aufrufe[0]?.init.method, 'POST');
  assert.equal(schreiben.aufrufe[0]?.init.body, '{"schemaVersion":1,"geloescht":["a"]}');
});

test('jede andere Antwort der App ist unklar, nie eine leere Liste', async () => {
  const faelle: [string, () => Response | Promise<Response>, string, number | undefined][] = [
    ['Route fehlt', () => new Response('Nicht gefunden', { status: 404 }), 'unerwartete Antwort', 404],
    ['Token abgelehnt', () => Response.json({ error: 'unauthorized' }, { status: 401 }), 'unerwartete Antwort', 401],
    ['kein JSON', () => new Response('<html>'), 'unerwartete Antwort', 200],
    ['andere Version', () => Response.json({ schemaVersion: 2, kennungen: [] }), 'unerwartete Antwort', 200],
    ['Liste fehlt', () => Response.json({ schemaVersion: 1 }), 'unerwartete Antwort', 200],
    ['falsche Kennung', () => Response.json({ schemaVersion: 1, kennungen: ['a b'] }), 'unerwartete Antwort', 200],
    ['Netz weg', () => Promise.reject(new TypeError('fetch failed')), 'nicht erreichbar', undefined],
    [
      'zu langsam',
      () => Promise.reject(new DOMException('zu spät', 'TimeoutError')),
      'Zeitüberschreitung',
      undefined,
    ],
  ];
  for (const [name, antwort, grund, status] of faelle) {
    await assert.rejects(weg(antwort).zugang.kennungen(), { name: 'AppUnklar', grund, status }, name);
  }
  await assert.rejects(weg(() => Response.json({ schemaVersion: 1 })).zugang.vormerken(['a']), AppUnklar);

  const ohneToken = weg(() => Response.json({}), null);
  await assert.rejects(ohneToken.zugang.kennungen(), { grund: 'Dienstkonto' });
  assert.equal(ohneToken.aufrufe.length, 0, 'ohne Token kein Aufruf');
});

test('ohne eingerichtete App startet nichts', () => {
  // Die Adressen stehen im Katalog, gelesen beim Laden; in Tests sind sie leer.
  starteAppAbgleich(melden);
  assert.equal(globalThis.lernpfadeAppAbgleich, undefined);
  assert.deepEqual(zeilen, []);
});
