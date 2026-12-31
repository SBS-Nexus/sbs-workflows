/**
 * Die wenigen Symbole der gemeinsamen Lernbühne.
 *
 * Jede App hat ihren eigenen Symbolsatz mit eigenen Namen. Der Vertrag bringt
 * deshalb seine sieben selbst mit, statt sich auf einen davon zu verlassen.
 * Immer Beiwerk zu einem Text, daher für Hilfstechnik unsichtbar.
 */
const FORMEN = {
  idee: 'M9 18h6M10 22h4M12 2a6 6 0 0 0-6 6c0 2 1 3.5 2.5 5S10 15 10 16h4c0-1 .5-1.5 1.5-3S18 10 18 8a6 6 0 0 0-6-6Z',
  beispiel:
    'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5 2.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  rueckblick: 'M6 21V4m0 1c4-2.5 7 2.5 12 0v9c-5 2.5-8-2.5-12 0',
  zettel: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3.5 5.5h5m-5 4h5',
  modell: 'M9 3h6m-5 0v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 14.5h9',
  haken: 'm5 12.5 4.5 4.5L19 7.5',
  pfeil: 'm6 9 6 6 6-6',
} as const;

export function BuehnenSymbol({
  name,
  groesse = 18,
  strich = 1.75,
  className,
}: {
  name: keyof typeof FORMEN;
  groesse?: number;
  strich?: number;
  className?: string;
}): React.ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      width={groesse}
      height={groesse}
      fill="none"
      stroke="currentColor"
      strokeWidth={strich}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d={FORMEN[name]} />
    </svg>
  );
}
