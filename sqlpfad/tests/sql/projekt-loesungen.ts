import type { Resultset } from '@/domain/sql/resultset';

/**
 * Eine Lösung je Projekt, damit jeder Auftrag nachweislich lösbar ist.
 *
 * Sie steht hier und nicht im Lehrplan: Ein Projekt hat keine Musterlösung,
 * die jemand aufdecken kann. Geprüft wird gegen SQL Server
 * (`projekte.integration.test.ts`), benutzt nur, was bis zum Ende des Moduls
 * gelehrt wurde.
 */
export interface ProjektLoesung {
  /** Läuft vorher, je Eintrag ein eigener Aufruf. */
  aufbau?: readonly string[];
  /** Muss die Datenbank ablehnen, mit der Fehlernummer von SQL Server. */
  abgelehnt?: readonly { sql: string; nummer: number }[];
  abfrage: string;
  erwartet: Resultset;
}

const tag = (datum: string): Date => new Date(`${datum}T00:00:00Z`);

export const PROJEKT_LOESUNGEN: Readonly<Record<string, ProjektLoesung>> = {
  'projekt-kundenliste': {
    // COALESCE kommt erst in Modul 5. Bis dahin ist ein stehengelassenes NULL
    // als fehlend erkennbar, und genau das verlangt das Kriterium.
    abfrage: 'SELECT Name, Stadt AS Ort FROM Kunden ORDER BY Name;',
    erwartet: {
      spalten: ['Name', 'Ort'],
      zeilen: [
        ['Anna Brandt', 'Mannheim'],
        ['Bäckerei Lindner', 'Heidelberg'],
        ['Elif Yilmaz', null],
        ['Hausverwaltung Süd', 'Speyer'],
        ['Jonas Brandt', 'Mannheim'],
        ['Mehmet Kaya', 'Weinheim'],
        ['Praxis Dr. Weiß', 'Ludwigshafen'],
        ['Sofia Adler', 'Mannheim'],
      ],
    },
  },
  'projekt-offene-auftraege': {
    abfrage:
      'SELECT Bezeichnung AS Auftrag, Eingegangen AS [Offen seit], MitarbeiterId AS Zugeteilt ' +
      'FROM Auftraege WHERE Abgeschlossen IS NULL ORDER BY Eingegangen;',
    erwartet: {
      spalten: ['Auftrag', 'Offen seit', 'Zugeteilt'],
      zeilen: [
        ['Neues Waschbecken einbauen', tag('2026-02-25'), 2],
        ['Thermostate tauschen', tag('2026-03-01'), 4],
        ['Heizung macht Geräusche', tag('2026-03-02'), null],
        ['Angebot für Elektroprüfung', tag('2026-03-10'), null],
      ],
    },
  },
  'projekt-umsatz-je-kunde': {
    abfrage:
      'SELECT k.Name, SUM(p.Menge * p.Einzelpreis) AS Umsatz FROM Kunden AS k ' +
      'LEFT JOIN Auftraege AS a ON a.KundeId = k.KundeId ' +
      'LEFT JOIN Positionen AS p ON p.AuftragId = a.AuftragId ' +
      'GROUP BY k.Name ORDER BY Umsatz DESC;',
    erwartet: {
      spalten: ['Name', 'Umsatz'],
      zeilen: [
        ['Bäckerei Lindner', 1390.5],
        ['Praxis Dr. Weiß', 1264.4],
        ['Hausverwaltung Süd', 898.1],
        ['Anna Brandt', 477.85],
        ['Jonas Brandt', 412.5],
        ['Mehmet Kaya', 253.6],
        ['Sofia Adler', 35],
        ['Elif Yilmaz', null],
      ],
    },
  },
  'projekt-terminbuch': {
    aufbau: [
      'CREATE TABLE Termine (' +
        'TerminId int NOT NULL CONSTRAINT PK_Termine PRIMARY KEY, ' +
        'AuftragId int NOT NULL CONSTRAINT FK_Termine_Auftraege REFERENCES Auftraege(AuftragId), ' +
        'Beginn datetime2 NOT NULL, ' +
        'DauerMinuten int NOT NULL CONSTRAINT CK_Termine_Dauer CHECK (DauerMinuten > 0));',
      'INSERT INTO Termine (TerminId, AuftragId, Beginn, DauerMinuten) VALUES ' +
        "(1, 7, '2026-03-16T08:00:00', 180), (2, 9, '2026-03-17T13:30:00', 120);",
    ],
    abgelehnt: [
      {
        sql:
          'INSERT INTO Termine (TerminId, AuftragId, Beginn, DauerMinuten) ' +
          "VALUES (3, 99, '2026-03-18T08:00:00', 60);",
        nummer: 547,
      },
      {
        sql:
          'INSERT INTO Termine (TerminId, AuftragId, Beginn, DauerMinuten) ' +
          "VALUES (3, 4, '2026-03-18T08:00:00', 0);",
        nummer: 547,
      },
    ],
    abfrage: 'SELECT TerminId, AuftragId, DauerMinuten FROM Termine ORDER BY TerminId;',
    erwartet: {
      spalten: ['TerminId', 'AuftragId', 'DauerMinuten'],
      zeilen: [
        [1, 7, 180],
        [2, 9, 120],
      ],
    },
  },
  'projekt-rechnungen-faellig': {
    abfrage:
      'SELECT a.Bezeichnung, k.Name, ' +
      "COALESCE(k.Telefon, N'keine Nummer hinterlegt') AS Telefon, " +
      'DATEDIFF(day, a.Eingegangen, a.Abgeschlossen) AS Tage, ' +
      "CASE WHEN DATEDIFF(day, a.Eingegangen, a.Abgeschlossen) <= 1 THEN N'schnell' " +
      "WHEN DATEDIFF(day, a.Eingegangen, a.Abgeschlossen) <= 14 THEN N'normal' " +
      "ELSE N'lang' END AS Einstufung, " +
      'DATEADD(day, 14, a.Abgeschlossen) AS Faellig ' +
      'FROM Auftraege AS a JOIN Kunden AS k ON k.KundeId = a.KundeId ' +
      'WHERE a.Abgeschlossen IS NOT NULL ORDER BY Faellig;',
    erwartet: {
      spalten: ['Bezeichnung', 'Name', 'Telefon', 'Tage', 'Einstufung', 'Faellig'],
      zeilen: [
        [
          'Treppenhauslicht auf Bewegungsmelder',
          'Hausverwaltung Süd',
          '06232 44556',
          15,
          'lang',
          tag('2025-12-13'),
        ],
        [
          'Rohrbruch im Keller',
          'Hausverwaltung Süd',
          '06232 44556',
          0,
          'schnell',
          tag('2026-01-16'),
        ],
        [
          'Jahreswartung Heizungsanlage',
          'Bäckerei Lindner',
          '06221 33221',
          1,
          'schnell',
          tag('2026-01-20'),
        ],
        [
          'Steckdosen im Wohnzimmer erneuern',
          'Anna Brandt',
          '0621 445566',
          7,
          'normal',
          tag('2026-01-29'),
        ],
        [
          'Sicherungskasten prüfen',
          'Mehmet Kaya',
          'keine Nummer hinterlegt',
          8,
          'normal',
          tag('2026-02-11'),
        ],
        [
          'Notbeleuchtung nachrüsten',
          'Praxis Dr. Weiß',
          '0621 112233',
          20,
          'lang',
          tag('2026-02-15'),
        ],
        [
          'Tropfenden Wasserhahn abdichten',
          'Anna Brandt',
          '0621 445566',
          1,
          'schnell',
          tag('2026-02-17'),
        ],
        [
          'Beleuchtung Verkaufsraum erweitern',
          'Bäckerei Lindner',
          '06221 33221',
          14,
          'normal',
          tag('2026-03-18'),
        ],
      ],
    },
  },
  'projekt-wieder-anrufen': {
    abfrage:
      'WITH Umsaetze AS (SELECT a.KundeId, SUM(p.Menge * p.Einzelpreis) AS Umsatz ' +
      'FROM Auftraege AS a JOIN Positionen AS p ON p.AuftragId = a.AuftragId GROUP BY a.KundeId) ' +
      'SELECT k.Name, COALESCE(u.Umsatz, 0) AS Umsatz FROM Kunden AS k ' +
      'LEFT JOIN Umsaetze AS u ON u.KundeId = k.KundeId ' +
      'WHERE NOT EXISTS (SELECT 1 FROM Auftraege AS a ' +
      'WHERE a.KundeId = k.KundeId AND a.Abgeschlossen IS NULL) ORDER BY Umsatz DESC;',
    erwartet: {
      spalten: ['Name', 'Umsatz'],
      zeilen: [
        ['Bäckerei Lindner', 1390.5],
        ['Anna Brandt', 477.85],
        ['Mehmet Kaya', 253.6],
        ['Elif Yilmaz', 0],
      ],
    },
  },
  'projekt-monatsumsatz': {
    abfrage:
      'WITH Monate AS (SELECT YEAR(a.Abgeschlossen) AS Jahr, MONTH(a.Abgeschlossen) AS Monat, ' +
      'SUM(p.Menge * p.Einzelpreis) AS Umsatz ' +
      'FROM Auftraege AS a JOIN Positionen AS p ON p.AuftragId = a.AuftragId ' +
      'WHERE a.Abgeschlossen IS NOT NULL GROUP BY YEAR(a.Abgeschlossen), MONTH(a.Abgeschlossen)) ' +
      'SELECT Jahr, Monat, Umsatz, SUM(Umsatz) OVER (ORDER BY Jahr, Monat) AS Bisher, ' +
      'Umsatz - LAG(Umsatz) OVER (ORDER BY Jahr, Monat) AS Unterschied ' +
      'FROM Monate ORDER BY Jahr, Monat;',
    erwartet: {
      spalten: ['Jahr', 'Monat', 'Umsatz', 'Bisher', 'Unterschied'],
      zeilen: [
        [2025, 11, 459.2, 459.2, null],
        [2026, 1, 1257.9, 1717.1, 798.7],
        [2026, 2, 1092.95, 2810.05, -164.95],
        [2026, 3, 1165, 3975.05, 72.05],
      ],
    },
  },
  'projekt-lager': {
    aufbau: [
      'CREATE TABLE Material (' +
        'MaterialId int NOT NULL CONSTRAINT PK_Material PRIMARY KEY, ' +
        'Bezeichnung nvarchar(120) NOT NULL CONSTRAINT UQ_Material_Bezeichnung UNIQUE, ' +
        'Bestand int NOT NULL CONSTRAINT DF_Material_Bestand DEFAULT 0 ' +
        'CONSTRAINT CK_Material_Bestand CHECK (Bestand >= 0), ' +
        'Sollbestand int NOT NULL CONSTRAINT CK_Material_Sollbestand CHECK (Sollbestand >= 0));',
      'INSERT INTO Material (MaterialId, Bezeichnung, Bestand, Sollbestand) VALUES ' +
        "(1, N'LED-Panel', 12, 8), (2, N'Sicherungsautomat', 4, 10), (3, N'Thermostat', 6, 6);",
      "INSERT INTO Material (MaterialId, Bezeichnung, Sollbestand) VALUES (4, N'Notleuchte', 5);",
      'CREATE VIEW Nachbestellen AS SELECT Bezeichnung, Sollbestand - Bestand AS Fehlt ' +
        'FROM Material WHERE Bestand < Sollbestand;',
    ],
    abgelehnt: [
      {
        sql: "INSERT INTO Material (MaterialId, Bezeichnung, Sollbestand) VALUES (5, N'Notleuchte', 1);",
        nummer: 2627,
      },
      { sql: 'UPDATE Material SET Bestand = -1 WHERE MaterialId = 1;', nummer: 547 },
    ],
    abfrage: 'SELECT Bezeichnung, Fehlt FROM Nachbestellen ORDER BY Bezeichnung;',
    erwartet: {
      spalten: ['Bezeichnung', 'Fehlt'],
      zeilen: [
        ['Notleuchte', 5],
        ['Sicherungsautomat', 6],
      ],
    },
  },
};
