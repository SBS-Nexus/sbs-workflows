'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  readDark,
  readReduceMotion,
  subscribeAppearance,
  toggleReduceMotion,
  toggleTheme,
  type AppearanceChange,
} from '@/lib/preferences/appearance';
import {
  APPEARANCE_ENTRIES,
  searchSections,
  splitByRanges,
  startSections,
  type SearchEntry,
  type SearchKind,
} from '@/lib/quick-search';

/**
 * Schnellsuche: ein Knopf im Kopf, dahinter ein Feld für alle Ziele der App.
 *
 * KANONISCH ist `docs/learning-shell/quick-search-dialog.tsx`; jede App führt
 * eine bytegleiche Kopie (geprüft von `scripts/check-learning-shell.mjs`).
 *
 * Sie ist eine Abkürzung, keine Voraussetzung: Jedes Ziel bleibt über die
 * sichtbare Navigation erreichbar. Geöffnet wird sie mit dem Knopf oder mit
 * Strg/Cmd + K.
 *
 * Das native `<dialog>` hält den Fokus, schließt mit Escape (auf dem Telefon
 * mit der Zurück-Geste) und legt den Rest der Seite still.
 */
export function QuickSearch({
  entries,
  onAction,
  save,
}: {
  /** Feste Einträge der App. Sie sind sofort da, der Rest kommt vom Server. */
  entries: readonly SearchEntry[];
  /** Führt eigene Aktionen der App aus, etwa eine Übersicht der Kürzel. */
  onAction?: (action: string) => void;
  /** Speichert Hell/Dunkel und Bewegung am Konto. */
  save?: (change: AppearanceChange) => Promise<unknown>;
}): React.ReactElement {
  const [open, setOpen] = useState(false);
  const mac = useSyncExternalStore(neverChanges, isMac, () => false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || event.key.toLowerCase() !== 'k') return;
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      // Über einem anderen Dialog öffnet sich nichts Zweites.
      if (document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      setOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        className="lp-shell-action lp-shell-search-open"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={() => setOpen(true)}
      >
        <SearchIcon name="suche" />
        <span className="lp-shell-search-label">Suchen</span>
        <kbd className="lp-shell-key" aria-hidden="true">
          {mac ? '⌘ K' : 'Strg K'}
        </kbd>
      </button>
      {/* Erst beim Öffnen eingehängt: Jedes Mal beginnt mit leerem Feld. */}
      {open ? (
        <SearchDialog
          entries={entries}
          onClose={() => setOpen(false)}
          onAction={onAction}
          save={save}
        />
      ) : null}
    </>
  );
}

const neverChanges = (): (() => void) => () => undefined;
const isMac = (): boolean => /mac|iphone|ipad/i.test(navigator.platform);

type Content = { status: 'loading' | 'ready' | 'failed'; entries: readonly SearchEntry[] };

async function loadEntries(signal: AbortSignal): Promise<readonly SearchEntry[]> {
  const response = await fetch('/api/suche', { signal });
  if (!response.ok) throw new Error(`Schnellsuche: ${response.status}`);
  const body = (await response.json()) as { entries?: unknown };
  if (!Array.isArray(body.entries)) throw new Error('Schnellsuche: unerwartete Antwort');
  return body.entries as SearchEntry[];
}

