import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { registriere, onboardingAbschliessen } from './helfer';

/**
 * End-to-End-Abdeckung von Stufe 6 (HTTP & APIs). Ein Konto für die ganze
 * serielle Datei: kein Rate-Limit-Bypass.
 */
test.describe.configure({ mode: 'serial' });

let kontext: BrowserContext;
let page: Page;

test.beforeAll(async ({ browser }, testInfo) => {
  kontext = await browser.newContext({
    ...testInfo.project.use,
    baseURL: testInfo.project.use.baseURL,
    locale: 'de-DE',
    reducedMotion: 'reduce',
  });
  page = await kontext.newPage();
  await registriere(page, 'HTTP-Labor-Test');
  await onboardingAbschliessen(page);
});

test.afterAll(async () => {
  await kontext.close();
});

const senden = (): Promise<void> => page.getByRole('button', { name: 'Anfrage senden' }).click();
const aufgabe = (name: string): Promise<void> =>
  page
    .getByRole('navigation', { name: 'Aufgaben des Labors' })
    .getByRole('button', { name })
    .click();

test('Modul und Labor sind erreichbar, vier gelöste Aufgaben ergeben einen gespeicherten Abschluss', async () => {
  // Jede Anfrage des Labors entsteht im Browser. Kein Aufruf darf hinausgehen.
  const fremd: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('werkstatt.example')) fremd.push(r.url());
  });

  await page.goto('/lernen');
  await expect(page.getByRole('heading', { name: 'HTTP & APIs' })).toBeVisible();

  await page.goto('/labs/http-api-lab');
  await expect(
    page.getByRole('heading', { name: 'HTTP-Labor: Anfragen zusammensetzen' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');
  const abschliessen = page.getByRole('button', { name: 'Lab abschließen' });

  await test.step('1. Lesen: 401, dann ungefiltert, dann gelöst', async () => {
    await senden();
    await expect(page.getByText('401 Unauthorized', { exact: true })).toBeVisible();
    await page.getByLabel('API-Schlüssel').selectOption('lesen');
    await senden();
    await expect(page.getByText('200 OK', { exact: true })).toBeVisible();
    await expect(page.getByText(/noch nicht erreicht/)).toBeVisible();
    await page.getByLabel('Pfad und Query').fill('/v1/auftraege?status=offen');
    await senden();
    await expect(page.getByText('Aufgabe gelöst', { exact: true })).toBeVisible();
    await expect(page.getByText('1 von 4 Aufgaben gelöst.')).toBeVisible();
  });

  await test.step('2. Anlegen: 415, 400, 422, gelöst', async () => {
    await aufgabe('Einen Auftrag anlegen');
    await senden();
    await expect(page.getByText('415 Unsupported Media Type', { exact: true })).toBeVisible();
    await page.getByLabel('Content-Type').selectOption('application/json');
    await senden();
    await expect(page.getByText('400 Bad Request', { exact: true })).toBeVisible();
    const body = page.getByLabel('Body', { exact: true });
    await body.fill('{ "titel": "Lampe tauschen", "prioritaet": "dringend" }');
    await senden();
    await expect(page.getByText('422 Unprocessable Content', { exact: true })).toBeVisible();
    await body.fill('{ "titel": "Lampe tauschen", "prioritaet": "hoch" }');
    await senden();
    await expect(page.getByText('Aufgabe gelöst', { exact: true })).toBeVisible();
  });

  await test.step('3. Löschen: 403, gelöst', async () => {
    await aufgabe('Einen Auftrag löschen');
    await senden();
    await expect(page.getByText('403 Forbidden', { exact: true })).toBeVisible();
    await page.getByLabel('API-Schlüssel').selectOption('schreiben');
    await senden();
    await expect(page.getByText('Aufgabe gelöst', { exact: true })).toBeVisible();
    await expect(abschliessen).toHaveCount(0);
  });

  await test.step('4. Verlorene Antwort: doppelt angelegt, aufgeräumt, gelöst', async () => {
    await aufgabe('Wenn die Antwort ausbleibt');
    await senden();
    await expect(
      page.getByText('Zeitüberschreitung, keine Antwort', { exact: true }),
    ).toBeVisible();
    await senden();
    await expect(page.getByText('201 Created', { exact: true })).toBeVisible();
    await page.getByLabel('Methode').selectOption('GET');
    await senden();
    await expect(page.getByText(/steht 2-mal in der Liste/)).toBeVisible();
    await page.getByLabel('Methode').selectOption('DELETE');
    await page.getByLabel('Pfad und Query').fill('/v1/auftraege/19');
    await senden();
    await expect(page.getByText('204 No Content', { exact: true })).toBeVisible();
    await page.getByLabel('Methode').selectOption('GET');
    await page.getByLabel('Pfad und Query').fill('/v1/auftraege');
    await senden();
    await expect(page.getByText('Aufgabe gelöst', { exact: true })).toBeVisible();
  });

  await abschliessen.click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  expect(fremd).toEqual([]);

  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /HTTP-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('375 px: kein Überlauf und keine ernsten Barrierefreiheits-Verstöße, auch mit offener Antwort', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/http-api-lab');
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await senden();
  await expect(page.getByText('401 Unauthorized', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});
