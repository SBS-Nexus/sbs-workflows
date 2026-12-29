import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { messeEditorfarben } from './editorfarben';

/**
 * Ein Projekt bearbeiten.
 *
 * Was hier geprüft wird, sieht kein Unit-Test: dass ein gesicherter
 * Zwischenstand das Neuladen der Seite übersteht. Ein Speichern-Knopf, der eine
 * Erfolgsmeldung zeigt und nichts schreibt, sieht bis genau zu diesem Moment
 * völlig in Ordnung aus – und der Moment kommt beim Lernenden, nicht bei uns.
 */

function neueAdresse(): string {
  return `e2e-projekt-${Date.now()}-${Math.floor(Math.random() * 10_000)}@beispiel.test`;
}

const PASSWORT = 'nordwind-treppe-hafen-41';

async function meldeAn(page: Page): Promise<void> {
  await page.goto('/registrieren');
  await page.fill('#name', 'Testerin Projekt');
  await page.fill('#email', neueAdresse());
  await page.fill('#password', PASSWORT);
  await page.getByRole('button', { name: /Konto anlegen|Weiter|Los/i }).click();

  await expect(page).toHaveURL(/\/onboarding$/);
  await page.check('input[name=experience][value=READS_QUERIES]');
  await page.check('input[name=learningGoal][value=REPORTING]');
  await page.getByText('30 Minuten').click();
  await page.getByRole('button', { name: /Los geht/i }).click();
  await expect(page).toHaveURL(/\/fortschritt$/);
}

const PROJEKT = '/projekte/projekt-kundenliste';

const zettel = (page: Page) => page.getByRole('region', { name: 'Der Auftrag' });

test('die Projektliste führt zu einem Projekt', async ({ page }) => {
  await meldeAn(page);
  await page.goto('/projekte');

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Projekte');
  const karten = page.getByRole('list').getByRole('link', { name: /Braucht:/ });
  await expect(karten).toHaveCount(8);
  await expect(page.getByText('Passt jetzt')).toHaveCount(1);
  await page.getByRole('link', { name: /Kundenliste/i }).click();

  await expect(page).toHaveURL(/\/projekte\/projekt-kundenliste$/);
  await expect(page.getByRole('heading', { name: /Der Auftrag/i })).toBeVisible();
  await expect(zettel(page)).toContainText('Miriam Hoff');
});

test('Kriterien lassen sich mit der Tastatur abhaken und bleiben eine Notiz an sich selbst', async ({
  page,
}) => {
  await meldeAn(page);
  await page.goto(PROJEKT);

  const kaestchen = zettel(page).getByRole('checkbox');
  await expect(kaestchen).toHaveCount(4);
  await kaestchen.nth(1).focus();
  await page.keyboard.press('Space');
  await expect(kaestchen.nth(1)).toBeChecked();
  await expect(kaestchen.nth(0)).not.toBeChecked();
  await expect(zettel(page).getByText('Erledigt', { exact: true })).toHaveCount(0);

  await page.reload();
  await expect(kaestchen.nth(1)).not.toBeChecked();
});

test('barrierefrei und ohne Querlaufen, hell und dunkel, auch auf dem Telefon', async ({
  page,
}) => {
  await meldeAn(page);
  for (const farbe of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: farbe, reducedMotion: 'reduce' });
    for (const breite of [1280, 390]) {
      await page.setViewportSize({ width: breite, height: 844 });
      for (const pfad of ['/projekte', PROJEKT, '/projekte/projekt-lager']) {
        const ort = `${pfad} ${farbe} ${breite}`;
        await page.goto(pfad);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const ueberstand = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(ueberstand, ort).toBeLessThanOrEqual(0);
        const { violations } = await new AxeBuilder({ page }).include('main').analyze();
        expect(
          violations.map((befund) => `${befund.id}: ${befund.nodes[0]?.html}`),
          ort,
        ).toEqual([]);
      }
    }
  }
});

