import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEHRPLAN, UEBUNGSDATEN } from '@/content';
import { vergleicheResultsets } from '@/domain/sql/resultset';
import { type SqlMotor, STANDARDGRENZEN } from '@/domain/sql/runner';
import { erstelleMssqlMotor } from '../../runner/mssql-motor';
import { PROJEKT_LOESUNGEN } from './projekt-loesungen';

/**
 * Jedes Projekt ist lösbar, und die Zahlen in seinem Auftrag stimmen.
 *
 * Ein Projekt wird nicht automatisch bewertet. Umso mehr muss der Text halten,
 * was er verspricht: „genau die acht abgeschlossenen Aufträge" ist nur dann ein
 * brauchbares Kriterium, wenn es wirklich acht sind. Dieser Test rechnet auf
 * einem echten SQL Server nach.
 *
 * Ohne Zugangsdaten übersprungen, nicht bestanden – siehe
 * motor.integration.test.ts.
 */
const host = process.env.SQL_SERVER_HOST;
const passwort = process.env.SQL_SERVER_SA_PASSWORD;
const vorhanden = Boolean(host && passwort);

const SANDBOX = 'sbx_projekte_handwerk';

const beschreibe = vorhanden ? describe : describe.skip;

beschreibe('Projekte gegen SQL Server', () => {
  let motor: SqlMotor;

  beforeAll(() => {
    const handwerk = UEBUNGSDATEN.find((datensatz) => datensatz.slug === 'handwerk');
    if (!handwerk) throw new Error('Übungsdatensatz handwerk fehlt.');
    motor = erstelleMssqlMotor({
      host: host as string,
      port: Number(process.env.SQL_SERVER_PORT ?? 1433),
      verwaltung: { benutzer: 'sa', passwort: passwort as string },
      verschluesseln: true,
      zertifikatNichtPruefen: true,
      ladeSchemaSkript: async () => handwerk.skript,
    });
  });

  afterAll(async () => {
    await motor.setzeSandboxZurueck(SANDBOX).catch(() => undefined);
  }, 120_000);

  it.each(LEHRPLAN.projekte.map((projekt) => projekt.slug))(
    '%s ist lösbar',
    async (slug) => {
      const loesung = PROJEKT_LOESUNGEN[slug];
      if (!loesung) throw new Error(`Für ${slug} fehlt eine Lösung.`);
      // Jedes Projekt beginnt mit frischen Tabellen: Eines legt an, was ein anderes nicht kennt.
      await motor.setzeSandboxZurueck(SANDBOX);

      const fuehreAus = (sql: string, nummer: number) =>
        motor.fuehreAus(
          {
            sandboxId: SANDBOX,
            ausfuehrungId: `${slug}-${nummer}`,
            sql,
            erlaubteKlassen: ['SELECT', 'DML', 'DDL'],
          },
          STANDARDGRENZEN,
        );

      let lauf = 0;
      for (const sql of loesung.aufbau ?? []) await fuehreAus(sql, (lauf += 1));
      for (const { sql, nummer } of loesung.abgelehnt ?? []) {
        await expect(fuehreAus(sql, (lauf += 1)), sql).rejects.toMatchObject({ nummer });
      }

      const roh = await fuehreAus(loesung.abfrage, (lauf += 1));
      expect(roh.resultset, 'die Lösung liefert ein Ergebnis').toBeDefined();
      const vergleich = vergleicheResultsets(loesung.erwartet, roh.resultset!, {
        reihenfolgeZaehlt: true,
      });
      expect(vergleich.abweichungen.map((a) => a.beschreibung)).toEqual([]);
      expect(vergleich.stimmtUeberein).toBe(true);
    },
    120_000,
  );
});
