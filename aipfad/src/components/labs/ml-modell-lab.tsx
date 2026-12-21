'use client';

import { useId, useState } from 'react';
import { Button, Callout } from '@/components/ui/primitives';
import { AufgabenLeiste } from './aufgaben-leiste';
import { Auswahl } from './auswahl';
import { LabCompleteButton } from './lab-complete-button';
import { mlModellClientConfigSchema, type MlModellAufgabe } from '@/domain/labs/ml-modell-config';
import {
  alsEuro,
  alsFehlerwert,
  alsDezimal,
  alsKomma,
  alsProzent,
  bewerteDaten,
  bewerteKurve,
  bewerteLernrate,
  bewerteSchwelle,
  kurvenwert,
  messeKurve,
  messeSchwelle,
  type DatenErgebnis,
  type KurvenErgebnis,
  type LernrateErgebnis,
  type SchwellenErgebnis,
} from '@/domain/ml/modell';

type Art<A extends MlModellAufgabe['art']> = Extract<MlModellAufgabe, { art: A }>;

interface Versuch<E> {
  nummer: number;
  ergebnis: E;
}

function Kennzahl({ name, wert }: { name: string; wert: string }): React.ReactElement {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border)] p-3">
      <dt className="text-xs text-[var(--fg-muted)]">{name}</dt>
      <dd className="font-mono text-sm font-semibold">{wert}</dd>
    </div>
  );
}

/** Gemeinsamer Rahmen: Auftrag, Bedienung, Knöpfe, Tipp und Ergebnis. */
function Rahmen({
  aufgabe,
  senden,
  neustart,
  sendenText,
  bedienung,
  ergebnis,
}: {
  aufgabe: MlModellAufgabe;
  senden: () => void;
  neustart: () => void;
  sendenText: string;
  bedienung: React.ReactNode;
  ergebnis: React.ReactNode;
}): React.ReactElement {
  const id = useId();
  const [tippOffen, setTippOffen] = useState(false);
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
        {bedienung}
        <div className="flex flex-wrap gap-3">
          <Button type="submit">{sendenText}</Button>
          <Button type="button" variant="secondary" onClick={neustart}>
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
      {ergebnis}
    </section>
  );
}

function Urteil({
  nummer,
  geloest,
  erklaerung,
  fazit,
}: {
  nummer: number;
  geloest: boolean;
  erklaerung: string;
  fazit: string;
}): React.ReactElement {
  return (
    <Callout
      key={nummer}
      live
      tone={geloest ? 'success' : 'warning'}
      title={geloest ? 'Aufgabe gelöst' : 'Noch nicht gelöst'}
    >
      <p>{erklaerung}</p>
      {geloest ? <p className="mt-2">{fazit}</p> : null}
    </Callout>
  );
}

// ---------------------------------------------------------------- Lernrate

