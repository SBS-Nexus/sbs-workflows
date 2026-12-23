import type { ExercisePayload, Submission } from '@/domain/content/exercise-payload';

/**
 * Eine richtige oder eine falsche Abgabe zu einer Aufgabe, aus ihren eigenen
 * Daten gebaut. Damit prüfen Inhaltstests, dass jede Aufgabe lösbar ist und
 * eine falsche Antwort nicht durchgeht.
 */
export function abgabe(p: ExercisePayload, richtig: boolean): Submission {
  switch (p.kind) {
    case 'singleChoice':
      return {
        kind: p.kind,
        optionId: p.options.find((o) => (o.id === p.correctOptionId) === richtig)?.id ?? '',
      };
    case 'multipleChoice':
      return {
        kind: p.kind,
        optionIds: richtig ? p.correctOptionIds : p.options.map((o) => o.id),
      };
    case 'ordering':
      return {
        kind: p.kind,
        orderedItemIds: richtig ? p.correctOrder : [...p.correctOrder].reverse(),
      };
    case 'fillIn':
      return {
        kind: p.kind,
        values: Object.fromEntries(
          p.blanks.map((b) => [b.id, richtig ? (b.accepted[0] ?? '') : 'falsch']),
        ),
      };
    case 'interpretation':
      return {
        kind: p.kind,
        optionId: p.options.find((o) => (o.id === p.correctOptionId) === richtig)?.id ?? '',
      };
    case 'scenarioDecision':
    case 'promptRepair':
      return {
        kind: p.kind,
        optionId:
          p.options.find((o) => o.quality === (richtig ? 'optimal' : 'problematic'))?.id ?? '',
      };
    case 'classification':
      return {
        kind: p.kind,
        zuordnung: Object.fromEntries(
          p.items.map((i) => [i.id, richtig ? i.correctCategoryId : (p.categories[0]?.id ?? '')]),
        ),
      };
    default:
      throw new Error(`Unerwartete Aufgabenform ${p.kind}`);
  }
}
