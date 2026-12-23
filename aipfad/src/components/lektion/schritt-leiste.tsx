import Link from 'next/link';
import { Icon, type IconName } from '@/components/ui/icon';
import { cx } from '@/components/ui/primitives';

/**
 * Schrittleiste einer Lektion: jeder Schritt hat einen Namen und ist
 * antippbar. Der frühere Balken sagte nur, wie weit man ist, nicht, was kommt,
 * und führte nirgendwohin.
 *
 * Eine Aufgabe trägt einen Haken, sobald sie bestanden ist. Der Zustand steht
 * zusätzlich als Text für Hilfstechnik; die Farbe wiederholt ihn nur.
 */
export interface LektionsSchritt {
  name: string;
  /** Symbol; Aufgaben zeigen stattdessen ihre Nummer. */
  symbol?: IconName;
  nummer?: number;
  bestanden?: boolean;
}

export function lektionsSchritte(aufgaben: readonly { bestanden: boolean }[]): LektionsSchritt[] {
  return [
    { name: 'Idee', symbol: 'lightbulb' },
    { name: 'Beispiel', symbol: 'eye' },
    ...aufgaben.map((aufgabe, i) => ({
      name: `Aufgabe ${i + 1}`,
      nummer: i + 1,
      bestanden: aufgabe.bestanden,
    })),
    { name: 'Rückblick', symbol: 'flag' as const },
  ];
}

export function SchrittLeiste({
  schritte,
  aktuell,
  adresse,
}: {
  schritte: readonly LektionsSchritt[];
  /** Laufende Nummer des aktuellen Schritts, beginnend bei 1. */
  aktuell: number;
  adresse: (schritt: number) => string;
}): React.ReactElement {
  return (
    <nav aria-label="Schritte dieser Lektion" className="mt-3">
      <ol className="flex">
        {schritte.map((schritt, i) => {
          const nummer = i + 1;
          const hier = nummer === aktuell;
          const zustand = schritt.bestanden
            ? 'bestanden'
            : schritt.nummer !== undefined && nummer < aktuell
              ? 'noch offen'
              : null;
          return (
            <li key={schritt.name} className="schritt min-w-0 flex-1">
              <Link
                href={adresse(nummer)}
                // Jeder Schritt wird auf dem Server gezeichnet und als
                // „zuletzt geöffnet“ gemerkt; Vorabladen würde das für alle
                // Schritte auf einmal anstoßen.
                prefetch={false}
                aria-current={hier ? 'step' : undefined}
                // Am Telefon steht nur das Symbol; der Zustand ist nie nur Form.
                aria-label={zustand ? `${schritt.name}, ${zustand}` : schritt.name}
                className="group flex min-h-11 flex-col items-center gap-1.5 rounded-[var(--radius-sm)] text-[var(--fg)] no-underline"
              >
                <span
                  className={cx(
                    'relative z-10 flex size-9 items-center justify-center rounded-full border-2 font-mono text-sm font-semibold transition-transform duration-[var(--duration-fast)] group-hover:-translate-y-0.5',
                    hier
                      ? 'border-[var(--akzent)] bg-[var(--akzent)] text-[var(--bg-raised)]'
                      : nummer < aktuell || schritt.bestanden
                        ? 'border-[var(--akzent)] bg-[var(--bg-raised)] text-[var(--akzent)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-raised)] text-[var(--fg-muted)]',
                  )}
                >
                  {schritt.bestanden ? (
                    <Icon name="check" size={18} strokeWidth={2.5} />
                  ) : schritt.symbol ? (
                    <Icon name={schritt.symbol} size={17} />
                  ) : (
                    schritt.nummer
                  )}
                </span>
                <span
                  className={cx(
                    'hidden text-xs sm:block',
                    hier ? 'font-semibold' : 'text-[var(--fg-muted)]',
                  )}
                >
                  {schritt.name}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
