import { mkdirSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { LEHRPLAN } from '../src/content';
import { oeffneAufgabe } from './lektion-schritte';

/**
 * Der Weg durch eine Lektion: Stand, gelöste Aufgaben, Abschluss, weiter.
 *
 * Vorher stand jede Aufgabe für sich – kein Stand, kein Abschluss, kein Weg
 * zur nächsten Lektion. Und die Optionen standen in Lehrplanreihenfolge: Die
 * erste Antwort war immer richtig, die Reihenfolge-Aufgabe beim Öffnen gelöst.
 * Seit der Lernbühne ist jede Aufgabe ein
 * eigener Schritt. Diese Datei läuft mit ausgeschaltetem Übungsserver; Schreibaufgaben zählen
 * dann nicht zum Stand.
 */

const PASSWORT = 'nordwind-treppe-hafen-41';
const SHOTS = 'test-results/screenshots';

async function bild(page: Page, bereich: Locator, name: string): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  await bereich.screenshot({ path: `${SHOTS}/${name}.png` });
}
const LEKTION = LEHRPLAN.module[0]!.lektionen[0]!;
const NAECHSTE = LEHRPLAN.module[0]!.lektionen[1]!;

async function meldeAn(page: Page): Promise<void> {
  const adresse = `e2e-verlauf-${Date.now()}-${Math.floor(Math.random() * 10_000)}@beispiel.test`;
  await page.goto('/registrieren');
  await page.fill('#name', 'Testerin Muster');
  await page.fill('#email', adresse);
  await page.fill('#password', PASSWORT);
  await page.getByRole('button', { name: /Konto anlegen|Weiter|Los/i }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByRole('button', { name: /Los geht/i }).click();
  await expect(page).toHaveURL(/\/fortschritt$/);
}

const nummerVon = (lektion: typeof LEKTION, slug: string): number =>
  lektion.aufgaben.findIndex((aufgabe) => aufgabe.slug === slug) + 1;

test('eine Lektion durcharbeiten: Stand zählt mit, Abschluss führt weiter', async ({ page }) => {
  await meldeAn(page);
  await page.goto(`/lernen/${LEKTION.slug}`);

  // Ohne Übungsserver zählen alle Aufgaben außer den Schreibaufgaben.
  const beurteilbar = LEKTION.aufgaben.filter((a) => a.art !== 'ABFRAGE_SCHREIBEN');
  const gesamt = beurteilbar.length;

  let geloest = 0;
  for (const aufgabe of beurteilbar) {
    const bereich = await oeffneAufgabe(page, nummerVon(LEKTION, aufgabe.slug));
    await expect(page.getByText(`${geloest} von ${gesamt} Aufgaben gelöst`)).toBeVisible();
    await expect(bereich.getByRole('heading', { name: aufgabe.titel, exact: true })).toBeVisible();
    if (aufgabe.art === 'EINFACHAUSWAHL') {
      const nutzlast = aufgabe.nutzlast as { optionen: string[]; richtig: number };
      await bereich.getByRole('radio', { name: nutzlast.optionen[nutzlast.richtig]! }).check();
    } else if (aufgabe.art === 'ERGEBNIS_VORHERSAGEN') {
      await bereich.getByRole('spinbutton').fill(String(aufgabe.erwartetesErgebnis!.zeilen.length));
    } else {
      throw new Error(`Aufgabenart ${aufgabe.art} ist in dieser Prüfung nicht vorgesehen.`);
    }
    await bereich.getByRole('button', { name: /Antwort abgeben/ }).click();
    await expect(bereich.getByText('Stimmt', { exact: true })).toBeVisible();
    await expect(bereich.getByText('Gelöst', { exact: true })).toBeVisible();
    geloest += 1;
    await expect(page.getByText(`${geloest} von ${gesamt} Aufgaben gelöst`)).toBeVisible();
  }

  // Der Abschluss wird sofort angesagt und steht im Rückblick.
  await expect(page.getByRole('status').filter({ hasText: 'Lektion abgeschlossen.' })).toHaveCount(
    1,
  );
  const schritte = page.getByRole('navigation', { name: 'Schritte dieser Lektion' });
  await expect(schritte.getByRole('link', { name: /bestanden$/ })).toHaveCount(gesamt);
  await schritte.getByRole('link', { name: 'Rückblick' }).click();
  const abschluss = page.getByRole('region', { name: 'Lektion abgeschlossen' });
  await expect(abschluss).toContainText('1 von 4 Lektionen in diesem Modul');
  await bild(page, abschluss, 'lektionsverlauf-abschluss-1280-light');

  // Beim Wiederkommen: vorne aufgeschlagen, die Haken und der Abschluss bleiben.
  await page.goto(`/lernen/${LEKTION.slug}`);
  await expect(page.getByText('Schritt 1 von')).toBeVisible();
  await expect(schritte.getByRole('link', { name: /bestanden$/ })).toHaveCount(gesamt);
  await schritte.getByRole('link', { name: 'Rückblick' }).click();
  await expect(abschluss).toBeVisible();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 375, height: 800 });
  await bild(page, abschluss, 'lektionsverlauf-abschluss-375-dark');

  await page.getByRole('link', { name: new RegExp(NAECHSTE.titel) }).click();
  await expect(page).toHaveURL(new RegExp(`/lernen/${NAECHSTE.slug}$`));
  await expect(page.getByRole('heading', { level: 1, name: NAECHSTE.titel })).toBeVisible();
});

