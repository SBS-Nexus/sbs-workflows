'use client';

import { useState } from 'react';
import { ModellKarte, ProgrammZeilen, Regler, Wahl } from '@/components/lernbuehne/modell-karte';
import { automatUrteil, bruttoText, type Ende } from '@/domain/lektion/modelle';

export function AutomatModell(): React.ReactElement {
  const [netto, setNetto] = useState(100);
  const [ende, setEnde] = useState<Ende>('return');
  const wert = bruttoText(netto);
  const zurueck = ende === 'return';
  return (
    <ModellKarte
      titel="Probier es aus: Display oder Ausgabefach?"
      auftrag="Wirf einen Nettopreis ein und tausche die letzte Zeile der Funktion."
      bedienung={
        <>
          <Regler
            name="Einwurf"
            anzeige={`netto = ${netto}`}
            min={10}
            max={100}
            schritt={10}
            wert={netto}
            onWert={setNetto}
          />
          <Wahl
            name="Letzte Zeile"
            code
            moeglichkeiten={[
              { wert: 'return', text: 'return' },
              { wert: 'print', text: 'print()' },
            ]}
            wert={ende}
            onWert={setEnde}
          />
        </>
      }
      urteil={automatUrteil(netto, ende)}
    >
      <ProgrammZeilen
        label="Funktion und Aufruf"
        zeilen={[
          { code: 'def brutto(netto):' },
          {
            code: zurueck ? 'return round(netto * 1.19, 2)' : 'print(round(netto * 1.19, 2))',
            tiefe: 1,
            stand: 'an',
          },
          { code: `preis = brutto(${netto})` },
        ]}
      />
      <dl className="mt-3 grid gap-2 min-[26rem]:grid-cols-3">
        {[
          { name: 'Display', inhalt: zurueck ? 'aus' : wert, an: !zurueck },
          { name: 'Ausgabefach', inhalt: zurueck ? wert : 'leer', an: zurueck },
          { name: 'preis', inhalt: zurueck ? wert : 'None', an: zurueck },
        ].map((stelle) => (
          <div
            key={stelle.name}
            className="lp-stage-tile flex items-baseline justify-between min-[26rem]:block"
            data-an={stelle.an}
          >
            <dt>{stelle.name}</dt>
            <dd className="font-mono text-lg font-bold">{stelle.inhalt}</dd>
          </div>
        ))}
      </dl>
    </ModellKarte>
  );
}
