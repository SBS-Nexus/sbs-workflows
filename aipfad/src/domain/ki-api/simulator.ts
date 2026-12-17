/**
 * Simulator einer erfundenen KI-API für das KI-API-Labor (Stufe 7).
 *
 * Reine Rechnung: gleiche Eingabe, gleiches Ergebnis. Es antwortet KEIN
 * Sprachmodell, es gibt keinen Netzwerkaufruf und keinen Schlüssel. Texte,
 * Tokenzahlen, Modelle und Preise sind vorgegeben und erfunden. Nachgebildet
 * ist nur, was mehrere Anbieter übereinstimmend dokumentieren: Jede Anfrage
 * bringt ihren Verlauf mit, Eingabe und Ausgabe werden getrennt berechnet, und
 * eine Antwort an der Obergrenze kommt trotzdem mit 200 (docs/QUELLEN.md).
 */

/** `.example` ist für Beispiele reserviert (RFC 2606) und nie erreichbar. */
export const KI_API_ADRESSE = 'https://api.sprachmodell.example/v1/antworten';

export const ROLLEN = ['system', 'user', 'assistant'] as const;
export type Rolle = (typeof ROLLEN)[number];

export interface Modell {
  /** Kennung, wie sie im Feld `model` steht. */
  id: string;
  name: string;
  /** Euro je eine Million Token. */
  preisEingabe: number;
  preisAusgabe: number;
}

export interface Baustein {
  id: string;
  rolle: Rolle;
  /** Kurze Bezeichnung für die Auswahl. */
  titel: string;
  /** Inhalt der Nachricht; lange Dokumente stehen gekürzt da. */
  text: string;
  token: number;
  /** Gehört zu jeder Anfrage dieser Aufgabe und lässt sich nicht abwählen. */
  fest: boolean;
}

export interface Modellantwort {
  text: string;
  token: number;
}

/** Mindestens einer der Bausteine muss dabei sein, sonst kommt `antwort`. */
export interface Bedarf {
  einerVon: readonly string[];
  antwort: Modellantwort;
  hinweis: string;
}

export interface Lage {
  bausteine: readonly Baustein[];
  bedarf: readonly Bedarf[];
  antwort: Modellantwort;
  /** Modelle, die an der Aufgabe scheitern, obwohl alles Nötige dabei ist. */
  zuSchwach: readonly { modell: string; antwort: Modellantwort; hinweis: string }[];
  /** Höchstkosten in Euro je 1.000 Anfragen; ohne Angabe zählt nur die Antwort. */
  budget?: number | undefined;
}

export interface KiAnfrage {
  modell: string;
  /** Obergrenze der Antwort in Token. */
  maxToken: number;
  /** Kennungen der mitgeschickten, abwählbaren Bausteine. */
  mitgeschickt: readonly string[];
}

export type Stoppgrund = 'end' | 'max_tokens';

export interface KiErgebnis {
  text: string;
  stoppgrund: Stoppgrund;
  eingabeToken: number;
  ausgabeToken: number;
  /** Euro je 1.000 gleiche Anfragen. */
  kostenJeTausend: number;
  geloest: boolean;
  /** Was die Antwort bedeutet und woran es noch liegt. */
  erklaerung: string;
}

/** Die Nachrichten der Anfrage in der Reihenfolge des Gesprächs. */
export function nachrichten(lage: Pick<Lage, 'bausteine'>, anfrage: KiAnfrage): Baustein[] {
  return lage.bausteine.filter((b) => b.fest || anfrage.mitgeschickt.includes(b.id));
}

export function summeToken(bausteine: readonly Baustein[]): number {
  return bausteine.reduce((summe, b) => summe + b.token, 0);
}

/**
 * Euro je 1.000 Anfragen: Token mal Preis je Million mal 1.000. Auf ganze
 * Cent gerundet, damit Anzeige und Vergleich mit dem Budget übereinstimmen.
 */
export function kostenJeTausend(modell: Modell, eingabe: number, ausgabe: number): number {
  const euro = (eingabe * modell.preisEingabe + ausgabe * modell.preisAusgabe) / 1000;
  return Math.round(euro * 100) / 100;
}

