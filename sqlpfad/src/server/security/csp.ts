/**
 * Content Security Policy mit Nonce (E05D, `ENT-B08` Teil 2).
 *
 * Skripte laufen nur, wenn sie den Nonce der jeweiligen Anfrage tragen.
 * `unsafe-inline` gibt es in `script-src` nicht mehr: Ein eingeschleustes
 * `<script>` ohne den Nonce wird nicht ausgeführt. `proxy.ts` erzeugt den
 * Nonce für jede Anfrage neu und setzt die Richtlinie auf Anfrage und
 * Antwort. Next.js liest sie beim Rendern aus der Anfrage und versieht die
 * eigenen Skripte (Laufzeit, Seitenbündel, Inline-Daten) selbst mit dem
 * Nonce; das eigene Themen-Skript in `app/layout.tsx` bekommt ihn über die
 * Kopfzeile `x-nonce`.
 *
 * `'strict-dynamic'` lässt zu, was ein Skript mit Nonce selbst nachlädt
 * (die Seitenbündel der Client-Navigation). Browser, die das kennen,
 * übergehen dann `'self'`; `'self'` bleibt als Rückfall für ältere Browser
 * stehen.
 *
 * Ein Nonce verlangt dynamisches Rendern, weil er pro Anfrage neu ist. Das
 * Wurzel-Layout liest dafür die Kopfzeilen; damit rendern auch die
 * Startseite und die 404-Seite pro Anfrage, die vorher statisch waren. Ohne
 * das hätte ihr vorgefertigtes HTML keinen Nonce, und ihre Skripte würden
 * blockiert. Übernommen aus AIPfad (E05D).
 *
 * `style-src` behält `'unsafe-inline'` (`AKZEPTIERT`): React setzt
 * `style`-Attribute, und Attribute lassen sich nicht per Nonce freigeben.
 * Ein Angreifer könnte damit nur Darstellung ändern, keinen Code ausführen.
 *
 * Kein `unsafe-eval` in Produktion. In der Entwicklung braucht React es für
 * die Fehlerstapel des Dev-Overlays.
 */

export const CSP_HEADER = 'Content-Security-Policy';

/**
 * Kopfzeile, über die `proxy.ts` den Nonce an das Rendern weitergibt. Der
 * Proxy überschreibt einen vom Client mitgeschickten Wert immer.
 */
export const NONCE_HEADER = 'x-nonce';

/** 128 Bit aus dem kryptografischen Zufall, Base64-kodiert. */
export function erzeugeNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binaer = '';
  for (const byte of bytes) binaer += String.fromCharCode(byte);
  return btoa(binaer);
}

export function inhaltsRichtlinie(nonce: string, optionen: { entwicklung: boolean }): string {
  const { entwicklung } = optionen;
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${entwicklung ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${entwicklung ? ' ws: http://localhost:*' : ''}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}
