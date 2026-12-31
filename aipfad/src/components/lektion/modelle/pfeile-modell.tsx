'use client';

import { useState } from 'react';
import { kommazahl, pfeilAehnlichkeit, pfeilUrteil } from '@/domain/lektion/modelle';
import { ModellKarte, Regler } from '@/components/lernbuehne/modell-karte';

const EINHEIT = 44;

function Pfeil({
  winkel,
  laenge,
  farbe,
  name,
  seite,
}: {
  winkel: number;
  laenge: number;
  farbe: string;
  name: string;
  /** Der Buchstabe steht neben der Spitze: 1 links vom Pfeil, -1 rechts davon. */
  seite: 1 | -1;
}): React.ReactElement {
  const l = laenge * EINHEIT;
  const bogen = (winkel * Math.PI) / 180;
  // Gerundet, damit Server und Browser dieselben Zeichen schreiben.
  const neben = seite * 15;
  const nx = (l * Math.cos(bogen) - neben * Math.sin(bogen)).toFixed(1);
  const ny = (-l * Math.sin(bogen) - neben * Math.cos(bogen)).toFixed(1);
  return (
    <g>
      <g transform={`rotate(${-winkel})`} stroke={farbe} fill={farbe}>
        <line x1={0} y1={0} x2={l - 8} y2={0} strokeWidth={4} strokeLinecap="round" />
        <path d={`M ${l} 0 L ${l - 12} -7 L ${l - 12} 7 Z`} stroke="none" />
      </g>
      <text x={nx} y={ny} dy={5} textAnchor="middle" fontSize={15} fontWeight={700} fill={farbe}>
        {name}
      </text>
    </g>
  );
}

export function PfeileModell(): React.ReactElement {
  const [winkel, setWinkel] = useState(40);
  const [laenge, setLaenge] = useState(2);
  const wert = kommazahl(pfeilAehnlichkeit(winkel, laenge), 2);
  return (
    <ModellKarte
      titel="Probier es aus: Was sagt der Winkel?"
      auftrag="Dreh Pfeil b und mach ihn länger. Nur einer der beiden Regler ändert den Wert."
      bedienung={
        <>
          <Regler
            name="Winkel zwischen a und b"
            anzeige={`${winkel} Grad`}
            min={0}
            max={180}
            schritt={5}
            wert={winkel}
            onWert={setWinkel}
          />
          <Regler
            name="Länge von b"
            anzeige={kommazahl(laenge, 1)}
            min={1}
            max={3}
            schritt={0.5}
            wert={laenge}
            onWert={setLaenge}
          />
        </>
      }
      urteil={`Kosinusähnlichkeit ${wert}. ${pfeilUrteil(winkel)}`}
    >
      <svg viewBox="-160 -158 320 184" aria-hidden="true" className="mx-auto block w-full max-w-md">
        <line x1={-155} y1={0} x2={155} y2={0} stroke="var(--border)" strokeWidth={1.5} />
        <line x1={0} y1={0} x2={0} y2={-152} stroke="var(--border)" strokeWidth={1.5} />
        <Pfeil winkel={0} laenge={2} farbe="var(--fg-muted)" name="a" seite={-1} />
        <Pfeil winkel={winkel} laenge={laenge} farbe="var(--akzent)" name="b" seite={1} />
      </svg>
    </ModellKarte>
  );
}
