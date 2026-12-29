'use client';

import { inputClass } from '@/components/ui/primitives';

/** Beschriftetes Auswahlfeld über eine feste Liste erlaubter Werte. */
export function Auswahl<T extends string | number>({
  id,
  label,
  wert,
  werte,
  text,
  beschreibung,
  onChange,
}: {
  id: string;
  label: string;
  wert: T;
  werte: readonly T[];
  text: (wert: T) => string;
  beschreibung?: string;
  onChange: (wert: T) => void;
}): React.ReactElement {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <select
        id={id}
        value={wert}
        aria-describedby={beschreibung ? `${id}-beschreibung` : undefined}
        onChange={(e) => {
          const gewaehlt = werte.find((w) => String(w) === e.target.value);
          if (gewaehlt !== undefined) onChange(gewaehlt);
        }}
        className={inputClass}
      >
        {werte.map((w) => (
          <option key={w} value={w}>
            {text(w)}
          </option>
        ))}
      </select>
      {beschreibung ? (
        <p id={`${id}-beschreibung`} className="text-xs text-[var(--fg-muted)]">
          {beschreibung}
        </p>
      ) : null}
    </div>
  );
}
