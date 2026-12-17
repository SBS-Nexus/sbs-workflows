import type { NextConfig } from 'next';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import proxy, { config as proxyKonfiguration } from '@/proxy';
import {
  CSP_HEADER,
  erzeugeNonce,
  inhaltsRichtlinie,
  statischeRichtlinie,
} from '@/server/security/csp';

/**
 * E05D: Skripte laufen nur mit dem Nonce der Anfrage. Ob die Seiten und der
 * Python-Worker damit im Browser tatsächlich ohne Verstoß laufen, prüft
 * `e2e/csp.spec.ts` gegen den Produktionsbuild; hier geht es um Aufbau und
 * Weitergabe der Richtlinien.
 */

function direktive(richtlinie: string, name: string): string {
  const treffer = richtlinie.split('; ').find((teil) => teil.startsWith(`${name} `));
  if (!treffer) throw new Error(`Direktive ${name} fehlt in: ${richtlinie}`);
  return treffer;
}

function nonceAus(richtlinie: string | null): string {
  const treffer = /'nonce-([^']+)'/.exec(richtlinie ?? '');
  if (!treffer?.[1]) throw new Error(`Kein Nonce in: ${richtlinie}`);
  return treffer[1];
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('inhaltsRichtlinie', () => {
  const produktion = inhaltsRichtlinie('abc123', { entwicklung: false });

  it('lässt Skripte in Produktion nur mit Nonce zu, ohne unsafe-inline und unsafe-eval', () => {
    const skripte = direktive(produktion, 'script-src');
    expect(skripte).toBe("script-src 'self' 'nonce-abc123' 'strict-dynamic' 'wasm-unsafe-eval'");
    expect(skripte).not.toContain('unsafe-inline');
    expect(skripte).not.toContain("'unsafe-eval'");
  });

  it('erlaubt unsafe-eval und den Entwicklungs-Websocket nur in der Entwicklung', () => {
    const entwicklung = inhaltsRichtlinie('abc123', { entwicklung: true });
    expect(direktive(entwicklung, 'script-src')).toContain("'unsafe-eval'");
    expect(direktive(entwicklung, 'connect-src')).toContain('ws:');
    expect(direktive(produktion, 'connect-src')).toBe("connect-src 'self'");
  });

  it('führt unsafe-inline nur noch in style-src', () => {
    const mitInline = produktion
      .split('; ')
      .filter((teil) => teil.includes("'unsafe-inline'"))
      .map((teil) => teil.split(' ')[0]);
    expect(mitInline).toEqual(['style-src']);
  });

  it('lässt den Python-Worker zu', () => {
    expect(direktive(produktion, 'worker-src')).toBe("worker-src 'self' blob:");
    expect(direktive(produktion, 'child-src')).toBe("child-src 'self' blob:");
  });

  it('behält die übrigen harten Grenzen', () => {
    expect(direktive(produktion, 'default-src')).toBe("default-src 'self'");
    expect(direktive(produktion, 'object-src')).toBe("object-src 'none'");
    expect(direktive(produktion, 'base-uri')).toBe("base-uri 'self'");
    expect(direktive(produktion, 'form-action')).toBe("form-action 'self'");
    expect(direktive(produktion, 'frame-ancestors')).toBe("frame-ancestors 'none'");
  });
});

describe('statischeRichtlinie (Worker und Pyodide)', () => {
  const produktion = statischeRichtlinie({ entwicklung: false });

  it('erlaubt WebAssembly, aber weder Inline-Skripte noch eval', () => {
    expect(direktive(produktion, 'script-src')).toBe("script-src 'self' 'wasm-unsafe-eval'");
  });

  it('lässt keine data:-Skripte zu, sonst bricht Pyodide im Worker ab', () => {
    for (const entwicklung of [false, true]) {
      expect(direktive(statischeRichtlinie({ entwicklung }), 'script-src')).not.toContain('data:');
    }
  });

  it('lässt Python-Code nur mit dem eigenen Server sprechen', () => {
    expect(direktive(produktion, 'connect-src')).toBe("connect-src 'self'");
  });

  it('ist die Seitenrichtlinie ohne Nonce und ohne strict-dynamic', () => {
    for (const entwicklung of [false, true]) {
      const ohneNonce = inhaltsRichtlinie('abc123', { entwicklung }).replace(
        " 'nonce-abc123' 'strict-dynamic'",
        '',
      );
      expect(statischeRichtlinie({ entwicklung })).toBe(ohneNonce);
    }
  });
});

describe('erzeugeNonce', () => {
  it('liefert 128 Bit als Base64', () => {
    expect(erzeugeNonce()).toMatch(/^[A-Za-z0-9+/]{22}==$/);
  });

  it('wiederholt sich nicht', () => {
    const nonces = new Set(Array.from({ length: 200 }, () => erzeugeNonce()));
    expect(nonces.size).toBe(200);
  });
});

