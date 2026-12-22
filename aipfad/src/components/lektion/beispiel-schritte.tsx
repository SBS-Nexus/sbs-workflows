'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/primitives';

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
export function BeispielSchritte({
  schritte,
  ergebnis,
  offen = false,
}: {
  schritte: readonly { step: number; text: string }[];
  ergebnis: string;
  offen?: boolean;
}): React.ReactElement {
  const gesamt = schritte.length;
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
  }

  return (
    <div>
      <ol ref={liste} aria-live="polite" className="space-y-3">
        {schritte.slice(0, gezeigt).map((schritt, i) => (
          <li
            key={schritt.step}
            tabIndex={-1}
            className="aufdecken flex gap-4 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-4"
          >
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--akzent-weich)] font-mono text-sm font-semibold text-[var(--akzent)]"
            >
              {i + 1}
            </span>
            <span className="min-w-0 self-center whitespace-pre-line [overflow-wrap:anywhere]">
              {schritt.text}
            </span>
          </li>
        ))}
      </ol>

      {fertig ? (
        <div className="aufdecken mt-4 rounded-[var(--radius-lg)] border-2 border-[var(--akzent)] bg-[var(--akzent-weich)] p-5">
          <p className="flex items-center gap-2 font-semibold text-[var(--akzent)]">
            <Icon name="flag" size={18} />
            Ergebnis
          </p>
          <p className="mt-1.5 whitespace-pre-line">{ergebnis}</p>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <Button onClick={() => zeige(gezeigt + 1)}>Nächsten Schritt zeigen</Button>
          <Button variant="ghost" onClick={() => zeige(gesamt)}>
            Alles zeigen
          </Button>
          <p className="text-sm text-[var(--fg-muted)]">
            {gezeigt} von {gesamt} gezeigt
          </p>
        </div>
      )}
    </div>
  );
}
