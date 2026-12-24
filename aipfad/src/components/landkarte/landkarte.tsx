'use client';

import {
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { BuehnenSymbol } from '@/components/lernbuehne/buehnen-symbole';
import {
  kartenAdresse,
  type KartenBegriff,
  type KartenFeld,
  type Landkarte as Karte,
} from '@/domain/content/landkarte';

type Bezug = 'gewaehlt' | 'davor' | 'danach' | null;

type Waehle = (ereignis: ReactMouseEvent<HTMLAnchorElement>, slug: string) => void;

/** Ab hier steht der Blick neben der Karte statt darüber. */
const NEBENEINANDER = '(min-width: 1024px)';

/**
 * Wissenslandkarte: sieben Themenfelder, darin Module und Begriffe.
 *
 * Fast zweihundert Begriffe mit allen Linien dazwischen sind ein Knäuel. Die
 * Karte zeigt deshalb das Ganze als Landschaft und die Verbindungen immer nur
 * für einen Begriff: den im Blick. Welcher das ist, steht in der Adresse. So
 * lässt er sich verlinken, und der Zurück-Knopf geht einen Begriff zurück.
 */
export function Landkarte({
  karte,
  stile,
  zeichen,
  einstiege,
}: {
  karte: Karte;
  /** Farben je Themenfeld. */
  stile: Record<string, Record<string, string>>;
  /** Modulzeichen, vom Server gezeichnet. */
  zeichen: Record<string, ReactNode>;
  /** Vorschläge, solange noch kein Begriff gewählt ist. */
  einstiege: string[];
}): React.ReactElement {
  const gewaehlt = karte.begriffe[useSearchParams().get('begriff') ?? ''] ?? null;
  const [startfeld] = useState(gewaehlt?.feld ?? karte.felder[0]?.id);
  // Einmal geöffnete Felder bleiben offen. Sonst rutschte beim Antippen eines
  // Begriffs die Karte unter dem Finger weg.
  const [offen, setOffen] = useState<Record<string, boolean>>({});
  const blick = useRef<HTMLElement>(null);

  const waehle: Waehle = (ereignis, slug) => {
    const { button, metaKey, ctrlKey, shiftKey, altKey } = ereignis;
    if (button !== 0 || metaKey || ctrlKey || shiftKey || altKey) return;
    const ziel = karte.begriffe[slug];
    if (!ziel) return;
    ereignis.preventDefault();
    window.history.pushState(null, '', `?begriff=${slug}`);
    setOffen((bisher) => ({ ...bisher, [ziel.feld]: true }));

    // Mit der Maus in der Karte bleibt der Fokus, wo er ist: Der Blick steht
    // gut sichtbar daneben. Sonst geht er mit, auch weil der angetippte
    // Verweis im Blick gleich verschwindet.
    const mitTastatur = ereignis.detail === 0;
    const ausDemBlick = blick.current?.contains(ereignis.currentTarget) ?? false;
    const nebeneinander = window.matchMedia(NEBENEINANDER).matches;
    if (mitTastatur || ausDemBlick || !nebeneinander) {
      blick.current?.focus({ preventScroll: true });
      blick.current?.scrollIntoView({ block: nebeneinander ? 'nearest' : 'start' });
    }
  };

  const bezug = (slug: string): Bezug => {
    if (!gewaehlt) return null;
    if (slug === gewaehlt.slug) return 'gewaehlt';
    if (gewaehlt.davor.includes(slug)) return 'davor';
    return gewaehlt.danach.includes(slug) ? 'danach' : null;
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-8">
      <section
        ref={blick}
        id="blick"
        tabIndex={-1}
        aria-labelledby="blick-titel"
        style={(gewaehlt ? stile[gewaehlt.feld] : {}) as CSSProperties}
        className="lp-stage karten-blick"
      >
        {gewaehlt ? (
          <Blick begriff={gewaehlt} karte={karte} stile={stile} waehle={waehle} />
        ) : (
          <>
            <h2 id="blick-titel" className="text-xl font-bold tracking-tight">
              Wähle einen Begriff
            </h2>
            <p className="mt-2 text-[var(--fg-muted)]">
              Dann siehst du hier, worauf er aufbaut und wohin er führt.
            </p>
            <p id="blick-einstiege" className="mb-2 mt-5 text-sm font-semibold">
              Darauf baut besonders viel auf
            </p>
            <BegriffsListe
              titelId="blick-einstiege"
              slugs={einstiege}
              karte={karte}
              stile={stile}
              waehle={waehle}
            />
          </>
        )}
      </section>
      <p role="status" className="sr-only">
        {gewaehlt
          ? `Im Blick: ${gewaehlt.name}. Baut auf ${gewaehlt.davor.length} auf, führt zu ${gewaehlt.danach.length}.`
          : null}
      </p>

      <div className="space-y-3">
        {karte.felder.map((feld) => {
          const istOffen = offen[feld.id] ?? feld.id === startfeld;
          return (
            <details
              key={feld.id}
              open={istOffen}
              style={stile[feld.id] as CSSProperties}
              className="lp-stage lp-stage-fold karten-feld"
            >
              <summary
                className="karten-feld-kopf"
                onClick={(ereignis) => {
                  ereignis.preventDefault();
                  setOffen((bisher) => ({ ...bisher, [feld.id]: !istOffen }));
                }}
              >
                <h2 className="text-xl font-bold tracking-tight text-[var(--akzent)]">
                  {feld.titel}
                </h2>
                <span className="karten-feld-text">{feld.text}</span>
                <FeldStand feld={feld} bezug={bezug} />
                <BuehnenSymbol
                  name="pfeil"
                  groesse={22}
                  className="lp-stage-fold-arrow karten-feld-pfeil"
                />
                <span className="karten-feld-zeichen" aria-hidden="true">
                  {feld.module.map((modul) => (
                    <span key={modul.slug}>{zeichen[modul.slug]}</span>
                  ))}
                </span>
              </summary>
              <div className="karten-module">
                {feld.module.map((modul) => (
                  <section key={modul.slug} aria-labelledby={`karte-${modul.slug}`}>
                    <div className="mb-3 flex items-center gap-3">
                      {zeichen[modul.slug]}
                      <h3 id={`karte-${modul.slug}`} className="font-semibold leading-snug">
                        {modul.titel}
                      </h3>
                    </div>
                    <ul className="flex flex-wrap gap-2">
                      {modul.begriffe.map((slug) => (
                        <li key={slug}>
                          <BegriffsMarke
                            begriff={karte.begriffe[slug]!}
                            bezug={bezug(slug)}
                            waehle={waehle}
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}

/** Umfang des Felds und wie viele seiner Begriffe mit dem im Blick zu tun haben. */
function FeldStand({
  feld,
  bezug,
}: {
  feld: KartenFeld;
  bezug: (slug: string) => Bezug;
}): React.ReactElement {
  const slugs = feld.module.flatMap((modul) => modul.begriffe);
  const verbunden = slugs.filter((slug) => ['davor', 'danach'].includes(bezug(slug) ?? '')).length;
  return (
    <span className="karten-feld-stand">
      <span>{slugs.length} Begriffe</span>
      {slugs.some((slug) => bezug(slug) === 'gewaehlt') ? <strong>im Blick</strong> : null}
      {verbunden > 0 ? <strong>{verbunden} verbunden</strong> : null}
    </span>
  );
}

function BegriffsMarke({
  begriff,
  bezug,
  waehle,
}: {
  begriff: KartenBegriff;
  bezug: Bezug;
  waehle: Waehle;
}): React.ReactElement {
  return (
    <a
      href={kartenAdresse(begriff.slug)}
      aria-current={bezug === 'gewaehlt' ? 'true' : undefined}
      data-bezug={bezug ?? undefined}
      onClick={(ereignis) => waehle(ereignis, begriff.slug)}
      className="lp-stage-chip karten-begriff"
    >
      {begriff.name}
      {bezug === 'davor' ? <span className="karten-bezug">davor</span> : null}
      {bezug === 'danach' ? <span className="karten-bezug">danach</span> : null}
    </a>
  );
}

function BegriffsListe({
  titelId,
  slugs,
  karte,
  stile,
  waehle,
}: {
  /** Kennung der Zeile darüber, sie benennt die Liste für Vorleseprogramme. */
  titelId: string;
  slugs: readonly string[];
  karte: Karte;
  stile: Record<string, Record<string, string>>;
  waehle: Waehle;
}): React.ReactElement {
  return (
    <ul aria-labelledby={titelId} className="flex flex-wrap gap-2">
      {slugs.map((slug) => {
        const begriff = karte.begriffe[slug];
        if (!begriff) return null;
        return (
          <li key={slug} style={stile[begriff.feld] as CSSProperties} className="lp-stage">
            <a
              href={kartenAdresse(slug)}
              onClick={(ereignis) => waehle(ereignis, slug)}
              className="lp-stage-chip karten-begriff"
            >
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-full bg-[var(--akzent)]"
              />
              {begriff.name}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Ein Begriff mit dem Weg hinein und dem Weg hinaus. */
function Blick({
  begriff,
  karte,
  stile,
  waehle,
}: {
  begriff: KartenBegriff;
  karte: Karte;
  stile: Record<string, Record<string, string>>;
  waehle: Waehle;
}): React.ReactElement {
  const feld = karte.felder.find((f) => f.id === begriff.feld);
  const modul = feld?.module.find((m) => m.slug === begriff.modul);
  return (
    <>
      <p id="blick-davor" className="mb-2 text-sm font-semibold">
        Baut auf
      </p>
      {begriff.davor.length > 0 ? (
        <BegriffsListe
          titelId="blick-davor"
          slugs={begriff.davor}
          karte={karte}
          stile={stile}
          waehle={waehle}
        />
      ) : (
        <p className="text-[var(--fg-muted)]">Nichts. Hier kannst du direkt anfangen.</p>
      )}
      <Verbinder />
      <div className="karten-mitte">
        <p className="text-sm font-semibold text-[var(--akzent)]">
          {feld?.titel} · {modul?.titel}
        </p>
        <h2 id="blick-titel" className="mt-1 text-xl font-bold leading-snug tracking-tight">
          {begriff.name}
        </h2>
        <p className="mt-2 text-[0.9375rem] leading-relaxed">{begriff.beschreibung}</p>
        <p className="mt-3 flex flex-col text-[0.9375rem]">
          <Link
            href={`/lektion/${begriff.lektion.slug}/1`}
            prefetch={false}
            className="flex min-h-11 items-center font-semibold underline underline-offset-4"
          >
            Lektion: {begriff.lektion.title}
          </Link>
          <Link
            href={`/glossar#${begriff.slug}`}
            prefetch={false}
            className="flex min-h-11 items-center font-semibold underline underline-offset-4"
          >
            Im Glossar ansehen
          </Link>
        </p>
      </div>
      <Verbinder />
      <p id="blick-danach" className="mb-2 text-sm font-semibold">
        Führt zu
      </p>
      {begriff.danach.length > 0 ? (
        <BegriffsListe
          titelId="blick-danach"
          slugs={begriff.danach}
          karte={karte}
          stile={stile}
          waehle={waehle}
        />
      ) : (
        <p className="text-[var(--fg-muted)]">
          Noch kein anderer Begriff baut darauf auf. Hier endet dieser Weg.
        </p>
      )}
    </>
  );
}

function Verbinder(): React.ReactElement {
  return (
    <span aria-hidden="true" className="karten-verbinder">
      <BuehnenSymbol name="pfeil" groesse={20} strich={2.5} />
    </span>
  );
}
