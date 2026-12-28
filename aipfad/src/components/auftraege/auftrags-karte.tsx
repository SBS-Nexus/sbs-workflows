import { AuftragsKarte } from '@/components/lernbuehne/auftrags-zettel';
import type { Auftrag, AuftragsStand } from '@/domain/auftraege/auftrag';
import { AUFTRAGS_STIL } from '@/domain/design/themenfelder';

/** Stand eines Auftrags in Worten, überall gleich. */
export function standInWorten(auftrag: Auftrag, stand: AuftragsStand): string {
  if (stand.zustand === 'offen') return `${stand.gesamt} Ziele · etwa ${auftrag.minuten} Minuten`;
  return stand.zustand === 'fertig'
    ? `Alle ${stand.gesamt} Ziele erreicht`
    : `${stand.erledigt} von ${stand.gesamt} Zielen`;
}

/** Der gemeinsame Auftragszettel mit Farbe und Wortlaut von AIPfad. */
export function AuftragKarte({
  auftrag,
  stand,
  empfohlen,
}: {
  auftrag: Auftrag;
  stand: AuftragsStand;
  empfohlen?: boolean;
}): React.ReactElement {
  return (
    <AuftragsKarte
      href={`/auftraege/${auftrag.slug}/1`}
      von={auftrag.von}
      titel={auftrag.titel}
      text={auftrag.kurz}
      angabe={standInWorten(auftrag, stand)}
      zustand={stand.zustand}
      empfohlen={empfohlen}
      stil={AUFTRAGS_STIL}
    />
  );
}
