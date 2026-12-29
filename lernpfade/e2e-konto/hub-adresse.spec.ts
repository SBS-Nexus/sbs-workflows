import { expect, test } from '@playwright/test';

/**
 * Alte Adressen des Hubs (02.12.2026): Anfragen an einen Host aus
 * `HUB_ALTE_HOSTS` führen mit Pfad und Abfrage zur Adresse aus `HUB_URL`.
 * Geprüft am echten Produktionsbuild, also mit Proxy, Matcher und den
 * Werten zur Laufzeit. Der Host kommt hier über `x-forwarded-host`, wie
 * hinter einem vorgeschalteten Proxy.
 */
const ALT = 'alt.lernpfade.test';
const basis = (process.env.HUB_URL ?? '').replace(/\/+$/, '');

test('alte Adresse leitet mit Pfad und Abfrage weiter, sonst bleibt alles, wie es ist', async ({
  request,
}) => {
  expect(basis, 'HUB_URL kommt aus hub.env').not.toBe('');

  const alt = await request.get('/organisation?quelle=lesezeichen', {
    headers: { 'x-forwarded-host': ALT },
    maxRedirects: 0,
  });
  expect(alt.status()).toBe(307);
  // Next.js kürzt ein Ziel auf derselben Origin wie die Anfrage zum Pfad. In der
  // Strecke ist HUB_URL der Testserver selbst; live unterscheiden sich alte und
  // neue Adresse, dort bleibt das Ziel vollständig (Prüfung nach dem Ausrollen).
  const ziel = new URL(alt.headers()['location'] ?? '', alt.url()).href;
  expect(ziel).toBe(`${basis}/organisation?quelle=lesezeichen`);

  const eigene = await request.get('/fortschritt', { maxRedirects: 0 });
  expect(eigene.status()).toBe(200);

  // Schreibende Anfragen laufen nicht durch die Weiterleitung.
  const schreibend = await request.post('/fortschritt', {
    headers: { 'x-forwarded-host': ALT },
    maxRedirects: 0,
  });
  expect(schreibend.status()).not.toBe(307);
  expect(schreibend.headers()['location']).toBeUndefined();
});
