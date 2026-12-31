/**
 * Exportiert alle Aufgaben und Projekte mit ausführbarem Code als JSON.
 *
 * Damit lassen sich die Musterlösungen gegen ihre eigenen Testfälle prüfen,
 * bevor Inhalte veröffentlicht werden (siehe scripts/verify_solutions.py).
 *
 * Zusätzlich werden die Beispielprogramme der Lektionen und die Aufgaben
 * „Ausgabe vorhersagen“ exportiert: Ihre hinterlegte Ausgabe muss genau der
 * entsprechen, die Python wirklich erzeugt. Eine falsche Vorhersage würde
 * richtige Antworten als falsch werten. Programme mit input() bleiben außen
 * vor, weil ihre Ausgabe von den Eingaben abhängt.
 *
 * Dasselbe gilt für die kleinen Modelle in den Lektionen: Jede Stellung ihrer
 * Regler wird mitgeprüft (scripts/modell-proben.ts).
 */
import { rawCourse, projects } from '../src/content';
import { MODELLPROBEN } from './modell-proben';

interface DumpEntry {
  slug: string;
  kind: 'exercise' | 'project' | 'example' | 'model';
  solution: string;
  sourceChecks: Array<{ id: string; mustMatch?: string; mustNotMatch?: string; message: string }>;
  tests: Array<{
    id: string;
    name: string;
    setup?: string;
    stdin?: string[];
    expectedStdout?: string;
    assertion?: string;
  }>;
}

const entries: DumpEntry[] = [];

for (const mod of rawCourse.modules) {
  for (const lesson of mod.lessons) {
    for (const exercise of lesson.exercises) {
      if (exercise.payload.kind !== 'code' || !exercise.solution) continue;
      entries.push({
        slug: exercise.slug,
        kind: 'exercise',
        solution: exercise.solution,
        sourceChecks: (exercise.payload.sourceChecks ?? []).map((c) => ({
          id: c.id,
          ...(c.mustMatch !== undefined ? { mustMatch: c.mustMatch } : {}),
          ...(c.mustNotMatch !== undefined ? { mustNotMatch: c.mustNotMatch } : {}),
          message: c.message,
        })),
        tests: [...(exercise.publicTests ?? []), ...(exercise.hiddenTests ?? [])],
      });
    }
  }
}

// Projekte haben keine hinterlegte Musterlösung im Inhalt – geprüft wird hier,
// dass die Startdateien syntaktisch verarbeitbar sind und die Tests konsistent
// beschrieben sind. Die inhaltliche Prüfung übernimmt verify_solutions.py über
// die separat gepflegten Referenzlösungen.
for (const project of projects) {
  entries.push({
    slug: project.slug,
    kind: 'project',
    solution: project.starterFiles[0]?.content ?? '',
    sourceChecks: [],
    tests: project.tests,
  });
}

function ausgabe(slug: string, code: string, erwartet: string): void {
  if (/\binput\(/.test(code)) return;
  entries.push({
    slug,
    kind: 'example',
    solution: code,
    sourceChecks: [],
    tests: [{ id: 'ausgabe', name: 'Hinterlegte Ausgabe', expectedStdout: erwartet }],
  });
}

for (const mod of rawCourse.modules) {
  for (const lesson of mod.lessons) {
    ausgabe(`beispiel:${lesson.slug}`, lesson.workedExample.code, lesson.workedExample.output);
    for (const exercise of lesson.exercises) {
      if (exercise.payload.kind !== 'predictOutput') continue;
      ausgabe(
        `vorhersage:${exercise.slug}`,
        exercise.payload.code,
        exercise.payload.expectedOutput,
      );
    }
  }
}

for (const probe of MODELLPROBEN) {
  entries.push({
    slug: `modell:${probe.modell}`,
    kind: 'model',
    solution: probe.programm,
    sourceChecks: [],
    tests: probe.stellungen.map((stellung) => ({
      id: stellung.name,
      name: 'Stellung des Modells',
      setup: stellung.vorher,
      expectedStdout: stellung.ausgabe,
    })),
  });
}

process.stdout.write(JSON.stringify(entries, null, 2));
