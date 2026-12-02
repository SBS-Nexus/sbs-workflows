/**
 * E5.3 — Regeln der Lernpläne (docs/E5-PLAN.md, Entscheidung 6).
 *
 * Ein Eintrag gibt einen Pfad vor, ein Ziel in abgeschlossenen Lektionen
 * (oder alle) und optional einen Tag, bis zu dem es erreicht sein soll. Ob es
 * erreicht ist, rechnet der Hub aus dem Stand, den die Pfade ohnehin geprüft
 * herausgeben. Reine Logik ohne Datenbank und ohne Netz.
 *
 * E5.7: Statt einer Lektionszahl kann ein Eintrag ein Modul des Pfads
 * vorgeben – Ziel sind dann alle Lektionen dieses Moduls.
 */

export const PFADE = ['python', 'sql', 'ai'] as const;
export type Pfad = (typeof PFADE)[number];

export const PFAD_NAME: Readonly<Record<Pfad, string>> = {
  python: 'PythonPfad',
  sql: 'SQLPfad',
  ai: 'AIPfad',
};

export const ZIEL_MAX = 1000;
export const EINTRAEGE_MAX = 30;

/** Ein Modul, wie es im Lernplan steht: Kennung und Titel beim Anlegen. */
export type PlanModul = { slug: string; titel: string };

/** Ein Modul aus dem Katalog eines Pfads (Team-Quelle, Version 2). */
export type KatalogEintrag = { slug: string; titel: string; lektionen: number };

/**
 * Ziel: Anzahl abgeschlossener Lektionen, `null` = alle Lektionen des Pfads –
 * oder, mit `modul`, alle Lektionen dieses Moduls (`ziel` ist dann `null`).
 */
export type Eintrag = { pfad: Pfad; ziel: number | null; faellig: string | null; modul: PlanModul | null };

export type EintragsStatus = 'erreicht' | 'offen' | 'ueberfaellig' | 'nicht-begonnen';

export const STATUS_TEXT: Readonly<Record<EintragsStatus, string>> = {
  erreicht: 'erreicht',
  offen: 'offen',
  ueberfaellig: 'überfällig',
  'nicht-begonnen': 'noch nicht begonnen',
};

const TAG = /^(\d{4})-(\d{2})-(\d{2})$/;

const BERLIN = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Heutiger Kalendertag in Deutschland, als `YYYY-MM-DD`. */
export function heuteTag(jetzt: Date): string {
  return BERLIN.format(jetzt);
}

function istTag(text: string): boolean {
  const m = TAG.exec(text);
  if (!m) return false;
  const datum = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(datum.getTime()) && datum.toISOString().slice(0, 10) === text;
}

/**
 * Eingabe eines Eintrags aus einem Formular prüfen. Mit Modul braucht es den
 * Katalog des Pfads (`null`, wenn er gerade nicht abrufbar ist); die Kennung
 * muss darin stehen, der Titel kommt aus dem Katalog, nicht aus dem Formular.
 */
