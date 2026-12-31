'use client';

import { useState } from 'react';
import { cx } from '@/components/ui/primitives';
import { GESPRAECH, herausgefallen } from '@/domain/lektion/modelle';
import { ModellKarte, Regler } from '@/components/lernbuehne/modell-karte';

export function KontextfensterModell(): React.ReactElement {
  const [laenge, setLaenge] = useState(3);
  const [fenster, setFenster] = useState(100);
  const nachrichten = GESPRAECH.slice(0, laenge);
  const weg = herausgefallen(
    nachrichten.map((n) => n.tokens),
    fenster,
  );
  const belegt = nachrichten.slice(weg).reduce((summe, n) => summe + n.tokens, 0);
  return (
    <ModellKarte
      titel="Probier es aus: Wann fällt etwas herunter?"
      auftrag="Lass das Gespräch länger werden. Nachricht 1 enthält eine Vorgabe. Wie lange bleibt sie liegen?"
      bedienung={
        <>
          <Regler
            name="Länge des Gesprächs"
            anzeige={laenge === 1 ? '1 Nachricht' : `${laenge} Nachrichten`}
            min={1}
            max={GESPRAECH.length}
            wert={laenge}
            onWert={setLaenge}
          />
          <Regler
            name="Größe des Kontextfensters"
            anzeige={`${fenster} Tokens`}
            min={60}
            max={180}
            schritt={20}
            wert={fenster}
            onWert={setFenster}
          />
        </>
      }
      urteil={
        weg === 0
          ? 'Alles liegt noch auf dem Schreibtisch. Die Vorgabe aus Nachricht 1 gilt.'
          : `${weg === 1 ? 'Nachricht 1 ist' : `Die Nachrichten 1 bis ${weg} sind`} heruntergefallen. Die Vorgabe „kurz“ sieht das Modell nicht mehr.`
      }
      hinweis="Vereinfacht: Manche Anwendungen fassen ältere Nachrichten zusammen, statt sie wegzulassen."
    >
      <p className="mb-2 text-sm">
        Belegt: <strong className="tabular-nums">{belegt}</strong> von {fenster} Tokens
      </p>
      <ol className="space-y-1.5">
        {nachrichten.map((nachricht, i) => {
          const drin = i >= weg;
          return (
            <li
              key={i}
              className={cx(
                'flex items-baseline gap-3 rounded-[var(--radius-md)] border-2 px-3 py-1.5 text-sm',
                drin
                  ? 'border-[var(--akzent)] bg-[var(--akzent-weich)]'
                  : 'border-dashed border-[var(--border-strong)] text-[var(--fg-muted)]',
              )}
            >
              <span className="w-12 shrink-0 font-semibold">
                {i + 1} · {nachricht.von}
              </span>
              <span className={cx('min-w-0 flex-1', !drin && 'line-through')}>
                {nachricht.text}
              </span>
              <span className="shrink-0 tabular-nums">{drin ? nachricht.tokens : 'weg'}</span>
            </li>
          );
        })}
      </ol>
    </ModellKarte>
  );
}