function SearchDialog({
  entries,
  onClose,
  onAction,
  save,
}: {
  entries: readonly SearchEntry[];
  onClose: () => void;
  onAction?: (action: string) => void;
  save?: (change: AppearanceChange) => Promise<unknown>;
}): React.ReactElement {
  const router = useRouter();
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [content, setContent] = useState<Content>({ status: 'loading', entries: [] });
  const dark = useSyncExternalStore(subscribeAppearance, readDark, () => false);
  const calm = useSyncExternalStore(subscribeAppearance, readReduceMotion, () => false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    inputRef.current?.focus();
    // Ein Klick neben das Fenster trifft den Dialog selbst, sonst seinen Inhalt.
    const onPointerDown = (event: PointerEvent): void => {
      if (event.target === dialog) onClose();
    };
    dialog.addEventListener('pointerdown', onPointerDown);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      // Vor dem Aushängen schließen: Nur so kehrt der Fokus zum Knopf zurück.
      dialog.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- genau einmal je Öffnen
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    loadEntries(abort.signal).then(
      (found) => setContent({ status: 'ready', entries: found }),
      () => {
        if (!abort.signal.aborted) setContent({ status: 'failed', entries: [] });
      },
    );
    return () => abort.abort();
  }, []);

  const searching = query.trim().length > 0;
  // Halbe Ergebnisse führen in die Irre: Enter soll nie etwas öffnen, das
  // einen Augenblick später nicht mehr oben stünde.
  const waiting = searching && content.status === 'loading';

  const sections = useMemo(() => {
    if (waiting) return [];
    const state: Record<string, string> = {
      farbschema: dark ? 'gerade dunkel' : 'gerade hell',
      bewegung: calm ? 'an' : 'aus',
    };
    const actions = APPEARANCE_ENTRIES.map((entry) => ({
      ...entry,
      hint: state[entry.action ?? ''],
    }));
    const all = [...entries, ...content.entries, ...actions];
    return searching ? searchSections(all, query) : startSections(all);
  }, [waiting, searching, query, entries, content.entries, dark, calm]);

  const flat = sections.flatMap((section) => section.items);
  // Abgeleitet statt gespeichert: Schrumpft die Liste, liegt die Auswahl sofort
  // wieder im gültigen Bereich.
  const selectedIndex = Math.max(0, Math.min(activeIndex, flat.length - 1));
  const selected = flat[selectedIndex];
  const optionId = (entry: SearchEntry): string => `${id}-${entry.id}`;

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, sections]);

  const store = (change: AppearanceChange): void => {
    // Ohne Netz gilt die Wahl eben nur auf diesem Gerät.
    void save?.(change).catch(() => undefined);
  };

  const choose = (entry: SearchEntry): void => {
    // Diese beiden wirken sofort und lassen das Fenster offen: Man sieht das
    // Ergebnis und kann es gleich zurücknehmen.
    if (entry.action === 'farbschema') return store({ theme: toggleTheme() });
    if (entry.action === 'bewegung') return store({ reduceMotion: toggleReduceMotion() });
    onClose();
    if (entry.href) router.push(entry.href);
    else if (entry.action) onAction?.(entry.action);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing) return;
    const last = flat.length - 1;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (selected) choose(selected.item);
      return;
    }
    const next: Record<string, number> = {
      ArrowDown: selectedIndex >= last ? 0 : selectedIndex + 1,
      ArrowUp: selectedIndex <= 0 ? last : selectedIndex - 1,
      Home: 0,
      End: last,
    };
    const target = next[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setActiveIndex(Math.max(0, target));
  };

  let message = searching ? `${flat.length} Treffer` : '';
  if (waiting) message = 'Einen Moment, die Inhalte werden geladen.';
  else if (content.status === 'failed')
    message = 'Die Inhalte lassen sich gerade nicht laden. Die Bereiche findest du trotzdem.';
  else if (flat.length === 0)
    message = 'Dazu findet sich nichts. Andere Schreibweise oder ein kürzeres Stichwort hilft oft.';
  const quiet = content.status !== 'failed' && flat.length > 0;

  return (
    <dialog
      ref={dialogRef}
      className="lp-shell-search"
      aria-label="Schnellsuche"
      onCancel={onClose}
    >
      <div className="lp-shell-search-body">
        <div className="lp-shell-search-head">
          <SearchIcon name="suche" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Suchen und springen"
            aria-expanded={flat.length > 0}
            aria-controls={`${id}-liste`}
            aria-autocomplete="list"
            aria-activedescendant={selected ? optionId(selected.item) : undefined}
            className="lp-shell-search-input"
            placeholder="Wohin möchtest du?"
            autoComplete="off"
            autoCapitalize="none"
            enterKeyHint="go"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onKeyDown}
          />
          <button type="button" className="lp-shell-search-close" onClick={onClose}>
            Schließen
          </button>
        </div>

        <p role="status" className={quiet ? 'lp-shell-hidden' : 'lp-shell-search-message'}>
          {message}
        </p>

        <div
          ref={listRef}
          id={`${id}-liste`}
          role="listbox"
          aria-label="Treffer"
          className="lp-shell-search-list"
        >
          {sections.map((section) => (
            <div key={section.title} role="group" aria-label={section.title}>
              <p className="lp-shell-search-group" aria-hidden="true">
                {section.title}
              </p>
              {section.items.map(({ item, ranges, index }) => (
                /*
                 * Muster „Combobox mit Listbox": Der Fokus bleibt im Feld und
                 * verweist über aria-activedescendant auf die Zeile. Tasten
                 * behandelt deshalb das Feld, nicht die Zeile.
                 */
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                <div
                  key={item.id}
                  id={optionId(item)}
                  role="option"
                  tabIndex={-1}
                  aria-selected={index === selectedIndex}
                  className="lp-shell-search-option"
                  onPointerMove={() => setActiveIndex(index)}
                  onClick={() => choose(item)}
                >
                  <span className="lp-shell-search-icon">
                    <SearchIcon name={item.kind} />
                  </span>
                  <span className="lp-shell-search-text">
                    <span className="lp-shell-search-title">
                      {splitByRanges(item.title, ranges).map((part, partIndex) =>
                        part.highlighted ? <mark key={partIndex}>{part.text}</mark> : part.text,
                      )}
                    </span>
                    {item.hint ? <span className="lp-shell-search-hint">{item.hint}</span> : null}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>

        <p className="lp-shell-search-keys" aria-hidden="true">
          <span>
            <kbd className="lp-shell-key">↑</kbd> <kbd className="lp-shell-key">↓</kbd> auswählen
          </span>
          <span>
            <kbd className="lp-shell-key">↵</kbd> öffnen
          </span>
          <span>
            <kbd className="lp-shell-key">Esc</kbd> schließen
          </span>
        </p>
      </div>
    </dialog>
  );
}

/** Eigene Zeichen, damit die Schnellsuche in allen Apps gleich aussieht. */
const SYMBOLS: Record<SearchKind | 'suche', string> = {
  suche: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.3 15.3 20 20',
  bereich: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM15.5 8.5l-2 5-5 2 2-5 5-2Z',
  lektion:
    'M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2ZM12 6.5v13',
  begriff: 'M4 5.5h16v10.5H11l-4.5 3.5V16H4ZM8 9.3h8M8 12.5h5',
  lab: 'M9.5 3.5h5M10.5 3.5v6L5 18.5a1.4 1.4 0 0 0 1.2 2h11.6a1.4 1.4 0 0 0 1.2-2l-5.5-9v-6M7.7 15h8.6',
  projekt: 'M12 3 4 7.3v9.4L12 21l8-4.3V7.3ZM4 7.3l8 4.2 8-4.2M12 11.5V21',
  auftrag: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9.5 8.5h5M9.5 12.5h5',
  wiederholung:
    'M4.5 12a7.5 7.5 0 0 1 13-5.1L20 9M20 4.5V9h-4.5M19.5 12a7.5 7.5 0 0 1-13 5.1L4 15M4 19.5V15h4.5',
  aktion:
    'M4 7.5h9M17.5 7.5H20M4 16.5h2.5M11 16.5h9M15.3 9.8a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6ZM8.8 18.8a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6Z',
};

function SearchIcon({ name }: { name: SearchKind | 'suche' }): React.ReactElement {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={SYMBOLS[name]} />
    </svg>
  );
}
