import assert from 'node:assert/strict';
import { test } from 'node:test';
import { viesPruefung, VIES_STANDARD } from './vies.ts';

/** Antworten wie von VIES (Form am 02.12.2026 am Testdienst geprüft). */
function abrufMit(antwort: unknown, status = 200) {
  const anfragen: Array<{ url: string; body: unknown }> = [];
  const abruf = (async (url: string | URL | Request, init?: RequestInit) => {
    anfragen.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify(antwort), { status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { abruf, anfragen };
}

const ANFRAGEND = 'DE345927327';

test('gültig: mit Abfragekennung, Anfrage mit Land, Nummer und anfragender Stelle', async () => {
  const { abruf, anfragen } = abrufMit({ countryCode: 'AT', vatNumber: 'U12345678', valid: true, requestIdentifier: 'WAPIAAAAZ1', name: 'X' });
  const pruefung = viesPruefung({ anfragendeUstId: ANFRAGEND, abruf });
  assert.deepEqual(await pruefung.pruefe('ATU12345678'), { status: 'gueltig', kennung: 'WAPIAAAAZ1' });
  assert.deepEqual(anfragen, [
    {
      url: `${VIES_STANDARD}/check-vat-number`,
      body: { countryCode: 'AT', vatNumber: 'U12345678', requesterMemberStateCode: 'DE', requesterNumber: '345927327' },
    },
  ]);
});

test('gültig ohne Kennung, ungültig, falsches Format', async () => {
  const p = (antwort: unknown) => viesPruefung({ anfragendeUstId: ANFRAGEND, abruf: abrufMit(antwort).abruf });
  assert.deepEqual(await p({ valid: true, requestIdentifier: '' }).pruefe('EL123456789'), { status: 'gueltig', kennung: null });
  assert.deepEqual(await p({ valid: false, requestIdentifier: '' }).pruefe('ATU12345678'), { status: 'ungueltig' });
  assert.deepEqual(
    await p({ actionSucceed: false, errorWrappers: [{ error: 'INVALID_INPUT' }] }).pruefe('ATU12345678'),
    { status: 'ungueltig' },
  );
});

test('Ausfälle: Land nicht erreichbar, HTTP-Fehler, Netz, kaputte Antwort', async () => {
  const warn = console.warn;
  const meldungen: string[] = [];
  console.warn = (m: string) => void meldungen.push(m);
  try {
    const p = (antwort: unknown, status = 200) => viesPruefung({ anfragendeUstId: ANFRAGEND, abruf: abrufMit(antwort, status).abruf });
    const nicht = { status: 'nicht_erreichbar' };
    assert.deepEqual(await p({ actionSucceed: false, errorWrappers: [{ error: 'MS_UNAVAILABLE' }] }).pruefe('ATU12345678'), nicht);
    assert.deepEqual(await p({ error: 'x' }, 503).pruefe('ATU12345678'), nicht);
    assert.deepEqual(await p({}).pruefe('ATU12345678'), nicht);
    const netz = viesPruefung({
      anfragendeUstId: ANFRAGEND,
      abruf: (async () => {
        throw new TypeError('fetch failed');
      }) as typeof fetch,
    });
    assert.deepEqual(await netz.pruefe('ATU12345678'), nicht);
  } finally {
    console.warn = warn;
  }
  assert.equal(meldungen.length, 4);
  for (const m of meldungen) {
    assert.equal(JSON.parse(m).message, 'vies_nicht_erreichbar');
    assert.doesNotMatch(m, /U12345678/, 'nie die Nummer im Log');
  }
});

test('API-Basis nur für eine lokale Attrappe', () => {
  assert.throws(() => viesPruefung({ anfragendeUstId: ANFRAGEND, basis: 'https://boese.example' }));
  assert.doesNotThrow(() => viesPruefung({ anfragendeUstId: ANFRAGEND, basis: 'http://127.0.0.1:3296/' }));
});
