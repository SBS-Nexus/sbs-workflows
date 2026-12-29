import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, test } from 'node:test';
import { MAX_INHALT, verarbeiteKontoEreignis, type EreignisWirkung, type Zustellung } from './konto-ereignis.ts';
import { SITZUNGEN_BEENDEN } from './zentral-ereignis.ts';

/**
 * Konto-Ereignisse im Hub (E05B): Signatur wie ZITADEL sie bildet
 * (pkg/actions/signing.go in v4.20.5), Inhalt wie `ContextInfoEvent`. Der
 * Sperrvermerk und das Ende der Mitgliedschaften sind hier nachgebildet; gegen
 * Postgres prüfen sie `sperrliste.integration.test.ts` und
 * `../organisation/konto-geloescht.integration.test.ts`.
 */

const SCHLUESSEL = 'testschluessel-ereignisse-hub-0000';
const SUB = '351234567890123456';
const JETZT = Date.UTC(2026, 11, 8, 12, 0, 0);
const ERSTELLT = '2026-12-08T11:59:58.123456789Z';

function inhalt(art: string, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    aggregateID: SUB,
    aggregateType: 'user',
    resourceOwner: '350000000000000001',
    instanceID: '350000000000000000',
    version: 'v2',
    sequence: 7,
    event_type: art,
    created_at: ERSTELLT,
    userID: '350000000000000002',
    // Beim Passworttausch steht hier der Hash; der Hub liest ihn nie.
    event_payload: { encodedHash: '$2a$14$geheim' },
    ...extra,
  });
}

function signiert(text: string, sekunden = Math.floor(JETZT / 1000), schluessel = SCHLUESSEL): string {
  const v1 = createHmac('sha256', schluessel).update(`${sekunden}.${text}`).digest('hex');
  return `t=${sekunden},v1=${v1}`;
}

function zustellung(text: string, teil: Partial<Zustellung> = {}): Zustellung {
  return { contentType: 'application/json', signatur: signiert(text), inhalt: text, ...teil };
}

let sperren: { sub: string; vor: Date }[] = [];
let beendetFuer: string[] = [];
const WIRKUNG: EreignisWirkung = {
  sperren: async (sub, vor) => {
    sperren.push({ sub, vor });
  },
  mitgliedschaftenBeenden: async (sub) => {
    beendetFuer.push(sub);
    return { beendet: 2, ohneAdmin: [], fehler: [] };
  },
};
let zeilen: string[] = [];
const original = { info: console.info, warn: console.warn, error: console.error };

beforeEach(() => {
  sperren = [];
  beendetFuer = [];
  zeilen = [];
  for (const stufe of ['info', 'warn', 'error'] as const) {
    console[stufe] = (zeile: string) => void zeilen.push(zeile);
  }
});
afterEach(() => {
  Object.assign(console, original);
});

test('jedes der vier Ereignisse vermerkt die Person mit dem Zeitpunkt beim Konto', async () => {
  for (const art of SITZUNGEN_BEENDEN) {
    const text = inhalt(art);
    assert.deepEqual(await verarbeiteKontoEreignis(zustellung(text), SCHLUESSEL, WIRKUNG, JETZT), {
      status: 200,
    });
  }
  assert.equal(sperren.length, 4);
  for (const { sub, vor } of sperren) {
    assert.equal(sub, SUB);
    assert.equal(vor.toISOString(), '2026-12-08T11:59:58.123Z');
  }
  const zeile = JSON.parse(zeilen.at(-1) ?? '{}');
  assert.equal(zeile.message, 'Konto-Ereignis');
  assert.equal(zeile.art, 'user.removed');
  assert.equal(zeile.verzoegerungMs, 1877);
});

test('nur das gelöschte Konto beendet die Mitgliedschaften, Sperre und Passworttausch nicht', async () => {
  for (const art of SITZUNGEN_BEENDEN) {
    beendetFuer = [];
    await verarbeiteKontoEreignis(zustellung(inhalt(art)), SCHLUESSEL, WIRKUNG, JETZT);
    assert.deepEqual(beendetFuer, art === 'user.removed' ? [SUB] : [], art);
    const zeile = JSON.parse(zeilen.at(-1) ?? '{}');
    assert.equal(zeile.mitgliedschaften, art === 'user.removed' ? 2 : undefined, art);
  }
});

test('gelöschtes Konto: ein gescheiterter Schritt hält den anderen nicht auf, der Hub antwortet 503', async () => {
  const text = inhalt('user.removed');
  const kaputt = async () => {
    throw new TypeError('Datenbank weg');
  };
  const faelle: [string, EreignisWirkung][] = [
    ['Sperrvermerk', { ...WIRKUNG, sperren: kaputt }],
    ['Mitgliedschaften', { ...WIRKUNG, mitgliedschaftenBeenden: kaputt }],
    [
      'Mitgliedschaften',
      {
        ...WIRKUNG,
        mitgliedschaftenBeenden: async () => ({ beendet: 1, ohneAdmin: [], fehler: [new TypeError('eine Organisation')] }),
      },
    ],
  ];
  for (const [schritt, wirkung] of faelle) {
    sperren = [];
    beendetFuer = [];
    assert.deepEqual(await verarbeiteKontoEreignis(zustellung(text), SCHLUESSEL, wirkung, JETZT), {
      status: 503,
      error: 'temporarily_unavailable',
    });
    const zeile = JSON.parse(zeilen.at(-1) ?? '{}');
    assert.deepEqual([zeile.level, zeile.schritt, zeile.errorType], ['error', schritt, 'TypeError']);
    if (schritt === 'Sperrvermerk') assert.deepEqual(beendetFuer, [SUB]);
    else assert.equal(sperren.length, 1);
  }
});

