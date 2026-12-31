'use client';

import { useState } from 'react';
import {
  ModellKarte,
  ProgrammZeilen,
  Regler,
  Wahl,
  type ProgrammZeile,
} from '@/components/lernbuehne/modell-karte';
import {
  SONST,
  STUFEN,
  treppenUrteil,
  treppenZweig,
  type Reihenfolge,
} from '@/domain/lektion/modelle';

export function TreppeModell(): React.ReactElement {
  const [verbrauch, setVerbrauch] = useState(800);
  const [reihenfolge, setReihenfolge] = useState<Reihenfolge>('eng');
  const zweig = treppenZweig(verbrauch, reihenfolge);
  const zeilen = [...STUFEN[reihenfolge], null].flatMap((stufe, i): ProgrammZeile[] => {
    const bedingung = stufe ? `${i === 0 ? 'if' : 'elif'} verbrauch <= ${stufe.grenze}:` : 'else:';
    const stand = i === zweig ? 'an' : i > zweig ? 'aus' : undefined;
    const notiz =
      i > zweig
        ? 'nicht mehr angeschaut'
        : i < zweig
          ? 'geprüft, trifft nicht zu'
          : stufe
            ? 'trifft zu'
            : 'bleibt übrig';
    return [
      { code: bedingung, notiz, stand },
      { code: `stufe = "${stufe?.name ?? SONST}"`, tiefe: 1, stand: i === zweig ? 'an' : 'aus' },
    ];
  });
  return (
    <ModellKarte
      titel="Probier es aus: Welche Stufe fängt dich ab?"
      auftrag="Zieh am Verbrauch. Dreh dann die Reihenfolge um und vergleiche bei 800."
      bedienung={
        <>
          <Regler
            name="Verbrauch"
            anzeige={`${verbrauch} kWh`}
            min={0}
            max={5000}
            schritt={100}
            wert={verbrauch}
            onWert={setVerbrauch}
          />
          <Wahl
            name="Oben steht"
            moeglichkeiten={[
              { wert: 'eng', text: 'die enge Grenze' },
              { wert: 'weit', text: 'die weite Grenze' },
            ]}
            wert={reihenfolge}
            onWert={setReihenfolge}
          />
        </>
      }
      urteil={treppenUrteil(verbrauch, reihenfolge)}
    >
      <ProgrammZeilen label="Die Kette von oben nach unten" zeilen={zeilen} />
    </ModellKarte>
  );
}
