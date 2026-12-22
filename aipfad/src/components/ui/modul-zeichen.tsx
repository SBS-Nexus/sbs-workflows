import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/components/ui/primitives';
import { modulStil } from '@/domain/design/themenfelder';

/**
 * Modulzeichen: ein kleines Bild je Modul, gebaut aus denselben Bausteinen.
 *
 * Kreis, Block und Linie auf einem 48er-Raster, zwei Töne einer Farbe. Das
 * hält 23 Zeichen als Familie zusammen und macht jedes trotzdem wiedererkennbar:
 * Tokens sind ungleich lange Blöcke, Embeddings zwei Punktwolken, ein Agent
 * eine Schleife um einen Kern. Selbst gezeichnet, ohne Bilddatei und ohne
 * Symbolbibliothek.
 *
 * Drei Zustände, die sich nicht nur in der Farbe unterscheiden:
 *  - `offen`: gestrichelter Rand, keine Fläche
 *  - `begonnen`: helle Fläche, durchgezogener Rand
 *  - `fertig`: volle Fläche
 *
 * Das Zeichen ist immer Beiwerk zu einem Namen, der danebensteht, und deshalb
 * für Hilfstechnik unsichtbar. Der Zustand muss an der Aufrufstelle zusätzlich
 * als Text stehen.
 */

