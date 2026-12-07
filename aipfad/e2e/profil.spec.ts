import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { onboardingAbschliessen, registriere, TESTPASSWORT } from './helfer';
import { erwarteKeineSchwerenAxeBefunde } from './shell-pruefung';

/**
 * Profil: Datenauskunft (E04B) und Kontolöschung (E04C) im Produktionsbuild,
 * mit lokaler Anmeldung. Den Weg über das gemeinsame Konto prüft
 * `tests/integration/konto-daten.test.ts`.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('Daten herunterladen und Konto löschen', async ({ page }) => {
  const email = await registriere(page, 'Profil Testperson');
  await onboardingAbschliessen(page);

  await test.step('Profil über „Mehr" erreichen', async () => {
    await page
      .getByRole('banner')
      .getByText('Mehr', { exact: true })
      .filter({ visible: true })
      .click();
    await page.getByRole('banner').getByRole('link', { name: 'Profil', exact: true }).click();
    await expect(page).toHaveURL(/\/profil$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();

    await erwarteKeineSchwerenAxeBefunde(page, 'Profil');
  });

  await test.step('Datei enthält das eigene Konto, aber kein Passwort', async () => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Daten herunterladen' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^aipfad-daten-\d{4}-\d{2}-\d{2}\.json$/);
    const inhalt = await readFile((await download.path())!, 'utf8');
    const datei = JSON.parse(inhalt) as { format: string; konto: { email: string } };
    expect(datei.format).toBe('aipfad-datenauskunft');
    expect(datei.konto.email).toBe(email);
    expect(inhalt).not.toContain(TESTPASSWORT);
    expect(inhalt).not.toContain('scrypt$');
  });

  await test.step('falsches Passwort löscht nichts', async () => {
    await page.getByRole('button', { name: 'Konto löschen' }).click();
    await page.getByLabel('Dein Passwort').fill('falsches-passwort-0000');
    await page.getByLabel('Tippe zur Bestätigung: löschen').fill('löschen');
    await page.getByRole('button', { name: 'Konto endgültig löschen' }).click();
    await expect(
      page.getByText('Das Passwort stimmt nicht. Es wurde nichts gelöscht.'),
    ).toBeVisible();
  });

  await test.step('mit Passwort und Wort ist das Konto weg', async () => {
    await page.getByLabel('Dein Passwort').fill(TESTPASSWORT);
    await page.getByLabel('Tippe zur Bestätigung: löschen').fill('löschen');
    await page.getByRole('button', { name: 'Konto endgültig löschen' }).click();
    await expect(page).toHaveURL(/\/konto-geloescht$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dein Konto ist gelöscht');

    await page.goto('/profil');
    await expect(page).toHaveURL(/\/anmelden/);
    await page.getByLabel('E-Mail-Adresse').fill(email);
    await page.getByLabel('Passwort').fill(TESTPASSWORT);
    await page.getByRole('button', { name: 'Anmelden' }).click();
    await expect(page.getByText('E-Mail-Adresse oder Passwort stimmen nicht.')).toBeVisible();
  });
});
