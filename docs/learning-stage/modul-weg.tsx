import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { modulStand, ZUSTAND_NAME, type LernZustand } from '@/lib/learning-stage';
import { BuehnenSymbol } from './buehnen-symbole';

/** Ein Modul mit dem Stand der angemeldeten Person. */
export interface WegModul {
  slug: string;
  titel: string;
  text: string;
  stil: Record<string, string>;
  lektionen: readonly {
    slug: string;
    titel: string;
    href: string;
    minuten: number;
    zustand: LernZustand;
  }[];
}

/**
 * Module als Weg von Zeichen zu Zeichen. Offen ist nur das Modul, an dem man
 * gerade arbeitet; alle anderen zeigen ihren Stand in einer Zeile und klappen
 * auf Wunsch auf. So passt auch ein langer Pfad auf wenige Bildschirme.
 */
export function ModulWeg({
  module,
  aktuell,
  verbunden = true,
  zeichen,
}: {
  module: readonly WegModul[];
  /** Kennung des Moduls, das offen stehen soll. */
  aktuell?: string;
  /** Linie von Zeichen zu Zeichen. Nur, wo die Reihenfolge etwas bedeutet. */
  verbunden?: boolean;
  /** Das Modulzeichen der App in der Größe `md`. */
  zeichen: (slug: string, zustand: LernZustand) => ReactNode;
}): React.ReactElement {
  return (
    <ol className="lp-stage lp-stage-path" data-verbunden={verbunden}>
      {module.map((modul) => {
        const { fertig, gesamt, zustand } = modulStand(modul.lektionen);
        const minuten = modul.lektionen.reduce((summe, l) => summe + l.minuten, 0);
        return (
          <li
            key={modul.slug}
            id={`modul-${modul.slug}`}
            data-zustand={zustand}
            style={modul.stil as CSSProperties}
            className="lp-stage"
          >
            <details open={modul.slug === aktuell} className="lp-stage-fold">
              <summary className="lp-stage-fold-head">
                {zeichen(modul.slug, zustand)}
                <h3 className="lp-stage-fold-title">{modul.titel}</h3>
                <span className="lp-stage-fold-meta">
                  {zustand === 'fertig'
                    ? `Fertig · ${gesamt} Lektionen`
                    : `${fertig} von ${gesamt} Lektionen · etwa ${minuten} Min.`}
                </span>
                <BuehnenSymbol name="pfeil" groesse={20} className="lp-stage-fold-arrow" />
              </summary>
              <div className="lp-stage-path-body">
                <p className="lp-stage-path-text">{modul.text}</p>
                <LektionsZeilen lektionen={modul.lektionen} />
              </div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}

/** Lektionen eines Moduls: Stand als Form und als Wort, die ganze Zeile führt hin. */
export function LektionsZeilen({
  lektionen,
}: {
  lektionen: WegModul['lektionen'];
}): React.ReactElement {
  return (
    <ul className="lp-stage-rows">
      {lektionen.map((lektion) => (
        <li key={lektion.slug}>
          <Link href={lektion.href} prefetch={false} className="lp-stage-row">
            <span aria-hidden="true" data-zustand={lektion.zustand} className="lp-stage-mark">
              {lektion.zustand === 'fertig' ? (
                <BuehnenSymbol name="haken" groesse={14} strich={3} />
              ) : null}
            </span>
            <span className="lp-stage-row-title">{lektion.titel}</span>{' '}
            <span className="lp-stage-row-note">
              {lektion.zustand === 'offen'
                ? `${lektion.minuten} Min.`
                : ZUSTAND_NAME[lektion.zustand]}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
