'use client';

import { useId, useState } from 'react';
import { Button, Callout, inputClass } from '@/components/ui/primitives';
import { LabCompleteButton } from './lab-complete-button';
import { ScrollBereich } from './scroll-bereich';
import { httpApiClientConfigSchema, type HttpApiClientConfig } from '@/domain/labs/http-api-config';
import {
  anfrageAlsText,
  antwortAlsText,
  API_HOST,
  INHALTSTYPEN,
  METHODEN,
  neuerVerlauf,
  SCHLUESSEL,
  sende,
  type Anfrage,
  type Auftrag,
  type Ergebnis,
  type Inhaltstyp,
  type Methode,
  type Schluessel,
  type Verlauf,
} from '@/domain/http-api/simulator';

type Aufgabe = HttpApiClientConfig['aufgaben'][number];

const SCHLUESSEL_TEXT: Record<Schluessel, string> = {
  keiner: 'Kein Schlüssel',
  lesen: 'Leseschlüssel',
  schreiben: 'Schreibschlüssel',
};

const INHALTSTYP_TEXT: Record<Inhaltstyp, string> = {
  keiner: 'Kein Content-Type',
  'application/json': 'application/json',
  'text/plain': 'text/plain',
};

function HttpText({ titel, text }: { titel: string; text: string }): React.ReactElement {
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{titel}</p>
      <ScrollBereich beschriftung={titel}>
        <pre className="min-w-max bg-ink-900 p-4 font-mono text-xs leading-relaxed text-ink-50">
          {text}
        </pre>
      </ScrollBereich>
    </div>
  );
}

