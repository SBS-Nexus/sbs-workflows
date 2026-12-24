import type { ConceptDraft } from '@/domain/content/schema';
import { kurzTitel, THEMENFELDER, type ThemenfeldId } from '@/domain/design/themenfelder';

/**
 * Wissenslandkarte: Begriffe nach Themenfeld und Modul, dazu die Verbindungen
 * in beide Richtungen.
 *
 * Alles ist aus den Lerninhalten abgeleitet. Eine Verbindung gibt es nur, wo
 * ein Begriff einen anderen wirklich voraussetzt.
 */

export interface KartenBegriff {
  slug: string;
  name: string;
  beschreibung: string;
  feld: ThemenfeldId;
  modul: string;
  /** Die Lektion, die den Begriff einführt. */
  lektion: { slug: string; title: string };
  /** Begriffe, auf denen dieser aufbaut. */
  davor: string[];
  /** Begriffe, die auf diesem aufbauen. */
  danach: string[];
}

export interface KartenFeld {
  id: ThemenfeldId;
  titel: string;
  text: string;
  module: { slug: string; titel: string; begriffe: string[] }[];
}

export interface Landkarte {
  felder: KartenFeld[];
  begriffe: Record<string, KartenBegriff>;
}

interface KursTeil {
  modules: readonly {
    slug: string;
    title: string;
    lessons: readonly { slug: string; title: string; primaryConceptSlugs: readonly string[] }[];
  }[];
}

/** Verweis auf einen Begriff der Karte. Funktioniert auch ohne JavaScript. */
export function kartenAdresse(begriff: string): string {
  return `/wissenslandkarte?begriff=${begriff}#blick`;
}

/** Die erste Lektion im Kurs, die den Begriff als Hauptbegriff einführt. */
export function einfuehrung(
  kurs: KursTeil,
  begriff: string,
): { modul: string; lektion: { slug: string; title: string } } | null {
  for (const modul of kurs.modules) {
    const lektion = modul.lessons.find((l) => l.primaryConceptSlugs.includes(begriff));
    if (lektion) {
      return { modul: modul.slug, lektion: { slug: lektion.slug, title: lektion.title } };
    }
  }
  return null;
}

export function baueLandkarte(kurs: KursTeil, konzepte: readonly ConceptDraft[]): Landkarte {
  const danach = new Map<string, string[]>();
  for (const konzept of konzepte) {
    for (const davor of konzept.prerequisiteSlugs ?? []) {
      danach.set(davor, [...(danach.get(davor) ?? []), konzept.slug]);
    }
  }

  const begriffe: Record<string, KartenBegriff> = {};
  const felder = THEMENFELDER.map((feld) => ({
    id: feld.id,
    titel: feld.titel,
    text: feld.text,
    module: feld.module.map((slug) => {
      const titel = kurs.modules.find((modul) => modul.slug === slug)?.title ?? slug;
      return { slug, titel: kurzTitel(titel), begriffe: [] as string[] };
    }),
  }));

  for (const konzept of konzepte) {
    const ort = einfuehrung(kurs, konzept.slug);
    const feld = felder.find((f) => f.module.some((modul) => modul.slug === ort?.modul));
    if (!ort || !feld) continue;
    feld.module.find((modul) => modul.slug === ort.modul)?.begriffe.push(konzept.slug);
    begriffe[konzept.slug] = {
      slug: konzept.slug,
      name: konzept.name,
      beschreibung: konzept.description,
      feld: feld.id,
      modul: ort.modul,
      lektion: ort.lektion,
      davor: konzept.prerequisiteSlugs ?? [],
      danach: danach.get(konzept.slug) ?? [],
    };
  }

  return { felder, begriffe };
}

/** Begriffe, auf denen am meisten aufbaut: gute Einstiege in die Karte. */
export function knotenpunkte(karte: Landkarte, anzahl: number): string[] {
  return Object.values(karte.begriffe)
    .sort((a, b) => b.danach.length - a.danach.length)
    .slice(0, anzahl)
    .map((begriff) => begriff.slug);
}
