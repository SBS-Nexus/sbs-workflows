'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitExerciseAction, revealHintAction } from '@/server/actions/exercise-actions';
import { Button, Callout, Badge } from '@/components/ui/primitives';
import { Icon } from '@/components/ui/icon';
import { CommitGraph, DiffAnsicht, GitStatusAnsicht } from '@/components/git/git-views';
import type { DateiStatus } from '@/domain/git/working-tree';
import type { PublicExercise } from '@/server/services/exercise-service';
import type { Hint, Submission } from '@/domain/content/exercise-payload';
import { hintLevelLabel } from '@/domain/hints/hint-ladder';
import { fuehreBefehlAus, type SimuliertesDateisystem } from '@/domain/labs/terminal';
import { eigenerEintrag } from '@/domain/eintraege';

/**
 * Rendert eine Aufgabe anhand ihrer Interaktionsform (`payload.kind`) und
 * reicht die Antwort über die Server Action ein. Eine Komponente für alle
 * Interaktionsformen dieser Ausbaustufe — jede Form braucht wenig genug
 * Darstellungslogik, dass eine Aufspaltung nach Interaktionsform nur Umwege
 * erzeugen würde (vgl. pythonpfad/docs/ARCHITEKTUR.md §2.6: die Interaktionsform steuert nur
 * Darstellung und Bewertung, nicht die didaktische Rolle).
 */

interface PublicChoiceOption {
  id: string;
  text: string;
}

type PublicPayload =
  | { kind: 'singleChoice'; context?: string; options: PublicChoiceOption[] }
  | { kind: 'multipleChoice'; context?: string; options: PublicChoiceOption[] }
  | { kind: 'ordering'; instruction: string; items: PublicChoiceOption[] }
  | { kind: 'fillIn'; template: string; blanks: { id: string; description: string }[] }
  | { kind: 'scenarioDecision'; scenario: string; options: PublicChoiceOption[] }
  | {
      kind: 'terminalSimulation';
      goalDescription: string;
      startingDirectory: string;
      fileSystem: Record<string, string | null>;
      allowedCommands: string[];
      dangerousCommands: string[];
    }
  | { kind: 'promptRepair'; flawedPrompt: string; flaws: string[]; options: PublicChoiceOption[] }
  | {
      kind: 'interpretation';
      ansicht: PublicAnsicht;
      frage: string;
      options: PublicChoiceOption[];
    }
  | {
      kind: 'classification';
      instruction: string;
      categories: { id: string; label: string; description?: string }[];
      items: { id: string; text: string }[];
    }
  | {
      kind: 'conflictResolution';
      pfad: string;
      unserLabel: string;
      ihrLabel: string;
      abschnitte: (
        | { art: 'gemeinsam'; zeilen: string[] }
        | { art: 'konflikt'; id: string; unsere: string[]; ihre: string[] }
      )[];
    };

/** Was eine Interpretationsaufgabe zeigt — ohne jede Lösungsangabe. */
type PublicAnsicht =
  | { art: 'diff'; pfad: string; zeilen: { marke: 'kontext' | 'hinzu' | 'weg'; text: string }[] }
  | {
      art: 'branchGraph';
      commits: { id: string; nachricht: string; eltern: string[] }[];
      branches: Record<string, string>;
      aktuellerBranch: string;
    }
  | {
      art: 'gitStatus';
      eintraege: { pfad: string; status: DateiStatus; auchUngestagt: boolean }[];
    };

interface ExerciseRunnerProps {
  exercise: PublicExercise;
  isReview?: boolean;
  /**
   * Wird genau einmal aufgerufen, sobald diese Aufgabe bestanden wurde —
   * z. B. um einen zugehörigen Lab-Abschluss zu speichern (siehe
   * `app/labs/[slug]/page.tsx`, Prompt-Reparatur-Lab). Bewusst generisch statt
   * Lab-spezifischer Logik in dieser Komponente oder in der Grading-
   * Domainlogik (Codex-Review auf PR #29).
   */
  onPassedAction?: () => void | Promise<void>;
  /**
   * Bereits freigegebene Hinweise aus früheren Besuchen (serverseitig aus
   * `HintReveal` geladen). Ohne sie begänne die Leiter nach jedem Neuladen
   * wieder bei null, während der Server bereits weiter ist — der zuletzt
   * gelesene Hinweis wäre dann nicht mehr erreichbar (Codex-Review auf PR #29).
   */
  initialRevealedHints?: Hint[];
  /**
   * Nach einer bestandenen Aufgabe die Seite neu vom Server holen, damit die
   * Schrittleiste der Lektion ihren Haken bekommt. Nur dort: Im
   * Wiederholungscenter verschwände die Aufgabe dadurch samt Rückmeldung.
   */
  seiteAuffrischen?: boolean;
}

