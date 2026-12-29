#!/usr/bin/env node
/**
 * E7.4a — VIES-Attrappe für die Strecke „Abo“ (e2e-konto/hub-abo.spec.ts).
 *
 * Beantwortet `POST /check-vat-number` in der Form der EU-Schnittstelle
 * (am 02.12.2026 am Testdienst der EU geprüft). Feste Nummern, keine echten
 * Firmen:
 *
 * - `ATU12345678`: gültig, mit Abfragekennung
 * - `ATU99999999`: ungültig
 * - `ATU00000000`: Land gerade nicht erreichbar
 * - alles andere: ungültig
 *
 * Lauscht nur auf 127.0.0.1.
 */
import { createServer } from 'node:http';

const PORT = Number(process.env.VIES_ATTRAPPE_PORT ?? 3296);
export const KENNUNG = 'WAPIE2E0000001';

function json(antwort, wert) {
  antwort.writeHead(200, { 'content-type': 'application/json' });
  antwort.end(JSON.stringify(wert));
}

createServer((anfrage, antwort) => {
  if (anfrage.url === '/bereit') return antwort.writeHead(200).end('bereit');
  if (anfrage.method !== 'POST' || anfrage.url !== '/check-vat-number') return antwort.writeHead(404).end();
  let daten = '';
  anfrage.on('data', (teil) => {
    daten += teil;
    if (daten.length > 10_000) anfrage.destroy();
  });
  anfrage.on('end', () => {
    let f;
    try {
      f = JSON.parse(daten);
    } catch {
      return json(antwort, { actionSucceed: false, errorWrappers: [{ error: 'INVALID_INPUT' }] });
    }
    if (f.requesterMemberStateCode !== 'DE' || !f.requesterNumber) {
      return json(antwort, { actionSucceed: false, errorWrappers: [{ error: 'INVALID_REQUESTER_INFO' }] });
    }
    const nummer = `${f.countryCode}${f.vatNumber}`;
    if (nummer === 'ATU00000000') return json(antwort, { actionSucceed: false, errorWrappers: [{ error: 'MS_UNAVAILABLE' }] });
    const gueltig = nummer === 'ATU12345678';
    return json(antwort, {
      countryCode: f.countryCode,
      vatNumber: f.vatNumber,
      requestDate: new Date().toISOString(),
      valid: gueltig,
      requestIdentifier: gueltig ? KENNUNG : '',
      name: gueltig ? 'E2E Beispiel GmbH' : '---',
      address: gueltig ? 'Ring 5, 1010 Wien' : '---',
    });
  });
}).listen(PORT, '127.0.0.1');
