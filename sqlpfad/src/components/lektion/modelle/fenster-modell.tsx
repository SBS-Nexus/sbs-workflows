'use client';

import { useState } from 'react';
import { ModellKarte, Regler, Wahl } from '@/components/lernbuehne/modell-karte';
import {
  BETRAEGE,
  fensterGroesse,
  fensterSumme,
  fensterUrteil,
  type Fensterart,
} from '@/domain/lektion/modelle';
import { ModellTabelle } from './modell-tabelle';

const ARTEN: readonly Fensterart[] = ['OVER (ORDER BY PositionId)', 'OVER ()'];

export function FensterModell(): React.ReactElement {
  const [art, setArt] = useState<Fensterart>('OVER (ORDER BY PositionId)');
  const [nummer, setNummer] = useState(3);
  const groesse = fensterGroesse(art, nummer);
  return (
    <ModellKarte
      titel="Probier es aus: Wie weit reicht das Fenster?"
      auftrag="Wähle eine Zeile und sieh nach, welche Zeilen ihre Summe mitzählt."
      bedienung={
        <>
          <Wahl
            name="SUM(Betrag) mit"
            code
            moeglichkeiten={ARTEN.map((wert) => ({ wert, text: wert }))}
            wert={art}
            onWert={setArt}
          />
          <Regler
            name="Zeile"
            anzeige={String(nummer)}
            min={1}
            max={BETRAEGE.length}
            wert={nummer}
            onWert={setNummer}
          />
        </>
      }
      urteil={fensterUrteil(art, nummer)}
    >
      <ModellTabelle
        titel="Beträge und ihre Summe"
        spalten={['PositionId', 'Betrag', 'Summe', 'Fenster']}
        zeilen={BETRAEGE.map((betrag, i) => ({
          schluessel: String(i),
          an: i < groesse,
          zellen: [
            i + 1,
            betrag,
            i + 1 === nummer ? (
              <strong key="summe">{fensterSumme(art, nummer)}</strong>
            ) : (
              <span key="summe">{fensterSumme(art, i + 1)}</span>
            ),
            i + 1 === nummer ? 'diese Zeile' : i < groesse ? 'zählt mit' : 'außerhalb',
          ],
        }))}
      />
    </ModellKarte>
  );
}
