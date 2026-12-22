'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Badge, ButtonLink, EmptyState } from '@/components/ui/primitives';
import { Suchfeld } from '@/components/ui/suchfeld';
import type { ReferenceEntry } from '@/lib/reference-index';
import { normalizeForSearch } from '@/lib/suche';

export function ReferenceSearch({ entries }: { entries: ReferenceEntry[] }): React.ReactElement {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const needle = normalizeForSearch(query.trim());
    if (needle.length === 0) return entries;
    return entries.filter((entry) =>
      normalizeForSearch(`${entry.title} ${entry.summary}`).includes(needle),
    );
  }, [entries, query]);

  return (
    <div>
      <Suchfeld
        id="nachschlagen-suche"
        label="Befehl oder Begriff suchen"
        platzhalter="Zum Beispiel ls, Token oder Kontextfenster"
        wert={query}
        onChange={setQuery}
        meldung={results.length === 1 ? '1 Eintrag' : `${results.length} Einträge`}
      />

      {results.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            kind="filtered"
            title="Nichts gefunden"
            description="Versuch es mit einem kürzeren oder anderen Suchbegriff – oder sieh im Glossar nach, dort stehen alle Begriffe alphabetisch."
            action={
              <ButtonLink href="/glossar" variant="secondary">
                Zum Glossar
              </ButtonLink>
            }
          />
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {results.map((entry) => (
            <li key={entry.id} className="py-4">
              <Link href={entry.href} className="group flex items-start justify-between gap-4">
                <span>
                  <span className="text-base font-semibold group-hover:text-signal-600 dark:group-hover:text-signal-300">
                    {entry.title}
                  </span>
                  <span className="mt-1 block text-sm text-[var(--fg-muted)]">{entry.summary}</span>
                </span>
                <Badge tone="neutral">{entry.kind === 'befehl' ? 'Befehl' : 'Begriff'}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
