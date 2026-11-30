import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DnsFehler, DOH_STANDARD, dohAdresse, txtAusDaten, txtEintraege } from './dns.ts';

test('DoH-Adresse: HTTPS oder lokale Attrappe, sonst die Voreinstellung', () => {
  assert.equal(dohAdresse(undefined), DOH_STANDARD);
  assert.equal(dohAdresse('https://dns.google/resolve'), 'https://dns.google/resolve');
  assert.equal(dohAdresse('http://127.0.0.1:3299/dns-query'), 'http://127.0.0.1:3299/dns-query');
  assert.equal(dohAdresse('http://boese.example/dns-query'), DOH_STANDARD);
  assert.equal(dohAdresse('kein url'), DOH_STANDARD);
});

test('TXT-Daten: zerlegte und maskierte Zeichenketten', () => {
  assert.equal(txtAusDaten('"lernpfade-verifizierung=abc"'), 'lernpfade-verifizierung=abc');
  assert.equal(txtAusDaten('"lernpfade-" "verifizierung=abc"'), 'lernpfade-verifizierung=abc');
  assert.equal(txtAusDaten('"a\\"b"'), 'a"b');
  assert.equal(txtAusDaten('ohne-anfuehrung'), 'ohne-anfuehrung');
});

const antwort = (json: unknown, status = 200) => async () =>
  new Response(JSON.stringify(json), { status, headers: { 'content-type': 'application/dns-json' } });

test('TXT-Abfrage: nur TXT-Antworten, NXDOMAIN ist leer, Fehler werden DnsFehler', async () => {
  let gefragt = '';
  const werte = await txtEintraege('_lernpfade-verifizierung.firma.de', {
    fetchImpl: async (adresse, init) => {
      gefragt = adresse;
      assert.equal(new Headers(init.headers).get('accept'), 'application/dns-json');
      return antwort({
        Status: 0,
        Answer: [
          { type: 5, data: 'alias.example.' },
          { type: 16, data: '"lernpfade-verifizierung=abc"' },
          { type: 16, data: '"v=spf1 -all"' },
        ],
      })();
    },
  });
  assert.deepEqual(werte, ['lernpfade-verifizierung=abc', 'v=spf1 -all']);
  assert.equal(
    gefragt,
    'https://cloudflare-dns.com/dns-query?name=_lernpfade-verifizierung.firma.de&type=TXT',
  );
  assert.deepEqual(await txtEintraege('x', { fetchImpl: antwort({ Status: 3 }) }), []);
  await assert.rejects(txtEintraege('x', { fetchImpl: antwort({ Status: 2 }) }), DnsFehler);
  await assert.rejects(txtEintraege('x', { fetchImpl: antwort({}, 502) }), DnsFehler);
  await assert.rejects(
    txtEintraege('x', {
      fetchImpl: async () => {
        throw new Error('ECONNRESET');
      },
    }),
    DnsFehler,
  );
  await assert.rejects(
    txtEintraege('x', {
      fristMs: 20,
      fetchImpl: (_a, init) =>
        new Promise((_, ab) => init.signal?.addEventListener('abort', () => ab(new Error('abgebrochen')))),
    }),
    DnsFehler,
  );
});
