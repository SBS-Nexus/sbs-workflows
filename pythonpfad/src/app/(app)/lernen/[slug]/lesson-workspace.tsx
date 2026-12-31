'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { WorkedExampleRunner } from '@/components/editor/worked-example-runner';
import { ExercisePanel } from '@/components/exercise/exercise-panel';
import { useFeedback } from '@/components/feedback/use-feedback';
import { AufdeckListe } from '@/components/lernbuehne/aufdeck-liste';
import { KleinesModell } from '@/components/lektion/modelle/kleines-modell';
import { BuehnenKopf } from '@/components/lernbuehne/buehnen-kopf';
import { SchrittLeiste, schrittKlick } from '@/components/lernbuehne/schritt-leiste';
import { Icon } from '@/components/ui/icon';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { Button, ButtonLink, Callout, CardLink, CodeBlock } from '@/components/ui/primitives';
import { moduleTheme, themeStyle } from '@/domain/design/module-theme';
import { modellVonLektion } from '@/domain/lektion/modelle';
import { anfangsSchritt } from '@/domain/lesson/resume-step';
import { lernSchritte, leseSchritt } from '@/lib/learning-stage';
import {
  completeLessonAction,
  saveSectionAction,
  startLessonAction,
} from '@/server/actions/lesson-actions';
import type { LessonView } from '@/server/services/lesson-service';

/**
 * Lektion auf der gemeinsamen Lernbühne (docs/LERNERLEBNIS.md).
 *
 * Idee, Beispiel, Aufgaben, Rückblick: ein Schritt je Bildschirm, jeder mit
 * eigener Adresse (`?schritt=3`). Alle Schritte sind schon geladen, deshalb
 * wechselt die Seite sie ohne Neuladen. Was einmal offen war, bleibt im
 * Hintergrund stehen: Eine angefangene Antwort geht beim Nachsehen nicht
 * verloren.
 *
 * Auf breiten Bildschirmen liegen Idee und Beispiel neben der Aufgabe, auf
 * dem Telefon darunter, mit einem Sprung dorthin.
 */
