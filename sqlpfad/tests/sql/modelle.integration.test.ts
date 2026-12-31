import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { UEBUNGSDATEN } from '@/content';
import {
  ABFRAGE_ZEILEN,
  BETRAEGE,
  ERGEBNIS_B,
  JOIN_KUNDEN,
  KALENDERTAGE,
  MENGEN_OPERATIONEN,
  STADT_BEDINGUNGEN,
  STAEDTE,
  TRANSAKTION_START,
  ZUTEILUNG_NACHHER,
  antwort,
  datumsabstand,
  ergebnisA,
  fensterSumme,
  fuehreAus as fuehreImModellAus,
  kombiniere,
  verbinde,
  zwischenstand,
  type Anweisung,
  type Fensterart,
  type JoinArt,
} from '@/domain/lektion/modelle';
import { vergleicheResultsets, type Resultset } from '@/domain/sql/resultset';
import { type SqlMotor, STANDARDGRENZEN } from '@/domain/sql/runner';
import { erstelleMssqlMotor } from '../../runner/mssql-motor';

/**
 * Die kleinen Modelle behaupten nichts, was SQL Server anders sieht.
 *
 * Ein Modell rechnet im Browser und fragt keinen Server. Dieser Test stellt
 * jeden Regler einmal auf jeden Wert und vergleicht mit dem echten Ergebnis.
 *
 * Ohne Zugangsdaten übersprungen, nicht bestanden – siehe
 * motor.integration.test.ts.
 */
const host = process.env.SQL_SERVER_HOST;
const passwort = process.env.SQL_SERVER_SA_PASSWORD;
const vorhanden = Boolean(host && passwort);

const SANDBOX = 'sbx_modelle_handwerk';

const beschreibe = vorhanden ? describe : describe.skip;

const text = (wert: string): string => `N'${wert.replaceAll("'", "''")}'`;

