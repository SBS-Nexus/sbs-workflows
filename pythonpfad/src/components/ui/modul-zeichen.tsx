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
 * Modulzeichen von PythonPfad: ein kleines Bild je Modul.
 *
 * Kreis, Block und Linie auf einem 48er-Raster, zwei Töne einer Farbe, wie in
 * AIPfad und SQLPfad. Rahmen, Größen und die drei Zustände kommen aus dem
 * gemeinsamen Vertrag, hier stehen nur die Bilder.
 */
export const MODUL_ZEICHEN: Readonly<Record<string, ReactNode>> = {
  // Bildschirm auf seinem Fuß
  'digitale-grundlagen': (
    <>
      <rect x="7" y="9" width="34" height="23" rx="6" style={LEICHT} />
      <path d="M24 32v7M16 39h16" {...STRICH} />
      <circle cx="24" cy="20.5" r="5" />
    </>
  ),
  // Eingabeaufforderung mit der ersten Ausgabe
  'erste-python-schritte': (
    <>
      <path d="m11 14 9 8-9 8" {...STRICH} />
      <rect x="25" y="16" width="14" height="5" rx="2.5" style={LEICHT} />
      <rect x="25" y="25" width="9" height="5" rx="2.5" style={LEICHT} />
      <rect x="11" y="35" width="28" height="4" rx="2" />
    </>
  ),
  // Ein Weg, zwei Ausgänge
  entscheidungen: (
    <>
      <path d="M24 39V27c0-7-11-5-11-13" {...STRICH} />
      <path d="M24 27c0-7 11-5 11-13" {...STRICH} style={LEICHT} />
      <circle cx="13" cy="12" r="5" />
      <circle cx="35" cy="12" r="5" style={LEICHT} />
    </>
  ),
  // Runde um einen Kern
  schleifen: (
    <>
      <path d="M36.5 18.5A14 14 0 1 0 38 25" {...STRICH} style={LEICHT} />
      <path d="M37.5 9.5v9.5H28" {...STRICH} />
      <circle cx="24" cy="24" r="4.5" />
    </>
  ),
  // Drei Plätze in fester Reihenfolge
  'listen-und-tupel': (
    <>
      <rect x="8" y="9" width="8" height="8" rx="2.5" />
      <rect x="20" y="9" width="20" height="8" rx="2.5" style={LEICHT} />
      <rect x="8" y="20" width="8" height="8" rx="2.5" />
      <rect x="20" y="20" width="14" height="8" rx="2.5" style={LEICHT} />
      <rect x="8" y="31" width="8" height="8" rx="2.5" />
      <rect x="20" y="31" width="17" height="8" rx="2.5" style={LEICHT} />
    </>
  ),
  // Schlüssel führt zum Wert
  'woerterbuecher-und-mengen': (
    <>
      <path d="M17 16h9M17 32h9" {...STRICH} style={LEICHT} />
      <circle cx="13" cy="16" r="5" />
      <circle cx="13" cy="32" r="5" />
      <rect x="28" y="10.5" width="12" height="11" rx="3.5" />
      <rect x="28" y="26.5" width="12" height="11" rx="3.5" />
    </>
  ),
  // Etwas geht hinein, etwas kommt heraus
  funktionen: (
    <>
      <rect x="15" y="13" width="18" height="22" rx="5" style={LEICHT} />
      <path d="M6 24h13M29 24h12M36.5 19l5 5-5 5" {...STRICH} />
    </>
  ),
  // Eine Zeile unter der Lupe
  'fehler-finden-und-behandeln': (
    <>
      <rect x="8" y="10" width="26" height="5" rx="2.5" style={LEICHT} />
      <rect x="8" y="20" width="9" height="5" rx="2.5" style={LEICHT} />
      <rect x="8" y="30" width="9" height="5" rx="2.5" style={LEICHT} />
      <circle cx="28" cy="26" r="7.5" {...STRICH} />
      <path d="m33.5 31.5 6 6" {...STRICH} />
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
