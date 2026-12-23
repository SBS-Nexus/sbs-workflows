import { expect, test } from '@playwright/test';
import { registriere } from './helfer';

/**
 * E06: Jede Antwort trägt die Anfrage-Kennung als `X-Request-Id`, Seiten wie
 * Server Actions. Wer einen Fehler meldet, kann sie nennen, und der Betrieb
 * findet damit alle Protokollzeilen dieser Anfrage. Dass jede Zeile sie
 * trägt, prüft `tests/unit/beobachtbarkeit.test.ts`.
 */

const KENNUNG = /^[0-9a-f]{16}$/;

test('Seiten tragen eine Anfrage-Kennung, bei jedem Aufruf eine neue', async ({ page }) => {
  const erste = (await page.goto('/'))?.headers()['x-request-id'];
  const zweite = (await page.goto('/'))?.headers()['x-request-id'];
  expect(erste).toMatch(KENNUNG);
  expect(zweite).toMatch(KENNUNG);
  expect(erste).not.toBe(zweite);
});

test('auch die Antwort einer Server Action trägt sie', async ({ page }) => {
  const aktionen: (string | undefined)[] = [];
  page.on('response', (antwort) => {
    if (antwort.request().method() === 'POST' && antwort.request().headers()['next-action']) {
      aktionen.push(antwort.headers()['x-request-id']);
    }
  });

  await registriere(page, 'Kennung Testperson');

  expect(aktionen.length).toBeGreaterThan(0);
  for (const kennung of aktionen) expect(kennung).toMatch(KENNUNG);
});
