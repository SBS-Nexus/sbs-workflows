import 'server-only';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import { EINLADUNG_BLEIBT_TAGE } from '../../domain/organisation/regeln.ts';
import { protokoll } from '../konto/protokoll.ts';
import { planeStuendlich, STUNDE_MS } from '../konto/vermerk-zeitplan.ts';
import { datenbank } from './datenbank.ts';

/**
 * Frist für Einladungen (`invitations`), in zwei Schritten:
 *
 * 1. **Die Adresse** einer gebundenen Einladung fällt weg, sobald die
 *    Einladung erledigt ist: eingelöst, zurückgezogen oder abgelaufen. Sie
 *    dient nur dem Vergleich beim Einlösen, und `urteileUeberEinloesung`
 *    weist eine erledigte Einladung ab, bevor es die Adresse liest. Oft gehört
 *    sie jemandem, der nie ein Konto angelegt hat.
 * 2. **Die ganze Einladung** fällt 30 Tage nach ihrem Ablauf weg, auch wenn
 *    sie vorher eingelöst oder zurückgezogen wurde. Bis dahin erklärt ein
 *    alter Link, warum er nicht mehr gilt; danach ist er unbekannt. Gerechnet
 *    ab `expiresAt`, weil jede Einladung eines hat (14 Tage nach dem
 *    Erstellen) und der Zeitpunkt des Einlösens nicht gespeichert ist.
 *
 * Offene Einladungen rührt der Lauf nicht an. Ohne Adresse wäre eine offene
 * gebundene Einladung für jeden einlösbar, der den Link kennt. Deshalb gilt
 * „abgelaufen“ hier erst mit {@link ABSTAND_NACH_ABLAUF_MS}: Wer in der letzten
 * Sekunde einlöst, rechnet mit einem etwas früheren Zeitpunkt als der Lauf.
 *
 * Was im Prüfprotokoll über die Einladung steht, auch die Adresse, folgt
 * dessen eigener Frist (`protokollfrist.ts`). Die Fristen stehen fest im Code,
 * weil sie so in Datenschutzhinweisen und AVV stehen. Gelaufen wird stündlich
 * im Server, gestartet aus `register()` in `src/instrumentation.ts`; mehrere
 * Instanzen stören nicht.
 */
const TAG_MS = 24 * STUNDE_MS;

/** Weit mehr, als eine Einlösung dauert oder Uhren auseinandergehen. */
const ABSTAND_NACH_ABLAUF_MS = STUNDE_MS;

/** Einladungen, die vor diesem Zeitpunkt abliefen, werden ganz gelöscht. */
export function einladungsGrenze(jetzt: Date): Date {
  return new Date(jetzt.getTime() - EINLADUNG_BLEIBT_TAGE * TAG_MS);
}

/** Entfernt die Adresse aus allen erledigten Einladungen; die Bedingungen entsprechen `einladungsende`. */
export function erledigteAdressenLoeschen(db: PrismaClient, jetzt: Date = new Date()) {
  return db.invitation.updateMany({
    where: {
      email: { not: null },
      OR: [
        { revokedAt: { not: null } },
        { uses: { gte: db.invitation.fields.maxUses } },
        { expiresAt: { lte: new Date(jetzt.getTime() - ABSTAND_NACH_ABLAUF_MS) } },
      ],
    },
    data: { email: null },
  });
}

/** Löscht alle Einladungen, deren Ablauf länger als die Frist zurückliegt. */
export function alteEinladungenLoeschen(db: PrismaClient, jetzt: Date = new Date()) {
  return db.invitation.deleteMany({ where: { expiresAt: { lt: einladungsGrenze(jetzt) } } });
}

declare global {
  var lernpfadeEinladungsLauf: (() => void) | undefined;
}

/**
 * Ein Lauf: löscht alte Einladungen und die Adressen der übrigen erledigten
 * und protokolliert nur die Anzahlen. Ein Fehler landet im Protokoll; der
 * Prozess läuft weiter, der nächste Lauf versucht es wieder.
 */
export function einladungsLauf(db: PrismaClient, jetzt: () => Date = () => new Date()) {
  return async (): Promise<void> => {
    try {
      const zeitpunkt = jetzt();
      const einladungen = await alteEinladungenLoeschen(db, zeitpunkt);
      const adressen = await erledigteAdressenLoeschen(db, zeitpunkt);
      protokoll('organisation', 'info', 'Erledigte Einladungen aufgeräumt', {
        einladungen: einladungen.count,
        adressen: adressen.count,
      });
    } catch (fehler) {
      protokoll('organisation', 'error', 'Einladungen nicht aufgeräumt', {
        errorType: fehler instanceof Error ? fehler.name : 'unbekannt',
      });
    }
  };
}

/** Startet das Aufräumen einmal je Prozess, nur mit Datenbank. */
export function starteEinladungsLauf(): void {
  if (globalThis.lernpfadeEinladungsLauf) return;
  const db = datenbank();
  if (!db) return;
  globalThis.lernpfadeEinladungsLauf = planeStuendlich(einladungsLauf(db));
}
