'use client';

import { useState, type ReactNode } from 'react';
import { AuftragsZettel, Haekchen } from '@/components/lernbuehne/auftrags-zettel';
import type { BetriebsPerson } from '@/lib/betrieb';

const ZIEL_TITEL = 'Fertig ist es, wenn';

/**
 * Der Zettel eines Projekts, mit den Abnahmekriterien zum Abhaken.
 *
 * Anders als bei einer Aufgabe prüft hier niemand mit. Die Häkchen setzt die
 * lernende Person für sich, und sie werden bewusst **nicht** gespeichert: Ein
 * gespeichertes Häkchen sähe wie eine bestandene Abnahme aus, obwohl es nur
 * eine Behauptung wäre. Erst wer das Projekt als fertig markiert, bekommt den
 * Stempel, und mit ihm sind alle Kriterien abgehakt.
 */
export function ProjektZettel({
  von,
  nachricht,
  abnahme,
  abgegeben,
}: {
  von: BetriebsPerson;
  nachricht: ReactNode;
  abnahme: readonly string[];
  abgegeben: boolean;
}): React.ReactElement {
  const [abgehakt, setAbgehakt] = useState<ReadonlySet<number>>(new Set());

  if (abgegeben) {
    return (
      <AuftragsZettel
        von={von}
        nachricht={nachricht}
        zielTitel={ZIEL_TITEL}
        ziele={abnahme.map((text) => ({ text, erledigt: true }))}
        erledigt
      />
    );
  }

  function wechsle(index: number): void {
    const neu = new Set(abgehakt);
    if (!neu.delete(index)) neu.add(index);
    setAbgehakt(neu);
  }

  return (
    <AuftragsZettel von={von} nachricht={nachricht} erledigt={false}>
      <div role="group" aria-labelledby="abnahme" className="lp-stage-slip-goals">
        <h3 id="abnahme" className="lp-stage-slip-goals-title">
          {ZIEL_TITEL}
        </h3>
        <ul>
          {abnahme.map((kriterium, index) => (
            <li key={kriterium}>
              <label className="lp-stage-goal">
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={abgehakt.has(index)}
                  onChange={() => wechsle(index)}
                />
                <Haekchen gesetzt={abgehakt.has(index)} />
                <span className="min-w-0">{kriterium}</span>
              </label>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Die Häkchen setzt du für dich. Sie werden weder gespeichert noch geprüft.
        </p>
      </div>
    </AuftragsZettel>
  );
}
