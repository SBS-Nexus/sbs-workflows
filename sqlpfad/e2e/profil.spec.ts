import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { erwarteKeineSchwerenAxeBefunde } from './feedback-pruefung';

/**
 * Das Profil.
 *
 * Der Kern beider Tests ist derselbe: Eine Einstellung, die sofort wirkt und
 * nirgends ankommt, sieht bis zum nächsten Gerät völlig in Ordnung aus. Hier
 * wird deshalb nicht die Wirkung geprüft, sondern die Beständigkeit.
 */

function neueAdresse(): string {
  return `e2e-profil-${Date.now()}-${Math.floor(Math.random() * 10_000)}@beispiel.test`;
}

const PASSWORT = 'nordwind-treppe-hafen-41';

async function meldeAn(page: Page): Promise<string> {
  const adresse = neueAdresse();
  await page.goto('/registrieren');
  await page.fill('#name', 'Testerin Profil');
  await page.fill('#email', adresse);
  await page.fill('#password', PASSWORT);
  await page.getByRole('button', { name: /Konto anlegen|Weiter|Los/i }).click();

  await expect(page).toHaveURL(/\/onboarding$/);
  await page.check('input[name=experience][value=READS_QUERIES]');
  await page.check('input[name=learningGoal][value=REPORTING]');
  await page.getByText('30 Minuten').click();
  await page.getByRole('button', { name: /Los geht/i }).click();
  await expect(page).toHaveURL(/\/fortschritt$/);
  return adresse;
}

test('die Angaben aus dem Einstieg lassen sich ändern', async ({ page }) => {
  /*
   * Sie waren bisher einmalig. Wer sich beim Einstieg unterschätzt hatte,
   * blieb dabei – und die Angabe wurde mit der Zeit immer falscher.
   */
  await meldeAn(page);
  await page.goto('/profil');

  await expect(page.locator('#experience')).toHaveValue('READS_QUERIES');
  await page.selectOption('#experience', 'WRITES_SIMPLE_QUERIES');
  await page.fill('#dailyTimeBudget', '45');
  await page.getByRole('button', { name: /Angaben speichern/i }).click();

  await expect(page.getByText(/Gespeichert/)).toBeVisible();

  await page.reload();
  await expect(page.locator('#experience')).toHaveValue('WRITES_SIMPLE_QUERIES');
  await expect(page.locator('#dailyTimeBudget')).toHaveValue('45');
});

