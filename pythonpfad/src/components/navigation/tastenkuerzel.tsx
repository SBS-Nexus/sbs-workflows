'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { Dialog } from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/primitives';

/**
 * Tastenkürzel in PythonPfad.
 *
 *   ?                    Übersicht der Kürzel
 *   g dann l/u/p/w/f/c   direkt in einen Bereich springen
 *
 * Die Sprungfolgen greifen nur, wenn der Fokus nicht in einem Eingabefeld
 * liegt. Sonst könnte niemand mehr ein Wort mit „g" tippen. Strg/Cmd + K
 * gehört zur Schnellsuche (`quick-search-dialog.tsx`).
 */

const TastenkuerzelContext = createContext<(() => void) | null>(null);

/** Öffnet die Übersicht der Tastenkürzel. */
export function useTastenkuerzel(): () => void {
  const oeffne = useContext(TastenkuerzelContext);
  if (!oeffne) throw new Error('useTastenkuerzel benötigt einen TastenkuerzelProvider.');
  return oeffne;
}

/** Ziele der Sprungfolge „g dann Taste". */
const JUMP_TARGETS: Readonly<Record<string, { href: string; label: string }>> = {
  l: { href: '/lernen', label: 'Lernen' },
  u: { href: '/ueben', label: 'Üben' },
  p: { href: '/projekte', label: 'Projekte' },
  w: { href: '/wiederholen', label: 'Wiederholen' },
  f: { href: '/fortschritt', label: 'Überblick' },
  c: { href: '/labor', label: 'Code-Labor' },
};

/** Zeitfenster für den zweiten Tastendruck einer Sprungfolge. */
const CHORD_WINDOW_MS = 1_500;

function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  // CodeMirror bekommt seinen Inhalt über ein contenteditable, das je nach
  // Version verschachtelt liegt – deshalb zusätzlich der Vorfahrenblick.
  return target.closest('.cm-editor') !== null;
}

export function TastenkuerzelProvider({ children }: { children: ReactNode }): ReactNode {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const chordArmedAt = useRef<number | null>(null);
  const oeffne = useCallback(() => setOpen(true), []);

  useEffect(() => {
    // Die frühere Befehlspalette merkte sich hier zuletzt Geöffnetes. Das weiß
    // jetzt das Konto, der alte Eintrag im Browser wird nicht mehr gebraucht.
    try {
      window.localStorage.removeItem('pythonpfad-palette-verlauf');
    } catch {
      // Gesperrter Speicher: Dann gibt es auch nichts zu entfernen.
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTextEntry(event.target)) return;

      if (event.key === '?') {
        event.preventDefault();
        setOpen(true);
        return;
      }

      if (event.key === 'g') {
        chordArmedAt.current = Date.now();
        return;
      }

      const armedAt = chordArmedAt.current;
      chordArmedAt.current = null;
      if (armedAt === null || Date.now() - armedAt > CHORD_WINDOW_MS) return;
      const target = JUMP_TARGETS[event.key.toLowerCase()];
      if (!target) return;
      event.preventDefault();
      router.push(target.href);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router]);

  return (
    <TastenkuerzelContext.Provider value={oeffne}>
      {children}
      <ShortcutsDialog open={open} onClose={() => setOpen(false)} />
    </TastenkuerzelContext.Provider>
  );
}

// ---------------------------------------------------------------------------

interface ShortcutItem {
  keys: string[];
  description: string;
  /** Nacheinander statt gleichzeitig – zwischen den Tasten steht dann „dann". */
  sequence?: boolean;
  /** Entweder–oder statt gleichzeitig. */
  alternative?: boolean;
}

const SHORTCUT_GROUPS: ReadonlyArray<{ title: string; items: readonly ShortcutItem[] }> = [
  {
    title: 'Überall',
    items: [
      { keys: ['Strg', 'K'], description: 'Schnellsuche öffnen (auf dem Mac: Cmd + K)' },
      { keys: ['?'], description: 'Diese Übersicht anzeigen' },
      { keys: ['Esc'], description: 'Dialog oder Schnellsuche schließen' },
    ],
  },
  {
    title: 'Springen',
    items: [
      { keys: ['g', 'l'], description: 'Lernen', sequence: true },
      { keys: ['g', 'u'], description: 'Üben', sequence: true },
      { keys: ['g', 'p'], description: 'Projekte', sequence: true },
      { keys: ['g', 'w'], description: 'Wiederholen', sequence: true },
      { keys: ['g', 'f'], description: 'Überblick', sequence: true },
      { keys: ['g', 'c'], description: 'Code-Labor', sequence: true },
    ],
  },
  {
    title: 'Im Code-Editor',
    items: [
      { keys: ['Strg', '↵'], description: 'Programm ausführen' },
      {
        keys: ['Esc', 'Tab'],
        description: 'Aus dem Editor heraus zum nächsten Element',
        sequence: true,
      },
    ],
  },
  {
    title: 'Im Ausführungs-Visualisierer',
    items: [
      { keys: ['←', '→'], description: 'Einen Schritt zurück oder vor', alternative: true },
      { keys: ['Pos1', 'Ende'], description: 'Zum ersten oder letzten Schritt', alternative: true },
      { keys: ['Leertaste'], description: 'Abspielen und anhalten' },
    ],
  },
];

function keySeparator(item: ShortcutItem): string {
  if (item.sequence) return 'dann';
  if (item.alternative) return 'oder';
  return '+';
}

function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }): ReactNode {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Tastaturkürzel"
      description="Alles hier lässt sich auch mit der Maus erledigen. Die Kürzel sind eine Abkürzung, keine Voraussetzung."
    >
      <div className="max-h-[70vh] space-y-5 overflow-y-auto px-5 py-4">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title}>
            <h3 className="mb-2 text-sm font-semibold">{group.title}</h3>
            <dl className="space-y-1.5">
              {group.items.map((item) => (
                <div key={item.description} className="flex items-baseline justify-between gap-4">
                  <dt className="flex shrink-0 items-center gap-1">
                    {item.keys.map((key, index) => (
                      <span key={key} className="flex items-center gap-1">
                        {index > 0 ? (
                          <span className="text-xs text-[var(--text-muted)]">
                            {keySeparator(item)}
                          </span>
                        ) : null}
                        <Kbd>{key}</Kbd>
                      </span>
                    ))}
                  </dt>
                  <dd className="min-w-0 flex-1 text-right text-sm text-[var(--text-muted)]">
                    {item.description}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <div className="border-t border-[var(--border)] px-5 py-3 text-right">
        <button
          type="button"
          onClick={onClose}
          className="min-h-10 rounded-lg border border-[var(--border-strong)] px-4 text-sm font-medium hover:bg-[var(--surface-sunken)]"
        >
          Schließen
        </button>
      </div>
    </Dialog>
  );
}
