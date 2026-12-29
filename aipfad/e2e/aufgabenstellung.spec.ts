import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { course } from '../src/content/course';
import { registriere, onboardingAbschliessen } from './helfer';

/**
 * Jede Aufgabe einer Lektion zeigt, was gefragt ist. Bis 16.12.2026 gab die
 * Lektionsseite weder Titel noch Frage aus: Auswahlaufgaben zeigten Antworten
 * ohne Frage, und Rechenaufgaben waren ohne ihre Zahlen nicht lösbar.
 *
 * Geprüft wird je Aufgabenform und je Aufgabe mit neuem Zusammenhang ein
 * Beispiel, direkt aus dem Kursinhalt. Ein Konto für die ganze serielle Datei:
 * kein Rate-Limit-Bypass.
 */
test.describe.configure({ mode: 'serial' });

let kontext: BrowserContext;
let page: Page;

test.beforeAll(async ({ browser }, testInfo) => {
  kontext = await browser.newContext({
    ...testInfo.project.use,
    baseURL: testInfo.project.use.baseURL,
    locale: 'de-DE',
    reducedMotion: 'reduce',
  });
  page = await kontext.newPage();
  await registriere(page, 'Aufgabenstellung-Test');
  await onboardingAbschliessen(page);
});

test.afterAll(async () => {
  await kontext.close();
});

const alle = course.modules.flatMap((modul) =>
  modul.lessons.flatMap((lektion) =>
    lektion.exercises.map((aufgabe, i) => ({
      aufgabe,
      // Schritt 1 ist die Einführung, Schritt 2 das Beispiel.
      adresse: `/lektion/${lektion.slug}/${i + 3}`,
    })),
  ),
);
const beispiele = alle.filter(
  ({ aufgabe }, i) =>
    aufgabe.transferContext !== undefined ||
    alle.findIndex((a) => a.aufgabe.payload.kind === aufgabe.payload.kind) === i,
);

test('Lektionen zeigen Titel, Frage und neuen Zusammenhang jeder Aufgabe', async () => {
  for (const { aufgabe, adresse } of beispiele) {
    await test.step(`${aufgabe.payload.kind}: ${aufgabe.slug}`, async () => {
      await page.goto(adresse);
      const bereich = page.getByRole('region', { name: aufgabe.title, exact: true });
      await expect(bereich.getByRole('heading', { name: aufgabe.title })).toBeVisible();
      await expect(bereich.getByText(aufgabe.prompt, { exact: true })).toBeVisible();
      if (aufgabe.transferContext) {
        await expect(bereich.getByText(aufgabe.transferContext)).toBeVisible();
      }
    });
  }
});

test('Die Frage bleibt neben der Rückmeldung stehen', async () => {
  const erste = alle.find(({ aufgabe }) => aufgabe.payload.kind === 'singleChoice');
  if (!erste) throw new Error('Keine Auswahlaufgabe im Kurs.');
  await page.goto(erste.adresse);
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name: 'Antwort abgeben' }).click();
  await expect(page.getByText(/^(Richtig|Noch nicht)$/)).toBeVisible();
  await expect(page.getByText(erste.aufgabe.prompt, { exact: true })).toBeVisible();
});

test('Das Prompt-Labor zeigt die Frage genau einmal', async () => {
  const reparatur = alle.find(({ aufgabe }) => aufgabe.payload.kind === 'promptRepair');
  if (!reparatur) throw new Error('Keine Reparaturaufgabe im Kurs.');
  await page.goto('/labs/prompt-repair-lab');
  await expect(page.getByText(reparatur.aufgabe.prompt, { exact: true })).toHaveCount(1);
});
