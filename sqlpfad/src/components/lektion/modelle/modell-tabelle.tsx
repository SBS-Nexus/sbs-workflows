import type { ReactNode } from 'react';

/** Kleine Tabelle in einem Modell. Markierte Zeilen sagen es auch in Worten. */
export function ModellTabelle({
  titel,
  spalten,
  zeilen,
}: {
  titel: string;
  spalten: readonly string[];
  zeilen: readonly { schluessel: string; zellen: readonly ReactNode[]; an?: boolean }[];
}): React.ReactElement {
  return (
    <table className="w-full border-collapse text-left text-xs min-[22rem]:text-sm">
      <caption className="sr-only">{titel}</caption>
      <thead>
        <tr className="border-b-2 border-[var(--border-strong)]">
          {spalten.map((spalte) => (
            <th key={spalte} scope="col" className="px-1 py-1.5 sm:px-2 font-semibold">
              {spalte}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {zeilen.map((zeile) => (
          <tr
            key={zeile.schluessel}
            className={
              zeile.an
                ? 'border-b border-[var(--border)] bg-[var(--lp-stage-area-soft)]'
                : 'border-b border-[var(--border)]'
            }
          >
            {zeile.zellen.map((zelle, i) => (
              <td key={i} className="break-words px-1 py-1.5 sm:px-2">
                {zelle}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Ein fehlender Wert, wie in der Ergebnistabelle der Werkbank. */
export function Null(): React.ReactElement {
  return <span className="font-mono italic text-[var(--text-muted)]">NULL</span>;
}
