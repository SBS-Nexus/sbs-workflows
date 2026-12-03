import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scalewayVersand, versandKonfigAus } from './versand.ts';

/** Testwerte ohne Bedeutung. */
test('Ohne Schlüssel kein Versand', () => {
  assert.equal(versandKonfigAus({}), null);
  assert.equal(versandKonfigAus({ SCW_SECRET_KEY: 'x' }), null);
  const k = versandKonfigAus({ SCW_SECRET_KEY: 'schluessel-ohne-bedeutung', SCW_PROJECT_ID: 'projekt-1' });
  assert.equal(k?.absender, 'info@lernpfade.net');
  assert.equal(k?.antwortAn, 'info@sbsdeutschland.com');
  assert.equal(k?.region, 'fr-par');
});

test('Anfrage an Scaleway: Schlüssel im Kopf, Antwortadresse, Ergebnis ohne Inhalt', async () => {
  const k = versandKonfigAus({ SCW_SECRET_KEY: 'schluessel-ohne-bedeutung', SCW_PROJECT_ID: 'projekt-1' })!;
  const aufrufe: Array<{ url: string; init: RequestInit }> = [];
  const abrufen = (async (url: string, init: RequestInit) => {
    aufrufe.push({ url, init });
    return new Response('{}', { status: aufrufe.length === 1 ? 200 : 403 });
  }) as unknown as typeof fetch;
  const v = scalewayVersand(k, abrufen);
  const mail = { an: 'ada@firma.de', name: 'Ada', betreff: 'B', text: 'T', html: '<p>T</p>' };
  assert.deepEqual(await v.senden(mail), { ok: true });
  assert.deepEqual(await v.senden(mail), { ok: false, status: 403 });
  assert.equal(aufrufe[0]?.url, 'https://api.scaleway.com/transactional-email/v1alpha1/regions/fr-par/emails');
  assert.equal((aufrufe[0]?.init.headers as Record<string, string>)['x-auth-token'], 'schluessel-ohne-bedeutung');
  const koerper = JSON.parse(String(aufrufe[0]?.init.body));
  assert.deepEqual(koerper.to, [{ email: 'ada@firma.de', name: 'Ada' }]);
  assert.equal(koerper.project_id, 'projekt-1');
  assert.deepEqual(koerper.additional_headers, [{ key: 'Reply-To', value: 'info@sbsdeutschland.com' }]);
  assert.equal(koerper.from.email, 'info@lernpfade.net');
  // E7.5a: eigene Antwortadresse je Mail.
  await v.senden({ ...mail, antwortAn: 'ada@firma.de' });
  assert.deepEqual(JSON.parse(String(aufrufe[2]?.init.body)).additional_headers, [{ key: 'Reply-To', value: 'ada@firma.de' }]);
});
