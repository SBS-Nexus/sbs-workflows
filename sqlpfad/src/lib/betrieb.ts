/**
 * Lernpfade — der Betrieb, für den alle drei Apps Aufträge erledigen
 * (Lernerlebnis, Etappe 4).
 *
 * KANONISCH ist `docs/learning-stage/betrieb.ts`. AIPfad, PythonPfad und
 * SQLPfad führen je eine bytegleiche Kopie unter `src/lib/`. Reine Daten und
 * reine Funktionen: kein React, kein Zugriff auf Umgebung oder DOM.
 *
 * Der Betrieb ist der Handwerksbetrieb aus den Übungsdaten von SQLPfad
 * (`sqlpfad/src/content/uebungsdaten/handwerk.ts`). Dort steht, wer dort
 * arbeitet; ein Test in SQLPfad vergleicht beides. Alle Personen sind erfunden.
 * Der Betrieb hat bewusst keinen Firmennamen: Er ist Hintergrund, keine
 * Geschichte, die man kennen muss.
 */

import type { LernZustand } from './learning-stage';

export type BetriebsPerson = 'chefin' | 'storz' | 'renner' | 'hoff' | 'denk';

export interface Person {
  readonly name: string;
  readonly aufgabe: string;
  /** Zwei Buchstaben für das runde Zeichen neben dem Namen. */
  readonly kuerzel: string;
}

export const PERSONEN: Readonly<Record<BetriebsPerson, Person>> = {
  chefin: { name: 'Die Chefin', aufgabe: 'Leitung', kuerzel: 'CH' },
  storz: { name: 'Katrin Storz', aufgabe: 'Elektro', kuerzel: 'KS' },
  renner: { name: 'Tobias Renner', aufgabe: 'Sanitär', kuerzel: 'TR' },
  hoff: { name: 'Miriam Hoff', aufgabe: 'Elektro', kuerzel: 'MH' },
  denk: { name: 'Paul Denk', aufgabe: 'Heizung', kuerzel: 'PD' },
};

/** Der eine Satz, der überall gleich lautet, wo der Betrieb vorgestellt wird. */
export const BETRIEB_SATZ =
  'Ein Handwerksbetrieb für Elektro, Sanitär und Heizung, vier Leute und eine Chefin.';

export type BetriebsPfad = 'python' | 'sql' | 'ai';

/** Was derselbe Betrieb in jedem Pfad braucht und wo es dort liegt. */
export const BETRIEB_IN_DEN_PFADEN: Readonly<
  Record<BetriebsPfad, { readonly pfad: string; readonly text: string }>
> = {
  python: {
    pfad: '/projekte',
    text: 'Kleine Programme für Material, Stunden, Angebote und Rechnungen.',
  },
  sql: {
    pfad: '/projekte',
    text: 'Antworten aus den Daten: Kunden, Aufträge, Umsatz und Lager.',
  },
  ai: {
    pfad: '/auftraege',
    text: 'KI für Post, Nachschlagen, Termine und die Frage, ob es sich lohnt.',
  },
};

export interface BetriebAnderswo {
  readonly name: string;
  readonly href: string;
  readonly text: string;
}

/**
 * Wo der Betrieb sonst noch auftaucht. Bekommt die anderen Pfade so, wie
 * `otherPaths()` sie liefert: Ohne eingerichtete Adresse gibt es keinen
 * Eintrag und damit keinen toten Verweis.
 */
export function betriebAnderswo(
  andere: readonly {
    readonly app: BetriebsPfad;
    readonly name: string;
    readonly href: string;
  }[],
): BetriebAnderswo[] {
  return andere.map(({ app, name, href }) => ({
    name,
    href: `${href}${BETRIEB_IN_DEN_PFADEN[app].pfad}`,
    text: BETRIEB_IN_DEN_PFADEN[app].text,
  }));
}

/**
 * Welcher Auftrag jetzt passt: zuerst ein begonnener, sonst der, für den schon
 * am meisten gelernt ist. Bei Gleichstand der frühere. Sind alle fertig, keiner.
 */
export function passenderAuftrag(
  kandidaten: readonly {
    slug: string;
    zustand: LernZustand;
    bekannt: number;
    gesamt: number;
  }[],
): string | null {
  const offen = kandidaten.filter((k) => k.zustand !== 'fertig');
  const begonnen = offen.find((k) => k.zustand === 'begonnen');
  if (begonnen) return begonnen.slug;
  let bester = offen[0];
  for (const kandidat of offen) {
    if (bester && kandidat.bekannt / kandidat.gesamt > bester.bekannt / bester.gesamt)
      bester = kandidat;
  }
  return bester?.slug ?? null;
}
