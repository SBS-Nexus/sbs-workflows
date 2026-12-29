import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';

/**
 * Kopf einer Lernseite in der Farbe des Orts: Zeichen, Modul, Überschrift und
 * darunter Platz für die Schrittleiste oder Eckdaten.
 *
 * Lektion und Lab tragen denselben Kopf, in allen drei Fachanwendungen. Man
 * sieht auf einen Blick, wo man im Kurs ist, und kommt über den Modulnamen
 * zurück zur Übersicht.
 */
export function BuehnenKopf({
  zeichen,
  ort,
  titel,
  stil,
  breit = false,
  children,
}: {
  zeichen: ReactNode;
  ort: { name: string; href: string };
  titel: string;
  /** `--akzent` und die weiche Fläche dazu, wie die App sie vergibt. */
  stil: Record<string, string>;
  /** Für Bühnen mit zweiter Spalte. */
  breit?: boolean;
  children?: ReactNode;
}): React.ReactElement {
  return (
    <div style={stil as CSSProperties} className="lp-stage lp-stage-head">
      <div className="lp-stage-head-inner" data-breit={breit}>
        <div className="lp-stage-title-row">
          {zeichen}
          <div className="min-w-0">
            <Link href={ort.href} className="lp-stage-place">
              {ort.name}
            </Link>
            <h1 className="lp-stage-title">{titel}</h1>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
