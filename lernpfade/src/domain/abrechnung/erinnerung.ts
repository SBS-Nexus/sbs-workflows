/**
 * E7.3b — Erinnerung an das Ende der Testphase (docs/E7-PLAN.md, Abschnitt 10).
 *
 * Zwei Mitteilungen an die Admins: 7 Tage und 1 Tag vor dem Ende. Der Text ist
 * am 02.12.2026 freigegeben worden und steht hier wortgleich. Ein Lauf darf
 * ausfallen oder sich verspäten: Die 7-Tage-Mitteilung geht, solange noch
 * zwischen 2 und 7 Tage übrig sind; die letzte, sobald höchstens einer übrig
 * ist. Keine wird doppelt verschickt, und wer die erste verpasst hat, bekommt
 * nicht beide auf einmal.
 */
import { euro, TEAM } from '../preise/preise.ts';
import { kalendertageBis } from './testphase.ts';

export type Erinnerung = '7' | '1';

export const ERINNERUNG_AKTION: Readonly<Record<Erinnerung, string>> = {
  '7': 'trial.reminder.7',
  '1': 'trial.reminder.1',
};

export function faelligeErinnerung(
  testphaseEndetAm: Date,
  jetzt: Date,
  schonGesendet: ReadonlySet<Erinnerung>,
): Erinnerung | null {
  if (testphaseEndetAm.getTime() <= jetzt.getTime()) return null;
  const rest = kalendertageBis(testphaseEndetAm, jetzt);
  if (rest <= 1) return schonGesendet.has('1') ? null : '1';
  if (rest <= 7) return schonGesendet.has('7') || schonGesendet.has('1') ? null : '7';
  return null;
}

const langesDatum = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'Europe/Berlin' });

function html(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export type ErinnerungsMail = { betreff: string; text: string; html: string };

/** Der freigegebene Text (docs/E7-PLAN.md, Abschnitt 10), je Admin persönlich. */
export function erinnerungsMail(eingabe: {
  art: Erinnerung;
  name: string;
  organisation: string;
  endetAm: Date;
  adresse: string;
}): ErinnerungsMail {
  const datum = langesDatum.format(eingabe.endetAm);
  const betreff =
    eingabe.art === '1'
      ? 'Eure Testphase bei Lernpfade endet morgen'
      : `Eure Testphase bei Lernpfade endet am ${datum}`;
  const absaetze = [
    `Hallo ${eingabe.name},`,
    `die kostenlose Testphase von „${eingabe.organisation}“ endet am ${datum}. Danach lernen alle weiter, und alle Daten bleiben erhalten. Neue Einladungen und Beitritte gibt es dann mit dem Team-Abo: ${euro(TEAM.jaehrlichJeMonatCent)} je Lernende und Monat bei Jahreszahlung, ${euro(TEAM.monatlichCent)} bei monatlicher Zahlung, netto.`,
    `Abo abschließen: ${eingabe.adresse}`,
    'Fragen? Antworte einfach auf diese E-Mail.\nLernpfade · SBS Deutschland GmbH & Co. KG',
  ];
  const text = absaetze.join('\n\n');
  const htmlTeile = absaetze.map((absatz, i) =>
    i === 2
      ? `<p>Abo abschließen: <a href="${html(eingabe.adresse)}">${html(eingabe.adresse)}</a></p>`
      : `<p>${html(absatz).replace(/\n/g, '<br>')}</p>`,
  );
  return { betreff, text, html: `<!doctype html><html lang="de"><body>${htmlTeile.join('')}</body></html>` };
}