export function LessonWorkspace({ lesson }: { lesson: LessonView }): React.ReactElement {
  const [passed, setPassed] = useState<ReadonlySet<string>>(
    () => new Set(lesson.exercises.filter((e) => e.lastResult === 'PASSED').map((e) => e.slug)),
  );
  const [completed, setCompleted] = useState(lesson.progress.state === 'COMPLETED');

  const schritte = lernSchritte(
    lesson.exercises.map((exercise) => ({ bestanden: passed.has(exercise.slug) })),
  );
  const gesamt = schritte.length;
  // Der Wiedereinstieg steht mit dem Laden fest, damit „Zurück“ im Browser
  // wieder genau dorthin führt.
  const [anfang] = useState(() => anfangsSchritt(lesson.progress, gesamt));
  const aktuell = leseSchritt(useSearchParams().get('schritt'), gesamt) ?? anfang;
  const schritt = schritte[aktuell - 1];

  const [besucht, setBesucht] = useState<ReadonlySet<number>>(() => new Set([aktuell]));
  if (!besucht.has(aktuell)) setBesucht(new Set(besucht).add(aktuell));

  const buehne = useRef<HTMLElement>(null);
  const zuletzt = useRef(aktuell);

  useEffect(() => {
    void startLessonAction(lesson.slug);
  }, [lesson.slug]);

  useEffect(() => {
    if (zuletzt.current === aktuell) return;
    zuletzt.current = aktuell;
    // Wer schnell weiterklickt, hat zwei Speicheraufträge zugleich unterwegs, und
    // der ältere kann zuletzt ankommen. Dann den neuesten Schritt noch einmal melden.
    const merke = async (): Promise<void> => {
      let gemeldet: number;
      do {
        gemeldet = zuletzt.current;
        await saveSectionAction(lesson.slug, `schritt-${gemeldet}`);
      } while (gemeldet !== zuletzt.current);
    };
    void merke();
    window.scrollTo({ top: 0 });
    buehne.current?.focus({ preventScroll: true });
  }, [aktuell, lesson.slug]);

  const adresse = (nummer: number): string => `/lernen/${lesson.slug}?schritt=${nummer}`;
  const wechsle = (nummer: number): void => {
    window.history.pushState(null, '', adresse(nummer));
  };

  const stil = themeStyle(moduleTheme(lesson.moduleOrder));
  const aufgabe = schritt?.nummer ? lesson.exercises[schritt.nummer - 1] : undefined;
  const nochZuTun = aufgabe !== undefined && !passed.has(aufgabe.slug);

  return (
    <div className="lp-stage-page" style={stil}>
      <BuehnenKopf
        zeichen={<ModulZeichen modul={lesson.moduleSlug} order={lesson.moduleOrder} />}
        ort={{
          name: lesson.moduleTitle,
          href: `/lernen?modul=${lesson.moduleSlug}#modul-${lesson.moduleSlug}`,
        }}
        titel={lesson.title}
        stil={stil}
        breit
      >
        <p className="lp-stage-count">
          Schritt {aktuell} von {gesamt}
          <span className="lp-stage-only-narrow"> · {schritt?.name}</span>
          {' · '}
          {aktuell === 1 ? `etwa ${lesson.estimatedMinutes} Minuten` : null}
          {/* Als `status` wird der neue Stand vorgelesen, sobald eine Aufgabe besteht. */}
          <span role="status" className={aktuell === 1 ? 'sr-only' : undefined}>
            {passed.size} von {lesson.exercises.length} Aufgaben gelöst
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
        <div className="lp-stage-columns" data-spalten={schritt?.art === 'beispiel' ? 'voll' : '2'}>
          <section
            ref={buehne}
            tabIndex={-1}
            aria-label={`Schritt ${aktuell}: ${schritt?.name ?? ''}`}
            className="lp-stage-main lp-stage-focus"
          >
            {schritte.map((eintrag, i) => {
              if (!besucht.has(i + 1)) return null;
              const exercise = eintrag.nummer ? lesson.exercises[eintrag.nummer - 1] : undefined;
              return (
                <div key={eintrag.name} hidden={i + 1 !== aktuell}>
                  {eintrag.art === 'idee' ? <Idee lesson={lesson} /> : null}
                  {eintrag.art === 'beispiel' ? (
                    <Beispiel
                      lesson={lesson}
                      offen={
                        lesson.progress.state === 'COMPLETED' ||
                        lesson.exercises.some((e) => e.attempts > 0)
                      }
                    />
                  ) : null}
                  {exercise ? (
                    <>
                      <a href="#nachsehen" className="lp-stage-place mb-4 inline-block lg:hidden">
                        Idee und Beispiel nachsehen
                      </a>
                      <ExercisePanel
                        exercise={exercise}
                        lessonSlug={lesson.slug}
                        ebene={2}
                        onPassed={() => setPassed((vorher) => new Set(vorher).add(exercise.slug))}
                      />
                    </>
                  ) : null}
                  {eintrag.art === 'rueckblick' ? (
                    <Rueckblick
                      lesson={lesson}
                      passed={passed.size}
                      completed={completed}
                      onCompleted={() => setCompleted(true)}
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

          {schritt?.art === 'idee' ? (
            <aside className="lp-stage-aside">
              <Mitnehmen lesson={lesson} />
            </aside>
          ) : null}
          {schritt?.art === 'rueckblick' ? (
            <aside className="lp-stage-aside">
              <Stolperstellen lesson={lesson} />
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

          {aufgabe ? (
            <aside
              id="nachsehen"
              aria-labelledby="nachsehen-titel"
              className="lp-stage-aside scroll-mt-20 space-y-5"
            >
              <h2 id="nachsehen-titel" className="lp-stage-h">
                Zum Nachsehen
              </h2>
              <p className="lp-stage-idea">{lesson.mentalModel}</p>
              <CodeBlock code={lesson.workedExample.code} label="Beispiel" />
              <Ausgabe text={lesson.workedExample.output} />
            </aside>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Erst die Frage aus dem Alltag, dann das Bild dazu, dann etwas zum Drehen. */
function Idee({ lesson }: { lesson: LessonView }): React.ReactElement {
  const modell = modellVonLektion(lesson.slug);
  return (
    <div className="space-y-8">
      <section aria-labelledby="alltag">
        <h2 id="alltag" className="lp-stage-h">
          Aus dem Alltag
        </h2>
        <p className="mt-2 text-lg leading-relaxed">{lesson.everydayProblem}</p>
      </section>

      <section aria-labelledby="modell" className="lp-stage-idea">
        <h2 id="modell" className="lp-stage-h flex items-center gap-2">
          <Icon name="gluehbirne" size={22} className="text-[var(--akzent)]" />
          So kannst du es dir vorstellen
        </h2>
        <p className="mt-2 leading-relaxed">{lesson.mentalModel}</p>
      </section>

      {modell ? <KleinesModell name={modell} /> : null}
    </div>
  );
}

/** Was man danach kann und welche Begriffe dabei fallen. */
function Mitnehmen({ lesson }: { lesson: LessonView }): React.ReactElement {
  const begriffe = lesson.concepts.filter((concept) => concept.isPrimary);
  return (
    <div className="space-y-8">
      <section aria-labelledby="danach">
        <h2 id="danach" className="lp-stage-h">
          Das nimmst du mit
        </h2>
        <ul className="mt-3 space-y-2.5">
          {lesson.learningObjectives.map((objective) => (
            <li key={objective} className="flex gap-3">
              <Icon name="haken" size={20} className="mt-0.5 shrink-0 text-[var(--akzent)]" />
              <span>{objective}</span>
            </li>
          ))}
        </ul>
      </section>

      {begriffe.length > 0 ? (
        <section aria-labelledby="begriffe">
          <h2 id="begriffe" className="lp-stage-h">
            Begriffe in dieser Lektion
          </h2>
          <dl className="mt-3 space-y-3">
            {begriffe.map((concept) => (
              <div key={concept.slug}>
                <dt className="font-semibold">{concept.name}</dt>
                <dd className="text-[var(--text-muted)]">{concept.description}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}

/**
 * Das Programm links, die Erklärung Zeile für Zeile rechts. Hervorgehoben ist
 * die Zeile, um die es gerade geht.
 */
function Beispiel({ lesson, offen }: { lesson: LessonView; offen: boolean }): React.ReactElement {
  const { code, annotations, output, trace } = lesson.workedExample;
  const zeilen = annotations.map((annotation) => annotation.line);
  const [stand, setStand] = useState({ gezeigt: offen ? annotations.length : 1, einzeln: !offen });
  const zeile = stand.einzeln ? zeilen[stand.gezeigt - 1] : undefined;

  return (
    <section aria-labelledby="beispiel">
      <h2 id="beispiel" className="lp-stage-h">
        Einmal ganz durchgespielt
      </h2>
      <p className="mb-6 mt-2 text-lg leading-relaxed">
        Überlege vor jedem Schritt kurz, was die Zeile tut. Die Zahl nennt die Zeile im Programm.
      </p>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="lg:sticky lg:top-24">
          <CodeBlock
            code={code}
            label="Beispielprogramm"
            highlightLines={zeile === undefined ? [] : [zeile]}
          />
        </div>
        <AufdeckListe
          offen={offen}
          marke={(i) => zeilen[i]}
          beiStand={(gezeigt) =>
            setStand((vorher) => ({ gezeigt, einzeln: gezeigt === vorher.gezeigt + 1 }))
          }
          eintraege={annotations.map((annotation) => (
            <span key={annotation.line}>
              <span className="sr-only">Zeile {annotation.line}: </span>
              {annotation.text}
            </span>
          ))}
          ergebnis={<Ausgabe text={output} />}
        />
      </div>

      {trace.length > 0 ? (
        <details className="lp-stage-fold lp-stage-panel mt-8">
          <summary className="flex min-h-7 items-center justify-between gap-3 font-semibold">
            Werte im Verlauf ansehen
            <Icon name="runter" size={20} className="lp-stage-fold-arrow" />
          </summary>
          <ol className="mt-4 space-y-3">
            {trace.map((step) => (
              <li key={step.step} className="flex gap-3">
                <span aria-hidden="true" className="lp-stage-number">
                  {step.step}
                </span>
                <span className="min-w-0 self-center">
                  {step.description}{' '}
                  <span className="font-mono text-sm text-[var(--text-muted)]">{step.state}</span>
                </span>
              </li>
            ))}
          </ol>
        </details>
      ) : null}

      {/* Die Erklärung oben ist geschrieben und geprüft. Hier läuft dasselbe
          Beispiel wirklich, und man kann es verändern. */}
      <WorkedExampleRunner code={code} />
    </section>
  );
}

function Ausgabe({ text }: { text: string }): React.ReactElement {
  return (
    <div>
      <p className="font-semibold text-[var(--akzent)]">Ausgabe</p>
      <pre className="mt-1.5 overflow-x-auto font-mono text-sm leading-relaxed">{text}</pre>
    </div>
  );
}

function Stolperstellen({ lesson }: { lesson: LessonView }): React.ReactElement {
  return (
    <section aria-labelledby="stolperstellen">
      <h2 id="stolperstellen" className="lp-stage-h">
        Typische Stolperstellen
      </h2>
      <ul className="mt-3 space-y-3">
        {lesson.commonMistakes.map((mistake) => (
          <li key={mistake.mistake} className="lp-stage-panel">
            <p className="font-semibold">{mistake.mistake}</p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">{mistake.why}</p>
            <p className="mt-2 flex gap-2 text-sm">
              <Icon name="vor" size={18} className="mt-0.5 shrink-0 text-[var(--akzent)]" />
              <span>
                <strong>Besser:</strong> {mistake.fix}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Rueckblick({
  lesson,
  passed,
  completed,
  onCompleted,
  offene,
}: {
  lesson: LessonView;
  passed: number;
  completed: boolean;
  onCompleted: () => void;
  offene: {
    name: string;
    href: string;
    onClick: React.MouseEventHandler<HTMLAnchorElement>;
  }[];
}): React.ReactElement {
  const [reflection, setReflection] = useState('');
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const abschluss = useRef<HTMLElement>(null);
  const melde = useFeedback();

  const { total, completedOthers } = lesson.moduleProgress;
  const fertig = completedOthers + (completed ? 1 : 0);
  const modulFertig = fertig === total;

  const abschliessen = async (): Promise<void> => {
    setBusy(true);
    try {
      const result = await completeLessonAction({ lessonSlug: lesson.slug, reflection });
      setMeldung({ ok: result.ok, text: result.message });
      // Nur, wenn die Lektion wirklich abgeschlossen wurde. Bei „noch Aufgaben
      // offen" ist die Antwort eine Information, kein Anlass zum Feiern.
      if (result.ok) {
        melde('lektion-fertig');
        onCompleted();
      }
    } finally {
      setBusy(false);
    }
  };

  // Nach dem Abschluss verschwindet der Knopf. Der Fokus geht auf das Ergebnis.
  useEffect(() => {
    if (meldung?.ok) abschluss.current?.focus();
  }, [meldung]);

  return (
    <div className="space-y-8">
      {completed ? (
        <section
          ref={abschluss}
          tabIndex={-1}
          aria-labelledby="abschluss"
          className="lp-stage-finish lp-stage-focus"
        >
          <ModulZeichen
            modul={lesson.moduleSlug}
            order={lesson.moduleOrder}
            zustand={modulFertig ? 'fertig' : 'begonnen'}
            groesse="lg"
            className="lp-stage-stamp"
          />
          <h2 id="abschluss" className="mt-4 text-2xl font-bold tracking-tight">
            Lektion abgeschlossen
          </h2>
          <p className="mt-1.5 max-w-md">
            {meldung?.text ?? 'Du hast jede Aufgabe mindestens einmal gelöst.'}
          </p>
          <p className="mt-3 text-sm font-semibold text-[var(--akzent)]">
            {modulFertig
              ? `Das Modul „${lesson.moduleTitle}“ ist komplett. Sein Zeichen gehört jetzt dir.`
              : `${fertig} von ${total} Lektionen in diesem Modul`}
          </p>
        </section>
      ) : offene.length > 0 ? (
        <Callout tone="info" title="Noch nicht ganz">
          <p>
            {passed} von {lesson.exercises.length} Aufgaben gelöst. Eine Lektion gilt erst als
            abgeschlossen, wenn jede Aufgabe mindestens einmal bestanden wurde.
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
      ) : null}

      <section aria-labelledby="fragen">
        <h2 id="fragen" className="lp-stage-h">
          Kurz nachdenken
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          {lesson.reflectionPrompts.map((prompt) => (
            <li key={prompt}>{prompt}</li>
          ))}
        </ul>
        {completed ? null : (
          <>
            <label htmlFor="reflexion" className="mt-5 block font-semibold">
              Deine Notiz (freiwillig)
            </label>
            <p id="reflexion-hinweis" className="text-sm text-[var(--text-muted)]">
              Sie wird nicht bewertet und nicht im Klartext gespeichert.
            </p>
            <textarea
              id="reflexion"
              aria-describedby="reflexion-hinweis"
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
              rows={3}
              className="mt-2 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3"
            />
            <Button
              type="button"
              className="mt-4"
              variant={offene.length > 0 ? 'secondary' : 'primary'}
              onClick={() => void abschliessen()}
              disabled={busy}
            >
              {busy ? 'Wird geprüft …' : 'Lektion abschließen'}
            </Button>
            {meldung && !meldung.ok ? (
              <Callout tone="caution" live className="mt-4">
                {meldung.text}
              </Callout>
            ) : null}
          </>
        )}
      </section>

      <section aria-labelledby="anschluss">
        <h2 id="anschluss" className="lp-stage-h">
          Wie es von hier aus geht
        </h2>
        <div className="mt-3 space-y-3">
          <NaechstesZiel lesson={lesson} betont={completed} />
          {lesson.moduleProject ? (
            <CardLink href={`/projekte/${lesson.moduleProject.slug}`}>
              <span className="flex items-center gap-4">
                <span className="flex size-13 shrink-0 items-center justify-center rounded-[28%] border-2 border-[var(--akzent)] text-[var(--akzent)]">
                  <Icon name="projekte" size={24} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm text-[var(--text-muted)]">
                    Ein Projekt, das dieses Modul braucht
                  </span>
                  <span className="block text-lg font-semibold">{lesson.moduleProject.title}</span>
                  <span className="block text-sm text-[var(--text-muted)]">
                    etwa {lesson.moduleProject.estimatedMinutes} Minuten
                  </span>
                </span>
              </span>
            </CardLink>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function NaechstesZiel({
  lesson,
  betont,
}: {
  lesson: LessonView;
  betont: boolean;
}): React.ReactElement {
  const next = lesson.nextLesson;
  return (
    <CardLink
      href={next ? `/lernen/${next.slug}` : '/projekte'}
      emphasis={betont ? 'accent' : 'none'}
    >
      <span className="flex items-center gap-4">
        {next ? (
          <ModulZeichen modul={next.moduleSlug} order={next.moduleOrder} zustand="begonnen" />
        ) : (
          <Icon name="projekte" size={32} className="shrink-0 text-[var(--akzent)]" />
        )}
        <span className="min-w-0">
          <span className="block text-sm text-[var(--text-muted)]">
            {!next
              ? 'Alle Lektionen geschafft'
              : next.moduleSlug === lesson.moduleSlug
                ? 'Nächste Lektion'
                : `Nächste Lektion, neues Modul: ${next.moduleTitle}`}
          </span>
          <span className="block text-lg font-semibold">
            {next ? next.title : 'Zu den Projekten'}
          </span>
          {next ? (
            <span className="block text-sm text-[var(--text-muted)]">
              etwa {next.estimatedMinutes} Minuten
            </span>
          ) : null}
        </span>
      </span>
    </CardLink>
  );
}
