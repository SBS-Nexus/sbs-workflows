/**
 * Simulator einer erfundenen Auftrags-API für das HTTP-Labor (Stufe 6).
 *
 * Reine Rechnung: gleiche Eingabe, gleiches Ergebnis. Es gibt KEINEN
 * Netzwerkaufruf, keinen echten Schlüssel und keinen gespeicherten Bestand.
 * Statuscodes und Header folgen RFC 9110 (HTTP Semantics), RFC 6750 (Bearer)
 * und RFC 8259 (JSON); die Fundstellen stehen in docs/QUELLEN.md. Die API
 * selbst, ihre Felder und ihre Regeln sind erfunden.
 */

export const METHODEN = ['GET', 'POST', 'PUT', 'DELETE'] as const;
export type Methode = (typeof METHODEN)[number];

export const SCHLUESSEL = ['keiner', 'lesen', 'schreiben'] as const;
export type Schluessel = (typeof SCHLUESSEL)[number];

export const INHALTSTYPEN = ['keiner', 'application/json', 'text/plain'] as const;
export type Inhaltstyp = (typeof INHALTSTYPEN)[number];

/** `.example` ist für Beispiele reserviert (RFC 2606) und nie erreichbar. */
export const API_HOST = 'api.werkstatt.example';
const API_URSPRUNG = `https://${API_HOST}`;
const SAMMLUNG = '/v1/auftraege';

/** Beispielwerte, keine Zugangsdaten. */
const SCHLUESSELWERT: Record<Exclude<Schluessel, 'keiner'>, string> = {
  lesen: 'beispiel-lesen',
  schreiben: 'beispiel-schreiben',
};

export interface Anfrage {
  methode: Methode;
  /** Pfad mit optionaler Query, z. B. `/v1/auftraege?status=offen`. */
  ziel: string;
  schluessel: Schluessel;
  inhaltstyp: Inhaltstyp;
  body: string;
}

export interface Auftrag {
  id: number;
  titel: string;
  prioritaet: 'normal' | 'hoch';
  status: 'offen' | 'erledigt';
}

export interface Bestand {
  auftraege: readonly Auftrag[];
  naechsteId: number;
}

export interface Antwort {
  status: number;
  grund: string;
  header: readonly { name: string; wert: string }[];
  /** `null` heißt: Die Antwort hat keinen Inhalt. */
  body: string | null;
  /** Was die Antwort bedeutet und wo man weitersucht. */
  erklaerung: string;
}

export function neuerBestand(auftraege: readonly Auftrag[]): Bestand {
  return {
    auftraege,
    naechsteId: auftraege.reduce((hoechste, a) => Math.max(hoechste, a.id), 0) + 1,
  };
}

/** Zerlegt das Ziel; `null`, wenn es keine Adresse dieser API ist. */
export function zerlegeZiel(ziel: string): { pfad: string; query: URLSearchParams } | null {
  const text = ziel.trim();
  if (!text.startsWith('/') && !text.startsWith(`${API_URSPRUNG}/`)) return null;
  let url: URL;
  try {
    url = new URL(text, API_URSPRUNG);
  } catch {
    return null;
  }
  if (url.origin !== API_URSPRUNG) return null;
  return { pfad: url.pathname, query: url.searchParams };
}

/** Die Anfrage so, wie sie als HTTP-Text aussähe. */
export function anfrageAlsText(anfrage: Anfrage): string {
  const teile = zerlegeZiel(anfrage.ziel);
  const query = teile?.query.toString() ?? '';
  const ziel = teile ? `${teile.pfad}${query ? `?${query}` : ''}` : anfrage.ziel.trim();
  const zeilen = [`${anfrage.methode} ${ziel} HTTP/1.1`, `Host: ${API_HOST}`];
  if (anfrage.schluessel !== 'keiner') {
    zeilen.push(`Authorization: Bearer ${SCHLUESSELWERT[anfrage.schluessel]}`);
  }
  if (anfrage.inhaltstyp !== 'keiner') zeilen.push(`Content-Type: ${anfrage.inhaltstyp}`);
  const body = anfrage.body.trim();
  return body ? `${zeilen.join('\n')}\n\n${body}` : zeilen.join('\n');
}

export function antwortAlsText(antwort: Antwort): string {
  const kopf = [
    `HTTP/1.1 ${antwort.status} ${antwort.grund}`,
    ...antwort.header.map((h) => `${h.name}: ${h.wert}`),
  ].join('\n');
  return antwort.body === null ? kopf : `${kopf}\n\n${antwort.body}`;
}

