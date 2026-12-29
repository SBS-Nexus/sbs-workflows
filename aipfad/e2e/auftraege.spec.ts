import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { AUFTRAEGE } from '../src/content/auftraege';
import { aufgabeLoesen, onboardingAbschliessen, registriere } from './helfer';

/**
 * Aufträge aus dem Betrieb (docs/LERNERLEBNIS.md, Etappe 4): vom Zettel über
 * jedes Ziel bis zum Ergebnis, dazu Größe, Umbruch und Barrierefreiheit.
 *
 * Alle Prüfungen teilen sich EIN Konto und bauen aufeinander auf.
 */

test.describe.configure({ mode: 'serial' });

/** Hat die meisten Aufgabenformen, darunter das Terminal und die Lücken. */
const AUFTRAG = AUFTRAEGE.find((auftrag) => auftrag.slug === 'anfahrt-skript')!;
const SEITE = `/auftraege/${AUFTRAG.slug}`;

let kontext: BrowserContext;
let page: Page;
const fehler: string[] = [];

test.beforeAll(async ({ browser }, testInfo) => {
  kontext = await browser.newContext({
    ...testInfo.project.use,
    baseURL: testInfo.project.use.baseURL,
    locale: 'de-DE',
    reducedMotion: 'reduce',
  });
  page = await kontext.newPage();
  page.on('console', (nachricht) => {
    if (nachricht.type() === 'error') fehler.push(nachricht.text());
  });
  page.on('pageerror', (ausnahme) => fehler.push(ausnahme.message));
  await registriere(page, 'Aufträge');
  await onboardingAbschliessen(page);
});

test.afterAll(async () => {
  await kontext.close();
});

test('Ohne Anmeldung führt ein Auftrag zur Anmeldung und danach zurück', async ({
  page: fremd,
}) => {
  await fremd.goto(`${SEITE}/1`);
  await expect(fremd).toHaveURL(
    new RegExp(`/anmelden\\?ziel=${encodeURIComponent(`${SEITE}/1`)}$`),
  );
});

test('Der Lernpfad führt über einen passenden Auftrag zur Übersicht', async () => {
  await page.goto('/pfad');
  const teil = page.getByRole('region', { name: 'Aus dem Betrieb' });
  await expect(teil.getByRole('link', { name: AUFTRAEGE[0]!.titel })).toBeVisible();
  await teil.getByRole('link', { name: 'Alle Aufträge' }).click();
  await expect(page).toHaveURL(/\/auftraege$/);

  await expect(page.getByText(`0 von ${AUFTRAEGE.length} Aufträgen erledigt`)).toBeVisible();
  await expect(page.locator('.lp-stage-slip-card')).toHaveCount(AUFTRAEGE.length);
  // Genau ein Vorschlag, und trotzdem ist nichts gesperrt.
  await expect(page.getByText('Passt jetzt')).toHaveCount(1);
  await page.getByRole('link', { name: AUFTRAG.titel }).click();
  await expect(page.getByRole('heading', { level: 1, name: AUFTRAG.titel })).toBeVisible();
});

test('Ein Auftrag geht vom Zettel über jedes Ziel zum Ergebnis', async () => {
  await page.goto(`${SEITE}/${AUFTRAG.ziele.length + 2}`);
  await expect(page.getByText('Noch nicht ganz')).toBeVisible();
  // Was noch fehlt, wird genannt, die Lösung aber nicht verraten.
  for (const ziel of AUFTRAG.ziele) {
    await expect(page.getByText(`Fehlt noch: ${ziel.ziel}`)).toBeVisible();
    await expect(page.getByText(ziel.stueck.text)).toHaveCount(0);
  }

  await page.goto(`${SEITE}/1`);
  await expect(page.getByRole('listitem').filter({ hasText: ', noch offen' })).toHaveCount(
    AUFTRAG.ziele.length,
  );
  await page.getByRole('link', { name: 'Anfangen' }).click();

  for (const [index, ziel] of AUFTRAG.ziele.entries()) {
    await expect(page).toHaveURL(new RegExp(`${SEITE}/${index + 2}$`));
    await expect(page.getByText(ziel.stueck.text)).toHaveCount(0);
    await aufgabeLoesen(page, ziel.aufgabe.slug);
    await expect(page.getByText(ziel.stueck.text)).toBeVisible();
    await expect(
      page
        .getByRole('navigation', { name: 'Schritte dieses Auftrags' })
        .getByRole('link', { name: `Ziel ${index + 1}, bestanden` }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Weiter', exact: true }).click();
  }

  await expect(page.getByRole('heading', { name: 'Auftrag erledigt' })).toBeVisible();
  for (const ziel of AUFTRAG.ziele) {
    await expect(page.getByRole('heading', { name: ziel.stueck.titel })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Der nächste Zettel' })).toBeVisible();
});

test('Erledigt steht danach überall: Zettel, Übersicht und Fortschritt', async () => {
  await page.goto(`${SEITE}/1`);
  const zettel = page.getByRole('region', { name: 'Der Auftrag' });
  await expect(zettel.getByText('Erledigt', { exact: true })).toBeVisible();
  await expect(zettel.getByRole('listitem').filter({ hasText: ', erledigt' })).toHaveCount(
    AUFTRAG.ziele.length,
  );

  await page.goto('/auftraege');
  await expect(page.getByText(`1 von ${AUFTRAEGE.length} Aufträgen erledigt`)).toBeVisible();
  await expect(page.getByRole('link', { name: AUFTRAG.titel })).toContainText('Erledigt');

  await page.goto('/fortschritt');
  await expect(
    page.getByRole('region', { name: 'Deine Aufträge' }).getByRole('link', {
      name: AUFTRAG.titel,
    }),
  ).toContainText(`Alle ${AUFTRAG.ziele.length} Ziele erreicht`);
});

test('Unbekannte Aufträge und Schritte gibt es nicht', async () => {
  for (const adresse of ['/auftraege/gibt-es-nicht/1', `${SEITE}/0`, `${SEITE}/99`, `${SEITE}/x`]) {
    const antwort = await page.request.get(adresse);
    expect(antwort.status(), adresse).toBe(404);
  }
});

test('Zettel passen auf jede Breite, Ziele sind gut zu treffen, axe findet nichts', async () => {
  const seiten = ['/auftraege', `${SEITE}/1`, `${SEITE}/${AUFTRAG.ziele.length + 2}`];
  for (const farbe of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: farbe, reducedMotion: 'reduce' });
    for (const [breite, hoehe] of [
      [320, 640],
      [1280, 900],
    ] as const) {
      await page.setViewportSize({ width: breite, height: hoehe });
      for (const seite of seiten) {
        const ort = `${seite} bei ${breite} px, ${farbe}`;
        await page.goto(seite);
        await expect(page.getByRole('heading', { level: 1 }), ort).toHaveCount(1);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          ort,
        ).toBeLessThanOrEqual(breite);
        const hoehen = await page
          .locator('a.lp-stage-goal, a.lp-stage-slip-card, main a.lp-stage-row')
          .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
        expect(Math.min(...hoehen, 44), ort).toBeGreaterThanOrEqual(44);
        const { violations } = await new AxeBuilder({ page }).include('main').analyze();
        expect(
          violations.map((befund) => `${befund.id}: ${befund.nodes[0]?.html}`),
          ort,
        ).toEqual([]);
      }
    }
  }
});

test('Während der ganzen Zeit blieb die Konsole ohne Fehler', () => {
  expect(fehler.filter((meldung) => !meldung.includes('404'))).toEqual([]);
});