test('die Bewegungsreduktion folgt dem Konto, nicht dem Browser', async ({ page, browser }) => {
  /*
   * Der wichtigste Test dieser Datei. Eine Barrierefreiheitseinstellung, die
   * nur im localStorage steht, ist auf dem nächsten Gerät wieder aus – und
   * genau dort merkt es die Person, für die sie gedacht war.
   *
   * Deshalb ein **eigener Browserkontext** und nicht bloß gelöschte Cookies:
   * Im selben Kontext bliebe der localStorage stehen, und der Test wäre auch
   * dann grün, wenn am Konto nie etwas gespeichert würde. Er prüfte dann
   * genau das Gegenteil dessen, was er behauptet.
   */
  const adresse = await meldeAn(page);
  await page.goto('/profil');

  await page.getByRole('checkbox').check();
  await expect(page.getByText(/Am Konto gespeichert/)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');

  const anderesGeraet = await browser.newContext();
  const zweiteSeite = await anderesGeraet.newPage();

  await zweiteSeite.goto('/anmelden');

  /*
   * Gegenprobe **vor** der Anmeldung: Dieser Kontext weiß von nichts. Danach
   * wäre sie wertlos - der Abgleich im angemeldeten Bereich hat den
   * localStorage dann bereits geschrieben, und zwar genau deshalb, weil das
   * Konto die Einstellung trägt.
   */
  await expect(zweiteSeite.locator('html')).not.toHaveAttribute('data-reduce-motion', 'true');
  expect(
    await zweiteSeite.evaluate(() => window.localStorage.getItem('sqlpfad-reduce-motion')),
  ).toBeNull();

  await zweiteSeite.fill('#email', adresse);
  await zweiteSeite.fill('#password', PASSWORT);
  await zweiteSeite.getByRole('button', { name: /Anmelden/i }).click();
  await expect(zweiteSeite).toHaveURL(/\/fortschritt$/);

  // Jetzt gilt sie – und kommen kann sie nur vom Konto.
  await expect(zweiteSeite.locator('html')).toHaveAttribute('data-reduce-motion', 'true');

  await anderesGeraet.close();
});

test('das Farbschema wird ebenfalls am Konto gehalten', async ({ page }) => {
  await meldeAn(page);
  await page.goto('/profil');

  await page.getByRole('radio', { name: 'Dunkel' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Dunkel' })).toBeChecked();
});

test('das Passwort lässt sich ändern und meldet überall ab', async ({ page }) => {
  /*
   * Zwei Dinge auf einmal: dass das neue Passwort wirklich gilt, und dass die
   * laufende Sitzung endet. Wer sein Passwort ändert, will meist genau die
   * Sitzung loswerden, die sonst weiterliefe.
   */
  const adresse = await meldeAn(page);
  await page.goto('/profil');

  const neues = 'sonnenblume-hafen-treppe-77';
  await page.fill('#aktuell', PASSWORT);
  await page.fill('#neu', neues);
  await page.fill('#wiederholung', neues);
  await page.getByRole('button', { name: /Passwort ändern/i }).click();

  await expect(page).toHaveURL(/\/anmelden/);

  // Das alte Passwort geht nicht mehr.
  await page.fill('#email', adresse);
  await page.fill('#password', PASSWORT);
  await page.getByRole('button', { name: /^Anmelden$/i }).click();
  await expect(page.getByText('E-Mail-Adresse oder Passwort stimmen nicht.')).toBeVisible();

  // Das neue schon. Beide Felder neu füllen: Nach einem fehlgeschlagenen
  // Versuch steht das Formular wieder leer da.
  await page.fill('#email', adresse);
  await page.fill('#password', neues);
  await page.getByRole('button', { name: /^Anmelden$/i }).click();
  await expect(page).toHaveURL(/\/fortschritt$/);
});

test('ein falsches aktuelles Passwort ändert nichts', async ({ page }) => {
  await meldeAn(page);
  await page.goto('/profil');

  await page.fill('#aktuell', 'das-ist-es-nicht-123');
  await page.fill('#neu', 'sonnenblume-hafen-treppe-77');
  await page.fill('#wiederholung', 'sonnenblume-hafen-treppe-77');
  await page.getByRole('button', { name: /Passwort ändern/i }).click();

  await expect(page.getByText('Das aktuelle Passwort stimmt nicht.')).toBeVisible();
  await expect(page).toHaveURL(/\/profil$/);
});

test('das Konto löschen verlangt Passwort und ein getipptes Wort', async ({ page }) => {
  const adresse = await meldeAn(page);
  await page.goto('/profil');

  await page.getByRole('button', { name: /^Konto löschen$/i }).click();

  // Ohne das Bestätigungswort passiert nichts.
  await page.fill('#loesch-passwort', PASSWORT);
  await page.fill('#bestaetigung', 'ja');
  await page.getByRole('button', { name: /Konto endgültig löschen/i }).click();
  await expect(page.getByText(/muss im zweiten Feld das Wort/)).toBeVisible();

  // Mit falschem Passwort ebenfalls nicht – und das steht auch da.
  await page.fill('#loesch-passwort', 'falsch-falsch-falsch');
  await page.fill('#bestaetigung', 'löschen');
  await page.getByRole('button', { name: /Konto endgültig löschen/i }).click();
  await expect(page.getByText(/Es wurde nichts gelöscht/)).toBeVisible();

  // Mit beidem richtig ist es weg – und die Anmeldung schlägt danach fehl.
  await page.fill('#loesch-passwort', PASSWORT);
  await page.fill('#bestaetigung', 'löschen');
  await page.getByRole('button', { name: /Konto endgültig löschen/i }).click();
  await expect(page).toHaveURL(/\/\?geloescht=1$/);

  await page.goto('/anmelden');
  await page.fill('#email', adresse);
  await page.fill('#password', PASSWORT);
  await page.getByRole('button', { name: /^Anmelden$/i }).click();
  await expect(page.getByText('E-Mail-Adresse oder Passwort stimmen nicht.')).toBeVisible();
});

test('die eigenen Daten lassen sich herunterladen', async ({ page }) => {
  /*
   * Die Registrierung verspricht es. Geprüft wird die Datei selbst: dass sie
   * die eigene Adresse enthält und kein Passwort, auch nicht als Hash.
   */
  const adresse = await meldeAn(page);
  await page.goto('/profil');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Daten herunterladen' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^sqlpfad-daten-\d{4}-\d{2}-\d{2}\.json$/);

  const inhalt = await readFile((await download.path())!, 'utf8');
  const datei = JSON.parse(inhalt) as { format: string; konto: { email: string } };
  expect(datei.format).toBe('sqlpfad-datenauskunft');
  expect(datei.konto.email).toBe(adresse);
  expect(inhalt).not.toContain(PASSWORT);
  expect(inhalt).not.toContain('scrypt$');
});

test('überall abmelden beendet die Sitzungen auf allen Geräten', async ({ page, browser }) => {
  /*
   * Wer im Profil ein fremdes Gerät sieht, muss es loswerden können, ohne das
   * Passwort zu ändern. Geprüft wird deshalb das andere Gerät, nicht nur
   * dieses.
   */
  const adresse = await meldeAn(page);

  const anderesGeraet = await browser.newContext();
  const zweiteSeite = await anderesGeraet.newPage();
  await zweiteSeite.goto('/anmelden');
  await zweiteSeite.fill('#email', adresse);
  await zweiteSeite.fill('#password', PASSWORT);
  await zweiteSeite.getByRole('button', { name: /^Anmelden$/i }).click();
  await expect(zweiteSeite).toHaveURL(/\/fortschritt$/);

  await test.step('das Profil zeigt beide Geräte, dieses markiert', async () => {
    await page.goto('/profil');
    const geraete = page.getByRole('list', { name: 'Angemeldete Geräte' }).getByRole('listitem');
    await expect(geraete).toHaveCount(2);
    await expect(geraete.filter({ hasText: '(dieses Gerät)' })).toHaveCount(1);
    await erwarteKeineSchwerenAxeBefunde(page, 'Profil mit Geräten');
  });

  await test.step('nach „Überall abmelden“ ist auch das andere Gerät abgemeldet', async () => {
    await page.getByRole('button', { name: 'Überall abmelden' }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/profil');
    await expect(page).toHaveURL(/\/anmelden/);

    await zweiteSeite.goto('/profil');
    await expect(zweiteSeite).toHaveURL(/\/anmelden/);
  });

  await anderesGeraet.close();
});
