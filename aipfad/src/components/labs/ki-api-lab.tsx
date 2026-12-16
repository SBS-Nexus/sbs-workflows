'use client';

import { useId, useState } from 'react';
import { Button, Callout } from '@/components/ui/primitives';
import { AufgabenLeiste } from './aufgaben-leiste';
import { Auswahl } from './auswahl';
import { LabCompleteButton } from './lab-complete-button';
import { kiApiClientConfigSchema, type KiApiClientConfig } from '@/domain/labs/ki-api-config';
import {
  alsEuro,
  alsZahl,
  frage,
  kiAnfrageAlsText,
  kiAntwortAlsText,
  nachrichten,
  summeToken,
  type KiAnfrage,
  type KiErgebnis,
} from '@/domain/ki-api/simulator';

type Aufgabe = KiApiClientConfig['aufgaben'][number];

/** Lange Texte im JSON brechen um, damit die Antwort lesbar bleibt. */
function Quelltext({ titel, text }: { titel: string; text: string }): React.ReactElement {
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{titel}</p>
      <pre className="whitespace-pre-wrap break-words rounded-[var(--radius-md)] bg-ink-900 p-4 font-mono text-xs leading-relaxed text-ink-50">
        {text}
      </pre>
    </div>
  );
}

function Kennzahl({ name, wert }: { name: string; wert: string }): React.ReactElement {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border)] p-3">
      <dt className="text-xs text-[var(--fg-muted)]">{name}</dt>
      <dd className="font-mono text-sm font-semibold">{wert}</dd>
    </div>
  );
}

