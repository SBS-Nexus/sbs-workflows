import 'server-only';
import { createHash } from 'node:crypto';
import { EncryptJWT, jwtDecrypt } from 'jose';

/**
 * Sitzung des Hubs ohne Datenbank (E4.5b): ein verschlüsseltes Cookie (JWE,
 * `dir` + `A256GCM`). Der Browser trägt es, kann es aber weder lesen noch
 * verändern. Darin liegen nur, was der Hub-Server braucht: `sub`, der
 * Anzeigename, das kurzlebige Zugriffstoken, das Aktualisierungstoken und
 * dessen Ablauf. Seit E5.1 dazu die Adresse mit ihrem Bestätigungsstand (für
 * an eine Adresse gebundene Einladungen) und ob mit zweitem Faktor angemeldet
 * wurde (Pflicht für Verwaltungsseiten der Organisationen). Seit E05B der
 * Zeitpunkt der Anmeldung: Nach einem Ereignis des Kontos (Passworttausch,
 * Sperre, Deaktivierung, Löschung) gilt jede Sitzung nicht mehr, die vorher
 * begann (`sperrliste.ts`).
 *
 * Das ID-Token für das Abmelden liegt in einem zweiten Cookie, damit keines
 * an die Größengrenze der Browser (4 KB) stößt.
 */
export interface HubSitzung {
  sub: string;
  name: string;
  zugriffstoken: string;
  aktualisierung: string | null;
  /** Ablauf des Zugriffstokens in Millisekunden seit 1970. */
  gueltigBis: number;
  /** E-Mail-Adresse aus dem Konto; `null`, wenn keine übermittelt wurde. */
  email: string | null;
  /** Hat das Konto die Adresse bestätigt (`email_verified`)? */
  emailBestaetigt: boolean;
  /** Wurde mit zwei Faktoren angemeldet (`amr` enthält `mfa`)? */
  zweiFaktoren: boolean;
  /**
   * Anmeldung im Hub in Millisekunden seit 1970. Bleibt beim Aktualisieren
   * des Zugriffstokens gleich; ab hier zählen die {@link SITZUNG_TAGE}.
   */
  angemeldetUm: number;
}

/**
 * Höchstdauer der Sitzung im Hub ab der Anmeldung, auch wenn sie
 * zwischendurch aktualisiert wurde; das Konto kann sie früher beenden.
 */
export const SITZUNG_TAGE = 30;
export const SITZUNG_MS = SITZUNG_TAGE * 24 * 60 * 60 * 1000;

function schluessel(geheimnis: string, zweck: string): Uint8Array {
  return new Uint8Array(
    createHash('sha256').update(`lernpfade-hub-${zweck}-v1.${geheimnis}`).digest(),
  );
}

/** `bis`: Ablauf in Millisekunden seit 1970; ohne Angabe {@link SITZUNG_TAGE} ab jetzt. */
async function versiegle(
  inhalt: Record<string, unknown>,
  geheimnis: string,
  zweck: string,
  bis?: number,
): Promise<string> {
  return new EncryptJWT(inhalt)
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt()
    .setExpirationTime(bis === undefined ? `${SITZUNG_TAGE}d` : Math.floor(bis / 1000))
    .encrypt(schluessel(geheimnis, zweck));
}

async function oeffne(
  wert: string | undefined,
  geheimnis: string,
  zweck: string,
  jetzt: number = Date.now(),
): Promise<Record<string, unknown> | null> {
  if (!wert || wert.length > 4096) return null;
  try {
    const { payload } = await jwtDecrypt(wert, schluessel(geheimnis, zweck), {
      keyManagementAlgorithms: ['dir'],
      contentEncryptionAlgorithms: ['A256GCM'],
      currentDate: new Date(jetzt),
    });
    return payload;
  } catch {
    return null;
  }
}

export function versiegleSitzung(sitzung: HubSitzung, geheimnis: string): Promise<string> {
  return versiegle({ ...sitzung }, geheimnis, 'sitzung', sitzung.angemeldetUm + SITZUNG_MS);
}

export async function oeffneSitzung(
  wert: string | undefined,
  geheimnis: string,
  jetzt: number = Date.now(),
): Promise<HubSitzung | null> {
  const p = await oeffne(wert, geheimnis, 'sitzung', jetzt);
  if (!p) return null;
  const text = (v: unknown) => (typeof v === 'string' && v.length > 0 ? v : null);
  const sub = text(p.sub);
  const zugriffstoken = text(p.zugriffstoken);
  if (!sub || !zugriffstoken || typeof p.gueltigBis !== 'number') return null;
  // Sitzungen von vor E05B kennen den Anmeldezeitpunkt nicht. Dann zählt das
  // letzte Schreiben des Cookies (`iat`): Es liegt nie vor der Anmeldung, und
  // ein Ereignis danach beendet die Sitzung, bevor sie erneut geschrieben wird.
  const angemeldetUm =
    typeof p.angemeldetUm === 'number' && Number.isFinite(p.angemeldetUm)
      ? p.angemeldetUm
      : typeof p.iat === 'number'
        ? p.iat * 1000
        : null;
  if (angemeldetUm === null || jetzt - angemeldetUm > SITZUNG_MS) return null;
  return {
    sub,
    name: text(p.name) ?? '',
    zugriffstoken,
    aktualisierung: text(p.aktualisierung),
    gueltigBis: p.gueltigBis,
    // Ältere Sitzungen (vor E5.1) kennen diese Felder nicht: dann nichts behaupten.
    email: text(p.email),
    emailBestaetigt: p.emailBestaetigt === true,
    zweiFaktoren: p.zweiFaktoren === true,
    angemeldetUm,
  };
}

export function versiegleIdToken(idToken: string, geheimnis: string): Promise<string> {
  return versiegle({ idToken }, geheimnis, 'abmelden');
}

export async function oeffneIdToken(
  wert: string | undefined,
  geheimnis: string,
): Promise<string | null> {
  const p = await oeffne(wert, geheimnis, 'abmelden');
  return typeof p?.idToken === 'string' ? p.idToken : null;
}

/** Cookie-Namen; unter https mit `__Host-`-Präfix (kein Unterschieben über Subdomains). */
export function cookieNamen(sicher: boolean): {
  sitzung: string;
  abmelden: string;
  anmeldung: string;
} {
  const p = sicher ? '__Host-' : '';
  return {
    sitzung: `${p}lernpfade_sitzung`,
    abmelden: `${p}lernpfade_abmelden`,
    anmeldung: `${p}lernpfade_anmeldung`,
  };
}
