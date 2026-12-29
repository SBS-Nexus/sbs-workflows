import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import loesungen from '../scripts/project-reference-solutions.json' with { type: 'json' };
import { messeEditorfarben } from './editorfarben';
/* Python lädt hier erst mit dem ersten Lauf, deshalb die langen Fristen. */
import { completeOnboarding, freshAccount, register } from './helpers';

/**
 * Projekte aus dem Betrieb (docs/LERNERLEBNIS.md, Etappe 4): vom Lernpfad über
 * die Übersicht und den Zettel bis zum Stempel, mit echtem Python im Browser.
 */
test.describe.configure({ mode: 'serial' });

let page: Page;

test.beforeAll(async ({ browser }) => {
  // Eigener Kontext: Die Prüfung der Barrierefreiheit öffnet darin eine zweite Seite.
  page = await (await browser.newContext()).newPage();
  await register(page, freshAccount());
  await completeOnboarding(page);
});

test.afterAll(async () => {
  await page.context().close();
});

async function schreibe(code: string): Promise<void> {
  await page.locator('.cm-content').first().fill(code);
}

const zettel = () => page.getByRole('region', { name: 'Der Auftrag' });

test('der Lernpfad schlägt genau ein Projekt vor', async () => {
  const bereich = page.getByRole('region', { name: 'Aus dem Betrieb' });
  await expect(bereich.getByRole('link', { name: /Die Liste zum Packen/ })).toContainText(
    'Passt jetzt',
  );
  await bereich.getByRole('link', { name: 'Alle Projekte' }).click();
  await page.waitForURL('**/projekte');
});

test('die Übersicht zeigt vier freie Projekte und vier aus dem Betrieb', async () => {
  await expect(
    page.getByRole('region', { name: 'Deine ersten Programme' }).getByRole('heading', { level: 3 }),
  ).toHaveCount(4);
  const betrieb = page.getByRole('region', { name: 'Aus dem Betrieb' });
  await expect(betrieb.getByRole('link')).toHaveCount(4);
  await expect(betrieb.getByText('Passt jetzt')).toHaveCount(1);
  await expect(page.getByText(/gesperrt/)).toHaveCount(1);
  await expect(betrieb.getByRole('link', { name: /Der Angebotsrechner/ })).toContainText(
    'Katrin Storz',
  );
});

test('auf dem Zettel stehen Person, Nachricht und Ziele', async () => {
  await page.getByRole('link', { name: /Die Liste zum Packen/ }).click();
  await page.waitForURL('**/projekte/materialliste');
  await expect(zettel()).toContainText('Miriam Hoff');
  await expect(zettel()).toContainText('Notbeleuchtung');
  await expect(zettel().getByRole('listitem')).toHaveCount(5);
  await expect(zettel().getByText('Erledigt', { exact: true })).toHaveCount(0);
});

test('bloßes Ansehen beginnt noch kein Projekt', async () => {
  // Der Zwischenstand wird zwei Sekunden nach der letzten Änderung gesichert.
  await page.waitForTimeout(2_600);
  await page.goto('/projekte');
  await expect(page.getByRole('link', { name: /Die Liste zum Packen/ })).toContainText(
    'Braucht: Listen und Tupel',
  );
});

test('eine sichtbare Prüfung ohne Ausgabe wird beim Ausprobieren wirklich geprüft', async () => {
  await page.goto('/projekte/angebotsrechner');
  // Die Funktion gibt immer 0 zurück. Früher galt das als bestanden, weil nichts abstürzt.
  await schreibe('def netto(positionen):\n    return 0\n');
  await page.getByRole('button', { name: /Mit Tests|Tests ausführen/i }).click();
  await expect(page.getByText(/Nicht bestanden:/).first()).toBeAttached({ timeout: 90_000 });
});

test('mit Lösung und Reflexion sitzt der Stempel, und er bleibt', async () => {
  await page.goto('/projekte/materialliste');
  await schreibe(loesungen.materialliste);
  await page
    .getByLabel('Deine Reflexion zum Projekt')
    .fill('Am schwersten war die Reihenfolge: erst prüfen, dann anhängen, dann neu fragen.');
  await page.getByRole('button', { name: 'Projekt einreichen und prüfen' }).click();
  await expect(zettel().getByText('Erledigt', { exact: true })).toBeVisible({ timeout: 90_000 });
  await expect(
    page.getByRole('link', { name: 'Weiter mit: Stundenzettel zusammenzählen' }),
  ).toBeVisible();

  // Danach etwas kaputt machen: Der Lauf sagt es, die Abnahme bleibt.
  await schreibe('print("kaputt")');
  await page.getByRole('button', { name: 'Projekt einreichen und prüfen' }).click();
  await expect(page.getByText(/Noch kein Meilenstein vollständig erfüllt/)).toBeVisible({
    timeout: 90_000,
  });
  await expect(zettel().getByText('Erledigt', { exact: true })).toBeVisible();
  await page.reload();
  await expect(zettel().getByText('Erledigt', { exact: true })).toBeVisible();
});

test('von dort geht es ins nächste Projekt, mit eigenem Code', async () => {
  await page.getByRole('link', { name: /Weiter mit/ }).click();
  await page.waitForURL('**/projekte/stundenzettel');
  await expect(page.locator('.cm-content').first()).toContainText('TEAM');
  await expect(zettel()).toContainText('Die Chefin');
  await page.goto('/projekte');
  const fertig = page.getByRole('link', { name: /Die Liste zum Packen/ });
  await expect(fertig).toContainText('Abgenommen');
  await expect(fertig).toContainText('Erledigt');
});

test('das Codefeld ist hell und dunkel lesbar, auch Zeilennummern und Schreibmarke', async () => {
  for (const farbe of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: farbe, reducedMotion: 'reduce' });
    await page.goto('/projekte/materialliste');
    await schreibe('# Liste\nfor i in range(3):\n    print("Kabel", i)');
    const { befunde, rand } = await messeEditorfarben(page);
    expect(befunde.length, farbe).toBeGreaterThan(8);
    expect(rand, farbe).toBeLessThan(1.5);
    expect(
      befunde.filter((befund) => befund.kontrast < befund.noetig),
      farbe,
    ).toEqual([]);
  }
});

test('barrierefrei und ohne Querlaufen, hell und dunkel, auch auf dem Telefon', async () => {
  for (const farbe of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: farbe, reducedMotion: 'reduce' });
    for (const breite of [1280, 390]) {
      await page.setViewportSize({ width: breite, height: 844 });
      for (const pfad of ['/projekte', '/projekte/materialliste', '/projekte/rechnungslauf']) {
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