test('verliert eine Organisation ihren letzten Admin, warnt das Protokoll mit ihrer Kennung', async () => {
  const wirkung: EreignisWirkung = {
    ...WIRKUNG,
    mitgliedschaftenBeenden: async () => ({ beendet: 1, ohneAdmin: ['org-1'], fehler: [] }),
  };
  const text = inhalt('user.removed');
  assert.deepEqual(await verarbeiteKontoEreignis(zustellung(text), SCHLUESSEL, wirkung, JETZT), { status: 200 });
  const warnung = zeilen.map((z) => JSON.parse(z)).find((z) => z.level === 'warn');
  assert.equal(warnung?.message, 'Organisation ohne Admin');
  assert.equal(warnung?.organisationId, 'org-1');
});

test('ohne, mit falscher oder alter Signatur: 401 und kein Vermerk', async () => {
  const text = inhalt('user.locked');
  const faelle: Partial<Zustellung>[] = [
    { signatur: null },
    { signatur: signiert(text, undefined, `${SCHLUESSEL}-anders`) },
    { signatur: signiert(`${text} `) },
    { signatur: signiert(text, Math.floor(JETZT / 1000) - 301) },
    { signatur: 't=1,v1=zz' },
  ];
  for (const teil of faelle) {
    assert.deepEqual(
      await verarbeiteKontoEreignis(zustellung(text, teil), SCHLUESSEL, WIRKUNG, JETZT),
      { status: 401, error: 'invalid_signature' },
    );
  }
  assert.equal(sperren.length, 0);
});

test('anderer Inhaltstyp, zu großer oder unlesbarer Inhalt: 400 und kein Vermerk', async () => {
  const text = inhalt('user.locked');
  const gross = inhalt('user.locked', { fuell: 'x'.repeat(MAX_INHALT) });
  const keinePerson = JSON.stringify({ ...JSON.parse(text), aggregateType: 'org' });
  const ergebnisse = [
    await verarbeiteKontoEreignis(zustellung(text, { contentType: 'text/plain' }), SCHLUESSEL, WIRKUNG, JETZT),
    await verarbeiteKontoEreignis(zustellung(gross), SCHLUESSEL, WIRKUNG, JETZT),
    await verarbeiteKontoEreignis(zustellung(keinePerson), SCHLUESSEL, WIRKUNG, JETZT),
    await verarbeiteKontoEreignis(zustellung('kein json'), SCHLUESSEL, WIRKUNG, JETZT),
  ];
  for (const ergebnis of ergebnisse) {
    assert.deepEqual(ergebnis, { status: 400, error: 'invalid_request' });
  }
  assert.equal(sperren.length, 0);
});

test('ein anderes Ereignis der Person bleibt ohne Wirkung', async () => {
  const text = inhalt('user.human.profile.changed');
  assert.deepEqual(await verarbeiteKontoEreignis(zustellung(text), SCHLUESSEL, WIRKUNG, JETZT), {
    status: 200,
  });
  assert.equal(sperren.length, 0);
});

test('scheitert der Vermerk, antwortet der Hub 503 und meldet es als Fehler', async () => {
  const text = inhalt('user.deactivated');
  const kaputt = async () => {
    throw new Error('Datenbank weg');
  };
  assert.deepEqual(await verarbeiteKontoEreignis(zustellung(text), SCHLUESSEL, { ...WIRKUNG, sperren: kaputt }, JETZT), {
    status: 503,
    error: 'temporarily_unavailable',
  });
  const zeile = JSON.parse(zeilen.at(-1) ?? '{}');
  assert.equal(zeile.level, 'error');
  assert.equal(zeile.errorType, 'Error');
});

test('das Protokoll nennt nie die Person, den Hash oder den Inhalt', async () => {
  const text = inhalt('user.human.password.changed');
  await verarbeiteKontoEreignis(zustellung(text), SCHLUESSEL, WIRKUNG, JETZT);
  await verarbeiteKontoEreignis(zustellung(text, { signatur: null }), SCHLUESSEL, WIRKUNG, JETZT);
  await verarbeiteKontoEreignis(zustellung(inhalt('user.human.added')), SCHLUESSEL, WIRKUNG, JETZT);
  await verarbeiteKontoEreignis(zustellung(inhalt('user.removed')), SCHLUESSEL, WIRKUNG, JETZT);
  assert.ok(zeilen.length >= 4);
  for (const zeile of zeilen) {
    assert.equal(zeile.includes(SUB), false);
    assert.equal(zeile.includes('geheim'), false);
    assert.equal(zeile.includes('350000000000000002'), false);
  }
});
