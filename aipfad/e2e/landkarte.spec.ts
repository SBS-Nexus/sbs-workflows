import { expect, test, type Locator, type Page } from '@playwright/test';
import { erwarteKeineSchwerenAxeBefunde, horizontalOverflow } from './shell-pruefung';

/**
 * Wissenslandkarte nach Themenfeldern (Lernerlebnis, Etappe 3).
 *
 * Die Seite steht auch ohne Anmeldung offen. Der Test legt deshalb kein Konto
 * an und belastet die Grenze für Registrierungen nicht.
 */

const KARTE = '/wissenslandkarte';

const blick = (page: Page): Locator => page.locator('#blick');
const marke = (page: Page, name: string): Locator =>
  page.locator('.karten-feld').getByRole('link', { name, exact: true });

test('Ein Begriff im Blick zeigt, worauf er aufbaut und wohin er führt', async ({ page }) => {
  await page.goto(KARTE);
  await expect(page.locator('.karten-feld')).toHaveCount(7);
  await expect(page.locator('.karten-feld[open]')).toHaveCount(1);
  await expect(blick(page).getByRole('heading', { name: 'Wähle einen Begriff' })).toBeVisible();

  await blick(page).getByRole('link', { name: 'Halluzination', exact: true }).click();
  await expect(page).toHaveURL(/\?begriff=halluzination$/);
  await expect(blick(page).getByRole('heading', { level: 2 })).toHaveText('Halluzination');
  await expect(blick(page)).toBeFocused();
  // Das Feld des Begriffs ist aufgegangen, der Begriff darin hervorgehoben.
  await expect(marke(page, 'Halluzination')).toHaveAttribute('aria-current', 'true');
  // Verbundene Begriffe in zugeklappten Feldern meldet das Feld selbst.
  await expect(
    page
      .locator('.karten-feld:not([open])')
      .getByText(/verbunden$/)
      .first(),
  ).toBeVisible();

  // Weiter zu einem Begriff, der darauf aufbaut, und mit „Zurück" wieder her.
  const naechster = blick(page).getByRole('list', { name: 'Führt zu' }).getByRole('link').last();
  const name = await naechster.textContent();
  await naechster.click();
  await expect(blick(page).getByRole('heading', { level: 2 })).toHaveText(name!);
  await expect(
    blick(page)
      .getByRole('list', { name: 'Baut auf' })
      .getByRole('link', { name: 'Halluzination' }),
  ).toBeVisible();
  await page.goBack();
  await expect(blick(page).getByRole('heading', { level: 2 })).toHaveText('Halluzination');

  // Die Adresse lässt sich weitergeben.
  await page.reload();
  await expect(blick(page).getByRole('heading', { level: 2 })).toHaveText('Halluzination');
});

test('Am Telefon springt die Seite zum Begriff und bleibt kurz', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(KARTE);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(3500);
  const letzter = page.locator('.karten-feld[open] .karten-begriff').last();
  const name = await letzter.textContent();
  await letzter.click();
  await expect(blick(page)).toBeFocused();
  await expect(blick(page).getByRole('heading', { level: 2 })).toHaveText(name!);
  await expect(blick(page).getByRole('heading', { level: 2 })).toBeInViewport();
});

test('Mit der Maus am Rechner bleibt die Karte stehen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto(KARTE);
  const ziel = page.locator('.karten-feld[open] .karten-begriff').last();
  await ziel.scrollIntoViewIfNeeded();
  const vorher = await ziel.boundingBox();
  await ziel.click();
  await expect(ziel).toHaveAttribute('aria-current', 'true');
  expect((await ziel.boundingBox())!.y).toBeCloseTo(vorher!.y, 0);
  await expect(blick(page).getByRole('heading', { level: 2 })).toBeInViewport();
});

test('Ohne JavaScript führen dieselben Verweise zum selben Ergebnis', async ({ browser }) => {
  const kontext = await browser.newContext({ javaScriptEnabled: false });
  const seite = await kontext.newPage();
  await seite.goto(KARTE);
  await blick(seite).getByRole('link', { name: 'Halluzination', exact: true }).click();
  await expect(seite).toHaveURL(/\?begriff=halluzination#blick$/);
  await expect(blick(seite).getByRole('heading', { level: 2 })).toHaveText('Halluzination');
  await expect(marke(seite, 'Halluzination')).toBeVisible();
  await kontext.close();
});

test('Startseite und Glossar führen zum Begriff auf der Karte', async ({ page }) => {
  await page.goto('/glossar');
  await page.getByRole('link', { name: 'Halluzination auf der Karte zeigen' }).click();
  await expect(blick(page).getByRole('heading', { level: 2 })).toHaveText('Halluzination');
  await blick(page).getByRole('link', { name: 'Im Glossar ansehen' }).click();
  await expect(page).toHaveURL(/\/glossar#halluzination$/);

  await page.goto('/');
  const knoten = page.locator('a[href^="/wissenslandkarte?begriff="]').first();
  const name = await knoten.textContent();
  await knoten.click();
  await expect(blick(page).getByRole('heading', { level: 2 })).toHaveText(name!);

  // Eine Adresse mit unbekanntem Begriff zeigt einfach die Karte.
  await page.goto(`${KARTE}?begriff=gibt-es-nicht`);
  await expect(blick(page).getByRole('heading', { name: 'Wähle einen Begriff' })).toBeVisible();
});

test('axe und kein Überlauf, hell und dunkel, bis 320 px', async ({ page }) => {
  for (const breite of [1280, 768, 320]) {
    for (const schema of ['light', 'dark'] as const) {
      await page.setViewportSize({ width: breite, height: 860 });
      await page.emulateMedia({ colorScheme: schema, reducedMotion: 'reduce' });
      await page.goto(`${KARTE}?begriff=halluzination`);
      expect(await horizontalOverflow(page), `${breite} px ${schema}`).toBeLessThanOrEqual(0);
      await erwarteKeineSchwerenAxeBefunde(page, `Karte ${breite} px ${schema}`);
    }
  }
});
