import { describe, expect, it } from 'vitest';
import { beschreibeGeraet } from '@/lib/geraet';

describe('beschreibeGeraet', () => {
  it.each([
    [
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.6; rv:132.0) Gecko/20100101 Firefox/132.0',
      'Firefox auf macOS',
    ],
    [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Chrome auf Windows',
    ],
    [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
      'Edge auf Windows',
    ],
    [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
      'Safari auf iOS',
    ],
    [
      'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
      'Chrome auf Android',
    ],
    [
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/115.0.0.0',
      'Opera auf Linux',
    ],
  ])('%s', (kennung, erwartet) => {
    expect(beschreibeGeraet(kennung)).toBe(erwartet);
  });

  it('bleibt ohne oder mit unbekannter Kennung bei einer neutralen Angabe', () => {
    expect(beschreibeGeraet(null)).toBe('Unbekanntes Gerät');
    expect(beschreibeGeraet('')).toBe('Unbekanntes Gerät');
    expect(beschreibeGeraet('curl/8.7.1')).toBe('Unbekanntes Gerät');
    expect(beschreibeGeraet('Mozilla/5.0 (X11; Linux x86_64)')).toBe('Linux');
  });
});
