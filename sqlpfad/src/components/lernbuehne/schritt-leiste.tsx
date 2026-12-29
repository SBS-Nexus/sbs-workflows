import Link from 'next/link';
import type { MouseEvent } from 'react';
import { schrittAnsage, schrittStand, type LernSchritt } from '@/lib/learning-stage';
import { BuehnenSymbol } from './buehnen-symbole';

/**
 * Schrittleiste einer Lektion oder eines Auftrags: Jeder Schritt hat einen Namen und ist
 * antippbar. Ein Balken sagt nur, wie weit man ist, nicht, was kommt, und
 * führt nirgendwohin.
 *
 * Immer echte Verweise. Eine App, die alle Schritte schon geladen hat, gibt
 * `beiWechsel` mit; ein normaler Klick wechselt dann ohne Neuladen, während
 * „in neuem Tab öffnen“ weiter funktioniert.
 */
export function SchrittLeiste({
  schritte,
  aktuell,
  adresse,
  beiWechsel,
  name = 'Schritte dieser Lektion',
}: {
  schritte: readonly LernSchritt[];
  /** Laufende Nummer des aktuellen Schritts, beginnend bei 1. */
  aktuell: number;
  adresse: (schritt: number) => string;
  beiWechsel?: (schritt: number) => void;
  /** Name der Leiste für Hilfstechnik, wenn es keine Lektion ist. */
  name?: string;
}): React.ReactElement {
  return (
    <nav aria-label={name} className="lp-stage">
      <ol className="lp-stage-steps">
        {schritte.map((schritt, i) => {
          const nummer = i + 1;
          const stand = schrittStand(schritt, nummer, aktuell);
          return (
            <li key={schritt.name} data-stand={stand} className="lp-stage-step">
              <Link
                href={adresse(nummer)}
                // Vorabladen würde jeden Schritt auf dem Server zeichnen und
                // als „zuletzt geöffnet“ merken.
                prefetch={false}
                onClick={beiWechsel ? schrittKlick(nummer, beiWechsel) : undefined}
                aria-current={stand === 'hier' ? 'step' : undefined}
                aria-label={schrittAnsage(schritt, nummer, aktuell)}
                className="lp-stage-step-link"
              >
                <span className="lp-stage-dot">
                  {schritt.bestanden ? (
                    <BuehnenSymbol name="haken" strich={2.5} />
                  ) : schritt.art === 'aufgabe' ? (
                    schritt.nummer
                  ) : (
                    <BuehnenSymbol name={schritt.art} groesse={17} />
                  )}
                </span>
                <span className="lp-stage-step-name">{schritt.name}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Fängt nur den einfachen Klick ab; alles andere bleibt Sache des Browsers. */
export function schrittKlick(
  schritt: number,
  beiWechsel: (schritt: number) => void,
): (ereignis: MouseEvent<HTMLAnchorElement>) => void {
  return (ereignis) => {
    if (
      ereignis.button !== 0 ||
      ereignis.metaKey ||
      ereignis.ctrlKey ||
      ereignis.shiftKey ||
      ereignis.altKey
    ) {
      return;
    }
    ereignis.preventDefault();
    beiWechsel(schritt);
  };
}
