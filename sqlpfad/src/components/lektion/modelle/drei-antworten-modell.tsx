'use client';

import { useState } from 'react';
import { ModellKarte, Wahl } from '@/components/lernbuehne/modell-karte';
import {
  STADT_BEDINGUNGEN,
  STAEDTE,
  antwort,
  antwortUrteil,
  type StadtBedingung,
} from '@/domain/lektion/modelle';
import { ModellTabelle, Null } from './modell-tabelle';

export function DreiAntwortenModell(): React.ReactElement {
  const [bedingung, setBedingung] = useState<StadtBedingung>("Stadt = 'Mannheim'");
  return (
    <ModellKarte
      titel="Probier es aus: Wahr, falsch oder unbekannt?"
      auftrag="Wechsle die Bedingung. WHERE behält nur Zeilen, bei denen die Antwort wahr ist."
      bedienung={
        <Wahl
          name="WHERE"
          code
          moeglichkeiten={STADT_BEDINGUNGEN.map((wert) => ({ wert, text: wert }))}
          wert={bedingung}
          onWert={setBedingung}
        />
      }
      urteil={antwortUrteil(bedingung)}
    >
      <ModellTabelle
        titel="Antwort je Zeile"
        spalten={['Name', 'Stadt', 'Antwort', 'Zeile']}
        zeilen={STAEDTE.map(({ name, stadt }) => {
          const wert = antwort(bedingung, stadt);
          return {
            schluessel: name,
            an: wert === 'wahr',
            zellen: [
              name,
              stadt ?? <Null key="stadt" />,
              <strong key="antwort">{wert}</strong>,
              wert === 'wahr' ? 'bleibt' : 'fällt heraus',
            ],
          };
        })}
      />
    </ModellKarte>
  );
}
