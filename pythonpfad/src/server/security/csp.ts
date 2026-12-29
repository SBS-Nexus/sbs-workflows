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
 * stehen. Übernommen aus AIPfad und SQLPfad (E05D).
 *
 * Zwei Besonderheiten braucht nur PythonPfad, beide wie bisher:
 *
 * 1. `'wasm-unsafe-eval'` in `script-src`: Pyodide übersetzt WebAssembly.
 *    Ohne diese Angabe startet die Python-Laufzeit nicht. Klassisches
 *    `'unsafe-eval'` (JavaScript-`eval`) bleibt in Produktion verboten.
 * 2. `worker-src`/`child-src 'self' blob:`: Python läuft in einem eigenen
 *    Worker.
 *
 * Der Worker, die Pyodide-Dateien und der Service Worker laufen NICHT durch
 * den Proxy (siehe `config.matcher` in `proxy.ts`). Ein Worker gehorcht aber
 * der CSP seiner eigenen Skriptantwort, nicht der der Seite. Deshalb setzt
 * `next.config.ts` für `/_next/static`, `/pyodide` und `/sw.js` eine feste
 * Richtlinie ohne Nonce ({@link statischeRichtlinie}).
 *
 * Für den Service Worker gilt dasselbe wie für den Python-Worker: Ein Nonce
 * bringt einem Worker-Skript nichts, und mit `'strict-dynamic'`, aber ohne
 * Nonce dürfte er nichts per `importScripts` nachladen. Dazu kam ein Befund
 * aus der CI: Solange `sw.js` die Nonce-Richtlinie aus dem Proxy trug, stürzte
 * chrome-headless-shell (Linux) im Anmeldetest gegen ZITADEL zweimal an
 * derselben Stelle ab, beim Öffnen eines neuen Browserkontexts.
 *
 * Für den Python-Worker leistet die feste Richtlinie zweierlei:
 *
 * - `connect-src 'self'`: Python-Code, den Lernende ausführen, kann keine
 *   Daten an fremde Server schicken.
 * - Python startet überhaupt erst mit ihr. Turbopack startet den Worker als
 *   klassischen Worker. Pyodide prüft das, indem es
 *   `importScripts("data:…")` versucht, und bricht ab, wenn das gelingt
 *   („Classic web workers are not supported“). Die Richtlinie lässt keine
 *   `data:`-Skripte zu, der Versuch scheitert, und Pyodide lädt seine
 *   Bausteine per `import()`. Deshalb darf `script-src` hier nie `data:`
 *   enthalten. Gefunden mit der Gegenprobe zu E05D: ohne Richtlinie lief
 *   kein Python mehr.
 *
 * Ein Nonce verlangt dynamisches Rendern, weil er pro Anfrage neu ist. Das
 * Wurzel-Layout liest ohnehin die Sitzung und rendert damit jede Seite pro
 * Anfrage.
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

function richtlinie(skriptQuellen: string, entwicklung: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self'${skriptQuellen} 'wasm-unsafe-eval'${entwicklung ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${entwicklung ? ' ws: http://localhost:*' : ''}`,
    "worker-src 'self' blob:",
    "child-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

/** Richtlinie für Seiten und alles andere, was durch den Proxy läuft. */
export function inhaltsRichtlinie(nonce: string, optionen: { entwicklung: boolean }): string {
  return richtlinie(` 'nonce-${nonce}' 'strict-dynamic'`, optionen.entwicklung);
}

/**
 * Feste Richtlinie für `/_next/static` und `/pyodide`, also für den
 * Python-Worker und alles, was er lädt. Ohne Nonce und deshalb auch ohne
 * `'strict-dynamic'`: Das ließe ohne Nonce gar kein Skript mehr zu.
 *
 * `next.config.ts` kann diese Datei nicht zuverlässig einbinden und schreibt
 * die Richtlinie deshalb selbst aus. `tests/unit/csp.test.ts` prüft, dass
 * beide Fassungen übereinstimmen.
 */
export function statischeRichtlinie(optionen: { entwicklung: boolean }): string {
  return richtlinie('', optionen.entwicklung);
}
