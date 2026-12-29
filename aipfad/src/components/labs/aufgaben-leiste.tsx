'use client';

/** Aufgaben eines Labors zum Springen, mit Stand je Aufgabe. */
export function AufgabenLeiste({
  aufgaben,
  aktiv,
  geloest,
  onWechsel,
}: {
  aufgaben: readonly { id: string; titel: string }[];
  aktiv: number;
  geloest: ReadonlySet<string>;
  onWechsel: (index: number) => void;
}): React.ReactElement {
  return (
    <nav aria-label="Aufgaben des Labors">
      <ol className="grid gap-2 sm:grid-cols-2">
        {aufgaben.map((a, i) => (
          <li key={a.id}>
            <button
              type="button"
              aria-current={i === aktiv ? 'step' : undefined}
              onClick={() => onWechsel(i)}
              className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border px-3 py-2 text-left text-sm ${
                i === aktiv
                  ? 'border-[var(--fg)] bg-[var(--bg-raised)] font-semibold'
                  : 'border-[var(--border)]'
              }`}
            >
              <span>
                {i + 1}. {a.titel}
              </span>
              {geloest.has(a.id) ? (
                <span className="shrink-0 font-mono text-xs">✓ gelöst</span>
              ) : null}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
