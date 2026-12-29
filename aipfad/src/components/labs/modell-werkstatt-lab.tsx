'use client';

import { useId, useState } from 'react';
import { Callout } from '@/components/ui/primitives';
import { AufgabenLeiste } from './aufgaben-leiste';
import { Auswahl } from './auswahl';
import { LabCompleteButton } from './lab-complete-button';
import { Kennzahl, Rahmen, Urteil, type Versuch } from './rechen-rahmen';
import {
  modellWerkstattClientConfigSchema,
  type ModellWerkstattAufgabe,
} from '@/domain/labs/modell-werkstatt-config';
import {
  adapterGewichte,
  alsAnteil,
  alsKurz,
  alsZahl,
  bewerteAdapter,
  bewerteMehrheit,
  bewerteSpeicher,
  bewerteStelle,
  gewichteGb,
  lageDerStelle,
  type AdapterErgebnis,
  type MehrheitErgebnis,
  type SpeicherErgebnis,
  type StellenErgebnis,
} from '@/domain/fortgeschritten/werkstatt';

type Art<A extends ModellWerkstattAufgabe['art']> = Extract<ModellWerkstattAufgabe, { art: A }>;

const zelle = 'border-b border-[var(--border)] py-1 pr-3 last:pr-0';

/** Bisher gemessene Wahlen, je Wahl die letzte Messung, aufsteigend sortiert. */
function merke<T extends { wahl: number }>(liste: readonly T[], neu: T): T[] {
  return [...liste.filter((x) => x.wahl !== neu.wahl), neu].sort((x, y) => x.wahl - y.wahl);
}

