import { expect, test } from '@playwright/test';
import { onboardingAbschliessen, registriere } from './helfer';
import { erwarteKeineSchwerenAxeBefunde, horizontalOverflow } from './shell-pruefung';
import {
  erwarteBereicheOhneServer,
  erwarteFarbwahlAmKonto,
  erwarteSprung,
  erwarteSucheNurAngemeldet,
  erwarteTastaturbedienung,
  suchfeld,
} from './suche-pruefung';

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
  await registriere(page);
  await onboardingAbschliessen(page);
  await page.goto('/pfad');
  await erwarteSprung(page, {
    eingabe: 'was ist aipfad',
    treffer: /^Was ist AIPfad\?/,
    ziel: '**/lektion/was-ist-aipfad/1',
  });
  await erwarteSprung(page, {
    eingabe: 'mcp-labor',
    treffer: /^MCP-Labor/,
    ziel: '**/labs/mcp-labor',
  });
  await erwarteSprung(page, {
    eingabe: 'installieren',
    treffer: 'Setup',
    ziel: '**/setup',
  });
  // Ein Begriff führt zu seiner Erklärung im Glossar.
  await erwarteSprung(page, {
    eingabe: 'halluzination',
    treffer: /^Halluzination/,
    ziel: /glossar#/,
  });
  await expect(page.locator('#halluzination')).toBeInViewport();
  await page.goto('/pfad');
  await erwarteTastaturbedienung(page);
  await erwarteBereicheOhneServer(page, 'Wiederholen');
});

test('Angefangenes steht ohne Eingabe oben', async ({ page }) => {
  await registriere(page);
  await onboardingAbschliessen(page);
  await page.goto('/lektion/was-ist-aipfad/2');
  await page.goto('/pfad');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(suchfeld(page)).toBeFocused();
  const weiter = page.getByRole('group', { name: 'Weiterlernen' }).getByRole('option');
  await expect(weiter).toHaveCount(1);
  await expect(weiter).toHaveAccessibleName(/Was ist AIPfad.*begonnen/);
});

test('Hell und Dunkel gilt am Konto, nicht nur im Browser', async ({ page }) => {
  await registriere(page);
  await onboardingAbschliessen(page);
  await erwarteFarbwahlAmKonto(page, '/pfad');
});

test('Suchfenster: axe und kein Überlauf, hell und dunkel, bis 320 px', async ({ page }) => {
  await registriere(page);
  await onboardingAbschliessen(page);
  for (const breite of [1280, 320]) {
    for (const schema of ['light', 'dark'] as const) {
      await page.setViewportSize({ width: breite, height: 720 });
      await page.emulateMedia({ colorScheme: schema, reducedMotion: 'reduce' });
      await page.goto('/pfad');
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
