import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, test } from 'node:test';
import { MAX_INHALT, verarbeiteKontoEreignis, type Zustellung } from './konto-ereignis.ts';
import { SITZUNGEN_BEENDEN } from './zentral-ereignis.ts';

/**
 * Konto-Ereignisse im Hub (E05B): Signatur wie ZITADEL sie bildet
 * (pkg/actions/signing.go in v4.20.5), Inhalt wie `ContextInfoEvent`. Der
 * Sperrvermerk ist hier nachgebildet; gegen Postgres prüft ihn
 * `sperrliste.integration.test.ts`.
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
const sperre = async (sub: string, vor: Date) => {
  sperren.push({ sub, vor });
};
let zeilen: string[] = [];
const original = { info: console.info, warn: console.warn, error: console.error };

beforeEach(() => {
  sperren = [];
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
    assert.deepEqual(await verarbeiteKontoEreignis(zustellung(text), SCHLUESSEL, sperre, JETZT), {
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
      await verarbeiteKontoEreignis(zustellung(text, teil), SCHLUESSEL, sperre, JETZT),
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
    await verarbeiteKontoEreignis(zustellung(text, { contentType: 'text/plain' }), SCHLUESSEL, sperre, JETZT),
    await verarbeiteKontoEreignis(zustellung(gross), SCHLUESSEL, sperre, JETZT),
    await verarbeiteKontoEreignis(zustellung(keinePerson), SCHLUESSEL, sperre, JETZT),
    await verarbeiteKontoEreignis(zustellung('kein json'), SCHLUESSEL, sperre, JETZT),
  ];
  for (const ergebnis of ergebnisse) {
    assert.deepEqual(ergebnis, { status: 400, error: 'invalid_request' });
  }
  assert.equal(sperren.length, 0);
});

test('ein anderes Ereignis der Person bleibt ohne Wirkung', async () => {
  const text = inhalt('user.human.profile.changed');
  assert.deepEqual(await verarbeiteKontoEreignis(zustellung(text), SCHLUESSEL, sperre, JETZT), {
    status: 200,
  });
  assert.equal(sperren.length, 0);
});

test('scheitert der Vermerk, antwortet der Hub 503 und meldet es als Fehler', async () => {
  const text = inhalt('user.deactivated');
  const kaputt = async () => {
    throw new Error('Datenbank weg');
  };
  assert.deepEqual(await verarbeiteKontoEreignis(zustellung(text), SCHLUESSEL, kaputt, JETZT), {
    status: 503,
    error: 'temporarily_unavailable',
  });
  const zeile = JSON.parse(zeilen.at(-1) ?? '{}');
  assert.equal(zeile.level, 'error');
  assert.equal(zeile.errorType, 'Error');
});

test('das Protokoll nennt nie die Person, den Hash oder den Inhalt', async () => {
  const text = inhalt('user.human.password.changed');
  await verarbeiteKontoEreignis(zustellung(text), SCHLUESSEL, sperre, JETZT);
  await verarbeiteKontoEreignis(zustellung(text, { signatur: null }), SCHLUESSEL, sperre, JETZT);
  await verarbeiteKontoEreignis(zustellung(inhalt('user.human.added')), SCHLUESSEL, sperre, JETZT);
  assert.ok(zeilen.length >= 3);
  for (const zeile of zeilen) {
    assert.equal(zeile.includes(SUB), false);
    assert.equal(zeile.includes('geheim'), false);
    assert.equal(zeile.includes('350000000000000002'), false);
  }
});
