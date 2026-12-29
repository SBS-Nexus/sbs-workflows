import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {
  aufgabeLoesen,
  modulAufklappen,
  onboardingAbschliessen,
  registriere,
  zuordnen,
} from './helfer';
import { MODELL_VON_LEKTION } from '../src/domain/lektion/modelle';

/**
 * Lernbühne (docs/LERNERLEBNIS.md, Stufe 1): Orientierung, Schrittleiste,
 * Aufdecken, Antwortkarten, Suche und die Länge der Seiten.
 *
 * Alle Prüfungen teilen sich EIN Konto und bauen aufeinander auf, weil die
 * Suite nahe an der Grenze von 60 Registrierungen je Stunde und Herkunft
 * liegt (siehe `stage10-rag.spec.ts`).
 */

test.describe.configure({ mode: 'serial' });

const LEKTION = '/lektion/die-drei-orte';

/** Seiten, die mit und ohne Anmeldung offen stehen. */
const OFFENE_SEITEN = ['/lernen', '/glossar', '/nachschlagen', '/wissenslandkarte', '/setup'];

let kontext: BrowserContext;
let page: Page;
const fehler: string[] = [];

test.beforeAll(async ({ browser }, testInfo) => {
  kontext = await browser.newContext({
    ...testInfo.project.use,
    baseURL: testInfo.project.use.baseURL,
    locale: 'de-DE',
    reducedMotion: 'reduce',
  });
  page = await kontext.newPage();
  page.on('console', (nachricht) => {
    if (nachricht.type() === 'error') fehler.push(nachricht.text());
  });
  page.on('pageerror', (ausnahme) => fehler.push(ausnahme.message));
  await registriere(page, 'Lernbühne');
  await onboardingAbschliessen(page);
});

test.afterAll(async () => {
  await kontext.close();
});

test('Wer angemeldet ist, behält auf jeder offenen Seite die eigene Navigation', async ({
  page: fremd,
}) => {
  for (const seite of OFFENE_SEITEN) {
    await page.goto(seite);
    await expect(page.getByRole('button', { name: 'Abmelden' }), seite).toBeVisible();
    await expect(page.getByRole('link', { name: 'Kostenlos starten' }), seite).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 }), seite).toHaveCount(1);

    await fremd.goto(seite);
    await expect(fremd.getByRole('link', { name: 'Kostenlos starten' }), seite).toBeVisible();
    await expect(fremd.getByRole('button', { name: 'Abmelden' }), seite).toHaveCount(0);
  }
});

test('Der Lernpfad bleibt kurz, am Rechner wie am Telefon', async () => {
  for (const [breite, hoehe, grenze] of [
    [1280, 900, 3500],
    [390, 844, 5000],
  ] as const) {
    await page.setViewportSize({ width: breite, height: hoehe });
    await page.goto('/pfad');
    const masse = await page.evaluate(() => ({
      hoehe: document.documentElement.scrollHeight,
      breite: document.documentElement.scrollWidth,
    }));
    expect(masse.hoehe, `${breite} px breit`).toBeLessThan(grenze);
    expect(masse.breite).toBeLessThanOrEqual(breite);
  }
  await page.setViewportSize({ width: 1280, height: 900 });

  // Jedes Modul trägt sein Zeichen, auch in „Weitere Module“.
  await page.goto('/pfad');
  await expect(page.locator('.lp-stage-path .lp-stage-sign svg')).toHaveCount(23);
});

test('Die Schrittleiste zeigt den Ort, das Beispiel deckt sich Schritt für Schritt auf', async () => {
  await page.goto(`${LEKTION}/1`);
  const leiste = page.getByRole('navigation', { name: 'Schritte dieser Lektion' });
  await expect(leiste.getByRole('listitem')).toHaveCount(7);
  await expect(leiste.locator('[aria-current="step"]')).toHaveText('Idee');
  await expect(page.getByRole('link', { name: 'Git — die Grundlagen' })).toHaveAttribute(
    'href',
    '/lernen#modul-git-grundlagen',
  );

  await leiste.getByRole('link', { name: 'Beispiel' }).click();
  await expect(page).toHaveURL(new RegExp(`${LEKTION}/2$`));
  await expect(leiste.locator('[aria-current="step"]')).toHaveText('Beispiel');

  const beispiel = page.getByRole('region', { name: 'Einmal ganz durchgespielt' });
  await expect(beispiel.getByRole('listitem')).toHaveCount(1);
  await expect(beispiel.getByText('Ergebnis', { exact: true })).toHaveCount(0);
  await beispiel.getByRole('button', { name: 'Nächsten Schritt zeigen' }).click();
  await expect(beispiel.getByRole('listitem')).toHaveCount(2);
  await beispiel.getByRole('button', { name: 'Alles zeigen' }).click();
  await expect(beispiel.getByText('Ergebnis', { exact: true })).toBeVisible();
  // Die Knöpfe sind weg; der Fokus steht beim ersten neuen Schritt, nicht am Seitenanfang.
  await expect(beispiel.getByRole('button')).toHaveCount(0);
  await expect(beispiel.getByRole('listitem').nth(2)).toBeFocused();
});

