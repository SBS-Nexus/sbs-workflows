'use client';

import { useId, useState } from 'react';
import { Button, Callout } from '@/components/ui/primitives';

/**
 * Gemeinsame Bausteine der Rechenlabore (Modell-Labor, Modell-Werkstatt):
 * Kennzahl, Rahmen mit Auftrag, Knöpfen und Tipp sowie das Urteil.
 */

export interface RechenAufgabe {
  titel: string;
  auftrag: string;
  tipp: string;
}

export interface Versuch<E> {
  nummer: number;
  ergebnis: E;
}

export function Kennzahl({ name, wert }: { name: string; wert: string }): React.ReactElement {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border)] p-3">
      <dt className="text-xs text-[var(--fg-muted)]">{name}</dt>
      <dd className="font-mono text-sm font-semibold">{wert}</dd>
    </div>
  );
}

/** Gemeinsamer Rahmen: Auftrag, Bedienung, Knöpfe, Tipp und Ergebnis. */
export function Rahmen({
  aufgabe,
  senden,
  neustart,
  sendenText,
  bedienung,
  ergebnis,
}: {
  aufgabe: RechenAufgabe;
  senden: () => void;
  neustart: () => void;
  sendenText: string;
  bedienung: React.ReactNode;
  ergebnis: React.ReactNode;
}): React.ReactElement {
  const id = useId();
  const [tippOffen, setTippOffen] = useState(false);
  return (
    <section
      aria-labelledby={`${id}-titel`}
      className="space-y-4 rounded-[var(--radius-md)] border border-[var(--border)] p-4"
    >
      <h2 id={`${id}-titel`} className="font-mono text-base font-semibold">
        {aufgabe.titel}
      </h2>
      <p className="text-sm">{aufgabe.auftrag}</p>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          senden();
        }}
      >
        {bedienung}
        <div className="flex flex-wrap gap-3">
          <Button type="submit">{sendenText}</Button>
          <Button type="button" variant="secondary" onClick={neustart}>
            Aufgabe neu starten
          </Button>
          <Button
            type="button"
            variant="secondary"
            aria-expanded={tippOffen}
            aria-controls={`${id}-tipp`}
            onClick={() => setTippOffen((offen) => !offen)}
          >
            {tippOffen ? 'Tipp ausblenden' : 'Tipp anzeigen'}
          </Button>
        </div>
      </form>
      <div id={`${id}-tipp`} hidden={!tippOffen}>
        <Callout tone="info" title="Tipp">
          {aufgabe.tipp}
        </Callout>
      </div>
      {ergebnis}
    </section>
  );
}

export function Urteil({
  nummer,
  geloest,
  erklaerung,
  fazit,
}: {
  nummer: number;
  geloest: boolean;
  erklaerung: string;
  fazit: string;
}): React.ReactElement {
  return (
    <Callout
      key={nummer}
      live
      tone={geloest ? 'success' : 'warning'}
      title={geloest ? 'Aufgabe gelöst' : 'Noch nicht gelöst'}
    >
      <p>{erklaerung}</p>
      {geloest ? <p className="mt-2">{fazit}</p> : null}
    </Callout>
  );
}