test('wer mittendrin aufhört, macht bei der ersten offenen Aufgabe weiter', async ({ page }) => {
  await meldeAn(page);
  await page.goto(`/lernen/${LEKTION.slug}`);
  const erste = LEKTION.aufgaben[0]!;
  const nutzlast = erste.nutzlast as { optionen: string[]; richtig: number };
  const bereich = await oeffneAufgabe(page, 1);
  await bereich.getByRole('radio', { name: nutzlast.optionen[nutzlast.richtig]! }).check();
  await bereich.getByRole('button', { name: /Antwort abgeben/ }).click();
  await expect(bereich.getByText('Stimmt', { exact: true })).toBeVisible();

  await page.goto('/lernen');
  await page.getByRole('link', { name: 'Weiterlernen' }).click();
  await expect(page.getByRole('region', { name: 'Schritt 3: Aufgabe 2' })).toBeVisible();

  // Eine angefangene Antwort übersteht das Nachlesen, auch mit „Zurück“ im Browser.
  await oeffneAufgabe(page, 1);
  await bereich.getByRole('radio').first().check();
  await page.getByRole('link', { name: 'Idee', exact: true }).click();
  await expect(page.getByRole('heading', { name: LEKTION.leitfrage })).toBeVisible();
  await page.goBack();
  await expect(bereich.getByRole('radio').first()).toBeChecked();
});

test('zwei Schritte gleichzeitig in neuen Tabs öffnen geht ohne Fehler', async ({ page }) => {
  await meldeAn(page);
  const antworten = await Promise.all(
    [1, 2, 3, 4, 5, 6].map((schritt) =>
      page.request.get(`/lernen/${LEKTION.slug}?schritt=${schritt}`),
    ),
  );
  expect(antworten.map((antwort) => antwort.status())).toEqual([200, 200, 200, 200, 200, 200]);
});

test('eine Reihenfolge-Aufgabe ist beim Öffnen nicht schon gelöst', async ({ page }) => {
  const lektion = LEHRPLAN.module
    .flatMap((modul) => modul.lektionen)
    .find((l) => l.aufgaben.some((a) => a.art === 'REIHENFOLGE'))!;
  const aufgabe = lektion.aufgaben.find((a) => a.art === 'REIHENFOLGE')!;

  await meldeAn(page);
  await page.goto(`/lernen/${lektion.slug}`);
  const bereich = await oeffneAufgabe(page, nummerVon(lektion, aufgabe.slug));
  // Unverändert abgeben: Vorher stand die Lösung schon da.
  await bereich.getByRole('button', { name: /Antwort abgeben/ }).click();
  await expect(bereich.getByText(/Noch nicht|Fast/)).toBeVisible();
  await expect(bereich.getByText('Stimmt', { exact: true })).toHaveCount(0);
});