const GRUND: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  415: 'Unsupported Media Type',
  422: 'Unprocessable Content',
};

function antwort(
  status: number,
  inhalt: unknown,
  erklaerung: string,
  header: readonly { name: string; wert: string }[] = [],
): Antwort {
  const hatInhalt = inhalt !== undefined;
  return {
    status,
    grund: GRUND[status] ?? '',
    header: hatInhalt ? [{ name: 'Content-Type', wert: 'application/json' }, ...header] : header,
    body: hatInhalt ? JSON.stringify(inhalt, null, 2) : null,
    erklaerung,
  };
}

const fehler = (text: string): { fehler: string } => ({ fehler: text });

/** Die häufigsten Schreibfehler; die Reihenfolge entscheidet über den Hinweis. */
function jsonHinweis(body: string): string {
  if (!body.trim()) return 'Der Body ist leer, erwartet wird ein JSON-Objekt.';
  if (/,\s*[}\]]/.test(body)) return 'Hinter dem letzten Eintrag steht ein Komma zu viel.';
  if (body.includes("'")) return 'JSON verlangt doppelte Anführungszeichen, keine einfachen.';
  if (/[{,]\s*[A-Za-zÄÖÜäöü_]\w*\s*:/.test(body)) {
    return 'Namen von Feldern stehen in JSON immer in doppelten Anführungszeichen.';
  }
  return 'Prüfe Klammern, Kommas und Anführungszeichen.';
}

const FELDER = ['titel', 'prioritaet'];

function pruefeAuftrag(
  wert: unknown,
):
  | { ok: true; titel: string; prioritaet: Auftrag['prioritaet'] }
  | { ok: false; fehler: { feld: string; grund: string }[] } {
  if (typeof wert !== 'object' || wert === null || Array.isArray(wert)) {
    return { ok: false, fehler: [{ feld: '(Body)', grund: 'muss ein JSON-Objekt sein' }] };
  }
  const befunde = Object.keys(wert)
    .filter((feld) => !FELDER.includes(feld))
    .map((feld) => ({ feld, grund: 'ist unbekannt' }));
  const { titel, prioritaet = 'normal' } = wert as { titel?: unknown; prioritaet?: unknown };
  const titelOk = typeof titel === 'string' && titel.trim().length >= 3 && titel.length <= 80;
  if (!titelOk) befunde.push({ feld: 'titel', grund: 'muss ein Text mit 3 bis 80 Zeichen sein' });
  const prioritaetOk = prioritaet === 'normal' || prioritaet === 'hoch';
  if (!prioritaetOk) befunde.push({ feld: 'prioritaet', grund: 'muss "normal" oder "hoch" sein' });
  if (befunde.length > 0 || !titelOk || !prioritaetOk) return { ok: false, fehler: befunde };
  return { ok: true, titel: titel.trim(), prioritaet };
}

/**
 * Beantwortet eine Anfrage. Geprüft wird in dieser Reihenfolge: Adresse,
 * Schlüssel (401), Methode (405), Rechte (403), Ressource (404), Inhalt
 * (415, 400, 422). Andere APIs dürfen anders sortieren.
 */
