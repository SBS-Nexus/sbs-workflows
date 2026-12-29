import { KONZEPTE } from './konzepte';
import { MODUL_1 } from './module/modul-1-tabellen';
import { MODUL_2 } from './module/modul-2-abfragen';
import { MODUL_3 } from './module/modul-3-verbinden';
import { MODUL_4 } from './module/modul-4-aendern';
import { MODUL_5 } from './module/modul-5-ausdruecke';
import { MODUL_6 } from './module/modul-6-unterabfragen';
import { MODUL_7 } from './module/modul-7-fenster';
import { MODUL_8 } from './module/modul-8-datenmodell';
import { PROJEKTE } from './projekte';
import { HANDWERK } from './uebungsdaten/handwerk';
import type { Lehrplan } from './typen';
import type { UebungsDatensatz } from '@/domain/sql/schema';

/**
 * Der Lehrplan an einer Stelle.
 *
 * Diese Datei ist die Quelle für den Seed, für die Statistik auf der
 * Startseite und für den Inhaltsvalidator. Ein zweiter Ort mit derselben
 * Aufzählung wäre der Anfang zweier Wahrheiten.
 *
 * **Stand:** Alle acht Module aus docs/INHALTE-PLAN.md stehen. Der Validator zählt trotzdem nicht, wie
 * viele Module es geben *soll* – er prüft, was da ist. Eine Prüfung auf „15
 * Lektionen" hätte beim schrittweisen Schreiben nur rot geleuchtet und wäre
 * bei jeder späteren Erweiterung wieder im Weg.
 */
export const LEHRPLAN: Lehrplan = {
  version: '0.1.0',
  konzepte: KONZEPTE,
  module: [MODUL_1, MODUL_2, MODUL_3, MODUL_4, MODUL_5, MODUL_6, MODUL_7, MODUL_8],
  projekte: PROJEKTE,
};

/** Alle Übungsdatensätze. */
export const UEBUNGSDATEN: readonly UebungsDatensatz[] = [HANDWERK];

/** Zahlen für die Startseite. Aus dem Lehrplan gerechnet, nicht gepflegt. */
export function inhaltsZahlen(): {
  lektionen: number;
  aufgaben: number;
  konzepte: number;
  projekte: number;
} {
  const lektionen = LEHRPLAN.module.flatMap((modul) => modul.lektionen);
  return {
    lektionen: lektionen.length,
    aufgaben: lektionen.reduce((summe, lektion) => summe + lektion.aufgaben.length, 0),
    konzepte: LEHRPLAN.konzepte.length,
    projekte: LEHRPLAN.projekte.length,
  };
}