export function alsEuro(betrag: number): string {
  return `${betrag.toFixed(2).replace('.', ',')} €`;
}

export function alsZahl(wert: number): string {
  return String(wert).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Schneidet wie eine Obergrenze: anteilig, am letzten ganzen Wort. */
function abschneiden(antwort: Modellantwort, maxToken: number): string {
  const zeichen = Math.floor((antwort.text.length * maxToken) / antwort.token);
  const teil = antwort.text.slice(0, zeichen);
  const ende = teil.lastIndexOf(' ');
  return (ende > 0 ? teil.slice(0, ende) : teil).trimEnd();
}

/** `null`, wenn es das Modell in diesem Labor nicht gibt. */
export function frage(
  modelle: readonly Modell[],
  lage: Lage,
  anfrage: KiAnfrage,
): KiErgebnis | null {
  const modell = modelle.find((m) => m.id === anfrage.modell);
  if (!modell) return null;

  const dabei = nachrichten(lage, anfrage);
  const fehlt = lage.bedarf.find((b) => !dabei.some((n) => b.einerVon.includes(n.id)));
  const schwach = fehlt ? undefined : lage.zuSchwach.find((z) => z.modell === modell.id);
  const antwort = fehlt?.antwort ?? schwach?.antwort ?? lage.antwort;

  const abgeschnitten = antwort.token > anfrage.maxToken;
  const eingabeToken = summeToken(dabei);
  const ausgabeToken = abgeschnitten ? anfrage.maxToken : antwort.token;
  const kosten = kostenJeTausend(modell, eingabeToken, ausgabeToken);
  const zuTeuer = lage.budget !== undefined && kosten > lage.budget;

  return {
    text: abgeschnitten ? abschneiden(antwort, anfrage.maxToken) : antwort.text,
    stoppgrund: abgeschnitten ? 'max_tokens' : 'end',
    eingabeToken,
    ausgabeToken,
    kostenJeTausend: kosten,
    geloest: !fehlt && !schwach && !abgeschnitten && !zuTeuer,
    erklaerung: abgeschnitten
      ? `Der Status ist 200, aber der Stoppgrund lautet max_tokens: Nach ${alsZahl(anfrage.maxToken)} Token war Schluss, die Antwort ist nicht vollständig.`
      : fehlt
        ? fehlt.hinweis
        : schwach
          ? schwach.hinweis
          : zuTeuer
            ? `Die Antwort stimmt, kostet aber ${alsEuro(kosten)} je 1.000 Anfragen. Erlaubt sind ${alsEuro(lage.budget ?? 0)}.`
            : 'Die Antwort ist vollständig und stimmt.',
  };
}

/** Die Anfrage als HTTP-Text. Der Schlüssel ist ein Beispielwert. */
export function kiAnfrageAlsText(lage: Pick<Lage, 'bausteine'>, anfrage: KiAnfrage): string {
  const body = {
    model: anfrage.modell,
    max_tokens: anfrage.maxToken,
    messages: nachrichten(lage, anfrage).map((n) => ({ role: n.rolle, content: n.text })),
  };
  const adresse = new URL(KI_API_ADRESSE);
  return [
    `POST ${adresse.pathname} HTTP/1.1`,
    `Host: ${adresse.host}`,
    'Authorization: Bearer beispiel-schluessel',
    'Content-Type: application/json',
    '',
    JSON.stringify(body, null, 2),
  ].join('\n');
}

export function kiAntwortAlsText(modell: string, ergebnis: KiErgebnis): string {
  const body = {
    model: modell,
    content: ergebnis.text,
    stop_reason: ergebnis.stoppgrund,
    usage: {
      input_tokens: ergebnis.eingabeToken,
      output_tokens: ergebnis.ausgabeToken,
    },
  };
  return [
    'HTTP/1.1 200 OK',
    'Content-Type: application/json',
    '',
    JSON.stringify(body, null, 2),
  ].join('\n');
}
