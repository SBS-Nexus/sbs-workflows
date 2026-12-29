/**
 * Rechenkern des Modell-Labors (`ML_MODEL`, Stufe 3).
 *
 * Alles hier ist echte, kleine Rechnung ohne Zufall: Gradientenabstieg an einem
 * Gewicht, eine Kurve nach der Methode der kleinsten Quadrate, eine
 * Wahrheitsmatrix mit Kosten und ein gewichteter Gesamtwert über Gruppen.
 * Server und Browser rechnen mit denselben Funktionen und kommen damit zum
 * selben Ergebnis. Es werden nur Grundrechenarten und `Math.sqrt` benutzt.
 */

// ---------------------------------------------------------------------------
// Zahlen anzeigen
// ---------------------------------------------------------------------------

/** Deutsche Schreibweise mit fester Stellenzahl, ohne Tausenderpunkte. */
export function alsKomma(wert: number, stellen: number): string {
  const text = wert.toFixed(stellen).replace('.', ',');
  return text === `-${(0).toFixed(stellen).replace('.', ',')}` ? text.slice(1) : text;
}

/** Ein eingestellter Wert wie 0.3 oder 1.1, so kurz wie möglich: 0,3 und 1,1. */
export function alsDezimal(wert: number): string {
  return String(wert).replace('.', ',');
}

export function alsProzent(anteil: number): string {
  return `${alsKomma(anteil * 100, 1)} %`;
}

export function alsEuro(betrag: number): string {
  return `${String(Math.round(betrag)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`;
}

/** Ein Fehlerwert, der auch winzig oder riesig noch lesbar bleibt. */
export function alsFehlerwert(wert: number): string {
  if (wert < 0.0001) return 'unter 0,0001';
  if (wert >= 1000) return alsKomma(wert, 0);
  if (wert >= 10) return alsKomma(wert, 1);
  return alsKomma(wert, 4);
}

// ---------------------------------------------------------------------------
// 1. Gradientenabstieg an einem Gewicht
// ---------------------------------------------------------------------------

export interface LernrateAufgabe {
  /** Das Gewicht, bei dem der Fehler am kleinsten ist. */
  ziel: number;
  startGewicht: number;
  schritte: number;
  /** Ab hier gilt das Training als angekommen. */
  grenze: number;
}

export interface Lernschritt {
  schritt: number;
  gewicht: number;
  fehler: number;
}

export type Lernverhalten = 'angekommen' | 'zu-langsam' | 'pendelt' | 'waechst';

export interface LernrateErgebnis {
  verlauf: Lernschritt[];
  verhalten: Lernverhalten;
  geloest: boolean;
  erklaerung: string;
}

/**
 * Fehlermaß f(w) = (w − ziel)². Das Gefälle ist 2 · (w − ziel), jeder Schritt
 * geht um Lernrate mal Gefälle gegen das Gefälle.
 */
export function lernverlauf(aufgabe: LernrateAufgabe, lernrate: number): Lernschritt[] {
  const verlauf: Lernschritt[] = [];
  let gewicht = aufgabe.startGewicht;
  for (let schritt = 0; schritt <= aufgabe.schritte; schritt++) {
    const abstand = gewicht - aufgabe.ziel;
    verlauf.push({ schritt, gewicht, fehler: abstand * abstand });
    gewicht -= lernrate * 2 * abstand;
  }
  return verlauf;
}

export function bewerteLernrate(aufgabe: LernrateAufgabe, lernrate: number): LernrateErgebnis {
  const verlauf = lernverlauf(aufgabe, lernrate);
  const erster = verlauf[0]!;
  const letzter = verlauf[verlauf.length - 1]!;
  const seiteGewechselt = verlauf.some(
    (s, i) =>
      i > 0 && Math.sign(s.gewicht - aufgabe.ziel) !== Math.sign(erster.gewicht - aufgabe.ziel),
  );
  const ende = `Nach ${aufgabe.schritte} Schritten ist der Fehler ${alsFehlerwert(letzter.fehler)}.`;
  if (letzter.fehler < aufgabe.grenze) {
    return {
      verlauf,
      verhalten: 'angekommen',
      geloest: true,
      erklaerung: `${ende} Das Gewicht steht bei ${alsKomma(letzter.gewicht, 3)}, also fast am Ziel.`,
    };
  }
  if (letzter.fehler > erster.fehler) {
    return {
      verlauf,
      verhalten: 'waechst',
      geloest: false,
      erklaerung: `${ende} Jeder Schritt springt über das Ziel hinaus, und zwar immer weiter. Die Lernrate ist zu groß.`,
    };
  }
  if (seiteGewechselt) {
    return {
      verlauf,
      verhalten: 'pendelt',
      geloest: false,
      erklaerung: `${ende} Das Gewicht springt von einer Seite des Ziels auf die andere und kommt nur langsam näher. Die Schritte sind zu weit.`,
    };
  }
  return {
    verlauf,
    verhalten: 'zu-langsam',
    geloest: false,
    erklaerung: `${ende} Die Richtung stimmt, aber die Schritte sind zu kurz. Die Grenze liegt bei ${alsDezimal(aufgabe.grenze)}.`,
  };
}

