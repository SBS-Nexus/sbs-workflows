import { expect, test, type Locator } from '@playwright/test';
import { anmeldenMitZweitemFaktor, kontoMitZweitemFaktor } from './zweiter-faktor';

/**
 * E7.2 (docs/E7-PLAN.md) gegen echten ZITADEL, echte Hub-Datenbank und die
 * Stripe-Attrappe (e2e-konto/stripe-attrappe.mjs): Ein Admin bestellt das
 * Team-Abo, bricht einmal ab, bezahlt in der Testkasse, und der Webhook
 * schaltet Abo und Plätze frei. Im Testportal ändert der Admin die Plätze
 * und kündigt; beides kommt per Webhook zurück und steht im Prüfprotokoll.
 *
 * E7.4a: Vorher bestellt dieselbe Organisation einmal mit Sitz in Österreich.
 * Die VIES-Attrappe (e2e-konto/vies-attrappe.mjs) lehnt eine Nummer ab und
 * bestätigt die nächste; die Testkasse zeigt dann Reverse Charge. Beim Kauf
 * mit Sitz in Deutschland steht der Steuersatz in der Kasse.
 */
if (!process.env.HUB_DATABASE_URL) {
  throw new Error('HUB_DATABASE_URL fehlt: Die Strecke braucht die Datenbank des Hubs.');
}

const STRIPE_ATTRAPPE = 'http://127.0.0.1:3297';
const NAME = `E2E Abo ${Date.now().toString(36)}`;

/** Zahlweise, Plätze und Rechnungsdaten ausfüllen (E7.4a: mit Anschrift und Land). */
async function bestellangaben(
  abo: Locator,
  sitz: { firma: string; strasse: string; plz: string; ort: string; land: string; ustId: string },
): Promise<void> {
  await abo.getByRole('radio', { name: /^Monatlich/ }).check();
  await abo.getByLabel('Plätze für Lernende').fill('5');
  await abo.getByLabel('Unternehmen (für die Rechnung)').fill(sitz.firma);
  await abo.getByLabel('Straße und Hausnummer').fill(sitz.strasse);
  await abo.getByLabel('Postleitzahl').fill(sitz.plz);
  await abo.getByLabel('Ort', { exact: true }).fill(sitz.ort);
  await abo.getByLabel('Land', { exact: true }).selectOption(sitz.land);
  await abo.getByLabel(/^USt-IdNr\./).fill(sitz.ustId);
  await abo.getByLabel(/Wir bestellen als Unternehmen/).check();
}

const IN_DE = { firma: 'E2E Test GmbH', strasse: 'In der Dell 19', plz: '69469', ort: 'Weinheim', land: 'DE', ustId: 'DE 123 456 789' };
const IN_AT = { firma: 'E2E Beispiel GmbH', strasse: 'Ring 5', plz: '1010', ort: 'Wien', land: 'AT', ustId: 'AT123' };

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

  // E7.4a, Sitz in Österreich: Format falsch, dann laut VIES ungültig – beides ohne Kasse.
  await bestellangaben(abo, IN_AT);
  await expect(abo.getByLabel('USt-IdNr.', { exact: true })).toHaveAttribute('required', '');
  await abo.getByRole('button', { name: 'Weiter zur Zahlung' }).click();
  await expect(abo.getByRole('alert')).toContainText('Die USt-IdNr. passt nicht zu Österreich');
  await expect(seite).toHaveURL(orgAdresse);
  await abo.getByLabel(/^USt-IdNr\./).fill('ATU99999999');
  await abo.getByRole('button', { name: 'Weiter zur Zahlung' }).click();
  await expect(abo.getByRole('alert')).toContainText('Die USt-IdNr. ATU99999999 ist laut VIES nicht gültig.');
  await expect(seite).toHaveURL(orgAdresse);

  // Gültig laut VIES: Testkasse ohne Umsatzsteuer, mit Hinweis auf der Rechnung; abbrechen.
  await abo.getByLabel(/^USt-IdNr\./).fill('ATU 1234 5678');
  await abo.getByRole('button', { name: 'Weiter zur Zahlung' }).click();
  await expect(seite).toHaveURL(new RegExp(`^${STRIPE_ATTRAPPE}/kasse/`));
  const kasse = seite.getByRole('main');
  await expect(kasse).toContainText('5 Plätze');
  await expect(kasse).toContainText('Rechnung an: E2E Beispiel GmbH, Wien, AT');
  await expect(kasse).toContainText('USt-IdNr.: ATU12345678');
  await expect(kasse).toContainText('Ohne Umsatzsteuer (Reverse Charge)');
  await expect(kasse).toContainText('Hinweis auf der Rechnung: Steuerschuldnerschaft des Leistungsempfängers');
  await seite.getByRole('link', { name: 'Abbrechen' }).click();
  await expect(seite).toHaveURL(`${orgAdresse}?abo=abgebrochen#org-abo`);
  await expect(abo.getByRole('status')).toContainText('Es wurde nichts berechnet.');
  await expect(abo.getByRole('list', { name: 'Abo', exact: true })).toHaveCount(0);
  const protokoll = seite.getByRole('region', { name: 'Prüfprotokoll' });
  await expect(protokoll).toContainText('Die USt-IdNr. ATU99999999 ist laut VIES nicht gültig.');
  await expect(protokoll).toContainText('Die USt-IdNr. ATU12345678 ist laut VIES gültig (Abfrage WAPIE2E0000001).');

  // Zweiter Anlauf mit demselben Kunden, jetzt mit Sitz in Deutschland: 19 %, alte Nummer weg.
  await bestellangaben(abo, IN_DE);
  await expect(abo.getByLabel('USt-IdNr. (freiwillig)')).not.toHaveAttribute('required', '');
  await abo.getByRole('button', { name: 'Weiter zur Zahlung' }).click();
  await expect(seite).toHaveURL(new RegExp(`^${STRIPE_ATTRAPPE}/kasse/`));
  await expect(kasse).toContainText('Rechnung an: E2E Test GmbH, Weinheim, DE');
  await expect(kasse).toContainText('USt-IdNr.: DE123456789');
  await expect(kasse).not.toContainText('ATU12345678');
  await expect(kasse).toContainText('Umsatzsteuer: txr_e2e_19');
  await expect(kasse).not.toContainText('Hinweis auf der Rechnung');
  await seite.getByRole('button', { name: 'Bezahlen' }).click();
  await expect(seite).toHaveURL(`${orgAdresse}?abo=danke#org-abo`);
  await expect(abo.getByRole('status')).toContainText('Danke!');
  const stand = abo.getByRole('list', { name: 'Abo', exact: true });
  await expect(stand).toContainText('monatlich');
  await expect(stand).toContainText('aktiv');
  await expect(stand).toContainText(/Plätze für Lernende\s*5/);
  await expect(stand).toContainText('Verlängert sich am');
  await expect(seite.getByRole('progressbar', { name: '0 von 5 Plätzen für Lernende belegt' })).toBeVisible();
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
