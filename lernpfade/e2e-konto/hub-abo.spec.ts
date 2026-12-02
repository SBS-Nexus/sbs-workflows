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
 *
 * E7.5a: Eine zweite Organisation fragt ein Angebot für Unternehmen an,
 * zieht es zurück und fragt erneut. Die Seite `/angebote` der Attrappe
 * spielt SBS Deutschland: Angebot angenommen, das Abo per Rechnung kommt
 * per Webhook (ohne Metadaten, nur über den Kunden), später ist eine
 * Rechnung überfällig.
 */
if (!process.env.HUB_DATABASE_URL) {
  throw new Error('HUB_DATABASE_URL fehlt: Die Strecke braucht die Datenbank des Hubs.');
}

const STRIPE_ATTRAPPE = 'http://127.0.0.1:3297';
const NAME = `E2E Abo ${Date.now().toString(36)}`;

/** Zahlweise, Plätze und Rechnungsdaten ausfüllen (E7.4a: mit Anschrift und Land). */
async function bestellangaben(
  bestellung: Locator,
  sitz: { firma: string; strasse: string; plz: string; ort: string; land: string; ustId: string },
): Promise<void> {
  await bestellung.getByRole('radio', { name: /^Monatlich/ }).check();
  await bestellung.getByLabel('Plätze für Lernende').fill('5');
  await rechnungsangaben(bestellung, sitz);
  await bestellung.getByLabel(/Wir bestellen als Unternehmen/).check();
}

