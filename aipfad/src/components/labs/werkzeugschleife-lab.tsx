'use client';

import { useId, useState } from 'react';
import { Button, Callout } from '@/components/ui/primitives';
import { AufgabenLeiste } from './aufgaben-leiste';
import { LabCompleteButton } from './lab-complete-button';
import {
  werkzeugschleifeClientConfigSchema,
  type WerkzeugschleifeClientConfig,
} from '@/domain/labs/werkzeugschleife-config';
import {
  fuehreAus,
  type Einstellungen,
  type Fallergebnis,
  type Lauf,
  type Schalter,
  type Schritt,
} from '@/domain/tool-calling/schleife';

type Aufgabe = WerkzeugschleifeClientConfig['aufgaben'][number];

/** Optionen sind ganze Sätze; ein Auswahlfeld würde sie am Telefon abschneiden. */
function SchalterFeld({
  name,
  schalter,
  wert,
  onWahl,
}: {
  name: string;
  schalter: Schalter;
  wert: string | undefined;
  onWahl: (optionId: string) => void;
}): React.ReactElement {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{schalter.name}</legend>
      {schalter.optionen.map((o) => (
        <label
          key={o.id}
          className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border p-3 text-sm ${
            o.id === wert ? 'border-[var(--fg)] bg-[var(--bg-raised)]' : 'border-[var(--border)]'
          }`}
        >
          <input
            type="radio"
            name={name}
            value={o.id}
            checked={o.id === wert}
            onChange={() => onWahl(o.id)}
            className="mt-0.5 size-5 shrink-0"
          />
          <span className="min-w-0">{o.text}</span>
        </label>
      ))}
    </fieldset>
  );
}

const WER: Record<Schritt['art'], string> = {
  aufruf: 'Modell',
  ergebnis: 'Programm',
  rueckfrage: 'Programm',
  person: 'Person',
  antwort: 'Modell',
  abgelehnt: 'API',
  programm: 'Programm',
};

function Code({ children }: { children: React.ReactNode }): React.ReactElement {
  return <code className="block break-words font-mono text-xs leading-relaxed">{children}</code>;
}

function SchrittInhalt({ schritt }: { schritt: Schritt }): React.ReactElement {
  switch (schritt.art) {
    case 'aufruf':
      return (
        <>
          {schritt.aufrufe.map((a) => (
            <Code key={a.id}>
              {a.id}: {a.werkzeug}({JSON.stringify(a.argumente)})
            </Code>
          ))}
        </>
      );
    case 'ergebnis':
      return (
        <>
          {schritt.ergebnisse.map((e) => (
            <Code key={e.zu}>
              {e.fehler ? 'Fehler' : 'Ergebnis'} zu {e.zu}: {e.text === '' ? '(leer)' : e.text}
            </Code>
          ))}
        </>
      );
    case 'rueckfrage':
      return (
        <>
          <p>Zeigt an: {schritt.text}</p>
          <p>Antwort der Person: {schritt.antwort}</p>
        </>
      );
    case 'abgelehnt':
      return <Code>{schritt.text}</Code>;
    default:
      return <p>{schritt.text}</p>;
  }
}

function FallKarte({ ergebnis }: { ergebnis: Fallergebnis }): React.ReactElement {
  const id = useId();
  const { fall, verlauf, anfragen } = ergebnis;
  return (
    <li>
      <section
        aria-labelledby={id}
        className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] p-4"
      >
        <h3
          id={id}
          className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold"
        >
          <span>{fall.titel}</span>
          <span className="font-mono text-xs">
            {verlauf.bestanden ? '✓ bestanden' : '✗ nicht bestanden'}
          </span>
        </h3>
        <ol className="space-y-2 border-l-2 border-[var(--border)] pl-3 text-sm">
          <li>
            <p className="font-mono text-xs text-[var(--fg-muted)]">Person</p>
            <p>{fall.frage}</p>
          </li>
          {verlauf.schritte.map((schritt, i) => (
            // Verläufe sind fest vorgegeben, die Position ist ihre Kennung.
            <li key={i}>
              <p className="font-mono text-xs text-[var(--fg-muted)]">{WER[schritt.art]}</p>
              <SchrittInhalt schritt={schritt} />
            </li>
          ))}
        </ol>
        <p className="text-sm">{verlauf.hinweis}</p>
        <p className="text-xs text-[var(--fg-muted)]">
          Anfragen an das Modell: <span className="font-mono">{anfragen}</span>
        </p>
      </section>
    </li>
  );
}

function Werkbank({
  aufgabe,
  onGeloest,
}: {
  aufgabe: Aufgabe;
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [wahl, setWahl] = useState<Einstellungen>(aufgabe.start);
  const [letzter, setLetzter] = useState<{
    nummer: number;
    wahl: Einstellungen;
    lauf: Lauf;
  } | null>(null);
  const [tippOffen, setTippOffen] = useState(false);

  const veraltet = letzter !== null && letzter.wahl !== wahl;
  const bestanden = letzter?.lauf.ergebnisse.filter((e) => e.verlauf.bestanden).length ?? 0;

  function ausfuehren(): void {
    const lauf = fuehreAus(aufgabe.faelle, wahl);
    if (!lauf) return;
    setLetzter((alt) => ({ nummer: (alt?.nummer ?? 0) + 1, wahl, lauf }));
    if (lauf.geloest) onGeloest();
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

      <div className="space-y-1 text-sm">
        <h3 className="font-semibold">Werkzeuge</h3>
        <ul className="space-y-1">
          {aufgabe.werkzeuge.map((w) => (
            <li key={w.name}>
              <code className="font-mono text-xs">{w.name}</code>{' '}
              <span className="text-[var(--fg-muted)]">{w.zweck}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-1 text-sm">
        <h3 className="font-semibold">Testfälle</h3>
        <ul className="space-y-2">
          {aufgabe.faelle.map((f) => (
            <li key={f.id}>
              „{f.frage}“ <span className="text-[var(--fg-muted)]">{f.erwartet}</span>
            </li>
          ))}
        </ul>
      </div>

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          ausfuehren();
        }}
      >
        {aufgabe.schalter.map((s) => (
          <SchalterFeld
            key={s.id}
            name={`${id}-${s.id}`}
            schalter={s}
            wert={wahl[s.id]}
            onWahl={(optionId) => setWahl((alt) => ({ ...alt, [s.id]: optionId }))}
          />
        ))}

        <div className="flex flex-wrap gap-3">
          <Button type="submit">Testfälle ausführen</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setWahl(aufgabe.start);
              setLetzter(null);
            }}
          >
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

      {letzter ? (
        <div className="space-y-4 border-t border-[var(--border)] pt-4">
          <Callout
            key={letzter.nummer}
            live
            tone={letzter.lauf.geloest ? 'success' : 'warning'}
            title={letzter.lauf.geloest ? 'Aufgabe gelöst' : 'Noch nicht gelöst'}
          >
            <p>
              Durchlauf {letzter.nummer}: {bestanden} von {letzter.lauf.ergebnisse.length}{' '}
              Testfällen bestanden.
            </p>
            {letzter.lauf.geloest ? <p className="mt-2">{aufgabe.fazit}</p> : null}
          </Callout>
          {veraltet ? (
            <p className="text-sm" role="status">
              Du hast seitdem etwas geändert. Die Abläufe gehören noch zum letzten Durchlauf.
            </p>
          ) : null}
          <ul className="space-y-4">
            {letzter.lauf.ergebnisse.map((e) => (
              <FallKarte key={e.fall.id} ergebnis={e} />
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

/**
 * Werkzeug-, Agenten-, MCP-, Sicherheits-, Mess-, Governance-, Enterprise-, Code- und Pipeline-Labor: das
 * Programm zwischen Modell und Werkzeugen einstellen und an vorgegebenen Abläufen prüfen. Es antwortet kein
 * Modell, und kein Werkzeug läuft (`domain/tool-calling/schleife.ts`).
 */
export function WerkzeugschleifeLab({
  config,
  onCompleteAction,
}: {
  config: unknown;
  onCompleteAction: () => Promise<boolean>;
}): React.ReactElement {
  const [cfg] = useState(() => werkzeugschleifeClientConfigSchema.parse(config));
  const [aktiv, setAktiv] = useState(0);
  const [geloest, setGeloest] = useState<ReadonlySet<string>>(() => new Set());
  const aufgabe = cfg.aufgaben[aktiv] ?? cfg.aufgaben[0];
  if (!aufgabe) return <p>Keine Aufgaben verfügbar.</p>;
  const alleGeloest = cfg.aufgaben.every((a) => geloest.has(a.id));

  return (
    <div className="space-y-5">
      <Callout tone="info" title="Simulation ohne Sprachmodell">
        Hier antwortet keine echte KI, und kein Werkzeug läuft. Die Abläufe sind vorgegeben und
        zeigen typische Reaktionen. Ein echtes Modell antwortet nicht jedes Mal gleich.
      </Callout>

      <AufgabenLeiste
        aufgaben={cfg.aufgaben}
        aktiv={aktiv}
        geloest={geloest}
        onWechsel={setAktiv}
      />

      <Werkbank
        key={aufgabe.id}
        aufgabe={aufgabe}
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
