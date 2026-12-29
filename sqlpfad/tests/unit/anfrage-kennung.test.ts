import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import proxy from '@/proxy';
import { neueAnfrageId } from '@/server/auth/zentral-protokoll';

/**
 * E06: Der Proxy vergibt jeder Anfrage eine Anfrage-Kennung, als
 * `x-request-id` an den Server und als `X-Request-Id` in der Antwort. Die
 * Anmeldung über das gemeinsame Konto schreibt sie in ihre Protokollzeilen.
 */

const KENNUNG = /^[0-9a-f]{16}$/;

describe('Anfrage-Kennung', () => {
  it('reicht sie an den Server weiter und schreibt sie in die Antwort', () => {
    const antwort = proxy(new NextRequest('http://localhost/'));
    const kennung = antwort.headers.get('x-request-id');
    expect(kennung).toMatch(KENNUNG);
    // So reicht Next.js überschriebene Anfrage-Kopfzeilen an den Server weiter.
    expect(antwort.headers.get('x-middleware-request-x-request-id')).toBe(kennung);
  });

  it('überschreibt, was der Client unter diesem Namen schickt', () => {
    const antwort = proxy(
      new NextRequest('http://localhost/', { headers: { 'x-request-id': '0000000000000000' } }),
    );
    expect(antwort.headers.get('x-request-id')).not.toBe('0000000000000000');
    expect(antwort.headers.get('x-middleware-request-x-request-id')).toBe(
      antwort.headers.get('x-request-id'),
    );
  });

  it('setzt sie auch bei Umleitung und Abweisung, jedes Mal neu', () => {
    const umleitung = proxy(new NextRequest('http://localhost/profil'));
    const abweisung = proxy(
      new NextRequest('http://localhost/anmelden', {
        method: 'POST',
        headers: { origin: 'https://fremd.example', host: 'localhost' },
      }),
    );
    expect(umleitung.status).toBe(307);
    expect(abweisung.status).toBe(403);
    expect(umleitung.headers.get('x-request-id')).toMatch(KENNUNG);
    expect(abweisung.headers.get('x-request-id')).toMatch(KENNUNG);
    expect(umleitung.headers.get('x-request-id')).not.toBe(abweisung.headers.get('x-request-id'));
  });

  it('gilt in den Protokollzeilen der Anmeldung', () => {
    expect(neueAnfrageId(new Headers({ 'x-request-id': 'fedcba9876543210' }))).toBe(
      'fedcba9876543210',
    );
    expect(neueAnfrageId(new Headers({ 'x-request-id': 'vom-client' }))).not.toBe('vom-client');
  });
});
