'use client';

import { useId, type CSSProperties } from 'react';
import { Icon } from '@/components/ui/icon';

/**
 * Gemeinsamer Rahmen der kleinen Modelle: Titel, ein Satz zur Bedienung, die
 * Bedienung, das Bild und darunter in Worten, was gerade zu sehen ist.
 *
 * Das Bild ist immer Beiwerk. Alles Wichtige steht im Urteil, das sich bei
 * jeder Änderung selbst meldet (`role="status"`).
 */
export function ModellKarte({
  titel,
  auftrag,
  bedienung,
  children,
  urteil,
  hinweis,
}: {
  titel: string;
  auftrag: string;
  bedienung: React.ReactNode;
  children: React.ReactNode;
  urteil: string;
  hinweis?: string;
}): React.ReactElement {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      data-modell
      className="rounded-[var(--radius-lg)] border-2 border-[var(--akzent)] bg-[var(--bg-raised)] p-5 sm:p-6"
    >
      <h2 id={id} className="flex items-center gap-2 text-lg font-bold tracking-tight">
        <Icon name="flask" size={22} className="shrink-0 text-[var(--akzent)]" />
        {titel}
      </h2>
      <p className="mt-2">{auftrag}</p>
      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">{bedienung}</div>
      <div className="mt-4">{children}</div>
      <p
        role="status"
        className="mt-4 rounded-[var(--radius-md)] bg-[var(--akzent-weich)] px-4 py-3 font-semibold"
      >
        {urteil}
      </p>
      {hinweis ? <p className="mt-3 text-sm text-[var(--fg-muted)]">{hinweis}</p> : null}
    </section>
  );
}

export function Regler({
  name,
  anzeige,
  min,
  max,
  schritt = 1,
  wert,
  onWert,
}: {
  name: string;
  anzeige: string;
  min: number;
  max: number;
  schritt?: number;
  wert: number;
  onWert: (wert: number) => void;
}): React.ReactElement {
  const id = useId();
  return (
    <div className="min-w-0 flex-1 basis-56">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id}>{name}</label>
        {/* Vorgelesen wird der Wert am Regler selbst (aria-valuetext), hier nur gezeigt. */}
        <span aria-hidden="true" className="shrink-0 font-semibold tabular-nums">
          {anzeige}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={schritt}
        value={wert}
        onChange={(event) => onWert(Number(event.target.value))}
        aria-valuetext={anzeige}
        className="modell-regler"
        style={{ '--stand': (wert - min) / (max - min) } as CSSProperties}
      />
    </div>
  );
}