function LernrateWerkbank({
  aufgabe,
  onGeloest,
}: {
  aufgabe: Art<'lernrate'>;
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [lernrate, setLernrate] = useState(aufgabe.start.lernrate);
  const [versuch, setVersuch] = useState<Versuch<LernrateErgebnis & { lernrate: number }> | null>(
    null,
  );
  return (
    <Rahmen
      aufgabe={aufgabe}
      sendenText="Training starten"
      senden={() => {
        const ergebnis = bewerteLernrate(aufgabe, lernrate);
        setVersuch((alt) => ({
          nummer: (alt?.nummer ?? 0) + 1,
          ergebnis: { ...ergebnis, lernrate },
        }));
        if (ergebnis.geloest) onGeloest();
      }}
      neustart={() => {
        setLernrate(aufgabe.start.lernrate);
        setVersuch(null);
      }}
      bedienung={
        <Auswahl
          id={`${id}-rate`}
          label="Lernrate"
          wert={lernrate}
          werte={aufgabe.lernraten}
          text={alsDezimal}
          beschreibung={`Ein Schritt ändert das Gewicht um Lernrate mal Gefälle. Ziel: Fehler unter ${alsDezimal(aufgabe.grenze)} nach ${aufgabe.schritte} Schritten.`}
          onChange={setLernrate}
        />
      }
      ergebnis={
        versuch ? (
          <div className="space-y-4 border-t border-[var(--border)] pt-4">
            <table className="w-full text-sm">
              <caption className="mb-2 text-left font-semibold">
                Verlauf mit Lernrate {alsDezimal(versuch.ergebnis.lernrate)}
              </caption>
              <thead>
                <tr className="border-b border-[var(--border)] text-left">
                  <th scope="col" className="py-1 pr-3">
                    Schritt
                  </th>
                  <th scope="col" className="py-1 pr-3">
                    Gewicht
                  </th>
                  <th scope="col" className="py-1">
                    Fehler
                  </th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {versuch.ergebnis.verlauf.map((s) => (
                  <tr key={s.schritt} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-1 pr-3">{s.schritt}</td>
                    <td className="py-1 pr-3">{alsKomma(s.gewicht, 3)}</td>
                    <td className="py-1">{alsFehlerwert(s.fehler)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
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

// ---------------------------------------------------------------- Kurve

const BREITE = 320;
const HOEHE = 200;
const RAND = { links: 34, rechts: 8, oben: 8, unten: 30 };

function Kurvenbild({
  aufgabe,
  koeffizienten,
  grad,
}: {
  aufgabe: Art<'kurve'>;
  koeffizienten: readonly number[];
  grad: number;
}): React.ReactElement {
  const clipId = useId();
  const alle = [...aufgabe.training, ...aufgabe.validierung];
  const yMax = Math.ceil(Math.max(...alle.map((p) => p.y)) / 10) * 10 + 10;
  const yMin = Math.min(0, Math.floor(Math.min(...alle.map((p) => p.y)) / 10) * 10);
  const { von, bis } = aufgabe.bereich;
  const px = (x: number): number =>
    RAND.links + ((x - von) / (bis - von)) * (BREITE - RAND.links - RAND.rechts);
  const py = (y: number): number =>
    RAND.oben + ((yMax - y) / (yMax - yMin)) * (HOEHE - RAND.oben - RAND.unten);
  const stuetz = Array.from({ length: 121 }, (_, i) => von + ((bis - von) * i) / 120);
  const pfad = stuetz
    .map((x, i) => {
      // Ausreißer der hohen Grade auf einen sichtbaren Rand begrenzen; der Clip schneidet ab.
      const y = Math.max(
        yMin - 100,
        Math.min(yMax + 100, kurvenwert(koeffizienten, x, aufgabe.bereich)),
      );
      return `${i === 0 ? 'M' : 'L'} ${px(x).toFixed(1)} ${py(y).toFixed(1)}`;
    })
    .join(' ');
  const yTicks = [yMin, (yMin + yMax) / 2, yMax];
  const xTicks = [von, (von + bis) / 2, bis];
  return (
    <figure className="space-y-2">
      <svg
        viewBox={`0 0 ${BREITE} ${HOEHE}`}
        className="h-auto w-full max-w-xl"
        role="img"
        aria-label={`Kurve vom Grad ${grad} mit ${aufgabe.training.length} Trainingspunkten und ${aufgabe.validierung.length} Validierungspunkten.`}
      >
        <defs>
          <clipPath id={clipId}>
            <rect
              x={RAND.links}
              y={RAND.oben}
              width={BREITE - RAND.links - RAND.rechts}
              height={HOEHE - RAND.oben - RAND.unten}
            />
          </clipPath>
        </defs>
        <line
          x1={RAND.links}
          y1={HOEHE - RAND.unten}
          x2={BREITE - RAND.rechts}
          y2={HOEHE - RAND.unten}
          stroke="var(--fg-muted)"
        />
        <line
          x1={RAND.links}
          y1={RAND.oben}
          x2={RAND.links}
          y2={HOEHE - RAND.unten}
          stroke="var(--fg-muted)"
        />
        {yTicks.map((t) => (
          <text
            key={`y${t}`}
            x={RAND.links - 4}
            y={py(t) + 3}
            textAnchor="end"
            fontSize="9"
            fill="var(--fg-muted)"
          >
            {alsKomma(t, 0)}
          </text>
        ))}
        {xTicks.map((t) => (
          <text
            key={`x${t}`}
            x={px(t)}
            y={HOEHE - RAND.unten + 12}
            textAnchor="middle"
            fontSize="9"
            fill="var(--fg-muted)"
          >
            {alsKomma(t, 0)}
          </text>
        ))}
        <text
          x={(RAND.links + BREITE - RAND.rechts) / 2}
          y={HOEHE - 4}
          textAnchor="middle"
          fontSize="9"
          fill="var(--fg-muted)"
        >
          {aufgabe.achsen.x}
        </text>
        <path
          d={pfad}
          fill="none"
          stroke="var(--fg)"
          strokeWidth={2}
          clipPath={`url(#${clipId})`}
        />
        {aufgabe.training.map((p) => (
          <circle key={`t${p.x}`} cx={px(p.x)} cy={py(p.y)} r={3.5} fill="var(--fg-muted)" />
        ))}
        {aufgabe.validierung.map((p) => (
          <rect
            key={`v${p.x}`}
            x={px(p.x) - 3.5}
            y={py(p.y) - 3.5}
            width={7}
            height={7}
            fill="none"
            stroke="var(--fg)"
            strokeWidth={1.5}
          />
        ))}
      </svg>
      <figcaption className="text-xs text-[var(--fg-muted)]">
        {aufgabe.achsen.y} nach {aufgabe.achsen.x}. Volle Punkte: Trainingstage. Leere Quadrate:
        Validierungstage. Linie: die gelernte Kurve.
      </figcaption>
    </figure>
  );
}

function gradText(grad: number): string {
  if (grad === 1) return 'Grad 1 (Gerade)';
  if (grad === 2) return 'Grad 2 (Bogen)';
  return `Grad ${grad}`;
}

function KurveWerkbank({
  aufgabe,
  onGeloest,
}: {
  aufgabe: Art<'kurve'>;
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [grad, setGrad] = useState(aufgabe.start.grad);
  const [gesehen, setGesehen] = useState<readonly number[]>([aufgabe.start.grad]);
  const [versuch, setVersuch] = useState<Versuch<KurvenErgebnis> | null>(null);
  const messung = messeKurve(aufgabe, grad);
  const protokoll = [...gesehen].sort((a, b) => a - b).map((g) => messeKurve(aufgabe, g));

  return (
    <Rahmen
      aufgabe={aufgabe}
      sendenText={`Mit Grad ${grad} abschließend testen`}
      senden={() => {
        const ergebnis = bewerteKurve(aufgabe, grad);
        setVersuch((alt) => ({ nummer: (alt?.nummer ?? 0) + 1, ergebnis }));
        if (ergebnis.geloest) onGeloest();
      }}
      neustart={() => {
        setGrad(aufgabe.start.grad);
        setGesehen([aufgabe.start.grad]);
        setVersuch(null);
      }}
      bedienung={
        <div className="space-y-4">
          <Auswahl
            id={`${id}-grad`}
            label="Wie biegsam darf die Kurve sein?"
            wert={grad}
            werte={aufgabe.grade}
            text={gradText}
            beschreibung="Höhere Grade biegen sich öfter und können sich enger an die Trainingspunkte legen."
            onChange={(g) => {
              setGrad(g);
              setGesehen((alt) => (alt.includes(g) ? alt : [...alt, g]));
            }}
          />
          <Kurvenbild aufgabe={aufgabe} koeffizienten={messung.koeffizienten} grad={grad} />
          <dl className="grid gap-3 sm:grid-cols-2">
            <Kennzahl
              name="Typische Abweichung im Training"
              wert={`${alsKomma(messung.training, 1)} ${aufgabe.achsen.y}`}
            />
            <Kennzahl
              name="Typische Abweichung in der Validierung"
              wert={`${alsKomma(messung.validierung, 1)} ${aufgabe.achsen.y}`}
            />
          </dl>
          <table className="w-full text-sm">
            <caption className="mb-2 text-left font-semibold">Deine Messungen bisher</caption>
            <thead>
              <tr className="border-b border-[var(--border)] text-left">
                <th scope="col" className="py-1 pr-3">
                  Grad
                </th>
                <th scope="col" className="py-1 pr-3">
                  Training
                </th>
                <th scope="col" className="py-1">
                  Validierung
                </th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {protokoll.map((m) => (
                <tr key={m.grad} className="border-b border-[var(--border)] last:border-0">
                  <td className="py-1 pr-3">{m.grad}</td>
                  <td className="py-1 pr-3">{alsKomma(m.training, 1)}</td>
                  <td className="py-1">{alsKomma(m.validierung, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-[var(--fg-muted)]">
            Die Testtage bleiben verschlossen, bis du dich entschieden hast.
          </p>
        </div>
      }
      ergebnis={
        versuch ? (
          <div className="border-t border-[var(--border)] pt-4">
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

// ---------------------------------------------------------------- Schwelle

function Wertleiste({
  aufgabe,
  schwelle,
}: {
  aufgabe: Art<'schwelle'>;
  schwelle: number;
}): React.ReactElement {
  const breite = 320;
  const links = 10;
  const rechts = 10;
  const px = (w: number): number => links + w * (breite - links - rechts);
  return (
    <figure className="space-y-2">
      <svg
        viewBox={`0 0 ${breite} 70`}
        className="h-auto w-full max-w-xl"
        role="img"
        aria-label={`Werte aller ${aufgabe.faelle.length} Fälle zwischen 0 und 1, Schwelle bei ${alsDezimal(schwelle)}.`}
      >
        <rect
          x={px(schwelle)}
          y={4}
          width={px(1) - px(schwelle)}
          height={46}
          fill="var(--fg)"
          opacity={0.08}
        />
        <line x1={px(0)} y1={50} x2={px(1)} y2={50} stroke="var(--fg-muted)" />
        {aufgabe.faelle
          .filter((f) => !f.positiv)
          .map((f) => (
            <circle
              key={f.id}
              cx={px(f.wert)}
              cy={38}
              r={3.5}
              fill="none"
              stroke="var(--fg-muted)"
              strokeWidth={1.5}
            />
          ))}
        {aufgabe.faelle
          .filter((f) => f.positiv)
          .map((f) => (
            <path key={f.id} d={`M ${px(f.wert)} 12 l 5 6 l -5 6 l -5 -6 Z`} fill="var(--fg)" />
          ))}
        <line
          x1={px(schwelle)}
          y1={4}
          x2={px(schwelle)}
          y2={56}
          stroke="var(--fg)"
          strokeWidth={2}
          strokeDasharray="4 3"
        />
        {[0, 0.5, 1].map((t) => (
          <text key={t} x={px(t)} y={66} textAnchor="middle" fontSize="9" fill="var(--fg-muted)">
            {alsKomma(t, 1)}
          </text>
        ))}
      </svg>
      <figcaption className="text-xs text-[var(--fg-muted)]">
        Rauten oben: {aufgabe.bezeichnung.positiv}. Kreise unten: {aufgabe.bezeichnung.negativ}.
        Rechts der gestrichelten Linie wird aussortiert.
      </figcaption>
    </figure>
  );
}

function SchwelleWerkbank({
  aufgabe,
  onGeloest,
}: {
  aufgabe: Art<'schwelle'>;
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [schwelle, setSchwelle] = useState(aufgabe.start.schwelle);
  const [versuch, setVersuch] = useState<Versuch<SchwellenErgebnis> | null>(null);
  const m = messeSchwelle(aufgabe, schwelle);
  const zelle = 'border border-[var(--border)] p-2';

  return (
    <Rahmen
      aufgabe={aufgabe}
      sendenText="Schwelle festlegen"
      senden={() => {
        const ergebnis = bewerteSchwelle(aufgabe, schwelle);
        setVersuch((alt) => ({ nummer: (alt?.nummer ?? 0) + 1, ergebnis }));
        if (ergebnis.geloest) onGeloest();
      }}
      neustart={() => {
        setSchwelle(aufgabe.start.schwelle);
        setVersuch(null);
      }}
      bedienung={
        <div className="space-y-4">
          <Auswahl
            id={`${id}-schwelle`}
            label="Schwelle"
            wert={schwelle}
            werte={aufgabe.schwellen}
            text={alsDezimal}
            beschreibung={`Aussortiert wird ab diesem Wert. Ein Fehlalarm kostet ${alsEuro(aufgabe.kosten.fehlalarm)}, ein übersehener Fall ${alsEuro(aufgabe.kosten.uebersehen)}.`}
            onChange={setSchwelle}
          />
          <Wertleiste aufgabe={aufgabe} schwelle={schwelle} />
          <table className="w-full border-collapse text-sm">
            <caption className="mb-2 text-left font-semibold">
              Wahrheitsmatrix bei {alsDezimal(schwelle)}
            </caption>
            <thead>
              <tr>
                <td className="p-2" />
                <th scope="col" className={`${zelle} text-left`}>
                  Aussortiert
                </th>
                <th scope="col" className={`${zelle} text-left`}>
                  Durchgelassen
                </th>
              </tr>
            </thead>
            <tbody className="font-mono">
              <tr>
                <th scope="row" className={`${zelle} text-left font-sans`}>
                  Wirklich {aufgabe.bezeichnung.positiv}
                </th>
                <td className={zelle}>{m.matrix.gefunden} gefunden</td>
                <td className={zelle}>{m.matrix.uebersehen} übersehen</td>
              </tr>
              <tr>
                <th scope="row" className={`${zelle} text-left font-sans`}>
                  Wirklich {aufgabe.bezeichnung.negativ}
                </th>
                <td className={zelle}>{m.matrix.fehlalarm} Fehlalarme</td>
                <td className={zelle}>{m.matrix.durchgelassen} richtig</td>
              </tr>
            </tbody>
          </table>
          <dl className="grid gap-3 sm:grid-cols-4">
            <Kennzahl name="Trefferquote" wert={alsProzent(m.trefferquote)} />
            <Kennzahl
              name="Präzision"
              wert={m.praezision === null ? 'kein Alarm' : alsProzent(m.praezision)}
            />
            <Kennzahl name="Genauigkeit" wert={alsProzent(m.genauigkeit)} />
            <Kennzahl name="Kosten" wert={alsEuro(m.kosten)} />
          </dl>
        </div>
      }
      ergebnis={
        versuch ? (
          <div className="border-t border-[var(--border)] pt-4">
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

// ---------------------------------------------------------------- Daten

function DatenWerkbank({
  aufgabe,
  onGeloest,
}: {
  aufgabe: Art<'daten'>;
  onGeloest: () => void;
}): React.ReactElement {
  const id = useId();
  const [option, setOption] = useState(aufgabe.start.option);
  const [versuch, setVersuch] = useState<Versuch<DatenErgebnis> | null>(null);

  return (
    <Rahmen
      aufgabe={aufgabe}
      sendenText="Neu trainieren und messen"
      senden={() => {
        const ergebnis = bewerteDaten(aufgabe, option);
        if (!ergebnis) return;
        setVersuch((alt) => ({ nummer: (alt?.nummer ?? 0) + 1, ergebnis }));
        if (ergebnis.geloest) onGeloest();
      }}
      neustart={() => {
        setOption(aufgabe.start.option);
        setVersuch(null);
      }}
      bedienung={
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Mit diesen Daten trainieren</legend>
          <ul className="space-y-2">
            {aufgabe.optionen.map((o) => (
              <li key={o.id}>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--border)] p-3">
                  <input
                    type="radio"
                    name={`${id}-option`}
                    value={o.id}
                    checked={option === o.id}
                    onChange={() => setOption(o.id)}
                    className="mt-0.5 size-5 shrink-0"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{o.titel}</span>
                    <span className="block text-xs text-[var(--fg-muted)]">{o.text}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="text-xs text-[var(--fg-muted)]">
            Anteile im Betrieb:{' '}
            {aufgabe.gruppen.map((g) => `${g.name} ${alsProzent(g.anteil)}`).join(', ')}. Grenze je
            Gruppe: {alsProzent(aufgabe.hoechstfehler)}.
          </p>
        </fieldset>
      }
      ergebnis={
        versuch ? (
          <div className="space-y-4 border-t border-[var(--border)] pt-4">
            <dl className="grid gap-3 sm:grid-cols-3">
              {versuch.ergebnis.messung.jeGruppe.map((g) => (
                <Kennzahl
                  key={g.id}
                  name={`${g.name}${g.ok ? '' : ' (über der Grenze)'}`}
                  wert={alsProzent(g.fehler)}
                />
              ))}
              <Kennzahl name="Zusammen" wert={alsProzent(versuch.ergebnis.messung.gesamt)} />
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

// ---------------------------------------------------------------- Labor

/**
 * Modell-Labor: vier kleine Modelle selbst durchrechnen. Alles läuft im
 * Browser (`domain/ml/modell.ts`), es wird nichts gesendet und kein echtes
 * Modell trainiert.
 */
export function MlModellLab({
  config,
  onCompleteAction,
}: {
  config: unknown;
  onCompleteAction: () => Promise<boolean>;
}): React.ReactElement {
  const [cfg] = useState(() => mlModellClientConfigSchema.parse(config));
  const [aktiv, setAktiv] = useState(0);
  const [geloest, setGeloest] = useState<ReadonlySet<string>>(() => new Set());
  const aufgabe = cfg.aufgaben[aktiv] ?? cfg.aufgaben[0];
  if (!aufgabe) return <p>Keine Aufgaben verfügbar.</p>;
  const alleGeloest = cfg.aufgaben.every((a) => geloest.has(a.id));
  const onGeloest = (): void => setGeloest((alt) => new Set([...alt, aufgabe.id]));

  return (
    <div className="space-y-5">
      <Callout tone="info" title="Kleine Modelle, echte Rechnung">
        Die Rechnungen laufen wirklich, aber an sehr kleinen, erfundenen Beispielen. Alles bleibt in
        deinem Browser.
      </Callout>

      <AufgabenLeiste
        aufgaben={cfg.aufgaben}
        aktiv={aktiv}
        geloest={geloest}
        onWechsel={setAktiv}
      />

      {aufgabe.art === 'lernrate' ? (
        <LernrateWerkbank key={aufgabe.id} aufgabe={aufgabe} onGeloest={onGeloest} />
      ) : aufgabe.art === 'kurve' ? (
        <KurveWerkbank key={aufgabe.id} aufgabe={aufgabe} onGeloest={onGeloest} />
      ) : aufgabe.art === 'schwelle' ? (
        <SchwelleWerkbank key={aufgabe.id} aufgabe={aufgabe} onGeloest={onGeloest} />
      ) : (
        <DatenWerkbank key={aufgabe.id} aufgabe={aufgabe} onGeloest={onGeloest} />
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
