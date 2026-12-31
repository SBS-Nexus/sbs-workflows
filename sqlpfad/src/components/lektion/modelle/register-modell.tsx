'use client';

import { useState } from 'react';
import { ModellKarte, Regler } from '@/components/lernbuehne/modell-karte';
import { registerUrteil, suchaufwand } from '@/domain/lektion/modelle';

export function RegisterModell(): React.ReactElement {
  const [stellen, setStellen] = useState(6);
  const [indizes, setIndizes] = useState(0);
  const { zeilen, lesen, schreiben } = suchaufwand(stellen, indizes);
  return (
    <ModellKarte
      titel="Probier es aus: Blättern oder nachschlagen?"
      auftrag="Lass die Tabelle wachsen und lege Indizes an. Der erste liegt auf der gesuchten Spalte."
      bedienung={
        <>
          <Regler
            name="Zeilen in der Tabelle"
            anzeige={zeilen.toLocaleString('de-DE')}
            min={1}
            max={7}
            wert={stellen}
            onWert={setStellen}
          />
          <Regler
            name="Indizes"
            anzeige={String(indizes)}
            min={0}
            max={5}
            wert={indizes}
            onWert={setIndizes}
          />
        </>
      }
      urteil={registerUrteil(stellen, indizes)}
      hinweis="Gezeigt ist die Suche durch Halbieren. Ein echter Index verzweigt breiter und braucht noch weniger Schritte."
    >
      <dl className="grid gap-2 min-[26rem]:grid-cols-2">
        <div className="lp-stage-tile" data-an={indizes > 0 || undefined}>
          <dt>Eine Suche sieht an</dt>
          <dd className="text-xl font-bold tabular-nums">{lesen.toLocaleString('de-DE')}</dd>
          <dd>{indizes > 0 ? 'Stellen, Seek' : 'Zeilen, Scan'}</dd>
        </div>
        <div className="lp-stage-tile">
          <dt>Ein INSERT schreibt an</dt>
          <dd className="text-xl font-bold tabular-nums">{schreiben}</dd>
          <dd>{schreiben === 1 ? 'Stelle' : 'Stellen'}</dd>
          <dd aria-hidden="true" className="mt-1.5 flex gap-1">
            {Array.from({ length: 6 }, (_, i) => (
              <span
                key={i}
                className={
                  i < schreiben
                    ? 'size-4 rounded-sm bg-[var(--lp-stage-area)]'
                    : 'size-4 rounded-sm border border-[var(--border-strong)]'
                }
              />
            ))}
          </dd>
        </div>
      </dl>
    </ModellKarte>
  );
}
