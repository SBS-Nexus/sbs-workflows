import { expect, test } from '@playwright/test';
import { anmeldenMitZweitemFaktor, kontoMitZweitemFaktor } from './zweiter-faktor';

/**
 * E7.2 (docs/E7-PLAN.md) gegen echten ZITADEL, echte Hub-Datenbank und die
 * Stripe-Attrappe (e2e-konto/stripe-attrappe.mjs): Ein Admin bestellt das
 * Team-Abo, bricht einmal ab, bezahlt in der Testkasse, und der Webhook
 * schaltet Abo und Plätze frei. Im Testportal ändert der Admin die Plätze
 * und kündigt; beides kommt per Webhook zurück und steht im Prüfprotokoll.
 */
if (!process.env.HUB_DATABASE_URL) {
  throw new Error('HUB_DATABASE_URL fehlt: Die Strecke braucht die Datenbank des Hubs.');
}

const STRIPE_ATTRAPPE = 'http://127.0.0.1:3297';
const NAME = `E2E Abo ${Date.now().toString(36)}`;

test.describe.configure({ mode: 'serial' });

test('Webhook ohne gültige Signatur wird abgewiesen', async ({ request }) => {
  const antwort = await request.post('/api/abrechnung/stripe', {
    headers: { 'stripe-signature': 't=1,v1=kaputt', 'content-type': 'application/json' },
    data: { id: 'evt_gefaelscht', type: 'customer.subscription.updated', data: { object: {} } },
  });
  expect(antwort.status()).toBe(400);
});

