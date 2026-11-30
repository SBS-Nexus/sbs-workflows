import { expect, test } from '@playwright/test';
import { expectNoSeriousA11yViolations, horizontalOverflow } from './helpers';

/**
 * E7.1 — Preise (docs/E7-PLAN.md, entschieden am 30.11.2026): kostenlos für
 * Privatpersonen, Team 12 € (jährlich) bzw. 15 € (monatlich) je Lernende,
 * Unternehmen ab 50 Lernenden auf Angebot, Bildung 50 %, Testphase 30 Tage.
 */
test('Preisseite zeigt drei Pläne mit den entschiedenen Preisen', async ({ page }) => {
  await page.goto('/preise');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kostenlos lernen');
  const plaene = page.getByRole('list', { name: 'Pläne' });
  await expect(plaene.getByRole('heading', { level: 3 })).toHaveText(['Kostenlos', 'Team', 'Unternehmen']);

  const team = plaene.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Team' }) });
  await expect(team).toContainText('12 € je Lernende und Monat');
  await expect(team).toContainText('144 € im Jahr');
  await expect(team).toContainText('monatlich 15 €');
  await expect(team).toContainText('jährlich spart ihr 20 %');
  await expect(team).toContainText('Admins und Lehrkräfte frei');
  await expect(team.getByRole('link', { name: '30 Tage kostenlos testen' })).toHaveAttribute('href', '/organisation');

  const unternehmen = plaene.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Unternehmen' }) });
  await expect(unternehmen).toContainText('Ab 50 Lernenden');
  await expect(unternehmen).toContainText('ab 9 € je Lernende und Monat');
  await expect(unternehmen.getByRole('link', { name: 'Angebot anfordern' })).toHaveAttribute('href', /^mailto:info@sbsdeutschland\.com\?subject=/);

  await expect(page.getByRole('main')).toContainText('50 % auf das Team-Abo');
  await expect(page.getByRole('main')).toContainText('netto zuzüglich Umsatzsteuer');
  await expectNoSeriousA11yViolations(page, 'Preise');
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await horizontalOverflow(page)).toBe(0);
});

test('Preise sind vom Fuß der Startseite erreichbar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Fußnavigation' }).getByRole('link', { name: 'Preise' }).click();
  await expect(page).toHaveURL('/preise');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kostenlos lernen');
});
