import type { ReactNode } from 'react';
import {
  ZEICHEN_ERSATZ,
  ZEICHEN_LEICHT as LEICHT,
  ZEICHEN_STRICH as STRICH,
  ZeichenRahmen,
  type ZeichenGroesse,
} from '@/components/lernbuehne/zeichen-rahmen';
import { moduleTheme, themeStyle } from '@/domain/design/module-theme';
import type { LernZustand } from '@/lib/learning-stage';

/**
 * Modulzeichen von SQLPfad: ein kleines Bild je Modul.
 *
 * Kreis, Block und Linie auf einem 48er-Raster, zwei Töne einer Farbe, wie in
 * AIPfad und PythonPfad. Rahmen, Größen und die drei Zustände kommen aus dem
 * gemeinsamen Vertrag, hier stehen nur die Bilder.
 */
export const MODUL_ZEICHEN: Readonly<Record<string, ReactNode>> = {
  // Eine Tabelle: Kopfzeile und Zellen
  'modul-tabellen-und-daten': (
    <>
      <rect x="8" y="9" width="32" height="8" rx="3" />
      <rect x="8" y="20" width="14.5" height="8" rx="2.5" style={LEICHT} />
      <rect x="25.5" y="20" width="14.5" height="8" rx="2.5" style={LEICHT} />
      <rect x="8" y="31" width="14.5" height="8" rx="2.5" style={LEICHT} />
      <rect x="25.5" y="31" width="14.5" height="8" rx="2.5" style={LEICHT} />
    </>
  ),
  // Ein Trichter: Viele Zeilen hinein, wenige heraus
  'modul-abfragen': (
    <>
      <rect x="7" y="9" width="34" height="6" rx="3" style={LEICHT} />
      <path d="M11 20h26L28 31v8l-8-4v-4L11 20Z" />
    </>
  ),
  // Zwei Mengen, die sich überschneiden
  'modul-verbinden-und-gruppieren': (
    <>
      <circle cx="18" cy="24" r="11" style={LEICHT} />
      <circle cx="30" cy="24" r="11" style={LEICHT} />
      <path d="M24 14.8a11 11 0 0 1 0 18.4 11 11 0 0 1 0-18.4Z" />
    </>
  ),
  // Ein Stift über einer Zeile
  'modul-aendern-und-struktur': (
    <>
      <rect x="8" y="33" width="32" height="6" rx="3" style={LEICHT} />
      <path d="M17 28.5 18.5 22 32 8.5l5 5L23.5 27Z" />
    </>
  ),
  // Aus zwei Werten wird ein dritter
  'modul-ausdruecke-und-funktionen': (
    <>
      <rect x="7" y="9" width="12" height="12" rx="3.5" style={LEICHT} />
      <rect x="29" y="9" width="12" height="12" rx="3.5" style={LEICHT} />
      <path d="M24 11.5v7M20.5 15h7" {...STRICH} strokeWidth={2.5} />
      <rect x="12" y="28" width="24" height="11" rx="4" />
    </>
  ),
  // Eine Abfrage in einer Abfrage
  'modul-unterabfragen-und-ctes': (
    <>
      <rect x="7" y="8" width="34" height="32" rx="7" style={LEICHT} />
      <rect x="14" y="16" width="20" height="17" rx="4.5" />
    </>
  ),
  // Balken, über die ein Fenster gleitet
  'modul-auswertungen-mit-fenstern': (
    <>
      <rect x="8" y="26" width="6" height="13" rx="2" style={LEICHT} />
      <rect x="17" y="20" width="6" height="19" rx="2" />
      <rect x="26" y="15" width="6" height="24" rx="2" />
      <rect x="35" y="23" width="6" height="16" rx="2" style={LEICHT} />
      <rect x="14" y="8" width="21" height="33" rx="4" {...STRICH} strokeWidth={2.5} />
    </>
  ),
  // Drei Tabellen und ihre Beziehungen
  'modul-datenmodell-und-leistung': (
    <>
      <path d="M24 19v6M24 25H14v5M24 25h10v5" {...STRICH} />
      <rect x="16" y="8" width="16" height="11" rx="3.5" />
      <rect x="7" y="29" width="14" height="11" rx="3.5" style={LEICHT} />
      <rect x="27" y="29" width="14" height="11" rx="3.5" style={LEICHT} />
    </>
  ),
};

export function ModulZeichen({
  modul,
  order,
  zustand,
  groesse,
  className,
}: {
  modul: string;
  /** Reihenfolge des Moduls im Kurs; bestimmt die Farbe. */
  order: number;
  zustand?: LernZustand;
  groesse?: ZeichenGroesse;
  className?: string;
}): ReactNode {
  return (
    <ZeichenRahmen
      stil={themeStyle(moduleTheme(order))}
      zustand={zustand}
      groesse={groesse}
      className={className}
    >
      {MODUL_ZEICHEN[modul] ?? ZEICHEN_ERSATZ}
    </ZeichenRahmen>
  );
}
