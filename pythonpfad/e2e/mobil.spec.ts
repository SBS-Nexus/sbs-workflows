import { expect, test } from '@playwright/test';
import { completeOnboarding, freshAccount, register } from './helpers';

/**
 * Mobile Nutzbarkeit.
 *
 * Geprüft wird, was auf einem Telefon tatsächlich schiefgehen kann: eine
 * verdeckte Navigation, waagerechtes Scrollen der ganzen Seite und zu kleine
 * Bedienflächen.
 */
test('lässt sich auf dem Telefon vollständig bedienen', async ({ page }) => {
  const account = freshAccount();
  await register(page, account);
  await completeOnboarding(page);

  await test.step('Die untere Navigationsleiste ist erreichbar', async () => {
    const navigation = page.getByRole('navigation', { name: 'Hauptnavigation' }).last();
    await expect(navigation.getByRole('link', { name: 'Lernen' })).toBeVisible();
    await expect(navigation.getByRole('link', { name: 'Überblick' })).toBeVisible();

    await navigation.getByRole('link', { name: 'Überblick' }).click();
    await page.waitForURL('**/fortschritt');
    await expect(page.getByRole('heading', { name: 'Dein Lernstand' })).toBeVisible();
  });

  await test.step('Bedienflächen sind groß genug', async () => {
    const navigation = page.getByRole('navigation', { name: 'Hauptnavigation' }).last();
    const link = navigation.getByRole('link', { name: 'Lernen' });
    const box = await link.boundingBox();

    expect(box).not.toBeNull();
    // Empfehlung aus WCAG 2.2 (2.5.8 Target Size, Minimum): mindestens 24 CSS-Pixel;
    // hier deutlich darüber, weil die Leiste mit dem Daumen bedient wird.
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });

  await test.step('Die Seite scrollt nicht waagerecht', async () => {
    for (const pfad of ['/lernen', '/fortschritt', '/wiederholen', '/projekte']) {
      await page.goto(pfad);
      const ueberbreite = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(ueberbreite, `Seite ${pfad} scrollt waagerecht`).toBeLessThanOrEqual(1);
    }
  });

  await test.step('Die Lektion führt Schritt für Schritt, jeder ist mit dem Daumen zu treffen', async () => {
    await page.goto('/lernen/was-ist-ein-programm');

    const schritte = page.getByRole('navigation', { name: 'Schritte dieser Lektion' });
    await expect(schritte.getByRole('link')).toHaveCount(7);
    for (const link of await schritte.getByRole('link').all()) {
      const box = await link.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(24);
    }

    await schritte.getByRole('link', { name: /Aufgabe 1/ }).click();
    await expect(page.getByRole('region', { name: 'Was macht ein Programm aus?' })).toBeVisible();

    // Idee und Beispiel liegen unter der Aufgabe, einen Sprung entfernt.
    await page.getByRole('link', { name: 'Idee und Beispiel nachsehen' }).click();
    await expect(page.getByRole('heading', { name: 'Zum Nachsehen' })).toBeInViewport();
  });

  await test.step('In der Lektion ragt nichts über den Bildschirmrand', async () => {
    // Schmales Telefon: Bei 412 px passte der Text noch knapp, darunter nicht.
    const breite = 360;
    await page.setViewportSize({ width: breite, height: 780 });
    // Passt der Inhalt nicht, zieht das Telefon die ganze Seite auf. Dann
    // wächst auch `innerWidth` mit; gemessen wird deshalb gegen die echte Breite.
    expect(await page.evaluate(() => window.innerWidth)).toBe(breite);
    for (let schritt = 1; schritt <= 7; schritt += 1) {
      await page.goto(`/lernen/was-ist-ein-programm?schritt=${schritt}`);
      // Nur was in einem eigenen Rollbereich liegt, darf breiter sein.
      const zuBreit = await page.evaluate((grenze) => {
        const rollt = (element: Element | null): boolean => {
          for (let e = element; e && e.tagName !== 'MAIN'; e = e.parentElement) {
            if (/auto|scroll/.test(getComputedStyle(e).overflowX)) return true;
          }
          return false;
        };
        return [...document.querySelectorAll('main *')]
          .filter((e) => e.getClientRects().length > 0 && !rollt(e.parentElement))
          .map((e) => ({ name: e.tagName.toLowerCase(), rechts: e.getBoundingClientRect().right }))
          .filter((e) => e.rechts > grenze + 1)
          .map((e) => `${e.name} bis ${Math.round(e.rechts)} px`);
      }, breite);
      expect(zuBreit, `Schritt ${schritt}`).toEqual([]);
    }
  });
});

test('bietet eine Sprungmarke zum Hauptinhalt', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');

  const sprungmarke = page.getByRole('link', { name: /Direkt zum Hauptinhalt springen/ });
  await expect(sprungmarke).toBeFocused();
});
