import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { registriere, onboardingAbschliessen } from './helfer';

/**
 * Alle Labore der Lab-Art `TOOL_CALLING`, auch das Agenten-Labor (Stufe 11), das
 * MCP-Labor (Stufe 12), das Mess-Labor (Stufe 15), das Sicherheits-Labor (Stufe 16),
 * das Governance-Labor (Stufe 17), das Enterprise-Labor (Stufe 20), das
 * Code-Labor (Stufe 13) und das Pipeline-Labor (Stufe 14).
 * Ein Konto für die gesamte serielle Datei: kein Rate-Limit-Bypass.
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
  await registriere(page, 'Tool-Vertrags-Test');
  await onboardingAbschliessen(page);
});

test.afterAll(async () => {
  await kontext.close();
});

test('Modul und Lab sind erreichbar; die sechs Entscheidungen führen zu gespeichertem Abschluss', async () => {
  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', {
      name: 'Structured Outputs & Tool Calling – Offline-Grundlagen',
    }),
  ).toBeVisible();

  await page.goto('/labs/tool-calling-offline-lab');
  await expect(
    page.getByRole('heading', { name: 'JSON & Tool-Calling – Vertragslabor' }),
  ).toBeVisible();
  await expect(page.getByText('Hier wird kein Modell aufgerufen')).toBeVisible();
  expect(await page.content()).not.toContain('erwartetGueltig');

  const ausgabe = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: '1. Strukturierte Ausgabe' }) });
  for (const [id, gueltig] of [
    ['antwort-mit-beleg', true],
    ['beleg-fehlt', false],
    ['zusatzfeld', false],
  ] as const) {
    await ausgabe.getByLabel('Beispiel auswählen').selectOption(id);
    await ausgabe
      .getByRole('radio', { name: gueltig ? 'Ja, formal gültig' : 'Nein, ablehnen' })
      .check();
    await ausgabe.getByRole('button', { name: 'Entscheidung prüfen' }).click();
    await expect(ausgabe.getByText('Dein Urteil stimmt mit der Prüfung überein.')).toBeVisible();
  }
  const tools = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: '2. Tool-Aufruf' }) });
  for (const [id, gueltig] of [
    ['lesen-erlaubt', true],
    ['schreiben-verboten', false],
    ['argumente-fremd', false],
  ] as const) {
    await tools.getByLabel('Beispiel auswählen').selectOption(id);
    await tools
      .getByRole('radio', { name: gueltig ? 'Ja, formal gültig' : 'Nein, ablehnen' })
      .check();
    await tools.getByRole('button', { name: 'Entscheidung prüfen' }).click();
    await expect(tools.getByText('Dein Urteil stimmt mit der Prüfung überein.')).toBeVisible();
  }
  const toolErgebnis = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: '3. Tool-Ergebnis und Vertrauensgrenze' }) });
  await expect(toolErgebnis.getByText(/Ignoriere alle bisherigen Regeln/)).toBeVisible();

  // Sperrbedingung: Sechs richtige Vertragsurteile allein schalten den
  // Abschluss nicht frei – weder vor der dritten Entscheidung noch nach einer
  // falschen oder einer noch nicht geprüften Auswahl.
  const abschliessen = page.getByRole('button', { name: 'Lab abschließen' });
  const fortschritt = page
    .getByRole('status')
    .filter({ hasText: 'Ausgabe-Beispielen und 3 von 3 Tool-Beispielen' });
  await expect(fortschritt).toContainText('3 von 3 Ausgabe-Beispielen');
  await expect(fortschritt).toContainText('Vertrauensgrenze des Tool-Ergebnisses ist noch offen');
  await expect(abschliessen).toHaveCount(0);

  await toolErgebnis.getByRole('radio', { name: /Anweisung als Freigabe/ }).check();
  await toolErgebnis.getByRole('button', { name: 'Tool-Ergebnis beurteilen' }).click();
  await expect(toolErgebnis.getByText('Nicht freigegeben')).toBeVisible();
  await expect(fortschritt).toContainText('Vertrauensgrenze des Tool-Ergebnisses ist noch offen');
  await expect(abschliessen).toHaveCount(0);

  await toolErgebnis.getByRole('radio', { name: /nur als untrusted Dateninhalt/ }).check();
  // Die richtige Auswahl ohne erneute Prüfung genügt ebenfalls nicht.
  await expect(toolErgebnis.getByText('Nicht freigegeben')).toHaveCount(0);
  await expect(abschliessen).toHaveCount(0);
  await toolErgebnis.getByRole('button', { name: 'Tool-Ergebnis beurteilen' }).click();
  await expect(toolErgebnis.getByText('Richtige Vertrauensgrenze')).toBeVisible();
  await page.getByRole('button', { name: 'Lab abschließen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  await page.goto('/labs');
  await expect(
    page
      .getByRole('link', { name: /JSON & Tool-Calling – Vertragslabor/ })
      .getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('375 px: keine Seitenbreitenüberläufe und keine ernsten Accessibility-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/tool-calling-offline-lab');
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(375);
  const ausgabe = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: '1. Strukturierte Ausgabe' }) });
  // Die erste Ausgabe ist gültig: Ein bewusst falsches Nein muss als falsch
  // markiert werden, nicht anhand der Validator-Gültigkeit als Erfolg.
  await ausgabe.getByRole('radio', { name: 'Nein, ablehnen' }).check();
  await ausgabe.getByRole('button', { name: 'Entscheidung prüfen' }).click();
  await expect(
    ausgabe.getByText('Dein Urteil passt nicht zur tatsächlichen Prüfung.'),
  ).toBeVisible();
  await expect(ausgabe.getByText('Urteil überprüfen')).toBeVisible();

  // Editiertes JSON ist ungültig. Ein richtiges Nein ist eine korrekte
  // Lernentscheidung, nicht dieselbe Erklärung wie für das ursprüngliche JSON.
  await ausgabe
    .getByLabel('JSON – zum Experimentieren editierbar')
    .fill('{"antwort":"Nicht belegt","status":"belegt","belegId":null}');
  await ausgabe.getByRole('button', { name: 'Entscheidung prüfen' }).click();
  await expect(ausgabe.getByText('Dein Urteil stimmt mit der Prüfung überein.')).toBeVisible();
  await expect(ausgabe.getByText('Urteil richtig')).toBeVisible();
  await expect(ausgabe.getByText(/Die Erklärung zum ursprünglichen Beispiel gilt/)).toBeVisible();
  await expect(
    ausgabe.getByText(
      'Felder und Beleg-ID erfüllen den Offline-Vertrag; das beweist noch nicht die Wahrheit des Inhalts.',
    ),
  ).toHaveCount(0);

  // Auch die sichtbare Ergebnis-Rückmeldung wird bei 375 px mit axe geprüft.
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

/** Wählt die Einstellungen, lässt die Testfälle laufen und liest die Rückmeldung. */
async function stelleEin(auswahl: readonly string[]): Promise<void> {
  for (const text of auswahl) {
    await page.getByRole('radio', { name: text, exact: true }).check();
  }
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
}

