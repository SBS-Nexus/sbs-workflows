import { expect, test } from '@playwright/test';
import { MODELL_VON_LEKTION } from '../src/domain/lektion/modelle';
import { erwarteModellBedienbar } from './buehnen-pruefung';
import { completeOnboarding, freshAccount, register } from './helpers';

/**
 * Kleine Modelle (docs/LERNERLEBNIS.md, Etappe 5): eines je Modul, direkt in
 * der Idee. Sie antworten auf Regler und Knöpfe, auch mit der Tastatur.
 */
test('kleine Modelle antworten sofort und passen auf jedes Telefon', async ({ page }) => {
  const fehler: string[] = [];
  page.on('console', (nachricht) => {
    if (nachricht.type() === 'error') fehler.push(nachricht.text());
  });
  page.on('pageerror', (ausnahme) => fehler.push(ausnahme.message));

  await register(page, freshAccount());
  await completeOnboarding(page);

  const modell = page.locator('[data-modell]');
  const urteil = modell.getByRole('status');
  const regler = (name: string) => modell.getByRole('slider', { name });
  const wahl = (name: string) => modell.getByRole('radio', { name, exact: true });
  const oeffne = (slug: keyof typeof MODELL_VON_LEKTION) => page.goto(`/lernen/${slug}?schritt=1`);

  await test.step('Fehlersuche: Jeder Teil verrät sich anders', async () => {
    await oeffne('eingabe-verarbeitung-ausgabe');
    await expect(urteil).toContainText('Ausgabe 60.');
    await wahl('Verarbeitung').check();
    await expect(urteil).toContainText('Ausgabe 23 statt 60.');
    await regler('Gearbeitet').press('End');
    await expect(urteil).toContainText('Ausgabe 28 statt 160.');
  });

  await test.step('Tische: Teilen ohne Rest', async () => {
    await oeffne('zahlen-und-rechnen');
    await expect(urteil).toContainText('2 volle Tische, 5 Personen');
    await regler('Personen').press('ArrowRight');
    await expect(urteil).toContainText('3 volle Tische, niemand bleibt übrig.');
  });

  await test.step('Treppe: Die weite Grenze oben fängt alles ab', async () => {
    await oeffne('mehrere-faelle-mit-elif');
    await expect(urteil).toContainText('Grundtarif.');
    // Mit den Pfeiltasten von einer Wahl zur nächsten, ohne Maus.
    await wahl('die enge Grenze').press('ArrowRight');
    await expect(wahl('die weite Grenze')).toBeChecked();
    await expect(urteil).toContainText('Es wird Mitteltarif, richtig wäre Grundtarif.');
  });

  await test.step('Drehtür: Ohne Abzug endet die Schleife nie', async () => {
    await oeffne('while-schleife');
    await expect(urteil).toContainText('3 Durchläufe. Bei 10');
    await regler('Abzug je Durchlauf').press('Home');
    await expect(urteil).toContainText('Endlos');
    await regler('Guthaben am Anfang').press('Home');
    await expect(urteil).toContainText('Kein Durchlauf.');
  });

  await test.step('Schließfächer: Das Ende gehört nicht dazu', async () => {
    await oeffne('index-und-ausschnitt');
    await expect(urteil).toContainText('Fach 4 gehört nicht mehr dazu.');
    await regler('Anfang').press('End');
    await expect(urteil).toContainText('Das Ende liegt vor dem Anfang.');
  });

  await test.step('Gästelisten: Umtragen ändert das Ergebnis', async () => {
    await oeffne('mengen');
    await expect(urteil).toHaveText('Ben steht auf beiden Listen.');
    await modell.getByRole('checkbox', { name: 'Dana am Montag' }).check();
    await expect(urteil).toHaveText('Ben und Dana stehen auf beiden Listen.');
    await wahl('montag - dienstag').check();
    await expect(urteil).toHaveText('Ada und Cem stehen am Montag, aber nicht am Dienstag.');
  });

  await test.step('Automat: print() lässt das Ausgabefach leer', async () => {
    await oeffne('parameter-und-rueckgabe');
    await expect(urteil).toContainText('119.0 liegt im Ausgabefach.');
    await wahl('print()').check();
    await expect(urteil).toContainText('deshalb ist preis None.');
  });

  await test.step('Netz: Ohne Netz ist nach dem Fehler Schluss', async () => {
    await oeffne('ausnahmen-abfangen');
    await expect(urteil).toContainText('Das Netz fängt den ValueError');
    await wahl('ohne').check();
    await expect(urteil).toContainText('bricht das ganze Programm');
    await wahl('12').check();
    await expect(urteil).toContainText('Zahl 12');
  });

  for (const slug of Object.keys(MODELL_VON_LEKTION) as (keyof typeof MODELL_VON_LEKTION)[]) {
    await test.step(`${slug}: Breite, Zielgröße, Barrierefreiheit`, async () => {
      await oeffne(slug);
      await erwarteModellBedienbar(page, slug);
    });
  }
  expect(fehler).toEqual([]);
});
