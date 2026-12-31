'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/primitives';
import {
  ZEIGER_COMMITS_HOECHSTENS,
  ZEIGER_START,
  zeigerCommit,
  zeigerWechsel,
} from '@/domain/lektion/modelle';
import { ModellKarte } from '@/components/lernbuehne/modell-karte';
import { ZeigerBild } from './zeiger-bild';

const START = 'Beide Lesezeichen stecken auf derselben Seite. Du bist auf main.';

export function ZeigerModell(): React.ReactElement {
  const [zustand, setZustand] = useState(ZEIGER_START);
  const [urteil, setUrteil] = useState(START);
  const hier = zustand.aktuellerBranch;
  const dort = hier === 'main' ? 'feature' : 'main';

  function committen(): void {
    if (zustand.commits.length >= ZEIGER_COMMITS_HOECHSTENS) {
      setUrteil('Hier ist nur Platz für fünf Commits. Fang gern neu an.');
      return;
    }
    const neu = zeigerCommit(zustand);
    setZustand(neu);
    setUrteil(`${hier} ist auf ${neu.branches[hier]} gewandert. ${dort} blieb, wo es war.`);
  }

  function wechseln(): void {
    setZustand(zeigerWechsel(zustand));
    setUrteil(`Du bist jetzt auf ${dort}. Kein Lesezeichen hat sich bewegt.`);
  }

  return (
    <ModellKarte
      titel="Probier es aus: Welches Lesezeichen wandert?"
      auftrag="Committe, wechsle den Branch und committe noch einmal."
      bedienung={
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={committen}>
            Auf {hier} committen
          </Button>
          <Button type="button" variant="secondary" onClick={wechseln}>
            Zu {dort} wechseln
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setZustand(ZEIGER_START);
              setUrteil(START);
            }}
          >
            Neu anfangen
          </Button>
        </div>
      }
      urteil={urteil}
    >
      <ZeigerBild zustand={zustand} />
    </ModellKarte>
  );
}
