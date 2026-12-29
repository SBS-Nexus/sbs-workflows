import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import proxy from '@/proxy';
import { CSP_HEADER, erzeugeNonce, inhaltsRichtlinie } from '@/server/security/csp';

/**
 * E05D: Skripte laufen nur mit dem Nonce der Anfrage. Ob die Seiten damit im
 * Browser tatsächlich ohne Verstoß laufen, prüft `e2e/csp.spec.ts` gegen den
 * Produktionsbuild; hier geht es um Aufbau und Weitergabe der Richtlinie.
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

describe('inhaltsRichtlinie', () => {
  const produktion = inhaltsRichtlinie('abc123', { entwicklung: false });

  it('lässt Skripte in Produktion nur mit Nonce zu, ohne unsafe-inline und unsafe-eval', () => {
    const skripte = direktive(produktion, 'script-src');
    expect(skripte).toBe("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(skripte).not.toContain('unsafe-inline');
    expect(skripte).not.toContain('unsafe-eval');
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

  it('behält die übrigen harten Grenzen', () => {
    expect(direktive(produktion, 'default-src')).toBe("default-src 'self'");
    expect(direktive(produktion, 'object-src')).toBe("object-src 'none'");
    expect(direktive(produktion, 'base-uri')).toBe("base-uri 'self'");
    expect(direktive(produktion, 'form-action')).toBe("form-action 'self'");
    expect(direktive(produktion, 'frame-ancestors')).toBe("frame-ancestors 'none'");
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
  afterEach(() => {
    vi.unstubAllEnvs();
  });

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
    const umleitung = proxy(new NextRequest('http://localhost/profil'));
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
    expect(produktion).not.toContain('unsafe-eval');

    vi.stubEnv('NODE_ENV', 'development');
    const entwicklung = proxy(new NextRequest('http://localhost/')).headers.get(CSP_HEADER);
    expect(entwicklung).toContain("'unsafe-eval'");
  });
});
