import 'server-only';

/**
 * Strukturierte Protokollierung. Übernommen aus PythonPfad/SQLPfad. Eine
 * Zeile je Ereignis, als JSON mit `message`, wie Railway sie strukturiert
 * anzeigt.
 *
 * E06 (Beobachtbarkeit):
 *  - Jede Zeile trägt die Anfrage-Kennung `requestId`. Der Typ verlangt sie,
 *    eine Zeile ohne Kennung kompiliert nicht (`tests/unit/beobachtbarkeit`).
 *    Woher sie kommt, steht in `anfrage-kennung.ts` und `anfrage.ts`.
 *  - Jede Zeile trägt die Bereitstellung: `deployment` (Railway-Bereitstellung)
 *    und `version` (Commit), jeweils gekürzt. So lässt sich eine Zeile einer
 *    Auslieferung zuordnen, auch nach einer Rücknahme.
 *  - Fehlerpfade nennen die Fehlerart (`fehlerArt()`), nie den Fehlertext:
 *    Meldungen von Datenbank und Bibliotheken können Eingaben, Adressen oder
 *    Verbindungsdaten enthalten.
 *
 * Verboten sind personenbezogene und lösungsverratende Felder, auch wenn sie
 * versehentlich mitgegeben werden. Konto-Kennungen nur gekürzt
 * (`shortUserId()`).
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogFields {
  /** Anfrage-Kennung (E06). Pflicht: Ohne sie gehört die Zeile zu keiner Anfrage. */
  requestId: string;
  user?: string;
  durationMs?: number;
  errorType?: string;
  [key: string]: unknown;
}

const VERBOTENE_FELDER = new Set([
  'email',
  'password',
  'passwort',
  'passwordHash',
  'token',
  'tokenHash',
  'idToken',
  'csrfSecret',
  'submittedAnswer',
  'solutionNotes',
  'name',
]);

/** Diese Schlüssel setzt der Logger selbst; Felder dürfen sie nicht überschreiben. */
const EIGENE_SCHLUESSEL = new Set(['ts', 'level', 'message', 'deployment', 'version']);

function bereinigen(fields: LogFields): Record<string, unknown> {
  const sauber: Record<string, unknown> = {};
  for (const [schluessel, wert] of Object.entries(fields)) {
    if (wert === undefined || EIGENE_SCHLUESSEL.has(schluessel)) continue;
    sauber[schluessel] = VERBOTENE_FELDER.has(schluessel) ? '[entfernt]' : wert;
  }
  return sauber;
}

/**
 * Die laufende Bereitstellung, gekürzt. Railway setzt beide Werte; lokal und
 * in Tests fehlen sie, dann fehlen auch die Felder.
 */
function bereitstellung(): Record<string, string> {
  const felder: Record<string, string> = {};
  const deployment = process.env.RAILWAY_DEPLOYMENT_ID;
  const version = process.env.RAILWAY_GIT_COMMIT_SHA;
  if (deployment) felder.deployment = deployment.slice(0, 8);
  if (version) felder.version = version.slice(0, 7);
  return felder;
}

function schreiben(level: LogLevel, message: string, fields: LogFields): void {
  const zeile = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    message,
    ...bereinigen(fields),
    ...bereitstellung(),
  });

  if (level === 'error') console.error(zeile);
  else if (level === 'warn') console.warn(zeile);
  else console.info(zeile);
}

export const logger = {
  debug: (message: string, fields: LogFields) => {
    if (process.env.NODE_ENV === 'production') return;
    schreiben('debug', message, fields);
  },
  info: (message: string, fields: LogFields) => schreiben('info', message, fields),
  warn: (message: string, fields: LogFields) => schreiben('warn', message, fields),
  error: (message: string, fields: LogFields) => schreiben('error', message, fields),
};

/**
 * Die Art eines Fehlers, ohne seinen Text: der Name, bei Datenbank- und
 * Systemfehlern dazu der Code (`PrismaClientKnownRequestError:P2002`,
 * `Error:ECONNREFUSED`). Ein Code zählt nur, wenn er wie einer aussieht, damit
 * auf diesem Weg kein freier Text hineinrutscht.
 */
export function fehlerArt(fehler: unknown): string {
  if (fehler instanceof Error) {
    const name = /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(fehler.name) ? fehler.name : 'Error';
    const code = (fehler as { code?: unknown }).code;
    return typeof code === 'string' && /^[A-Z0-9_]{1,32}$/.test(code) ? `${name}:${code}` : name;
  }
  if (fehler === null) return 'null';
  return typeof fehler;
}

export function shortUserId(userId: string): string {
  return userId.slice(0, 8);
}
