'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { SqlEditor } from '@/components/editor/sql-editor';
import { ErgebnisTabelle } from '@/components/sql/ergebnis-tabelle';
import { FehlerAnzeige } from '@/components/sql/fehler-anzeige';
import {
  Badge,
  Button,
  Callout,
  Card,
  CodeBlock,
  cx,
  inputClass,
} from '@/components/ui/primitives';
import { Icon } from '@/components/ui/icon';
import { Zeilentext } from '@/components/inhalt/lektionstext';
import { ART_NAME } from '@/domain/aufgabe/art';
import { antwortform, type Antwort, type Bewertung } from '@/domain/aufgabe/bewertung';
import type { Aufgabenart } from '@/content/typen';
import type { UebungsDatensatz } from '@/domain/sql/schema';
import type { Resultset } from '@/domain/sql/resultset';
import {
  gibAufgabeAb,
  meldeSelbsteinschaetzung,
  zeigeLoesung,
  type Abgabeantwort,
  type Loesungsantwort,
} from '@/server/actions/aufgabe-actions';
import type { Lektionsstand } from '@/server/lernen/lektionsstand';

/**
 * Eine Aufgabe bearbeiten.
 *
 * Der Aufbau ist für alle Arten derselbe: Frage, Eingabe, Hinweisleiter,
 * Abgabe, Rückmeldung. Nur das Eingabefeld wechselt. Wer zwischen einer
 * Auswahlaufgabe und einer Schreibaufgabe wechselt, soll sich nicht neu
 * zurechtfinden müssen.
 *
 * **Die Hinweise stehen neben dem Absenden, nicht dahinter.** Ein Hinweis
 * ist keine Belohnung für einen Fehlversuch und kostet nichts; ihn erst nach
 * dem Scheitern anzubieten, erzieht dazu, auf gut Glück abzuschicken. Wie viele
 * Hinweise genutzt wurden, wird festgehalten – nicht als Abzug, sondern damit
 * die Wiederholungsplanung weiß, wie selbstständig es lief.
 *
 * **Die Lösung liegt hinter der Leiter.** Sie ist kein verbotener Bereich; sie
 * kommt nur nicht vor den Hinweisen, weil sie danach etwas erklärt und davor
 * nur etwas beendet.
 */

export interface AufgabenAnsicht {
  slug: string;
  art: Aufgabenart;
  titel: string;
  aufgabenstellung: string;
  /** Nur, was zur Anzeige gebraucht wird - nie die richtige Antwort. */
  optionen: readonly string[];
  startSql: string;
  hinweise: readonly string[];
  hatLoesung: boolean;
}

/** Eine Aufgabe als Karte in einer Liste, für Üben und Wiederholen. */
export function AufgabenKarte({
  nummer,
  als = 'li',
  ...aufgabe
}: AufgabeProps & {
  nummer: number;
  /** `div`, wenn die Karte schon in einem Listeneintrag steht. */
  als?: 'li' | 'div';
}): React.ReactElement {
  return (
    <Card as={als}>
      <div className="flex gap-3">
        <span className="pt-1 text-sm font-bold text-[var(--text-muted)] tabular-nums">
          {nummer}.
        </span>
        <div className="min-w-0 flex-1">
          <Aufgabe {...aufgabe} />
        </div>
      </div>
    </Card>
  );
}

interface AufgabeProps {
  aufgabe: AufgabenAnsicht;
  datensatz?: UebungsDatensatz;
  /** Saß der letzte Versuch? Steht als Marke am Titel, auch beim Wiederkommen. */
  geloest?: boolean;
  /** Nach jeder Abgabe, die in den Verlauf ging: der neue Stand der Lektion. */
  beiNeuemStand?: (stand: Lektionsstand) => void;
  /** Ebene der Überschrift, passend zur Seite, auf der die Aufgabe steht. */
  ebene?: 2 | 3;
}

