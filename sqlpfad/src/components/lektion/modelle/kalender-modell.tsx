'use client';

import { useState } from 'react';
import { ModellKarte, Regler } from '@/components/lernbuehne/modell-karte';
import { KALENDERTAGE, datumUrteil, datumsabstand } from '@/domain/lektion/modelle';

const inWorten = (datum: string): string => {
  const [jahr, monat, tag] = datum.split('-');
  return `${tag}.${monat}.${jahr}`;
};

export function KalenderModell(): React.ReactElement {
  const [von, setVon] = useState(6);
  const [bis, setBis] = useState(7);
  const anfang = KALENDERTAGE[von]!;
  const ende = KALENDERTAGE[bis]!;
  const { tage, monate, jahre } = datumsabstand(anfang, ende);
  return (
    <ModellKarte
      titel="Probier es aus: Wie viele Grenzen liegen dazwischen?"
      auftrag="Schieb Anfang und Ende über den Jahreswechsel. Wann springt der Monat?"
      bedienung={
        <>
          <Regler
            name="Anfang"
            anzeige={inWorten(anfang)}
            min={0}
            max={KALENDERTAGE.length - 1}
            wert={von}
            onWert={setVon}
          />
          <Regler
            name="Ende"
            anzeige={inWorten(ende)}
            min={0}
            max={KALENDERTAGE.length - 1}
            wert={bis}
            onWert={setBis}
          />
        </>
      }
      urteil={datumUrteil(anfang, ende)}
    >
      {/* Reine Zeichnung: Beide Daten stehen an den Reglern, die Zahlen darunter. */}
      <div aria-hidden="true" className="flex gap-0.5 text-center text-xs tabular-nums sm:gap-1">
        {KALENDERTAGE.map((datum, i) => {
          const dazwischen = i >= Math.min(von, bis) && i <= Math.max(von, bis);
          return (
            <span
              key={datum}
              className={
                datum.endsWith('01-01')
                  ? 'min-w-0 flex-1 border-l-4 border-[var(--text)] pl-0.5'
                  : 'min-w-0 flex-1'
              }
            >
              <span
                className={
                  dazwischen
                    ? 'block h-6 rounded-sm bg-[var(--lp-stage-area)]'
                    : 'block h-6 rounded-sm border border-[var(--border-strong)]'
                }
              />
              {Number(datum.slice(8))}
            </span>
          );
        })}
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        {[
          { einheit: 'day', wert: tage },
          { einheit: 'month', wert: monate },
          { einheit: 'year', wert: jahre },
        ].map(({ einheit, wert }) => (
          <div key={einheit} className="lp-stage-tile !px-2">
            <dt className="font-mono text-xs sm:text-sm">{einheit}</dt>
            <dd className="text-xl font-bold tabular-nums">{String(wert).replace('-', '−')}</dd>
          </div>
        ))}
      </dl>
    </ModellKarte>
  );
}
