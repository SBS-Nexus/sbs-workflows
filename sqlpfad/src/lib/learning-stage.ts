/**
 * Lernpfade — gemeinsame Lernbühne: Schritte und Zustände (Etappe 3).
 *
 * KANONISCH ist `docs/learning-stage/learning-stage.ts`. AIPfad, PythonPfad
 * und SQLPfad führen je eine bytegleiche Kopie unter `src/lib/`. Reine Daten
 * und Funktionen: kein React, kein Zugriff auf Umgebung oder DOM.
 *
 * Eine Lektion hat überall dieselbe Reihenfolge: Idee, Beispiel, Aufgaben,
 * Rückblick. Ein Pfad ohne durchgearbeitetes Beispiel lässt den Schritt weg,
 * statt ihn leer zu zeigen. Ein Auftrag geht vom Zettel über seine Ziele zum
 * Ergebnis und benutzt dieselbe Leiste.
 */

export type SchrittArt = 'idee' | 'beispiel' | 'aufgabe' | 'rueckblick' | 'zettel';

export interface LernSchritt {
  art: SchrittArt;
  name: string;
  /** Nur bei Aufgaben und Zielen: laufende Nummer, beginnend bei 1. */
  nummer?: number;
  /** Nur bei Aufgaben und Zielen. */
  bestanden?: boolean;
}

export function lernSchritte(
  aufgaben: readonly { bestanden: boolean }[],
  { beispiel = true }: { beispiel?: boolean } = {},
): LernSchritt[] {
  return [
    { art: 'idee', name: 'Idee' },
    ...(beispiel ? [{ art: 'beispiel' as const, name: 'Beispiel' }] : []),
    ...aufgaben.map((aufgabe, i) => ({
      art: 'aufgabe' as const,
      name: `Aufgabe ${i + 1}`,
      nummer: i + 1,
      bestanden: aufgabe.bestanden,
    })),
    { art: 'rueckblick', name: 'Rückblick' },
  ];
}

/** Schritte eines Auftrags: der Zettel, seine Ziele, das Ergebnis. */
export function auftragsSchritte(ziele: readonly { bestanden: boolean }[]): LernSchritt[] {
  return [
    { art: 'zettel', name: 'Zettel' },
    ...ziele.map((ziel, i) => ({
      art: 'aufgabe' as const,
      name: `Ziel ${i + 1}`,
      nummer: i + 1,
      bestanden: ziel.bestanden,
    })),
    { art: 'rueckblick', name: 'Ergebnis' },
  ];
}

export type SchrittStand = 'vorbei' | 'hier' | 'kommt';

/** Wo ein Schritt liegt. Eine bestandene Aufgabe gilt immer als geschafft. */
export function schrittStand(schritt: LernSchritt, nummer: number, aktuell: number): SchrittStand {
  if (nummer === aktuell) return 'hier';
  return nummer < aktuell || schritt.bestanden ? 'vorbei' : 'kommt';
}

/**
 * Name für Hilfstechnik. Am Telefon steht nur das Symbol, deshalb nennt der
 * Text den Zustand immer mit: Er ist nie nur Form oder Farbe.
 */
export function schrittAnsage(schritt: LernSchritt, nummer: number, aktuell: number): string {
  if (schritt.bestanden) return `${schritt.name}, bestanden`;
  if (schritt.art === 'aufgabe' && nummer < aktuell) return `${schritt.name}, noch offen`;
  return schritt.name;
}

/** Liest `?schritt=3`. Alles, was kein gültiger Schritt ist, ergibt `null`. */
export function leseSchritt(wert: string | null | undefined, gesamt: number): number | null {
  if (!wert || !/^\d{1,3}$/.test(wert)) return null;
  const nummer = Number(wert);
  return nummer >= 1 && nummer <= gesamt ? nummer : null;
}

export type LernZustand = 'offen' | 'begonnen' | 'fertig';

export const ZUSTAND_NAME: Readonly<Record<LernZustand, string>> = {
  offen: 'Offen',
  begonnen: 'Begonnen',
  fertig: 'Abgeschlossen',
};

/** Übersetzt den Stand aus der Datenbank. Unbekanntes gilt als offen. */
export function lernZustand(state: string | null | undefined): LernZustand {
  if (state === 'COMPLETED') return 'fertig';
  if (state === 'IN_PROGRESS') return 'begonnen';
  return 'offen';
}

/** Stand eines Moduls aus dem Stand seiner Lektionen. */
export function modulStand(lektionen: readonly { zustand: LernZustand }[]): {
  fertig: number;
  gesamt: number;
  zustand: LernZustand;
} {
  const gesamt = lektionen.length;
  const fertig = lektionen.filter((lektion) => lektion.zustand === 'fertig').length;
  const angefangen = lektionen.some((lektion) => lektion.zustand !== 'offen');
  return {
    fertig,
    gesamt,
    zustand: gesamt > 0 && fertig === gesamt ? 'fertig' : angefangen ? 'begonnen' : 'offen',
  };
}
