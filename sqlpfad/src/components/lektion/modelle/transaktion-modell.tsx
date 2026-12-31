'use client';

import { useState } from 'react';
import { ModellKarte } from '@/components/lernbuehne/modell-karte';
import { Button } from '@/components/ui/primitives';
import { TRANSAKTION_START, fuehreAus, type Anweisung } from '@/domain/lektion/modelle';

const KNOEPFE: readonly { anweisung: Anweisung; text: string }[] = [
  { anweisung: 'BEGIN', text: 'BEGIN' },
  { anweisung: 'UPDATE', text: 'UPDATE' },
  { anweisung: 'COMMIT', text: 'COMMIT' },
  { anweisung: 'ROLLBACK', text: 'ROLLBACK' },
];

export function TransaktionModell(): React.ReactElement {
  const [stand, setStand] = useState(TRANSAKTION_START);
  return (
    <ModellKarte
      titel="Probier es aus: Ab wann gilt es für alle?"
      auftrag="Das UPDATE teilt Auftrag 5 Tobias Renner zu. Führ es mit und ohne Klammer aus."
      bedienung={
        <div role="group" aria-label="Anweisungen" className="flex flex-wrap gap-2">
          {KNOEPFE.map(({ anweisung, text }) => (
            <Button
              key={anweisung}
              type="button"
              variant="secondary"
              onClick={() => setStand(fuehreAus(stand, anweisung))}
            >
              <span className="font-mono">{text}</span>
            </Button>
          ))}
          <Button type="button" variant="ghost" onClick={() => setStand(TRANSAKTION_START)}>
            Von vorn
          </Button>
        </div>
      }
      urteil={stand.meldung}
    >
      <dl className="grid gap-2 sm:grid-cols-3">
        <div className="lp-stage-tile" data-an={stand.offen}>
          <dt>Transaktion</dt>
          <dd className="text-lg font-bold">{stand.offen ? 'offen' : 'keine offen'}</dd>
        </div>
        <div className="lp-stage-tile">
          <dt>Du siehst</dt>
          <dd className="text-lg font-bold">{stand.eigene}</dd>
        </div>
        <div className="lp-stage-tile" data-an={stand.eigene === stand.gespeichert}>
          <dt>Fest gespeichert</dt>
          <dd className="text-lg font-bold">{stand.gespeichert}</dd>
        </div>
      </dl>
    </ModellKarte>
  );
}