export function beantworte(
  anfrage: Anfrage,
  bestand: Bestand,
): { antwort: Antwort; bestand: Bestand } {
  const bleibt = (a: Antwort): { antwort: Antwort; bestand: Bestand } => ({ antwort: a, bestand });

  const ziel = zerlegeZiel(anfrage.ziel);
  if (!ziel) {
    return bleibt(
      antwort(
        400,
        fehler('Ungültige Adresse.'),
        `Die Adresse beginnt mit einem Schrägstrich, zum Beispiel ${SAMMLUNG}.`,
      ),
    );
  }

  const treffer = /^\/v1\/auftraege(?:\/(\d{1,9}))?$/.exec(ziel.pfad);
  if (!treffer) {
    return bleibt(
      antwort(
        404,
        fehler('Diese Adresse gibt es nicht.'),
        `Unter diesem Pfad kennt die API nichts. Vergleiche ihn Zeichen für Zeichen mit ${SAMMLUNG}.`,
      ),
    );
  }

  if (anfrage.schluessel === 'keiner') {
    return bleibt(
      antwort(
        401,
        fehler('Schlüssel fehlt oder ist unbekannt.'),
        'Der Server weiß nicht, wer fragt. Schick einen gültigen Schlüssel im Authorization-Header mit.',
        [{ name: 'WWW-Authenticate', wert: 'Bearer' }],
      ),
    );
  }

  const id = treffer[1] === undefined ? null : Number(treffer[1]);
  const erlaubt: readonly Methode[] = id === null ? ['GET', 'POST'] : ['GET', 'DELETE'];
  if (!erlaubt.includes(anfrage.methode)) {
    return bleibt(
      antwort(
        405,
        fehler(`${anfrage.methode} ist hier nicht möglich.`),
        `Die Adresse stimmt, die Methode passt nicht. Der Allow-Header nennt, was geht: ${erlaubt.join(', ')}.`,
        [{ name: 'Allow', wert: erlaubt.join(', ') }],
      ),
    );
  }

  if (anfrage.methode !== 'GET' && anfrage.schluessel !== 'schreiben') {
    return bleibt(
      antwort(
        403,
        fehler('Dieser Schlüssel darf nur lesen.'),
        'Der Server kennt dich, aber dieser Schlüssel hat das Recht nicht. Dieselbe Anfrage zu wiederholen ändert daran nichts.',
      ),
    );
  }

  if (id !== null) {
    const auftrag = bestand.auftraege.find((a) => a.id === id);
    if (!auftrag) {
      return bleibt(
        antwort(
          404,
          fehler(`Auftrag ${id} gibt es nicht.`),
          'Der Pfad ist richtig gebaut, aber unter dieser Nummer liegt nichts (mehr).',
        ),
      );
    }
    if (anfrage.methode === 'GET') {
      return bleibt(antwort(200, auftrag, 'Geklappt: Im Body steht der angefragte Auftrag.'));
    }
    return {
      antwort: antwort(
        204,
        undefined,
        'Geklappt: Der Auftrag ist gelöscht. 204 heißt, dass die Antwort keinen Inhalt hat, nicht, dass etwas fehlt.',
      ),
      bestand: { ...bestand, auftraege: bestand.auftraege.filter((a) => a.id !== id) },
    };
  }

  if (anfrage.methode === 'GET') {
    const status = ziel.query.get('status');
    if (status !== null && status !== 'offen' && status !== 'erledigt') {
      return bleibt(
        antwort(
          400,
          fehler('status muss "offen" oder "erledigt" sein.'),
          'Der Server kennt den Filter, aber nicht diesen Wert. Korrigiere die Query.',
        ),
      );
    }
    const unbekannt = [...new Set(ziel.query.keys())].filter((name) => name !== 'status');
    const liste = bestand.auftraege.filter((a) => status === null || a.status === status);
    return bleibt(
      antwort(
        200,
        { anzahl: liste.length, auftraege: liste },
        unbekannt.length > 0
          ? `Geklappt, aber den Parameter „${unbekannt.join('“, „')}“ kennt die API nicht und hat ihn übergangen. Ein Tippfehler in der Query fällt so leicht unter den Tisch.`
          : status === null
            ? 'Geklappt: Im Body stehen alle Aufträge, denn die Query schränkt nichts ein.'
            : `Geklappt: Im Body stehen nur die Aufträge mit dem Status „${status}“.`,
      ),
    );
  }

  if (anfrage.inhaltstyp !== 'application/json') {
    return bleibt(
      antwort(
        415,
        fehler('Erwartet wird application/json.'),
        'Der Server weiß nicht, wie er den Body lesen soll. Kündige ihn mit dem passenden Content-Type an.',
        [{ name: 'Accept', wert: 'application/json' }],
      ),
    );
  }
  let wert: unknown;
  try {
    wert = JSON.parse(anfrage.body);
  } catch {
    return bleibt(
      antwort(
        400,
        fehler('Der Body ist kein gültiges JSON.'),
        `Der Server kann den Body nicht lesen. ${jsonHinweis(anfrage.body)}`,
      ),
    );
  }
  const geprueft = pruefeAuftrag(wert);
  if (!geprueft.ok) {
    return bleibt(
      antwort(
        422,
        { fehler: geprueft.fehler },
        'Das JSON ist lesbar, aber der Inhalt passt nicht zu den Regeln der API. Der Body nennt die betroffenen Felder.',
      ),
    );
  }
  const neu: Auftrag = {
    id: bestand.naechsteId,
    titel: geprueft.titel,
    prioritaet: geprueft.prioritaet,
    status: 'offen',
  };
  return {
    antwort: antwort(
      201,
      neu,
      'Geklappt: Der Auftrag ist angelegt. Der Location-Header nennt seine Adresse.',
      [{ name: 'Location', wert: `${SAMMLUNG}/${neu.id}` }],
    ),
    bestand: { auftraege: [...bestand.auftraege, neu], naechsteId: bestand.naechsteId + 1 },
  };
}