async function rechnungsangaben(
  formular: Locator,
  sitz: { firma: string; strasse: string; plz: string; ort: string; land: string; ustId: string },
): Promise<void> {
  await formular.getByLabel('Unternehmen (für die Rechnung)').fill(sitz.firma);
  await formular.getByLabel('Straße und Hausnummer').fill(sitz.strasse);
  await formular.getByLabel('Postleitzahl').fill(sitz.plz);
  await formular.getByLabel('Ort', { exact: true }).fill(sitz.ort);
  await formular.getByLabel('Land', { exact: true }).selectOption(sitz.land);
  await formular.getByLabel(/^USt-IdNr\./).fill(sitz.ustId);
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
  // E7.5a: Unter dem Team-Abo steht das Angebot für Unternehmen, zugeklappt.
  const bestellung = abo.getByRole('form', { name: 'Team-Abo bestellen' });
  await expect(abo.getByRole('form', { name: 'Angebot anfordern' })).toBeHidden();

  // E7.4a, Sitz in Österreich: Format falsch, dann laut VIES ungültig – beides ohne Kasse.
  await bestellangaben(bestellung, IN_AT);
  await expect(bestellung.getByLabel('USt-IdNr.', { exact: true })).toHaveAttribute('required', '');
  await abo.getByRole('button', { name: 'Weiter zur Zahlung' }).click();
  await expect(abo.getByRole('alert')).toContainText('Die USt-IdNr. passt nicht zu Österreich');
  await expect(seite).toHaveURL(orgAdresse);
  // Nach der Rückfrage bleibt alles stehen: Land, Bestätigung und die übrigen Angaben.
  await expect(bestellung.getByLabel('Land', { exact: true })).toHaveValue('AT');
  await expect(bestellung.getByLabel(/Wir bestellen als Unternehmen/)).toBeChecked();
  await expect(bestellung.getByLabel('Ort', { exact: true })).toHaveValue('Wien');
  await bestellung.getByLabel(/^USt-IdNr\./).fill('ATU99999999');
  await abo.getByRole('button', { name: 'Weiter zur Zahlung' }).click();
  await expect(abo.getByRole('alert')).toContainText('Die USt-IdNr. ATU99999999 ist laut VIES nicht gültig.');
  await expect(seite).toHaveURL(orgAdresse);

  // Gültig laut VIES: Testkasse ohne Umsatzsteuer, mit Hinweis auf der Rechnung; abbrechen.
  await bestellung.getByLabel(/^USt-IdNr\./).fill('ATU 1234 5678');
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
  await bestellangaben(bestellung, IN_DE);
  await expect(bestellung.getByLabel('USt-IdNr. (freiwillig)')).not.toHaveAttribute('required', '');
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

test('Angebot für Unternehmen anfordern, zurückziehen, annehmen lassen, Rechnung überfällig', async ({ browser }) => {
  const admin = kontoMitZweitemFaktor();
  const seite = await (await browser.newContext()).newPage();
  await seite.goto('/organisation');
  await seite.getByRole('link', { name: 'Mit Lernpfade-Konto anmelden' }).click();
  await anmeldenMitZweitemFaktor(seite, admin);
  await expect(seite).toHaveURL('/organisation');
  await seite.getByLabel('Name der Organisation').fill(`${NAME} Konzern`);
  await seite.getByRole('button', { name: 'Organisation anlegen' }).click();
  await expect(seite).toHaveURL(/\/organisation\/e2e-abo-[a-z0-9-]+-konzern$/);
  const orgAdresse = new URL(seite.url()).pathname;

  const abo = seite.getByRole('region', { name: 'Abo', exact: true });
  const protokoll = seite.getByRole('region', { name: 'Prüfprotokoll' });
  const firma = `${NAME} Konzern AG`;
  const anfordern = async () => {
    await abo.getByText('Angebot für Unternehmen anfordern').click();
    const angebot = abo.getByRole('form', { name: 'Angebot anfordern' });
    await expect(angebot.getByLabel('Plätze für Lernende')).toHaveAttribute('min', '50');
    await angebot.getByLabel('Plätze für Lernende').fill('60');
    await rechnungsangaben(angebot, { firma, strasse: 'Allee 1', plz: '10115', ort: 'Berlin', land: 'DE', ustId: '' });
    await angebot.getByLabel('Bestellnummer (freiwillig)').fill('PO-E2E-17');
    await angebot.getByLabel('Nachricht (freiwillig)').fill('Start im Januar');
    await angebot.getByLabel(/Wir fragen als Unternehmen oder Organisation an/).check();
    await angebot.getByRole('button', { name: 'Angebot anfordern' }).click();
    await expect(abo.getByRole('status')).toContainText(/Angebot angefragt: 60 Plätze, am \d{1,2}\. \S+ \d{4} von .+ \(Bestellnummer PO-E2E-17\)/);
    await expect(abo.getByRole('form', { name: 'Team-Abo bestellen' })).toHaveCount(0);
  };

  await anfordern();
  await expect(protokoll).toContainText('hat ein Angebot für 60 Plätze angefragt (Bestellnummer PO-E2E-17).');
  await abo.getByRole('button', { name: 'Anfrage zurückziehen' }).click();
  await expect(abo.getByRole('form', { name: 'Team-Abo bestellen' })).toBeVisible();
  await expect(protokoll).toContainText('hat die Angebotsanfrage für 60 Plätze zurückgezogen.');
  await anfordern();

  // SBS Deutschland sieht den Kunden mit Bestellnummer und erstellt das Angebot; der Kunde nimmt an.
  const dashboard = await seite.context().newPage();
  await dashboard.goto(`${STRIPE_ATTRAPPE}/angebote`);
  await expect(dashboard.getByRole('main')).toContainText(`${firma} · Bestellnummer: PO-E2E-17`);
  await dashboard.getByRole('button', { name: `Angebot angenommen: ${firma}` }).click();
  await expect(dashboard).toHaveURL(`${STRIPE_ATTRAPPE}/angebote`);

  await seite.goto(orgAdresse);
  const stand = abo.getByRole('list', { name: 'Abo', exact: true });
  await expect(stand).toContainText(/Unternehmen\s*·\s*jährlich/);
  await expect(stand).toContainText('aktiv');
  await expect(stand).toContainText(/Plätze für Lernende\s*60/);
  await expect(stand).toContainText('per Rechnung, 30 Tage Zahlungsziel');
  await expect(abo.getByRole('button', { name: 'Anfrage zurückziehen' })).toHaveCount(0);
  await expect(seite.getByRole('progressbar', { name: '0 von 60 Plätzen für Lernende belegt' })).toBeVisible();
  await expect(protokoll).toContainText('Das Abo für Unternehmen ist aktiv: 60 Plätze, jährlich, Zahlung per Rechnung.');
  await expect(protokoll).toContainText('Das Angebot ist angenommen.');

  // Zahlungsziel überschritten: steht im Protokoll, die Organisation bleibt nutzbar.
  await dashboard.getByRole('button', { name: `Rechnung überfällig: ${firma}` }).click();
  await seite.reload();
  await expect(protokoll).toContainText('Eine Rechnung ist überfällig: Das Zahlungsziel ist überschritten.');
  await expect(seite.getByRole('button', { name: 'Einladungslink erstellen' })).toBeEnabled();
});
