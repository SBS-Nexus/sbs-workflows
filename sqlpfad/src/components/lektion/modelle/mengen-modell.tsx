'use client';

import { useState } from 'react';
import { ModellKarte, Regler, Wahl } from '@/components/lernbuehne/modell-karte';
import {
  ERGEBNIS_B,
  MENGEN_OPERATIONEN,
  ergebnisA,
  kombiniere,
  mengenUrteil,
  type MengenOperation,
} from '@/domain/lektion/modelle';

function Zeilen({ titel, zeilen, an }: { titel: string; zeilen: readonly string[]; an?: true }) {
  return (
    <div className="min-w-0">
      <h3 className="text-sm font-semibold">{titel}</h3>
      <ul className="mt-1.5 grid gap-1.5">
        {zeilen.map((zeile, i) => (
          <li key={i} className="lp-stage-tile hyphens-auto break-words" data-an={an}>
            {zeile}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MengenModell(): React.ReactElement {
  const [operation, setOperation] = useState<MengenOperation>('UNION');
  const [wieOft, setWieOft] = useState(2);
  return (
    <ModellKarte
      titel="Probier es aus: Welche Zeilen kommen heraus?"
      auftrag="A und B sind die Positionen zweier Aufträge. Wechsle die Operation und lass Kleinmaterial mehrfach vorkommen."
      bedienung={
        <>
          <Wahl
            name="Zwischen A und B steht"
            code
            moeglichkeiten={MENGEN_OPERATIONEN.map((wert) => ({ wert, text: wert }))}
            wert={operation}
            onWert={setOperation}
          />
          <Regler
            name="Kleinmaterial in A"
            anzeige={`${wieOft}-mal`}
            min={1}
            max={3}
            wert={wieOft}
            onWert={setWieOft}
          />
        </>
      }
      urteil={mengenUrteil(operation, wieOft)}
      hinweis="Ohne ORDER BY ist die Reihenfolge der Zeilen nicht festgelegt."
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Zeilen titel="A" zeilen={ergebnisA(wieOft)} />
        <Zeilen titel="B" zeilen={ERGEBNIS_B} />
        <div className="col-span-2 sm:col-span-1">
          <Zeilen titel="Ergebnis" zeilen={kombiniere(operation, wieOft)} an />
        </div>
      </div>
    </ModellKarte>
  );
}