// ---------------------------------------------------------------------------
// Aufgaben
// ---------------------------------------------------------------------------

export type Ziel =
  | {
      art: 'antwort';
      methode: Methode;
      pfad: string;
      /** Query-Werte, die gesetzt sein müssen. */
      query?: Readonly<Record<string, string>> | undefined;
      /** Felder, die in der Antwort genau so stehen müssen. */
      felder?: Readonly<Record<string, string>> | undefined;
      status: number;
    }
  /** Nach einer verlorenen Antwort liegt der Auftrag nachweislich genau einmal vor. */
  | { art: 'genau-einmal'; titel: string };

export interface Verlauf {
  bestand: Bestand;
  /** Bei „genau-einmal“ geht die Antwort auf das erste erfolgreiche POST verloren. */
  antwortVerloren: boolean;
}

export type Ergebnis =
  { art: 'antwort'; antwort: Antwort } | { art: 'zeitueberschreitung'; erklaerung: string };

export function neuerVerlauf(auftraege: readonly Auftrag[]): Verlauf {
  return { bestand: neuerBestand(auftraege), antwortVerloren: false };
}

function feldabweichung(
  a: Antwort,
  felder: Readonly<Record<string, string>> | undefined,
): string | null {
  const inhalt = JSON.parse(a.body ?? '{}') as Record<string, unknown>;
  const falsch = Object.entries(felder ?? {}).find(([name, wert]) => inhalt[name] !== wert);
  return falsch
    ? `Die Anfrage hat geklappt, aber „${falsch[0]}“ ist „${String(inhalt[falsch[0]])}“ statt „${falsch[1]}“.`
    : null;
}

/** Schickt eine Anfrage im Rahmen einer Aufgabe und prüft, ob sie damit gelöst ist. */
export function sende(
  ziel: Ziel,
  verlauf: Verlauf,
  anfrage: Anfrage,
): { verlauf: Verlauf; ergebnis: Ergebnis; geloest: boolean; zwischenstand: string | null } {
  const { antwort: a, bestand } = beantworte(anfrage, verlauf.bestand);

  if (ziel.art === 'antwort') {
    const teile = zerlegeZiel(anfrage.ziel);
    const getroffen =
      a.status === ziel.status &&
      anfrage.methode === ziel.methode &&
      teile?.pfad === ziel.pfad &&
      Object.entries(ziel.query ?? {}).every(([name, wert]) => teile.query.get(name) === wert);
    const abweichung = getroffen ? feldabweichung(a, ziel.felder) : null;
    const geloest = getroffen && abweichung === null;
    return {
      verlauf: { ...verlauf, bestand },
      ergebnis: { art: 'antwort', antwort: a },
      geloest,
      zwischenstand:
        !geloest && a.status < 300
          ? (abweichung ??
            'Die Anfrage hat geklappt, das Ziel der Aufgabe ist damit aber noch nicht erreicht.')
          : null,
    };
  }

  if (!verlauf.antwortVerloren && anfrage.methode === 'POST' && a.status === 201) {
    return {
      verlauf: { bestand, antwortVerloren: true },
      ergebnis: {
        art: 'zeitueberschreitung',
        erklaerung:
          'Nach 30 Sekunden ist keine Antwort da. Ob der Server den Auftrag angelegt hat, weißt du jetzt nicht.',
      },
      geloest: false,
      zwischenstand: null,
    };
  }

  const anzahl = bestand.auftraege.filter((x) => x.titel === ziel.titel).length;
  const nachgesehen =
    verlauf.antwortVerloren &&
    anfrage.methode === 'GET' &&
    a.status === 200 &&
    (a.body ?? '').includes(JSON.stringify(ziel.titel));
  return {
    verlauf: { ...verlauf, bestand },
    ergebnis: { art: 'antwort', antwort: a },
    geloest: nachgesehen && anzahl === 1,
    zwischenstand:
      nachgesehen && anzahl > 1
        ? `„${ziel.titel}“ steht ${anzahl}-mal in der Liste. Lösche, was zu viel ist, und sieh noch einmal nach.`
        : null,
  };
}
