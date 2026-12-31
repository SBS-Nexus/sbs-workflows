'use client';

import { useState } from 'react';
import { Button, cx } from '@/components/ui/primitives';
import {
  DREI_ORTE_START,
  dreiOrteSchritt,
  dreiOrteUrteil,
  type DreiOrteSchritt,
} from '@/domain/lektion/modelle';
import { ModellKarte } from '@/components/lernbuehne/modell-karte';

const ORTE = [
  { schluessel: 'arbeitsverzeichnis', name: 'Arbeitsverzeichnis', bild: 'der Tisch' },
  { schluessel: 'stagingArea', name: 'Staging Area', bild: 'der Karton' },
  { schluessel: 'repository', name: 'Repository', bild: 'die Sendung' },
] as const;

export function DreiOrteModell(): React.ReactElement {
  const [orte, setOrte] = useState(DREI_ORTE_START);
  const [leererCommit, setLeererCommit] = useState(false);

  function tun(schritt: DreiOrteSchritt): void {
    setLeererCommit(schritt === 'commit' && orte.stagingArea === orte.repository);
    setOrte(dreiOrteSchritt(orte, schritt));
  }

  return (
    <ModellKarte
      titel="Probier es aus: Welche Fassung liegt wo?"
      auftrag="Ändere die Datei, merke sie vor und ändere sie noch einmal. Was nimmt der Commit mit?"
      bedienung={
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={() => tun('aendern')}>
            Datei ändern
          </Button>
          <Button type="button" variant="secondary" onClick={() => tun('add')}>
            git add
          </Button>
          <Button type="button" variant="secondary" onClick={() => tun('commit')}>
            git commit
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setOrte(DREI_ORTE_START);
              setLeererCommit(false);
            }}
          >
            Neu anfangen
          </Button>
        </div>
      }
      urteil={
        leererCommit
          ? 'In der Staging Area liegt nichts Neues. Es entsteht kein Commit.'
          : dreiOrteUrteil(orte)
      }
    >
      <dl className="grid gap-2 sm:grid-cols-3 sm:gap-3">
        {ORTE.map(({ schluessel, name, bild }) => {
          const neu = orte[schluessel] !== orte.repository;
          return (
            <div
              key={schluessel}
              className={cx(
                'flex items-center justify-between gap-3 rounded-[var(--radius-md)] border-2 px-4 py-3 sm:block',
                neu ? 'border-[var(--akzent)] bg-[var(--akzent-weich)]' : 'border-[var(--border)]',
              )}
            >
              <dt className="text-sm">
                <span className="block font-semibold">{name}</span>
                <span className="block text-[var(--fg-muted)]">{bild}</span>
              </dt>
              <dd className="shrink-0 font-semibold tabular-nums sm:mt-2">
                Fassung {orte[schluessel]}
              </dd>
            </div>
          );
        })}
      </dl>
    </ModellKarte>
  );
}