/**
 * Aufgabenstellung und Aufgabe als eine Einheit. Titel und Frage stehen hier
 * und nicht in den aufrufenden Seiten: Die Lektionsseite hatte sie bis
 * 16.12.2026 schlicht nicht ausgegeben, Auswahlaufgaben zeigten Antworten ohne
 * Frage. Sie bleiben auch neben der Rückmeldung stehen.
 */
export function ExerciseRunner(props: ExerciseRunnerProps): React.ReactElement {
  const { exercise } = props;
  const titelId = useId();

  return (
    <section aria-labelledby={titelId}>
      <h2 id={titelId} className="text-xl font-bold tracking-tight">
        {exercise.title}
      </h2>
      {exercise.transferContext ? (
        <p className="mt-2 text-sm text-[var(--fg-muted)]">
          <strong>Neuer Zusammenhang:</strong> {exercise.transferContext}
        </p>
      ) : null}
      <p className="mb-5 mt-2 whitespace-pre-line text-lg leading-relaxed">{exercise.prompt}</p>
      <AufgabenAblauf {...props} />
    </section>
  );
}

/** Antwort, Rückmeldung und Hinweisleiter einer Aufgabe. */
function AufgabenAblauf({
  exercise,
  isReview = false,
  onPassedAction,
  initialRevealedHints = [],
  seiteAuffrischen = false,
}: ExerciseRunnerProps): React.ReactElement {
  const payload = exercise.payload as PublicPayload;
  const router = useRouter();
  const [startedAt] = useState(() => Date.now());
  const [revealedHints, setRevealedHints] = useState<Hint[]>(initialRevealedHints);
  const [result, setResult] = useState<Awaited<ReturnType<typeof submitExerciseAction>> | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passedCallbackFired = useRef(false);
  const [passedCallbackDone, setPassedCallbackDone] = useState(false);
  const [passedCallbackError, setPassedCallbackError] = useState(false);

  // Bewusst abgewartet statt "fire and forget": ohne das könnte ein
  // sofortiger Seitenwechsel (Klick auf einen Navigationslink) die noch
  // laufende Anfrage abbrechen, bevor der Lab-Abschluss gespeichert ist.
  // Die kurze Bestätigung unten macht den abgeschlossenen Speichervorgang
  // zusätzlich sichtbar, statt sich stillschweigend darauf zu verlassen.
  //
  // Schlägt das Speichern fehl (kurzzeitiger Netz- oder Datenbankfehler), darf
  // die Anzeige nicht dauerhaft auf "wird gespeichert …" stehen bleiben: die
  // Sperre wird zurückgenommen und ein sichtbarer Wiederholen-Knopf angeboten,
  // sonst bliebe das Lab trotz richtiger Antwort unabgeschlossen
  // (Codex-Review auf PR #29).
  const runPassedAction = useCallback(() => {
    if (!onPassedAction || passedCallbackFired.current) return;
    passedCallbackFired.current = true;
    setPassedCallbackError(false);
    Promise.resolve(onPassedAction())
      .then(() => setPassedCallbackDone(true))
      .catch(() => {
        passedCallbackFired.current = false;
        setPassedCallbackError(true);
      });
  }, [onPassedAction]);

  useEffect(() => {
    if (result?.outcome === 'PASSED') runPassedAction();
  }, [result, runPassedAction]);

  async function submit(submission: Submission): Promise<void> {
    setPending(true);
    setError(null);
    try {
      const outcome = await submitExerciseAction({
        exerciseSlug: exercise.slug,
        submission,
        durationMs: Date.now() - startedAt,
        isReview,
        // Was hier gerade sichtbar ist. Der Server nimmt den Wert nur als
        // Untergrenze — er kann die Hilfe erhöhen, nie kleinrechnen.
        visibleHints: revealedHints.length,
      });
      setResult(outcome);
      if (seiteAuffrischen && outcome.outcome === 'PASSED') router.refresh();
    } catch {
      setError('Die Antwort konnte nicht übermittelt werden. Bitte versuch es noch einmal.');
    } finally {
      setPending(false);
    }
  }

  if (result) {
    return (
      <div className="space-y-4">
        <Callout
          tone={
            result.outcome === 'PASSED'
              ? 'success'
              : result.outcome === 'PARTIAL'
                ? 'caution'
                : 'alert'
          }
          title={
            result.outcome === 'PASSED'
              ? 'Richtig'
              : result.outcome === 'PARTIAL'
                ? 'Teilweise richtig'
                : 'Noch nicht'
          }
          live
        >
          <ul className="space-y-1.5">
            {result.feedback.map((item, index) => (
              <li key={index}>{item.message}</li>
            ))}
          </ul>
        </Callout>
        {result.masteryUpdates.length > 0 ? (
          <div>
            <p className="text-sm font-semibold">So steht es jetzt um diese Begriffe</p>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
              {result.masteryUpdates.map((update) => (
                <li key={update.conceptSlug} className="flex items-center gap-2 text-sm">
                  <span>{update.conceptName}</span>
                  <Badge tone={update.delta > 0 ? 'success' : 'neutral'}>{update.bandLabel}</Badge>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {result.outcome !== 'PASSED' ? (
          <Button onClick={() => setResult(null)}>Erneut versuchen</Button>
        ) : null}
        {onPassedAction && result.outcome === 'PASSED' ? (
          passedCallbackError ? (
            <Callout tone="alert" title="Lab-Fortschritt nicht gespeichert" live>
              <p className="mb-2">
                Deine Antwort war richtig, aber der Abschluss konnte nicht gespeichert werden.
              </p>
              <Button size="sm" variant="secondary" onClick={runPassedAction}>
                Erneut speichern
              </Button>
            </Callout>
          ) : (
            <p role="status" aria-live="polite" className="text-sm text-[var(--fg-muted)]">
              {passedCallbackDone
                ? '✓ Lab-Fortschritt gespeichert.'
                : 'Lab-Fortschritt wird gespeichert …'}
            </p>
          )
        ) : null}
      </div>
    );
  }

  return (
    <div>
      {error ? (
        <Callout tone="alert" title="Das hat nicht geklappt" live className="mb-4">
          {error}
        </Callout>
      ) : null}
      <ExerciseForm payload={payload} pending={pending} onSubmit={submit} />
      {exercise.hintLevels.length > 0 ? (
        <HintLadder
          exerciseSlug={exercise.slug}
          hintLevels={exercise.hintLevels}
          revealedHints={revealedHints}
          onRevealAction={(hint) =>
            // Nach Stufe ersetzen statt blind anhängen: Wurde der
            // gemeinsame Hilfestand zwischenzeitlich geräumt (z. B. weil
            // dieselbe Aufgabe in einem anderen Tab bestanden wurde), liefert
            // der Server dieselbe Stufe erneut. Blindes Anhängen zählte sie
            // dann doppelt (Codex-Review auf PR #29).
            setRevealedHints((prev) =>
              [...prev.filter((h) => h.level !== hint.level), hint].sort(
                (a, b) => a.level - b.level,
              ),
            )
          }
        />
      ) : null}
    </div>
  );
}

function ExerciseForm({
  payload,
  pending,
  onSubmit,
}: {
  payload: PublicPayload;
  pending: boolean;
  onSubmit: (submission: Submission) => void;
}): React.ReactElement {
  switch (payload.kind) {
    case 'singleChoice':
    case 'scenarioDecision':
      return <ChoiceForm payload={payload} pending={pending} onSubmit={onSubmit} multi={false} />;
    case 'multipleChoice':
      return <ChoiceForm payload={payload} pending={pending} onSubmit={onSubmit} multi />;
    case 'promptRepair':
      return <PromptRepairForm payload={payload} pending={pending} onSubmit={onSubmit} />;
    case 'ordering':
      return <OrderingForm payload={payload} pending={pending} onSubmit={onSubmit} />;
    case 'fillIn':
      return <FillInForm payload={payload} pending={pending} onSubmit={onSubmit} />;
    case 'terminalSimulation':
      return <TerminalForm payload={payload} pending={pending} onSubmit={onSubmit} />;
    case 'interpretation':
      return <InterpretationForm payload={payload} pending={pending} onSubmit={onSubmit} />;
    case 'classification':
      return <ClassificationForm payload={payload} pending={pending} onSubmit={onSubmit} />;
    case 'conflictResolution':
      return <ConflictResolutionForm payload={payload} pending={pending} onSubmit={onSubmit} />;
  }
}

/** Zeigt die Ansicht einer Interpretationsaufgabe. */
function AnsichtDarstellung({ ansicht }: { ansicht: PublicAnsicht }): React.ReactElement {
  switch (ansicht.art) {
    case 'diff':
      return <DiffAnsicht pfad={ansicht.pfad} zeilen={ansicht.zeilen} />;
    case 'branchGraph':
      return (
        <CommitGraph
          commits={ansicht.commits}
          branches={ansicht.branches}
          aktuellerBranch={ansicht.aktuellerBranch}
        />
      );
    case 'gitStatus':
      return <GitStatusAnsicht eintraege={ansicht.eintraege} />;
  }
}

/**
 * Erst ansehen, dann schließen. Die Ansicht steht oben, die Frage darunter —
 * die Reihenfolge ist Absicht: Es geht um das Ablesen, nicht um das Erinnern.
 */
function InterpretationForm({
  payload,
  pending,
  onSubmit,
}: {
  payload: Extract<PublicPayload, { kind: 'interpretation' }>;
  pending: boolean;
  onSubmit: (submission: Submission) => void;
}): React.ReactElement {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div>
      <div className="mb-4">
        <AnsichtDarstellung ansicht={payload.ansicht} />
      </div>
      <fieldset className="space-y-2.5">
        <legend className="mb-2 text-sm font-semibold">{payload.frage}</legend>
        {payload.options.map((option) => (
          <label key={option.id} className="lp-stage-choice">
            <input
              type="radio"
              name="interpretation"
              checked={selected === option.id}
              onChange={() => setSelected(option.id)}
            />
            <span>{option.text}</span>
          </label>
        ))}
      </fieldset>
      <Button
        className="mt-5"
        disabled={pending || !selected}
        onClick={() => selected && onSubmit({ kind: 'interpretation', optionId: selected })}
      >
        {pending ? 'Wird geprüft …' : 'Antwort abgeben'}
      </Button>
    </div>
  );
}

/**
 * Zuordnen mit einem Tipp: Unter jedem Eintrag stehen alle Kategorien als
 * Auswahl nebeneinander.
 *
 * Kein Ziehen-und-Ablegen, das bräuchte eine Ersatzbedienung für Tastatur und
 * Telefon. Und keine Aufklapplisten mehr: Die kosteten je Zeile zwei bis drei
 * Tipps und versteckten genau die Kategorien, zwischen denen man abwägt.
 */
function ClassificationForm({
  payload,
  pending,
  onSubmit,
}: {
  payload: Extract<PublicPayload, { kind: 'classification' }>;
  pending: boolean;
  onSubmit: (submission: Submission) => void;
}): React.ReactElement {
  const gruppe = useId();
  const [zuordnung, setZuordnung] = useState<Record<string, string>>({});
  const zugeordnet = payload.items.filter((item) => eigenerEintrag(zuordnung, item.id)).length;
  const vollstaendig = zugeordnet === payload.items.length;
  const erklaert = payload.categories.filter((k) => k.description);

  return (
    <div>
      <p className="mb-4 text-[var(--fg-muted)]">{payload.instruction}</p>

      {erklaert.length > 0 ? (
        <dl className="mb-4 space-y-1.5 rounded-[var(--radius-md)] bg-[var(--bg-sunken)] p-4 text-sm">
          {erklaert.map((k) => (
            <div key={k.id}>
              <dt className="inline font-semibold">{k.label}: </dt>
              <dd className="inline">{k.description}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="space-y-3">
        {payload.items.map((item) => (
          <fieldset
            key={item.id}
            className="min-w-0 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-raised)] p-4"
          >
            <legend className="float-left mb-3 w-full font-medium [overflow-wrap:anywhere]">
              {item.text}
            </legend>
            <div className="clear-both flex flex-wrap gap-2">
              {payload.categories.map((kategorie) => (
                <label key={kategorie.id} data-klein className="lp-stage-choice">
                  <input
                    type="radio"
                    name={`${gruppe}-${item.id}`}
                    checked={eigenerEintrag(zuordnung, item.id) === kategorie.id}
                    onChange={() => setZuordnung((prev) => ({ ...prev, [item.id]: kategorie.id }))}
                  />
                  <span>{kategorie.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          disabled={pending || !vollstaendig}
          onClick={() => onSubmit({ kind: 'classification', zuordnung })}
        >
          {pending ? 'Wird geprüft …' : 'Antwort abgeben'}
        </Button>
        {vollstaendig ? null : (
          <p className="text-sm text-[var(--fg-muted)]">
            {zugeordnet} von {payload.items.length} zugeordnet
          </p>
        )}
      </div>
    </div>
  );
}

/** Je Konfliktstelle bewusst entscheiden — dieselbe Frage wie im Lab, nur bewertet. */
function ConflictResolutionForm({
  payload,
  pending,
  onSubmit,
}: {
  payload: Extract<PublicPayload, { kind: 'conflictResolution' }>;
  pending: boolean;
  onSubmit: (submission: Submission) => void;
}): React.ReactElement {
  const [entscheidungen, setEntscheidungen] = useState<Record<string, 'unsere' | 'ihre' | 'beide'>>(
    {},
  );
  const konflikte = payload.abschnitte.filter(
    (a): a is Extract<(typeof payload.abschnitte)[number], { art: 'konflikt' }> =>
      a.art === 'konflikt',
  );
  const vollstaendig = konflikte.every((k) => eigenerEintrag(entscheidungen, k.id));

  const wahlen = [
    { wert: 'unsere' as const, text: `Meine behalten (${payload.unserLabel})` },
    { wert: 'ihre' as const, text: `Ihre übernehmen (${payload.ihrLabel})` },
    { wert: 'beide' as const, text: 'Beide behalten' },
  ];

  return (
    <div>
      <p className="mb-3 font-mono text-xs text-[var(--fg-muted)]">{payload.pfad}</p>

      <div className="mb-4 overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)] bg-ink-900 p-4">
        <pre className="min-w-max font-mono text-xs leading-relaxed text-ink-50">
          {payload.abschnitte.map((abschnitt, index) =>
            abschnitt.art === 'gemeinsam' ? (
              <span key={index} className="block">
                {abschnitt.zeilen.join('\n') || ' '}
              </span>
            ) : (
              <span key={index} className="block text-alert-100">
                {[
                  `<<<<<<< ${payload.unserLabel}`,
                  ...abschnitt.unsere,
                  '=======',
                  ...abschnitt.ihre,
                  `>>>>>>> ${payload.ihrLabel}`,
                ].join('\n')}
              </span>
            ),
          )}
        </pre>
      </div>

      <div className="space-y-3">
        {konflikte.map((konflikt) => (
          <fieldset key={konflikt.id} className="min-w-0">
            <legend className="mb-2 text-sm font-semibold">Konfliktstelle {konflikt.id}</legend>
            <div className="space-y-2.5">
              {wahlen.map((wahl) => (
                <label key={wahl.wert} className="lp-stage-choice">
                  <input
                    type="radio"
                    name={`konflikt-${konflikt.id}`}
                    checked={eigenerEintrag(entscheidungen, konflikt.id) === wahl.wert}
                    onChange={() =>
                      setEntscheidungen((prev) => ({ ...prev, [konflikt.id]: wahl.wert }))
                    }
                  />
                  <span>{wahl.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <Button
        className="mt-5"
        disabled={pending || !vollstaendig}
        onClick={() => onSubmit({ kind: 'conflictResolution', entscheidungen })}
      >
        {pending ? 'Wird geprüft …' : 'Antwort abgeben'}
      </Button>
    </div>
  );
}

/**
 * Progressive Hinweisleiter (pythonpfad/docs/LERNMODELL.md §4). Bewusst kompakt: eine
 * einzelne Zeile pro bereits aufgedecktem Hinweis, ein Knopf für den
 * nächsten. Die eigentliche Freigabe-Entscheidung trifft ausschließlich der
 * Server (`revealHintAction` → `revealNextHint()`, echte Versuchszahl aus der
 * Datenbank) — diese Komponente zeigt nur an, was er zurückgibt.
 */
function HintLadder({
  exerciseSlug,
  hintLevels,
  revealedHints,
  onRevealAction,
}: {
  exerciseSlug: string;
  hintLevels: number[];
  revealedHints: Hint[];
  onRevealAction: (hint: Hint) => void;
}): React.ReactElement {
  const [pending, setPending] = useState(false);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);

  // Die nächste Stufe ergibt sich aus der höchsten bereits gesehenen STUFE,
  // nicht aus der Anzahl der lokal angezeigten Hinweise. Über den Index
  // liefen Client und Server auseinander, sobald schon Hinweise aus einem
  // früheren Besuch vorlagen (Codex-Review auf PR #29); maßgeblich für die
  // Freigabe bleibt ohnehin allein der Server.
  const highestRevealed = revealedHints.reduce((max, hint) => Math.max(max, hint.level), 0);
  const nextLevel = hintLevels.find((level) => level > highestRevealed);

  async function reveal(): Promise<void> {
    if (nextLevel === undefined) return;
    setPending(true);
    setBlockedReason(null);
    try {
      const result = await revealHintAction(exerciseSlug);
      if ('hint' in result) {
        onRevealAction(result.hint);
      } else {
        setBlockedReason(result.reason);
      }
    } catch {
      // Ohne diesen Zweig verschluckte die Leiter jeden Fehler: bei erreichter
      // Ratenbegrenzung sprang der Knopf nur von "Wird geladen …" zurück und
      // sonst geschah nichts (Code-Review auf PR #29). `submit()` oben macht
      // es richtig — hier fehlte es.
      setBlockedReason('Der Hinweis konnte nicht geladen werden. Bitte versuch es noch einmal.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-5 border-t border-[var(--border)] pt-4">
      {revealedHints.length > 0 ? (
        <ul className="mb-3 space-y-2">
          {revealedHints.map((hint) => (
            <li
              key={hint.level}
              className="lp-stage-reveal flex gap-3 rounded-[var(--radius-md)] bg-[var(--bg-sunken)] p-4"
            >
              <Icon
                name="lightbulb"
                size={20}
                className="mt-0.5 shrink-0 text-[var(--signal-schrift)]"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{hintLevelLabel(hint.level)}</p>
                <p className="mt-0.5">{hint.text}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {nextLevel !== undefined ? (
        <Button variant="ghost" onClick={reveal} disabled={pending}>
          <Icon name="lightbulb" size={18} />
          {pending
            ? 'Wird geladen …'
            : revealedHints.length === 0
              ? 'Hinweis anzeigen'
              : 'Weiteren Hinweis anzeigen'}
        </Button>
      ) : null}

      {blockedReason ? (
        <p role="status" aria-live="polite" className="mt-2 text-sm text-[var(--fg-muted)]">
          {blockedReason}
        </p>
      ) : null}
    </div>
  );
}

function ChoiceForm({
  payload,
  pending,
  onSubmit,
  multi,
}: {
  payload: Extract<PublicPayload, { kind: 'singleChoice' | 'multipleChoice' | 'scenarioDecision' }>;
  pending: boolean;
  onSubmit: (submission: Submission) => void;
  multi: boolean;
}): React.ReactElement {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const context =
    'context' in payload ? payload.context : 'scenario' in payload ? payload.scenario : undefined;

  function toggle(id: string): void {
    setSelected((prev) => {
      const next = new Set(multi ? prev : []);
      if (multi && prev.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleSubmit(): void {
    if (selected.size === 0) return;
    if (payload.kind === 'multipleChoice') {
      onSubmit({ kind: 'multipleChoice', optionIds: [...selected] });
    } else {
      const optionId = [...selected][0];
      if (!optionId) return;
      onSubmit(
        payload.kind === 'scenarioDecision'
          ? { kind: 'scenarioDecision', optionId }
          : { kind: 'singleChoice', optionId },
      );
    }
  }

  return (
    <div>
      {context ? <p className="mb-4 text-[var(--fg-muted)]">{context}</p> : null}
      <fieldset className="space-y-2.5">
        <legend className="sr-only">Antwortmöglichkeiten</legend>
        {payload.options.map((option) => (
          <label key={option.id} className="lp-stage-choice">
            <input
              type={multi ? 'checkbox' : 'radio'}
              name="option"
              checked={selected.has(option.id)}
              onChange={() => toggle(option.id)}
            />
            <span>{option.text}</span>
          </label>
        ))}
      </fieldset>
      <Button className="mt-5" disabled={pending || selected.size === 0} onClick={handleSubmit}>
        {pending ? 'Wird geprüft …' : 'Antwort abgeben'}
      </Button>
    </div>
  );
}

function PromptRepairForm({
  payload,
  pending,
  onSubmit,
}: {
  payload: Extract<PublicPayload, { kind: 'promptRepair' }>;
  pending: boolean;
  onSubmit: (submission: Submission) => void;
}): React.ReactElement {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div>
      <figure className="mb-4 rounded-[var(--radius-md)] border border-alert-500 bg-alert-100 p-4 font-mono text-sm dark:bg-alert-900/30">
        <figcaption className="mb-2 font-sans text-xs font-semibold uppercase tracking-[0.1em] text-alert-700 dark:text-alert-100">
          Mangelhafter Prompt
        </figcaption>
        {payload.flawedPrompt}
      </figure>
      <ul className="mb-4 space-y-1 text-sm text-[var(--fg-muted)]">
        {payload.flaws.map((flaw, index) => (
          <li key={index}>• {flaw}</li>
        ))}
      </ul>
      <fieldset className="space-y-2.5">
        <legend className="text-sm font-semibold">Welche Version behebt das am besten?</legend>
        {payload.options.map((option) => (
          <label key={option.id} className="lp-stage-choice font-mono text-sm">
            <input
              type="radio"
              name="option"
              checked={selected === option.id}
              onChange={() => setSelected(option.id)}
            />
            <span>{option.text}</span>
          </label>
        ))}
      </fieldset>
      <Button
        className="mt-5"
        disabled={pending || !selected}
        onClick={() => selected && onSubmit({ kind: 'promptRepair', optionId: selected })}
      >
        {pending ? 'Wird geprüft …' : 'Antwort abgeben'}
      </Button>
    </div>
  );
}

function OrderingForm({
  payload,
  pending,
  onSubmit,
}: {
  payload: Extract<PublicPayload, { kind: 'ordering' }>;
  pending: boolean;
  onSubmit: (submission: Submission) => void;
}): React.ReactElement {
  const [order, setOrder] = useState(payload.items.map((item) => item.id));
  const byId = new Map(payload.items.map((item) => [item.id, item.text]));
  /** Ansage für Hilfstechnik: Beim Tauschen ändert sich nur die Position. */
  const [ansage, setAnsage] = useState('');

  function move(index: number, direction: -1 | 1): void {
    setAnsage(
      `${byId.get(order[index] ?? '') ?? ''}: jetzt Platz ${index + direction + 1} von ${order.length}`,
    );
    setOrder((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      const currentId = next[index];
      const targetId = next[target];
      if (currentId === undefined || targetId === undefined) return prev;
      next[index] = targetId;
      next[target] = currentId;
      return next;
    });
  }

  return (
    <div>
      <p className="mb-4 text-[var(--fg-muted)]">{payload.instruction}</p>
      <ol aria-label="Deine Reihenfolge" className="space-y-2">
        {order.map((id, index) => (
          <li
            key={id}
            className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-raised)] py-2 pl-4 pr-2"
          >
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-sunken)] font-mono text-sm font-semibold"
            >
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{byId.get(id)}</span>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                aria-label="Nach oben"
                disabled={index === 0}
                onClick={() => move(index, -1)}
                className="pfeilknopf"
              >
                <Icon name="arrowUp" size={18} />
              </button>
              <button
                type="button"
                aria-label="Nach unten"
                disabled={index === order.length - 1}
                onClick={() => move(index, 1)}
                className="pfeilknopf"
              >
                <Icon name="arrowDown" size={18} />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <p role="status" className="sr-only">
        {ansage}
      </p>
      <Button
        className="mt-5"
        disabled={pending}
        onClick={() => onSubmit({ kind: 'ordering', orderedItemIds: order })}
      >
        {pending ? 'Wird geprüft …' : 'Reihenfolge abgeben'}
      </Button>
    </div>
  );
}

function FillInForm({
  payload,
  pending,
  onSubmit,
}: {
  payload: Extract<PublicPayload, { kind: 'fillIn' }>;
  pending: boolean;
  onSubmit: (submission: Submission) => void;
}): React.ReactElement {
  const [values, setValues] = useState<Record<string, string>>({});
  const parts = payload.template.split(/(\{\{blank:[a-zA-Z0-9_-]+\}\})/g);

  return (
    <div>
      <p className="mb-5 text-lg leading-[2.75]">
        {parts.map((part, index) => {
          const match = /\{\{blank:([a-zA-Z0-9_-]+)\}\}/.exec(part);
          if (!match) return <span key={index}>{part}</span>;
          const blankId = match[1] ?? '';
          const blank = payload.blanks.find((b) => b.id === blankId);
          return (
            <input
              key={index}
              type="text"
              aria-label={blank?.description ?? 'Lücke'}
              value={eigenerEintrag(values, blankId) ?? ''}
              onChange={(e) => setValues((prev) => ({ ...prev, [blankId]: e.target.value }))}
              className="mx-1 min-h-11 w-44 max-w-full rounded-[var(--radius-sm)] border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-raised)] px-3 font-mono text-base"
            />
          );
        })}
      </p>
      <Button
        disabled={
          pending || payload.blanks.some((b) => !(eigenerEintrag(values, b.id) ?? '').trim())
        }
        onClick={() => onSubmit({ kind: 'fillIn', values })}
      >
        {pending ? 'Wird geprüft …' : 'Antwort abgeben'}
      </Button>
    </div>
  );
}

function TerminalForm({
  payload,
  pending,
  onSubmit,
}: {
  payload: Extract<PublicPayload, { kind: 'terminalSimulation' }>;
  pending: boolean;
  onSubmit: (submission: Submission) => void;
}): React.ReactElement {
  // Die eingegebenen Befehle für die Bewertung — bewusst getrennt vom
  // sichtbaren Verlauf, damit ein `clear` die Abgabe nicht verwirft.
  const [befehle, setBefehle] = useState<string[]>([]);
  const [sichtbar, setSichtbar] = useState<{ command: string; output: string }[]>([]);
  const [cwd, setCwd] = useState(payload.startingDirectory);
  const [dateisystem, setDateisystem] = useState<SimuliertesDateisystem>(payload.fileSystem);
  const [current, setCurrent] = useState('');
  const [confirmDanger, setConfirmDanger] = useState<string | null>(null);

  /**
   * Die Befehle werden hier wirklich ausgeführt — mit demselben Simulator wie
   * im Terminal-Lab. Zuvor wurde die Eingabe nur in eine Liste geschrieben:
   * `cd` änderte die Eingabeaufforderung nicht, `ls` und `cat` gaben nichts
   * aus, obwohl der Aufgabe ein Dateibaum mitgegeben wird. Die lernende
   * Person konnte die Befehlsfolge nur raten oder abschreiben, statt sich
   * im Dateibaum zu orientieren (Codex-Review auf PR #29).
   */
  function runCommand(command: string): void {
    const trimmed = command.trim();
    if (!trimmed) return;
    const commandName = trimmed.split(/\s+/)[0] ?? '';
    if (payload.dangerousCommands.includes(commandName) && confirmDanger !== trimmed) {
      setConfirmDanger(trimmed);
      return;
    }

    const ergebnis = fuehreBefehlAus(
      { cwd, fileSystem: dateisystem },
      trimmed,
      payload.allowedCommands,
    );
    setCwd(ergebnis.cwd);
    setDateisystem(ergebnis.fileSystem);
    setBefehle((prev) => [...prev, trimmed]);
    setSichtbar((prev) =>
      ergebnis.clearHistory ? [] : [...prev, { command: trimmed, output: ergebnis.output }],
    );
    setCurrent('');
    setConfirmDanger(null);
  }

  function zuruecksetzen(): void {
    setBefehle([]);
    setSichtbar([]);
    setCwd(payload.startingDirectory);
    setDateisystem(payload.fileSystem);
  }

  return (
    <div>
      <p className="mb-2 text-[var(--fg-muted)]">{payload.goalDescription}</p>
      <p className="mb-4 font-mono text-xs text-[var(--fg-muted)]">
        Verfügbar: {payload.allowedCommands.join(', ')}
      </p>
      <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-ink-900 p-4 font-mono text-sm text-ink-50">
        <p className="mb-2 text-ink-300">{payload.startingDirectory} $</p>
        {sichtbar.map((entry, index) => (
          <div key={index}>
            <p>
              <span className="text-signal-300">$</span> {entry.command}
            </p>
            {entry.output ? (
              <p className="whitespace-pre-wrap text-ink-200">{entry.output}</p>
            ) : null}
          </div>
        ))}
        <div className="mt-2 flex items-center gap-2">
          <span className="text-signal-300">{cwd} $</span>
          <input
            type="text"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runCommand(current);
            }}
            className="flex-1 bg-transparent outline-none"
            aria-label="Befehl eingeben"
          />
        </div>
      </div>
      {confirmDanger ? (
        <Callout tone="alert" title="Dieser Befehl ist nicht rückgängig zu machen" className="mt-3">
          <p className="mb-2">
            <code className="font-mono">{confirmDanger}</code> wirklich ausführen?
          </p>
          <Button size="sm" variant="danger" onClick={() => runCommand(confirmDanger)}>
            Ja, ausführen
          </Button>
        </Callout>
      ) : null}
      <div className="mt-5 flex gap-3">
        <Button
          disabled={pending || befehle.length === 0}
          onClick={() => onSubmit({ kind: 'terminalSimulation', commands: befehle })}
        >
          {pending ? 'Wird geprüft …' : 'Fertig — Befehle einreichen'}
        </Button>
        {befehle.length > 0 ? (
          <Button variant="secondary" onClick={zuruecksetzen}>
            Zurücksetzen
          </Button>
        ) : null}
      </div>
    </div>
  );
}
