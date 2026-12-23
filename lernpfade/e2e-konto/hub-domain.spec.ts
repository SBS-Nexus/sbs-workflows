import { expect, test } from '@playwright/test';
import { anmeldenBeimKonto, testkonten } from './konto';
import { anmeldenMitZweitemFaktor, kontoMitZweitemFaktor } from './zweiter-faktor';

/**
 * E5.4 (docs/E5-PLAN.md) gegen echten ZITADEL und echte Hub-Datenbank: Ein
 * Admin bestätigt die Testdomain `aipfad.test` über einen TXT-Eintrag (in der
 * DNS-Attrappe), eine Person mit bestätigter Adresse dieser Domain tritt
 * selbst bei. Ohne bestätigte Adresse kommt niemand so weit: Die Anmeldung
 * verlangt erst die Bestätigung, und der Dienst lehnt ab
 * (`domains.integration.test.ts`). Zum Schluss wird die Domain wieder
 * entfernt, damit andere Strecken kein Angebot sehen.
 */
if (!process.env.HUB_DATABASE_URL) {
  throw new Error('HUB_DATABASE_URL fehlt: Die Strecke braucht die Datenbank des Hubs.');
}

const DNS_ATTRAPPE = 'http://127.0.0.1:3299';
const NAME = `E2E Domain ${Date.now().toString(36)}`;

test.describe.configure({ mode: 'serial' });

