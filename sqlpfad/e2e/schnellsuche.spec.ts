import { expect, test, type Page } from '@playwright/test';
import { erwarteKeineSchwerenAxeBefunde, horizontalOverflow } from './shell-pruefung';
import {
  erwarteBereicheOhneServer,
  erwarteFarbwahlAmKonto,
  erwarteSprung,
  erwarteSucheNurAngemeldet,
  erwarteTastaturbedienung,
  suchfeld,
} from './suche-pruefung';

async function anmelden(page: Page): Promise<void> {
  const kennung = `${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
  await page.goto('/registrieren');
  await page.fill('#name', 'E2E Suche');
  await page.fill('#email', `e2e-suche-${kennung}@beispiel.test`);
  await page.fill('#password', 'nordwind-treppe-hafen-41');
  await page.getByRole('button', { name: /Konto anlegen|Weiter|Los/i }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByRole('button', { name: /Los geht/i }).click();
  await expect(page).toHaveURL(/\/fortschritt$/);
}

/**
 * Schnellsuche sowie Hell und Dunkel (Lernerlebnis, Etappe 3).
 *
 * Das gemeinsame Verhalten steht in `suche-pruefung.ts`, hier stehen die Ziele
 * dieser App.
 */
test('Suche führt zu Inhalten und Bereichen und lässt sich mit Tasten bedienen', async ({
  page,
}) => {
  await erwarteSucheNurAngemeldet(page);
  await anmelden(page);
  await page.goto('/fortschritt');
  await erwarteSprung(page, {
    eingabe: 'null heisst',
    treffer: /^NULL heißt nicht leer/,
    ziel: '**/lernen/lektion-null-heisst-nicht-leer',
  });
  await erwarteSprung(page, {
    eingabe: 'kundenliste',
    treffer: /^Eine Kundenliste/,
    ziel: '**/projekte/projekt-kundenliste',
  });
  await erwarteSprung(page, { eingabe: 'editor', treffer: 'Freie Abfrage', ziel: '**/abfrage' });
  await page.goto('/fortschritt');
  await erwarteTastaturbedienung(page);
  await erwarteBereicheOhneServer(page, 'Wiederholen');
});

test('Angefangenes steht ohne Eingabe oben', async ({ page }) => {
  await anmelden(page);
  await page.goto('/lernen/lektion-was-steht-in-einer-tabelle');
  await page.goto('/fortschritt');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(suchfeld(page)).toBeFocused();
  const weiter = page.getByRole('group', { name: 'Weiterlernen' }).getByRole('option');
  await expect(weiter).toHaveCount(1);
  await expect(weiter).toHaveAccessibleName(/Was in einer Tabelle steht.*begonnen/);
});

test('Hell und Dunkel gilt am Konto, nicht nur im Browser', async ({ page }) => {
  await anmelden(page);
  await erwarteFarbwahlAmKonto(page, '/fortschritt');
});

test('Suchfenster: axe und kein Überlauf, hell und dunkel, bis 320 px', async ({ page }) => {
  await anmelden(page);
  for (const breite of [1280, 320]) {
    for (const schema of ['light', 'dark'] as const) {
      await page.setViewportSize({ width: breite, height: 720 });
      await page.emulateMedia({ colorScheme: schema, reducedMotion: 'reduce' });
      await page.goto('/fortschritt');
      expect(await horizontalOverflow(page), `${breite} px: Kopf`).toBeLessThanOrEqual(0);
      await page
        .getByRole('banner')
        .getByRole('button', { name: /^Suchen/ })
        .click();
      await suchfeld(page).fill('e');
      await expect(page.getByRole('option').first()).toBeVisible();
      await expect(page.getByRole('button', { name: 'Schließen' })).toBeInViewport({ ratio: 1 });
      await erwarteKeineSchwerenAxeBefunde(page, `Suche ${breite} px ${schema}`);
    }
  }
});
