'use client';

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/ui/icon';
import { EmptyState } from '@/components/ui/primitives';
import { Suchfeld } from '@/components/ui/suchfeld';
import { normalizeForSearch } from '@/lib/suche';

export interface BibliothekLektion {
  slug: string;
  title: string;
  minuten: number;
  /** Stand der angemeldeten Person; ohne Anmeldung leer. */
  stand: 'fertig' | 'begonnen' | null;
  /** Begriffe der Lektion, damit die Suche auch über sie findet. */
  begriffe: string;
}

export interface BibliothekModul {
  slug: string;
  title: string;
  summary: string;
  zeichen: ReactNode;
  lektionen: BibliothekLektion[];
}

export interface BibliothekFeld {
  id: string;
  titel: string;
  text: string;
  stil: Record<string, string>;
  module: BibliothekModul[];
}

/**
 * Bibliothek nach Themenfeldern, mit Suche über Module, Lektionen und Begriffe.
 *
 * Alle Verweise stehen von Anfang an im HTML (zugeklappt), also auch für
 * Suchmaschinen und ohne JavaScript. Beim Suchen klappen die Treffer auf.
 */
export function Bibliothek({ felder }: { felder: BibliothekFeld[] }): React.ReactElement {
  const [suche, setSuche] = useState('');
  const nadel = normalizeForSearch(suche.trim());

  // Ein Verweis auf `/lernen#modul-…` soll das Modul nicht nur zeigen, sondern
  // auch öffnen. Von selbst tut das der Browser nur für Ziele im Inneren.
  useEffect(() => {
    function oeffneZiel(): void {
      const ziel = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      if (!ziel) return;
      ziel.closest('details')?.setAttribute('open', '');
      ziel.scrollIntoView();
    }
    oeffneZiel();
    window.addEventListener('hashchange', oeffneZiel);
    return () => window.removeEventListener('hashchange', oeffneZiel);
  }, []);

  const treffer = useMemo(() => {
    if (nadel === '') return felder;
    const passt = (text: string): boolean => normalizeForSearch(text).includes(nadel);
    return felder
      .map((feld) => ({
        ...feld,
        module: feld.module
          .map((modul) =>
            passt(modul.title)
              ? modul
              : {
                  ...modul,
                  lektionen: modul.lektionen.filter((l) => passt(`${l.title} ${l.begriffe}`)),
                },
          )
          .filter((modul) => modul.lektionen.length > 0),
      }))
      .filter((feld) => feld.module.length > 0);
  }, [felder, nadel]);

  const anzahl = treffer.flatMap((f) => f.module).flatMap((m) => m.lektionen).length;

  return (
    <div>
      <Suchfeld
        id="bibliothek-suche"
        label="Lektion, Modul oder Begriff suchen"
        platzhalter="Zum Beispiel Token, Prompt oder Rechte"
        wert={suche}
        onChange={setSuche}
        meldung={
          nadel === '' ? null : anzahl === 1 ? '1 Lektion gefunden' : `${anzahl} Lektionen gefunden`
        }
      />

      {nadel === '' ? (
        <nav aria-label="Themenfelder" className="mt-5">
          <ul className="flex flex-wrap gap-2">
            {felder.map((feld) => (
              <li key={feld.id} style={feld.stil as CSSProperties}>
                <a href={`#feld-${feld.id}`} className="marke">
                  <span aria-hidden="true" className="size-3 rounded-full bg-[var(--akzent)]" />
                  {feld.titel}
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
            description="Versuch es mit einem kürzeren oder anderen Wort. Im Glossar stehen alle Begriffe alphabetisch."
          />
        </div>
      ) : null}

      <div className="mt-10 space-y-12">
        {treffer.map((feld) => (
          <section
            key={feld.id}
            aria-labelledby={`feld-${feld.id}`}
            style={feld.stil as CSSProperties}
          >
            <h2
              id={`feld-${feld.id}`}
              className="scroll-mt-24 text-2xl font-bold tracking-tight text-[var(--akzent)]"
            >
              {feld.titel}
            </h2>
            <p className="mt-1 text-[var(--fg-muted)]">{feld.text}</p>
            <div className="mt-4 space-y-2">
              {feld.module.map((modul) => (
                <details
                  // Beim Wechsel zwischen Suchen und Stöbern neu beginnen,
                  // sonst bliebe hängen, was jemand von Hand auf- oder
                  // zugeklappt hat.
                  key={`${modul.slug}-${nadel === '' ? 'alle' : 'suche'}`}
                  open={nadel !== ''}
                  className="klappe rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-raised)]"
                >
                  <summary className="klappe-kopf rounded-[var(--radius-lg)] p-4">
                    {modul.zeichen}
                    <h3
                      id={`modul-${modul.slug}`}
                      className="scroll-mt-24 text-lg font-semibold leading-snug tracking-tight"
                    >
                      {modul.title}
                    </h3>
                    <span className="mt-0.5 block text-sm text-[var(--fg-muted)]">
                      {modulZeile(modul)}
                    </span>
                    <Icon
                      name="chevronDown"
                      size={20}
                      className="klappe-pfeil shrink-0 text-[var(--fg-muted)]"
                    />
                  </summary>
                  <div className="px-2 pb-3 sm:px-4">
                    <p className="px-3 text-sm text-[var(--fg-muted)]">{modul.summary}</p>
                    <ul className="mt-2">
                      {modul.lektionen.map((lektion) => (
                        <li key={lektion.slug}>
                          <Link
                            href={`/lektion/${lektion.slug}/1`}
                            prefetch={false}
                            className="lektionszeile"
                          >
                            <span className="font-medium">{lektion.title}</span>
                            <span className="flex shrink-0 items-center gap-2 text-sm text-[var(--fg-muted)]">
                              {lektion.stand === 'fertig' ? (
                                <>
                                  <Icon
                                    name="check"
                                    size={18}
                                    strokeWidth={2.5}
                                    className="text-[var(--akzent)]"
                                  />
                                  Fertig
                                </>
                              ) : lektion.stand === 'begonnen' ? (
                                'Begonnen'
                              ) : (
                                `${lektion.minuten} Min.`
                              )}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function modulZeile(modul: BibliothekModul): string {
  const fertig = modul.lektionen.filter((l) => l.stand === 'fertig').length;
  const minuten = modul.lektionen.reduce((summe, l) => summe + l.minuten, 0);
  const anzahl = modul.lektionen.length;
  if (fertig > 0) return `${fertig} von ${anzahl} Lektionen fertig`;
  return `${anzahl} ${anzahl === 1 ? 'Lektion' : 'Lektionen'} · etwa ${minuten} Min.`;
}