export function pruefeEintrag(
  eingabe: { pfad: unknown; ziel: unknown; alle: unknown; faellig: unknown; modul?: unknown },
  jetzt: Date,
  katalog: readonly KatalogEintrag[] | null = null,
): { ok: true; eintrag: Eintrag } | { ok: false; grund: string } {
  const pfad = PFADE.find((p) => p === eingabe.pfad);
  if (!pfad) return { ok: false, grund: 'Bitte wähle einen Pfad.' };

  let modul: PlanModul | null = null;
  const modulWahl = typeof eingabe.modul === 'string' ? eingabe.modul.trim() : '';
  if (modulWahl !== '') {
    if (!katalog) {
      return {
        ok: false,
        grund: `Die Module von ${PFAD_NAME[pfad]} sind gerade nicht abrufbar. Versuche es gleich noch einmal oder wähle den ganzen Pfad.`,
      };
    }
    const gefunden = katalog.find((m) => m.slug === modulWahl);
    if (!gefunden) return { ok: false, grund: `Dieses Modul gibt es in ${PFAD_NAME[pfad]} nicht (mehr).` };
    modul = { slug: gefunden.slug, titel: gefunden.titel };
  }

  let ziel: number | null;
  if (modul || eingabe.alle === 'on' || eingabe.alle === true) {
    ziel = null;
  } else {
    const zahl = Number(eingabe.ziel);
    if (!Number.isInteger(zahl) || zahl < 1 || zahl > ZIEL_MAX) {
      return { ok: false, grund: `Das Ziel ist eine Zahl von 1 bis ${ZIEL_MAX} Lektionen – oder „alle Lektionen“.` };
    }
    ziel = zahl;
  }

  let faellig: string | null = null;
  if (typeof eingabe.faellig === 'string' && eingabe.faellig.trim() !== '') {
    const tag = eingabe.faellig.trim();
    if (!istTag(tag)) return { ok: false, grund: 'Das Datum ist ungültig.' };
    const heute = heuteTag(jetzt);
    if (tag < heute) return { ok: false, grund: 'Die Fälligkeit liegt in der Vergangenheit.' };
    if (Number(tag.slice(0, 4)) > Number(heute.slice(0, 4)) + 5) {
      return { ok: false, grund: 'Die Fälligkeit liegt mehr als fünf Jahre in der Zukunft.' };
    }
    faellig = tag;
  }
  return { ok: true, eintrag: { pfad, ziel, faellig, modul } };
}

/**
 * Status eines Eintrags für eine Person. `stand` ist `null`, wenn der Pfad
 * die Person nicht kennt. Überfällig erst am Tag nach der Fälligkeit.
 */
export function eintragsStatus(
  eintrag: Pick<Eintrag, 'ziel' | 'faellig'>,
  stand: { abgeschlossen: number; gesamt: number } | null,
  heute: string,
): EintragsStatus {
  const vorbei = eintrag.faellig !== null && heute > eintrag.faellig;
  if (stand) {
    const ziel = eintrag.ziel ?? stand.gesamt;
    if (ziel > 0 && stand.abgeschlossen >= ziel) return 'erreicht';
  }
  if (vorbei) return 'ueberfaellig';
  return stand ? 'offen' : 'nicht-begonnen';
}

/** „10 Lektionen“ oder „alle Lektionen“. */
export function zielText(ziel: number | null): string {
  if (ziel === null) return 'alle Lektionen';
  return ziel === 1 ? '1 Lektion' : `${ziel} Lektionen`;
}

/** Ziel eines Eintrags in Worten: „Modul „…““, „10 Lektionen“ oder „alle Lektionen“. */
export function eintragsZielText(eintrag: Pick<Eintrag, 'ziel' | 'modul'>): string {
  return eintrag.modul ? `Modul „${eintrag.modul.titel}“` : zielText(eintrag.ziel);
}

/**
 * Stand einer Person für einen Eintrag: beim Modulziel der Stand dieses
 * Moduls, sonst der des ganzen Pfads. `null`, wenn er sich nicht bestimmen
 * lässt (Pfad kennt die Person nicht, liefert keine Module oder das Modul
 * gibt es dort nicht mehr).
 */
export function standFuerEintrag(
  eintrag: Pick<Eintrag, 'modul'>,
  quelle: {
    lektionen: { abgeschlossen: number; gesamt: number };
    module?: ReadonlyArray<{ slug: string; abgeschlossen: number; gesamt: number }>;
  } | null,
): { abgeschlossen: number; gesamt: number } | null {
  if (!quelle) return null;
  if (!eintrag.modul) return quelle.lektionen;
  const m = quelle.module?.find((x) => x.slug === eintrag.modul!.slug);
  return m ? { abgeschlossen: m.abgeschlossen, gesamt: m.gesamt } : null;
}
