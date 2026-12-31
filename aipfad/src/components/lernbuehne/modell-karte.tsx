'use client';

import { useId, type CSSProperties, type ReactNode } from 'react';
import { BuehnenSymbol } from './buehnen-symbole';

/**
 * Kleine Modelle: etwas zum Drehen und Drücken, direkt in der Idee einer
 * Lektion. Diese Datei bringt Karte, Regler, Wahl und Programmzeilen mit. Was
 * ein Modell zeigt und rechnet, bleibt in der App.
 *
 * Kanonische Quelle: docs/learning-stage/modell-karte.tsx.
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
  bedienung: ReactNode;
  children: ReactNode;
  urteil: string;
  hinweis?: string;
}): React.ReactElement {
  const id = useId();
  return (
    <section aria-labelledby={id} data-modell className="lp-stage-model">
      <h2 id={id} className="lp-stage-model-title">
        <BuehnenSymbol name="modell" groesse={22} className="lp-stage-icon" />
        {titel}
      </h2>
      <p>{auftrag}</p>
      <div className="lp-stage-model-controls">{bedienung}</div>
      <div>{children}</div>
      <p role="status" className="lp-stage-model-verdict">
        {urteil}
      </p>
      {hinweis ? <p className="lp-stage-model-note">{hinweis}</p> : null}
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
    <div className="lp-stage-model-control">
      <div className="lp-stage-model-label">
        <label htmlFor={id}>{name}</label>
        {/* Vorgelesen wird der Wert am Regler selbst (aria-valuetext), hier nur gezeigt. */}
        <span aria-hidden="true" className="lp-stage-model-value">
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
        className="lp-stage-slider"
        style={{ '--stand': (wert - min) / (max - min) } as CSSProperties}
      />
    </div>
  );
}

/** Eine von wenigen Möglichkeiten, alle gleichzeitig sichtbar. */
export function Wahl<T extends string>({
  name,
  moeglichkeiten,
  wert,
  onWert,
  code = false,
}: {
  name: string;
  moeglichkeiten: readonly { wert: T; text: string }[];
  wert: T;
  onWert: (wert: T) => void;
  /** Beschriftungen sind Programmtext. */
  code?: boolean;
}): React.ReactElement {
  const id = useId();
  return (
    <fieldset className="lp-stage-model-choices">
      <legend>{name}</legend>
      <div>
        {moeglichkeiten.map((moeglichkeit) => (
          <label key={moeglichkeit.wert} className="lp-stage-choice" data-klein>
            <input
              type="radio"
              name={id}
              value={moeglichkeit.wert}
              checked={moeglichkeit.wert === wert}
              onChange={() => onWert(moeglichkeit.wert)}
            />
            {code ? <code>{moeglichkeit.text}</code> : moeglichkeit.text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export interface ProgrammZeile {
  code: string;
  /** Was mit dieser Zeile gerade geschieht, in Worten. */
  notiz?: string;
  /** `an`: läuft gerade. `aus`: kommt nicht dran. */
  stand?: 'an' | 'aus';
  /** Einrückung in Ebenen. */
  tiefe?: number;
}

/** Wenige Zeilen Programm, jede mit ihrem Zustand in Worten daneben. */
export function ProgrammZeilen({
  label,
  zeilen,
}: {
  label: string;
  zeilen: readonly ProgrammZeile[];
}): React.ReactElement {
  return (
    <ol aria-label={label} className="lp-stage-lines">
      {zeilen.map((zeile, i) => (
        <li key={i} data-stand={zeile.stand}>
          <code style={{ '--tiefe': zeile.tiefe ?? 0 } as CSSProperties}>{zeile.code}</code>
          {zeile.notiz ? <span className="lp-stage-lines-note">{zeile.notiz}</span> : null}
        </li>
      ))}
    </ol>
  );
}
