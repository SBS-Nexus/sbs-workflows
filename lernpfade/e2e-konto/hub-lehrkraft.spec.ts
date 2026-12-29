import { expect, test, type Page } from '@playwright/test';
import { anmeldenBeimKonto, testkonten } from './konto';
import { anmeldenMitZweitemFaktor, kontoMitZweitemFaktor } from './zweiter-faktor';

/**
 * E08B (Roadmap): die Rolle Lehrkraft im Browser, gegen echten ZITADEL und
 * echte Hub-Datenbank. Die Rollenmatrix (src/server/organisation/
 * rechte.integration.test.ts) prüft die Rechte auf Dienstebene; hier geht es
 * um den ganzen Weg: Einladung als Lehrkraft, Beitritt mit zweitem Faktor,
 * was die Seite zeigt und was nicht, und dass ein manipuliertes Formular am
 * Server scheitert.
 */
if (!process.env.HUB_DATABASE_URL) {
  throw new Error('HUB_DATABASE_URL fehlt: Die Strecke der Organisationen braucht die Datenbank des Hubs.');
}

const NAME = `E2E Schule ${Date.now().toString(36)}`;

/** Bereiche, die nur Admins sehen; `Abo` nur, wenn die Abrechnung eingerichtet ist. */
const NUR_ADMIN = ['Prüfprotokoll', 'Einstellungen', 'Beitritt per Domain', 'Abo'];

async function einladungslink(seite: Page, rolle: string, team?: string): Promise<string> {
  await seite.getByLabel('Rolle', { exact: true }).selectOption({ label: rolle });
  if (team) await seite.getByLabel('Direkt ins Team (optional)').selectOption({ label: team });
  await seite.getByLabel('Für wie viele Personen?').fill('1');
  await seite.getByRole('button', { name: 'Einladungslink erstellen' }).click();
  const feld = seite.getByLabel('Einladungslink');
  await expect(feld).toHaveValue(/\/einladung\/[A-Za-z0-9_-]{40,}$/);
  return new URL(await feld.inputValue()).pathname;
}

