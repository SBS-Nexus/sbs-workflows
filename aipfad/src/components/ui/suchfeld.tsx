'use client';

import { Icon } from '@/components/ui/icon';

/** Suchfeld mit Lupe und angesagter Trefferzahl: Bibliothek, Glossar, Nachschlagen. */
export function Suchfeld({
  id,
  label,
  platzhalter,
  wert,
  onChange,
  meldung,
}: {
  id: string;
  label: string;
  platzhalter: string;
  wert: string;
  onChange: (wert: string) => void;
  /** Trefferzahl in Worten; `null`, solange nicht gesucht wird. */
  meldung: string | null;
}): React.ReactElement {
  return (
    <div role="search">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <Icon
          name="search"
          size={20}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--fg-muted)]"
        />
        <input
          id={id}
          type="search"
          value={wert}
          onChange={(event) => onChange(event.target.value)}
          placeholder={platzhalter}
          autoComplete="off"
          className="min-h-13 w-full rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-raised)] pl-12 pr-4 text-base placeholder:text-[var(--fg-muted)]"
        />
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-[var(--fg-muted)]">
        {meldung}
      </p>
    </div>
  );
}
