import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Ereignisse des gemeinsamen Kontos (E05B): ZITADEL meldet Passworttausch,
 * Sperre, Deaktivierung und Löschung einer Person nicht über die
 * Rückkanal-Abmeldung. Die App bekäme davon nichts mit, ihre Sitzungen
 * liefen weiter. Deshalb schickt ZITADEL diese Ereignisse über eine
 * Ausführung (Actions v2) signiert an `/auth/konto-ereignis`.
 *
 * Reine Funktionen ohne Next und ohne Datenbank, damit sie sich ohne
 * Umgebung prüfen lassen.
 */

/** Kopf mit der Signatur: `t=<Unix-Sekunden>,v1=<hex HMAC-SHA256>`. */
export const SIGNATUR_KOPF = 'zitadel-signature';

/** So weit darf der Zeitstempel der Signatur abweichen, wie bei konto-mail. */
export const SIGNATUR_TOLERANZ_S = 300;

/**
 * Nach diesen Ereignissen beendet die App alle Sitzungen der Person, die vor
 * dem Ereignis entstanden sind. Die Namen stammen aus ZITADEL v4.20.5
 * (internal/repository/user).
 */
export const SITZUNGEN_BEENDEN = [
  'user.human.password.changed',
  'user.locked',
  'user.deactivated',
  'user.removed',
] as const;

export type KontoEreignisArt = (typeof SITZUNGEN_BEENDEN)[number];

const SUB_MUSTER = /^[A-Za-z0-9_-]{1,200}$/;
const ART_MUSTER = /^[a-z0-9_.]{1,100}$/;

/**
 * Prüft die Signatur über den rohen Inhalt. Mehrere `v1` sind erlaubt (so
 * schickt ZITADEL sie, solange zwei Schlüssel gelten); eine muss passen.
 */
export function pruefeEreignisSignatur(
  rohInhalt: string,
  kopf: string | null,
  schluessel: string,
  jetztMs: number = Date.now(),
): boolean {
  if (!kopf || !schluessel || kopf.length > 1024) return false;
  let zeit = Number.NaN;
  const signaturen: string[] = [];
  for (const teil of kopf.split(',')) {
    const trenner = teil.indexOf('=');
    if (trenner <= 0) return false;
    const name = teil.slice(0, trenner).trim();
    const wert = teil.slice(trenner + 1).trim();
    if (name === 't') zeit = /^\d{1,12}$/.test(wert) ? Number(wert) : Number.NaN;
    else if (name === 'v1') signaturen.push(wert);
  }
  if (!Number.isFinite(zeit) || signaturen.length === 0) return false;
  if (Math.abs(jetztMs / 1000 - zeit) > SIGNATUR_TOLERANZ_S) return false;
  const erwartet = createHmac('sha256', schluessel).update(`${zeit}.`).update(rohInhalt).digest();
  return signaturen.some(
    (s) => /^[0-9a-f]{64}$/.test(s) && timingSafeEqual(Buffer.from(s, 'hex'), erwartet),
  );
}

export class UngueltigesEreignis extends Error {
  constructor(grund: string) {
    super(grund);
    this.name = 'UngueltigesEreignis';
  }
}

export interface KontoEreignis {
  /** Art des Ereignisses (`event_type`), etwa `user.locked`. */
  art: string;
  /** Beendet dieses Ereignis die Sitzungen der Person? */
  beendetSitzungen: boolean;
  /** `sub` der Person beim gemeinsamen Konto (`aggregateID`). */
  sub: string;
  /** Wann das Ereignis beim Konto entstand (`created_at`). */
  zeitpunkt: Date;
}

/**
 * Liest den Inhalt, den ZITADEL schickt (`ContextInfoEvent`):
 * `{ aggregateID, aggregateType, event_type, created_at, event_payload, … }`.
 * `event_payload` bleibt ungelesen: Beim Passworttausch steht darin der
 * Hash des neuen Passworts.
 */
export function leseKontoEreignis(rohInhalt: string, jetztMs: number = Date.now()): KontoEreignis {
  let daten: unknown;
  try {
    daten = JSON.parse(rohInhalt);
  } catch {
    throw new UngueltigesEreignis('kein JSON');
  }
  if (typeof daten !== 'object' || daten === null || Array.isArray(daten)) {
    throw new UngueltigesEreignis('kein Objekt');
  }
  const {
    aggregateID,
    aggregateType,
    event_type: art,
    created_at: erstellt,
  } = daten as Record<string, unknown>;
  if (aggregateType !== 'user') throw new UngueltigesEreignis('kein Ereignis einer Person');
  if (typeof art !== 'string' || !ART_MUSTER.test(art)) {
    throw new UngueltigesEreignis('Art fehlt');
  }
  if (typeof aggregateID !== 'string' || !SUB_MUSTER.test(aggregateID)) {
    throw new UngueltigesEreignis('Person fehlt');
  }
  const zeitpunkt = typeof erstellt === 'string' ? new Date(erstellt) : new Date(Number.NaN);
  if (Number.isNaN(zeitpunkt.getTime())) throw new UngueltigesEreignis('Zeitpunkt fehlt');
  if (zeitpunkt.getTime() > jetztMs + SIGNATUR_TOLERANZ_S * 1000) {
    throw new UngueltigesEreignis('Zeitpunkt in der Zukunft');
  }
  return {
    art,
    beendetSitzungen: (SITZUNGEN_BEENDEN as readonly string[]).includes(art),
    sub: aggregateID,
    zeitpunkt,
  };
}
