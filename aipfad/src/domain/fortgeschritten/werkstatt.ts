/**
 * Rechenkerne der Modell-Werkstatt (Stufe 19). Reine Funktionen ohne
 * Zufall: Adapter-Rang, Bits je Gewicht, Mehrheit aus mehreren Läufen und
 * die Stelle eines Belegs im Kontext.
 *
 * Die Messwerte (Treffer in einer Prüfung) sind erfunden und stehen in der
 * Konfiguration. Gerechnet wird nur, was sich mit einer Zeile nachrechnen
 * lässt: Gewichte eines Adapters, Speicher in GB, Stimmen und Token.
 */

/** Eine ganze Zahl mit Tausenderpunkten: 16000 wird 16.000. */
export function alsZahl(wert: number): string {
  const ganz = Math.round(wert);
  const text = String(Math.abs(ganz)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return ganz < 0 ? `-${text}` : text;
}

/** Ein Wert so kurz wie möglich mit Komma: 5.25 wird 5,25 und 7 bleibt 7. */
export function alsKurz(wert: number): string {
  return String(Math.round(wert * 100) / 100).replace('.', ',');
}

/** Ein Anteil in Prozent mit höchstens zwei Nachkommastellen: 0.016 wird 1,6 %. */
export function alsAnteil(anteil: number): string {
  return `${alsKurz(anteil * 100)} %`;
}

// ---------------------------------------------------------------- Adapter

export interface AdapterDaten {
  /** Zeilen und Spalten der quadratischen Gewichtsmatrix. */
  breite: number;
  faelle: number;
  /** Mindestzahl an Treffern in der Prüfung. */
  ziel: number;
  raenge: readonly { rang: number; treffer: number }[];
}

/** Zwei schmale Matrizen: breite mal rang und rang mal breite. */
export function adapterGewichte(breite: number, rang: number): number {
  return 2 * breite * rang;
}

export interface AdapterMessung {
  rang: number;
  gewichte: number;
  voll: number;
  anteil: number;
  treffer: number;
  erreicht: boolean;
}

export function messeAdapter(a: AdapterDaten, rang: number): AdapterMessung | null {
  const eintrag = a.raenge.find((r) => r.rang === rang);
  if (!eintrag) return null;
  const gewichte = adapterGewichte(a.breite, rang);
  const voll = a.breite * a.breite;
  return {
    rang,
    gewichte,
    voll,
    anteil: gewichte / voll,
    treffer: eintrag.treffer,
    erreicht: eintrag.treffer >= a.ziel,
  };
}

/** Der kleinste Rang, der das Ziel erreicht. */
export function kleinsterRang(a: AdapterDaten): number | null {
  const reichen = a.raenge.filter((r) => r.treffer >= a.ziel).map((r) => r.rang);
  return reichen.length === 0 ? null : Math.min(...reichen);
}

export interface AdapterErgebnis {
  geloest: boolean;
  erklaerung: string;
  messung: AdapterMessung;
}

export function bewerteAdapter(a: AdapterDaten, rang: number): AdapterErgebnis | null {
  const m = messeAdapter(a, rang);
  if (!m) return null;
  const stand = `Rang ${rang}: ${m.treffer} von ${a.faelle} Fällen, ${alsZahl(m.gewichte)} trainierte Gewichte.`;
  if (!m.erreicht) {
    return {
      geloest: false,
      messung: m,
      erklaerung: `${stand} Das Ziel von ${a.ziel} ist nicht erreicht. Der Adapter ist zu schmal für die Aufgabe.`,
    };
  }
  if (kleinsterRang(a) !== rang) {
    return {
      geloest: false,
      messung: m,
      erklaerung: `${stand} Das Ziel ist erreicht, aber ein kleinerer Rang schafft es auch, mit weniger Gewichten.`,
    };
  }
  return {
    geloest: true,
    messung: m,
    erklaerung: `${stand} Das sind ${alsAnteil(m.anteil)} der Matrix. Kein kleinerer Rang erreicht das Ziel.`,
  };
}

// ---------------------------------------------------------------- Speicher

export interface SpeicherDaten {
  milliardenGewichte: number;
  /** Platz für den Kontext beim Antworten. */
  zuschlagGb: number;
  kartenGb: number;
  faelle: number;
  ziel: number;
  stufen: readonly { bits: number; treffer: number }[];
}

/** Bits geteilt durch 8 ergibt Byte je Gewicht. Eine Milliarde Byte zählt hier als 1 GB. */
export function gewichteGb(milliardenGewichte: number, bits: number): number {
  return (milliardenGewichte * bits) / 8;
}

export interface SpeicherMessung {
  bits: number;
  gewichteGb: number;
  gesamtGb: number;
  passt: boolean;
  treffer: number;
  reicht: boolean;
}

export function messeSpeicher(a: SpeicherDaten, bits: number): SpeicherMessung | null {
  const stufe = a.stufen.find((s) => s.bits === bits);
  if (!stufe) return null;
  const gewichte = gewichteGb(a.milliardenGewichte, bits);
  const gesamt = gewichte + a.zuschlagGb;
  return {
    bits,
    gewichteGb: gewichte,
    gesamtGb: gesamt,
    passt: gesamt <= a.kartenGb,
    treffer: stufe.treffer,
    reicht: stufe.treffer >= a.ziel,
  };
}

export interface SpeicherErgebnis {
  geloest: boolean;
  erklaerung: string;
  messung: SpeicherMessung;
}

export function bewerteSpeicher(a: SpeicherDaten, bits: number): SpeicherErgebnis | null {
  const m = messeSpeicher(a, bits);
  if (!m) return null;
  const bedarf = `Mit ${bits} Bit brauchen die Gewichte ${alsKurz(m.gewichteGb)} GB, mit Kontext ${alsKurz(m.gesamtGb)} GB.`;
  if (!m.passt) {
    return {
      geloest: false,
      messung: m,
      erklaerung: `${bedarf} Die Karte hat nur ${alsKurz(a.kartenGb)} GB.`,
    };
  }
  if (!m.reicht) {
    return {
      geloest: false,
      messung: m,
      erklaerung: `${bedarf} Das passt, aber die Prüfung trifft nur ${m.treffer} von ${a.faelle} Fällen. So wenige Bits kosten zu viel Qualität.`,
    };
  }
  return {
    geloest: true,
    messung: m,
    erklaerung: `${bedarf} Das passt auf die Karte, und die Prüfung trifft ${m.treffer} von ${a.faelle} Fällen. Das reicht.`,
  };
}

// ---------------------------------------------------------------- Mehrheit

export interface MehrheitDaten {
  richtig: string;
  tokenJeLauf: number;
  laeufe: readonly string[];
  anzahlen: readonly number[];
}

export interface Stimme {
  antwort: string;
  stimmen: number;
}

/** Stimmen der ersten `anzahl` Läufe, die häufigste zuerst, bei Gleichstand in der Reihenfolge des ersten Auftretens. */
export function zaehleStimmen(laeufe: readonly string[], anzahl: number): Stimme[] {
  const zaehler = new Map<string, number>();
  for (const antwort of laeufe.slice(0, anzahl)) {
    zaehler.set(antwort, (zaehler.get(antwort) ?? 0) + 1);
  }
  return [...zaehler.entries()]
    .map(([antwort, stimmen]) => ({ antwort, stimmen }))
    .sort((x, y) => y.stimmen - x.stimmen);
}

/** Die Antwort mit mehr als der Hälfte der Stimmen, sonst `null`. */
export function klareMehrheit(laeufe: readonly string[], anzahl: number): string | null {
  const erste = zaehleStimmen(laeufe, anzahl)[0];
  return erste && erste.stimmen * 2 > anzahl ? erste.antwort : null;
}

export interface MehrheitMessung {
  anzahl: number;
  stimmen: Stimme[];
  mehrheit: string | null;
  stimmt: boolean;
  token: number;
}

export function messeMehrheit(a: MehrheitDaten, anzahl: number): MehrheitMessung {
  const mehrheit = klareMehrheit(a.laeufe, anzahl);
  return {
    anzahl,
    stimmen: zaehleStimmen(a.laeufe, anzahl),
    mehrheit,
    stimmt: mehrheit === a.richtig,
    token: anzahl * a.tokenJeLauf,
  };
}

/** Die kleinste Zahl von Läufen mit klarer und richtiger Mehrheit. */
export function wenigsteLaeufe(a: MehrheitDaten): number | null {
  const reichen = a.anzahlen.filter((n) => messeMehrheit(a, n).stimmt);
  return reichen.length === 0 ? null : Math.min(...reichen);
}

export interface MehrheitErgebnis {
  geloest: boolean;
  erklaerung: string;
  messung: MehrheitMessung;
}

export function bewerteMehrheit(a: MehrheitDaten, anzahl: number): MehrheitErgebnis | null {
  if (!a.anzahlen.includes(anzahl)) return null;
  const m = messeMehrheit(a, anzahl);
  const kosten = `Die ${anzahl === 1 ? 'Antwort kostet' : `${anzahl} Läufe kosten`} ${alsZahl(m.token)} Token.`;
  if (m.mehrheit === null) {
    return {
      geloest: false,
      messung: m,
      erklaerung: `Bei ${anzahl} Läufen hat keine Antwort mehr als die Hälfte der Stimmen. Ohne klare Mehrheit gibt es kein Ergebnis. ${kosten}`,
    };
  }
  if (!m.stimmt) {
    return {
      geloest: false,
      messung: m,
      erklaerung:
        anzahl === 1
          ? `Ein Lauf ergibt „${m.mehrheit}“. Ein einzelner Lauf ist immer einig mit sich selbst, hier liegt er falsch. ${kosten}`
          : `Die Mehrheit sagt „${m.mehrheit}“, und das ist falsch. ${kosten}`,
    };
  }
  const stimmen = m.stimmen[0]?.stimmen ?? 0;
  if (wenigsteLaeufe(a) !== anzahl) {
    return {
      geloest: false,
      messung: m,
      erklaerung: `Die Mehrheit sagt „${m.mehrheit}“ mit ${stimmen} von ${anzahl} Stimmen, und das stimmt. ${kosten} Mit weniger Läufen gibt es schon eine klare und richtige Mehrheit.`,
    };
  }
  return {
    geloest: true,
    messung: m,
    erklaerung: `Die Mehrheit sagt „${m.mehrheit}“ mit ${stimmen} von ${anzahl} Stimmen, und das stimmt. Weniger Läufe ergeben keine klare und richtige Mehrheit. ${kosten}`,
  };
}

// ---------------------------------------------------------------- Stelle im Kontext

export interface StellenDaten {
  seiten: number;
  faelle: number;
  ziel: number;
  /** Treffer je Stelle, die erste Zahl gilt für Seite 1. */
  treffer: readonly number[];
}

/** Wie die Stelle im Kontext heißt: Anfang, Ende oder Mitte. */
export function lageDerStelle(stelle: number, seiten: number): 'Anfang' | 'Mitte' | 'Ende' {
  if (stelle === 1) return 'Anfang';
  if (stelle === seiten) return 'Ende';
  return 'Mitte';
}

export interface StellenMessung {
  stelle: number;
  lage: 'Anfang' | 'Mitte' | 'Ende';
  treffer: number;
  erreicht: boolean;
}

export function messeStelle(a: StellenDaten, stelle: number): StellenMessung | null {
  const treffer = a.treffer[stelle - 1];
  if (treffer === undefined || !Number.isInteger(stelle) || stelle < 1) return null;
  return { stelle, lage: lageDerStelle(stelle, a.seiten), treffer, erreicht: treffer >= a.ziel };
}

export interface StellenErgebnis {
  geloest: boolean;
  erklaerung: string;
  messung: StellenMessung;
}

export function bewerteStelle(a: StellenDaten, stelle: number): StellenErgebnis | null {
  const m = messeStelle(a, stelle);
  if (!m) return null;
  const stand = `Auf Seite ${stelle} von ${a.seiten} stimmen ${m.treffer} von ${a.faelle} Antworten.`;
  if (m.erreicht) {
    return {
      geloest: true,
      messung: m,
      erklaerung: `${stand} Das Ziel von ${a.ziel} ist erreicht.`,
    };
  }
  return {
    geloest: false,
    messung: m,
    erklaerung:
      m.lage === 'Mitte'
        ? `${stand} Das Ziel von ${a.ziel} ist nicht erreicht. In der Mitte eines langen Kontexts wird ein Beleg oft schlechter genutzt.`
        : `${stand} Das Ziel von ${a.ziel} ist nicht erreicht. Vergleiche mit der anderen Seite des Kontexts.`,
  };
}
