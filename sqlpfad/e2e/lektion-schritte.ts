import { expect, type Locator, type Page } from '@playwright/test';
import { LEHRPLAN } from '../src/content';
import type { Aufgabenart } from '../src/content/typen';

/** Die erste Lektion. Sie beginnt mit einer Auswahlaufgabe. */
export const ERSTE_LEKTION = LEHRPLAN.module[0]!.lektionen[0]!;

/** Die Aufgabe, die gerade zu sehen ist. Jede Aufgabe ist ein eigener Schritt. */
export function offeneAufgabe(page: Page): Locator {
  return page.locator('section[aria-labelledby^="aufgabe-"]').filter({ visible: true });
}

/** Öffnet eine Aufgabe über die Schrittleiste der Lektion. */
export async function oeffneAufgabe(page: Page, nummer: number): Promise<Locator> {
  await page
    .getByRole('navigation', { name: 'Schritte dieser Lektion' })
    .getByRole('link', { name: new RegExp(`^Aufgabe ${nummer}\\b`) })
    .click();
  await expect(
    page.getByRole('region', { name: new RegExp(`: Aufgabe ${nummer}$`) }),
  ).toBeVisible();
  return offeneAufgabe(page);
}

/** Nummer der ersten Aufgabe einer Art in der ersten Lektion. */
export function nummerDerArt(art: Aufgabenart): number {
  const stelle = ERSTE_LEKTION.aufgaben.findIndex((aufgabe) => aufgabe.art === art);
  if (stelle < 0) throw new Error(`Die erste Lektion hat keine Aufgabe der Art ${art}.`);
  return stelle + 1;
}