// ---------------------------------------------------------------------------
// 2. Kurve nach den kleinsten Quadraten
// ---------------------------------------------------------------------------

export interface Punkt {
  x: number;
  y: number;
}

export interface Bereich {
  von: number;
  bis: number;
}

export interface KurvenAufgabe {
  bereich: Bereich;
  grade: readonly number[];
  training: readonly Punkt[];
  validierung: readonly Punkt[];
  test: readonly Punkt[];
}

/** Rechnet x auf −1 bis 1 um, damit hohe Grade rechnerisch stabil bleiben. */
function skaliere(x: number, bereich: Bereich): number {
  const mitte = (bereich.von + bereich.bis) / 2;
  const halbe = (bereich.bis - bereich.von) / 2;
  return (x - mitte) / halbe;
}

/** Löst A · x = b mit Gauß-Elimination und Spaltenpivot. */
function loese(a: number[][], b: number[]): number[] {
  const n = b.length;
  const m = a.map((zeile, i) => [...zeile, b[i]!]);
  for (let spalte = 0; spalte < n; spalte++) {
    let pivot = spalte;
    for (let z = spalte + 1; z < n; z++) {
      if (Math.abs(m[z]![spalte]!) > Math.abs(m[pivot]![spalte]!)) pivot = z;
    }
    [m[spalte], m[pivot]] = [m[pivot]!, m[spalte]!];
    const kopf = m[spalte]![spalte]!;
    if (Math.abs(kopf) < 1e-12) throw new Error('Die Kurve ist nicht eindeutig bestimmbar.');
    for (let z = spalte + 1; z < n; z++) {
      const faktor = m[z]![spalte]! / kopf;
      for (let s = spalte; s <= n; s++) m[z]![s]! -= faktor * m[spalte]![s]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let z = n - 1; z >= 0; z--) {
    let summe = m[z]![n]!;
    for (let s = z + 1; s < n; s++) summe -= m[z]![s]! * x[s]!;
    x[z] = summe / m[z]![z]!;
  }
  return x;
}

/** Koeffizienten der Kurve vom Grad `grad`, bezogen auf das skalierte x. */
export function passeKurve(punkte: readonly Punkt[], grad: number, bereich: Bereich): number[] {
  if (punkte.length <= grad) throw new Error('Zu wenige Punkte für diesen Grad.');
  const n = grad + 1;
  const a = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const b = new Array<number>(n).fill(0);
  for (const p of punkte) {
    const u = skaliere(p.x, bereich);
    const potenzen = [1];
    for (let k = 1; k < 2 * n; k++) potenzen.push(potenzen[k - 1]! * u);
    for (let i = 0; i < n; i++) {
      b[i]! += potenzen[i]! * p.y;
      for (let j = 0; j < n; j++) a[i]![j]! += potenzen[i + j]!;
    }
  }
  return loese(a, b);
}

export function kurvenwert(koeffizienten: readonly number[], x: number, bereich: Bereich): number {
  const u = skaliere(x, bereich);
  let wert = 0;
  for (let k = koeffizienten.length - 1; k >= 0; k--) wert = wert * u + koeffizienten[k]!;
  return wert;
}

/** Wurzel aus dem mittleren Quadrat der Abweichungen: so weit liegt die Kurve typisch daneben. */
export function abweichung(
  koeffizienten: readonly number[],
  punkte: readonly Punkt[],
  bereich: Bereich,
): number {
  let summe = 0;
  for (const p of punkte) {
    const d = kurvenwert(koeffizienten, p.x, bereich) - p.y;
    summe += d * d;
  }
  return Math.sqrt(summe / punkte.length);
}

export interface KurvenMessung {
  grad: number;
  koeffizienten: number[];
  training: number;
  validierung: number;
  test: number;
}

export function messeKurve(aufgabe: KurvenAufgabe, grad: number): KurvenMessung {
  const koeffizienten = passeKurve(aufgabe.training, grad, aufgabe.bereich);
  return {
    grad,
    koeffizienten,
    training: abweichung(koeffizienten, aufgabe.training, aufgabe.bereich),
    validierung: abweichung(koeffizienten, aufgabe.validierung, aufgabe.bereich),
    test: abweichung(koeffizienten, aufgabe.test, aufgabe.bereich),
  };
}

/** Der Grad mit dem kleinsten Validierungsfehler; `null`, wenn zwei gleichauf liegen. */
export function besterGrad(aufgabe: KurvenAufgabe): number | null {
  return eindeutigesMinimum(aufgabe.grade, (g) => messeKurve(aufgabe, g).validierung);
}

export interface KurvenErgebnis {
  messung: KurvenMessung;
  geloest: boolean;
  erklaerung: string;
}

export function bewerteKurve(aufgabe: KurvenAufgabe, grad: number): KurvenErgebnis {
  const messung = messeKurve(aufgabe, grad);
  const bester = besterGrad(aufgabe);
  const werte = `Grad ${grad}: im Training ${alsKomma(messung.training, 1)}, in der Validierung ${alsKomma(messung.validierung, 1)} daneben.`;
  if (bester === grad) {
    return {
      messung,
      geloest: true,
      erklaerung: `${werte} Kein anderer Grad liegt in der Validierung näher. Die einmalige Messung mit den Testdaten ergibt ${alsKomma(messung.test, 1)}.`,
    };
  }
  if (bester !== null && grad > bester) {
    return {
      messung,
      geloest: false,
      erklaerung: `${werte} Die Kurve folgt den Zufällen der Trainingspunkte. Das ist Überanpassung: Bei neuen Tagen liegt sie weiter daneben als nötig.`,
    };
  }
  return {
    messung,
    geloest: false,
    erklaerung: `${werte} Die Kurve ist zu steif und trifft schon die Trainingspunkte schlecht. Das ist Unteranpassung.`,
  };
}

// ---------------------------------------------------------------------------
// 3. Schwelle, Wahrheitsmatrix und Kosten
// ---------------------------------------------------------------------------

export interface Fall {
  id: string;
  wert: number;
  positiv: boolean;
}

export interface SchwellenAufgabe {
  faelle: readonly Fall[];
  schwellen: readonly number[];
  kosten: { fehlalarm: number; uebersehen: number };
}

export interface Wahrheitsmatrix {
  gefunden: number;
  fehlalarm: number;
  uebersehen: number;
  durchgelassen: number;
}

/** Alarm, sobald der Wert die Schwelle erreicht. */
export function wahrheitsmatrix(faelle: readonly Fall[], schwelle: number): Wahrheitsmatrix {
  const m: Wahrheitsmatrix = { gefunden: 0, fehlalarm: 0, uebersehen: 0, durchgelassen: 0 };
  for (const f of faelle) {
    const alarm = f.wert >= schwelle;
    if (alarm && f.positiv) m.gefunden++;
    else if (alarm) m.fehlalarm++;
    else if (f.positiv) m.uebersehen++;
    else m.durchgelassen++;
  }
  return m;
}

export interface SchwellenMessung {
  schwelle: number;
  matrix: Wahrheitsmatrix;
  /** Anteil der echten Fälle, die gefunden werden. */
  trefferquote: number;
  /** Anteil der Alarme, die stimmen; `null` ohne Alarm. */
  praezision: number | null;
  genauigkeit: number;
  kosten: number;
}

export function messeSchwelle(aufgabe: SchwellenAufgabe, schwelle: number): SchwellenMessung {
  const matrix = wahrheitsmatrix(aufgabe.faelle, schwelle);
  const positiv = matrix.gefunden + matrix.uebersehen;
  const alarme = matrix.gefunden + matrix.fehlalarm;
  return {
    schwelle,
    matrix,
    trefferquote: positiv === 0 ? 0 : matrix.gefunden / positiv,
    praezision: alarme === 0 ? null : matrix.gefunden / alarme,
    genauigkeit: (matrix.gefunden + matrix.durchgelassen) / aufgabe.faelle.length,
    kosten:
      matrix.fehlalarm * aufgabe.kosten.fehlalarm + matrix.uebersehen * aufgabe.kosten.uebersehen,
  };
}

/** Die Schwelle mit den kleinsten Kosten; `null`, wenn zwei gleichauf liegen. */
export function guenstigsteSchwelle(aufgabe: SchwellenAufgabe): number | null {
  return eindeutigesMinimum(aufgabe.schwellen, (s) => messeSchwelle(aufgabe, s).kosten);
}

/** Die Schwelle mit der höchsten Genauigkeit; `null`, wenn zwei gleichauf liegen. */
export function genauesteSchwelle(aufgabe: SchwellenAufgabe): number | null {
  return eindeutigesMinimum(aufgabe.schwellen, (s) => -messeSchwelle(aufgabe, s).genauigkeit);
}

export interface SchwellenErgebnis {
  messung: SchwellenMessung;
  geloest: boolean;
  erklaerung: string;
}

export function bewerteSchwelle(aufgabe: SchwellenAufgabe, schwelle: number): SchwellenErgebnis {
  const messung = messeSchwelle(aufgabe, schwelle);
  const beste = guenstigsteSchwelle(aufgabe);
  const { matrix } = messung;
  const werte = `Bei ${alsDezimal(schwelle)}: ${matrix.uebersehen} übersehen, ${matrix.fehlalarm} Fehlalarme, zusammen ${alsEuro(messung.kosten)}.`;
  if (beste === schwelle) {
    return {
      messung,
      geloest: true,
      erklaerung: `${werte} Keine andere Schwelle kostet weniger.`,
    };
  }
  if (beste !== null && schwelle > beste) {
    return {
      messung,
      geloest: false,
      erklaerung: `${werte} Es geht günstiger. Ein übersehener Fall kostet so viel wie ${alsKomma(aufgabe.kosten.uebersehen / aufgabe.kosten.fehlalarm, 0)} Fehlalarme.`,
    };
  }
  return {
    messung,
    geloest: false,
    erklaerung: `${werte} Es geht günstiger. Hier schlagen so viele Fehlalarme zu Buche, dass sie mehr kosten, als die zusätzlich gefundenen Fälle sparen.`,
  };
}

// ---------------------------------------------------------------------------
// 4. Trainingsdaten und Gruppen
// ---------------------------------------------------------------------------

export interface Gruppe {
  id: string;
  name: string;
  /** Anteil an allen Fällen im Betrieb, zusammen 1. */
  anteil: number;
}

export interface DatenOption {
  id: string;
  /** Fehleranteil je Gruppe, 0 bis 1. */
  fehler: Record<string, number>;
}

export interface DatenAufgabe {
  gruppen: readonly Gruppe[];
  hoechstfehler: number;
  optionen: readonly DatenOption[];
}

export interface DatenMessung {
  jeGruppe: { id: string; name: string; fehler: number; ok: boolean }[];
  gesamt: number;
}

export function messeDaten(aufgabe: DatenAufgabe, optionId: string): DatenMessung | null {
  const option = aufgabe.optionen.find((o) => o.id === optionId);
  if (!option) return null;
  const jeGruppe = aufgabe.gruppen.map((g) => {
    const fehler = option.fehler[g.id] ?? 1;
    return { id: g.id, name: g.name, fehler, ok: fehler <= aufgabe.hoechstfehler };
  });
  const gesamt = aufgabe.gruppen.reduce((s, g) => s + g.anteil * (option.fehler[g.id] ?? 1), 0);
  return { jeGruppe, gesamt };
}

export interface DatenErgebnis {
  messung: DatenMessung;
  geloest: boolean;
  erklaerung: string;
}

export function bewerteDaten(aufgabe: DatenAufgabe, optionId: string): DatenErgebnis | null {
  const messung = messeDaten(aufgabe, optionId);
  if (!messung) return null;
  const zuHoch = messung.jeGruppe.filter((g) => !g.ok);
  const gesamt = `Zusammen liegt das Modell bei ${alsProzent(messung.gesamt)} Fehlern.`;
  if (zuHoch.length === 0) {
    return {
      messung,
      geloest: true,
      erklaerung: `${gesamt} Jede Gruppe bleibt bei höchstens ${alsProzent(aufgabe.hoechstfehler)}.`,
    };
  }
  const namen = zuHoch.map((g) => `${g.name} ${alsProzent(g.fehler)}`).join(', ');
  const verdeckt =
    messung.gesamt <= aufgabe.hoechstfehler
      ? ' Der Gesamtwert sieht gut aus und verdeckt genau das.'
      : '';
  return {
    messung,
    geloest: false,
    erklaerung: `${gesamt} Über der Grenze von ${alsProzent(aufgabe.hoechstfehler)}: ${namen}.${verdeckt}`,
  };
}

// ---------------------------------------------------------------------------

function eindeutigesMinimum<T>(werte: readonly T[], mass: (wert: T) => number): T | null {
  let bester: T | null = null;
  let kleinster = Infinity;
  let gleichauf = false;
  for (const wert of werte) {
    const m = mass(wert);
    if (m < kleinster - 1e-9) {
      kleinster = m;
      bester = wert;
      gleichauf = false;
    } else if (Math.abs(m - kleinster) <= 1e-9) {
      gleichauf = true;
    }
  }
  return gleichauf ? null : bester;
}
