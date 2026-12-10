import 'server-only';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import { protokoll } from '../konto/protokoll.ts';
import { planeStuendlich } from '../konto/vermerk-zeitplan.ts';
import { datenbank } from './datenbank.ts';

/**
 * Frist für das Prüfprotokoll der Organisationen (`audit_entries`).
 *
 * Das Protokoll hält fest, wer wann was verwaltet hat: mit dem Namen der
 * handelnden Person und oft dem einer betroffenen (Einladung an eine Adresse,
 * Rollenwechsel, Entfernen). Es soll Verwaltung nachvollziehbar machen, nicht
 * Personen auf Dauer verzeichnen. Darum bleibt ein Eintrag 365 Tage und fällt
 * dann weg, auch wenn die Organisation weiterbesteht. Ein Jahr deckt einen
 * Jahresabschluss und eine jährliche Prüfung ab und entspricht der Frist des
 * Prüfprotokolls in AIPfad (`AUDIT_RETENTION_DAYS=365`). Vorher endet ein
 * Eintrag nur mit seiner Organisation (Kaskade).
 *
 * Gelöscht wird allein nach Alter, nie nach Inhalt und nie ein einzelner
 * Eintrag. Die Frist steht fest im Code, weil sie so in den
 * Datenschutzhinweisen, in der AVV und auf der Organisationsseite steht; der
 * Integrationstest hält sie bei 365 Tagen. Eine Umgebungsvariable gibt es
 * absichtlich nicht: Eine falsch gesetzte Zahl wäre gültig und löschte Belege.
 *
 * Gelaufen wird stündlich im Server wie beim Löschen der Sperrvermerke
 * (`../konto/vermerk-zeitplan.ts`); mehrere Instanzen stören nicht, Löschen
 * ist idempotent. Gestartet aus `register()` in `src/instrumentation.ts`.
 */
export const PROTOKOLL_BLEIBT_TAGE = 365;

const TAG_MS = 24 * 60 * 60 * 1000;

/** Einträge, die vor diesem Zeitpunkt entstanden, sind abgelaufen. */
export function protokollGrenze(jetzt: Date): Date {
  return new Date(jetzt.getTime() - PROTOKOLL_BLEIBT_TAGE * TAG_MS);
}

/** Löscht alle abgelaufenen Einträge aller Organisationen. */
export function abgelaufeneProtokolleintraegeLoeschen(db: PrismaClient, jetzt: Date = new Date()) {
  return db.auditEntry.deleteMany({ where: { createdAt: { lt: protokollGrenze(jetzt) } } });
}

declare global {
  var lernpfadeProtokollLauf: (() => void) | undefined;
}

/**
 * Ein Lauf: löscht abgelaufene Einträge und protokolliert die Anzahl, ohne
 * Organisation und ohne Person. Ein Fehler landet nur im Protokoll; der
 * Prozess läuft weiter, der nächste Lauf versucht es wieder.
 */
export function protokollLauf(db: PrismaClient, jetzt: () => Date = () => new Date()) {
  return async (): Promise<void> => {
    try {
      const { count } = await abgelaufeneProtokolleintraegeLoeschen(db, jetzt());
      protokoll('organisation', 'info', 'Abgelaufene Einträge im Prüfprotokoll gelöscht', { anzahl: count });
    } catch (fehler) {
      protokoll('organisation', 'error', 'Prüfprotokoll nicht aufgeräumt', {
        errorType: fehler instanceof Error ? fehler.name : 'unbekannt',
      });
    }
  };
}

/** Startet das Aufräumen einmal je Prozess, nur mit Datenbank. */
export function starteProtokollLauf(): void {
  if (globalThis.lernpfadeProtokollLauf) return;
  const db = datenbank();
  if (!db) return;
  globalThis.lernpfadeProtokollLauf = planeStuendlich(protokollLauf(db));
}