function Werkbank({
  cfg,
  aufgabe,
  onGeloest,
}: {
  cfg: KiApiClientConfig;
  aufgabe: Aufgabe;
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [anfrage, setAnfrage] = useState<KiAnfrage>(aufgabe.start);
  const [letzte, setLetzte] = useState<{
    nummer: number;
    modell: string;
    ergebnis: KiErgebnis;
  } | null>(null);
  const [tippOffen, setTippOffen] = useState(false);

  const modell = cfg.modelle.find((m) => m.id === anfrage.modell);
  const eingabe = summeToken(nachrichten(aufgabe, anfrage));

  function aendern(teil: Partial<KiAnfrage>): void {
    setAnfrage((alt) => ({ ...alt, ...teil }));
  }

  function umschalten(bausteinId: string): void {
    setAnfrage((alt) => ({
      ...alt,
      mitgeschickt: alt.mitgeschickt.includes(bausteinId)
        ? alt.mitgeschickt.filter((b) => b !== bausteinId)
        : [...alt.mitgeschickt, bausteinId],
    }));
  }

  function senden(): void {
    const ergebnis = frage(cfg.modelle, aufgabe, anfrage);
    if (!ergebnis) return;
    setLetzte((alt) => ({ nummer: (alt?.nummer ?? 0) + 1, modell: anfrage.modell, ergebnis }));
    if (ergebnis.geloest) onGeloest();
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Auswahl
            id={`${id}-modell`}
            label="Modell"
            wert={anfrage.modell}
            werte={cfg.modelle.map((m) => m.id)}
            text={(kennung) => cfg.modelle.find((m) => m.id === kennung)?.name ?? kennung}
            beschreibung={
              modell
                ? `Eingabe ${alsEuro(modell.preisEingabe)}, Ausgabe ${alsEuro(modell.preisAusgabe)} je Million Token`
                : ''
            }
            onChange={(wert) => aendern({ modell: wert })}
          />
          <Auswahl
            id={`${id}-grenze`}
            label="Obergrenze der Antwort"
            wert={anfrage.maxToken}
            werte={cfg.obergrenzen}
            text={(n) => `${alsZahl(n)} Token`}
            beschreibung="Feld max_tokens"
            onChange={(wert) => aendern({ maxToken: wert })}
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Diese Nachrichten gehen mit</legend>
          <ul className="space-y-2">
            {aufgabe.bausteine.map((b) => {
              const inhalt = (
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="text-sm font-semibold">{b.titel}</span>
                    <span className="font-mono text-xs text-[var(--fg-muted)]">
                      {b.rolle} · {alsZahl(b.token)} Token{b.fest ? ' · immer dabei' : ''}
                    </span>
                  </span>
                  <span className="block text-xs text-[var(--fg-muted)]">{b.text}</span>
                </span>
              );
              const rahmen =
                'flex min-h-11 items-start gap-3 rounded-[var(--radius-md)] border border-[var(--border)] p-3';
              return (
                <li key={b.id}>
                  {b.fest ? (
                    <div className={`${rahmen} bg-[var(--bg-raised)]`}>{inhalt}</div>
                  ) : (
                    <label className={`${rahmen} cursor-pointer`}>
                      <input
                        type="checkbox"
                        checked={anfrage.mitgeschickt.includes(b.id)}
                        onChange={() => umschalten(b.id)}
                        className="mt-0.5 size-5 shrink-0"
                      />
                      {inhalt}
                    </label>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-sm">
            Eingabe zusammen: <span className="font-mono">{alsZahl(eingabe)} Token</span>
          </p>
        </fieldset>

        <details className="rounded-[var(--radius-md)] border border-[var(--border)] p-3">
          <summary className="cursor-pointer text-sm font-semibold">
            Deine Anfrage als HTTP-Text
          </summary>
          <div className="mt-3">
            <Quelltext titel="Anfrage" text={kiAnfrageAlsText(aufgabe, anfrage)} />
          </div>
        </details>

        <div className="flex flex-wrap gap-3">
          <Button type="submit">Anfrage senden</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setAnfrage(aufgabe.start);
              setLetzte(null);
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

      {letzte ? (
        <div className="space-y-4 border-t border-[var(--border)] pt-4">
          <Quelltext
            titel={`Antwort auf Anfrage ${letzte.nummer}`}
            text={kiAntwortAlsText(letzte.modell, letzte.ergebnis)}
          />
          <dl className="grid gap-3 sm:grid-cols-3">
            <Kennzahl name="Eingabe" wert={`${alsZahl(letzte.ergebnis.eingabeToken)} Token`} />
            <Kennzahl name="Ausgabe" wert={`${alsZahl(letzte.ergebnis.ausgabeToken)} Token`} />
            <Kennzahl
              name={
                aufgabe.budget === undefined
                  ? 'Kosten je 1.000 Anfragen'
                  : `Kosten je 1.000 Anfragen (erlaubt: ${alsEuro(aufgabe.budget)})`
              }
              wert={alsEuro(letzte.ergebnis.kostenJeTausend)}
            />
          </dl>
          <Callout
            key={letzte.nummer}
            live
            tone={letzte.ergebnis.geloest ? 'success' : 'warning'}
            title={letzte.ergebnis.geloest ? 'Aufgabe gelöst' : 'Noch nicht gelöst'}
          >
            <p>{letzte.ergebnis.erklaerung}</p>
            {letzte.ergebnis.geloest ? <p className="mt-2">{aufgabe.fazit}</p> : null}
          </Callout>
        </div>
      ) : null}
    </section>
  );
}

/**
 * KI-API-Labor: Anfragen an ein erfundenes Sprachmodell zusammenstellen und
 * Stoppgrund, Verbrauch und Kosten lesen. Alles rechnet im Browser
 * (`domain/ki-api/simulator.ts`), es geht keine Anfrage hinaus.
 */
export function KiApiLab({
  config,
  onCompleteAction,
}: {
  config: unknown;
  onCompleteAction: () => Promise<boolean>;
}): React.ReactElement {
  const [cfg] = useState(() => kiApiClientConfigSchema.parse(config));
  const [aktiv, setAktiv] = useState(0);
  const [geloest, setGeloest] = useState<ReadonlySet<string>>(() => new Set());
  const aufgabe = cfg.aufgaben[aktiv] ?? cfg.aufgaben[0];
  if (!aufgabe) return <p>Keine Aufgaben verfügbar.</p>;
  const alleGeloest = cfg.aufgaben.every((a) => geloest.has(a.id));

  return (
    <div className="space-y-5">
      <Callout tone="info" title="Simulation ohne Sprachmodell">
        Hier antwortet keine echte KI. Antworten, Tokenzahlen, Modelle und Preise sind vorgegeben
        und erfunden. Alles bleibt in deinem Browser.
      </Callout>

      <AufgabenLeiste
        aufgaben={cfg.aufgaben}
        aktiv={aktiv}
        geloest={geloest}
        onWechsel={setAktiv}
      />

      <Werkbank
        key={aufgabe.id}
        cfg={cfg}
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
