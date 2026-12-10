import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { NextRequest } from 'next/server';
import { redirect } from 'next/navigation';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * E06 — Beobachtbarkeit.
 *
 * Die Roadmap verlangt „eine Prüfung, die rot wird, wenn ein Serverpfad ohne
 * Kennung protokolliert“. Das tun hier drei Dinge zusammen:
 *
 *  1. Der Typ `LogFields` verlangt `requestId`; `npm run typecheck` scheitert
 *     an jeder Zeile ohne Kennung (belegt mit `@ts-expect-error` unten).
 *  2. Diese Datei liest den Quelltext: Jeder Aufruf von `logger.*` und
 *     `protokoll.*` nennt `requestId`, jede exportierte Server Action läuft
 *     durch `protokolliereAktion`, und Serverpfade schreiben nicht an diesen
 *     Wegen vorbei mit `console.*`.
 *  3. Laufzeittests für Kennung, Logger, Aktionshülle und Proxy.
 */

const kopfzeilen = vi.hoisted(() => ({ werte: new Headers(), fehler: undefined as unknown }));
vi.mock('next/headers', () => ({
  headers: async () => {
    if (kopfzeilen.fehler !== undefined) throw kopfzeilen.fehler;
    return kopfzeilen.werte;
  },
}));

const SRC = path.join(import.meta.dirname, '../../src');

function quelldateien(verzeichnis: string): string[] {
  return readdirSync(verzeichnis, { withFileTypes: true }).flatMap((eintrag) => {
    const voll = path.join(verzeichnis, eintrag.name);
    if (eintrag.isDirectory()) return eintrag.name === 'generated' ? [] : quelldateien(voll);
    return /\.(ts|tsx)$/.test(eintrag.name) ? [voll] : [];
  });
}

const dateien = quelldateien(SRC).map((voll) => {
  const inhalt = readFileSync(voll, 'utf8');
  return {
    name: path.relative(SRC, voll).split(path.sep).join('/'),
    inhalt,
    quelle: ts.createSourceFile(voll, inhalt, ts.ScriptTarget.Latest, true),
  };
});

function besuche(knoten: ts.Node, rueckruf: (knoten: ts.Node) => void): void {
  rueckruf(knoten);
  ts.forEachChild(knoten, (kind) => besuche(kind, rueckruf));
}

function direktive(quelle: ts.SourceFile): string | undefined {
  const erste = quelle.statements[0];
  if (
    erste &&
    ts.isExpressionStatement(erste) &&
    ts.isStringLiteral(erste.expression) &&
    (erste.expression.text === 'use server' || erste.expression.text === 'use client')
  ) {
    return erste.expression.text;
  }
  return undefined;
}

/** Objektliterale, die in dieser Datei unter einem Namen als `const` stehen. */
function konstanteObjekte(quelle: ts.SourceFile): Map<string, ts.ObjectLiteralExpression> {
  const objekte = new Map<string, ts.ObjectLiteralExpression>();
  besuche(quelle, (knoten) => {
    if (
      ts.isVariableDeclaration(knoten) &&
      ts.isIdentifier(knoten.name) &&
      knoten.initializer &&
      ts.isObjectLiteralExpression(knoten.initializer)
    ) {
      objekte.set(knoten.name.text, knoten.initializer);
    }
  });
  return objekte;
}

/** Nennt dieser Ausdruck `requestId`, direkt oder über ein ausgebreitetes Objekt? */
function nenntKennung(
  ausdruck: ts.Expression | undefined,
  objekte: Map<string, ts.ObjectLiteralExpression>,
): boolean {
  if (!ausdruck) return false;
  if (ts.isIdentifier(ausdruck)) return nenntKennung(objekte.get(ausdruck.text), objekte);
  if (!ts.isObjectLiteralExpression(ausdruck)) return false;
  return ausdruck.properties.some((eigenschaft) => {
    if (ts.isSpreadAssignment(eigenschaft)) return nenntKennung(eigenschaft.expression, objekte);
    return eigenschaft.name !== undefined && eigenschaft.name.getText() === 'requestId';
  });
}

