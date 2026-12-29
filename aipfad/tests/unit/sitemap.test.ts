import { describe, expect, it, vi } from 'vitest';

vi.mock('@/server/site', () => ({
  absoluteUrl: (pfad = '/') => `https://beispiel.test${pfad === '/' ? '' : pfad}`,
}));

const { default: sitemap } = await import('@/app/sitemap');

/**
 * Das Seitenverzeichnis nennt nur Adressen, die selbst eine Seite liefern.
 * Anmelden und Registrieren leiten mit dem gemeinsamen Konto weiter und
 * gehören deshalb nicht hinein.
 */
describe('sitemap', () => {
  const adressen = sitemap().map((eintrag) => eintrag.url);

  it('enthält die Startseite', () => {
    expect(adressen).toContain('https://beispiel.test');
  });

  it('enthält keine Adresse, die zur Anmeldung weiterleitet', () => {
    for (const pfad of ['/anmelden', '/registrieren', '/auth/']) {
      expect(adressen.filter((adresse) => adresse.includes(pfad))).toEqual([]);
    }
  });
});
