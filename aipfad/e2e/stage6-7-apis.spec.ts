import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { registriere, onboardingAbschliessen } from './helfer';

/**
 * End-to-End-Abdeckung von Stufe 6 (HTTP & APIs) und Stufe 7 (KI-APIs & SDKs),
 * dazu das Modell-Labor aus Stufe 3 (Maschinelles Lernen) und die
 * Modell-Werkstatt aus Stufe 19 (Fortgeschritten): alle offline rechnenden
 * Labore mit eigener Lab-Art außer dem Werkzeug-Labor.
 * Ein Konto für die ganze serielle Datei: kein Rate-Limit-Bypass, und der volle
 * Lauf bleibt unter der Grenze von 60 Registrierungen je Stunde.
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
  await registriere(page, 'API-Labore-Test');
  await onboardingAbschliessen(page);
});

test.afterAll(async () => {
  await kontext.close();
});

const senden = (): Promise<void> => page.getByRole('button', { name: 'Anfrage senden' }).click();
const aufgabe = (name: string): Promise<void> =>
  page
    .getByRole('navigation', { name: 'Aufgaben des Labors' })
    .getByRole('button', { name })
    .click();

test('Stufe 6: Modul und Labor sind erreichbar, vier gelöste Aufgaben ergeben einen gespeicherten Abschluss', async () => {
  // Jede Anfrage des Labors entsteht im Browser. Kein Aufruf darf hinausgehen.
  const fremd: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('werkstatt.example')) fremd.push(r.url());
  });

  await page.goto('/lernen');
  await expect(page.getByRole('heading', { name: 'HTTP & APIs' })).toBeVisible();

  await page.goto('/labs/http-api-lab');
  await expect(
    page.getByRole('heading', { name: 'HTTP-Labor: Anfragen zusammensetzen' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');
  const abschliessen = page.getByRole('button', { name: 'Lab abschließen' });

  await test.step('1. Lesen: 401, dann ungefiltert, dann gelöst', async () => {
    await senden();
    await expect(page.getByText('401 Unauthorized', { exact: true })).toBeVisible();
    await page.getByLabel('API-Schlüssel').selectOption('lesen');
    await senden();
    await expect(page.getByText('200 OK', { exact: true })).toBeVisible();
    await expect(page.getByText(/noch nicht erreicht/)).toBeVisible();
    await page.getByLabel('Pfad und Query').fill('/v1/auftraege?status=offen');
    await senden();
    await expect(page.getByText('Aufgabe gelöst', { exact: true })).toBeVisible();
    await expect(page.getByText('1 von 4 Aufgaben gelöst.')).toBeVisible();
  });

  await test.step('2. Anlegen: 415, 400, 422, gelöst', async () => {
    await aufgabe('Einen Auftrag anlegen');
    await senden();
    await expect(page.getByText('415 Unsupported Media Type', { exact: true })).toBeVisible();
    await page.getByLabel('Content-Type').selectOption('application/json');
    await senden();
    await expect(page.getByText('400 Bad Request', { exact: true })).toBeVisible();
    const body = page.getByLabel('Body', { exact: true });
    await body.fill('{ "titel": "Lampe tauschen", "prioritaet": "dringend" }');
    await senden();
    await expect(page.getByText('422 Unprocessable Content', { exact: true })).toBeVisible();
    await body.fill('{ "titel": "Lampe tauschen", "prioritaet": "hoch" }');
    await senden();
    await expect(page.getByText('Aufgabe gelöst', { exact: true })).toBeVisible();
  });

  await test.step('3. Löschen: 403, gelöst', async () => {
    await aufgabe('Einen Auftrag löschen');
    await senden();
    await expect(page.getByText('403 Forbidden', { exact: true })).toBeVisible();
    await page.getByLabel('API-Schlüssel').selectOption('schreiben');
    await senden();
    await expect(page.getByText('Aufgabe gelöst', { exact: true })).toBeVisible();
    await expect(abschliessen).toHaveCount(0);
  });

  await test.step('4. Verlorene Antwort: doppelt angelegt, aufgeräumt, gelöst', async () => {
    await aufgabe('Wenn die Antwort ausbleibt');
    await senden();
    await expect(
      page.getByText('Zeitüberschreitung, keine Antwort', { exact: true }),
    ).toBeVisible();
    await senden();
    await expect(page.getByText('201 Created', { exact: true })).toBeVisible();
    await page.getByLabel('Methode').selectOption('GET');
    await senden();
    await expect(page.getByText(/steht 2-mal in der Liste/)).toBeVisible();
    await page.getByLabel('Methode').selectOption('DELETE');
    await page.getByLabel('Pfad und Query').fill('/v1/auftraege/19');
    await senden();
    await expect(page.getByText('204 No Content', { exact: true })).toBeVisible();
    await page.getByLabel('Methode').selectOption('GET');
    await page.getByLabel('Pfad und Query').fill('/v1/auftraege');
    await senden();
    await expect(page.getByText('Aufgabe gelöst', { exact: true })).toBeVisible();
  });

  await abschliessen.click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  expect(fremd).toEqual([]);

  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /HTTP-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Stufe 6, 375 px: kein Überlauf und keine ernsten Barrierefreiheits-Verstöße, auch mit offener Antwort', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/http-api-lab');
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await senden();
  await expect(page.getByText('401 Unauthorized', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

test('Stufe 7: Modul und Labor sind erreichbar, vier gelöste Aufgaben ergeben einen gespeicherten Abschluss', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // Es antwortet kein Modell, und keine Anfrage verlässt den Browser.
  const fremd: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('sprachmodell.example')) fremd.push(r.url());
  });

  await page.goto('/lernen');
  await expect(page.getByRole('heading', { name: 'KI-APIs & SDKs' })).toBeVisible();

  await page.goto('/labs/ki-api-lab');
  await expect(
    page.getByRole('heading', { name: 'KI-API-Labor: Verlauf, Grenze, Kosten' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');
  const abschliessen = page.getByRole('button', { name: 'Lab abschließen' });
  const geloest = page.getByText('Aufgabe gelöst', { exact: true });

  await test.step('1. Abgeschnittene Antwort: 200, aber max_tokens', async () => {
    await senden();
    await expect(page.getByText(/"stop_reason": "max_tokens"/)).toBeVisible();
    await expect(page.getByText(/die Antwort ist nicht vollständig/)).toBeVisible();
    await page.getByLabel('Obergrenze der Antwort').selectOption('300');
    await senden();
    await expect(geloest).toBeVisible();
    await expect(page.getByText(/"stop_reason": "end"/)).toBeVisible();
    await expect(page.getByText('1 von 4 Aufgaben gelöst.')).toBeVisible();
  });

  await test.step('2. Rückfrage: erst nur ein Satz, dann der Verlauf', async () => {
    await aufgabe('Die Rückfrage verstehen');
    await senden();
    await expect(page.getByText(/Das Modell sieht nur einen einzigen Satz/)).toBeVisible();
    await page.getByRole('checkbox', { name: /Erste Frage des Kunden/ }).check();
    await senden();
    await expect(page.getByText(/Welchen Termin für die Heizungswartung/)).toBeVisible();
    await page.getByRole('checkbox', { name: /Frühere Antwort des Modells/ }).check();
    await senden();
    await expect(geloest).toBeVisible();
  });

  await test.step('3. Handbuch: richtig, aber zu teuer, dann der Abschnitt', async () => {
    await aufgabe('Nicht das ganze Handbuch');
    await senden();
    await expect(page.getByText(/kostet aber 12,20 € je 1.000 Anfragen/)).toBeVisible();
    await page.getByRole('checkbox', { name: /Ganzes Handbuch/ }).uncheck();
    await page.getByRole('checkbox', { name: /Nur Abschnitt 7.2/ }).check();
    await expect(page.getByText('700 Token', { exact: true })).toBeVisible();
    await senden();
    await expect(geloest).toBeVisible();
    await expect(abschliessen).toHaveCount(0);
  });

  await test.step('4. Modellwahl: klein rechnet falsch, groß ist erst zu teuer', async () => {
    await aufgabe('Welches Modell genügt?');
    await senden();
    await expect(page.getByText(/Vollständig, aber falsch/)).toBeVisible();
    await page.getByLabel('Modell', { exact: true }).selectOption('modell-gross-2026-05');
    await senden();
    await expect(page.getByText(/Erlaubt sind 15,00 €/)).toBeVisible();
    await page.getByRole('checkbox', { name: /Schriftwechsel/ }).uncheck();
    await senden();
    await expect(geloest).toBeVisible();
  });

  await abschliessen.click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  expect(fremd).toEqual([]);

  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /KI-API-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Stufe 7, 375 px: kein Überlauf und keine ernsten Barrierefreiheits-Verstöße, auch mit offener Antwort', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/ki-api-lab');
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByText('Deine Anfrage als HTTP-Text').click();
  await senden();
  await expect(page.getByText('Noch nicht gelöst', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

// ---------------------------------------------------------------------------
// Stufe 3: Modell-Labor
// ---------------------------------------------------------------------------

async function ohneErnsteVerstoesse(): Promise<void> {
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
}

test('Stufe 3: Modul und Modell-Labor sind erreichbar, vier gelöste Aufgaben ergeben einen gespeicherten Abschluss', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // Alles rechnet im Browser: Keine Anfrage geht an einen fremden Rechner.
  const fremd: string[] = [];
  const eigen = new URL(page.url()).origin;
  page.on('request', (r) => {
    if (new URL(r.url()).origin !== eigen) fremd.push(r.url());
  });

  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', { name: 'Maschinelles Lernen: wie Modelle aus Daten lernen' }),
  ).toBeVisible();

  await page.goto('/labs/modell-labor');
  await expect(
    page.getByRole('heading', { name: 'Modell-Labor: lernen, auswählen, entscheiden' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');
  const abschliessen = page.getByRole('button', { name: 'Lab abschließen' });
  const geloest = page.getByText('Aufgabe gelöst', { exact: true });
  const offen = page.getByText('Noch nicht gelöst', { exact: true });

  await test.step('1. Lernrate: zu klein, zu groß, passend', async () => {
    const starten = page.getByRole('button', { name: 'Training starten' });
    await starten.click();
    await expect(offen).toBeVisible();
    await expect(page.getByText(/die Schritte sind zu kurz/)).toBeVisible();
    await page.getByLabel('Lernrate', { exact: true }).selectOption('1.1');
    await starten.click();
    await expect(page.getByText(/und zwar immer weiter/)).toBeVisible();
    await page.getByLabel('Lernrate', { exact: true }).selectOption('0.3');
    await starten.click();
    await expect(geloest).toBeVisible();
    await expect(page.getByRole('table', { name: 'Verlauf mit Lernrate 0,3' })).toBeVisible();
    await expect(page.getByText('1 von 4 Aufgaben gelöst.')).toBeVisible();
  });

  await test.step('2. Kurve: Grad 8 lernt auswendig, Grad 2 verallgemeinert', async () => {
    await aufgabe('Auswendig oder verallgemeinert');
    await expect(page.getByRole('img', { name: /Kurve vom Grad 8/ })).toBeVisible();
    await page.getByRole('button', { name: 'Mit Grad 8 abschließend testen' }).click();
    await expect(page.getByText(/Das ist Überanpassung/)).toBeVisible();
    await expect(page.getByText(/Testdaten ergibt/)).toHaveCount(0);
    await page.getByLabel('Wie biegsam darf die Kurve sein?').selectOption('2');
    await expect(page.getByRole('img', { name: /Kurve vom Grad 2/ })).toBeVisible();
    await page.getByRole('button', { name: 'Mit Grad 2 abschließend testen' }).click();
    await expect(geloest).toBeVisible();
    await expect(page.getByText(/mit den Testdaten ergibt 4,1/)).toBeVisible();
    const protokoll = page.getByRole('table', { name: 'Deine Messungen bisher' });
    await expect(protokoll.getByRole('row')).toHaveCount(3);
  });

  await test.step('3. Schwelle: nicht nach Genauigkeit, sondern nach Kosten', async () => {
    await aufgabe('Die Schwelle nach Kosten');
    const festlegen = page.getByRole('button', { name: 'Schwelle festlegen' });
    await expect(page.getByText('720 €', { exact: true })).toBeVisible();
    await page.getByLabel('Schwelle', { exact: true }).selectOption('0.7');
    await expect(page.getByText('85,0 %', { exact: true })).toBeVisible();
    await festlegen.click();
    await expect(offen).toBeVisible();
    await page.getByLabel('Schwelle', { exact: true }).selectOption('0.3');
    await expect(page.getByRole('table', { name: 'Wahrheitsmatrix bei 0,3' })).toContainText(
      '13 Fehlalarme',
    );
    await festlegen.click();
    await expect(geloest).toBeVisible();
    await expect(abschliessen).toHaveCount(0);
  });

  await test.step('4. Daten: mehr Tagfotos verdecken, geprüfte Nachtfotos helfen', async () => {
    await aufgabe('Daten für die Nachtschicht');
    const messen = page.getByRole('button', { name: 'Neu trainieren und messen' });
    await messen.click();
    await expect(page.getByText(/Nachtschicht 21,0 %/)).toBeVisible();
    await page.getByRole('radio', { name: /Doppelt so viele Fotos aus der Tagschicht/ }).check();
    await messen.click();
    await expect(page.getByText(/verdeckt genau das/)).toBeVisible();
    await page.getByRole('radio', { name: /Nachtfotos dazu, von Fachleuten geprüft/ }).check();
    await messen.click();
    await expect(geloest).toBeVisible();
  });

  await abschliessen.click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  expect(fremd).toEqual([]);

  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /Modell-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Stufe 3, 375 px: Labor und Lektion ohne Überlauf und ohne ernste Barrierefreiheits-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  const breite = (): Promise<number> => page.evaluate(() => document.documentElement.scrollWidth);

  await page.goto('/labs/modell-labor');
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Training starten' }).click();
  await expect(page.getByText('Noch nicht gelöst', { exact: true })).toBeVisible();
  expect(await breite()).toBeLessThanOrEqual(375);
  await ohneErnsteVerstoesse();

  for (const name of ['Auswendig oder verallgemeinert', 'Die Schwelle nach Kosten']) {
    await aufgabe(name);
    await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
    expect(await breite()).toBeLessThanOrEqual(375);
    await ohneErnsteVerstoesse();
  }

  await page.goto('/lektion/fehlalarm-oder-uebersehen/1');
  await expect(
    page.getByRole('heading', { name: 'Fehlalarm oder übersehen: Modelle bewerten' }),
  ).toBeVisible();
  expect(await breite()).toBeLessThanOrEqual(375);
  await ohneErnsteVerstoesse();
});

// ---------------------------------------------------------------------------
// Stufe 19: Modell-Werkstatt
// ---------------------------------------------------------------------------

test('Stufe 19: Modul und Modell-Werkstatt sind erreichbar, vier gelöste Aufgaben ergeben einen gespeicherten Abschluss', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // Alles rechnet im Browser: Keine Anfrage geht an einen fremden Rechner.
  const fremd: string[] = [];
  const eigen = new URL(page.url()).origin;
  page.on('request', (r) => {
    if (new URL(r.url()).origin !== eigen) fremd.push(r.url());
  });

  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', {
      name: 'Fortgeschritten: Modelle anpassen, verkleinern, nachdenken lassen',
    }),
  ).toBeVisible();

  await page.goto('/labs/modell-werkstatt');
  await expect(
    page.getByRole('heading', {
      name: 'Modell-Werkstatt: anpassen, verkleinern, abstimmen, ordnen',
    }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');
  const abschliessen = page.getByRole('button', { name: 'Lab abschließen' });
  const geloest = page.getByText('Aufgabe gelöst', { exact: true });
  const offen = page.getByText('Noch nicht gelöst', { exact: true });

  await test.step('1. Adapter: zu groß, zu schmal, der kleinste, der reicht', async () => {
    const pruefen = page.getByRole('button', { name: 'Adapter trainieren und prüfen' });
    const rang = page.getByLabel('Rang des Adapters', { exact: true });
    await pruefen.click();
    await expect(offen).toBeVisible();
    await expect(page.getByText(/ein kleinerer Rang schafft es auch/)).toBeVisible();
    await rang.selectOption('2');
    await pruefen.click();
    await expect(page.getByText(/zu schmal für die Aufgabe/)).toBeVisible();
    await rang.selectOption('8');
    await expect(page.getByText('1,6 %', { exact: true })).toBeVisible();
    await pruefen.click();
    await expect(geloest).toBeVisible();
    const protokoll = page.getByRole('table', { name: 'Bisher gemessen' });
    await expect(protokoll.getByRole('row')).toHaveCount(4);
    await expect(page.getByText('1 von 4 Aufgaben gelöst.')).toBeVisible();
  });

  await test.step('2. Speicher: 16 Bit passt nicht, 3 Bit verliert zu viel, 4 Bit reicht', async () => {
    await aufgabe('Passt es auf die Karte?');
    const laden = page.getByRole('button', { name: 'Laden und prüfen' });
    const bits = page.getByLabel('Bits je Gewicht', { exact: true });
    await laden.click();
    await expect(page.getByText(/Die Karte hat nur 12 GB/)).toBeVisible();
    await bits.selectOption('3');
    await laden.click();
    await expect(page.getByText(/zu viel Qualität/)).toBeVisible();
    await bits.selectOption('4');
    await laden.click();
    await expect(geloest).toBeVisible();
  });

  await test.step('3. Mehrheit: ein Lauf irrt, drei streiten, fünf sind sich einig', async () => {
    await aufgabe('Eine klare Mehrheit');
    const starten = page.getByRole('button', { name: 'Läufe starten' });
    const anzahl = page.getByLabel('Zahl der Läufe', { exact: true });
    await starten.click();
    await expect(page.getByText(/hier liegt er falsch/)).toBeVisible();
    await anzahl.selectOption('3');
    await starten.click();
    await expect(page.getByRole('table', { name: 'Antworten der 3 Läufe' })).toBeVisible();
    await expect(page.getByText(/keine Antwort mehr als die Hälfte/)).toBeVisible();
    await anzahl.selectOption('5');
    await starten.click();
    await expect(geloest).toBeVisible();
    await expect(page.getByText('4.000', { exact: true })).toBeVisible();
    await expect(abschliessen).toHaveCount(0);
  });

  await test.step('4. Stelle: Mitte und Ende verfehlen das Ziel, der Anfang erreicht es', async () => {
    await aufgabe('Wo steht der Beleg?');
    const messen = page.getByRole('button', { name: 'Messen' });
    const stelle = page.getByLabel('Stelle der Seite mit der Antwort', { exact: true });
    await messen.click();
    await expect(offen).toBeVisible();
    await expect(page.getByText(/oft schlechter genutzt/)).toBeVisible();
    await stelle.selectOption('9');
    await messen.click();
    await expect(page.getByText(/anderen Seite des Kontexts/)).toBeVisible();
    await stelle.selectOption('1');
    await messen.click();
    await expect(geloest).toBeVisible();
  });

  await abschliessen.click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  expect(fremd).toEqual([]);

  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /Modell-Werkstatt/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Stufe 19, 375 px: Werkstatt und Lektion ohne Überlauf und ohne ernste Barrierefreiheits-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  const breite = (): Promise<number> => page.evaluate(() => document.documentElement.scrollWidth);

  await page.goto('/labs/modell-werkstatt');
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Adapter trainieren und prüfen' }).click();
  await expect(page.getByText('Noch nicht gelöst', { exact: true })).toBeVisible();
  expect(await breite()).toBeLessThanOrEqual(375);
  await ohneErnsteVerstoesse();

  await aufgabe('Eine klare Mehrheit');
  await page.getByLabel('Zahl der Läufe', { exact: true }).selectOption('9');
  await page.getByRole('button', { name: 'Läufe starten' }).click();
  await expect(page.getByRole('table', { name: 'Antworten der 9 Läufe' })).toBeVisible();
  expect(await breite()).toBeLessThanOrEqual(375);
  await ohneErnsteVerstoesse();

  for (const name of ['Passt es auf die Karte?', 'Wo steht der Beleg?']) {
    await aufgabe(name);
    await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
    expect(await breite()).toBeLessThanOrEqual(375);
    await ohneErnsteVerstoesse();
  }

  await page.goto('/lektion/lange-kontexte-und-bilder/1');
  await expect(page.getByRole('heading', { name: 'Lange Kontexte, Bilder und Ton' })).toBeVisible();
  expect(await breite()).toBeLessThanOrEqual(375);
  await ohneErnsteVerstoesse();
});
