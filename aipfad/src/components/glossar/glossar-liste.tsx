'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/primitives';
import { Suchfeld } from '@/components/ui/suchfeld';
import { kartenAdresse } from '@/domain/content/landkarte';
import { normalizeForSearch } from '@/lib/suche';

export interface GlossarEintrag {
  slug: string;
  name: string;
  beschreibung: string;
  /** Anfangsbuchstabe ohne Umlautpunkte; Ziffern und Zeichen unter „#“. */
  buchstabe: string;
  /** Die Lektion, die den Begriff einführt. */
  lektion: { slug: string; title: string } | null;
}

export function GlossarListe({ eintraege }: { eintraege: GlossarEintrag[] }): React.ReactElement {
  const [suche, setSuche] = useState('');
  const nadel = normalizeForSearch(suche.trim());

  const treffer = useMemo(
    () =>
      nadel === ''
        ? eintraege
        : eintraege.filter((e) =>
            normalizeForSearch(`${e.name} ${e.beschreibung}`).includes(nadel),
          ),
    [eintraege, nadel],
  );

  const gruppen = useMemo(() => {
    const nachBuchstabe = new Map<string, GlossarEintrag[]>();
    for (const eintrag of treffer) {
      nachBuchstabe.set(eintrag.buchstabe, [
        ...(nachBuchstabe.get(eintrag.buchstabe) ?? []),
        eintrag,
      ]);
    }
    return [...nachBuchstabe];
  }, [treffer]);

  return (
    <div>
      <Suchfeld
        id="glossar-suche"
        label="Begriff suchen"
        platzhalter="Zum Beispiel Token oder Kontextfenster"
        wert={suche}
        onChange={setSuche}
        meldung={
          nadel === ''
            ? null
            : treffer.length === 1
              ? '1 Begriff gefunden'
              : `${treffer.length} Begriffe gefunden`
        }
      />

      {nadel === '' ? (
        <nav aria-label="Anfangsbuchstaben" className="mt-4">
          <ul className="flex flex-wrap gap-1">
            {gruppen.map(([buchstabe]) => (
              <li key={buchstabe}>
                <a
                  href={`#buchstabe-${buchstabe}`}
                  className="flex size-11 items-center justify-center rounded-[var(--radius-sm)] font-semibold no-underline hover:bg-[var(--bg-sunken)]"
                >
                  {buchstabe}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {treffer.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            kind="filtered"
            title="Nichts gefunden"
            description="Versuch es mit einem kürzeren oder anderen Wort."
          />
        </div>
      ) : null}

      <div className="mt-8 space-y-10">
        {gruppen.map(([buchstabe, begriffe]) => (
          <section key={buchstabe} aria-labelledby={`buchstabe-${buchstabe}`}>
            <h2
              id={`buchstabe-${buchstabe}`}
              className="scroll-mt-24 border-b border-[var(--border)] pb-2 text-2xl font-bold text-[var(--signal-schrift)]"
            >
              {buchstabe}
            </h2>
            <dl className="mt-5 space-y-7">
              {begriffe.map((begriff) => (
                <div key={begriff.slug} id={begriff.slug} className="begriff scroll-mt-24">
                  <dt className="text-lg font-semibold">{begriff.name}</dt>
                  <dd className="mt-1 text-[var(--fg-muted)]">{begriff.beschreibung}</dd>
                  {begriff.lektion ? (
                    <dd className="mt-1 text-sm">
                      Erklärt in{' '}
                      <Link
                        href={`/lektion/${begriff.lektion.slug}/1`}
                        prefetch={false}
                        className="inline-block py-1 font-semibold underline underline-offset-4"
                      >
                        {begriff.lektion.title}
                      </Link>
                      {' · '}
                      <Link
                        href={kartenAdresse(begriff.slug)}
                        prefetch={false}
                        aria-label={`${begriff.name} auf der Karte zeigen`}
                        className="inline-block py-1 font-semibold underline underline-offset-4"
                      >
                        Auf der Karte
                      </Link>
                    </dd>
                  ) : null}
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