function Protokoll({
  titel,
  spalten,
  zeilen,
}: {
  titel: string;
  spalten: readonly string[];
  zeilen: readonly (readonly string[])[];
}): React.ReactElement | null {
  if (zeilen.length < 2) return null;
  return (
    <table className="w-full text-sm">
      <caption className="mb-2 text-left font-semibold">{titel}</caption>
      <thead>
        <tr className="text-left">
          {spalten.map((s) => (
            <th key={s} scope="col" className={zelle}>
              {s}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="font-mono">
        {zeilen.map((z) => (
          <tr key={z[0]}>
            {z.map((wert, i) => (
              <td key={i} className={zelle}>
                {wert}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---------------------------------------------------------------- Adapter

function AdapterWerkbank({
  aufgabe,
  onGeloest,
}: {
  aufgabe: Art<'adapter'>;
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [rang, setRang] = useState(aufgabe.start.rang);
  const [versuch, setVersuch] = useState<Versuch<AdapterErgebnis> | null>(null);
  const [protokoll, setProtokoll] = useState<{ wahl: number; treffer: number }[]>([]);
  const gewichte = adapterGewichte(aufgabe.breite, rang);
  const voll = aufgabe.breite * aufgabe.breite;

  return (
    <Rahmen
      aufgabe={aufgabe}
      sendenText="Adapter trainieren und prüfen"
      senden={() => {
        const ergebnis = bewerteAdapter(aufgabe, rang);
        if (!ergebnis) return;
        setVersuch((alt) => ({ nummer: (alt?.nummer ?? 0) + 1, ergebnis }));
        setProtokoll((alt) => merke(alt, { wahl: rang, treffer: ergebnis.messung.treffer }));
        if (ergebnis.geloest) onGeloest();
      }}
      neustart={() => {
        setRang(aufgabe.start.rang);
        setVersuch(null);
        setProtokoll([]);
      }}
      bedienung={
        <div className="space-y-4">
          <Auswahl
            id={`${id}-rang`}
            label="Rang des Adapters"
            wert={rang}
            werte={aufgabe.raenge.map((r) => r.rang)}
            text={(r) => `Rang ${r}`}
            beschreibung={`Ein Adapter hat 2 mal ${alsZahl(aufgabe.breite)} mal Rang Gewichte. Ziel: mindestens ${aufgabe.ziel} von ${aufgabe.faelle} Fällen.`}
            onChange={setRang}
          />
          <dl className="grid gap-3 sm:grid-cols-3">
            <Kennzahl name="Trainierte Gewichte" wert={alsZahl(gewichte)} />
            <Kennzahl name="Gewichte der Matrix" wert={alsZahl(voll)} />
            <Kennzahl name="Anteil" wert={alsAnteil(gewichte / voll)} />
          </dl>
        </div>
      }
      ergebnis={
        versuch ? (
          <div className="space-y-4 border-t border-[var(--border)] pt-4">
            <dl className="grid gap-3 sm:grid-cols-2">
              <Kennzahl
                name="Prüfung"
                wert={`${versuch.ergebnis.messung.treffer} von ${aufgabe.faelle}`}
              />
              <Kennzahl name="Ziel" wert={`mindestens ${aufgabe.ziel}`} />
            </dl>
            <Protokoll
              titel="Bisher gemessen"
              spalten={['Rang', 'Gewichte', 'Prüfung']}
              zeilen={protokoll.map((p) => [
                `Rang ${p.wahl}`,
                alsZahl(adapterGewichte(aufgabe.breite, p.wahl)),
                `${p.treffer} von ${aufgabe.faelle}`,
              ])}
            />
            <Urteil
              nummer={versuch.nummer}
              geloest={versuch.ergebnis.geloest}
              erklaerung={versuch.ergebnis.erklaerung}
              fazit={aufgabe.fazit}
            />
          </div>
        ) : null
      }
    />
  );
}

// ---------------------------------------------------------------- Speicher

function SpeicherWerkbank({
  aufgabe,
  onGeloest,
}: {
  aufgabe: Art<'speicher'>;
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [bits, setBits] = useState(aufgabe.start.bits);
  const [versuch, setVersuch] = useState<Versuch<SpeicherErgebnis> | null>(null);
  const [protokoll, setProtokoll] = useState<{ wahl: number; treffer: number }[]>([]);
  const gewichte = gewichteGb(aufgabe.milliardenGewichte, bits);
  const gesamt = gewichte + aufgabe.zuschlagGb;

  return (
    <Rahmen
      aufgabe={aufgabe}
      sendenText="Laden und prüfen"
      senden={() => {
        const ergebnis = bewerteSpeicher(aufgabe, bits);
        if (!ergebnis) return;
        setVersuch((alt) => ({ nummer: (alt?.nummer ?? 0) + 1, ergebnis }));
        setProtokoll((alt) => merke(alt, { wahl: bits, treffer: ergebnis.messung.treffer }));
        if (ergebnis.geloest) onGeloest();
      }}
      neustart={() => {
        setBits(aufgabe.start.bits);
        setVersuch(null);
        setProtokoll([]);
      }}
      bedienung={
        <div className="space-y-4">
          <Auswahl
            id={`${id}-bits`}
            label="Bits je Gewicht"
            wert={bits}
            werte={aufgabe.stufen.map((s) => s.bits)}
            text={(b) => `${b} Bit`}
            beschreibung={`${alsKurz(aufgabe.milliardenGewichte)} Milliarden Gewichte. Eine Milliarde Byte zählt hier als 1 GB. Ziel: passt auf ${alsKurz(aufgabe.kartenGb)} GB und mindestens ${aufgabe.ziel} von ${aufgabe.faelle} Fällen.`}
            onChange={setBits}
          />
          <dl className="grid gap-3 sm:grid-cols-3">
            <Kennzahl name="Gewichte" wert={`${alsKurz(gewichte)} GB`} />
            <Kennzahl name="Mit Kontext" wert={`${alsKurz(gesamt)} GB`} />
            <Kennzahl name="Grafikkarte" wert={`${alsKurz(aufgabe.kartenGb)} GB`} />
          </dl>
        </div>
      }
      ergebnis={
        versuch ? (
          <div className="space-y-4 border-t border-[var(--border)] pt-4">
            <dl className="grid gap-3 sm:grid-cols-2">
              <Kennzahl
                name="Passt auf die Karte"
                wert={versuch.ergebnis.messung.passt ? 'ja' : 'nein'}
              />
              <Kennzahl
                name="Prüfung"
                wert={`${versuch.ergebnis.messung.treffer} von ${aufgabe.faelle}`}
              />
            </dl>
            <Protokoll
              titel="Bisher gemessen"
              spalten={['Bits', 'Mit Kontext', 'Prüfung']}
              zeilen={protokoll.map((p) => [
                `${p.wahl} Bit`,
                `${alsKurz(gewichteGb(aufgabe.milliardenGewichte, p.wahl) + aufgabe.zuschlagGb)} GB`,
                `${p.treffer} von ${aufgabe.faelle}`,
              ])}
            />
            <Urteil
              nummer={versuch.nummer}
              geloest={versuch.ergebnis.geloest}
              erklaerung={versuch.ergebnis.erklaerung}
              fazit={aufgabe.fazit}
            />
          </div>
        ) : null
      }
    />
  );
}

// ---------------------------------------------------------------- Mehrheit

function MehrheitWerkbank({
  aufgabe,
  onGeloest,
}: {
  aufgabe: Art<'mehrheit'>;
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [anzahl, setAnzahl] = useState(aufgabe.start.anzahl);
  const [versuch, setVersuch] = useState<Versuch<MehrheitErgebnis> | null>(null);
  const m = versuch?.ergebnis.messung;

  return (
    <Rahmen
      aufgabe={aufgabe}
      sendenText="Läufe starten"
      senden={() => {
        const ergebnis = bewerteMehrheit(aufgabe, anzahl);
        if (!ergebnis) return;
        setVersuch((alt) => ({ nummer: (alt?.nummer ?? 0) + 1, ergebnis }));
        if (ergebnis.geloest) onGeloest();
      }}
      neustart={() => {
        setAnzahl(aufgabe.start.anzahl);
        setVersuch(null);
      }}
      bedienung={
        <Auswahl
          id={`${id}-anzahl`}
          label="Zahl der Läufe"
          wert={anzahl}
          werte={aufgabe.anzahlen}
          text={(n) => (n === 1 ? '1 Lauf' : `${n} Läufe`)}
          beschreibung={`Jeder Lauf kostet ${alsZahl(aufgabe.tokenJeLauf)} Token. Eine klare Mehrheit hat mehr als die Hälfte der Stimmen.`}
          onChange={setAnzahl}
        />
      }
      ergebnis={
        versuch && m ? (
          <div className="space-y-4 border-t border-[var(--border)] pt-4">
            <table className="w-full text-sm">
              <caption className="mb-2 text-left font-semibold">
                {m.anzahl === 1 ? 'Antwort des Laufs' : `Antworten der ${m.anzahl} Läufe`}
              </caption>
              <thead>
                <tr className="text-left">
                  <th scope="col" className={zelle}>
                    Lauf
                  </th>
                  <th scope="col" className={zelle}>
                    Antwort
                  </th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {aufgabe.laeufe.slice(0, m.anzahl).map((antwort, i) => (
                  <tr key={i}>
                    <td className={zelle}>{i + 1}</td>
                    <td className={zelle}>{antwort}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="grid gap-3 sm:grid-cols-3">
              {m.stimmen.map((s) => (
                <Kennzahl
                  key={s.antwort}
                  name={s.antwort}
                  wert={s.stimmen === 1 ? '1 Stimme' : `${s.stimmen} Stimmen`}
                />
              ))}
              <Kennzahl name="Token zusammen" wert={alsZahl(m.token)} />
            </dl>
            <Urteil
              nummer={versuch.nummer}
              geloest={versuch.ergebnis.geloest}
              erklaerung={versuch.ergebnis.erklaerung}
              fazit={aufgabe.fazit}
            />
          </div>
        ) : null
      }
    />
  );
}

// ---------------------------------------------------------------- Stelle

function StelleWerkbank({
  aufgabe,
  onGeloest,
}: {
  aufgabe: Art<'stelle'>;
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [stelle, setStelle] = useState(aufgabe.start.stelle);
  const [versuch, setVersuch] = useState<Versuch<StellenErgebnis> | null>(null);
  const [protokoll, setProtokoll] = useState<{ wahl: number; treffer: number }[]>([]);
  const benennen = (s: number): string => {
    const lage = lageDerStelle(s, aufgabe.seiten);
    return lage === 'Mitte' ? `Seite ${s}` : `Seite ${s} (${lage})`;
  };

  return (
    <Rahmen
      aufgabe={aufgabe}
      sendenText="Messen"
      senden={() => {
        const ergebnis = bewerteStelle(aufgabe, stelle);
        if (!ergebnis) return;
        setVersuch((alt) => ({ nummer: (alt?.nummer ?? 0) + 1, ergebnis }));
        setProtokoll((alt) => merke(alt, { wahl: stelle, treffer: ergebnis.messung.treffer }));
        if (ergebnis.geloest) onGeloest();
      }}
      neustart={() => {
        setStelle(aufgabe.start.stelle);
        setVersuch(null);
        setProtokoll([]);
      }}
      bedienung={
        <Auswahl
          id={`${id}-stelle`}
          label="Stelle der Seite mit der Antwort"
          wert={stelle}
          werte={aufgabe.treffer.map((_, i) => i + 1)}
          text={benennen}
          beschreibung={`Der Kontext hat ${aufgabe.seiten} Seiten. Ziel: mindestens ${aufgabe.ziel} von ${aufgabe.faelle} richtigen Antworten.`}
          onChange={setStelle}
        />
      }
      ergebnis={
        versuch ? (
          <div className="space-y-4 border-t border-[var(--border)] pt-4">
            <dl className="grid gap-3 sm:grid-cols-2">
              <Kennzahl name="Stelle" wert={benennen(versuch.ergebnis.messung.stelle)} />
              <Kennzahl
                name="Richtige Antworten"
                wert={`${versuch.ergebnis.messung.treffer} von ${aufgabe.faelle}`}
              />
            </dl>
            <Protokoll
              titel="Bisher gemessen"
              spalten={['Stelle', 'Richtige Antworten']}
              zeilen={protokoll.map((p) => [
                benennen(p.wahl),
                `${p.treffer} von ${aufgabe.faelle}`,
              ])}
            />
            <Urteil
              nummer={versuch.nummer}
              geloest={versuch.ergebnis.geloest}
              erklaerung={versuch.ergebnis.erklaerung}
              fazit={aufgabe.fazit}
            />
          </div>
        ) : null
      }
    />
  );
}

// ---------------------------------------------------------------- Werkstatt

/**
 * Modell-Werkstatt: vier Entscheidungen aus Stufe 19 selbst durchrechnen.
 * Alles läuft im Browser (`domain/fortgeschritten/werkstatt.ts`), es wird
 * nichts gesendet und kein Modell aufgerufen.
 */
export function ModellWerkstattLab({
  config,
  onCompleteAction,
}: {
  config: unknown;
  onCompleteAction: () => Promise<boolean>;
}): React.ReactElement {
  const [cfg] = useState(() => modellWerkstattClientConfigSchema.parse(config));
  const [aktiv, setAktiv] = useState(0);
  const [geloest, setGeloest] = useState<ReadonlySet<string>>(() => new Set());
  const aufgabe = cfg.aufgaben[aktiv] ?? cfg.aufgaben[0];
  if (!aufgabe) return <p>Keine Aufgaben verfügbar.</p>;
  const alleGeloest = cfg.aufgaben.every((a) => geloest.has(a.id));
  const onGeloest = (): void => setGeloest((alt) => new Set([...alt, aufgabe.id]));

  return (
    <div className="space-y-5">
      <Callout tone="info" title="Erfundene Messwerte, echte Rechnung">
        Die Treffer in den Prüfungen sind erfundene Beispielwerte. Gewichte, Speicher, Stimmen und
        Token werden wirklich gerechnet. Alles bleibt in deinem Browser.
      </Callout>

      <AufgabenLeiste
        aufgaben={cfg.aufgaben}
        aktiv={aktiv}
        geloest={geloest}
        onWechsel={setAktiv}
      />

      {aufgabe.art === 'adapter' ? (
        <AdapterWerkbank key={aufgabe.id} aufgabe={aufgabe} onGeloest={onGeloest} />
      ) : aufgabe.art === 'speicher' ? (
        <SpeicherWerkbank key={aufgabe.id} aufgabe={aufgabe} onGeloest={onGeloest} />
      ) : aufgabe.art === 'mehrheit' ? (
        <MehrheitWerkbank key={aufgabe.id} aufgabe={aufgabe} onGeloest={onGeloest} />
      ) : (
        <StelleWerkbank key={aufgabe.id} aufgabe={aufgabe} onGeloest={onGeloest} />
      )}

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
