/**
 * E7.3 — Testphase und ihr Ende (docs/E7-PLAN.md, Abschnitt 4).
 *
 * 30 Tage Team kostenlos, ohne Zahlungsdaten. Danach liest die Organisation
 * weiter, lädt aber niemanden mehr ein, bis ein Abo besteht. Gelöscht wird
 * nichts. Hier stehen nur Regeln ohne Datenbank, damit sich das Ende mit einer
 * verschobenen Uhr prüfen lässt.
 */
import { TESTPHASE_TAGE } from '../preise/preise.ts';

export type OrgStatusWert = 'TRIAL' | 'ACTIVE' | 'SUSPENDED';

/** Ab so vielen Tagen vor dem Ende wird der Hinweis deutlich. */
export const HINWEIS_AB_TAGEN = 7;

const TAG_MS = 24 * 60 * 60 * 1000;

export function testphaseEnde(angelegt: Date, tage = TESTPHASE_TAGE): Date {
  return new Date(angelegt.getTime() + tage * TAG_MS);
}

const berlinerTag = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Kalendertag in Berlin als UTC-Mitternacht – unabhängig von Sommer- und Winterzeit. */
function tagIndex(zeitpunkt: Date): number {
  const [jahr, monat, tag] = berlinerTag.format(zeitpunkt).split('-').map(Number);
  return Date.UTC(jahr ?? 1970, (monat ?? 1) - 1, tag ?? 1) / TAG_MS;
}

/** Kalendertage in Berlin von jetzt bis zum Ende: 0 heißt „endet heute“. */
export function kalendertageBis(ende: Date, jetzt: Date): number {
  return tagIndex(ende) - tagIndex(jetzt);
}

/** Nimmt die Organisation niemanden mehr auf? Gilt ohne Hintergrundlauf exakt ab dem Ende. */
export function istGesperrt(status: OrgStatusWert, testphaseEndetAm: Date | null, jetzt: Date): boolean {
  if (status === 'SUSPENDED') return true;
  return status === 'TRIAL' && testphaseEndetAm !== null && testphaseEndetAm.getTime() <= jetzt.getTime();
}

/** Ist die Testphase abgelaufen, aber noch nicht als beendet vermerkt? */
export function testphaseAbgelaufen(status: OrgStatusWert, testphaseEndetAm: Date | null, jetzt: Date): boolean {
  return status === 'TRIAL' && istGesperrt(status, testphaseEndetAm, jetzt);
}

export type Vertragslage =
  | { art: 'testphase'; endetAm: Date | null; restTage: number | null; bald: boolean }
  | { art: 'testphase-beendet'; endeteAm: Date | null }
  | { art: 'abo' }
  | { art: 'abo-beendet' };

export function vertragslage(
  eingabe: { status: OrgStatusWert; testphaseEndetAm: Date | null; hatteAbo: boolean },
  jetzt: Date,
): Vertragslage {
  const { status, testphaseEndetAm, hatteAbo } = eingabe;
  if (status === 'ACTIVE') return { art: 'abo' };
  if (status === 'SUSPENDED') {
    return hatteAbo ? { art: 'abo-beendet' } : { art: 'testphase-beendet', endeteAm: testphaseEndetAm };
  }
  if (testphaseAbgelaufen(status, testphaseEndetAm, jetzt)) {
    return { art: 'testphase-beendet', endeteAm: testphaseEndetAm };
  }
  if (!testphaseEndetAm) return { art: 'testphase', endetAm: null, restTage: null, bald: false };
  const restTage = Math.max(0, kalendertageBis(testphaseEndetAm, jetzt));
  return { art: 'testphase', endetAm: testphaseEndetAm, restTage, bald: restTage <= HINWEIS_AB_TAGEN };
}

/** „heute“, „morgen“, „in 5 Tagen“ – für Sätze wie „Die Testphase endet …“. */
export function restTageText(restTage: number): string {
  if (restTage <= 0) return 'heute';
  if (restTage === 1) return 'morgen';
  return `in ${restTage} Tagen`;
}

/** Warum eine Organisation niemanden aufnimmt – für verständliche Meldungen. */
export type Sperrgrund = 'testphase' | 'abo';

export const SPERR_TEXT: Readonly<Record<Sperrgrund, string>> = {
  testphase:
    'Die Testphase ist beendet. Mit einem Abo lädt eure Organisation wieder ein; alle Daten sind noch da.',
  abo: 'Das Abo ist beendet. Mit einem neuen Abo lädt eure Organisation wieder ein; alle Daten sind noch da.',
};
