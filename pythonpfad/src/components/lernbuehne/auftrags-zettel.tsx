import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { PERSONEN, type BetriebAnderswo, type BetriebsPerson } from '@/lib/betrieb';
import { ZUSTAND_NAME, type LernZustand } from '@/lib/learning-stage';
import { BuehnenSymbol } from './buehnen-symbole';

/**
 * Aufträge aus dem Betrieb, in allen drei Fachanwendungen gleich gezeichnet:
 * ein Zettel mit Absender, Nachricht und Zielen zum Abhaken. Ist alles
 * geschafft, sitzt der Stempel darauf.
 *
 * Der Zettel ist Papier und keine Handlung. Alles, was man antippen kann,
 * steht darunter oder ist eines der Ziele.
 */

export interface ZettelZiel {
  text: string;
  /** `undefined`, wenn die App dieses Ziel nicht einzeln prüft. */
  erledigt?: boolean;
  href?: string;
}

/** Wer den Auftrag gibt: rundes Zeichen, Name, Aufgabe im Betrieb. */
export function Absender({
  von,
  klein = false,
}: {
  von: BetriebsPerson;
  klein?: boolean;
}): React.ReactElement {
  const person = PERSONEN[von];
  return (
    <span className="lp-stage-by" data-klein={klein}>
      <span aria-hidden="true" className="lp-stage-by-sign">
        {person.kuerzel}
      </span>
      <span className="min-w-0">
        <span className="lp-stage-by-name">{person.name}</span>
        <span className="lp-stage-by-role">
          <span className="sr-only">, </span>
          {person.aufgabe}
        </span>
      </span>
    </span>
  );
}

export function AuftragsZettel({
  ueberschrift = 'Der Auftrag',
  id = 'auftrag',
  von,
  nachricht,
  zielTitel = 'Das soll am Ende stimmen',
  ziele,
  erledigt,
  children,
}: {
  ueberschrift?: string;
  /** Kennung der Überschrift, zugleich Sprungziel. */
  id?: string;
  von: BetriebsPerson;
  nachricht: ReactNode;
  zielTitel?: string;
  /** Fehlen sie, bringt die App ihre Liste als `children` selbst mit. */
  ziele?: readonly ZettelZiel[];
  erledigt: boolean;
  children?: ReactNode;
}): React.ReactElement {
  return (
    <section aria-labelledby={id} className="lp-stage lp-stage-slip" data-erledigt={erledigt}>
      <div className="lp-stage-slip-head">
        <Absender von={von} />
        {erledigt ? <span className="lp-stage-slip-stamp lp-stage-stamp">Erledigt</span> : null}
      </div>
      <h2 id={id} className="lp-stage-h">
        {ueberschrift}
      </h2>
      <div className="lp-stage-slip-text">{nachricht}</div>
      {ziele ? (
        <div className="lp-stage-slip-goals">
          <h3 className="lp-stage-slip-goals-title">{zielTitel}</h3>
          <ul>
            {ziele.map((ziel) => (
              <li key={ziel.text}>
                <ZielZeile ziel={ziel} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Das eckige Kästchen, leer oder abgehakt. Schmuck: Der Stand steht als Text daneben. */
export function Haekchen({ gesetzt }: { gesetzt: boolean }): React.ReactElement {
  return (
    <span aria-hidden="true" className="lp-stage-tick" data-zustand={gesetzt ? 'fertig' : 'offen'}>
      {gesetzt ? <BuehnenSymbol name="haken" groesse={14} strich={3} /> : null}
    </span>
  );
}

function ZielZeile({ ziel }: { ziel: ZettelZiel }): React.ReactElement {
  const inhalt = (
    <>
      <Haekchen gesetzt={ziel.erledigt === true} />
      <span className="min-w-0">
        {ziel.text}
        {ziel.erledigt === undefined ? null : (
          <span className="sr-only">{ziel.erledigt ? ', erledigt' : ', noch offen'}</span>
        )}
      </span>
    </>
  );
  return ziel.href ? (
    <Link href={ziel.href} prefetch={false} className="lp-stage-goal">
      {inhalt}
    </Link>
  ) : (
    <span className="lp-stage-goal">{inhalt}</span>
  );
}

/** Ein Auftrag in der Übersicht. Die ganze Karte ist das Ziel. */
export function AuftragsKarte({
  href,
  von,
  titel,
  text,
  angabe,
  zustand,
  empfohlen = false,
  stil,
}: {
  href: string;
  von: BetriebsPerson;
  titel: string;
  text: string;
  /** Umfang oder Stand in Worten, etwa „2 von 4 Zielen“. */
  angabe: string;
  zustand: LernZustand;
  /** Höchstens eine Karte je Seite: der Auftrag, der jetzt passt. */
  empfohlen?: boolean;
  stil?: Record<string, string>;
}): React.ReactElement {
  return (
    <Link
      href={href}
      prefetch={false}
      style={stil as CSSProperties | undefined}
      data-zustand={zustand}
      data-empfohlen={empfohlen}
      className="lp-stage lp-stage-slip lp-stage-slip-card"
    >
      <span className="lp-stage-slip-head">
        <Absender von={von} klein />
        {zustand === 'fertig' ? <span className="lp-stage-slip-stamp">Erledigt</span> : null}
      </span>
      <span className="lp-stage-slip-title">{titel}</span>
      <span className="lp-stage-slip-note">{text}</span>
      <span className="lp-stage-slip-foot">
        {empfohlen ? <span className="lp-stage-slip-tip">Passt jetzt</span> : null}
        {zustand === 'fertig' ? null : <span className="sr-only">{ZUSTAND_NAME[zustand]}, </span>}
        {angabe}
      </span>
    </Link>
  );
}

/** Derselbe Betrieb in den anderen Pfaden. Ohne Adressen bleibt es still. */
export function BetriebAnderswoListe({
  orte,
}: {
  orte: readonly BetriebAnderswo[];
}): React.ReactElement | null {
  if (orte.length === 0) return null;
  return (
    <section aria-labelledby="betrieb-anderswo" className="lp-stage">
      <h2 id="betrieb-anderswo" className="lp-stage-h">
        Derselbe Betrieb, andere Werkzeuge
      </h2>
      <ul className="lp-stage-elsewhere">
        {orte.map((ort) => (
          <li key={ort.href}>
            <a href={ort.href} className="lp-stage-elsewhere-link">
              <span className="lp-stage-row-title">{ort.name}</span>
              <span className="lp-stage-elsewhere-text">{ort.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
