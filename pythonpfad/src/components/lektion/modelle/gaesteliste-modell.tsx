'use client';

import { useState } from 'react';
import { ModellKarte, Wahl } from '@/components/lernbuehne/modell-karte';
import {
  GAESTE,
  GAESTE_START,
  alsListe,
  gaesteUrteil,
  gastUmtragen,
  verknuepfe,
  type Verknuepfung,
} from '@/domain/lektion/modelle';

const TAGE = [
  { tag: 'montag', name: 'Montag' },
  { tag: 'dienstag', name: 'Dienstag' },
] as const;

export function GaestelisteModell(): React.ReactElement {
  const [listen, setListen] = useState(GAESTE_START);
  const [zeichen, setZeichen] = useState<Verknuepfung>('&');
  const wer = verknuepfe(listen, zeichen);
  return (
    <ModellKarte
      titel="Probier es aus: Wer steht am Ende auf der Liste?"
      auftrag="Trag Gäste ein oder aus und wechsle das Zeichen."
      bedienung={
        <Wahl
          name="Zeichen zwischen den Mengen"
          code
          moeglichkeiten={[
            { wert: '&', text: 'montag & dienstag' },
            { wert: '|', text: 'montag | dienstag' },
            { wert: '-', text: 'montag - dienstag' },
          ]}
          wert={zeichen}
          onWert={setZeichen}
        />
      }
      urteil={gaesteUrteil(listen, zeichen)}
    >
      <table className="w-full table-fixed border-separate border-spacing-y-1 text-sm">
        <caption className="sr-only">Gäste je Tag und im Ergebnis</caption>
        <thead>
          <tr className="text-left text-xs sm:text-sm">
            <th scope="col" className="font-semibold">
              Gast
            </th>
            {TAGE.map(({ tag, name }) => (
              <th key={tag} scope="col" className="font-semibold">
                {name}
              </th>
            ))}
            <th scope="col" className="font-semibold">
              Ergebnis
            </th>
          </tr>
        </thead>
        <tbody>
          {GAESTE.map((gast) => (
            <tr key={gast}>
              <th scope="row" className="text-left font-semibold">
                {gast}
              </th>
              {TAGE.map(({ tag, name }) => (
                <td key={tag} className="pr-2">
                  <label className="lp-stage-choice justify-center" data-klein>
                    <input
                      type="checkbox"
                      checked={listen[tag].includes(gast)}
                      onChange={() => setListen(gastUmtragen(listen, tag, gast))}
                    />
                    <span className="sr-only">
                      {gast} am {name}
                    </span>
                  </label>
                </td>
              ))}
              <td>
                <span className="lp-stage-tile block text-center" data-an={wer.includes(gast)}>
                  {wer.includes(gast) ? 'dabei' : 'nein'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 break-words font-mono text-sm">
        sorted(montag {zeichen} dienstag) → {alsListe(wer)}
      </p>
    </ModellKarte>
  );
}
