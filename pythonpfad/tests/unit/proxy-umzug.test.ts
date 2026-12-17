import { afterEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import proxy from '@/proxy';

/**
 * E5.6: Organisationen liegen seit 02.12.2026 auf der Plattform. Alte
 * Adressen aus PythonPfad führen zum Organisationsbereich im Hub.
 */
describe('Umzug der Organisationen in den Hub', () => {
  const urspruenglich = process.env.NEXT_PUBLIC_LEARNING_HUB_URL;

  afterEach(() => {
    if (urspruenglich === undefined) delete process.env.NEXT_PUBLIC_LEARNING_HUB_URL;
    else process.env.NEXT_PUBLIC_LEARNING_HUB_URL = urspruenglich;
  });

  function aufruf(pfad: string, method = 'GET'): ReturnType<typeof proxy> {
    return proxy(new NextRequest(`https://www.pythonpfad.de${pfad}`, { method }));
  }

  it('leitet alte Lesezeichen und Einladungslinks vorübergehend zum Hub weiter', () => {
    process.env.NEXT_PUBLIC_LEARNING_HUB_URL = 'https://www.lernpfade.net/';
    for (const pfad of [
      '/organisation',
      '/organisation/vhs-beispielstadt',
      '/organisation/vhs-beispielstadt/kurs-a',
      '/einladung/abc123',
    ]) {
      const antwort = aufruf(pfad);
      expect(antwort.status, pfad).toBe(307);
      expect(antwort.headers.get('location'), pfad).toBe('https://www.lernpfade.net/organisation');
    }
  });

  it('leitet ohne Anmeldung weiter, weil der Hub selbst anmeldet', () => {
    process.env.NEXT_PUBLIC_LEARNING_HUB_URL = 'https://www.lernpfade.net';
    const antwort = aufruf('/organisation');
    expect(antwort.headers.get('location')).not.toContain('/anmelden');
  });

  it('erfasst nur die beiden Bereiche, keine ähnlich beginnenden Pfade', () => {
    process.env.NEXT_PUBLIC_LEARNING_HUB_URL = 'https://www.lernpfade.net';
    for (const pfad of ['/organisationen', '/einladungen', '/lernen/organisation']) {
      expect(aufruf(pfad).headers.get('location') ?? '', pfad).not.toContain('lernpfade.net');
    }
  });

  it('erfindet ohne Hub-Adresse kein Ziel', () => {
    delete process.env.NEXT_PUBLIC_LEARNING_HUB_URL;
    const antwort = aufruf('/organisation');
    expect(antwort.headers.get('location')).toBeNull();
    expect(antwort.status).toBe(200);
  });

  it('leitet schreibende Anfragen nicht um', () => {
    process.env.NEXT_PUBLIC_LEARNING_HUB_URL = 'https://www.lernpfade.net';
    expect(aufruf('/organisation', 'POST').headers.get('location')).toBeNull();
  });
});
