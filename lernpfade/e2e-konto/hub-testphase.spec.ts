import pg from 'pg';
import { expect, test } from '@playwright/test';
import { anmeldenMitZweitemFaktor, kontoMitZweitemFaktor } from './zweiter-faktor';

/**
 * E7.3 (docs/E7-PLAN.md) gegen echten ZITADEL und echte Hub-Datenbank: Eine
 * neue Organisation zeigt das Ende ihrer Testphase, kurz davor einen
 * deutlichen Hinweis und danach, was weiter geht. Die Uhr wird nicht
 * verstellt, sondern das Ende in der Datenbank verschoben – das ist dieselbe
 * Spalte, die der Dienst liest.
 */
const adresse = process.env.HUB_DATABASE_URL;
if (!adresse) throw new Error('HUB_DATABASE_URL fehlt: Die Strecke braucht die Datenbank des Hubs.');

const NAME = `E2E Testphase ${Date.now().toString(36)}`;
const TAG = 24 * 60 * 60 * 1000;

async function setzeEnde(kuerzel: string, ende: Date): Promise<void> {
  const client = new pg.Client({ connectionString: adresse });
  await client.connect();
  try {
    const r = await client.query('UPDATE organizations SET "trialEndsAt" = $1 WHERE slug = $2', [ende, kuerzel]);
    expect(r.rowCount, 'genau eine Organisation').toBe(1);
  } finally {
    await client.end();
  }
}

test('Testphase: Ende sichtbar, Hinweis kurz davor, danach lesen ohne Einladen', async ({ page }) => {
  await page.goto('/organisation');
  await page.getByRole('link', { name: 'Mit Lernpfade-Konto anmelden' }).click();
  await anmeldenMitZweitemFaktor(page, kontoMitZweitemFaktor());
  await expect(page).toHaveURL('/organisation');
  await page.getByLabel('Name der Organisation').fill(NAME);
  await page.getByRole('button', { name: 'Organisation anlegen' }).click();
  await expect(page).toHaveURL(/\/organisation\/e2e-testphase-[a-z0-9-]+$/);
  const kuerzel = new URL(page.url()).pathname.split('/').pop() ?? '';

  // Frisch angelegt: ruhiger Hinweis mit Datum, kein Kasten.
  await expect(page.getByText(/Kostenlose Testphase bis \d{1,2}\. \S+ \d{4} \(noch 30 Tage\)\./)).toBeVisible();
  await expect(page.getByRole('status', { name: 'Testphase' })).toHaveCount(0);

  // Sechs Tage vor dem Ende: deutlicher Hinweis, Einladen geht noch.
  await setzeEnde(kuerzel, new Date(Date.now() + 6 * TAG + 60 * 60 * 1000));
  await page.reload();
  const hinweis = page.getByRole('status', { name: 'Testphase' });
  await expect(hinweis).toContainText(/Die Testphase endet (in \d Tagen|morgen)\./);
  await expect(hinweis).toContainText('alle Daten bleiben erhalten');
  await expect(page.getByRole('button', { name: 'Einladungslink erstellen' })).toBeVisible();

  // Nach dem Ende: lesen ja, einladen nein, im Prüfprotokoll vermerkt.
  await setzeEnde(kuerzel, new Date(Date.now() - 60 * 1000));
  await page.reload();
  await expect(hinweis).toContainText('Die Testphase ist beendet.');
  await expect(hinweis).toContainText('Mitglieder lernen weiter');
  const einladen = page.getByRole('region', { name: 'Einladen' });
  await expect(einladen).toContainText('Die Testphase ist beendet. Mit einem Abo lädt eure Organisation wieder ein');
  await expect(page.getByRole('button', { name: 'Einladungslink erstellen' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Prüfprotokoll' })).toContainText(/Die Testphase ist am .+ beendet\./);
  // Bestellen bleibt möglich (Abrechnung im Testmodus für alle Organisationen der Strecke).
  await expect(page.getByRole('button', { name: 'Weiter zur Zahlung' })).toBeVisible();
});
