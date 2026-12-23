import type { CSSProperties, ReactNode } from 'react';
import type { LernZustand } from '@/lib/learning-stage';

/**
 * Rahmen eines Modulzeichens: abgerundetes Quadrat, 48er-Raster, drei
 * Zustände. Die Zeichnung selbst bringt jede App mit.
 *
 * Kreis, Block und Linie, zwei Töne einer Farbe: Das hält die Zeichen aller
 * drei Pfade als Familie zusammen. Selbst gezeichnet, ohne Bilddatei.
 *
 *  - `offen`: gestrichelter Rand, keine Fläche
 *  - `begonnen`: helle Fläche, durchgezogener Rand
 *  - `fertig`: volle Fläche
 *
 * Das Zeichen ist immer Beiwerk zu einem Namen, der danebensteht, und deshalb
 * für Hilfstechnik unsichtbar. Der Zustand muss an der Aufrufstelle zusätzlich
 * als Text stehen.
 */

/** Zweiter Ton: dieselbe Farbe, deutlich leichter. */
export const ZEICHEN_LEICHT = { opacity: 0.42 } as const;

export const ZEICHEN_STRICH = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export type ZeichenGroesse = 'sm' | 'md' | 'lg';

export function ZeichenRahmen({
  stil,
  zustand = 'fertig',
  groesse = 'md',
  className,
  children,
}: {
  stil?: Record<string, string>;
  zustand?: LernZustand;
  groesse?: ZeichenGroesse;
  className?: string;
  /** Zeichnung auf einem Raster von 48 × 48. */
  children: ReactNode;
}): React.ReactElement {
  return (
    <span
      aria-hidden="true"
      data-zustand={zustand}
      data-groesse={groesse}
      style={stil as CSSProperties | undefined}
      className={className ? `lp-stage lp-stage-sign ${className}` : 'lp-stage lp-stage-sign'}
    >
      <svg viewBox="0 0 48 48" fill="currentColor" focusable="false">
        {children}
      </svg>
    </span>
  );
}

/** Für ein Modul, dem noch niemand ein Zeichen gegeben hat. */
export const ZEICHEN_ERSATZ: ReactNode = (
  <>
    <rect x="9" y="9" width="30" height="30" rx="8" style={ZEICHEN_LEICHT} />
    <circle cx="24" cy="24" r="6" />
  </>
);
