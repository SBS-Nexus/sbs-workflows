import { baueGraph, type BranchZustand } from '@/domain/git/branches';

const SPALTE = 62;
const ZEILE = 58;
const RAND_X = 30;
const RAND_Y = 40;
const SPALTEN = 5;

/**
 * Commit-Graph im Kleinformat: feste Zeichenfläche für fünf Spalten, damit
 * beim Drehen nichts springt und am Telefon nichts seitlich läuft. Darunter
 * steht dasselbe in Worten.
 */
export function ZeigerBild({
  zustand,
  titel,
  zuvor,
}: {
  zustand: BranchZustand;
  titel?: string;
  /** Stand davor: Bekannte Commits behalten ihre Zeile, nur Neues kommt dazu. */
  zuvor?: BranchZustand;
}): React.ReactElement {
  const knoten = baueGraph(zustand);
  const alteZeile = new Map(zuvor ? baueGraph(zuvor).map((k) => [k.commit.id, k.zeile]) : []);
  const ort = new Map(
    knoten.map((k) => [
      k.commit.id,
      {
        x: RAND_X + k.spalte * SPALTE,
        y: RAND_Y + (alteZeile.get(k.commit.id) ?? k.zeile) * ZEILE,
      },
    ]),
  );
  return (
    <figure className="min-w-0">
      {titel ? <p className="mb-1 text-sm font-semibold">{titel}</p> : null}
      <svg
        viewBox={`0 0 ${RAND_X * 2 + (SPALTEN - 1) * SPALTE} ${RAND_Y * 2 + ZEILE}`}
        aria-hidden="true"
        className="block w-full max-w-md"
      >
        {knoten.flatMap((k) =>
          k.commit.eltern.map((eltern) => {
            const von = ort.get(eltern)!;
            const bis = ort.get(k.commit.id)!;
            return (
              <line
                key={`${eltern}-${k.commit.id}`}
                x1={von.x}
                y1={von.y}
                x2={bis.x}
                y2={bis.y}
                stroke="var(--border-strong)"
                strokeWidth={3}
              />
            );
          }),
        )}
        {knoten.map((k) => {
          const { x, y } = ort.get(k.commit.id)!;
          return (
            <g key={k.commit.id} fontSize={13} textAnchor="middle">
              <circle
                cx={x}
                cy={y}
                r={17}
                fill={k.zeiger.length > 0 ? 'var(--akzent)' : 'var(--bg-raised)'}
                stroke="var(--akzent)"
                strokeWidth={2.5}
              />
              <text
                x={x}
                y={y + 4}
                fontSize={12}
                fontFamily="ui-monospace, monospace"
                fill={k.zeiger.length > 0 ? 'var(--bg-raised)' : 'var(--fg)'}
              >
                {k.commit.id}
              </text>
              {/* main steht über seiner Linie, feature darunter: So bleiben beide
                  Namen lesbar, auch wenn sie auf denselben Commit zeigen. */}
              {k.zeiger.map((name) => (
                <text
                  key={name}
                  x={x}
                  y={name === 'main' ? y - 24 : y + 32}
                  fontWeight={name === zustand.aktuellerBranch ? 700 : 400}
                  fill="var(--fg)"
                >
                  {name}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption className="text-sm text-[var(--fg-muted)]">
        {Object.entries(zustand.branches).map(([name, commit], i) => (
          <span key={name}>
            {i > 0 ? ' · ' : ''}
            {name} zeigt auf {commit}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
