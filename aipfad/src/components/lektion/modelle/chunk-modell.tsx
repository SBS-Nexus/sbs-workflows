'use client';

import { useState } from 'react';
import { cx } from '@/components/ui/primitives';
import { CHUNK_PAAR, CHUNK_SAETZE, chunkMitPaar, chunkVorschau } from '@/domain/lektion/modelle';
import { ModellKarte, Regler } from '@/components/lernbuehne/modell-karte';

const MARKE: Record<number, string> = {
  [CHUNK_PAAR.regel]: 'Regel',
  [CHUNK_PAAR.ausnahme]: 'Ausnahme',
};

const saetze = (n: number): string => (n === 0 ? 'keiner' : n === 1 ? '1 Satz' : `${n} Sätze`);

export function ChunkModell(): React.ReactElement {
  const [groesse, setGroesse] = useState(2);
  const [gewuenscht, setGewuenscht] = useState(0);
  // Der Overlap bleibt immer kleiner als der Chunk, sonst ginge es nicht voran.
  const overlap = Math.min(gewuenscht, groesse - 1);
  const chunks = chunkVorschau(groesse, overlap);
  const paar = chunkMitPaar(chunks);
  return (
    <ModellKarte
      titel="Probier es aus: Was bleibt zusammen?"
      auftrag="Satz 3 nimmt Satz 2 teilweise zurück. Stell die Regler so, dass beide in einem Chunk stehen."
      bedienung={
        <>
          <Regler
            name="Größe eines Chunks"
            anzeige={saetze(groesse)}
            min={1}
            max={4}
            wert={groesse}
            onWert={setGroesse}
          />
          <Regler
            name="Overlap"
            anzeige={saetze(overlap)}
            min={0}
            max={3}
            wert={overlap}
            onWert={setGewuenscht}
          />
        </>
      }
      urteil={
        paar === null
          ? `${chunks.length} Chunks. Regel und Ausnahme sind getrennt. Wer nur die Regel findet, antwortet falsch.`
          : `${chunks.length} Chunks. In Chunk ${paar} stehen Regel und Ausnahme zusammen.`
      }
      hinweis="Der Overlap ist immer kleiner als der Chunk. Bei einem Satz je Chunk gibt es keinen."
    >
      <ol className="space-y-1 text-sm">
        {CHUNK_SAETZE.map((satz, i) => (
          <li key={satz} className="flex gap-2">
            <span className="w-4 shrink-0 font-semibold tabular-nums">{i + 1}</span>
            <span>
              {satz}
              {MARKE[i] ? <strong className="text-[var(--akzent)]"> {MARKE[i]}</strong> : null}
            </span>
          </li>
        ))}
      </ol>
      <ul className="mt-4 space-y-1.5">
        {chunks.map((chunk, n) => (
          <li key={chunk.id} className="flex items-center gap-3 text-sm">
            <span className="w-16 shrink-0 font-semibold">Chunk {n + 1}</span>
            <span className="sr-only">
              {chunk.von === chunk.bis
                ? `Satz ${chunk.von + 1}`
                : `Sätze ${chunk.von + 1} bis ${chunk.bis + 1}`}
            </span>
            <span aria-hidden="true" className="grid flex-1 grid-cols-6 gap-1">
              {CHUNK_SAETZE.map((satz, i) => {
                const drin = i >= chunk.von && i <= chunk.bis;
                return (
                  <span
                    key={satz}
                    className={cx(
                      'flex h-7 items-center justify-center rounded-[var(--radius-sm)] border-2 font-semibold tabular-nums',
                      !drin && 'border-transparent',
                      drin && !MARKE[i] && 'border-[var(--akzent)] bg-[var(--akzent-weich)]',
                      drin &&
                        MARKE[i] &&
                        'border-[var(--akzent)] bg-[var(--akzent)] text-[var(--bg-raised)]',
                    )}
                  >
                    {drin ? i + 1 : null}
                  </span>
                );
              })}
            </span>
          </li>
        ))}
      </ul>
    </ModellKarte>
  );
}
