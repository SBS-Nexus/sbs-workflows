'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Aufgabe, type AufgabenAnsicht } from '@/components/aufgabe/aufgaben-karte';
import { KleinesModell } from '@/components/lektion/modelle/kleines-modell';
import { BuehnenKopf } from '@/components/lernbuehne/buehnen-kopf';
import { SchrittLeiste, schrittKlick } from '@/components/lernbuehne/schritt-leiste';
import { Icon } from '@/components/ui/icon';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { ButtonLink, Callout, CardLink } from '@/components/ui/primitives';
import { anfangsSchritt } from '@/domain/aufgabe/einstieg';
import { moduleTheme, themeStyle } from '@/domain/design/module-theme';
import { modellVonLektion } from '@/domain/lektion/modelle';
import type { UebungsDatensatz } from '@/domain/sql/schema';
import { lernSchritte, leseSchritt } from '@/lib/learning-stage';
import type { Lektionsstand } from '@/server/lernen/lektionsstand';

export interface LektionsAnsicht {
  slug: string;
  titel: string;
  leitfrage: string;
  minuten: number;
  lernziele: readonly string[];
  modul: { slug: string; titel: string; order: number };
}

/**
 * Lektion auf der gemeinsamen Lernbühne (docs/LERNERLEBNIS.md).
 *
 * Idee, Aufgaben, Rückblick: ein Schritt je Bildschirm, jeder mit eigener
 * Adresse (`?schritt=3`). Alle Schritte sind schon geladen, deshalb wechselt
 * die Seite sie ohne Neuladen. Was einmal offen war, bleibt im Hintergrund
 * stehen: Eine angefangene Abfrage geht beim Nachlesen nicht verloren.
 *
 * Die Tabellen liegen auf breiten Bildschirmen immer daneben, so wie auf der
 * Werkbank. Wer die Daten nicht sieht, rät beim Abfragen. Auf dem Telefon
 * stehen sie darunter, mit einem Sprung dorthin.
 *
 * Bewusst **ohne** Punkte, Serien oder Ranglisten: Der Kopf zählt Aufgaben,
 * die sitzen, nach derselben Regel wie der Abschluss.
 */
