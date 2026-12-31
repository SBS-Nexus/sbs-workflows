'use client';

import { useState } from 'react';
import { ModellKarte, ProgrammZeilen, Regler } from '@/components/lernbuehne/modell-karte';
import { PREIS, drehtuer, drehtuerUrteil } from '@/domain/lektion/modelle';

export function DrehtuerModell(): React.ReactElement {
  const [guthaben, setGuthaben] = useState(100);
  const [abzug, setAbzug] = useState(30);
  const { werte, endlos } = drehtuer(guthaben, abzug);
  return (
    <ModellKarte
      titel="Probier es aus: Wann hört die Schleife auf?"
      auftrag="Ändere das Guthaben und den Abzug. Was passiert bei einem Abzug von 0?"
      bedienung={
        <>
          <Regler
            name="Guthaben am Anfang"
            anzeige={`${guthaben} Euro`}
            min={0}
            max={100}
            schritt={10}
            wert={guthaben}
            onWert={setGuthaben}
          />
          <Regler
            name="Abzug je Durchlauf"
            anzeige={`${abzug} Euro`}
            min={0}
            max={50}
            schritt={10}
            wert={abzug}
            onWert={setAbzug}
          />
        </>
      }
      urteil={drehtuerUrteil(guthaben, abzug)}
      hinweis={
        abzug > PREIS
          ? 'Ein Abzug über 30 kann das Guthaben unter null ziehen. Geprüft wird nur vor dem Durchlauf.'
          : undefined
      }
    >
      <ProgrammZeilen
        label="Die Schleife"
        zeilen={[
          { code: `while guthaben >= ${PREIS}:` },
          { code: `guthaben = guthaben - ${abzug}`, tiefe: 1 },
        ]}
      />
      <ol aria-label="Prüfungen der Reihe nach" className="mt-3 flex flex-wrap gap-2">
        {werte.map((wert, i) => (
          <li key={i} className="lp-stage-tile text-center" data-an={wert >= PREIS}>
            <span className="block font-mono text-lg font-bold">{wert}</span>
            {wert >= PREIS ? 'ja, rein' : 'nein, vorbei'}
          </li>
        ))}
        {endlos ? <li className="self-center px-1 font-semibold">und immer so weiter</li> : null}
      </ol>
    </ModellKarte>
  );
}