export function Aufgabe({
  aufgabe,
  datensatz,
  geloest = false,
  beiNeuemStand,
  ebene = 3,
}: AufgabeProps): React.ReactElement {
  const Titel = ebene === 2 ? 'h2' : 'h3';
  const form = antwortform(aufgabe.art);

  const [gewaehlt, setGewaehlt] = useState<number[]>([]);
  const [reihenfolge, setReihenfolge] = useState<number[]>(() =>
    aufgabe.optionen.map((_option, index) => index),
  );
  const [zahl, setZahl] = useState('');
  const [text, setText] = useState('');
  const [sql, setSql] = useState(aufgabe.startSql);

  const [offeneHinweise, setOffeneHinweise] = useState(0);
  const [bewertung, setBewertung] = useState<Bewertung | null>(null);
  const [ergebnis, setErgebnis] = useState<Resultset | null>(null);
  const [ausfuehrung, setAusfuehrung] = useState<Abgabeantwort['ausfuehrung'] | null>(null);
  const [loesung, setLoesung] = useState<Loesungsantwort | null>(null);
  const [eingeschaetzt, setEingeschaetzt] = useState(false);
  const [laeuft, starte] = useTransition();

  /*
   * Wann die Bearbeitung begann. Für die Dauer im Verlauf; sie sagt mehr über
   * eine Aufgabe aus als jede Selbsteinschätzung.
   *
   * Die Uhr wird im Effekt gestellt und nicht beim Rendern: `Date.now()` im
   * Rumpf einer Komponente liefert bei jedem Rendern etwas anderes, und React
   * darf beliebig oft rendern.
   */
  const begonnen = useRef<number | null>(null);
  useEffect(() => {
    begonnen.current = Date.now();
  }, []);

  function bisherigeDauerMs(): number {
    if (begonnen.current === null) return 0;
    return Math.min(Date.now() - begonnen.current, 6 * 60 * 60 * 1000);
  }

  function baueAntwort(): Antwort {
    switch (form) {
      case 'auswahl':
        return { art: 'auswahl', gewaehlt };
      case 'reihenfolge':
        return { art: 'reihenfolge', reihenfolge };
      case 'zahl':
        return { art: 'zahl', wert: zahl.trim() === '' ? -1 : Number.parseInt(zahl, 10) };
      case 'text':
        return { art: 'text', text };
      case 'sql':
        return { art: 'sql', sql };
    }
  }

  function absenden(): void {
    /*
     * Die alte Rückmeldung verschwindet sofort. Bliebe sie stehen, bis die neue
     * da ist, stünde unter der neuen Antwort kurz das Urteil über die alte –
     * für Lernende verwirrend, und ein Test, der auf „Stimmt" oder „Noch nicht"
     * wartet, nähme das alte Urteil für das neue (Review DEV-01, F2).
     */
    setBewertung(null);
    setErgebnis(null);
    setAusfuehrung(null);
    starte(async () => {
      const antwort = await gibAufgabeAb({
        aufgabeSlug: aufgabe.slug,
        antwort: baueAntwort(),
        hinweiseGenutzt: offeneHinweise,
        dauerMs: bisherigeDauerMs(),
      });
      setBewertung(antwort.bewertung);
      setErgebnis(antwort.erwartetesErgebnis ?? null);
      setAusfuehrung(antwort.ausfuehrung ?? null);
      if (antwort.lektion) beiNeuemStand?.(antwort.lektion);
      setEingeschaetzt(false);
    });
  }

  function loesungAnsehen(): void {
    starte(async () => {
      setLoesung(
        await zeigeLoesung({ aufgabeSlug: aufgabe.slug, hinweiseGenutzt: offeneHinweise }),
      );
    });
  }

  function einschaetzen(urteil: 'getroffen' | 'teilweise' | 'daneben'): void {
    starte(async () => {
      const antwort = await meldeSelbsteinschaetzung({
        aufgabeSlug: aufgabe.slug,
        urteil,
        hinweiseGenutzt: offeneHinweise,
        dauerMs: bisherigeDauerMs(),
      });
      setEingeschaetzt(true);
      if (antwort.lektion) beiNeuemStand?.(antwort.lektion);
    });
  }

  return (
    <section aria-labelledby={`aufgabe-${aufgabe.slug}`} className="space-y-5">
      <header>
        <Titel
          id={`aufgabe-${aufgabe.slug}`}
          className={cx(
            'font-bold leading-snug tracking-tight',
            ebene === 2 ? 'text-xl' : 'text-lg',
          )}
        >
          {aufgabe.titel}
        </Titel>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--text-muted)]">
          {geloest ? <Badge tone="success">Gelöst</Badge> : null}
          {ART_NAME[aufgabe.art]}
        </p>
        <p className={cx('mt-3 leading-relaxed', ebene === 2 && 'text-lg')}>
          <Zeilentext text={aufgabe.aufgabenstellung} />
        </p>
      </header>

      {form === 'auswahl' ? (
        <Auswahl
          aufgabe={aufgabe}
          gewaehlt={gewaehlt}
          setGewaehlt={setGewaehlt}
          mehrfach={aufgabe.art === 'MEHRFACHAUSWAHL'}
        />
      ) : null}

      {form === 'reihenfolge' ? (
        <Reihenfolge
          optionen={aufgabe.optionen}
          reihenfolge={reihenfolge}
          setReihenfolge={setReihenfolge}
        />
      ) : null}

      {form === 'zahl' ? (
        <div className="max-w-xs">
          <label
            htmlFor={`${aufgabe.slug}-zahl`}
            className="block text-sm font-semibold text-[var(--text)]"
          >
            Deine Vorhersage: Wie viele Zeilen?
          </label>
          <input
            id={`${aufgabe.slug}-zahl`}
            type="number"
            min={0}
            inputMode="numeric"
            value={zahl}
            onChange={(ereignis) => setZahl(ereignis.target.value)}
            className={`${inputClass} mt-1.5`}
          />
        </div>
      ) : null}

      {form === 'text' ? (
        <div>
          <label
            htmlFor={`${aufgabe.slug}-text`}
            className="block text-sm font-semibold text-[var(--text)]"
          >
            Deine Antwort in eigenen Worten
          </label>
          <textarea
            id={`${aufgabe.slug}-text`}
            rows={4}
            value={text}
            onChange={(ereignis) => setText(ereignis.target.value)}
            className={`${inputClass} mt-1.5 resize-y`}
          />
        </div>
      ) : null}

      {form === 'sql' ? (
        <SqlEditor
          wert={sql}
          beiAenderung={setSql}
          beiAusfuehren={absenden}
          datensatz={datensatz}
        />
      ) : null}

      <Hinweise hinweise={aufgabe.hinweise} offen={offeneHinweise} />

      {/* Hinweise und Lösung stehen neben dem Abgeben, nicht dahinter. */}
      <div className="flex flex-wrap items-center gap-3">
        <Button size={ebene === 2 ? 'lg' : undefined} onClick={absenden} disabled={laeuft}>
          {laeuft ? 'Einen Moment …' : 'Antwort abgeben'}
        </Button>

        {offeneHinweise < aufgabe.hinweise.length ? (
          <Button variant="secondary" onClick={() => setOffeneHinweise((zahl) => zahl + 1)}>
            <Icon name="gluehbirne" size={18} />
            {offeneHinweise === 0 ? 'Ich brauche einen Hinweis' : 'Noch einen Hinweis'}
          </Button>
        ) : null}

        {aufgabe.hatLoesung && loesung?.art !== 'loesung' ? (
          <Button variant="ghost" onClick={loesungAnsehen} disabled={laeuft}>
            Lösung ansehen
          </Button>
        ) : null}
      </div>

      <div aria-live="polite" className="space-y-4 empty:hidden">
        {bewertung ? (
          <Rueckmeldung
            bewertung={bewertung}
            eingeschaetzt={eingeschaetzt}
            beiEinschaetzung={einschaetzen}
            laeuft={laeuft}
          />
        ) : null}

        {ergebnis ? (
          <div>
            <p className="mb-2 text-sm font-semibold">Das tatsächliche Ergebnis:</p>
            <ErgebnisTabelle resultset={ergebnis} />
          </div>
        ) : null}

        {/*
         * Am Ergebnis bewertet: was nicht passt, die Meldung der
         * Datenbank oder das eigene Ergebnis. Das erwartete Ergebnis
         * steht bewusst nicht daneben – es wäre die halbe Lösung, und
         * die liegt hinter der Hinweisleiter.
         */}
        {ausfuehrung && ausfuehrung.abweichungen.length > 0 ? (
          <div>
            <p className="text-sm font-semibold">Was noch nicht passt:</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm">
              {ausfuehrung.abweichungen.map((abweichung) => (
                <li key={abweichung}>{abweichung}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {ausfuehrung?.fehler ? <FehlerAnzeige erklaerung={ausfuehrung.fehler} /> : null}

        {ausfuehrung?.eigenesErgebnis ? (
          <div>
            <p className="mb-2 text-sm font-semibold">Dein Ergebnis:</p>
            <ErgebnisTabelle
              resultset={ausfuehrung.eigenesErgebnis.resultset}
              abgeschnitten={ausfuehrung.eigenesErgebnis.abgeschnitten}
              gelieferteZeilen={ausfuehrung.eigenesErgebnis.gelieferteZeilen}
              dauerMs={ausfuehrung.eigenesErgebnis.dauerMs}
            />
          </div>
        ) : null}

        {loesung?.art === 'gesperrt' ? (
          <Callout tone="info" title="Noch nicht">
            {loesung.hinweis}
          </Callout>
        ) : null}

        {loesung?.art === 'keine' ? <Callout tone="info">{loesung.hinweis}</Callout> : null}

        {loesung?.art === 'loesung' ? (
          <div className="space-y-3">
            {loesung.sql ? <CodeBlock code={loesung.sql} label="Musterlösung" /> : null}
            {loesung.erklaerung ? (
              <Callout tone="info" title="Warum so">
                {loesung.erklaerung}
              </Callout>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

// --- Eingabeformen ---------------------------------------------------------

function Auswahl({
  aufgabe,
  gewaehlt,
  setGewaehlt,
  mehrfach,
}: {
  aufgabe: AufgabenAnsicht;
  gewaehlt: number[];
  setGewaehlt: (wert: number[]) => void;
  mehrfach: boolean;
}): React.ReactElement {
  function umschalten(index: number): void {
    if (!mehrfach) {
      setGewaehlt([index]);
      return;
    }
    setGewaehlt(
      gewaehlt.includes(index) ? gewaehlt.filter((wert) => wert !== index) : [...gewaehlt, index],
    );
  }

  return (
    <fieldset>
      <legend className="text-sm font-semibold">
        {mehrfach ? 'Mehrere Antworten sind richtig.' : 'Eine Antwort ist richtig.'}
      </legend>
      <div className="mt-2 space-y-2">
        {aufgabe.optionen.map((option, index) => (
          <label key={option} className="lp-stage-choice">
            <input
              type={mehrfach ? 'checkbox' : 'radio'}
              name={`${aufgabe.slug}-auswahl`}
              checked={gewaehlt.includes(index)}
              onChange={() => umschalten(index)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Bausteine ordnen – mit Knöpfen, nicht mit Ziehen.
 *
 * Ziehen und Fallenlassen sieht besser aus und schließt jeden aus, der mit der
 * Tastatur arbeitet oder eine grobmotorische Einschränkung hat. Zwei Knöpfe je
 * Zeile tun dasselbe, funktionieren überall und brauchen keine Bibliothek.
 */
function Reihenfolge({
  optionen,
  reihenfolge,
  setReihenfolge,
}: {
  optionen: readonly string[];
  reihenfolge: number[];
  setReihenfolge: (wert: number[]) => void;
}): React.ReactElement {
  function verschiebe(stelle: number, richtung: -1 | 1): void {
    const ziel = stelle + richtung;
    if (ziel < 0 || ziel >= reihenfolge.length) return;
    const neu = [...reihenfolge];
    const eins = neu[stelle];
    const zwei = neu[ziel];
    if (eins === undefined || zwei === undefined) return;
    neu[stelle] = zwei;
    neu[ziel] = eins;
    setReihenfolge(neu);
  }

  return (
    <ol className="space-y-2">
      {reihenfolge.map((index, stelle) => (
        <li
          key={index}
          className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2"
        >
          <span className="text-sm font-bold tabular-nums text-[var(--text-muted)]">
            {stelle + 1}.
          </span>
          <span className="min-w-0 flex-1 font-mono text-[0.9rem]">{optionen[index]}</span>
          <Button
            variant="ghost"
            className="min-h-11 min-w-11 px-0"
            onClick={() => verschiebe(stelle, -1)}
            disabled={stelle === 0}
            aria-label={`„${optionen[index]}" nach oben`}
          >
            <Icon name="hoch" size={20} />
          </Button>
          <Button
            variant="ghost"
            className="min-h-11 min-w-11 px-0"
            onClick={() => verschiebe(stelle, 1)}
            disabled={stelle === reihenfolge.length - 1}
            aria-label={`„${optionen[index]}" nach unten`}
          >
            <Icon name="runter" size={20} />
          </Button>
        </li>
      ))}
    </ol>
  );
}

// --- Hinweise und Rückmeldung ----------------------------------------------

function Hinweise({
  hinweise,
  offen,
}: {
  hinweise: readonly string[];
  offen: number;
}): React.ReactElement | null {
  if (offen === 0) return null;

  return (
    <div role="status" className="lp-stage-idea space-y-3">
      <ol className="space-y-2.5">
        {hinweise.slice(0, offen).map((hinweis, index) => (
          <li key={hinweis} className="flex gap-2.5">
            <Icon
              name="gluehbirne"
              size={18}
              className="mt-1 shrink-0 text-[var(--akzent,var(--accent))]"
            />
            <span>
              <span className="font-semibold">Hinweis {index + 1}: </span>
              {hinweis}
            </span>
          </li>
        ))}
      </ol>
      {offen >= hinweise.length ? (
        <p className="text-sm text-[var(--text-muted)]">
          Mehr Hinweise gibt es nicht – ab hier hilft nur noch die Lösung.
        </p>
      ) : null}
    </div>
  );
}

function Rueckmeldung({
  bewertung,
  eingeschaetzt,
  beiEinschaetzung,
  laeuft,
}: {
  bewertung: Bewertung;
  eingeschaetzt: boolean;
  beiEinschaetzung: (urteil: 'getroffen' | 'teilweise' | 'daneben') => void;
  laeuft: boolean;
}): React.ReactElement {
  switch (bewertung.art) {
    case 'richtig':
      return (
        <Callout tone="success" title="Stimmt">
          {bewertung.begruendung}
        </Callout>
      );

    case 'teilweise':
      return (
        <Callout tone="info" title="Fast">
          {bewertung.begruendung}
        </Callout>
      );

    case 'falsch':
      /*
       * Ton „info" und nicht „fehler": Eine falsche Antwort auf eine
       * Übungsaufgabe ist kein Fehler, sondern der übliche Weg dorthin. Rot
       * wäre für kaputte Dinge reserviert.
       */
      return (
        <Callout tone="info" title="Noch nicht">
          {bewertung.begruendung}
        </Callout>
      );

    case 'selbst-vergleichen':
      return (
        <div className="space-y-3">
          <Callout tone="info" title="So hätte man es sagen können">
            {bewertung.musterantwort}
          </Callout>
          {eingeschaetzt ? (
            <p className="text-sm text-[var(--text-muted)]">
              Notiert. Deine Einschätzung fließt in die Wiederholungen ein.
            </p>
          ) : (
            <div>
              <p className="text-sm font-semibold">Hat deine Antwort das getroffen?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={laeuft}
                  onClick={() => beiEinschaetzung('getroffen')}
                >
                  Ja, im Kern
                </Button>
                <Button
                  variant="secondary"
                  disabled={laeuft}
                  onClick={() => beiEinschaetzung('teilweise')}
                >
                  Teilweise
                </Button>
                <Button
                  variant="secondary"
                  disabled={laeuft}
                  onClick={() => beiEinschaetzung('daneben')}
                >
                  Nein, daneben
                </Button>
              </div>
            </div>
          )}
        </div>
      );

    case 'braucht-ausfuehrung':
      return (
        <Callout tone="info" title="Geprüft, aber nicht ausgeführt">
          {bewertung.begruendung}
        </Callout>
      );

    case 'abgelehnt':
      return (
        <Callout tone="caution" title="Das passt nicht zur Aufgabe">
          {bewertung.begruendung}
        </Callout>
      );

    case 'leer':
      return <Callout tone="info">{bewertung.begruendung}</Callout>;
  }
}
