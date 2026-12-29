import { expect, type Page } from '@playwright/test';
import { AUFTRAEGE } from '../src/content/auftraege';
import { course } from '../src/content/course';
import type { ExerciseContent } from '../src/domain/content/schema';

/**
 * Gemeinsame Schritte für die End-to-End-Prüfungen.
 *
 * Das Onboarding führt seit der Einbindung der Einstufung durch mehrere
 * Bildschirme. Ohne eine gemeinsame Stelle müsste jede Prüfung diesen Weg
 * eigenständig nachbauen — und bei der nächsten Änderung am Onboarding
 * würden wieder alle zugleich brechen.
 */

export const TESTPASSWORT = 'ein-sehr-sicheres-testpasswort-123';

/** Legt ein frisches Konto an und bleibt im Onboarding stehen. */
export async function registriere(page: Page, name = 'E2E Testperson'): Promise<string> {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;
  await page.goto('/registrieren');
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('E-Mail-Adresse').fill(email);
  await page.getByLabel('Passwort').fill(TESTPASSWORT);
  await page.getByRole('button', { name: 'Konto anlegen' }).click();
  await expect(
    page,
    'Bleibt die Seite stehen, sind meist mehr als 60 Konten je Stunde angelegt: geteiltesKonto() nutzen',
  ).toHaveURL(/\/onboarding$/);
  return email;
}

/**
 * Ein Konto für mehrere Prüfungen derselben Datei.
 *
 * Der ganze Lauf darf höchstens 60 Konten anlegen, dann greift die Grenze für
 * Registrierungen (`registerPerIp`). Sie ist Absicht und bleibt auch im Test
 * an. Wer Seiten nur ansieht, meldet sich deshalb hiermit an: Beim ersten
 * Aufruf entsteht das Konto, danach reicht seine Sitzung.
 *
 * Ein eigenes Konto (`registriere`) braucht, wer Lernfortschritt oder
 * Einstellungen verändert, die eine andere Prüfung der Datei stören.
 */
export function geteiltesKonto(name?: string): (page: Page) => Promise<void> {
  let sitzung: Awaited<ReturnType<ReturnType<Page['context']>['cookies']>> | undefined;
  return async (page) => {
    if (sitzung) {
      await page.context().addCookies(sitzung);
      await page.goto('/pfad');
      await expect(page).toHaveURL(/\/pfad$/);
      return;
    }
    await registriere(page, name);
    await onboardingAbschliessen(page);
    sitzung = await page.context().cookies();
  };
}

/** Beantwortet die vier Einstellungen mit der jeweils ersten Möglichkeit. */
export async function einstellungenBeantworten(page: Page): Promise<void> {
  for (let i = 0; i < 4; i += 1) {
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: 'Weiter' }).click();
  }
}

/**
 * Führt das Onboarding zu Ende und landet im Lernpfad.
 *
 * Immer ohne Einstufung: Die Prüfungen, die den Pfad dahinter betreffen,
 * sollen nicht acht Fragen mitschleppen. Den Weg MIT Einstufung geht
 * `onboarding-placement.spec.ts` — dort ist er der Gegenstand der Prüfung
 * und keine Vorbereitung.
 */
export async function onboardingAbschliessen(page: Page): Promise<void> {
  await einstellungenBeantworten(page);
  await page.getByRole('button', { name: 'Überspringen' }).click();
  await page.getByRole('button', { name: /Los geht/ }).click();
  await page.getByRole('link', { name: 'Zum Lernpfad' }).click();
  await expect(page).toHaveURL(/\/pfad$/);
}

/**
 * Klappt ein Modul in der Bibliothek auf.
 *
 * Die Lektionen stehen dort in einem zugeklappten Bereich: 23 Module auf
 * einen Blick, die Einzelheiten auf Wunsch.
 */
export async function modulAufklappen(page: Page, titel: string): Promise<void> {
  await page.locator('summary').filter({ hasText: titel }).click();
}

/** Ordnet einen Eintrag einer Einsortier-Aufgabe zu: ein Tipp je Zeile. */
export async function zuordnen(page: Page, eintrag: string, kategorie: string): Promise<void> {
  await page
    .getByRole('group', { name: eintrag, exact: true })
    .getByRole('radio', { name: kategorie, exact: true })
    .check();
}