test('Team-Abo bestellen, abbrechen, bezahlen, Plätze ändern, kündigen', async ({ browser }) => {
  const admin = kontoMitZweitemFaktor();
  const seite = await (await browser.newContext()).newPage();
  await seite.goto('/organisation');
  await seite.getByRole('link', { name: 'Mit Lernpfade-Konto anmelden' }).click();
  await anmeldenMitZweitemFaktor(seite, admin);
  await expect(seite).toHaveURL('/organisation');
  await seite.getByLabel('Name der Organisation').fill(NAME);
  await seite.getByRole('button', { name: 'Organisation anlegen' }).click();
  await expect(seite).toHaveURL(/\/organisation\/e2e-abo-[a-z0-9-]+$/);
  const orgAdresse = new URL(seite.url()).pathname;
  await expect(seite.getByRole('progressbar', { name: '0 von 10 Plätzen für Lernende belegt' })).toBeVisible();

  const abo = seite.getByRole('region', { name: 'Abo', exact: true });
  await expect(abo).toContainText('Testmodus');
  await expect(abo.getByRole('list', { name: 'Abo', exact: true })).toHaveCount(0);

  // Ungültige USt-IdNr.: verständlicher Hinweis, keine Kasse.
  await abo.getByRole('radio', { name: /^Monatlich/ }).check();
  await abo.getByLabel('Plätze für Lernende').fill('5');
  await abo.getByLabel('Unternehmen (für die Rechnung)').fill('E2E Test GmbH');
  await abo.getByLabel('USt-IdNr. (optional)').fill('AT123');
  await abo.getByLabel(/Wir bestellen als Unternehmen/).check();
  await abo.getByRole('button', { name: 'Weiter zur Zahlung' }).click();
  await expect(abo.getByRole('alert')).toContainText('Die USt-IdNr. sieht nicht vollständig aus');
  await expect(seite).toHaveURL(orgAdresse);

  // Gültig: weiter zur Testkasse, dort abbrechen.
  await abo.getByLabel('USt-IdNr. (optional)').fill('DE 123 456 789');
  await abo.getByRole('button', { name: 'Weiter zur Zahlung' }).click();
  await expect(seite).toHaveURL(new RegExp(`^${STRIPE_ATTRAPPE}/kasse/`));
  await expect(seite.getByRole('main')).toContainText('5 Plätze');
  await seite.getByRole('link', { name: 'Abbrechen' }).click();
  await expect(seite).toHaveURL(`${orgAdresse}?abo=abgebrochen#org-abo`);
  await expect(abo.getByRole('status')).toContainText('Es wurde nichts berechnet.');
  await expect(abo.getByRole('list', { name: 'Abo', exact: true })).toHaveCount(0);

  // Zweiter Anlauf mit demselben Kunden; diesmal bezahlen.
  await abo.getByRole('radio', { name: /^Monatlich/ }).check();
  await abo.getByLabel('Plätze für Lernende').fill('5');
  await abo.getByLabel('Unternehmen (für die Rechnung)').fill('E2E Test GmbH');
  await abo.getByLabel(/Wir bestellen als Unternehmen/).check();
  await abo.getByRole('button', { name: 'Weiter zur Zahlung' }).click();
  await expect(seite).toHaveURL(new RegExp(`^${STRIPE_ATTRAPPE}/kasse/`));
  await seite.getByRole('button', { name: 'Bezahlen' }).click();
  await expect(seite).toHaveURL(`${orgAdresse}?abo=danke#org-abo`);
  await expect(abo.getByRole('status')).toContainText('Danke!');
  const stand = abo.getByRole('list', { name: 'Abo', exact: true });
  await expect(stand).toContainText('monatlich');
  await expect(stand).toContainText('aktiv');
  await expect(stand).toContainText(/Plätze für Lernende\s*5/);
  await expect(stand).toContainText('Verlängert sich am');
  await expect(seite.getByRole('progressbar', { name: '0 von 5 Plätzen für Lernende belegt' })).toBeVisible();
  const protokoll = seite.getByRole('region', { name: 'Prüfprotokoll' });
  await expect(protokoll).toContainText('Das Team-Abo ist aktiv: 5 Plätze, monatlich.');
  await expect(protokoll).toContainText('Eine Rechnung wurde bezahlt.');

  // Kundenportal: Plätze auf 8.
  await abo.getByRole('button', { name: 'Abo verwalten' }).click();
  await expect(seite).toHaveURL(new RegExp(`^${STRIPE_ATTRAPPE}/portal/`));
  await seite.getByRole('button', { name: 'Plätze auf 8' }).click();
  await expect(seite).toHaveURL(`${orgAdresse}#org-abo`);
  await expect(stand).toContainText(/Plätze für Lernende\s*8/);
  await expect(seite.getByRole('progressbar', { name: '0 von 8 Plätzen für Lernende belegt' })).toBeVisible();
  await expect(protokoll).toContainText('Die Plätze wurden von 5 auf 8 geändert.');

  // Zahlung scheitert: Hinweis im Abo, Organisation bleibt nutzbar; nachgeholt wieder aktiv.
  await abo.getByRole('button', { name: 'Abo verwalten' }).click();
  await seite.getByRole('button', { name: 'Zahlung scheitert' }).click();
  await expect(seite).toHaveURL(`${orgAdresse}#org-abo`);
  await expect(stand).toContainText('Zahlung offen');
  await expect(protokoll).toContainText('Eine Zahlung ist fehlgeschlagen; der Zahlungsanbieter versucht es erneut.');
  await expect(protokoll).toContainText('Eine Zahlung ist offen; der Zahlungsanbieter versucht es erneut.');
  await expect(seite.getByRole('button', { name: 'Einladungslink erstellen' })).toBeEnabled();
  await abo.getByRole('button', { name: 'Abo verwalten' }).click();
  await seite.getByRole('button', { name: 'Zahlung nachholen' }).click();
  await expect(seite).toHaveURL(`${orgAdresse}#org-abo`);
  await expect(stand).toContainText('aktiv');
  await expect(stand).not.toContainText('Zahlung offen');

  // Kundenportal: kündigen zum Ende der Laufzeit.
  await abo.getByRole('button', { name: 'Abo verwalten' }).click();
  await seite.getByRole('button', { name: 'Kündigen' }).click();
  await expect(seite).toHaveURL(`${orgAdresse}#org-abo`);
  await expect(stand).toContainText('Endet am');
  await expect(stand).toContainText('aktiv');
  await expect(protokoll).toContainText(/Das Abo ist gekündigt und endet am \d{1,2}\. \S+ \d{4}\./);
});