/** Zweiter Ton: dieselbe Farbe, deutlich leichter. */
const LEICHT = { opacity: 0.42 } as const;
const STRICH = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export const MODUL_ZEICHEN: Readonly<Record<string, ReactNode>> = {
  // Kompass
  orientierung: (
    <>
      <circle cx="24" cy="24" r="16" style={LEICHT} />
      <path d="M24 11.5 29.5 24h-11Z" />
      <path d="M24 36.5 18.5 24h11Z" style={LEICHT} />
    </>
  ),
  // Eingabeaufforderung
  'technischer-arbeitsplatz': (
    <>
      <rect x="7" y="10" width="34" height="28" rx="6" style={LEICHT} />
      <path d="m15 19 5.5 5-5.5 5M25 30h8" {...STRICH} />
    </>
  ),
  // Ungleich lange Tokens
  'llm-grundlagen': (
    <>
      <rect x="7" y="11" width="13" height="11" rx="3.5" />
      <rect x="23" y="11" width="18" height="11" rx="3.5" style={LEICHT} />
      <rect x="7" y="26" width="21" height="11" rx="3.5" style={LEICHT} />
      <rect x="31" y="26" width="10" height="11" rx="3.5" />
    </>
  ),
  // Sprechblase mit Schreibmarke
  'prompting-grundlagen': (
    <>
      <path
        d="M13 9h22a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H23l-8 7v-7h-2a6 6 0 0 1-6-6V15a6 6 0 0 1 6-6Z"
        style={LEICHT}
      />
      <path d="M15 21h9M30 16v10" {...STRICH} />
    </>
  ),
  // Mensch, der bestätigt
  'ki-verantwortung': (
    <>
      <path d="M7 38c0-7.5 5.4-12 12.5-12S32 30.5 32 38Z" style={LEICHT} />
      <circle cx="19.5" cy="16" r="6.5" />
      <path d="m30 19 4 4 7.5-8.5" {...STRICH} />
    </>
  ),
  // Punktwolke mit Ausgleichsgerade
  'ml-grundlagen': (
    <>
      <circle cx="12" cy="29" r="3.2" style={LEICHT} />
      <circle cx="20" cy="35" r="3.2" style={LEICHT} />
      <circle cx="22" cy="19" r="3.2" style={LEICHT} />
      <circle cx="33" cy="26" r="3.2" style={LEICHT} />
      <circle cx="37" cy="10" r="3.2" style={LEICHT} />
      <path d="M8 38 40 14" {...STRICH} />
    </>
  ),
  // Ein Zweig geht ab
  'git-grundlagen': (
    <>
      <path d="M15 12v24M15 27c0-6 18-3 18-11" {...STRICH} style={LEICHT} />
      <circle cx="15" cy="11" r="5" />
      <circle cx="15" cy="37" r="5" />
      <circle cx="33" cy="14" r="5" />
    </>
  ),
  // Zwei Stände überlappen sich
  'git-zusammenarbeit': (
    <>
      <circle cx="18" cy="24" r="12" style={LEICHT} />
      <circle cx="30" cy="24" r="12" style={LEICHT} />
      <path d="M24 13.6a12 12 0 0 1 0 20.8 12 12 0 0 1 0-20.8Z" />
    </>
  ),
  // Zwei Punktwolken im Raum
  'embeddings-semantische-suche': (
    <>
      <circle cx="14" cy="16" r="5" />
      <circle cx="23" cy="11" r="3" />
      <circle cx="21" cy="21" r="3.5" />
      <circle cx="34" cy="33" r="5" style={LEICHT} />
      <circle cx="26" cy="37" r="3" style={LEICHT} />
      <circle cx="38" cy="24" r="3.5" style={LEICHT} />
    </>
  ),
  // Dokument unter der Lupe
  'rag-wissen-mit-quellen': (
    <>
      <path d="M13 7h13l8 8v7a11 11 0 0 0-9 17H13a5 5 0 0 1-5-5V12a5 5 0 0 1 5-5Z" style={LEICHT} />
      <circle cx="32" cy="31" r="6.5" {...STRICH} />
      <path d="m37 36 4.5 4.5" {...STRICH} />
    </>
  ),
  // Anfrage und Antwort
  'http-und-apis': (
    <>
      <path d="M8 17h31m-7-7 7 7-7 7" {...STRICH} />
      <path d="M40 32H9m7-7-7 7 7 7" {...STRICH} style={LEICHT} />
    </>
  ),
  // Schlüssel
  'ki-apis-und-sdks': (
    <>
      <circle cx="16" cy="24" r="9" style={LEICHT} />
      <circle cx="16" cy="24" r="3.5" />
      <path d="M25 24h15v7M33 24v5" {...STRICH} />
    </>
  ),
  // Geschweifte Klammern um Felder
  'structured-outputs-tool-calling': (
    <>
      <path
        d="M17 9c-5 0-4 5-4 8s-1 7-5 7c4 0 5 4 5 7s-1 8 4 8M31 9c5 0 4 5 4 8s1 7 5 7c-4 0-5 4-5 7s1 8-4 8"
        {...STRICH}
      />
      <path d="M21 19h6M21 29h6" {...STRICH} style={LEICHT} />
    </>
  ),
  // Sechskantmutter
  'tool-calling-praxis': (
    <>
      <path
        fillRule="evenodd"
        d="M17 9h14a4 4 0 0 1 3.5 2l6 11a4 4 0 0 1 0 4l-6 11a4 4 0 0 1-3.5 2H17a4 4 0 0 1-3.5-2l-6-11a4 4 0 0 1 0-4l6-11a4 4 0 0 1 3.5-2Zm7 7a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z"
        style={LEICHT}
      />
      <circle cx="24" cy="24" r="4.5" />
    </>
  ),
  // Schleife um einen Kern
  'ki-agenten': (
    <>
      <path d="M36.5 15.5A15 15 0 1 0 39 24" {...STRICH} style={LEICHT} />
      <path d="M37.5 7.5v8.5H29" {...STRICH} />
      <circle cx="24" cy="24" r="5.5" />
    </>
  ),
  // Mittelstück mit vier Anschlüssen
  mcp: (
    <>
      <path d="M24 12v24M12 24h24" {...STRICH} style={LEICHT} />
      <rect x="17" y="17" width="14" height="14" rx="4" />
      <circle cx="24" cy="9.5" r="3.5" />
      <circle cx="24" cy="38.5" r="3.5" />
      <circle cx="9.5" cy="24" r="3.5" />
      <circle cx="38.5" cy="24" r="3.5" />
    </>
  ),
  // Schild mit Schlüsselloch
  'ki-sicherheit': (
    <>
      <path d="M24 6 39 12v11c0 9-6 15.5-15 19C15 38.5 9 32 9 23V12Z" style={LEICHT} />
      <circle cx="24" cy="20.5" r="4.5" />
      <path d="M22 22h4l1.5 9h-7Z" />
    </>
  ),
  // Messanzeige
  evaluationen: (
    <>
      <path d="M9 33a15 15 0 0 1 30 0" {...STRICH} strokeWidth={6} style={LEICHT} />
      <path d="m24 33 8-11" {...STRICH} />
      <circle cx="24" cy="33" r="4" />
    </>
  ),
  // Säulen unter einem Dach
  'ki-governance': (
    <>
      <path d="M24 7 41 17H7Z" />
      <path d="M11 21h5v12h-5ZM21.5 21h5v12h-5ZM32 21h5v12h-5Z" style={LEICHT} />
      <rect x="7" y="35" width="34" height="5" rx="2" />
    </>
  ),
  // Häuserzeile
  'enterprise-ai': (
    <>
      <rect x="7" y="22" width="11" height="18" rx="2.5" style={LEICHT} />
      <path
        fillRule="evenodd"
        d="M20.5 8h9A2.5 2.5 0 0 1 32 10.5V40H18V10.5A2.5 2.5 0 0 1 20.5 8ZM23 14v4h4v-4Zm0 8v4h4v-4Z"
      />
      <rect x="32" y="17" width="10" height="23" rx="2.5" style={LEICHT} />
    </>
  ),
  // Spitze Klammern
  'ai-coding': (
    <>
      <path d="M16 14 6.5 24 16 34M32 14l9.5 10L32 34" {...STRICH} />
      <path d="m28 11-8 26" {...STRICH} style={LEICHT} />
    </>
  ),
  // Stationen einer Strecke, die letzte geschafft
  'ci-cd': (
    <>
      <path d="M9 24h22" {...STRICH} style={LEICHT} />
      <circle cx="9.5" cy="24" r="4.5" />
      <circle cx="21" cy="24" r="4.5" />
      <circle cx="35" cy="24" r="8.5" style={LEICHT} />
      <path d="m31.5 24.2 2.5 2.5 4.5-5" {...STRICH} strokeWidth={3} />
    </>
  ),
  // Schieberegler
  'fortgeschrittene-techniken': (
    <>
      <path d="M8 13h32M8 24h32M8 35h32" {...STRICH} style={LEICHT} />
      <circle cx="31" cy="13" r="5" />
      <circle cx="16" cy="24" r="5" />
      <circle cx="27" cy="35" r="5" />
    </>
  ),
};

/** Für ein Modul, dem noch niemand ein Zeichen gegeben hat. */
const ERSATZ: ReactNode = (
  <>
    <rect x="9" y="9" width="30" height="30" rx="8" style={LEICHT} />
    <circle cx="24" cy="24" r="6" />
  </>
);

export type ZeichenZustand = 'offen' | 'begonnen' | 'fertig';

const GROESSE = { sm: 'size-10', md: 'size-13', lg: 'size-18 sm:size-20' } as const;

export function ModulZeichen({
  modul,
  zustand = 'fertig',
  groesse = 'md',
  className,
}: {
  modul: string;
  zustand?: ZeichenZustand;
  groesse?: keyof typeof GROESSE;
  className?: string;
}): ReactNode {
  return (
    <span
      aria-hidden="true"
      data-zustand={zustand}
      style={modulStil(modul) as CSSProperties}
      className={cx('modul-zeichen', GROESSE[groesse], className)}
    >
      <svg viewBox="0 0 48 48" fill="currentColor" focusable="false" className="size-[86%]">
        {MODUL_ZEICHEN[modul] ?? ERSATZ}
      </svg>
    </span>
  );
}
