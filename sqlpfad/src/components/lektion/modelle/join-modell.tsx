'use client';

import { useState } from 'react';
import { ModellKarte, Wahl } from '@/components/lernbuehne/modell-karte';
import {
  JOIN_AUFTRAEGE,
  JOIN_KUNDEN,
  joinUrteil,
  verbinde,
  type JoinArt,
} from '@/domain/lektion/modelle';
import { ModellTabelle, Null } from './modell-tabelle';

const ARTEN: readonly JoinArt[] = ['INNER JOIN', 'LEFT JOIN', 'LEFT JOIN + IS NULL'];

export function JoinModell(): React.ReactElement {
  const [art, setArt] = useState<JoinArt>('INNER JOIN');
  const zeilen = verbinde(art);
  return (
    <ModellKarte
      titel="Probier es aus: Wer bleibt übrig?"
      auftrag="Drei Namen links, ihre Aufträge rechts. Wechsle die Art der Verbindung."
      bedienung={
        <Wahl
          name="Verbindung"
          code
          moeglichkeiten={ARTEN.map((wert) => ({ wert, text: wert }))}
          wert={art}
          onWert={setArt}
        />
      }
      urteil={joinUrteil(art)}
      hinweis="IS NULL steht dabei im WHERE und prüft den Primärschlüssel des Auftrags."
    >
      <ul aria-label="Kunden und ihre Aufträge" className="grid gap-2 sm:grid-cols-3">
        {JOIN_KUNDEN.map((kunde) => {
          const partner = JOIN_AUFTRAEGE.filter((auftrag) => auftrag.kundeId === kunde.id).length;
          const dabei = zeilen.some((zeile) => zeile.name === kunde.name);
          return (
            <li key={kunde.id} className="lp-stage-tile" data-an={dabei}>
              <span className="block font-semibold">{kunde.name}</span>
              {partner === 0 ? 'kein Auftrag' : partner === 1 ? '1 Auftrag' : `${partner} Aufträge`}
              {dabei ? ', dabei' : ', fällt heraus'}
            </li>
          );
        })}
      </ul>
      <div className="mt-3">
        <ModellTabelle
          titel="Ergebnis der Verbindung"
          spalten={['Name', 'Bezeichnung']}
          zeilen={zeilen.map((zeile) => ({
            schluessel: `${zeile.name} ${zeile.auftrag}`,
            an: zeile.auftrag === null,
            zellen: [zeile.name, zeile.auftrag ?? <Null key="auftrag" />],
          }))}
        />
      </div>
    </ModellKarte>
  );
}
