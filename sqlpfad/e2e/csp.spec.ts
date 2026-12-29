import { expect, test, type Page, type Response } from '@playwright/test';

/**
 * E05D: Die CSP erlaubt Skripte nur mit dem Nonce der Anfrage, ohne
 * `unsafe-inline`. Geprüft gegen den Produktionsbuild, denn nur dort fehlt
 * auch `unsafe-eval`:
 *
 *  - keine Seite meldet einen CSP-Verstoß, weder als Ereignis noch in der
 *    Konsole (ein blockiertes Next.js-Skript hieße: Seite reagiert nicht);
 *  - jedes Skript im ausgelieferten HTML trägt den Nonce aus der Kopfzeile.
 *    Was die Next.js-Laufzeit danach selbst nachlädt, trägt ihn nicht und
 *    braucht ihn nicht: `'strict-dynamic'` erlaubt es, und ob etwas
 *    blockiert wurde, zeigen die Verstoßmeldungen;
 *  - das Themen-Skript im Layout läuft wirklich: Für Gäste setzt nur es das
 *    gespeicherte Farbschema;
 *  - die Startseite und die 404-Seite, vorher statisch, rendern jetzt pro
 *    Anfrage und tragen deshalb ebenfalls den Nonce.
 *
 * Übernommen aus AIPfad (E05D).
 */

const PASSWORT = 'nordwind-treppe-hafen-41';

async function meldeAn(page: Page): Promise<void> {
  await page.goto('/registrieren');
  await page.fill('#name', 'Testerin CSP');
  await page.fill(
    '#email',
    `e2e-csp-${Date.now()}-${Math.floor(Math.random() * 10_000)}@beispiel.test`,
  );
  await page.fill('#password', PASSWORT);
  await page.getByRole('button', { name: /Konto anlegen|Weiter|Los/i }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.check('input[name=experience][value=READS_QUERIES]');
  await page.check('input[name=learningGoal][value=REPORTING]');
  await page.getByText('30 Minuten').click();
  await page.getByRole('button', { name: /Los geht/i }).click();
  await expect(page).toHaveURL(/\/fortschritt$/);
}

type Beobachtung = { verstoesse: () => Promise<string[]>; konsole: string[] };

async function beobachte(page: Page): Promise<Beobachtung> {
  // Läuft über das Prüfwerkzeug, nicht als Seitenskript, und unterliegt
  // deshalb nicht selbst der CSP.
  await page.addInitScript(() => {
    const liste: string[] = [];
    (window as unknown as { __cspVerstoesse: string[] }).__cspVerstoesse = liste;
    document.addEventListener('securitypolicyviolation', (ereignis) => {
      liste.push(`${ereignis.effectiveDirective}: ${ereignis.blockedURI || 'inline'}`);
    });
  });
  const konsole: string[] = [];
  page.on('console', (nachricht) => {
    if (/Content Security Policy|Refused to (execute|load)/i.test(nachricht.text())) {
      konsole.push(nachricht.text());
    }
  });
  return {
    konsole,
    verstoesse: () =>
      page.evaluate(
        () => (window as unknown as { __cspVerstoesse?: string[] }).__cspVerstoesse ?? [],
      ),
  };
}

function nonceAusKopfzeile(antwort: Response | null): string {
  const richtlinie = antwort?.headers()['content-security-policy'] ?? '';
  const skripte = richtlinie.split('; ').find((teil) => teil.startsWith('script-src '));
  expect(skripte, 'script-src fehlt').toBeDefined();
  expect(skripte).not.toContain("'unsafe-inline'");
  expect(skripte).not.toContain("'unsafe-eval'");
  const treffer = /'nonce-([^']+)'/.exec(skripte ?? '');
  expect(treffer?.[1], 'Nonce fehlt in script-src').toBeTruthy();
  return treffer?.[1] ?? '';
}

async function erwarteSauber(
  page: Page,
  beobachtung: Beobachtung,
  antwort: Response | null,
  adresse: string,
): Promise<void> {
  const nonce = nonceAusKopfzeile(antwort);
  const html = (await antwort?.text()) ?? '';
  const skriptTags = [...html.matchAll(/<script\b[^>]*>/g)]
    .map((treffer) => treffer[0])
    .filter((tag) => !/type="application\/(ld\+)?json"/.test(tag));
  expect(skriptTags.length, `${adresse}: keine Skripte im HTML`).toBeGreaterThan(0);
  expect(
    skriptTags.filter((tag) => !tag.includes(`nonce="${nonce}"`)),
    `${adresse}: Skripte im HTML ohne den Nonce der Anfrage`,
  ).toEqual([]);

  await page.waitForLoadState('networkidle');
  expect(await beobachtung.verstoesse(), `${adresse}: CSP-Verstöße`).toEqual([]);
  expect(beobachtung.konsole, `${adresse}: CSP-Meldungen in der Konsole`).toEqual([]);
}

test('öffentliche Seiten laufen mit Nonce-CSP ohne Verstoß', async ({ page }) => {
  const beobachtung = await beobachte(page);
  await page.addInitScript(() => localStorage.setItem('sqlpfad-theme', 'dark'));

  for (const adresse of ['/', '/anmelden', '/registrieren', '/gibt-es-nicht']) {
    const antwort = await page.goto(adresse);
    await erwarteSauber(page, beobachtung, antwort, adresse);
    await expect(page.locator('html'), `${adresse}: Themen-Skript lief nicht`).toHaveAttribute(
      'data-theme',
      'dark',
    );
  }
});

test('der Nonce ist bei jedem Aufruf neu', async ({ page }) => {
  const erster = nonceAusKopfzeile(await page.goto('/anmelden'));
  const zweiter = nonceAusKopfzeile(await page.goto('/anmelden'));
  expect(erster).not.toBe(zweiter);
});

test('angemeldete Seiten laufen mit Nonce-CSP ohne Verstoß', async ({ page }) => {
  const beobachtung = await beobachte(page);
  await meldeAn(page);
  expect(await beobachtung.verstoesse(), 'CSP-Verstöße auf dem Weg zum Überblick').toEqual([]);

  for (const adresse of [
    '/fortschritt',
    '/lernen',
    '/ueben',
    '/projekte',
    '/wiederholen',
    '/abfrage',
    '/profil',
  ]) {
    const antwort = await page.goto(adresse);
    await expect(page).toHaveURL(new RegExp(`${adresse}$`));
    await erwarteSauber(page, beobachtung, antwort, adresse);
  }

  // Client-Navigation lädt Seitenbündel nach; 'strict-dynamic' muss das tragen.
  await page.goto('/fortschritt');
  await page.getByRole('link', { name: 'Lernen', exact: true }).first().click();
  await expect(page).toHaveURL(/\/lernen$/);
  await page.waitForLoadState('networkidle');
  expect(await beobachtung.verstoesse(), 'CSP-Verstöße nach Client-Navigation').toEqual([]);
  expect(beobachtung.konsole).toEqual([]);
});
