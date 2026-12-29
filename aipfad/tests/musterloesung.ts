import type { ExercisePayload, Submission } from '@/domain/content/exercise-payload';

/** Baut aus der hinterlegten Lösung eine Abgabe, für jede Aufgabenform. */
export function musterloesung(p: ExercisePayload): Submission {
  switch (p.kind) {
    case 'singleChoice':
    case 'interpretation':
      return { kind: p.kind, optionId: p.correctOptionId };
    case 'scenarioDecision':
    case 'promptRepair':
      return { kind: p.kind, optionId: p.options.find((o) => o.quality === 'optimal')!.id };
    case 'multipleChoice':
      return { kind: p.kind, optionIds: p.correctOptionIds };
    case 'ordering':
      return { kind: p.kind, orderedItemIds: p.correctOrder };
    case 'fillIn':
      return {
        kind: p.kind,
        values: Object.fromEntries(p.blanks.map((b) => [b.id, b.accepted[0]!])),
      };
    case 'classification':
      return {
        kind: p.kind,
        zuordnung: Object.fromEntries(p.items.map((i) => [i.id, i.correctCategoryId])),
      };
    case 'terminalSimulation':
      return { kind: p.kind, commands: p.expectedCommands };
    case 'conflictResolution':
      return {
        kind: p.kind,
        entscheidungen: Object.fromEntries(
          p.abschnitte.flatMap((a) => (a.art === 'konflikt' ? [[a.id, a.korrekt]] : [])),
        ),
      };
  }
}