/** Sortiert eine Reihenfolge-Aufgabe mit den Pfeilknöpfen, ohne Ziehen. */
export async function reihenfolgeLegen(page: Page, ziel: readonly string[]): Promise<void> {
  const zeilen = page.getByRole('list', { name: 'Deine Reihenfolge' }).getByRole('listitem');
  await expect(zeilen).toHaveCount(ziel.length);
  for (const [index, text] of ziel.entries()) {
    const aktuell = (await zeilen.allInnerTexts()).findIndex((z) => z.includes(text));
    expect(aktuell, text).toBeGreaterThanOrEqual(index);
    for (let platz = aktuell; platz > index; platz -= 1) {
      await zeilen.nth(platz).getByRole('button', { name: 'Nach oben' }).click();
      // Erst weiter, wenn die Zeile wirklich eine Position nach oben gerückt ist.
      await expect(zeilen.nth(platz - 1)).toContainText(text);
    }
  }
}

/** Eine Aufgabe aus dem Kursinhalt samt ihrer Adresse in der Lektion oder im Auftrag. */
export function aufgabeMitAdresse(slug: string): { aufgabe: ExerciseContent; adresse: string } {
  for (const lektion of course.modules.flatMap((m) => m.lessons)) {
    const stelle = lektion.exercises.findIndex((e) => e.slug === slug);
    // Schritt 1 ist die Idee, Schritt 2 das Beispiel.
    if (stelle >= 0) {
      return {
        aufgabe: lektion.exercises[stelle]!,
        adresse: `/lektion/${lektion.slug}/${stelle + 3}`,
      };
    }
  }
  for (const auftrag of AUFTRAEGE) {
    const stelle = auftrag.ziele.findIndex((ziel) => ziel.aufgabe.slug === slug);
    // Schritt 1 ist der Zettel.
    if (stelle >= 0) {
      return {
        aufgabe: auftrag.ziele[stelle]!.aufgabe,
        adresse: `/auftraege/${auftrag.slug}/${stelle + 2}`,
      };
    }
  }
  throw new Error(`Aufgabe „${slug}“ gibt es nicht.`);
}

/**
 * Löst die gerade offene Aufgabe so, wie es ein Mensch täte: antippen und
 * abgeben. Welche Antwort stimmt, kommt aus dem Kursinhalt; so bleibt die
 * Prüfung richtig, wenn eine Lektion neue Aufgaben bekommt.
 */
export async function aufgabeLoesen(page: Page, slug: string): Promise<void> {
  const { aufgabe } = aufgabeMitAdresse(slug);
  const p = aufgabe.payload;
  await expect(page.getByRole('heading', { name: aufgabe.title, exact: true })).toBeVisible();
  switch (p.kind) {
    case 'singleChoice':
    case 'interpretation':
      await page.getByText(p.options.find((o) => o.id === p.correctOptionId)!.text).click();
      break;
    case 'scenarioDecision':
    case 'promptRepair':
      await page.getByText(p.options.find((o) => o.quality === 'optimal')!.text).click();
      break;
    case 'multipleChoice':
      for (const o of p.options.filter((x) => p.correctOptionIds.includes(x.id))) {
        await page.getByText(o.text, { exact: true }).click();
      }
      break;
    case 'classification':
      for (const e of p.items) {
        await zuordnen(page, e.text, p.categories.find((k) => k.id === e.correctCategoryId)!.label);
      }
      break;
    case 'ordering':
      await reihenfolgeLegen(
        page,
        p.correctOrder.map((id) => p.items.find((e) => e.id === id)!.text),
      );
      break;
    case 'fillIn':
      for (const luecke of p.blanks) {
        await page.getByLabel(luecke.description, { exact: true }).fill(luecke.accepted[0]!);
      }
      break;
    case 'terminalSimulation':
      for (const befehl of p.expectedCommands) {
        await page.getByLabel('Befehl eingeben').fill(befehl);
        await page.getByLabel('Befehl eingeben').press('Enter');
      }
      break;
    default:
      throw new Error(`Für ${p.kind} fehlt hier noch ein Weg.`);
  }
  await page
    .getByRole('button', { name: /^((Antwort|Reihenfolge) abgeben|Fertig — Befehle einreichen)$/ })
    .click();
  await expect(page.getByText('Richtig', { exact: true })).toBeVisible();
}
