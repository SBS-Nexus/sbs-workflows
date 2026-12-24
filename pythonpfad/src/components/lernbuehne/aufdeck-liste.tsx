'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { buttonAttributes } from '@/lib/learning-components';

/**
 * Durchgearbeitetes Beispiel, Schritt für Schritt.
 *
 * Alles auf einmal zu zeigen macht aus einem Beispiel einen Text. Hier kommt
 * ein Schritt nach dem anderen, im eigenen Tempo: Man kann vor jedem kurz
 * überlegen, was als Nächstes passiert. Wer nachschlägt, deckt mit einem Tipp
 * alles auf; wer schon einmal hier war, findet alles offen vor.
 *
 * Neue Schritte meldet die Liste selbst (`aria-live`). Verschwindet der Knopf,
 * geht der Fokus auf das zuletzt Aufgedeckte und nicht verloren.
 */
export function AufdeckListe({
  eintraege,
  ergebnis,
  offen = false,
  marke,
  beiStand,
}: {
  eintraege: readonly ReactNode[];
  /** Steht unter der Liste, sobald alles aufgedeckt ist. */
  ergebnis: ReactNode;
  offen?: boolean;
  /** Beschriftung der runden Marke; ohne Angabe die laufende Nummer. */
  marke?: (index: number) => ReactNode;
  /** Wie viele Einträge gerade zu sehen sind, etwa um eine Codezeile zu zeigen. */
  beiStand?: (gezeigt: number) => void;
}): React.ReactElement {
  const gesamt = eintraege.length;
  const [gezeigt, setGezeigt] = useState(offen ? gesamt : 1);
  /** Ab welchem Eintrag zuletzt aufgedeckt wurde; `null`: noch nichts. */
  const [fokusAb, setFokusAb] = useState<number | null>(null);
  const liste = useRef<HTMLOListElement>(null);
  const fertig = gezeigt >= gesamt;

  useEffect(() => {
    if (fokusAb === null || !fertig) return;
    liste.current?.querySelectorAll<HTMLElement>(':scope > li')[fokusAb]?.focus();
  }, [fokusAb, fertig]);

  function zeige(bis: number): void {
    setFokusAb(gezeigt);
    setGezeigt(bis);
    beiStand?.(bis);
  }

  return (
    <div className="lp-stage">
      <ol ref={liste} aria-live="polite" className="grid gap-3">
        {eintraege.slice(0, gezeigt).map((eintrag, i) => (
          <li key={i} tabIndex={-1} className="lp-stage-reveal lp-stage-panel lp-stage-reveal-item">
            <span aria-hidden="true" className="lp-stage-number">
              {marke ? marke(i) : i + 1}
            </span>
            <span className="min-w-0 self-center whitespace-pre-line [overflow-wrap:anywhere]">
              {eintrag}
            </span>
          </li>
        ))}
      </ol>

      {fertig ? (
        <div className="lp-stage-reveal lp-stage-result">{ergebnis}</div>
      ) : (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <Knopf betont beiKlick={() => zeige(gezeigt + 1)}>
            Nächsten Schritt zeigen
          </Knopf>
          <Knopf beiKlick={() => zeige(gesamt)}>Alles zeigen</Knopf>
          <p className="lp-stage-fold-meta">
            {gezeigt} von {gesamt} gezeigt
          </p>
        </div>
      )}
    </div>
  );
}

/** Knopf des Komponentenvertrags; die Apps verpacken ihn verschieden. */
function Knopf({
  betont = false,
  beiKlick,
  children,
}: {
  betont?: boolean;
  beiKlick: () => void;
  children: ReactNode;
}): React.ReactElement {
  return (
    <button type="button" onClick={beiKlick} {...buttonAttributes(betont ? 'primary' : 'ghost')}>
      {children}
    </button>
  );
}