test('Domain per TXT bestätigen, per Domain beitreten, Protokoll, Domain entfernen', async ({ browser, request }) => {
  const admin = kontoMitZweitemFaktor();
  const { bestaetigt: lernend } = testkonten();

  // Admin legt die Organisation an.
  const adminSeite = await (await browser.newContext()).newPage();
  await adminSeite.goto('/organisation');
  await adminSeite.getByRole('link', { name: 'Mit Lernpfade-Konto anmelden' }).click();
  await anmeldenMitZweitemFaktor(adminSeite, admin);
  await expect(adminSeite).toHaveURL('/organisation');
  await adminSeite.getByLabel('Name der Organisation').fill(NAME);
  await adminSeite.getByRole('button', { name: 'Organisation anlegen' }).click();
  await expect(adminSeite).toHaveURL(/\/organisation\/e2e-domain-[a-z0-9-]+$/);
  const orgAdresse = new URL(adminSeite.url()).pathname;

  // Freemail lässt sich nicht beanspruchen.
  const domainFeld = adminSeite.getByLabel('Domain eurer Firma');
  await domainFeld.fill('gmail.com');
  await adminSeite.getByRole('button', { name: 'Domain hinzufügen' }).click();
  await expect(adminSeite.getByRole('main').getByRole('alert')).toContainText('lassen sich nicht beanspruchen');

  // Testdomain hinzufügen: wartet auf den DNS-Eintrag.
  await domainFeld.fill('AIPFAD.test');
  await adminSeite.getByRole('button', { name: 'Domain hinzufügen' }).click();
  const domains = adminSeite.getByRole('list', { name: 'Domains' });
  await expect(domains).toContainText('aipfad.test');
  await expect(domains).toContainText('wartet auf den DNS-Eintrag');
  const eintrag = adminSeite.getByRole('group', { name: 'DNS-Eintrag für aipfad.test' });
  const txtName = await eintrag.getByLabel('Name des TXT-Eintrags').inputValue();
  const txtWert = await eintrag.getByLabel('Wert des TXT-Eintrags').inputValue();
  expect(txtName).toBe('_lernpfade-verifizierung.aipfad.test');
  expect(txtWert).toMatch(/^lernpfade-verifizierung=[A-Za-z0-9_-]{24}$/);

  // Prüfen ohne Eintrag: verständlicher Hinweis, nicht bestätigt.
  await eintrag.getByRole('button', { name: 'Eintrag prüfen' }).click();
  await expect(eintrag.getByRole('alert')).toContainText('noch kein TXT-Eintrag');

  // Die Firma legt den TXT-Eintrag an; jetzt klappt die Prüfung.
  const gesetzt = await request.post(`${DNS_ATTRAPPE}/eintrag`, {
    data: { name: txtName, werte: ['v=spf1 -all', txtWert] },
  });
  expect(gesetzt.status()).toBe(204);
  await eintrag.getByRole('button', { name: 'Eintrag prüfen' }).click();
  await expect(domains).toContainText('Beitritt an');
  await expect(adminSeite.getByRole('group', { name: 'DNS-Eintrag für aipfad.test' })).toHaveCount(0);

  // Person mit bestätigter Adresse @aipfad.test: Angebot auf /organisation, beitreten.
  const lernSeite = await (await browser.newContext()).newPage();
  await lernSeite.goto('/organisation');
  await lernSeite.getByRole('link', { name: 'Mit Lernpfade-Konto anmelden' }).click();
  await anmeldenBeimKonto(lernSeite, lernend);
  await expect(lernSeite).toHaveURL('/organisation');
  const firma = lernSeite.getByRole('list', { name: 'Organisationen deiner Firma' });
  await expect(firma).toContainText(`${NAME} nimmt Personen mit einer Adresse @aipfad.test auf.`);
  await lernSeite.getByRole('button', { name: `${NAME} beitreten` }).click();
  await expect(lernSeite).toHaveURL(orgAdresse);
  await expect(lernSeite.getByRole('heading', { name: 'Du lernst hier mit' })).toBeVisible();
  await lernSeite.goto('/organisation');
  await expect(lernSeite.getByRole('list', { name: 'Organisationen deiner Firma' })).toHaveCount(0);

  // Admin: neues Mitglied, Platz belegt, Protokoll.
  await adminSeite.reload();
  await expect(adminSeite.getByRole('list', { name: 'Mitglieder' })).toContainText('Ada Testkonto');
  await expect(adminSeite.getByRole('progressbar', { name: '1 von 10 Plätzen für Lernende belegt' })).toBeVisible();
  const protokoll = adminSeite.getByRole('region', { name: 'Prüfprotokoll' });
  await expect(protokoll).toContainText('hat die Domain aipfad.test über DNS bestätigt.');
  await expect(protokoll).toContainText('Ada Testkonto ist über die Domain aipfad.test als Lernend beigetreten.');

  // Beitritt ausschalten, wieder einschalten, Domain entfernen; das Mitglied bleibt.
  await adminSeite.getByRole('button', { name: 'Beitritt über aipfad.test ausschalten' }).click();
  await expect(domains).toContainText('Beitritt aus');
  adminSeite.once('dialog', (dialog) => void dialog.accept());
  await adminSeite.getByRole('button', { name: 'aipfad.test entfernen' }).click();
  await expect(adminSeite.getByRole('list', { name: 'Domains' })).toHaveCount(0);
  await expect(adminSeite.getByRole('list', { name: 'Mitglieder' })).toContainText('Ada Testkonto');
  await expect(protokoll).toContainText('hat die Domain aipfad.test entfernt.');

  // Die Person verlässt die Organisation wieder, damit andere Strecken sauber starten.
  await lernSeite.goto(orgAdresse);
  lernSeite.once('dialog', (dialog) => void dialog.accept());
  await lernSeite.getByRole('button', { name: 'Organisation verlassen' }).click();
  await expect(lernSeite).toHaveURL('/organisation');
});

test('Ohne bestätigte Adresse keine Anmeldung und damit kein Beitritt', async ({ page }) => {
  const { unbestaetigt } = testkonten();
  await page.goto('/organisation');
  await page.getByRole('link', { name: 'Mit Lernpfade-Konto anmelden' }).click();
  await anmeldenBeimKonto(page, unbestaetigt);
  await expect(page).toHaveURL(/\/verify/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('E-Mail-Adresse bestätigen');
  await page.goto('/organisation');
  await expect(page.getByRole('list', { name: 'Organisationen deiner Firma' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Mit Lernpfade-Konto anmelden' })).toBeVisible();
});