describe('proxy setzt die Richtlinie', () => {
  it('gibt den Nonce an Antwort und Rendern weiter, beide gleich', () => {
    const antwort = proxy(new NextRequest('http://localhost/'));
    const richtlinie = antwort.headers.get(CSP_HEADER);
    const nonce = nonceAus(richtlinie);

    // So reicht Next.js überschriebene Anfrage-Kopfzeilen an das Rendern weiter.
    expect(antwort.headers.get('x-middleware-request-x-nonce')).toBe(nonce);
    expect(antwort.headers.get('x-middleware-request-content-security-policy')).toBe(richtlinie);
  });

  it('erzeugt für jede Anfrage einen neuen Nonce', () => {
    const erste = nonceAus(proxy(new NextRequest('http://localhost/')).headers.get(CSP_HEADER));
    const zweite = nonceAus(proxy(new NextRequest('http://localhost/')).headers.get(CSP_HEADER));
    expect(erste).not.toBe(zweite);
  });

  it('übernimmt keinen Nonce und keine Richtlinie, die der Client mitschickt', () => {
    const antwort = proxy(
      new NextRequest('http://localhost/', {
        headers: {
          'x-nonce': 'vom-client',
          'content-security-policy': "script-src 'unsafe-inline'",
        },
      }),
    );
    const richtlinie = antwort.headers.get(CSP_HEADER);
    const nonce = nonceAus(richtlinie);
    expect(nonce).not.toBe('vom-client');
    expect(antwort.headers.get('x-middleware-request-x-nonce')).toBe(nonce);
    expect(antwort.headers.get('x-middleware-request-content-security-policy')).toBe(richtlinie);
  });

  it('setzt die Richtlinie auch auf Umleitung und Abweisung', () => {
    const umleitung = proxy(new NextRequest('http://localhost/labor'));
    expect(umleitung.status).toBe(307);
    expect(umleitung.headers.get(CSP_HEADER)).toContain("'nonce-");

    const abweisung = proxy(
      new NextRequest('http://localhost/anmelden', {
        method: 'POST',
        headers: { origin: 'https://fremd.example', host: 'localhost' },
      }),
    );
    expect(abweisung.status).toBe(403);
    expect(abweisung.headers.get(CSP_HEADER)).toContain("'nonce-");
  });

  it('nimmt unsafe-eval nur außerhalb der Produktion auf', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const produktion = proxy(new NextRequest('http://localhost/')).headers.get(CSP_HEADER);
    expect(produktion).not.toContain("'unsafe-eval'");

    vi.stubEnv('NODE_ENV', 'development');
    const entwicklung = proxy(new NextRequest('http://localhost/')).headers.get(CSP_HEADER);
    expect(entwicklung).toContain("'unsafe-eval'");
  });
});

describe('next.config.ts deckt genau die Pfade ohne Proxy ab', () => {
  async function kopfzeilen(
    nodeEnv: string,
  ): Promise<Awaited<ReturnType<NonNullable<NextConfig['headers']>>>> {
    vi.stubEnv('NODE_ENV', nodeEnv);
    vi.resetModules();
    const { default: konfiguration } = await import('../../next.config');
    if (!konfiguration.headers) throw new Error('next.config.ts setzt keine Kopfzeilen');
    return konfiguration.headers();
  }

  function richtlinienFuer(
    regeln: Awaited<ReturnType<typeof kopfzeilen>>,
  ): Map<string, string | undefined> {
    const ergebnis = new Map<string, string | undefined>();
    for (const regel of regeln) {
      const csp = regel.headers.find((kopf) => kopf.key === CSP_HEADER)?.value;
      if (csp !== undefined || !ergebnis.has(regel.source)) ergebnis.set(regel.source, csp);
    }
    return ergebnis;
  }

  const ohneProxy = [
    '/_next/static/:path*',
    '/_next/image',
    '/favicon.ico',
    '/pyodide/:path*',
    '/sw.js',
  ];

  it('setzt für Seiten keine zweite Richtlinie neben der des Proxys', async () => {
    const regeln = await kopfzeilen('production');
    expect(richtlinienFuer(regeln).get('/:path*')).toBeUndefined();
  });

  it('setzt für Worker, Bündel und Pyodide die feste Richtlinie', async () => {
    for (const [nodeEnv, entwicklung] of [
      ['production', false],
      ['development', true],
    ] as const) {
      const richtlinien = richtlinienFuer(await kopfzeilen(nodeEnv));
      const mitCsp = [...richtlinien]
        .filter(([, csp]) => csp !== undefined)
        .map(([quelle]) => quelle);
      expect(mitCsp.sort()).toEqual([...ohneProxy].sort());
      for (const quelle of ohneProxy) {
        expect(richtlinien.get(quelle), `${nodeEnv} ${quelle}`).toBe(
          statischeRichtlinie({ entwicklung }),
        );
      }
    }
  });

  it('lässt der Proxy genau diese Pfade aus', () => {
    const [muster] = proxyKonfiguration.matcher;
    if (!muster) throw new Error('proxy.ts hat keinen Matcher');
    const erfasst = new RegExp(`^${muster}$`);
    for (const pfad of [
      '/_next/static/chunks/abc.js',
      '/_next/image',
      '/favicon.ico',
      '/pyodide/pyodide.mjs',
      '/sw.js',
    ]) {
      expect(erfasst.test(pfad), pfad).toBe(false);
    }
    for (const pfad of ['/', '/labor', '/offline', '/manifest.webmanifest', '/api/health']) {
      expect(erfasst.test(pfad), pfad).toBe(true);
    }
  });
});
