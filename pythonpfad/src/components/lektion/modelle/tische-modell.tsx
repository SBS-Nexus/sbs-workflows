'use client';

import { useState } from 'react';
import { ModellKarte, Regler } from '@/components/lernbuehne/modell-karte';
import { tischUrteil, tischplan } from '@/domain/lektion/modelle';

export function TischeModell(): React.ReactElement {
  const [personen, setPersonen] = useState(17);
  const [plaetze, setPlaetze] = useState(6);
  const { volle, rest } = tischplan(personen, plaetze);
  const tische = Array.from({ length: volle + (rest > 0 ? 1 : 0) }, (_, i) =>
    i < volle ? plaetze : rest,
  );
  return (
    <ModellKarte
      titel="Probier es aus: Wie viele Tische werden voll?"
      auftrag="Zieh an beiden Reglern. Wann bleibt niemand übrig?"
      bedienung={
        <>
          <Regler
            name="Personen"
            anzeige={String(personen)}
            min={1}
            max={24}
            wert={personen}
            onWert={setPersonen}
          />
          <Regler
            name="Plätze je Tisch"
            anzeige={String(plaetze)}
            min={2}
            max={8}
            wert={plaetze}
            onWert={setPlaetze}
          />
        </>
      }
      urteil={tischUrteil(personen, plaetze)}
    >
      <dl className="grid grid-cols-2 gap-3">
        <div className="lp-stage-tile">
          <dt className="font-mono">{`${personen} // ${plaetze}`}</dt>
          <dd>
            <span className="text-xl font-bold tabular-nums">{volle}</span>{' '}
            {volle === 1 ? 'voller Tisch' : 'volle Tische'}
          </dd>
        </div>
        <div className="lp-stage-tile">
          <dt className="font-mono">{`${personen} % ${plaetze}`}</dt>
          <dd>
            <span className="text-xl font-bold tabular-nums">{rest}</span>{' '}
            {rest === 1 ? 'bleibt übrig' : 'bleiben übrig'}
          </dd>
        </div>
      </dl>
      {/* Zwölf Tische passen immer: höchstens 24 Personen, mindestens zwei Plätze. */}
      <div aria-hidden="true" className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {tische.map((besetzt, i) => (
          <div
            key={i}
            className="lp-stage-tile flex flex-wrap content-start gap-1"
            data-an={besetzt === plaetze}
          >
            {Array.from({ length: plaetze }, (_, platz) => (
              <span
                key={platz}
                className={
                  platz < besetzt
                    ? 'size-3 rounded-full bg-[var(--akzent)]'
                    : 'size-3 rounded-full border-2 border-[var(--border-strong)]'
                }
              />
            ))}
          </div>
        ))}
      </div>
    </ModellKarte>
  );
}
