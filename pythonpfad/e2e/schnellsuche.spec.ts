import { expect, test } from '@playwright/test';
import { completeOnboarding, freshAccount, register } from './helpers';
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
  await register(page, freshAccount());
  await completeOnboarding(page);
  await page.goto('/fortschritt');
  await erwarteSprung(page, { eingabe: 'code-labor', treffer: /^Code-Labor/, ziel: '**/labor' });
  await erwarteSprung(page, {
    eingabe: 'wiederhol',
    treffer: /^Wiederholen/,
    ziel: '**/wiederholen',
  });
  await erwarteSprung(page, {
    eingabe: 'was ist ein programm',
    treffer: /^Was ist ein Programm/,
    ziel: '**/lernen/was-ist-ein-programm',
  });
  await page.goto('/fortschritt');
  await erwarteTastaturbedienung(page);
  await erwarteBereicheOhneServer(page, 'Wiederholen');
});

test('Angefangenes steht ohne Eingabe oben', async ({ page }) => {
  await register(page, freshAccount());
  await completeOnboarding(page);
  // Der Beginn wird im Browser gemeldet, sobald die Lektion bereit ist.
  const gemeldet = page.waitForResponse((antwort) => antwort.request().method() === 'POST');
  await page.goto('/lernen/was-ist-ein-programm');
  await gemeldet;
  await page.goto('/fortschritt');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(suchfeld(page)).toBeFocused();
  const weiter = page.getByRole('group', { name: 'Weiterlernen' }).getByRole('option');
  await expect(weiter).toHaveCount(1);
  await expect(weiter).toHaveAccessibleName(/Was ist ein Programm.*begonnen/);
});

test('Hell und Dunkel gilt am Konto, nicht nur im Browser', async ({ page }) => {
  await register(page, freshAccount());
  await completeOnboarding(page);
  await erwarteFarbwahlAmKonto(page, '/fortschritt');
});

test('Suchfenster: axe und kein Überlauf, hell und dunkel, bis 320 px', async ({ page }) => {
  await register(page, freshAccount());
  await completeOnboarding(page);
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
