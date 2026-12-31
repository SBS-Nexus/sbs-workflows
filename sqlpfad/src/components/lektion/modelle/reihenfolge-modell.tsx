'use client';

import { useState } from 'react';
import { ModellKarte, ProgrammZeilen, Regler } from '@/components/lernbuehne/modell-karte';
import {
  ABFRAGE_SCHRITTE,
  ABFRAGE_ZEILEN,
  reihenfolgeUrteil,
  zwischenstand,
} from '@/domain/lektion/modelle';
import { ModellTabelle } from './modell-tabelle';

export function ReihenfolgeModell(): React.ReactElement {
  const [schritt, setSchritt] = useState(1);
  const { spalten, zeilen } = zwischenstand(schritt);
  return (
    <ModellKarte
      titel="Probier es aus: Was passiert zuerst?"
      auftrag="Zieh den Regler Schritt für Schritt weiter und schau, was aus der Tabelle wird."
      bedienung={
        <Regler
          name="Schritt"
          anzeige={`${schritt} von 4: ${ABFRAGE_SCHRITTE[schritt - 1]}`}
          min={1}
          max={4}
          wert={schritt}
          onWert={setSchritt}
        />
      }
      urteil={reihenfolgeUrteil(schritt)}
    >
      <ProgrammZeilen
        label="Die Abfrage, wie man sie schreibt"
        zeilen={ABFRAGE_ZEILEN.map((zeile) => ({
          code: zeile.code,
          notiz:
            zeile.schritt === schritt
              ? `Schritt ${zeile.schritt}, jetzt`
              : zeile.schritt < schritt
                ? `Schritt ${zeile.schritt}, erledigt`
                : `Schritt ${zeile.schritt}, kommt noch`,
          stand: zeile.schritt === schritt ? 'an' : zeile.schritt > schritt ? 'aus' : undefined,
        }))}
      />
      <div className="mt-3">
        <ModellTabelle
          titel={`Zwischenstand nach ${ABFRAGE_SCHRITTE[schritt - 1]}`}
          spalten={spalten}
          zeilen={zeilen.map(([name, zahl]) => ({
            schluessel: name,
            zellen: [name, zahl.toLocaleString('de-DE', { minimumFractionDigits: 2 })],
          }))}
        />
      </div>
    </ModellKarte>
  );
}