test('das Codefeld ist hell und dunkel lesbar, auch Zeilennummern und Schreibmarke', async ({
  page,
}) => {
  await meldeAn(page);
  for (const farbe of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: farbe, reducedMotion: 'reduce' });
    await page.goto(PROJEKT);
    for (const code of ['', "-- Liste\nSELECT Name, 1 AS Eins\nFROM Kunden WHERE Stadt = 'Ulm';"]) {
      await page.locator('.cm-content').fill(code);
      const { befunde, rand } = await messeEditorfarben(page);
      expect(befunde.length, farbe).toBeGreaterThan(code ? 8 : 1);
      expect(rand, farbe).toBeLessThan(1.5);
      expect(
        befunde.filter((befund) => befund.kontrast < befund.noetig),
        `${farbe}: ${code || 'leer'}`,
      ).toEqual([]);
    }
  }
});

test('ein gesicherter Zwischenstand übersteht das Neuladen', async ({ page }) => {
  await meldeAn(page);
  await page.goto(PROJEKT);

  await page.locator('.cm-content').fill('SELECT Name, Stadt FROM Kunden ORDER BY Name;');
  await page.fill('#notizen', 'Fehlender Ort wird mit einem eigenen Text kenntlich gemacht.');
  await page.getByRole('button', { name: /Zwischenstand sichern/i }).click();
  await expect(page.getByText('Gesichert')).toBeVisible();

  await page.reload();

  await expect(page.locator('.cm-content')).toContainText('ORDER BY Name');
  await expect(page.locator('#notizen')).toHaveValue(/kenntlich gemacht/);
});

test('als fertig markieren lässt sich zurücknehmen', async ({ page }) => {
  /*
   * Eine Abgabe ist kein Punkt ohne Wiederkehr. Wer zwei Tage später merkt,
   * dass die Summe nicht stimmt, soll weiterarbeiten dürfen.
   */
  await meldeAn(page);
  await page.goto(PROJEKT);

  await page.locator('.cm-content').fill('SELECT Name FROM Kunden;');
  await page.getByRole('button', { name: /Als fertig markieren/i }).click();
  await expect(page.getByText('Als fertig markiert')).toBeVisible();

  // Der Stempel kommt sofort, ohne Neuladen, und alle Kriterien sind abgehakt.
  await expect(zettel(page).getByText('Erledigt', { exact: true })).toBeVisible();
  await expect(zettel(page).getByRole('checkbox')).toHaveCount(0);

  await page.reload();
  await expect(zettel(page).getByText('Erledigt', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Weiter mit: Die Liste der offenen Aufträge' }),
  ).toBeVisible();

  await page.getByRole('button', { name: /Wieder in Bearbeitung nehmen/i }).click();

  /*
   * Auf den Satz im Callout prüfen, nicht auf dessen Überschrift.
   *
   * „Wieder in Bearbeitung" steht auch im Knopf daneben („… nehmen"). Diese
   * Prüfung war deshalb in beiden Ausgängen wertlos: Lief sie, bevor der
   * Callout erschien, traf sie den Knopf und wurde grün, ohne das Ergebnis
   * angesehen zu haben; erschien der Callout rechtzeitig, gab es zwei Treffer
   * und einen Strict-Mode-Fehler. Der Satz hier kommt nur an einer Stelle vor.
   */
  await expect(page.getByText('Das Abgabedatum ist gelöscht.')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: /Als fertig markieren/i })).toBeVisible();
  await expect(zettel(page).getByText('Erledigt', { exact: true })).toHaveCount(0);
});

test('ein serverweiter Befehl wird erklärt, aber die Arbeit nicht verworfen', async ({ page }) => {
  await meldeAn(page);
  await page.goto(PROJEKT);

  await page.locator('.cm-content').fill("EXEC xp_cmdshell 'dir';");
  await page.getByRole('button', { name: /Zwischenstand sichern/i }).click();

  await expect(page.getByText(/Hinweis zu deinem SQL/)).toBeVisible();
  await expect(page.getByText(/Gespeichert wurde trotzdem alles/)).toBeVisible();
});
