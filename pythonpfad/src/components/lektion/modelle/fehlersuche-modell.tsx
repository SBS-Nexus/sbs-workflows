'use client';

import { useState } from 'react';
import { ModellKarte, ProgrammZeilen, Regler, Wahl } from '@/components/lernbuehne/modell-karte';
import { STUNDENLOHN, rechnung, rechnungUrteil, type Fehlerort } from '@/domain/lektion/modelle';

const TEILE = [
  { ort: 'eingabe', name: 'Eingabe' },
  { ort: 'verarbeitung', name: 'Verarbeitung' },
  { ort: 'ausgabe', name: 'Ausgabe' },
] as const;

export function FehlersucheModell(): React.ReactElement {
  const [stunden, setStunden] = useState(3);
  const [fehler, setFehler] = useState<Fehlerort>('keiner');
  const { zeilen, ausgabe, richtig } = rechnung(stunden, fehler);
  return (
    <ModellKarte
      titel="Probier es aus: Wo steckt der Fehler?"
      auftrag={`Eine Schicht bringt ${STUNDENLOHN} Euro je Stunde. Bau in einen der drei Teile einen Fehler ein.`}
      bedienung={
        <>
          <Regler
            name="Gearbeitet"
            anzeige={stunden === 1 ? '1 Stunde' : `${stunden} Stunden`}
            min={1}
            max={8}
            wert={stunden}
            onWert={setStunden}
          />
          <Wahl
            name="Fehler in"
            moeglichkeiten={[
              { wert: 'keiner', text: 'keinem Teil' },
              { wert: 'eingabe', text: 'Eingabe' },
              { wert: 'verarbeitung', text: 'Verarbeitung' },
              { wert: 'ausgabe', text: 'Ausgabe' },
            ]}
            wert={fehler}
            onWert={setFehler}
          />
        </>
      }
      urteil={rechnungUrteil(stunden, fehler)}
    >
      <ProgrammZeilen
        label="Das Programm"
        zeilen={TEILE.map((teil, i) => ({
          code: zeilen[i]!,
          notiz: teil.ort === fehler ? `${teil.name}, hier steckt der Fehler` : teil.name,
          ...(teil.ort === fehler ? { stand: 'an' as const } : {}),
        }))}
      />
      <dl className="mt-3 grid grid-cols-2 gap-3">
        <div className="lp-stage-tile" data-an={ausgabe === richtig}>
          <dt>Ausgabe</dt>
          <dd className="font-mono text-xl font-bold">{ausgabe}</dd>
        </div>
        <div className="lp-stage-tile">
          <dt>Richtig wäre</dt>
          <dd className="font-mono text-xl font-bold">{richtig}</dd>
        </div>
      </dl>
    </ModellKarte>
  );
}
