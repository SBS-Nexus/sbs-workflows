'use client';

import { useState } from 'react';
import {
  ModellKarte,
  ProgrammZeilen,
  Wahl,
  type ProgrammZeile,
} from '@/components/lernbuehne/modell-karte';
import { EINGABEN, netzUrteil, weg, type Eingabe } from '@/domain/lektion/modelle';

const DAHINTER = 'print("Weiter geht es")';

export function NetzModell(): React.ReactElement {
  const [text, setText] = useState<Eingabe>('sieben');
  const [netz, setNetz] = useState<'mit' | 'ohne'>('mit');
  const { abgestuerzt, dahinter } = weg(text, netz === 'mit');
  const versuch = `zahl = int("${text}")`;
  const ergebnis = abgestuerzt ? 'ValueError' : 'klappt';
  const zeilen: ProgrammZeile[] =
    netz === 'mit'
      ? [
          { code: 'try:' },
          { code: versuch, tiefe: 1, stand: 'an', notiz: ergebnis },
          { code: 'except ValueError:' },
          {
            code: 'print("Übersprungen")',
            tiefe: 1,
            stand: abgestuerzt ? 'an' : 'aus',
            notiz: abgestuerzt ? 'fängt auf' : 'nicht nötig',
          },
          { code: 'else:' },
          {
            code: 'summe = summe + zahl',
            tiefe: 1,
            stand: abgestuerzt ? 'aus' : 'an',
            notiz: abgestuerzt ? 'fällt aus' : 'läuft',
          },
          { code: DAHINTER, stand: 'an', notiz: 'läuft' },
        ]
      : [
          { code: versuch, stand: 'an', notiz: abgestuerzt ? 'ValueError, Abbruch' : ergebnis },
          ...['summe = summe + zahl', DAHINTER].map((code): ProgrammZeile => ({
            code,
            stand: dahinter ? 'an' : 'aus',
            notiz: dahinter ? 'läuft' : 'nie erreicht',
          })),
        ];
  return (
    <ModellKarte
      titel="Probier es aus: Fängt das Netz den Sturz?"
      auftrag="Wähle eine Eingabe und nimm das Netz einmal weg."
      bedienung={
        <>
          <Wahl
            name="Eingabe aus dem Formular"
            moeglichkeiten={EINGABEN.map((wert) => ({ wert, text: wert === '' ? 'leer' : wert }))}
            wert={text}
            onWert={setText}
          />
          <Wahl
            name="Netz"
            moeglichkeiten={[
              { wert: 'mit', text: 'mit try und except' },
              { wert: 'ohne', text: 'ohne' },
            ]}
            wert={netz}
            onWert={setNetz}
          />
        </>
      }
      urteil={netzUrteil(text, netz === 'mit')}
    >
      <ProgrammZeilen label="Der Weg durch das Programm" zeilen={zeilen} />
    </ModellKarte>
  );
}