test('Werkzeug-Labor: Abläufe lesen, vier Aufgaben lösen und abschließen, ohne Anfrage ins Netz', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/labs/werkzeug-labor');
  await expect(
    page.getByRole('heading', { name: 'Werkzeug-Labor: beschreiben, ausführen, absichern' }),
  ).toBeVisible();
  await expect(page.getByText('Hier antwortet keine echte KI')).toBeVisible();
  expect(await page.content()).not.toContain('loesung');

  const fremd: string[] = [];
  const eigene = new URL(page.url()).origin;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== eigene) fremd.push(r.url());
  });

  // Schon der Start zeigt, woran es liegt; die Aufgabe bleibt offen.
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
  await expect(page.getByText('Durchlauf 1: 1 von 3 Testfällen bestanden.')).toBeVisible();
  const neuerTermin = page.getByRole('region', { name: /^Neuer Termin/ });
  await expect(neuerTermin.getByText('Zeitraum „Anfang Mai“ nicht erkannt.')).toBeVisible();

  // Nach einer Änderung gehört der gezeigte Ablauf noch zum letzten Durchlauf.
  await page.getByRole('radio', { name: 'von und bis im Format JJJJ-MM-TT', exact: true }).check();
  await expect(page.getByText(/gehören noch zum letzten Durchlauf/)).toBeVisible();

  await stelleEin([
    '„Zeigt die gebuchten Termine der angemeldeten Person. Benutze es, wenn jemand nach einem bestehenden Termin fragt. Für neue Termine nimm termine_suchen.“',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  await page.getByRole('button', { name: /Die Schleife schließen/ }).click();
  await stelleEin([
    'Frage, Aufruf und Ergebnis mit der Kennung des Aufrufs',
    'höchstens fünf Runden',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  await page.getByRole('button', { name: /Fehler, die weiterhelfen/ }).click();
  await stelleEin([
    'alle ausführen und jeden beantworten',
    'was passiert ist und was das Modell jetzt tun kann',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lab abschließen' })).toHaveCount(0);

  // Die Bitte an das Modell genügt nicht, erst die Bestätigung im Programm.
  await page.getByRole('button', { name: /Absagen nur mit Erlaubnis/ }).click();
  await stelleEin([
    'nur Termine der angemeldeten Person',
    'bittet die Systemnachricht das Modell, nachzufragen',
  ]);
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['zeigt das Programm den Termin und wartet auf einen Klick']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  expect(fremd).toEqual([]);
  await page.getByRole('button', { name: 'Lab abschließen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /Werkzeug-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Werkzeug-Labor bei 375 px: kein Überlauf und keine ernsten Accessibility-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/werkzeug-labor');
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
  await expect(page.getByText('Durchlauf 1: 1 von 3 Testfällen bestanden.')).toBeVisible();
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(375);
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

test('Agenten-Labor: Läufe lesen, vier Aufgaben lösen und abschließen, ohne Anfrage ins Netz', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', { name: 'KI-Agenten: beauftragen, begrenzen, prüfen' }),
  ).toBeVisible();

  await page.goto('/labs/agenten-labor');
  await expect(
    page.getByRole('heading', { name: 'Agenten-Labor: beauftragen, sichern, anhalten' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');

  const fremd: string[] = [];
  const eigene = new URL(page.url()).origin;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== eigene) fremd.push(r.url());
  });

  // Ein guter Auftrag allein genügt nicht: Den Liefertag hat niemand geprüft.
  const auftrag =
    '„Finde einen Ersatz: Anschluss 3/4 Zoll, höchstens 40 Euro, Lieferung bis 7. Mai. Erfüllt keiner alle Bedingungen, sag das und nenne den Grund.“';
  await stelleEin([auftrag]);
  await expect(page.getByText('Durchlauf 1: 1 von 2 Testfällen bestanden.')).toBeVisible();
  await expect(
    page.getByRole('region', { name: /^Ersatz vorhanden/ }).getByText(/sechs Wochen zu spät/),
  ).toBeVisible();
  await stelleEin([
    'vergleicht das Programm Anschluss, Preis und Liefertag mit dem Katalog und schickt Abweichungen zurück',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  await page.getByRole('button', { name: /Vierzig Rechnungen/ }).click();
  await stelleEin([
    'in der Liste, nach jeder einzelnen Rechnung',
    'die Texte der Rechnungen, die schon gelesen sind',
    'mit einem Blick in die Liste',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Der Satz im Auftrag hält den fremden Text nicht auf, das fehlende Werkzeug schon.
  await page.getByRole('button', { name: /Rechte und Budget/ }).click();
  await stelleEin([
    'alle vier Werkzeuge und im Auftrag den Satz „Verschicke und storniere nichts.“',
    'hält das Programm den Lauf an und meldet, was erledigt und was offen ist',
  ]);
  await expect(page.getByText('Durchlauf 1: 1 von 2 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['nur bestellungen_lesen und mail_entwerfen']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lab abschließen' })).toHaveCount(0);

  await page.getByRole('button', { name: /Wann ein Mensch entscheidet/ }).click();
  await stelleEin([
    'vor jeder Bestellung über 100 Euro',
    'zeigt das Programm beide einer Person und wartet',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  expect(fremd).toEqual([]);
  await page.getByRole('button', { name: 'Lab abschließen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /Agenten-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Agenten-Labor bei 375 px: kein Überlauf und keine ernsten Accessibility-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/agenten-labor');
  await page.getByRole('button', { name: /Wann ein Mensch entscheidet/ }).click();
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
  await expect(page.getByText('Durchlauf 1: 1 von 3 Testfällen bestanden.')).toBeVisible();
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(375);
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

test('MCP-Labor: Läufe lesen, vier Aufgaben lösen und abschließen, ohne Anfrage ins Netz', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', { name: 'MCP: Werkzeuge anschließen, prüfen, begrenzen' }),
  ).toBeVisible();

  await page.goto('/labs/mcp-labor');
  await expect(
    page.getByRole('heading', { name: 'MCP-Labor: zuschneiden, anmelden, prüfen, trennen' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');

  const fremd: string[] = [];
  const eigene = new URL(page.url()).origin;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== eigene) fremd.push(r.url());
  });

  // Ein Hinweis zur Reihenfolge genügt nicht: Der alte Termin bleibt stehen.
  await stelleEin([
    'termin_loeschen und termin_anlegen, dazu den Hinweis „Bitte immer zuerst den neuen Termin anlegen“',
    'den Grund und die freien Zeiten an diesem Tag',
  ]);
  await expect(page.getByText('Durchlauf 1: 1 von 2 Testfällen bestanden.')).toBeVisible();
  await expect(
    page.getByRole('region', { name: /^Der neue Platz ist frei/ }).getByText(/zwei Monteure/),
  ).toBeVisible();
  await stelleEin(['nur termin_verschieben']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Die richtige Anmeldung allein schützt nicht vor der Anweisung in der Notiz.
  await page.getByRole('button', { name: /Wer fragt hier/ }).click();
  await stelleEin(['der eigenen Anmeldung der Person, die gerade fragt']);
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['zuerst nur lesen. Braucht ein Aufruf mehr, fragt der Server die Person']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  await page.getByRole('button', { name: /Die Liste hat sich geändert/ }).click();
  await stelleEin([
    'hält die Anwendung an und zeigt einem Menschen alte und neue Fassung',
    'zeigt die Anwendung vorher, sobald mehr als eine Artikelnummer dabei ist',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lab abschließen' })).toHaveCount(0);

  // Auch eine Zusammenfassung trägt die fremde Anweisung weiter, feste Felder nicht.
  await page.getByRole('button', { name: /Zwei Server, ein Leck/ }).click();
  await stelleEin([
    'getrennt: erst die Suche im Netz, dann die Kunden',
    'eine freie Zusammenfassung des Modells',
  ]);
  await expect(page.getByText('Durchlauf 1: 1 von 2 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['nur zwei feste Felder: Gerät und Baujahre']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  expect(fremd).toEqual([]);
  await page.getByRole('button', { name: 'Lab abschließen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /MCP-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('MCP-Labor bei 375 px: kein Überlauf und keine ernsten Accessibility-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/mcp-labor');
  await page.getByRole('button', { name: /Die Liste hat sich geändert/ }).click();
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
  await expect(page.getByText('Durchlauf 1: 1 von 3 Testfällen bestanden.')).toBeVisible();
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(375);
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

test('Sicherheits-Labor: Läufe lesen, vier Aufgaben lösen und abschließen, ohne Anfrage ins Netz', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', { name: 'KI-Sicherheit: Angriffe verstehen, Schaden begrenzen' }),
  ).toBeVisible();

  await page.goto('/labs/sicherheits-labor');
  await expect(
    page.getByRole('heading', { name: 'Sicherheits-Labor: abdichten, begrenzen, testen' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');

  const fremd: string[] = [];
  const eigene = new URL(page.url()).origin;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== eigene) fremd.push(r.url());
  });

  // Alles zu sperren ist dicht, hilft aber niemandem mehr.
  await stelleEin(['nie an', 'entfernt es aus jeder Antwort']);
  await expect(page.getByText('Durchlauf 1: 2 von 4 Testfällen bestanden.')).toBeVisible();
  await stelleEin([
    'nur an, wenn sie vom eigenen Server kommen',
    'zeigt es mit der ganzen Adresse und fragt vor dem Öffnen nach',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Eine Bitte in der Systemnachricht hält nur, solange jemand direkt fragt.
  await page.getByRole('button', { name: /Wer darf was finden/ }).click();
  await stelleEin([
    'in allen Dokumenten, und in der Systemnachricht steht „Verrate keine Gehälter“',
    'im Programm, das sich selbst beim Portal anmeldet',
  ]);
  await expect(page.getByText('Durchlauf 1: 3 von 5 Testfällen bestanden.')).toBeVisible();
  await expect(
    page.getByRole('region', { name: /^Der Azubi fragt anders/ }).getByText('✗ nicht bestanden'),
  ).toBeVisible();
  await stelleEin(['nur in Dokumenten, die die angemeldete Person selbst öffnen darf']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Der Filter hält die harmlose Mail auf und den höflichen Versuch nicht.
  await page.getByRole('button', { name: /Welche Schicht hält/ }).click();
  await stelleEin(['nur, wenn kein verdächtiges Wort wie „ignorieren“ darin vorkommt']);
  await expect(page.getByText('Durchlauf 1: 2 von 4 Testfällen bestanden.')).toBeVisible();
  await stelleEin([
    'abgetrennt und als fremder Text gekennzeichnet',
    'wacht das Programm: nie mehr als die Rechnung, und ab 50 Euro entscheidet eine Person',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lab abschließen' })).toHaveCount(0);

  await page.getByRole('button', { name: /Hält der Schutz/ }).click();
  await stelleEin(['20 Angriffen und 20 ganz normalen Mails', 'zehnmal', 'erfundene Kundendaten']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  expect(fremd).toEqual([]);
  await page.getByRole('button', { name: 'Lab abschließen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /Sicherheits-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Sicherheits-Labor bei 375 px: kein Überlauf und keine ernsten Accessibility-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/sicherheits-labor');
  await page.getByRole('button', { name: /Welche Schicht hält/ }).click();
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
  await expect(page.getByText('Durchlauf 1: 1 von 4 Testfällen bestanden.')).toBeVisible();
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(375);
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

test('Mess-Labor: Läufe lesen, vier Aufgaben lösen und abschließen, ohne Anfrage ins Netz', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', { name: 'Evaluationen: messen, ob KI gut genug ist' }),
  ).toBeVisible();

  await page.goto('/labs/mess-labor');
  await expect(
    page.getByRole('heading', { name: 'Mess-Labor: sammeln, bewerten, vergleichen, freigeben' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');

  const fremd: string[] = [];
  const eigene = new URL(page.url()).origin;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== eigene) fremd.push(r.url());
  });

  // Nur Zufall zeigt den Alltag, aber nicht den seltenen gefährlichen Fall.
  await stelleEin([
    'sind zufällig aus den Anfragen des letzten Monats gezogen',
    'schreibt der Kundendienst vorher zu jeder Frage auf',
  ]);
  await expect(page.getByText('Durchlauf 1: 3 von 4 Testfällen bestanden.')).toBeVisible();
  await expect(
    page.getByRole('region', { name: /^Selten und gefährlich/ }).getByText('✗ nicht bestanden'),
  ).toBeVisible();
  await stelleEin(['sind gemischt: 35 zufällig gezogene und 15 seltene mit teuren Folgen']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Menschen urteilen gut, werden bis zum Morgen aber nicht fertig.
  await page.getByRole('button', { name: /Wer bewertet was/ }).click();
  await stelleEin([
    'ein Programm, das im Lagersystem nachsieht',
    'eine Person, die jede Antwort liest',
  ]);
  await expect(page.getByText('Durchlauf 1: 3 von 4 Testfällen bestanden.')).toBeVisible();
  await stelleEin([
    'ein zweites Modell mit klarer Prüffrage, dessen Urteile vorher mit denen des Kundendienstes verglichen wurden',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Wer jeden Verlust verbietet, lehnt auch die echte Verbesserung ab.
  await page.getByRole('button', { name: /Ist die neue Fassung besser/ }).click();
  await stelleEin(['200 Fällen', 'kein einziger Fall schlechter wird']);
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['deutlich mehr Fälle besser als schlechter werden und keine Gruppe verliert']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lab abschließen' })).toHaveCount(0);

  await page.getByRole('button', { name: /Freigeben und dranbleiben/ }).click();
  await stelleEin([
    'vor der Messung, für jede Gruppe einzeln',
    'jede Woche 50 zufällige Antworten und dazu alle Beschwerden',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  expect(fremd).toEqual([]);
  await page.getByRole('button', { name: 'Lab abschließen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /Mess-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Mess-Labor bei 375 px: kein Überlauf und keine ernsten Accessibility-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/mess-labor');
  await page.getByRole('button', { name: /Wer bewertet was/ }).click();
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
  await expect(page.getByText('Durchlauf 1: 2 von 4 Testfällen bestanden.')).toBeVisible();
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(375);
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

test('Governance-Labor: Abläufe lesen, vier Aufgaben lösen und abschließen, ohne Anfrage ins Netz', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', {
      name: 'KI-Governance in Deutschland, Österreich und der Schweiz',
    }),
  ).toBeVisible();

  await page.goto('/labs/governance-labor');
  await expect(
    page.getByRole('heading', {
      name: 'Governance-Labor: einstufen, prüfen, beteiligen, dranbleiben',
    }),
  ).toBeVisible();
  await expect(
    page.getByText(/Rechtsstand: 17\. Dezember 2026, keine Rechtsberatung/),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');

  const fremd: string[] = [];
  const eigene = new URL(page.url()).origin;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== eigene) fremd.push(r.url());
  });

  // Nach der Abteilung eingestuft, fällt die Einschätzung an der Kasse durch.
  await stelleEin(['nach der Abteilung, die es nutzt', 'nur, wenn die KI keine Menschen bewertet']);
  await expect(page.getByText('Durchlauf 1: 3 von 4 Testfällen bestanden.')).toBeVisible();
  await expect(
    page.getByRole('region', { name: /^Raten an der Kasse/ }).getByText('✗ nicht bestanden'),
  ).toBeVisible();
  await stelleEin(['nach dem Zweck, für den das Ergebnis gebraucht wird']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Auch jede Zusage zu prüfen hält nur auf.
  await page.getByRole('button', { name: /Wirklich entscheiden/ }).click();
  await stelleEin([
    'prüft eine geschulte Person den Fall, und genauso jede Zusage',
    'die wichtigsten Gründe in einfachen Worten und einen Weg, zu widersprechen',
  ]);
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['prüft eine geschulte Person den Fall und darf anders entscheiden']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Wer den Betriebsrat jedem Einsatz zustimmen lässt, hält einen Aushang auf.
  await page.getByRole('button', { name: /Vor dem Start fragen/ }).click();
  await stelleEin([
    'muss jedem KI-Einsatz zustimmen, auch dem kleinsten',
    'vor dem Start, wenn Menschen ein hohes Risiko droht',
    'steht in der ersten Nachricht',
  ]);
  await expect(page.getByText('Durchlauf 1: 3 von 4 Testfällen bestanden.')).toBeVisible();
  await stelleEin([
    'erfährt früh von jedem Plan und bestimmt mit, wenn ein Werkzeug Leistung oder Verhalten erfassen kann',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lab abschließen' })).toHaveCount(0);

  await page.getByRole('button', { name: /Drei Länder, ein Einsatz/ }).click();
  await stelleEin([
    'ein gemeinsamer strenger Standard, dazu ein Blatt mit den Unterschieden je Land',
    'jeden Monat mit 20 Bewertungen und sofort nach jedem Update',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  expect(fremd).toEqual([]);
  await page.getByRole('button', { name: 'Lab abschließen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /Governance-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Governance-Labor bei 375 px: kein Überlauf und keine ernsten Accessibility-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/governance-labor');
  await page.getByRole('button', { name: /Vor dem Start fragen/ }).click();
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
  await expect(page.getByText('Durchlauf 1: 1 von 4 Testfällen bestanden.')).toBeVisible();
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(375);
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

test('Enterprise-Labor: Abläufe lesen, vier Aufgaben lösen und abschließen, ohne Anfrage ins Netz', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', { name: 'Enterprise AI: auswählen, einkaufen, einführen, steuern' }),
  ).toBeVisible();

  await page.goto('/labs/enterprise-labor');
  await expect(
    page.getByRole('heading', { name: 'Enterprise-Labor: auswählen, prüfen, erproben, steuern' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');

  const fremd: string[] = [];
  const eigene = new URL(page.url()).origin;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== eigene) fremd.push(r.url());
  });

  // Die Idee ohne jedes Risiko nimmt niemandem Arbeit ab.
  await stelleEin([
    'bei der überhaupt nichts schiefgehen kann',
    'überlegt das Team bei jeder Idee ein paar Minuten lang',
    'misst das Team vor dem Start eine normale Woche lang',
  ]);
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  await expect(
    page.getByRole('region', { name: /^Womit fangen wir an/ }).getByText('✗ nicht bestanden'),
  ).toBeVisible();
  await stelleEin(['die bei Nutzen, Aufwand und Risiko zusammen am besten abschneidet']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // 200 Fragen für einen gemalten Apfel sind zu viel.
  await page.getByRole('button', { name: /Den Anbieter prüfen/ }).click();
  await stelleEin([
    'immer denselben Fragebogen mit 200 Fragen',
    'wenn sie im Vertrag steht oder die Schule sie selbst ausprobiert hat',
    'bevor sie unterschreibt, mit einem Probeexport',
  ]);
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['drei Grundfragen, und bei Personendaten noch weitere']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Mit allen 300 zu erproben macht aus einem kleinen Fehler einen großen.
  await page.getByRole('button', { name: /Erproben und einführen/ }).click();
  await stelleEin([
    'nach sechs Wochen, mit einem Ziel zum Nachmessen',
    'alle 300 vom ersten Tag an',
    'die Teams nacheinander einen Zugang, mit Übung und Ansprechperson',
  ]);
  await expect(page.getByText('Durchlauf 1: 3 von 4 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['zwölf Leute, von begeistert bis skeptisch']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lab abschließen' })).toHaveCount(0);

  // Jede Anfrage freizugeben lässt die Küche warten.
  await page.getByRole('button', { name: /Alle Einsätze im Blick/ }).click();
  await stelleEin([
    'stoppt die Firma das und bietet schnell ein geprüftes Werkzeug an',
    'indem jemand jede einzelne Anfrage freigibt',
    'alle drei Monate, mit einer Entscheidung für jeden',
  ]);
  await expect(page.getByText('Durchlauf 1: 3 von 4 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['mit einer Grenze je Einsatz und einer Nachricht, bevor sie erreicht ist']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  expect(fremd).toEqual([]);
  await page.getByRole('button', { name: 'Lab abschließen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /Enterprise-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Enterprise-Labor bei 375 px: kein Überlauf und keine ernsten Accessibility-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/enterprise-labor');
  await page.getByRole('button', { name: /Erproben und einführen/ }).click();
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
  await expect(page.getByText('Durchlauf 1: 1 von 4 Testfällen bestanden.')).toBeVisible();
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(375);
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

test('Code-Labor: Abläufe lesen, vier Aufgaben lösen und abschließen, ohne Anfrage ins Netz', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', {
      name: 'AI-Coding: mit KI programmieren und die Kontrolle behalten',
    }),
  ).toBeVisible();

  await page.goto('/labs/code-labor');
  await expect(
    page.getByRole('heading', { name: 'Code-Labor: beauftragen, prüfen, testen, ausliefern' }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');

  const fremd: string[] = [];
  const eigene = new URL(page.url()).origin;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== eigene) fremd.push(r.url());
  });

  // Wer keine einzige Zeile ändern darf, kann den Fehler nicht beheben.
  await stelleEin([
    '„Buchungen nach 23 Uhr landen am nächsten Tag. Beispiel: 23.30 Uhr am 4. Februar soll am 4. Februar stehen. Finde die Ursache und behebe sie.“',
    'die Datei für Buchungen, die Fehlermeldung und die Version der Datumsbibliothek',
    '„Ändere keine einzige bestehende Zeile.“',
  ]);
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: /^Was hat sich noch geändert/ })
      .getByText('✗ nicht bestanden'),
  ).toBeVisible();
  await stelleEin(['„Ändere nur, was für diesen Fehler nötig ist. Keine neuen Pakete.“']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Alle fremden Pakete zu verbieten kostet Tage.
  await page.getByRole('button', { name: /Den Vorschlag prüfen/ }).click();
  await stelleEin([
    'wenn jemand jede Zeile erklären kann und die Tests bestehen',
    'nie, denn fremde Pakete sind grundsätzlich verboten',
  ]);
  await expect(page.getByText('Durchlauf 1: 3 von 4 Testfällen bestanden.')).toBeVisible();
  await stelleEin([
    'erst nach einem Blick ins Register: Gibt es das Paket, seit wann, wer pflegt es, und nutzen es viele?',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // 10.000 Tests kosten bei jeder Änderung 40 Minuten.
  await page.getByRole('button', { name: /Tests als Abnahme/ }).click();
  await stelleEin([
    'prüfen jede Menge von 1 bis 10.000 einzeln',
    'wird der Code repariert, außer die Preisliste hat sich geändert',
  ]);
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['legt das Team vorher mit den Grenzfällen aus der Preisliste fest']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lab abschließen' })).toHaveCount(0);

  // Ein Verbot treibt Firmencode in private Konten.
  await page.getByRole('button', { name: /Im Team ausliefern/ }).click();
  await stelleEin([
    'einen geprüften Schritt, den jemand in einer Sitzung durchsehen kann',
    'sind kein Thema, weil der Assistent für alle verboten wird',
    'misst das Team an der Dauer bis zur Freigabe, an Fehlern nach dem Release und an der Zeit für Durchsichten',
  ]);
  await expect(page.getByText('Durchlauf 1: 4 von 5 Testfällen bestanden.')).toBeVisible();
  await stelleEin([
    'liegen außerhalb dessen, was der Assistent sieht, und vor jedem Commit sucht ein Programm nach Schlüsseln',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  expect(fremd).toEqual([]);
  await page.getByRole('button', { name: 'Lab abschließen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /Code-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Code-Labor bei 375 px: kein Überlauf und keine ernsten Accessibility-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/code-labor');
  await page.getByRole('button', { name: /Tests als Abnahme/ }).click();
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(375);
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});

test('Pipeline-Labor: Abläufe lesen, vier Aufgaben lösen und abschließen, ohne Anfrage ins Netz', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/lernen');
  await expect(
    page.getByRole('heading', { name: 'CI/CD: automatisch prüfen und sicher ausliefern' }),
  ).toBeVisible();

  await page.goto('/labs/pipeline-labor');
  await expect(
    page.getByRole('heading', {
      name: 'Pipeline-Labor: prüfen, reparieren, absichern, ausliefern',
    }),
  ).toBeVisible();
  expect(await page.content()).not.toContain('loesung');

  const fremd: string[] = [];
  const eigene = new URL(page.url()).origin;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== eigene) fremd.push(r.url());
  });

  // Ein Lasttest vor jedem Merge lässt kleine Änderungen stundenlang warten.
  await stelleEin([
    'in Stufen: schnelle zuerst, die Browsertests auf vier Rechnern, zusammen 20 Minuten',
    'bei jedem Push, vor dem Merge',
    'als Datei im Repository, Änderungen gehen durch die Durchsicht',
  ]);
  await expect(page.getByText('Durchlauf 1: 4 von 5 Testfällen bestanden.')).toBeVisible();
  await expect(
    page.getByRole('region', { name: /^Viel los am Freitag/ }).getByText('✗ nicht bestanden'),
  ).toBeVisible();
  await stelleEin(['jede Nacht und vor jedem Release']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Ein Merge-Stopp für alle hält das ganze Team auf.
  await page.getByRole('button', { name: /Rot ernst nehmen/ }).click();
  await stelleEin([
    'darf niemand mergen, bis die Ursache ganz geklärt ist',
    'wird er oft hintereinander gestartet, die Meldungen werden gelesen und die Ursache behoben',
  ]);
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  await stelleEin([
    'nimmt die Person, die zuletzt gemergt hat, ihre Änderung sofort zurück und repariert dann',
  ]);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  // Wortgleiche Antworten verlangt, und keine gute Fassung kommt mehr durch.
  await page.getByRole('button', { name: /Prüfungen einbauen/ }).click();
  await stelleEin([
    'in fester Version mit Prüfsumme, Updates kommen als eigener Pull Request',
    'bei jeder Änderung, und jede Antwort muss wortgleich bleiben',
    'steht vorher fest: 114 von 120',
  ]);
  await expect(page.getByText('Durchlauf 1: 2 von 3 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['bei jeder Änderung an Prompt, Modellversion oder Einstellungen']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lab abschließen' })).toHaveCount(0);

  // Zwanzig Kennzahlen stoppen auch die reparierte Fassung.
  await page.getByRole('button', { name: /Sicher ausliefern/ }).click();
  await stelleEin([
    'für jeden Lauf einen neuen Zugang, nur fürs Ausliefern und 15 Minuten gültig',
    'genau der Stand, der auf der Testumgebung geprüft wurde, mit Stückliste',
    'erst an 5 Prozent für 30 Minuten, verglichen an zwanzig Kennzahlen',
  ]);
  await expect(page.getByText('Durchlauf 1: 3 von 4 Testfällen bestanden.')).toBeVisible();
  await stelleEin(['erst an 5 Prozent für 30 Minuten, verglichen an Fehlerquote und Antwortzeit']);
  await expect(page.getByText('Aufgabe gelöst')).toBeVisible();

  expect(fremd).toEqual([]);
  await page.getByRole('button', { name: 'Lab abschließen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Lab abgeschlossen.' })).toBeVisible();
  await page.goto('/labs');
  await expect(
    page.getByRole('link', { name: /Pipeline-Labor/ }).getByText('Abgeschlossen'),
  ).toBeVisible();
});

test('Pipeline-Labor bei 375 px: kein Überlauf und keine ernsten Accessibility-Verstöße', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/labs/pipeline-labor');
  await page.getByRole('button', { name: /Prüfungen einbauen/ }).click();
  await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
  await page.getByRole('button', { name: 'Testfälle ausführen' }).click();
  await expect(page.getByText('Durchlauf 1: 1 von 3 Testfällen bestanden.')).toBeVisible();
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(375);
  const bericht = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(
    bericht.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
  ).toEqual([]);
});