beschreibe('Kleine Modelle gegen SQL Server', () => {
  let motor: SqlMotor;
  let lauf = 0;

  beforeAll(async () => {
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
    await motor.setzeSandboxZurueck(SANDBOX);
  }, 120_000);

  afterAll(async () => {
    await motor.setzeSandboxZurueck(SANDBOX).catch(() => undefined);
  }, 120_000);

  const fuehreAus = (sql: string) =>
    motor.fuehreAus(
      {
        sandboxId: SANDBOX,
        ausfuehrungId: `modell-${(lauf += 1)}`,
        sql,
        erlaubteKlassen: ['SELECT', 'DML', 'TRANSAKTION'],
      },
      STANDARDGRENZEN,
    );

  async function erwarte(
    sql: string,
    spalten: Resultset['spalten'],
    zeilen: Resultset['zeilen'],
    reihenfolgeZaehlt = true,
  ): Promise<void> {
    const roh = await fuehreAus(sql);
    expect(roh.resultset, sql).toBeDefined();
    const vergleich = vergleicheResultsets({ spalten, zeilen }, roh.resultset!, {
      reihenfolgeZaehlt,
    });
    expect(
      vergleich.abweichungen.map((a) => a.beschreibung),
      sql,
    ).toEqual([]);
    expect(vergleich.stimmtUeberein, sql).toBe(true);
  }

  it('Drei Antworten: jede Bedingung an jeder Zeile', async () => {
    for (const bedingung of STADT_BEDINGUNGEN) {
      await erwarte(
        `SELECT Name, Stadt, CASE WHEN ${bedingung} THEN 'wahr' WHEN NOT (${bedingung}) ` +
          `THEN 'falsch' ELSE 'unbekannt' END AS Antwort FROM Kunden ` +
          `WHERE Name IN (${STAEDTE.map((zeile) => text(zeile.name)).join(', ')}) ORDER BY KundeId`,
        ['Name', 'Stadt', 'Antwort'],
        STAEDTE.map(({ name, stadt }) => [name, stadt, antwort(bedingung, stadt)]),
      );
    }
  });

  it('Reihenfolge: jeder Zwischenstand und die ganze Abfrage', async () => {
    const abfragen = [
      'SELECT Name, Stundensatz FROM Mitarbeitende',
      'SELECT Name, Stundensatz FROM Mitarbeitende WHERE Stundensatz > 65',
      'SELECT Name, Stundensatz * 8 AS Tagessatz FROM Mitarbeitende WHERE Stundensatz > 65',
      ABFRAGE_ZEILEN.map((zeile) => zeile.code).join('\n'),
    ];
    for (const [i, sql] of abfragen.entries()) {
      const { spalten, zeilen } = zwischenstand(i + 1);
      // Erst mit ORDER BY steht die Reihenfolge fest.
      await erwarte(
        sql,
        [...spalten],
        zeilen.map((zeile) => [...zeile]),
        i === 3,
      );
    }
  });

  it('JOIN: alle drei Arten', async () => {
    const wer = `k.KundeId IN (${JOIN_KUNDEN.map((kunde) => kunde.id).join(', ')})`;
    const arten: Record<JoinArt, { join: string; dazu: string }> = {
      'INNER JOIN': { join: 'INNER JOIN', dazu: '' },
      'LEFT JOIN': { join: 'LEFT JOIN', dazu: '' },
      'LEFT JOIN + IS NULL': { join: 'LEFT JOIN', dazu: ' AND a.AuftragId IS NULL' },
    };
    for (const [art, { join, dazu }] of Object.entries(arten)) {
      await erwarte(
        `SELECT k.Name, a.Bezeichnung FROM Kunden AS k ${join} Auftraege AS a ` +
          `ON a.KundeId = k.KundeId WHERE ${wer}${dazu} ORDER BY k.KundeId, a.AuftragId`,
        ['Name', 'Bezeichnung'],
        verbinde(art as JoinArt).map((zeile) => [zeile.name, zeile.auftrag]),
      );
    }
  });

  it('Transaktion: jede Folge, die ohne offene Klammer endet', async () => {
    const sql: Record<Anweisung, string> = {
      BEGIN: 'BEGIN TRANSACTION',
      UPDATE: 'UPDATE Auftraege SET MitarbeiterId = 2 WHERE AuftragId = 5',
      COMMIT: 'COMMIT TRANSACTION',
      ROLLBACK: 'ROLLBACK TRANSACTION',
    };
    const folgen: Anweisung[][] = [
      ['UPDATE'],
      ['BEGIN', 'COMMIT'],
      ['BEGIN', 'ROLLBACK'],
      ['BEGIN', 'UPDATE', 'COMMIT'],
      ['BEGIN', 'UPDATE', 'ROLLBACK'],
      ['UPDATE', 'BEGIN', 'ROLLBACK'],
    ];
    for (const folge of folgen) {
      await motor.setzeSandboxZurueck(SANDBOX);
      const ende = folge.reduce(fuehreImModellAus, TRANSAKTION_START);
      await erwarte(
        [
          ...folge.map((anweisung) => sql[anweisung]),
          'SELECT m.Name FROM Auftraege AS a INNER JOIN Mitarbeitende AS m ' +
            'ON m.MitarbeiterId = a.MitarbeiterId WHERE a.AuftragId = 5',
        ].join(';\n'),
        ['Name'],
        [[ende.gespeichert]],
      );
    }
    expect(ZUTEILUNG_NACHHER).toBe('Tobias Renner');
    await motor.setzeSandboxZurueck(SANDBOX);
  }, 120_000);

  it('Kalender: jeder Anfang mit jedem Ende', async () => {
    const paare = KALENDERTAGE.flatMap((anfang) => KALENDERTAGE.map((ende) => ({ anfang, ende })));
    await erwarte(
      'SELECT v.Nr, DATEDIFF(day, v.Anfang, v.Ende) AS Tage, ' +
        'DATEDIFF(month, v.Anfang, v.Ende) AS Monate, DATEDIFF(year, v.Anfang, v.Ende) AS Jahre ' +
        `FROM (VALUES ${paare
          .map((p, i) => `(${i}, CAST('${p.anfang}' AS date), CAST('${p.ende}' AS date))`)
          .join(', ')}) AS v(Nr, Anfang, Ende) ORDER BY v.Nr`,
      ['Nr', 'Tage', 'Monate', 'Jahre'],
      paare.map(({ anfang, ende }, i) => {
        const { tage, monate, jahre } = datumsabstand(anfang, ende);
        return [i, tage, monate, jahre];
      }),
    );
  });

  it('Mengen: jede Operation mit jeder Anzahl', async () => {
    const teil = (zeilen: readonly string[]): string =>
      `SELECT Bezeichnung FROM (VALUES ${zeilen
        .map((zeile) => `(${text(zeile)})`)
        .join(', ')}) AS t(Bezeichnung)`;
    for (const operation of MENGEN_OPERATIONEN) {
      for (const wieOft of [1, 2, 3]) {
        await erwarte(
          `${teil(ergebnisA(wieOft))} ${operation} ${teil(ERGEBNIS_B)}`,
          ['Bezeichnung'],
          kombiniere(operation, wieOft).map((zeile) => [zeile]),
          false,
        );
      }
    }
  });

  it('Mengen: A und B sind wirklich die Positionen von Auftrag 1 und 10', async () => {
    for (const [auftrag, zeilen] of [
      [1, ergebnisA(1)],
      [10, ERGEBNIS_B],
    ] as const) {
      await erwarte(
        `SELECT Bezeichnung FROM Positionen WHERE AuftragId = ${auftrag} ORDER BY PositionId`,
        ['Bezeichnung'],
        zeilen.map((zeile) => [zeile]),
      );
    }
  });

  it('Fenster: beide Arten an jeder Zeile', async () => {
    const arten: readonly Fensterart[] = ['OVER (ORDER BY PositionId)', 'OVER ()'];
    for (const art of arten) {
      await erwarte(
        `SELECT PositionId, SUM(Betrag) ${art} AS Summe FROM (VALUES ${BETRAEGE.map(
          (betrag, i) => `(${i + 1}, ${betrag})`,
        ).join(', ')}) AS p(PositionId, Betrag) ORDER BY PositionId`,
        ['PositionId', 'Summe'],
        BETRAEGE.map((_, i) => [i + 1, fensterSumme(art, i + 1)]),
      );
    }
  });
});
