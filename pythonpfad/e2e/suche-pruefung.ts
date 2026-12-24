import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Gemeinsame Prüfungen für Schnellsuche sowie Hell und Dunkel im Browser.
 *
 * KANONISCH ist `docs/learning-shell/suche-pruefung.ts`; jede App führt eine
 * bytegleiche Kopie unter `e2e/suche-pruefung.ts` (geprüft von
 * `scripts/check-learning-shell.mjs`).
 */

export function suchfeld(page: Page): Locator {
  return page
    .getByRole('dialog', { name: 'Schnellsuche' })
    .getByRole('combobox', { name: 'Suchen und springen' });
}

/** Öffnen, tippen, Enter: führt zum besten Treffer. Danach ist alles zu. */
export async function erwarteSprung(
  page: Page,
  { eingabe, treffer, ziel }: { eingabe: string; treffer: string | RegExp; ziel: string | RegExp },
): Promise<void> {
  await page
    .getByRole('banner')
    .getByRole('button', { name: /^Suchen/ })
    .click();
  const feld = suchfeld(page);
  await expect(feld).toBeFocused();
  await feld.fill(eingabe);
  const oben = page.getByRole('dialog', { name: 'Schnellsuche' }).getByRole('option').first();
  await expect(oben).toHaveAccessibleName(treffer);
  await expect(oben).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await page.waitForURL(ziel);
  await expect(page.getByRole('dialog', { name: 'Schnellsuche' })).toBeHidden();
}

/** Tastenkürzel, Pfeiltasten, Escape und Rückgabe des Fokus. */
export async function erwarteTastaturbedienung(page: Page): Promise<void> {
  const oeffner = page.getByRole('banner').getByRole('button', { name: /^Suchen/ });
  await oeffner.focus();
  await page.keyboard.press('ControlOrMeta+k');
  const feld = suchfeld(page);
  await expect(feld).toBeFocused();

  const zeilen = page.getByRole('dialog', { name: 'Schnellsuche' }).getByRole('option');
  await expect(zeilen.first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(zeilen.first()).toHaveAttribute('aria-selected', 'false');
  await expect(zeilen.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(feld).toHaveAttribute(
    'aria-activedescendant',
    (await zeilen.nth(1).getAttribute('id')) ?? '',
  );

  await feld.fill('xyzxyzxyz');
  await expect(page.getByText(/Dazu findet sich nichts/)).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(feld).toBeHidden();
  await expect(oeffner).toBeFocused();
}

/**
 * Der Knopf wechselt sofort, und die Wahl steht am Konto: Auch nach dem Laden
 * mit leerem Speicher im Browser bleibt sie bestehen.
 */
export async function erwarteFarbwahlAmKonto(page: Page, pfad: string): Promise<void> {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(pfad);
  const schalter = page.getByRole('banner').getByRole('button', { name: /Farbschema umschalten/ });
  await expect(schalter).toHaveAccessibleName(/Aktuell: Hell/);
  const flaeche = await schalter.boundingBox();
  expect(Math.min(flaeche?.width ?? 0, flaeche?.height ?? 0)).toBeGreaterThanOrEqual(44);

  await waehleFarbschema(page, 'dark');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  // Zurück zu dem, was das Gerät zeigt: Es gilt wieder das System.
  const gespeichert = antwortDerAktion(page);
  await schalter.click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.+/);
  await gespeichert;
  await page.reload();
  await expect(schalter).toHaveAccessibleName(/Aktuell: Hell/);
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.+/);
}

/** Wechselt mit dem Knopf im Kopf und wartet, bis die Wahl gespeichert ist. */
export async function waehleFarbschema(page: Page, schema: 'light' | 'dark'): Promise<void> {
  const schalter = page.getByRole('banner').getByRole('button', { name: /Farbschema umschalten/ });
  const gespeichert = antwortDerAktion(page);
  await schalter.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', schema);
  await gespeichert;
}

function antwortDerAktion(page: Page): Promise<unknown> {
  return page.waitForResponse(
    (antwort) =>
      antwort.request().method() === 'POST' && 'next-action' in antwort.request().headers(),
  );
}

/** Fällt der Server aus, sagt die Suche das und findet die Bereiche trotzdem. */
export async function erwarteBereicheOhneServer(page: Page, bereich: string): Promise<void> {
  await page.route('**/api/suche', (route) => route.abort());
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByText(/Inhalte lassen sich gerade nicht laden/)).toBeVisible();
  await suchfeld(page).fill(bereich);
  await expect(
    page.getByRole('dialog', { name: 'Schnellsuche' }).getByRole('option').first(),
  ).toHaveAccessibleName(bereich);
  await page.keyboard.press('Escape');
  await page.unroute('**/api/suche');
}

/** Ohne Anmeldung gibt die Schnittstelle nichts heraus. */
export async function erwarteSucheNurAngemeldet(page: Page): Promise<void> {
  const antwort = await page.request.get('/api/suche');
  expect(antwort.status()).toBe(401);
  expect(antwort.headers()['cache-control']).toContain('no-store');
  expect(await antwort.json()).not.toHaveProperty('entries');
}