test('Zuordnen braucht einen Tipp je Zeile, die Rückmeldung nennt Begriffe beim Namen', async () => {
  await page.goto(`${LEKTION}/3`);
  const abgeben = page.getByRole('button', { name: 'Antwort abgeben' });
  await expect(abgeben).toBeDisabled();
  await zuordnen(page, 'notizen.txt — neu angelegt, noch kein git add', 'unversioniert');
  await expect(page.getByText('1 von 4 zugeordnet')).toBeVisible();
  await zuordnen(page, 'liesmich.md — im Editor geändert, kein git add', 'geändert');
  await zuordnen(page, 'preise.md — geändert und anschließend git add ausgeführt', 'vorgemerkt');
  await expect(abgeben).toBeDisabled();
  await zuordnen(page, 'lizenz.txt — seit dem letzten Commit nicht angefasst', 'unverändert');
  await abgeben.click();

  await expect(page.getByText('Richtig', { exact: true })).toBeVisible();
  await expect(page.getByText('So steht es jetzt um diese Begriffe')).toBeVisible();
  await expect(page.getByText('Arbeitsverzeichnis', { exact: true })).toBeVisible();
  await expect(page.getByText('arbeitsverzeichnis', { exact: true })).toHaveCount(0);

  // Die Leiste weiß es ohne Neuladen.
  const leiste = page.getByRole('navigation', { name: 'Schritte dieser Lektion' });
  await expect(leiste.getByRole('link', { name: 'Aufgabe 1, bestanden' })).toBeVisible();
});