function Auswahl<T extends string>({
  id,
  label,
  wert,
  werte,
  text,
  onChange,
}: {
  id: string;
  label: string;
  wert: T;
  werte: readonly T[];
  text: (wert: T) => string;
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
        onChange={(e) => {
          const gewaehlt = werte.find((w) => w === e.target.value);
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
    </div>
  );
}

function Werkbank({
  aufgabe,
  startbestand,
  onGeloest,
}: {
  aufgabe: Aufgabe;
  startbestand: readonly Auftrag[];
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [anfrage, setAnfrage] = useState<Anfrage>(aufgabe.start);
  const [verlauf, setVerlauf] = useState<Verlauf>(() => neuerVerlauf(startbestand));
  const [letzte, setLetzte] = useState<{
    nummer: number;
    ergebnis: Ergebnis;
    geloest: boolean;
    zwischenstand: string | null;
  } | null>(null);
  const [tippOffen, setTippOffen] = useState(false);

  function aendern(teil: Partial<Anfrage>): void {
    setAnfrage((alt) => ({ ...alt, ...teil }));
  }

  function senden(): void {
    const schritt = sende(aufgabe.ziel, verlauf, anfrage);
    setVerlauf(schritt.verlauf);
    setLetzte((alt) => ({
      nummer: (alt?.nummer ?? 0) + 1,
      ergebnis: schritt.ergebnis,
      geloest: schritt.geloest,
      zwischenstand: schritt.zwischenstand,
    }));
    if (schritt.geloest) onGeloest();
  }

  function neuStarten(): void {
    setAnfrage(aufgabe.start);
    setVerlauf(neuerVerlauf(startbestand));
    setLetzte(null);
  }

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
        <div className="grid gap-4 sm:grid-cols-[9rem_1fr]">
          <Auswahl<Methode>
            id={`${id}-methode`}
            label="Methode"
            wert={anfrage.methode}
            werte={METHODEN}
            text={(m) => m}
            onChange={(methode) => aendern({ methode })}
          />
          <div className="space-y-1.5">
            <label htmlFor={`${id}-ziel`} className="block text-sm font-semibold">
              Pfad und Query
            </label>
            <input
              id={`${id}-ziel`}
              value={anfrage.ziel}
              onChange={(e) => aendern({ ziel: e.target.value })}
              aria-describedby={`${id}-host`}
              maxLength={200}
              spellCheck={false}
              autoCapitalize="none"
              autoComplete="off"
              className={`${inputClass} font-mono`}
            />
            <p id={`${id}-host`} className="text-xs text-[var(--fg-muted)]">
              auf https://{API_HOST}
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Auswahl<Schluessel>
            id={`${id}-schluessel`}
            label="API-Schlüssel"
            wert={anfrage.schluessel}
            werte={SCHLUESSEL}
            text={(s) => SCHLUESSEL_TEXT[s]}
            onChange={(schluessel) => aendern({ schluessel })}
          />
          <Auswahl<Inhaltstyp>
            id={`${id}-inhaltstyp`}
            label="Content-Type"
            wert={anfrage.inhaltstyp}
            werte={INHALTSTYPEN}
            text={(t) => INHALTSTYP_TEXT[t]}
            onChange={(inhaltstyp) => aendern({ inhaltstyp })}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-body`} className="block text-sm font-semibold">
            Body
          </label>
          <textarea
            id={`${id}-body`}
            value={anfrage.body}
            onChange={(e) => aendern({ body: e.target.value })}
            rows={5}
            maxLength={1000}
            spellCheck={false}
            className={`${inputClass} font-mono`}
          />
        </div>

        <HttpText titel="Deine Anfrage als HTTP-Text" text={anfrageAlsText(anfrage)} />

        <div className="flex flex-wrap gap-3">
          <Button type="submit">Anfrage senden</Button>
          <Button type="button" variant="secondary" onClick={neuStarten}>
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

      {letzte ? (
        <div className="space-y-4 border-t border-[var(--border)] pt-4">
          {letzte.ergebnis.art === 'antwort' ? (
            <HttpText
              titel={`Antwort auf Anfrage ${letzte.nummer}`}
              text={antwortAlsText(letzte.ergebnis.antwort)}
            />
          ) : null}
          <Callout
            key={letzte.nummer}
            live
            tone={
              letzte.geloest
                ? 'success'
                : letzte.ergebnis.art === 'antwort' && letzte.ergebnis.antwort.status < 400
                  ? 'info'
                  : 'warning'
            }
            title={
              letzte.geloest
                ? 'Aufgabe gelöst'
                : letzte.ergebnis.art === 'antwort'
                  ? `${letzte.ergebnis.antwort.status} ${letzte.ergebnis.antwort.grund}`
                  : 'Zeitüberschreitung, keine Antwort'
            }
          >
            <p>
              {letzte.ergebnis.art === 'antwort'
                ? letzte.ergebnis.antwort.erklaerung
                : letzte.ergebnis.erklaerung}
            </p>
            {letzte.zwischenstand ? <p className="mt-2">{letzte.zwischenstand}</p> : null}
            {letzte.geloest ? <p className="mt-2">{aufgabe.fazit}</p> : null}
          </Callout>
        </div>
      ) : null}
    </section>
  );
}

/**
 * HTTP-Labor: Anfragen an eine erfundene API zusammensetzen und die Antwort
 * lesen. Alles rechnet im Browser (`domain/http-api/simulator.ts`), es geht
 * keine Anfrage hinaus.
 */
export function HttpApiLab({
  config,
  onCompleteAction,
}: {
  config: unknown;
  onCompleteAction: () => Promise<boolean>;
}): React.ReactElement {
  const [cfg] = useState(() => httpApiClientConfigSchema.parse(config));
  const [aktiv, setAktiv] = useState(0);
  const [geloest, setGeloest] = useState<ReadonlySet<string>>(() => new Set());
  const aufgabe = cfg.aufgaben[aktiv] ?? cfg.aufgaben[0];
  if (!aufgabe) return <p>Keine Aufgaben verfügbar.</p>;
  const alleGeloest = cfg.aufgaben.every((a) => geloest.has(a.id));

  return (
    <div className="space-y-5">
      <Callout tone="info" title="Simulation ohne Netzwerk">
        Die Werkstatt-API ist erfunden. Jede Antwort entsteht in deinem Browser, es wird nichts
        verschickt, und die Schlüssel sind Beispiele.
      </Callout>

      <nav aria-label="Aufgaben des Labors">
        <ol className="grid gap-2 sm:grid-cols-2">
          {cfg.aufgaben.map((a, i) => (
            <li key={a.id}>
              <button
                type="button"
                aria-current={i === aktiv ? 'step' : undefined}
                onClick={() => setAktiv(i)}
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border px-3 py-2 text-left text-sm ${
                  i === aktiv
                    ? 'border-[var(--fg)] bg-[var(--bg-raised)] font-semibold'
                    : 'border-[var(--border)]'
                }`}
              >
                <span>
                  {i + 1}. {a.titel}
                </span>
                {geloest.has(a.id) ? (
                  <span className="shrink-0 font-mono text-xs">✓ gelöst</span>
                ) : null}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <Werkbank
        key={aufgabe.id}
        aufgabe={aufgabe}
        startbestand={cfg.startbestand}
        onGeloest={() => setGeloest((alt) => new Set([...alt, aufgabe.id]))}
      />

      <div className="border-t border-[var(--border)] pt-4">
        {alleGeloest ? (
          <LabCompleteButton label="Lab abschließen" onCompleteAction={onCompleteAction} />
        ) : (
          <p className="text-sm text-[var(--fg-muted)]" role="status">
            {geloest.size} von {cfg.aufgaben.length} Aufgaben gelöst.
          </p>
        )}
      </div>
    </div>
  );
}
