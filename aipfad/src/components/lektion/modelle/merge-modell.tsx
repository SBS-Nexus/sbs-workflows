'use client';

import { useState } from 'react';
import { mergeVorschau } from '@/domain/lektion/modelle';
import { ModellKarte, Regler } from '@/components/lernbuehne/modell-karte';
import { ZeigerBild } from './zeiger-bild';

const anzahl = (n: number): string => (n === 0 ? 'keiner' : String(n));

export function MergeModell(): React.ReactElement {
  const [aufMain, setAufMain] = useState(0);
  const [aufFeature, setAufFeature] = useState(2);
  const { vorher, nachher, art } = mergeVorschau(aufMain, aufFeature);
  return (
    <ModellKarte
      titel="Probier es aus: Wann braucht es einen Merge-Commit?"
      auftrag="Du bist auf main und holst feature herein. Zieh an den Reglern und vergleiche."
      bedienung={
        <>
          <Regler
            name="Neue Commits auf main"
            anzeige={anzahl(aufMain)}
            min={0}
            max={2}
            wert={aufMain}
            onWert={setAufMain}
          />
          <Regler
            name="Neue Commits auf feature"
            anzeige={anzahl(aufFeature)}
            min={1}
            max={3}
            wert={aufFeature}
            onWert={setAufFeature}
          />
        </>
      }
      urteil={
        art === 'fast-forward'
          ? 'Fast-Forward: Auf main kam nichts dazu. Der Zeiger springt einfach nach vorn.'
          : `Merge-Commit: Beide Linien sind weitergelaufen. ${nachher.branches.main} hat zwei Eltern und hält sie zusammen.`
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <ZeigerBild titel="Vorher" zustand={vorher} />
        <ZeigerBild titel="Nach git merge feature" zustand={nachher} zuvor={vorher} />
      </div>
    </ModellKarte>
  );
}
