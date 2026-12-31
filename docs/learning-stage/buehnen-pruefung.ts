import AxeBuilder from '@axe-core/playwright';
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

/**
 * Kleines Modell der offenen Lektion: passt auf ein schmales Telefon, jede
 * Bedienung ist mit dem Daumen zu treffen, hell und dunkel ohne ernste
 * Verstöße gegen WCAG 2.2 AA.
 */
export async function erwarteModellBedienbar(page: Page, label: string): Promise<void> {
  const modell = page.locator('[data-modell]');
  await expect(modell, `${label}: ein Modell`).toHaveCount(1);
  await expect(modell.getByRole('status'), `${label}: Urteil`).not.toBeEmpty();

  const vorher = page.viewportSize();
  // Zuletzt 320 px: Dort werden auch Zielgröße und Kontrast geprüft.
  for (const breite of [390, 360, 320]) {
    await page.setViewportSize({ width: breite, height: 700 });
    // Direkt nach dem Verkleinern gelten kurz noch die Regeln der alten Breite.
    await page.waitForFunction((px) => matchMedia(`(width: ${px}px)`).matches, breite);
    const seite = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(seite, `${label}: Breite bei ${breite} px`).toBeLessThanOrEqual(breite);
    // Eine Kachel, aus der ihre Beschriftung ragt, verbreitert die Seite nicht.
    const ragtHeraus = await modell
      .locator('*')
      .evaluateAll((nodes) =>
        nodes
          .filter((node) => node.clientWidth > 1 && node.scrollWidth > node.clientWidth + 1)
          .map((node) => (node.textContent ?? '').slice(0, 40)),
      );
    expect(ragtHeraus, `${label}: Text ragt bei ${breite} px aus seinem Feld`).toEqual([]);
  }
  const hoehen = await modell
    .locator('button, input[type="range"], label:has(input)')
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
  expect(hoehen.length, `${label}: Bedienung`).toBeGreaterThan(0);
  expect(Math.min(...hoehen), `${label}: Zielgröße`).toBeGreaterThanOrEqual(44);

  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    const { violations } = await new AxeBuilder({ page })
      .include('[data-modell]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect
      .soft(
        violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
        `${label} (${colorScheme})`,
      )
      .toEqual([]);
  }
  await page.emulateMedia({ colorScheme: 'light' });
  if (vorher) await page.setViewportSize(vorher);
}