test('Lehrkraft: lädt Lernende ein, führt Teams und Lernpläne, verwaltet nichts darüber hinaus', async ({ browser }) => {
  // Drei Anmeldungen, zwei davon mit Code; ist ein Code im selben 30-Sekunden-
  // Fenster schon verbraucht, wartet die Strecke wie eine echte App.
  test.setTimeout(180_000);
  const admin = kontoMitZweitemFaktor();
  const lehrkraft = kontoMitZweitemFaktor('lehrkraft');
  const { bestaetigt: lernend } = testkonten();

  // Admin legt die Organisation an und lädt eine Lehrkraft ein.
  const adminSeite = await (await browser.newContext()).newPage();
  await adminSeite.goto('/organisation');
  await adminSeite.getByRole('link', { name: 'Mit Lernpfade-Konto anmelden' }).click();
  await anmeldenMitZweitemFaktor(adminSeite, admin);
  await expect(adminSeite).toHaveURL('/organisation');
  await adminSeite.getByLabel('Name der Organisation').fill(NAME);
  await adminSeite.getByRole('button', { name: 'Organisation anlegen' }).click();
  await expect(adminSeite).toHaveURL(/\/organisation\/e2e-schule-[a-z0-9-]+$/);
  const orgAdresse = new URL(adminSeite.url()).pathname;
  // Gegenprobe für das, was die Lehrkraft gleich nicht sieht.
  await expect(adminSeite.getByLabel('Rolle', { exact: true }).locator('option')).toHaveText([
    'Admin',
    'Lehrkraft',
    'Lernend',
  ]);
  for (const bereich of ['Prüfprotokoll', 'Einstellungen', 'Beitritt per Domain']) {
    await expect(adminSeite.getByRole('region', { name: bereich, exact: true })).toBeVisible();
  }
  const lehrLink = await einladungslink(adminSeite, 'Lehrkraft');
  await expect(adminSeite.getByRole('list', { name: 'Offene Einladungen' })).toContainText('Lehrkraft · 0 von 1 genutzt');

  // Lehrkraft: Link öffnen, mit zweitem Faktor anmelden, beitreten.
  const lehrSeite = await (await browser.newContext()).newPage();
  await lehrSeite.goto(lehrLink);
  await expect(lehrSeite.getByRole('heading', { level: 1 })).toHaveText(NAME);
  await expect(lehrSeite.getByRole('main')).toContainText('als Lehrkraft beizutreten');
  await lehrSeite.getByRole('link', { name: 'Mit Lernpfade-Konto anmelden' }).click();
  await anmeldenMitZweitemFaktor(lehrSeite, lehrkraft);
  await expect(lehrSeite).toHaveURL(lehrLink);
  await lehrSeite.getByRole('button', { name: `${NAME} beitreten` }).click();
  await expect(lehrSeite).toHaveURL(orgAdresse);
  await expect(lehrSeite.getByText('du bist Lehrkraft')).toBeVisible();

  // Was die Lehrkraft sieht: Plätze, Einladen nur als Lernend, Teams, Mitglieder ohne Verwaltung.
  await expect(lehrSeite.getByRole('progressbar', { name: '0 von 10 Plätzen für Lernende belegt' })).toBeVisible();
  await expect(lehrSeite.getByLabel('Rolle', { exact: true }).locator('option')).toHaveText(['Lernend']);
  const mitglieder = lehrSeite.getByRole('list', { name: 'Mitglieder' });
  await expect(mitglieder).toContainText('Ada Lehrkraft (du)');
  await expect(mitglieder).toContainText('Ada Zweifaktor');
  await expect(mitglieder).toContainText('Admin');
  await expect(mitglieder.getByRole('button')).toHaveCount(0);
  for (const bereich of NUR_ADMIN) {
    await expect(lehrSeite.getByRole('region', { name: bereich, exact: true })).toHaveCount(0);
  }

  // Ein manipuliertes Formular (Admin statt Lernend) scheitert am Server.
  const rolle = lehrSeite.getByLabel('Rolle', { exact: true });
  await rolle.evaluate((feld: HTMLSelectElement) => {
    feld.add(new Option('Admin', 'ADMIN'));
    feld.value = 'ADMIN';
  });
  await lehrSeite.getByRole('button', { name: 'Einladungslink erstellen' }).click();
  // Im Hauptbereich: Auch Nexts Ansage für Seitenwechsel trägt role="alert".
  await expect(lehrSeite.getByRole('main').getByRole('alert')).toHaveText(
    'Für diesen Schritt fehlt die Berechtigung in dieser Organisation.',
  );
  await expect(lehrSeite.getByLabel('Einladungslink')).toHaveCount(0);

  // Team anlegen und dort einen Lernplan vergeben.
  await lehrSeite.reload();
  await lehrSeite.getByLabel('Name des Teams').fill('Physik');
  await lehrSeite.getByRole('button', { name: 'Team anlegen' }).click();
  await expect(lehrSeite).toHaveURL(`${orgAdresse}/teams/physik`);
  await expect(lehrSeite.getByRole('heading', { level: 1 })).toHaveText('Physik');
  const lernplan = lehrSeite.getByRole('region', { name: 'Lernplan', exact: true });
  await lernplan.getByLabel('Name des Lernplans').fill('Grundlagen');
  await lernplan.getByRole('button', { name: 'Lernplan anlegen' }).click();
  await expect(lernplan.getByRole('heading', { name: 'Grundlagen' })).toBeVisible();
  await lernplan.getByLabel('Pfad', { exact: true }).selectOption('ai');
  await lernplan.getByLabel('Ziel: abgeschlossene Lektionen').fill('1');
  await lernplan.getByRole('button', { name: 'Eintrag hinzufügen' }).click();
  await expect(lernplan.getByRole('list', { name: 'Einträge des Lernplans' })).toContainText('1. AIPfad');

  // Eine lernende Person direkt ins Team einladen.
  await lehrSeite.goto(orgAdresse);
  const lernLink = await einladungslink(lehrSeite, 'Lernend', 'Physik');
  const offene = lehrSeite.getByRole('list', { name: 'Offene Einladungen' });
  await expect(offene).toContainText('Lernend · 0 von 1 genutzt · Team Physik');
  await expect(offene).not.toContainText('Admin');

  // Die lernende Person tritt über den Link der Lehrkraft bei und sieht den Lernplan.
  const lernSeite = await (await browser.newContext()).newPage();
  await lernSeite.goto(lernLink);
  await expect(lernSeite.getByRole('main')).toContainText('direkt ins Team Physik');
  await lernSeite.getByRole('link', { name: 'Mit Lernpfade-Konto anmelden' }).click();
  await anmeldenBeimKonto(lernSeite, lernend);
  await expect(lernSeite).toHaveURL(lernLink);
  await lernSeite.getByRole('button', { name: `${NAME} beitreten` }).click();
  await expect(lernSeite).toHaveURL(orgAdresse);
  await expect(lernSeite.getByRole('list', { name: 'Deine Teams' })).toContainText('Physik');
  await expect(
    lernSeite.getByRole('region', { name: 'Dein Lernplan' }).getByRole('list', { name: 'Lernplan Grundlagen' }),
  ).toContainText('AIPfad');

  // Die Lehrkraft sieht die Person im Team, ohne Einwilligung nur in Summen.
  await lehrSeite.reload();
  await expect(lehrSeite.getByRole('progressbar', { name: '1 von 10 Plätzen für Lernende belegt' })).toBeVisible();
  await lehrSeite.getByRole('list', { name: 'Teams' }).getByRole('link', { name: 'Physik' }).click();
  const personen = lehrSeite.getByRole('list', { name: 'Personen im Team' });
  await expect(personen).toContainText('Ada Testkonto');
  await expect(personen).toContainText('nur in Summen');

  // Admin: Rolle und Protokoll zeigen, was die Lehrkraft getan hat, und nichts Abgewiesenes.
  await adminSeite.reload();
  await expect(adminSeite.getByRole('list', { name: 'Mitglieder' })).toContainText('Ada Lehrkraft');
  const protokoll = adminSeite.getByRole('region', { name: 'Prüfprotokoll' });
  await expect(protokoll).toContainText('Ada Lehrkraft ist als Lehrkraft beigetreten.');
  await expect(protokoll).toContainText('Ada Lehrkraft hat das Team „Physik“ angelegt.');
  await expect(protokoll).toContainText('Ada Lehrkraft hat den Lernplan „Grundlagen“ für das Team „Physik“ angelegt.');
  await expect(protokoll).toContainText(
    'Ada Lehrkraft hat einen Einladungslink für bis zu 1 Person als Lernend erstellt',
  );
  await expect(protokoll).toContainText('Ada Testkonto ist als Lernend beigetreten.');
  await expect(protokoll).not.toContainText('als Admin erstellt');
});
