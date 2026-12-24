import { expect, type Page } from '@playwright/test';

/**
 * Prüfungen für die gemeinsame Lernbühne, in jeder App dieselben.
 *
 * Kanonische Quelle: docs/learning-stage/buehnen-pruefung.ts, Kopien unter
 * `e2e/`. Gemessen wird das Ergebnis im Browser: Randfarben gingen schon
 * einmal still verloren, ohne dass ein Typ oder ein Text sich geändert hätte.
 */

/** Weg der Module: Zeichen in Modulfarbe, ein Modul offen, Zeilen groß genug. */
export async function erwarteLernweg(page: Page, label: string): Promise<void> {
  const weg = page.locator('.lp-stage-path > li');
  const zeichen = await weg
    .locator('.lp-stage-sign')
    .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).color));
  expect(zeichen.length, `${label}: ein Zeichen je Modul`).toBe(await weg.count());
  expect(new Set(zeichen).size, `${label}: verschiedene Modulfarben`).toBeGreaterThan(5);

  await expect(weg.locator('details[open]'), `${label}: ein Modul offen`).toHaveCount(1);
  const zeilen = weg.locator('details[open] a.lp-stage-row');
  const hoehen = await zeilen.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().height),
  );
  expect(hoehen.length, `${label}: Lektionen im offenen Modul`).toBeGreaterThan(1);
  expect(Math.min(...hoehen), `${label}: Zielgröße`).toBeGreaterThanOrEqual(44);
}

/** Kein Schritt der Lektion ist breiter als der Bildschirm, jeder Punkt gut zu treffen. */
export async function erwarteSchritteOhneUeberlauf(page: Page, label: string): Promise<void> {
  const schritte = page
    .getByRole('navigation', { name: 'Schritte dieser Lektion' })
    .getByRole('link');
  const anzahl = await schritte.count();
  expect(anzahl, `${label}: Schritte`).toBeGreaterThan(2);
  for (let i = 0; i < anzahl; i += 1) {
    await schritte.nth(i).click();
    await expect(schritte.nth(i)).toHaveAttribute('aria-current', 'step');
    const zuBreit = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(zuBreit, `${label}: Schritt ${i + 1} läuft über`).toBeLessThanOrEqual(0);
  }
}
