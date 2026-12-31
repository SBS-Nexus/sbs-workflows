'use client';

import { useState } from 'react';
import { ModellKarte, Regler } from '@/components/lernbuehne/modell-karte';
import { UMSAETZE, ausschnitt, ausschnittUrteil } from '@/domain/lektion/modelle';

export function SchliessfaecherModell(): React.ReactElement {
  const [start, setStart] = useState(1);
  const [stopp, setStopp] = useState(4);
  const faecher = ausschnitt(start, stopp);
  return (
    <ModellKarte
      titel="Probier es aus: Welche Fächer gehen auf?"
      auftrag="Zieh an Anfang und Ende. Gelingt dir ein Ausschnitt mit genau Freitag und Samstag?"
      bedienung={
        <>
          <Regler
            name="Anfang"
            anzeige={String(start)}
            min={0}
            max={UMSAETZE.length}
            wert={start}
            onWert={setStart}
          />
          <Regler
            name="Ende"
            anzeige={String(stopp)}
            min={0}
            max={UMSAETZE.length}
            wert={stopp}
            onWert={setStopp}
          />
        </>
      }
      urteil={ausschnittUrteil(start, stopp)}
    >
      <ol aria-label="Die sieben Fächer" className="grid grid-cols-7 gap-1 text-center">
        {UMSAETZE.map((umsatz, i) => {
          const offen = faecher.includes(i);
          return (
            <li key={umsatz.tag}>
              <span className="block font-mono text-sm">{i}</span>
              <span className="lp-stage-tile block !px-0" data-an={offen}>
                <span className="block text-xs">{umsatz.tag}</span>
                <span className="block font-mono text-xs font-semibold sm:text-sm">
                  {umsatz.betrag}
                </span>
                <span className="sr-only">{offen ? 'gehört dazu' : 'gehört nicht dazu'}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 break-words font-mono text-sm">
        umsaetze[{start}:{stopp}] → [{faecher.map((i) => UMSAETZE[i]!.betrag).join(', ')}]
      </p>
    </ModellKarte>
  );
}
