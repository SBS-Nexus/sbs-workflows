'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { cx } from '@/components/ui/primitives';
import { TREFFERLISTE, trefferGuete, trefferUrteil } from '@/domain/lektion/modelle';
import { ModellKarte, Regler } from '@/components/lernbuehne/modell-karte';

export function TrefferModell(): React.ReactElement {
  const [k, setK] = useState(2);
  const guete = trefferGuete(k);
  return (
    <ModellKarte
      titel="Probier es aus: Wie viele Treffer sind genug?"
      auftrag="Frage: „Was muss ich bei Urlaub beachten?“ Vier Artikel passen dazu. Zieh an k."
      bedienung={
        <Regler
          name="Anzahl der Treffer"
          anzeige={`k = ${k}`}
          min={1}
          max={TREFFERLISTE.length}
          wert={k}
          onWert={setK}
        />
      }
      urteil={trefferUrteil(guete)}
    >
      <dl className="mb-3 grid grid-cols-2 gap-3">
        {[
          {
            name: 'Precision',
            wert: `${guete.relevantGefunden} von ${guete.geliefert}`,
            frage: 'Treffern passen',
          },
          {
            name: 'Recall',
            wert: `${guete.relevantGefunden} von ${guete.relevantGesamt}`,
            frage: 'passenden gefunden',
          },
        ].map((mass) => (
          <div key={mass.name}>
            <dt className="text-sm text-[var(--fg-muted)]">{mass.name}</dt>
            <dd>
              <span className="text-xl font-bold tabular-nums">{mass.wert}</span>{' '}
              <span className="block text-sm sm:inline">{mass.frage}</span>
            </dd>
          </div>
        ))}
      </dl>
      <ol className="space-y-1.5">
        {TREFFERLISTE.map((treffer, i) => {
          const drin = i < k;
          return (
            <li
              key={treffer.titel}
              className={cx(
                'flex items-center gap-3 rounded-[var(--radius-md)] border-2 px-3 py-1.5 text-sm',
                drin
                  ? 'border-[var(--akzent)] bg-[var(--akzent-weich)]'
                  : 'border-dashed border-[var(--border-strong)] text-[var(--fg-muted)]',
              )}
            >
              <span className="w-4 shrink-0 font-semibold tabular-nums">{i + 1}</span>
              <span className="min-w-0 flex-1">{treffer.titel}</span>
              {treffer.passt ? (
                <span className="flex shrink-0 items-center gap-1 font-semibold">
                  <Icon name="check" size={16} strokeWidth={3} />
                  passt
                </span>
              ) : null}
              {drin ? null : <span className="sr-only">nicht in der Trefferliste</span>}
            </li>
          );
        })}
      </ol>
    </ModellKarte>
  );
}
