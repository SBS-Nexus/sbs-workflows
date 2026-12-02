import { test, expect } from '@playwright/test';
import { registriere } from './helfer';

/**
 * Das Lernziel aus dem Onboarding bestimmt den Pfad: Entscheider:innen
 * kommen ohne Terminal und Git zu den KI-Themen, und ein Wechsel des Ziels
 * auf der Pfadseite gilt sofort.
 */
test('Lernziel Entscheider:in: kompakter Pfad, Terminal unter „Weitere Module“, Ziel änderbar', async ({
  page,
}) => {
  await registriere(page, 'Lernzieltest');

  await expect(
    page.getByText('Dein Ziel bestimmt, welche Module dein Pfad enthält.'),
  ).toBeVisible();
  await page.getByRole('radio', { name: 'Als Entscheider:in' }).check();
  await page.getByRole('button', { name: 'Weiter' }).click();
  for (let i = 0; i < 3; i += 1) {
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: 'Weiter' }).click();
  }
  await page.getByRole('button', { name: 'Überspringen' }).click();
  await page.getByRole('button', { name: /Los geht/ }).click();
  await page.getByRole('link', { name: 'Zum Lernpfad' }).click();
  await expect(page).toHaveURL(/\/pfad$/);

  const main = page.getByRole('main');
  await expect(main.getByText('„Als Entscheider:in“ zugeschnitten')).toBeVisible();
  await expect(main.getByText(/^0 von \d+ Lektionen abgeschlossen$/)).toBeVisible();

  const weitere = page.getByRole('region', { name: 'Weitere Module' });
  await expect(weitere).toBeVisible();
  await expect(weitere.getByRole('heading', { name: 'Technischer Arbeitsplatz' })).toBeVisible();
  await expect(weitere.getByRole('heading', { name: 'Git — die Grundlagen' })).toBeVisible();
  await expect(
    weitere.getByRole('heading', { name: 'KI verantwortungsvoll einsetzen' }),
  ).toHaveCount(0);
  await expect(
    main.getByRole('heading', { name: 'KI verantwortungsvoll einsetzen' }),
  ).toBeVisible();

  // Ziel wechseln: ganzer Kurs, keine weiteren Module mehr.
  await page.getByText('Dein Ziel:').click();
  await page.getByLabel('Wofür möchtest du AIPfad vor allem nutzen?').selectOption('DEVELOPER');
  await page.getByRole('button', { name: 'Ziel übernehmen' }).click();
  await expect(main.getByText('„Als Entwickler:in“ zugeschnitten')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Weitere Module' })).toHaveCount(0);
  await expect(main.getByRole('heading', { name: 'Technischer Arbeitsplatz' })).toBeVisible();
});