type Aufruf = { datei: string; zeile: number; text: string };

function protokollaufrufe(): { mitKennung: Aufruf[]; ohneKennung: Aufruf[] } {
  const mitKennung: Aufruf[] = [];
  const ohneKennung: Aufruf[] = [];
  for (const datei of dateien) {
    const objekte = konstanteObjekte(datei.quelle);
    besuche(datei.quelle, (knoten) => {
      if (
        !ts.isCallExpression(knoten) ||
        !ts.isPropertyAccessExpression(knoten.expression) ||
        !ts.isIdentifier(knoten.expression.expression) ||
        !['logger', 'protokoll'].includes(knoten.expression.expression.text) ||
        !['debug', 'info', 'warn', 'error'].includes(knoten.expression.name.text)
      ) {
        return;
      }
      const aufruf = {
        datei: datei.name,
        zeile: datei.quelle.getLineAndCharacterOfPosition(knoten.getStart()).line + 1,
        text: knoten.getText().split('\n')[0] ?? '',
      };
      (nenntKennung(knoten.arguments[1], objekte) ? mitKennung : ohneKennung).push(aufruf);
    });
  }
  return { mitKennung, ohneKennung };
}

describe('E06: jede Protokollzeile trägt die Anfrage-Kennung', () => {
  it('findet überhaupt Quelldateien und Protokollaufrufe', () => {
    expect(dateien.length).toBeGreaterThan(100);
    expect(protokollaufrufe().mitKennung.length).toBeGreaterThan(20);
  });

  it('nennt requestId in jedem Aufruf von logger.* und protokoll.*', () => {
    expect(protokollaufrufe().ohneKennung).toEqual([]);
  });

  it('erkennt einen Aufruf ohne Kennung (Gegenprobe der Prüfung)', () => {
    const quelle = ts.createSourceFile(
      'probe.ts',
      "const felder = { mode: 'x' };\nlogger.info('a', felder);\nlogger.warn('b', { ...felder, requestId });",
      ts.ScriptTarget.Latest,
      true,
    );
    const objekte = konstanteObjekte(quelle);
    const ergebnisse: boolean[] = [];
    besuche(quelle, (knoten) => {
      if (ts.isCallExpression(knoten)) ergebnisse.push(nenntKennung(knoten.arguments[1], objekte));
    });
    expect(ergebnisse).toEqual([false, true]);
  });

  it('schreibt in Serverpfaden nicht mit console.* am Logger vorbei', () => {
    /** Wo `console.*` stehen darf, und warum. */
    const erlaubt: Record<string, string> = {
      'server/observability/logger.ts': 'der Logger selbst',
      'server/auth/zentral-protokoll.ts': 'Protokoll des Anmeldevertrags, prüft Kennung oben',
      'server/fehlerbericht/fehlerbericht-server.ts': 'Warnung des Fehlerberichts ohne Anfrage',
    };
    const funde = dateien
      .filter((datei) => direktive(datei.quelle) !== 'use client')
      .filter((datei) => !(datei.name in erlaubt))
      .filter((datei) => /\bconsole\.(log|info|warn|error|debug)\(/.test(datei.inhalt))
      .map((datei) => datei.name);
    expect(funde).toEqual([]);
  });

  it('verlangt requestId schon im Typ', async () => {
    const { logger } = await import('@/server/observability/logger');
    const nieAufgerufen = () => {
      // @ts-expect-error E06: Ohne requestId darf eine Zeile nicht kompilieren.
      logger.info('ohne Kennung', { durationMs: 1 });
    };
    expect(typeof nieAufgerufen).toBe('function');
  });
});

describe('E06: jede Server Action läuft durch protokolliereAktion', () => {
  const aktionsdateien = dateien.filter((datei) => direktive(datei.quelle) === 'use server');

  function exportierteAktionen() {
    return aktionsdateien.flatMap((datei) =>
      datei.quelle.statements
        .filter(
          (anweisung): anweisung is ts.FunctionDeclaration =>
            ts.isFunctionDeclaration(anweisung) &&
            (anweisung.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
        )
        .map((funktion) => {
          const rumpf = funktion.body?.statements ?? ts.factory.createNodeArray();
          const einzige = rumpf.length === 1 ? rumpf[0] : undefined;
          const aufruf =
            einzige &&
            ts.isReturnStatement(einzige) &&
            einzige.expression &&
            ts.isCallExpression(einzige.expression) &&
            ts.isIdentifier(einzige.expression.expression) &&
            einzige.expression.expression.text === 'protokolliereAktion'
              ? einzige.expression
              : undefined;
          const name = aufruf?.arguments[0];
          return {
            datei: datei.name,
            funktion: funktion.name?.text ?? '?',
            aktion: name && ts.isStringLiteral(name) ? name.text : undefined,
          };
        }),
    );
  }

  it('findet die Server Actions', () => {
    expect(aktionsdateien.length).toBeGreaterThanOrEqual(6);
    expect(exportierteAktionen().length).toBeGreaterThanOrEqual(11);
  });

  it('hüllt jede exportierte Aktion vollständig ein und nennt sie mit festem Namen', () => {
    const ohne = exportierteAktionen().filter((eintrag) => eintrag.aktion === undefined);
    expect(ohne).toEqual([]);
  });

  it('vergibt jeden Aktionsnamen nur einmal, in der Form bereich.vorgang', () => {
    const namen = exportierteAktionen().map((eintrag) => eintrag.aktion);
    expect(new Set(namen).size).toBe(namen.length);
    for (const name of namen) expect(name).toMatch(/^[a-z]+\.[a-z_]+$/);
  });
});

describe('Anfrage-Kennung', () => {
  it('hat 16 Hexadezimalzeichen und ist jedes Mal neu', async () => {
    const { erzeugeAnfrageKennung } = await import('@/server/observability/anfrage-kennung');
    const kennungen = new Set(Array.from({ length: 200 }, () => erzeugeAnfrageKennung()));
    expect(kennungen.size).toBe(200);
    for (const kennung of kennungen) expect(kennung).toMatch(/^[0-9a-f]{16}$/);
  });

  it('übernimmt nur Kennungen in der Form des Proxys', async () => {
    const { gueltigeAnfrageKennung, anfrageKennungAus } =
      await import('@/server/observability/anfrage-kennung');
    expect(gueltigeAnfrageKennung('0123456789abcdef')).toBe('0123456789abcdef');
    for (const fremd of [
      '0123456789ABCDEF',
      '0123456789abcde',
      '0123456789abcdef0',
      'abc"}\n{"level":"error',
      '',
      null,
    ]) {
      expect(gueltigeAnfrageKennung(fremd)).toBeUndefined();
    }
    const neu = anfrageKennungAus(new Headers({ 'x-request-id': 'kaputt' }));
    expect(neu).toMatch(/^[0-9a-f]{16}$/);
  });

  it('entsteht außerhalb einer Anfrage neu, Signale von Next.js gehen weiter', async () => {
    const { anfrageKennung } = await import('@/server/observability/anfrage');
    try {
      kopfzeilen.fehler = new Error('`headers` was called outside a request scope.');
      await expect(anfrageKennung()).resolves.toMatch(/^[0-9a-f]{16}$/);

      const signal = Object.assign(new Error('Dynamic server usage'), {
        digest: 'DYNAMIC_SERVER_USAGE',
      });
      kopfzeilen.fehler = signal;
      await expect(anfrageKennung()).rejects.toBe(signal);
    } finally {
      kopfzeilen.fehler = undefined;
    }
  });

  it('wird in den Protokollzeilen des Anmeldevertrags übernommen', async () => {
    const { neueAnfrageId } = await import('@/server/auth/zentral-protokoll');
    expect(neueAnfrageId(new Headers({ 'x-request-id': 'fedcba9876543210' }))).toBe(
      'fedcba9876543210',
    );
    expect(neueAnfrageId(new Headers({ 'x-request-id': 'nicht-vom-proxy' }))).not.toBe(
      'nicht-vom-proxy',
    );
    expect(neueAnfrageId()).toMatch(/^[0-9a-z]{1,8}$/);
  });
});

describe('Logger', () => {
  let zeilen: string[];

  beforeEach(() => {
    zeilen = [];
    for (const stufe of ['info', 'warn', 'error'] as const) {
      vi.spyOn(console, stufe).mockImplementation((zeile: string) => void zeilen.push(zeile));
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('schreibt Kennung und Bereitstellung, entfernt verbotene und leere Felder', async () => {
    vi.stubEnv('RAILWAY_DEPLOYMENT_ID', '3915a107-aaaa-bbbb-cccc-dddddddddddd');
    vi.stubEnv('RAILWAY_GIT_COMMIT_SHA', 'c1c9dae0123456789abcdef0123456789abcdef0');
    const { logger } = await import('@/server/observability/logger');

    logger.info('probe', {
      requestId: '0123456789abcdef',
      email: 'ada@example.com',
      leer: undefined,
      message: 'überschrieben?',
      level: 'error',
    });

    expect(JSON.parse(zeilen[0] ?? '{}')).toEqual({
      ts: expect.any(String),
      level: 'info',
      message: 'probe',
      requestId: '0123456789abcdef',
      email: '[entfernt]',
      deployment: '3915a107',
      version: 'c1c9dae',
    });
  });

  it('lässt die Bereitstellung weg, wenn Railway sie nicht setzt', async () => {
    vi.stubEnv('RAILWAY_DEPLOYMENT_ID', '');
    vi.stubEnv('RAILWAY_GIT_COMMIT_SHA', '');
    const { logger } = await import('@/server/observability/logger');
    logger.warn('probe', { requestId: '0123456789abcdef' });
    const zeile = JSON.parse(zeilen[0] ?? '{}');
    expect(zeile).not.toHaveProperty('deployment');
    expect(zeile).not.toHaveProperty('version');
  });

  it('nennt die Fehlerart, nie den Fehlertext', async () => {
    const { fehlerArt } = await import('@/server/observability/logger');
    const datenbank = Object.assign(new Error('Unique constraint ada@example.com'), {
      name: 'PrismaClientKnownRequestError',
      code: 'P2002',
    });
    const netz = Object.assign(new Error('connect 10.0.0.1:5432'), { code: 'ECONNREFUSED' });
    const freierCode = Object.assign(new Error('x'), { code: 'Passwort falsch für ada' });
    const freierName = Object.assign(new Error('x'), { name: 'Fehler für ada@example.com' });

    expect(fehlerArt(datenbank)).toBe('PrismaClientKnownRequestError:P2002');
    expect(fehlerArt(netz)).toBe('Error:ECONNREFUSED');
    expect(fehlerArt(freierCode)).toBe('Error');
    expect(fehlerArt(freierName)).toBe('Error');
    expect(fehlerArt(new TypeError('geheim'))).toBe('TypeError');
    expect(fehlerArt('geheim')).toBe('string');
    expect(fehlerArt(null)).toBe('null');
  });
});

describe('protokolliereAktion', () => {
  let zeilen: Record<string, unknown>[];

  beforeEach(() => {
    zeilen = [];
    kopfzeilen.werte = new Headers({ 'x-request-id': 'aaaabbbbccccdddd' });
    for (const stufe of ['info', 'warn', 'error'] as const) {
      vi.spyOn(console, stufe).mockImplementation(
        (zeile: string) => void zeilen.push(JSON.parse(zeile)),
      );
    }
  });

  afterEach(() => vi.restoreAllMocks());

  it('protokolliert einen erfolgreichen Aufruf mit Kennung und Dauer', async () => {
    const { protokolliereAktion } = await import('@/server/observability/aktion');
    await expect(protokolliereAktion('probe.ok', async () => 42)).resolves.toBe(42);
    expect(zeilen).toEqual([
      expect.objectContaining({
        level: 'info',
        message: 'action_completed',
        requestId: 'aaaabbbbccccdddd',
        action: 'probe.ok',
        outcome: 'ok',
        durationMs: expect.any(Number),
      }),
    ]);
  });

  it('wertet ok: false als Ablehnung, nicht als Fehler', async () => {
    const { protokolliereAktion } = await import('@/server/observability/aktion');
    await protokolliereAktion('probe.nein', async () => ({ ok: false, error: 'ungültig' }));
    expect(zeilen).toEqual([
      expect.objectContaining({ level: 'info', outcome: 'rejected', action: 'probe.nein' }),
    ]);
    expect(JSON.stringify(zeilen)).not.toContain('ungültig');
  });

  it('erkennt eine Weiterleitung und reicht sie unverändert weiter', async () => {
    const { protokolliereAktion } = await import('@/server/observability/aktion');
    let signal: unknown;
    try {
      await protokolliereAktion('probe.weiter', async () => redirect('/pfad'));
    } catch (fehler) {
      signal = fehler;
    }
    expect((signal as { digest?: string }).digest).toMatch(/^NEXT_REDIRECT/);
    expect(zeilen).toEqual([
      expect.objectContaining({ level: 'info', outcome: 'redirect', action: 'probe.weiter' }),
    ]);
  });

  it('protokolliert einen Fehler mit Art, ohne Text, und wirft ihn weiter', async () => {
    const { protokolliereAktion } = await import('@/server/observability/aktion');
    const fehler = new RangeError('Antwort von ada@example.com: 42');
    await expect(
      protokolliereAktion('probe.kaputt', async () => {
        throw fehler;
      }),
    ).rejects.toBe(fehler);
    expect(zeilen).toEqual([
      expect.objectContaining({
        level: 'error',
        message: 'action_failed',
        requestId: 'aaaabbbbccccdddd',
        action: 'probe.kaputt',
        errorType: 'RangeError',
      }),
    ]);
    expect(JSON.stringify(zeilen)).not.toContain('ada@example.com');
  });

  it('vergibt eine eigene Kennung, wenn die Anfrage keine trägt', async () => {
    kopfzeilen.werte = new Headers();
    const { protokolliereAktion } = await import('@/server/observability/aktion');
    await protokolliereAktion('probe.ohne', async () => undefined);
    expect(zeilen[0]?.requestId).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe('Proxy vergibt die Anfrage-Kennung', () => {
  async function rufe(pfad: string, init?: ConstructorParameters<typeof NextRequest>[1]) {
    const { default: proxy } = await import('@/proxy');
    return proxy(new NextRequest(`https://www.aipfad.de${pfad}`, init));
  }

  it('reicht sie an den Server weiter und schreibt sie in die Antwort', async () => {
    const antwort = await rufe('/');
    const kennung = antwort.headers.get('x-request-id');
    expect(kennung).toMatch(/^[0-9a-f]{16}$/);
    expect(antwort.headers.get('x-middleware-request-x-request-id')).toBe(kennung);
  });

  it('überschreibt, was der Client unter diesem Namen schickt', async () => {
    const antwort = await rufe('/', { headers: { 'x-request-id': '0000000000000000' } });
    expect(antwort.headers.get('x-request-id')).not.toBe('0000000000000000');
    expect(antwort.headers.get('x-middleware-request-x-request-id')).toBe(
      antwort.headers.get('x-request-id'),
    );
  });

  it('setzt sie auch bei Umleitung und Abweisung, jedes Mal neu', async () => {
    const umleitung = await rufe('/pfad');
    const abweisung = await rufe('/api/ready', {
      method: 'POST',
      headers: { origin: 'https://fremd.example', host: 'www.aipfad.de' },
    });
    expect(umleitung.status).toBe(307);
    expect(abweisung.status).toBe(403);
    const a = umleitung.headers.get('x-request-id');
    const b = abweisung.headers.get('x-request-id');
    expect(a).toMatch(/^[0-9a-f]{16}$/);
    expect(b).toMatch(/^[0-9a-f]{16}$/);
    expect(a).not.toBe(b);
  });
});
