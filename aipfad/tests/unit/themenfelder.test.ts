import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODUL_ZEICHEN } from '@/components/ui/modul-zeichen';
import { course } from '@/content/course';
import { labs } from '@/content/labs';
import {
  MODUL_VON_LAB,
  THEMENFELDER,
  kurzTitel,
  labsVonModul,
  modulStil,
  nachThemenfeld,
  themenfeldVon,
} from '@/domain/design/themenfelder';

/**
 * Ein neues Modul ohne Themenfeld oder Zeichen fiele sonst erst jemandem auf,
 * der die Seite ansieht. Und Farben, die niemand nachrechnet, sind irgendwann
 * nur noch für gute Augen lesbar.
 */

const modulSlugs = course.modules.map((modul) => modul.slug);
const labSlugs = labs.map((lab) => lab.slug);

describe('Themenfelder', () => {
  it('ordnen jedes Modul genau einmal ein', () => {
    const eingeordnet = THEMENFELDER.flatMap((feld) => feld.module);
    expect([...eingeordnet].sort()).toEqual([...modulSlugs].sort());
  });

  it('haben je eine eigene Farbe', () => {
    const farben = THEMENFELDER.map((feld) => feld.farbe);
    expect(new Set(farben).size).toBe(farben.length);
  });

  it('halten innerhalb eines Felds die Reihenfolge des Kurses ein', () => {
    for (const feld of THEMENFELDER) {
      const plaetze = feld.module.map((slug) => modulSlugs.indexOf(slug));
      expect(plaetze, feld.titel).toEqual([...plaetze].sort((a, b) => a - b));
    }
  });

  it('verlieren beim Gruppieren keinen Eintrag, auch keinen unbekannten', () => {
    const gruppen = nachThemenfeld([...modulSlugs, 'neu-und-unbekannt'], (slug) => slug);
    expect(gruppen.flatMap((gruppe) => gruppe.eintraege)).toHaveLength(modulSlugs.length + 1);
    expect(gruppen.at(-1)).toEqual({ feld: null, eintraege: ['neu-und-unbekannt'] });
    expect(nachThemenfeld([], (slug: string) => slug)).toEqual([]);
  });

  it('färben ein unbekanntes Modul, statt eine leere Farbe zu setzen', () => {
    expect(themenfeldVon('neu-und-unbekannt')).toBe(THEMENFELDER[0]);
    expect(modulStil('git-grundlagen')).toEqual({
      '--akzent': 'var(--modul-5)',
      '--akzent-weich': 'var(--modul-5-weich)',
    });
  });
});

describe('Zeichen und kurze Namen', () => {
  it('gibt es für jedes Modul, und keines zweimal', () => {
    expect(Object.keys(MODUL_ZEICHEN).sort()).toEqual([...modulSlugs].sort());
    const formen = Object.values(MODUL_ZEICHEN).map((zeichen) => JSON.stringify(zeichen));
    expect(new Set(formen).size).toBe(formen.length);
  });

  it('bleiben auch gekürzt eindeutig und kurz', () => {
    const namen = course.modules.map((modul) => kurzTitel(modul.title));
    expect(new Set(namen).size).toBe(namen.length);
    for (const name of namen) expect(name.length, name).toBeLessThanOrEqual(34);
    expect(kurzTitel('KI-Agenten: beauftragen, begrenzen, prüfen')).toBe('KI-Agenten');
    expect(kurzTitel('Git & GitHub — zusammenarbeiten')).toBe('Git & GitHub');
  });
});

describe('Labs', () => {
  it('gehören alle zu einem Modul, das es gibt', () => {
    expect(Object.keys(MODUL_VON_LAB).sort()).toEqual([...labSlugs].sort());
    for (const modul of Object.values(MODUL_VON_LAB)) expect(modulSlugs).toContain(modul);
  });

  it('lassen sich vom Modul aus finden', () => {
    expect(labsVonModul('git-zusammenarbeit')).toEqual(['branch-lab', 'merge-conflict-lab']);
    expect(labsVonModul('orientierung')).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */

const tokens = readFileSync(resolve('src/styles/learning-tokens.css'), 'utf8');

function farbe(name: string): string {
  const wert = new RegExp(`--${name}:\\s*(#[0-9a-f]{6}|var\\(--([\\w-]+)\\))`, 'i').exec(tokens);
  if (!wert) throw new Error(`Farbe --${name} fehlt`);
  return wert[2] ? farbe(wert[2]) : wert[1]!;
}

function helligkeit(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const kanal = parseInt(hex.slice(i, i + 2), 16) / 255;
    return kanal <= 0.04045 ? kanal / 12.92 : ((kanal + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function kontrast(a: string, b: string): number {
  const [hell, dunkel] = [helligkeit(a), helligkeit(b)].sort((x, y) => y - x) as [number, number];
  return (hell + 0.05) / (dunkel + 0.05);
}

describe('Kontraste der Themenfarben', () => {
  const schemata = [
    { name: 'hell', zusatz: '', flaechen: ['los-paper', 'los-surface'], text: 'los-ton-900' },
    {
      name: 'dunkel',
      zusatz: '-dunkel',
      flaechen: ['los-ink', 'los-charcoal'],
      text: 'los-ton-50',
    },
  ];
  /** Zweite Schriftfarbe (`--fg-muted`): Dauer und Schrittnamen im Kopf. */
  const leise = { hell: 'los-ton-600', dunkel: 'los-ton-300' } as Record<string, string>;

  for (const schema of schemata) {
    it.each(THEMENFELDER.map((feld) => [feld.titel, feld.farbe] as const))(
      `${schema.name}: %s`,
      (_titel, nummer) => {
        const voll = farbe(`los-modul-${nummer}${schema.zusatz}`);
        const weich = farbe(`los-modul-${nummer}${schema.zusatz}-weich`);
        // Farbe als Schrift und Zeichen auf Seite, Karte und eigener Fläche.
        for (const flaeche of [...schema.flaechen.map(farbe), weich]) {
          expect(kontrast(voll, flaeche)).toBeGreaterThanOrEqual(4.5);
        }
        // Überschrift und leiser Text auf der weichen Fläche des Kopfs.
        expect(kontrast(farbe(schema.text), weich)).toBeGreaterThanOrEqual(7);
        expect(kontrast(farbe(leise[schema.name]!), weich)).toBeGreaterThanOrEqual(4.5);
      },
    );
  }
});
