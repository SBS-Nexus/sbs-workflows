import 'server-only';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import { SITZUNG_MS } from './sitzung.ts';

/**
 * Sperrvermerke des gemeinsamen Kontos (E05B, Hub). Die Sitzung des Hubs
 * liegt nur im Cookie; es gibt keine Zeile, die sich löschen ließe. Darum
 * merkt sich der Hub je Person (`sub`) den Zeitpunkt des letzten Ereignisses,
 * nach dem ihre Sitzungen enden (Passworttausch, Sperre, Deaktivierung,
 * Löschung). Jede Sitzung, die vorher begann, gilt nicht mehr
 * (`sitzungLesen` in `cookies.ts`). Wer sich danach anmeldet, behält die neue
 * Sitzung, auch wenn das Ereignis erst später ankommt.
 *
 * Gespeichert werden nur `sub` und der Zeitpunkt: kein Name, keine Adresse,
 * keine Art des Ereignisses. Gelöscht wird ein Vermerk 31 Tage nach dem letzten
 * Ereignis (`abgelaufeneVermerkeLoeschen`, stündlich aus `vermerk-zeitplan.ts`).
 */

/**
 * So lange bleibt ein Vermerk nach dem letzten Ereignis: einen Tag länger, als
 * eine Sitzung ab der Anmeldung höchstens gilt. Danach ist jede Sitzung, die
 * er beenden soll, ohnehin abgelaufen (`oeffneSitzung`).
 */
export const VERMERK_BLEIBT_MS = SITZUNG_MS + 24 * 60 * 60 * 1000;

/**
 * Löscht die Vermerke, deren letztes Ereignis länger als
 * {@link VERMERK_BLEIBT_MS} zurückliegt; das Ergebnis trägt die Anzahl
 * (`count`). Läuft stündlich im Server (`vermerk-zeitplan.ts`) und bei jedem
 * Eintragen. Als Prisma-Abfrage, damit `sperreEintragen` sie in seine
 * Transaktion nehmen kann.
 */
export function abgelaufeneVermerkeLoeschen(db: PrismaClient, jetzt: Date = new Date()) {
  return db.sessionRevocation.deleteMany({
    where: { notBefore: { lt: new Date(jetzt.getTime() - VERMERK_BLEIBT_MS) } },
  });
}

/**
 * Trägt ein: Sitzungen der Person, die vor `vor` begannen, gelten nicht mehr.
 * Mehrere Ereignisse, auch in vertauschter Reihenfolge oder doppelt, halten
 * den spätesten Zeitpunkt. Nebenbei fallen abgelaufene Vermerke weg.
 */
export async function sperreEintragen(
  db: PrismaClient,
  sub: string,
  vor: Date,
  jetzt: Date = new Date(),
): Promise<void> {
  await db.$transaction([
    // Gibt es den Vermerk schon, bleibt er hier unverändert (ON CONFLICT DO NOTHING) …
    db.sessionRevocation.createMany({
      data: [{ sub, notBefore: vor, updatedAt: jetzt }],
      skipDuplicates: true,
    }),
    // … und rückt nur vor, nie zurück. Beides ohne Lesen dazwischen, also ohne Wettlauf.
    db.sessionRevocation.updateMany({
      where: { sub, notBefore: { lt: vor } },
      data: { notBefore: vor, updatedAt: jetzt },
    }),
    abgelaufeneVermerkeLoeschen(db, jetzt),
  ]);
}

/**
 * So lange darf die Prüfung dauern. Der Pool wartet auf eine Verbindung sonst
 * ohne Grenze, und jede Seite mit Sitzung hinge an einer hängenden Datenbank.
 */
export const PRUEFUNG_ZEITLIMIT_MS = 2_000;

export class SperrvermerkZeitlimit extends Error {
  constructor() {
    super('Sperrvermerk nicht rechtzeitig gelesen');
    this.name = 'SperrvermerkZeitlimit';
  }
}

/**
 * Begann die Sitzung (`angemeldetUm`, Millisekunden seit 1970) vor dem Vermerk
 * der Person? Wirft, wenn die Datenbank nicht oder nicht rechtzeitig antwortet;
 * dann gilt die Sitzung nicht (`sitzungLesen`).
 */
export async function sitzungGesperrt(
  db: PrismaClient,
  sub: string,
  angemeldetUm: number,
  zeitlimitMs: number = PRUEFUNG_ZEITLIMIT_MS,
): Promise<boolean> {
  let uhr: ReturnType<typeof setTimeout> | undefined;
  const zuSpaet = new Promise<never>((_, abbrechen) => {
    uhr = setTimeout(() => abbrechen(new SperrvermerkZeitlimit()), zeitlimitMs);
  });
  try {
    const vermerk = await Promise.race([
      db.sessionRevocation.findUnique({ where: { sub }, select: { notBefore: true } }),
      zuSpaet,
    ]);
    return vermerk !== null && angemeldetUm < vermerk.notBefore.getTime();
  } finally {
    clearTimeout(uhr);
  }
}