export function Lektionsbuehne({
  lektion,
  text,
  tabellen,
  aufgaben,
  datensatz,
  anfangsstand,
}: {
  lektion: LektionsAnsicht;
  /** Erklärtext, auf dem Server gezeichnet. */
  text: ReactNode;
  /** Tabellen des Übungsdatensatzes, auf dem Server gezeichnet. */
  tabellen: ReactNode;
  aufgaben: readonly AufgabenAnsicht[];
  datensatz?: UebungsDatensatz;
  anfangsstand: Lektionsstand;
}): React.ReactElement {
  const [stand, setStand] = useState(anfangsstand);
  // Nur in dieser Sitzung abgeschlossen: Dann ist es ein Moment, sonst ein Stand.
  const [geradeGeschafft, setGeradeGeschafft] = useState(false);

  const geloest = aufgaben.map((aufgabe) => stand.geloesteAufgaben.includes(aufgabe.slug));
  const schritte = lernSchritte(
    geloest.map((bestanden) => ({ bestanden })),
    { beispiel: false },
  );
  const gesamt = schritte.length;
  // Der Wiedereinstieg steht mit dem Laden fest, damit „Zurück“ im Browser
  // wieder genau dorthin führt.
  const [anfang] = useState(() => anfangsSchritt(geloest, anfangsstand.abgeschlossen));
  const aktuell = leseSchritt(useSearchParams().get('schritt'), gesamt) ?? anfang;
  const schritt = schritte[aktuell - 1];

  const [besucht, setBesucht] = useState<ReadonlySet<number>>(() => new Set([aktuell]));
  if (!besucht.has(aktuell)) setBesucht(new Set(besucht).add(aktuell));

  const buehne = useRef<HTMLElement>(null);
  const zuletzt = useRef(aktuell);
  useEffect(() => {
    if (zuletzt.current === aktuell) return;
    zuletzt.current = aktuell;
    window.scrollTo({ top: 0 });
    buehne.current?.focus({ preventScroll: true });
  }, [aktuell]);

  function beiNeuemStand(neu: Lektionsstand): void {
    if (neu.abgeschlossen && !stand.abgeschlossen) setGeradeGeschafft(true);
    setStand(neu);
  }

  const adresse = (nummer: number): string => `/lernen/${lektion.slug}?schritt=${nummer}`;
  const wechsle = (nummer: number): void => {
    window.history.pushState(null, '', adresse(nummer));
  };

  const stil = themeStyle(moduleTheme(lektion.modul.order));
  const modell = modellVonLektion(lektion.slug);
  const aufgabenSchritt = schritt?.art === 'aufgabe';
  const nochZuTun = aufgabenSchritt && !schritt.bestanden;

  return (
    <div className="lp-stage-page" style={stil}>
      <BuehnenKopf
        zeichen={<ModulZeichen modul={lektion.modul.slug} order={lektion.modul.order} />}
        ort={{
          name: lektion.modul.titel,
          href: `/lernen?modul=${lektion.modul.slug}#modul-${lektion.modul.slug}`,
        }}
        titel={lektion.titel}
        stil={stil}
        breit
      >
        <p className="lp-stage-count">
          Schritt {aktuell} von {gesamt}
          <span className="lp-stage-only-narrow"> · {schritt?.name}</span>
          {' · '}
          {aktuell === 1 ? `etwa ${lektion.minuten} Minuten` : null}
          {/* Als `status` wird der neue Stand vorgelesen, sobald eine Aufgabe sitzt. */}
          <span role="status" className={aktuell === 1 ? 'sr-only' : undefined}>
            {stand.geloest} von {stand.gesamt} Aufgaben gelöst
            {geradeGeschafft ? <span className="sr-only">. Lektion abgeschlossen.</span> : null}
          </span>
        </p>
        <SchrittLeiste
          schritte={schritte}
          aktuell={aktuell}
          adresse={adresse}
          beiWechsel={wechsle}
        />
      </BuehnenKopf>

      <div className="lp-stage-body" data-breit>
        <div className="lp-stage-columns" data-spalten="2">
          <section
            ref={buehne}
            tabIndex={-1}
            aria-label={`Schritt ${aktuell}: ${schritt?.name ?? ''}`}
            className="lp-stage-main lp-stage-focus"
          >
            {schritte.map((eintrag, i) => {
              if (!besucht.has(i + 1)) return null;
              const aufgabe = eintrag.nummer ? aufgaben[eintrag.nummer - 1] : undefined;
              return (
                <div key={eintrag.name} hidden={i + 1 !== aktuell}>
                  {eintrag.art === 'idee' ? (
                    <section aria-labelledby="leitfrage">
                      <h2 id="leitfrage" className="text-xl font-bold leading-snug tracking-tight">
                        {lektion.leitfrage}
                      </h2>
                      <div className="mt-4">{text}</div>
                      {modell ? (
                        <div className="mt-6">
                          <KleinesModell name={modell} />
                        </div>
                      ) : null}
                    </section>
                  ) : null}
                  {aufgabe ? (
                    <>
                      <a href="#nachsehen" className="lp-stage-place mb-4 inline-block lg:hidden">
                        Tabellen und Erklärung nachsehen
                      </a>
                      <Aufgabe
                        aufgabe={aufgabe}
                        datensatz={datensatz}
                        geloest={eintrag.bestanden}
                        beiNeuemStand={beiNeuemStand}
                        ebene={2}
                      />
                    </>
                  ) : null}
                  {eintrag.art === 'rueckblick' ? (
                    <Rueckblick
                      lektion={lektion}
                      stand={stand}
                      geradeGeschafft={geradeGeschafft}
                      offene={schritte.flatMap((s, index) =>
                        s.nummer !== undefined && !s.bestanden
                          ? [
                              {
                                name: s.name,
                                href: adresse(index + 1),
                                onClick: schrittKlick(index + 1, wechsle),
                              },
                            ]
                          : [],
                      )}
                    />
                  ) : null}
                </div>
              );
            })}
          </section>

          {schritt?.art === 'rueckblick' ? (
            <aside className="lp-stage-aside">
              <Lernziele ziele={lektion.lernziele} />
            </aside>
          ) : null}

          <nav aria-label="Zwischen den Schritten" className="lp-stage-nav">
            {aktuell > 1 ? (
              <ButtonLink
                href={adresse(aktuell - 1)}
                prefetch={false}
                onClick={schrittKlick(aktuell - 1, wechsle)}
                variant="ghost"
              >
                <Icon name="zurueck" size={18} />
                Zurück
              </ButtonLink>
            ) : (
              <span />
            )}
            {aktuell < gesamt ? (
              <ButtonLink
                href={adresse(aktuell + 1)}
                prefetch={false}
                onClick={schrittKlick(aktuell + 1, wechsle)}
                variant={nochZuTun ? 'secondary' : 'primary'}
              >
                Weiter
                <Icon name="vor" size={18} />
              </ButtonLink>
            ) : (
              <ButtonLink href="/lernen" variant="secondary">
                Zum Lernpfad
              </ButtonLink>
            )}
          </nav>

          {schritt?.art === 'rueckblick' ? null : (
            <aside id="nachsehen" className="lp-stage-aside scroll-mt-20 space-y-6">
              {schritt?.art === 'idee' ? (
                <Lernziele ziele={lektion.lernziele} />
              ) : (
                <details className="lp-stage-fold lp-stage-panel">
                  <summary className="flex min-h-7 items-center justify-between gap-3 font-semibold">
                    Erklärung nachlesen
                    <Icon name="runter" size={20} className="lp-stage-fold-arrow" />
                  </summary>
                  <div className="mt-4">{text}</div>
                </details>
              )}
              {tabellen}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}

function Lernziele({ ziele }: { ziele: readonly string[] }): React.ReactElement | null {
  if (ziele.length === 0) return null;
  return (
    <section aria-labelledby="danach">
      <h2 id="danach" className="lp-stage-h">
        Das nimmst du mit
      </h2>
      <ul className="mt-3 space-y-2.5">
        {ziele.map((ziel) => (
          <li key={ziel} className="flex gap-3">
            <Icon name="haken" size={20} className="mt-0.5 shrink-0 text-[var(--akzent)]" />
            <span>{ziel}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Rueckblick({
  lektion,
  stand,
  geradeGeschafft,
  offene,
}: {
  lektion: LektionsAnsicht;
  stand: Lektionsstand;
  geradeGeschafft: boolean;
  offene: {
    name: string;
    href: string;
    onClick: React.MouseEventHandler<HTMLAnchorElement>;
  }[];
}): React.ReactElement {
  const modulFertig = stand.modul.fertig === stand.modul.gesamt;

  return (
    <div className="space-y-8">
      {stand.abgeschlossen ? (
        <section aria-labelledby="abschluss" className="lp-stage-finish">
          <ModulZeichen
            modul={lektion.modul.slug}
            order={lektion.modul.order}
            zustand={modulFertig ? 'fertig' : 'begonnen'}
            groesse="lg"
            className={geradeGeschafft ? 'lp-stage-stamp' : undefined}
          />
          <h2 id="abschluss" className="mt-4 text-2xl font-bold tracking-tight">
            Lektion abgeschlossen
          </h2>
          <p className="mt-1.5 max-w-md">
            {stand.gesamt === stand.geloest
              ? `Alle ${stand.gesamt} bewerteten Aufgaben sitzen.`
              : `${stand.geloest} von ${stand.gesamt} bewerteten Aufgaben sitzen gerade. Abgeschlossen bleibt sie trotzdem.`}{' '}
            Was du hier geübt hast, kommt in den Wiederholungen zurück.
          </p>
          <p className="mt-3 text-sm font-semibold text-[var(--akzent)]">
            {modulFertig
              ? `Das Modul „${lektion.modul.titel}“ ist komplett. Sein Zeichen gehört jetzt dir.`
              : `${stand.modul.fertig} von ${stand.modul.gesamt} Lektionen in diesem Modul`}
          </p>
        </section>
      ) : (
        <Callout tone="info" title="Noch nicht ganz">
          <p>
            {stand.geloest} von {stand.gesamt} Aufgaben gelöst. Die Lektion ist abgeschlossen,
            sobald jede davon sitzt.
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {offene.map(({ name, ...ziel }) => (
              <li key={ziel.href}>
                <a {...ziel} className="lp-stage-chip">
                  {name} öffnen
                </a>
              </li>
            ))}
          </ul>
        </Callout>
      )}

      <section aria-labelledby="anschluss">
        <h2 id="anschluss" className="lp-stage-h">
          Wie es von hier aus geht
        </h2>
        <div className="mt-3 space-y-3">
          <NaechstesZiel lektion={lektion} stand={stand} />
          {stand.projekt ? (
            <CardLink href={`/projekte/${stand.projekt.slug}`}>
              <span className="flex items-center gap-4">
                <span className="flex size-13 shrink-0 items-center justify-center rounded-[28%] border-2 border-[var(--akzent)] text-[var(--akzent)]">
                  <Icon name="projekte" size={24} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm text-[var(--text-muted)]">
                    Ein Projekt, das dieses Modul braucht
                  </span>
                  <span className="block text-lg font-semibold">{stand.projekt.titel}</span>
                </span>
              </span>
            </CardLink>
          ) : null}
        </div>
        <p className="mt-4 text-[var(--text-muted)]">
          Zum freien Ausprobieren mit denselben Tabellen gibt es{' '}
          <Link href="/abfrage" className="font-medium text-[var(--accent)] underline">
            Abfrage schreiben
          </Link>
          .
        </p>
      </section>
    </div>
  );
}

function NaechstesZiel({
  lektion,
  stand,
}: {
  lektion: LektionsAnsicht;
  stand: Lektionsstand;
}): React.ReactElement {
  const naechste = stand.naechste;
  return (
    <CardLink
      href={naechste ? `/lernen/${naechste.slug}` : '/projekte'}
      emphasis={stand.abgeschlossen ? 'accent' : 'none'}
    >
      <span className="flex items-center gap-4">
        {naechste ? (
          <ModulZeichen
            modul={naechste.modul.slug}
            order={naechste.modul.order}
            zustand="begonnen"
          />
        ) : (
          <Icon name="projekte" size={32} className="shrink-0 text-[var(--akzent)]" />
        )}
        <span className="min-w-0">
          <span className="block text-sm text-[var(--text-muted)]">
            {!naechste
              ? 'Das war die letzte Lektion'
              : naechste.modul.slug === lektion.modul.slug
                ? 'Nächste Lektion'
                : `Nächste Lektion, neues Modul: ${naechste.modul.titel}`}
          </span>
          <span className="block text-lg font-semibold">
            {naechste ? naechste.titel : 'Zu den Projekten'}
          </span>
          {naechste ? (
            <span className="block text-sm text-[var(--text-muted)]">
              etwa {naechste.minuten} Minuten
            </span>
          ) : null}
        </span>
      </span>
    </CardLink>
  );
}
