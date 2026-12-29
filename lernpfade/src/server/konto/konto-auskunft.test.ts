import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kontoAuskunft, KontoUnklar, type UnklarerGrund } from './konto-auskunft.ts';

/**
 * Auskunft über ein Konto: Antworten so, wie ZITADEL v4.20.5 sie gibt. Gegen
 * einen echten ZITADEL prüft `e2e-konto/hub-konto-ereignis.spec.ts`.
 */

const SUB = '351234567890123456';
const AUSSTELLER = 'https://konto.example';

type Antwort = { status: number; inhalt: unknown } | Error;

const fehler = (status: number, code: number, id: string, message: string): Antwort => ({
  status,
  inhalt: {
    code,
    message: `${message} (${id})`,
    details: [{ '@type': 'type.googleapis.com/zitadel.v1.ErrorDetail', id, message }],
  },
});
const VORHANDEN: Antwort = { status: 200, inhalt: { user: { userId: SUB, state: 'USER_STATE_ACTIVE' } } };
const NICHT_GEFUNDEN = fehler(404, 5, 'QUERY-Dfbg2', 'User could not be found');
/** So antwortet ZITADEL ohne Rolle, auch und gerade für Konten, die es gibt. */
const OHNE_ROLLE = fehler(404, 5, 'AUTHZ-cdgFk', 'membership not found');
const ereignis = (art: string, changeDate: unknown = '2026-12-14T09:30:00.123456Z') => ({
  changeDate,
  eventType: { key: `EventTypes.${art}`, localizedMessage: 'beliebiger Text' },
  sequence: '7',
});
const historie = (...eintraege: unknown[]): Antwort => ({ status: 200, inhalt: { result: eintraege } });
const ENTFERNT = historie(ereignis('user.removed'));

/** Auskunft gegen feste Antworten: erst das Konto, dann die Historie. */
function aufbau(konto: Antwort, changes?: Antwort, token: () => Promise<string | null> = async () => 'token-konto') {
  const aufrufe: { adresse: string; init: RequestInit }[] = [];
  const auskunft = kontoAuskunft({
    aussteller: AUSSTELLER,
    token,
    fetchImpl: async (adresse, init) => {
      aufrufe.push({ adresse, init });
      const antwort = adresse.includes('/changes/') ? changes : konto;
      if (!antwort) throw new Error('Diese Anfrage war nicht vorgesehen.');
      if (antwort instanceof Error) throw antwort;
      const text = typeof antwort.inhalt === 'string' ? antwort.inhalt : JSON.stringify(antwort.inhalt);
      return new Response(text, { status: antwort.status });
    },
  });
  return { auskunft, aufrufe };
}

async function unklar(konto: Antwort, changes?: Antwort): Promise<UnklarerGrund> {
  try {
    const befund = await aufbau(konto, changes).auskunft(SUB);
    assert.fail(`eindeutig statt unklar: ${befund.art}`);
  } catch (e) {
    assert.ok(e instanceof KontoUnklar, String(e));
    assert.ok(!e.message.includes(SUB), 'Meldung ohne Person');
    return e.grund;
  }
}

test('ein Konto, das es gibt: eine Abfrage, keine Historie', async () => {
  const { auskunft, aufrufe } = aufbau(VORHANDEN);
  assert.deepEqual(await auskunft(SUB), { art: 'vorhanden' });
  assert.equal(aufrufe.length, 1);
  assert.equal(aufrufe[0]?.adresse, `${AUSSTELLER}/v2/users/${SUB}`);
  assert.equal(new Headers(aufrufe[0]?.init.headers).get('authorization'), 'Bearer token-konto');
  assert.equal(aufrufe[0]?.init.redirect, 'error');
});

test('gelöscht nur mit Beleg: nicht gefunden und jüngstes Ereignis user.removed', async () => {
  const { auskunft, aufrufe } = aufbau(NICHT_GEFUNDEN, ENTFERNT);
  assert.deepEqual(await auskunft(SUB), { art: 'geloescht', um: new Date('2026-12-14T09:30:00.123Z') });
  assert.equal(aufrufe[1]?.adresse, `${AUSSTELLER}/management/v1/users/${SUB}/changes/_search`);
  assert.deepEqual(JSON.parse(String(aufrufe[1]?.init.body)), { query: { limit: 1 } });
});

test('nicht gefunden und ohne Historie ist kein Beleg', async () => {
  for (const leer of [{ status: 200, inhalt: {} }, historie()]) {
    assert.deepEqual(await aufbau(NICHT_GEFUNDEN, leer).auskunft(SUB), { art: 'ohne-beleg' });
  }
});

