import { expect, test } from '@playwright/test';
import { MODELL_VON_LEKTION } from '../src/domain/lektion/modelle';
import { erwarteModellBedienbar } from './buehnen-pruefung';

/**
 * Kleine Modelle (docs/LERNERLEBNIS.md, Etappe 5): eines je Modul, direkt in
 * der Idee. Sie antworten auf Regler und Knöpfe, auch mit der Tastatur, und
 * brauchen keinen Übungsserver.
 */
const PASSWORT = 'nordwind-treppe-hafen-41';

test('kleine Modelle antworten sofort und passen auf jedes Telefon', async ({ page }) => {
  test.setTimeout(120_000);
  const fehler: string[] = [];
  page.on('console', (nachricht) => {
    if (nachricht.type() === 'error') fehler.push(nachricht.text());
  });
  page.on('pageerror', (ausnahme) => fehler.push(ausnahme.message));

  await page.goto('/registrieren');
  await page.fill('#name', 'Testerin Muster');
  await page.fill(
    '#email',
    `e2e-modelle-${Date.now()}-${Math.floor(Math.random() * 10_000)}@beispiel.test`,
  );
  await page.fill('#password', PASSWORT);
  await page.getByRole('button', { name: /Konto anlegen|Weiter|Los/i }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByRole('button', { name: /Los geht/i }).click();
  await expect(page).toHaveURL(/\/fortschritt$/);

  const modell = page.locator('[data-modell]');
  const urteil = modell.getByRole('status');
  const regler = (name: string) => modell.getByRole('slider', { name, exact: true });
  const wahl = (name: string) => modell.getByRole('radio', { name, exact: true });
  const oeffne = (slug: keyof typeof MODELL_VON_LEKTION) => page.goto(`/lernen/${slug}?schritt=1`);

  await test.step('Drei Antworten: = NULL behält nichts', async () => {
    await oeffne('lektion-null-heisst-nicht-leer');
    await expect(urteil).toContainText('sondern unbekannt');
    // Mit den Pfeiltasten von einer Wahl zur nächsten, ohne Maus.
    await wahl("Stadt = 'Mannheim'").press('ArrowRight');
    await expect(wahl('Stadt = NULL')).toBeChecked();
    await expect(urteil).toContainText('Keine Zeile bleibt.');
    await wahl('Stadt IS NULL').check();
    await expect(modell.getByRole('row', { name: 'Elif Yilmaz NULL wahr bleibt' })).toBeVisible();
  });

  await test.step('Reihenfolge: Der Alias entsteht erst im dritten Schritt', async () => {
    await oeffne('lektion-verarbeitungsreihenfolge');
    await expect(modell.getByRole('columnheader', { name: 'Stundensatz' })).toBeVisible();
    await regler('Schritt').press('ArrowRight');
    await expect(urteil).toContainText('WHERE wirft eine Zeile hinaus.');
    await regler('Schritt').press('End');
    await expect(modell.getByRole('columnheader', { name: 'Tagessatz' })).toBeVisible();
    await expect(modell.getByRole('row').nth(1)).toContainText('Paul Denk');
  });

  await test.step('JOIN: LEFT behält, wer keinen Auftrag hat', async () => {
    await oeffne('lektion-auch-die-ohne-gegenstueck');
    await expect(urteil).toContainText('3 Zeilen.');
    await wahl('LEFT JOIN').check();
    await expect(modell.getByRole('row', { name: 'Elif Yilmaz NULL' })).toBeVisible();
    await wahl('LEFT JOIN + IS NULL').check();
    await expect(urteil).toContainText('1 Zeile.');
  });

  await test.step('Transaktion: ROLLBACK nimmt zurück, ohne BEGIN nicht', async () => {
    await oeffne('lektion-alles-oder-nichts');
    const knopf = (name: string) => modell.getByRole('button', { name, exact: true });
    await knopf('BEGIN').click();
    await knopf('UPDATE').click();
    await expect(urteil).toContainText('Nur du siehst die Änderung.');
    await knopf('ROLLBACK').click();
    await expect(urteil).toContainText('als wäre nichts geschehen');
    await knopf('UPDATE').click();
    await expect(urteil).toContainText('Ohne BEGIN gilt die Änderung sofort.');
    await knopf('ROLLBACK').click();
    await expect(urteil).toContainText('Fehler 3903');
    await knopf('Von vorn').click();
    await expect(urteil).toContainText('Noch nichts geschehen.');
  });

  await test.step('Kalender: Ein Tag über Neujahr ist auch ein Jahr', async () => {
    await oeffne('lektion-mit-datum-rechnen');
    await expect(urteil).toContainText('1 Tag, und trotzdem 1 Monat und 1 Jahr.');
    await regler('Ende').press('Home');
    await expect(urteil).toContainText('rückwärts: −6 Tage.');
  });

  await test.step('Mengen: UNION ALL behält Doppelungen', async () => {
    await oeffne('lektion-ergebnisse-kombinieren');
    await expect(urteil).toContainText('4 Zeilen.');
    await wahl('UNION ALL').check();
    await regler('Kleinmaterial in A').press('End');
    await expect(urteil).toContainText('8 Zeilen.');
  });

  await test.step('Fenster: OVER () sieht alles', async () => {
    await oeffne('lektion-laufende-summen');
    await expect(urteil).toContainText('200 + 50 + 100 = 350');
    await wahl('OVER ()').check();
    await expect(urteil).toContainText('100 von 500, also 20 Prozent');
  });

  await test.step('Register: Ein Index macht aus einer Million zwanzig', async () => {
    await oeffne('lektion-indizes');
    await expect(urteil).toContainText('alle 1.000.000 Zeilen');
    await regler('Indizes').press('ArrowRight');
    await expect(urteil).toContainText('in etwa 20 Schritten');
    await regler('Indizes').press('End');
    await expect(urteil).toContainText('an 6 Stellen');
  });

  for (const slug of Object.keys(MODELL_VON_LEKTION) as (keyof typeof MODELL_VON_LEKTION)[]) {
    await test.step(`${slug}: Breite, Zielgröße, Barrierefreiheit`, async () => {
      await oeffne(slug);
      await erwarteModellBedienbar(page, slug);
    });
  }
  expect(fehler).toEqual([]);
});