test('Der Rückblick führt zur offenen Aufgabe und danach zur nächsten Lektion', async () => {
  await page.goto(`${LEKTION}/7`);
  await expect(page.getByText('1 von 4 Aufgaben bestanden.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Aufgabe 1 öffnen' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Aufgabe 2 öffnen' }).click();
  await expect(page).toHaveURL(new RegExp(`${LEKTION}/4$`));

  await aufgabeLoesen(page, 'drei-orte-drei-von-fuenf');
  await page.getByRole('link', { name: 'Weiter' }).click();
  await aufgabeLoesen(page, 'drei-orte-interpretation');
  await page.getByRole('link', { name: 'Weiter' }).click();
  await aufgabeLoesen(page, 'drei-orte-geheimnis-vorgemerkt');
  await page.getByRole('link', { name: 'Weiter' }).click();

  await expect(page.getByRole('heading', { name: 'Lektion abgeschlossen' })).toBeVisible();
  await expect(page.getByText('1 von 7 Lektionen in diesem Modul')).toBeVisible();
  const weiter = page.getByRole('region', { name: 'Wie es von hier aus geht' });
  await expect(weiter.getByRole('link', { name: /Nächste Lektion/ })).toBeVisible();
  await expect(weiter.getByRole('link', { name: /Zum Ausprobieren im Lab/ })).toBeVisible();

  await page.goto('/fortschritt');
  await expect(page.locator('.lp-stage-sign[data-zustand="begonnen"]')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Arbeitsverzeichnis' })).toBeVisible();
});

test('Kleine Modelle antworten auf Regler und Knöpfe, auch mit der Tastatur', async () => {
  const modell = page.locator('[data-modell]');
  const urteil = modell.getByRole('status');

  // Drei Orte: Nach dem Vormerken weiterzuarbeiten ändert den Commit nicht.
  await page.goto(`${LEKTION}/1`);
  await modell.getByRole('button', { name: 'Datei ändern' }).click();
  await modell.getByRole('button', { name: 'git add' }).click();
  await modell.getByRole('button', { name: 'Datei ändern' }).click();
  await expect(urteil).toContainText('Ein Commit nimmt nur Fassung 2 mit.');
  await modell.getByRole('button', { name: 'git commit' }).click();
  await expect(urteil).toContainText('Fassung 3 liegt nur im Arbeitsverzeichnis.');

  // Zwei Pfeile: Die Länge ändert nichts, der Winkel schon.
  await page.goto('/lektion/aehnlichkeit-berechnen/1');
  await expect(urteil).toContainText('Kosinusähnlichkeit 0,77.');
  await modell.getByRole('slider', { name: 'Länge von b' }).press('End');
  await expect(modell.getByRole('slider', { name: 'Länge von b' })).toHaveValue('3');
  await expect(urteil).toContainText('Kosinusähnlichkeit 0,77.');
  await modell.getByRole('slider', { name: 'Winkel zwischen a und b' }).press('End');
  await expect(urteil).toContainText('Kosinusähnlichkeit −1,00.');

  // Merge: Ein Commit auf main macht aus dem Fast-Forward einen Merge-Commit.
  await page.goto('/lektion/merge-verstehen/1');
  await expect(urteil).toContainText('Fast-Forward');
  await modell.getByRole('slider', { name: 'Neue Commits auf main' }).press('ArrowRight');
  await expect(urteil).toContainText('Merge-Commit');

  // Chunks: Der Overlap hält Regel und Ausnahme zusammen.
  await page.goto('/lektion/von-dokumenten-zu-chunks/1');
  await expect(urteil).toContainText('sind getrennt');
  await modell.getByRole('slider', { name: 'Overlap' }).press('ArrowRight');
  await expect(urteil).toContainText('In Chunk 2 stehen Regel und Ausnahme zusammen.');

  await page.goto('/lektion/retrieval-beurteilen/1');
  await modell.getByRole('slider', { name: 'Anzahl der Treffer' }).press('End');
  await expect(urteil).toContainText('alles Passende');

  await page.goto('/lektion/training-inferenz-und-kontext/1');
  await modell.getByRole('slider', { name: 'Länge des Gesprächs' }).press('End');
  await expect(urteil).toContainText('Die Nachrichten 1 bis 4 sind heruntergefallen.');

  await page.goto('/lektion/branches-verstehen/1');
  await modell.getByRole('button', { name: 'Zu feature wechseln' }).click();
  await modell.getByRole('button', { name: 'Auf feature committen' }).click();
  await expect(urteil).toContainText('feature ist auf c03 gewandert. main blieb, wo es war.');
  expect(fehler).toEqual([]);
});

test('Kleine Modelle passen auf jedes Telefon und haben daumengroße Regler', async () => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const slug of Object.keys(MODELL_VON_LEKTION)) {
    await page.goto(`/lektion/${slug}/1`);
    const modell = page.locator('[data-modell]');
    await expect(modell).toBeVisible();
    const breite = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(breite, slug).toBeLessThanOrEqual(320);
    for (const bedienung of await modell.locator('button, input').all()) {
      expect((await bedienung.boundingBox())!.height, slug).toBeGreaterThanOrEqual(44);
    }
  }
  await page.setViewportSize({ width: 1280, height: 900 });
});

test('Bibliothek und Glossar lassen sich durchsuchen', async () => {
  await page.goto('/lernen');
  await expect(page.getByRole('link', { name: 'Tokens und Tokenisierung' })).toBeHidden();
  await modulAufklappen(page, 'LLM-Grundlagen');
  await expect(page.getByRole('link', { name: 'Tokens und Tokenisierung' })).toBeVisible();

  await page.getByRole('searchbox', { name: 'Lektion, Modul oder Begriff suchen' }).fill('TOKENI');
  await expect(page.getByText(/^\d+ Lektion(en)? gefunden$/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Tokens und Tokenisierung' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Git — die Grundlagen' })).toHaveCount(0);

  await page.getByRole('searchbox').fill('gibt es bestimmt nicht');
  await expect(page.getByText('Nichts gefunden')).toBeVisible();

  // Ein Modulzeichen im Fortschritt führt zum Modul und öffnet es auch.
  await page.goto('/fortschritt');
  await page.getByRole('link', { name: /^Git\s+1 von 7 Lektionen$/ }).click();
  await expect(page).toHaveURL(/\/lernen#modul-git-grundlagen$/);
  await expect(page.getByRole('link', { name: 'Die drei Orte einer Datei' })).toBeVisible();

  await page.goto('/glossar');
  await page.getByRole('searchbox', { name: 'Begriff suchen' }).fill('kontextfenster');
  await expect(page.getByRole('navigation', { name: 'Anfangsbuchstaben' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Kontextfenster|Context/ }).first()).toBeVisible();
});

test('Keine ernsten Verstöße gegen WCAG 2.2 AA, hell und dunkel', async () => {
  test.setTimeout(120_000);
  const seiten = [
    '/pfad',
    '/lernen',
    '/labs',
    '/labs/tokenizer-lab',
    '/fortschritt',
    '/glossar',
    '/nachschlagen',
    '/setup',
    ...[1, 2, 3, 7].map((schritt) => `${LEKTION}/${schritt}`),
    ...Object.keys(MODELL_VON_LEKTION).map((slug) => `/lektion/${slug}/1`),
    '/',
  ];
  for (const schema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: schema, reducedMotion: 'reduce' });
    for (const seite of seiten) {
      await page.goto(seite);
      const ergebnis = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
        .analyze();
      const ernst = ergebnis.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect
        .soft(
          ernst.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
          `${seite} (${schema})`,
        )
        .toEqual([]);
    }
  }
  expect(fehler).toEqual([]);
});
