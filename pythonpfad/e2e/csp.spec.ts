import { expect, test, type Page, type Response, type Worker } from '@playwright/test';
import { completeOnboarding, freshAccount, register } from './helpers';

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
 *  - Python läuft im Labor, also starten Worker, Pyodide und WebAssembly
 *    unter der neuen Richtlinie;
 *  - der Worker hat seine eigene, feste Richtlinie (aus `next.config.ts`):
 *    Er erreicht den eigenen Server, aber keinen fremden.
 *
 * Übernommen aus AIPfad und SQLPfad (E05D), ergänzt um den Python-Worker.
 */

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
    if (/Content Security Policy|Refused to (execute|load|connect)/i.test(nachricht.text())) {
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

async function setzeCode(page: Page, code: string): Promise<void> {
  const editor = page.locator('.cm-content').first();
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(code);
}

/** Führt im Labor Python aus und liefert den Worker, in dem es lief. */
async function fuehrePythonAus(page: Page): Promise<Worker> {
  await page.goto('/labor');
  await setzeCode(page, 'print(6 * 7)\n');
  await page.getByRole('button', { name: 'Ausführen' }).click();
  await expect(page.getByText(/^42$/).first()).toBeVisible({ timeout: 120_000 });
  const worker = page.workers().find((kandidat) => kandidat.url().includes('/_next/static/'));
  if (!worker) {
    throw new Error(`Kein Python-Worker gefunden: ${page.workers().map((w) => w.url())}`);
  }
  return worker;
}

test('öffentliche Seiten laufen mit Nonce-CSP ohne Verstoß', async ({ page }) => {
  const beobachtung = await beobachte(page);
  await page.addInitScript(() => localStorage.setItem('pythonpfad-theme', 'dark'));

  for (const adresse of ['/', '/anmelden', '/registrieren', '/offline', '/gibt-es-nicht']) {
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

test('angemeldete Seiten und das Labor laufen mit Nonce-CSP ohne Verstoß', async ({ page }) => {
  const beobachtung = await beobachte(page);
  await register(page, freshAccount());
  await completeOnboarding(page);
  expect(await beobachtung.verstoesse(), 'CSP-Verstöße auf dem Weg zum Lernpfad').toEqual([]);

  for (const adresse of [
    '/lernen',
    '/ueben',
    '/projekte',
    '/wiederholen',
    '/fortschritt',
    '/profil',
    '/labor',
  ]) {
    const antwort = await page.goto(adresse);
    await expect(page).toHaveURL(new RegExp(`${adresse}$`));
    await erwarteSauber(page, beobachtung, antwort, adresse);
  }

  // Worker, Pyodide und WebAssembly: Python muss wirklich rechnen.
  await fuehrePythonAus(page);
  expect(await beobachtung.verstoesse(), 'CSP-Verstöße beim Ausführen').toEqual([]);
  expect(beobachtung.konsole, 'CSP-Meldungen beim Ausführen').toEqual([]);

  // Client-Navigation lädt Seitenbündel nach; 'strict-dynamic' muss das tragen.
  await page.goto('/fortschritt');
  await page.getByRole('link', { name: 'Lernen', exact: true }).first().click();
  await expect(page).toHaveURL(/\/lernen$/);
  await page.waitForLoadState('networkidle');
  expect(await beobachtung.verstoesse(), 'CSP-Verstöße nach Client-Navigation').toEqual([]);
  expect(beobachtung.konsole).toEqual([]);
});

test('der Python-Worker hat eine eigene Richtlinie und erreicht keine fremden Server', async ({
  page,
  request,
  baseURL,
}) => {
  await register(page, freshAccount());
  await completeOnboarding(page);
  const worker = await fuehrePythonAus(page);

  // Gleicher Server unter anderem Namen: für den Browser eine fremde Herkunft.
  // `no-cors` würde ohne CSP eine (undurchsichtige) Antwort liefern.
  const eigen = new URL(baseURL ?? '');
  const fremd = new URL(eigen.href);
  fremd.hostname = eigen.hostname === 'localhost' ? '127.0.0.1' : 'localhost';

  const ergebnis = await worker.evaluate(async (fremdeAdresse) => {
    const verstoesse: string[] = [];
    self.addEventListener('securitypolicyviolation', (ereignis) => {
      verstoesse.push((ereignis as SecurityPolicyViolationEvent).effectiveDirective);
    });
    const eigenerStatus = await fetch('/api/health').then(
      (antwort) => antwort.status,
      () => -1,
    );
    const fremdErreicht = await fetch(fremdeAdresse, { mode: 'no-cors' }).then(
      () => true,
      () => false,
    );
    await new Promise((fertig) => setTimeout(fertig, 200));
    return { eigenerStatus, fremdErreicht, verstoesse };
  }, `${fremd.origin}/api/health`);

  expect(ergebnis.eigenerStatus).toBe(200);
  expect(ergebnis.fremdErreicht, 'Worker erreicht eine fremde Herkunft').toBe(false);
  expect(ergebnis.verstoesse).toContain('connect-src');

  // Die Richtlinie des Workers kommt aus next.config.ts: ohne Nonce, ohne
  // Inline- und data:-Skripte, mit WebAssembly. Ebenso für die Pyodide-Dateien
  // und den Service Worker.
  for (const adresse of [new URL(worker.url()).pathname, '/pyodide/pyodide.mjs', '/sw.js']) {
    const richtlinie = (await request.get(adresse)).headers()['content-security-policy'] ?? '';
    const direktiven = richtlinie.split('; ');
    expect(direktiven, adresse).toContain("script-src 'self' 'wasm-unsafe-eval'");
    expect(direktiven, adresse).toContain("connect-src 'self'");
    expect(richtlinie, adresse).not.toContain("'nonce-");
  }
});