test('meldet das Konto „nicht gefunden“, obwohl die Historie weitergeht, ist das ein Widerspruch', async () => {
  // So sieht ein Datenbankfehler beim Konto aus: scanUser macht daraus „nicht gefunden“.
  assert.equal(await unklar(NICHT_GEFUNDEN, historie(ereignis('user.human.password.check.succeeded'))), 'Widerspruch');
  assert.equal(await unklar(NICHT_GEFUNDEN, historie(ereignis('user.locked'))), 'Widerspruch');
  // Ähnliche Namen zählen nicht.
  assert.equal(await unklar(NICHT_GEFUNDEN, historie(ereignis('user.token.removed'))), 'Widerspruch');
});

test('fehlende Berechtigung ist nie „gibt es nicht“, auch nicht als 404', async () => {
  assert.equal(await unklar(OHNE_ROLLE), 'Berechtigung');
  assert.equal(await unklar(fehler(403, 7, 'AUTH-AWfge', 'No matching permissions found')), 'Berechtigung');
  assert.equal(await unklar(fehler(401, 16, 'APP-Zxfako', 'invalid audience')), 'Berechtigung');
  // Auch dann nicht, wenn erst die Historie daran scheitert.
  assert.equal(await unklar(NICHT_GEFUNDEN, OHNE_ROLLE), 'Berechtigung');
});

test('jeder andere 404 und jede unerwartete Antwort bleibt unklar', async () => {
  const faelle: Antwort[] = [
    { status: 404, inhalt: { code: 5, message: 'unable to set instance using origin' } },
    { status: 404, inhalt: { code: 5, message: 'Not Found', details: [] } },
    // Die Kennung nur im Text zählt nicht.
    { status: 404, inhalt: { code: 5, message: 'User could not be found (QUERY-Dfbg2)' } },
    { status: 404, inhalt: '<html>nicht gefunden</html>' },
    { status: 404, inhalt: '' },
    { status: 500, inhalt: { code: 13, message: 'Errors.Internal' } },
    { status: 503, inhalt: 'upstream connect error' },
    { status: 200, inhalt: {} },
    { status: 200, inhalt: { user: { userId: '999' } } },
    { status: 200, inhalt: null },
  ];
  for (const fall of faelle) assert.equal(await unklar(fall), 'unerwartete Antwort', JSON.stringify(fall));
  // Die passende Kennung, aber mit falschem Status.
  assert.equal(await unklar(fehler(500, 13, 'QUERY-Dfbg2', 'x')), 'unerwartete Antwort');
});

test('eine gestörte Historie bleibt unklar', async () => {
  const faelle: Antwort[] = [
    { status: 500, inhalt: { code: 13 } },
    { status: 404, inhalt: { code: 5 } },
    { status: 200, inhalt: { result: 'viele' } },
    { status: 200, inhalt: '' },
    historie(ereignis('user.removed', 'kein Datum')),
    historie({ eventType: { key: 'EventTypes.user.removed' } }),
    historie(ereignis('user.removed', null)),
  ];
  for (const fall of faelle) assert.equal(await unklar(NICHT_GEFUNDEN, fall), 'unerwartete Antwort', JSON.stringify(fall));
});

test('nicht erreichbar, zu langsam oder ohne Token: unklar mit Grund', async () => {
  assert.equal(await unklar(new TypeError('fetch failed')), 'nicht erreichbar');
  assert.equal(await unklar(NICHT_GEFUNDEN, new TypeError('fetch failed')), 'nicht erreichbar');

  const haengt = kontoAuskunft({
    aussteller: AUSSTELLER,
    token: async () => 'token-konto',
    zeitlimitMs: 20,
    fetchImpl: (_adresse, init) =>
      new Promise((_, abbrechen) => {
        // Hält den Testprozess wach; AbortSignal.timeout allein tut das nicht.
        const wach = setTimeout(() => abbrechen(new Error('nicht abgebrochen')), 5_000);
        init.signal?.addEventListener('abort', () => {
          clearTimeout(wach);
          abbrechen(init.signal?.reason);
        });
      }),
  });
  await assert.rejects(haengt(SUB), (e) => e instanceof KontoUnklar && e.grund === 'Zeitüberschreitung');

  for (const token of [async () => null, async () => Promise.reject(new Error('invalid_client'))]) {
    const { auskunft, aufrufe } = aufbau(VORHANDEN, undefined, token);
    await assert.rejects(auskunft(SUB), (e) => e instanceof KontoUnklar && e.grund === 'Dienstkonto');
    assert.equal(aufrufe.length, 0, 'ohne Token keine Anfrage');
  }
});

test('eine Kennung mit Sonderzeichen ändert den Pfad nicht', async () => {
  const { auskunft, aufrufe } = aufbau({ status: 200, inhalt: { user: { userId: 'a/../b?x=1#y' } } });
  await auskunft('a/../b?x=1#y');
  assert.equal(aufrufe[0]?.adresse, `${AUSSTELLER}/v2/users/a%2F..%2Fb%3Fx%3D1%23y`);
});
