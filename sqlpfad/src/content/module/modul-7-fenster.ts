import type { Modul } from '../typen';

/**
 * Modul 7 – Auswertungen mit Fenstern.
 *
 * GROUP BY fasst Zeilen zusammen; danach sind die einzelnen Zeilen weg.
 * Fensterfunktionen rechnen über eine Gruppe und behalten jede Zeile – Rang,
 * laufende Summe, Anteil, Vergleich mit der vorigen Zeile. Das ist der Schritt
 * von der Abfrage zur Auswertung, wie sie im Controlling gebraucht wird.
 *
 * Bewusst gesetzt: Bei ROW_NUMBER steht in jeder Musterlösung eine eindeutige
 * Sortierung. Ohne sie ist die Nummerierung bei Gleichstand zufällig, und
 * eine richtige Lösung bekäme je nach Lauf eine andere Bewertung.
 *
 * ROW_NUMBER, RANK und DENSE_RANK liefern in SQL Server bigint, und der
 * Treiber gibt bigint als Text weiter, damit keine Stellen verloren gehen.
 * Die erwarteten Ränge stehen deshalb als Text da – die Abfrage der Lernenden
 * läuft über denselben Treiber und liefert dieselbe Form. COUNT liefert int
 * und bleibt eine Zahl.
 */
export const MODUL_7: Modul = {
  slug: 'modul-auswertungen-mit-fenstern',
  titel: 'Auswertungen mit Fenstern',
  beschreibung:
    'Rangfolgen, laufende Summen, Anteile und Vergleiche mit der vorigen Zeile – rechnen über ' +
    'eine Gruppe, ohne die einzelnen Zeilen zu verlieren.',

  lektionen: [
    // -----------------------------------------------------------------
    {
      slug: 'lektion-rangfolgen',
      titel: 'Rangfolgen',
      leitfrage: 'Wer hat den höchsten Stundensatz – und was passiert bei Gleichstand?',
      dauerMinuten: 16,
      datensatz: 'handwerk',
      konzepte: ['fensterfunktion', 'sortierung'],
      lernziele: [
        'Mit ROW_NUMBER, RANK und DENSE_RANK eine Rangfolge bilden',
        'Vorhersagen, wie die drei Funktionen mit Gleichstand umgehen',
        'Erklären, warum eine Fensterfunktion nicht im WHERE stehen darf',
      ],
      text: `
Eine Fensterfunktion rechnet über mehrere Zeilen und schreibt das Ergebnis in
**jede** Zeile. Anders als GROUP BY fasst sie nichts zusammen:

\`\`\`sql
SELECT Name, Stundensatz,
       RANK() OVER (ORDER BY Stundensatz DESC) AS Rang
FROM Mitarbeitende;
\`\`\`

\`OVER (…)\` beschreibt das Fenster: hier alle Zeilen, sortiert nach dem
Stundensatz. Bei Gleichstand unterscheiden sich die drei Rangfunktionen:

| Stundensatz | ROW_NUMBER | RANK | DENSE_RANK |
| --- | --- | --- | --- |
| 71,00 | 1 | 1 | 1 |
| 68,00 | 2 | 2 | 2 |
| 68,00 | 3 | 2 | 2 |
| 64,50 | 4 | 4 | 3 |

ROW_NUMBER zählt einfach durch – wer von zwei Gleichen die 2 bekommt, ist
ohne weitere Sortierung **Zufall**. Deshalb gehört eine eindeutige zweite
Sortierung dazu: \`ORDER BY Stundensatz DESC, Name\`.

**Im WHERE ist eine Fensterfunktion nicht erlaubt.** Sie wird erst nach dem
Filtern berechnet (Verarbeitungsreihenfolge aus Modul 2). Wer nach dem Rang
filtern will, rechnet ihn in einer CTE aus und filtert danach.
`.trim(),
      aufgaben: [
        {
          slug: 'a-rank-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Rang nach Stundensatz',
          aufgabenstellung:
            'Sag das Ergebnis voraus: `SELECT Name, RANK() OVER (ORDER BY Stundensatz DESC) AS ' +
            'Rang FROM Mitarbeitende`. Katrin Storz und Miriam Hoff haben beide 68 Euro.',
          erwartetesErgebnis: {
            spalten: ['Name', 'Rang'],
            zeilen: [
              ['Paul Denk', '1'],
              ['Katrin Storz', '2'],
              ['Miriam Hoff', '2'],
              ['Tobias Renner', '4'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql:
            'SELECT Name, RANK() OVER (ORDER BY Stundensatz DESC) AS Rang FROM Mitarbeitende;',
          loesungsErklaerung:
            'Gleichstand bekommt denselben Rang, danach entsteht eine Lücke: Nach zweimal Rang 2 ' +
            'folgt Rang 4. Die Zeilenzahl bleibt vier – eine Fensterfunktion fasst nichts zusammen.',
          hinweise: [
            'Sortiere die vier Stundensätze absteigend.',
            'Was macht RANK nach zwei gleichen Werten mit dem nächsten Rang?',
          ],
          schwierigkeit: 3,
          konzepte: ['fensterfunktion'],
        },
        {
          slug: 'a-dense-rank-auswahl',
          art: 'EINFACHAUSWAHL',
          titel: 'Ohne Lücke',
          aufgabenstellung:
            'Welchen Rang bekommt Tobias Renner (64,50 Euro) mit `DENSE_RANK() OVER (ORDER BY ' +
            'Stundensatz DESC)`?',
          nutzlast: {
            optionen: ['3', '4', '2', '1'],
            richtig: 0,
            aufloesung:
              'DENSE_RANK vergibt bei Gleichstand denselben Rang wie RANK, lässt danach aber keine ' +
              'Lücke: 1, 2, 2, 3.',
          },
          hinweise: [
            'Vor Tobias Renner liegen drei Personen, aber nur zwei verschiedene Stundensätze.',
            'DENSE_RANK zählt verschiedene Werte, nicht Personen.',
          ],
          schwierigkeit: 3,
          konzepte: ['fensterfunktion'],
        },
        {
          slug: 'a-row-number-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Eingangsnummern',
          aufgabenstellung:
            'Nummeriere alle Aufträge in der Reihenfolge ihres Eingangs. Bei gleichem Datum ' +
            'entscheidet die AuftragId. Gesucht sind die Spalten „Nr“ und Bezeichnung.',
          startSql: 'SELECT\n       Bezeichnung\nFROM Auftraege;\n',
          loesungSql:
            'SELECT ROW_NUMBER() OVER (ORDER BY Eingegangen, AuftragId) AS Nr, Bezeichnung FROM Auftraege;',
          loesungsErklaerung:
            'ROW_NUMBER zählt durch. Die zweite Sortierung nach AuftragId macht die Nummer ' +
            'eindeutig – ohne sie wäre bei zwei Aufträgen vom selben Tag offen, welcher zuerst ' +
            'kommt. Die Reihenfolge der Zeilen im Ergebnis spielt keine Rolle; sie steckt in Nr.',
          erwartetesErgebnis: {
            spalten: ['Nr', 'Bezeichnung'],
            zeilen: [
              ['1', 'Treppenhauslicht auf Bewegungsmelder'],
              ['2', 'Rohrbruch im Keller'],
              ['3', 'Jahreswartung Heizungsanlage'],
              ['4', 'Steckdosen im Wohnzimmer erneuern'],
              ['5', 'Notbeleuchtung nachrüsten'],
              ['6', 'Sicherungskasten prüfen'],
              ['7', 'Tropfenden Wasserhahn abdichten'],
              ['8', 'Beleuchtung Verkaufsraum erweitern'],
              ['9', 'Neues Waschbecken einbauen'],
              ['10', 'Thermostate tauschen'],
              ['11', 'Heizung macht Geräusche'],
              ['12', 'Angebot für Elektroprüfung'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Gesucht ist eine Funktion, die einfach durchzählt.',
            'Im OVER steht die Sortierung, nach der gezählt wird.',
            'Zwei Sortierspalten: erst das Datum, dann die Nummer.',
          ],
          schwierigkeit: 3,
          konzepte: ['fensterfunktion', 'sortierung'],
        },
        {
          slug: 'a-fenster-aussagen',
          art: 'MEHRFACHAUSWAHL',
          titel: 'Fenster oder Gruppe?',
          aufgabenstellung: 'Welche Aussagen über Fensterfunktionen treffen zu?',
          nutzlast: {
            optionen: [
              'Eine Fensterfunktion behält alle Zeilen; GROUP BY fasst sie zusammen.',
              'RANK vergibt bei Gleichstand denselben Rang und lässt danach eine Lücke.',
              'ROW_NUMBER vergibt bei Gleichstand dieselbe Nummer.',
              'Eine Fensterfunktion darf im WHERE stehen.',
            ],
            richtig: [0, 1],
            aufloesung:
              'ROW_NUMBER zählt immer durch, auch bei Gleichstand – deshalb braucht es eine ' +
              'eindeutige Sortierung. Im WHERE ist eine Fensterfunktion nicht erlaubt, weil sie erst ' +
              'nach dem Filtern berechnet wird.',
          },
          hinweise: [
            'Wie viele Zeilen hat das Ergebnis mit und ohne Fensterfunktion?',
            'Wann wird eine Fensterfunktion berechnet – vor oder nach dem WHERE?',
          ],
          schwierigkeit: 3,
          konzepte: ['fensterfunktion', 'verarbeitungsreihenfolge'],
        },
        {
          slug: 'a-fenster-im-where',
          art: 'FEHLER_ERKLAEREN',
          titel: 'Fehler 4108',
          aufgabenstellung:
            'Die Abfrage `SELECT Name FROM Mitarbeitende WHERE RANK() OVER (ORDER BY Stundensatz ' +
            'DESC) = 1` bricht mit Fehler 4108 ab: Fensterfunktionen sind nur in SELECT und ORDER ' +
            'BY erlaubt. Erkläre, warum, und wie man die Person mit dem höchsten Satz trotzdem ' +
            'findet.',
          nutzlast: {
            erwarteteStichworte: ['WHERE', 'WITH'],
            musterantwort:
              'SQL Server filtert mit WHERE, bevor es die Spalten im SELECT berechnet. Der Rang ' +
              'existiert beim Filtern also noch gar nicht. Abhilfe: den Rang in einer CTE mit WITH ' +
              'berechnen und in der folgenden Abfrage mit WHERE Rang = 1 filtern.',
          },
          hinweise: [
            'In welcher Reihenfolge verarbeitet SQL Server FROM, WHERE und SELECT?',
            'Wie lässt sich ein berechneter Wert zuerst bilden und danach filtern?',
          ],
          schwierigkeit: 4,
          konzepte: ['fensterfunktion', 'cte'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-laufende-summen',
      titel: 'Laufende Summen und Anteile',
      leitfrage:
        'Wie wächst die Summe eines Auftrags Position für Position, und welchen Anteil hat jede?',
      dauerMinuten: 16,
      datensatz: 'handwerk',
      konzepte: ['laufende-summe', 'fensterfunktion'],
      lernziele: [
        'Mit SUM(…) OVER (ORDER BY …) eine laufende Summe bilden',
        'Mit SUM(…) OVER () die Gesamtsumme in jede Zeile schreiben',
        'Den Anteil einer Zeile an der Gesamtsumme berechnen',
      ],
      text: `
Aggregatfunktionen lassen sich ebenfalls mit \`OVER\` verwenden. Mit einer
Sortierung entsteht eine **laufende Summe**:

\`\`\`sql
SELECT PositionId,
       Menge * Einzelpreis AS Betrag,
       SUM(Menge * Einzelpreis) OVER (ORDER BY PositionId) AS Laufend
FROM Positionen
WHERE AuftragId = 1;
\`\`\`

Jede Zeile zeigt die Summe aller Zeilen bis einschließlich sich selbst.

Ohne Sortierung, mit leerem \`OVER ()\`, ist das Fenster das ganze Ergebnis –
jede Zeile bekommt die **Gesamtsumme**. Damit lässt sich ein Anteil in einer
einzigen Abfrage berechnen:

\`\`\`sql
SELECT Bezeichnung,
       100 * Menge * Einzelpreis / SUM(Menge * Einzelpreis) OVER () AS Prozent
FROM Positionen
WHERE AuftragId = 6;
\`\`\`

Das Fenster sieht nur die Zeilen, die das WHERE übrig lässt. „Gesamt“ heißt
hier also: alle Positionen von Auftrag 6, nicht die ganze Tabelle.
`.trim(),
      aufgaben: [
        {
          slug: 'a-laufend-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Position für Position',
          aufgabenstellung:
            'Auftrag 1 hat drei Positionen: 4 Stunden zu 68 Euro, 6 Steckdosen zu 8,90 Euro und ' +
            'Kleinmaterial für 14,50 Euro. Sag das Ergebnis voraus: `SELECT PositionId, SUM(Menge * ' +
            'Einzelpreis) OVER (ORDER BY PositionId) AS Laufend FROM Positionen WHERE AuftragId = 1`.',
          erwartetesErgebnis: {
            spalten: ['PositionId', 'Laufend'],
            zeilen: [
              [1, 272],
              [2, 325.4],
              [3, 339.9],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql:
            'SELECT PositionId, SUM(Menge * Einzelpreis) OVER (ORDER BY PositionId) AS Laufend FROM Positionen WHERE AuftragId = 1;',
          loesungsErklaerung:
            '4 × 68 = 272. Dazu 6 × 8,90 = 53,40 ergibt 325,40. Dazu 14,50 ergibt 339,90 – die ' +
            'Summe des ganzen Auftrags, wie in Modul 3.',
          hinweise: [
            'Rechne zuerst den Betrag jeder Position.',
            'Jede Zeile zeigt die Summe bis einschließlich sich selbst.',
          ],
          schwierigkeit: 3,
          konzepte: ['laufende-summe'],
        },
        {
          slug: 'a-over-leer-auswahl',
          art: 'EINFACHAUSWAHL',
          titel: 'Ein leeres Fenster',
          aufgabenstellung:
            'Was steht in jeder Zeile bei `SELECT Bezeichnung, SUM(Menge * Einzelpreis) OVER () AS ' +
            'Gesamt FROM Positionen WHERE AuftragId = 6`?',
          nutzlast: {
            optionen: [
              'Die Summe aller Positionen von Auftrag 6',
              'Eine laufende Summe',
              'Nur der Betrag der eigenen Position',
              'Die Summe aller Positionen der ganzen Tabelle',
            ],
            richtig: 0,
            aufloesung:
              'Ein leeres OVER () umfasst alle Zeilen des Ergebnisses – und das Ergebnis enthält ' +
              'durch das WHERE nur Auftrag 6. Jede Zeile bekommt deshalb dieselbe Summe: 1165 Euro.',
          },
          hinweise: [
            'Ohne Sortierung gibt es kein „bis hierher“.',
            'Sieht das Fenster die Zeilen, die das WHERE entfernt hat?',
          ],
          schwierigkeit: 3,
          konzepte: ['laufende-summe', 'fensterfunktion'],
        },
        {
          slug: 'a-bisher-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Der wievielte Auftrag?',
          aufgabenstellung:
            'Für die Hausverwaltung Süd (KundeId 8) soll neben jedem Auftrag stehen, der wievielte ' +
            'er in der Reihenfolge des Eingangs ist. Schreibe eine Abfrage mit Bezeichnung und ' +
            '„Bisher“ – der laufenden Zahl der Aufträge.',
          startSql: 'SELECT Bezeichnung,\nFROM Auftraege\nWHERE KundeId = 8;\n',
          loesungSql:
            'SELECT Bezeichnung, COUNT(*) OVER (ORDER BY Eingegangen) AS Bisher FROM Auftraege WHERE KundeId = 8;',
          loesungsErklaerung:
            'COUNT(*) mit sortiertem Fenster zählt laufend mit. ROW_NUMBER() OVER (ORDER BY ' +
            'Eingegangen) liefert hier dasselbe, weil kein Datum doppelt vorkommt.',
          erwartetesErgebnis: {
            spalten: ['Bezeichnung', 'Bisher'],
            zeilen: [
              ['Treppenhauslicht auf Bewegungsmelder', 1],
              ['Rohrbruch im Keller', 2],
              ['Angebot für Elektroprüfung', 3],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Gezählt wird mit COUNT – aber ohne die Zeilen zusammenzufassen.',
            'Das Fenster braucht eine Sortierung nach dem Eingang.',
          ],
          schwierigkeit: 3,
          konzepte: ['laufende-summe', 'fensterfunktion'],
        },
        {
          slug: 'a-anteil-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Wofür bezahlt die Bäckerei?',
          aufgabenstellung:
            'Auftrag 6 besteht aus Arbeitszeit, LED-Panels und Kabel. Schreibe eine Abfrage mit ' +
            'Bezeichnung und „Prozent“: dem Anteil jeder Position an der Summe des Auftrags, als ' +
            'decimal(5, 1) mit einer Nachkommastelle.',
          startSql: 'SELECT Bezeichnung,\nFROM Positionen\nWHERE AuftragId = 6;\n',
          loesungSql:
            'SELECT Bezeichnung, CAST(100 * Menge * Einzelpreis / SUM(Menge * Einzelpreis) OVER () AS decimal(5, 1)) AS Prozent FROM Positionen WHERE AuftragId = 6;',
          loesungsErklaerung:
            'SUM(…) OVER () schreibt die Auftragssumme von 1165 Euro in jede Zeile. Der Betrag ' +
            'jeder Position geteilt durch diese Summe, mal 100, ergibt den Anteil. CAST rundet auf ' +
            'eine Stelle – zusammen ergeben die drei Anteile 100,0.',
          erwartetesErgebnis: {
            spalten: ['Bezeichnung', 'Prozent'],
            zeilen: [
              ['Arbeitszeit', 64.2],
              ['LED-Panel', 28.8],
              ['Kabel NYM 3x1,5', 7],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Anteil heißt: eigener Betrag geteilt durch die Summe, mal 100.',
            'Die Summe aller Positionen des Auftrags liefert ein Fenster ohne Sortierung.',
            'Mit CAST lässt sich das Ergebnis auf eine Nachkommastelle bringen.',
          ],
          schwierigkeit: 4,
          konzepte: ['laufende-summe', 'typumwandlung-sql'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-partition-by',
      titel: 'Je Gruppe rechnen',
      leitfrage: 'Welche Position ist in jedem Auftrag die teuerste?',
      dauerMinuten: 17,
      datensatz: 'handwerk',
      konzepte: ['partition-by', 'fensterfunktion'],
      lernziele: [
        'Mit PARTITION BY ein Fenster je Gruppe bilden',
        'Eine Rangfolge je Gruppe neu beginnen lassen',
        'Mit Rang und CTE den Spitzenwert je Gruppe finden',
      ],
      text: `
\`PARTITION BY\` teilt das Fenster in Gruppen – wie GROUP BY, aber ohne die
Zeilen zusammenzufassen:

\`\`\`sql
SELECT Name, Gewerk,
       COUNT(*) OVER (PARTITION BY Gewerk) AS ImGewerk
FROM Mitarbeitende;
\`\`\`

Jede Person bleibt eine eigene Zeile und bekommt die Zahl der Personen in
**ihrem** Gewerk.

Zusammen mit einer Rangfunktion beginnt die Zählung in jeder Gruppe neu.
Daraus entsteht eine der häufigsten Auswertungen überhaupt – der Spitzenwert
je Gruppe:

\`\`\`sql
WITH Rangliste AS (
  SELECT AuftragId, Bezeichnung,
         ROW_NUMBER() OVER (PARTITION BY AuftragId
                            ORDER BY Menge * Einzelpreis DESC) AS Nr
  FROM Positionen
)
SELECT AuftragId, Bezeichnung
FROM Rangliste
WHERE Nr = 1;
\`\`\`

Erst wird je Auftrag sortiert und nummeriert, dann bleibt je Auftrag die
Nummer 1 übrig. Das WHERE steht außerhalb der CTE, weil der Rang dort schon
berechnet ist.
`.trim(),
      aufgaben: [
        {
          slug: 'a-partition-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Wie viele im eigenen Gewerk?',
          aufgabenstellung:
            'Sag das Ergebnis voraus: `SELECT Name, COUNT(*) OVER (PARTITION BY Gewerk) AS ImGewerk ' +
            'FROM Mitarbeitende`.',
          erwartetesErgebnis: {
            spalten: ['Name', 'ImGewerk'],
            zeilen: [
              ['Katrin Storz', 2],
              ['Tobias Renner', 1],
              ['Miriam Hoff', 2],
              ['Paul Denk', 1],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql:
            'SELECT Name, COUNT(*) OVER (PARTITION BY Gewerk) AS ImGewerk FROM Mitarbeitende;',
          loesungsErklaerung:
            'Elektro hat zwei Personen, Sanitär und Heizung je eine. Jede Person bekommt die Zahl ' +
            'ihres Gewerks – und bleibt eine eigene Zeile, anders als bei GROUP BY.',
          hinweise: [
            'Wie viele Personen arbeiten in jedem Gewerk?',
            'Wie viele Zeilen hat das Ergebnis – so viele wie Gewerke oder wie Personen?',
          ],
          schwierigkeit: 3,
          konzepte: ['partition-by'],
        },
        {
          slug: 'a-partition-zeilen-auswahl',
          art: 'EINFACHAUSWAHL',
          titel: 'Partition oder Gruppe?',
          aufgabenstellung:
            'Wie viele Zeilen liefert `SELECT Gewerk, COUNT(*) OVER (PARTITION BY Gewerk) FROM ' +
            'Mitarbeitende`?',
          nutzlast: {
            optionen: ['4', '3', '1', '2'],
            richtig: 0,
            aufloesung:
              'PARTITION BY fasst nichts zusammen: Jede der vier Personen bleibt eine Zeile, auch ' +
              'wenn zwei davon dasselbe Gewerk und dieselbe Zahl zeigen. Mit GROUP BY Gewerk wären es ' +
              'drei Zeilen.',
          },
          hinweise: [
            'Fasst eine Fensterfunktion Zeilen zusammen?',
            'Wie viele Zeilen hat Mitarbeitende?',
          ],
          schwierigkeit: 2,
          konzepte: ['partition-by', 'gruppierung'],
        },
        {
          slug: 'a-partition-fehler',
          art: 'FEHLER_FINDEN',
          titel: 'Die Zählung soll neu beginnen',
          aufgabenstellung:
            'Die Abfrage im Editor soll die Positionen der Aufträge 1 und 2 je Auftrag ab 1 ' +
            'nummerieren. Sie zählt aber von 1 bis 6 durch. Korrigiere sie.',
          startSql:
            'SELECT AuftragId, Bezeichnung,\n       ROW_NUMBER() OVER (ORDER BY PositionId) AS Nr\n' +
            'FROM Positionen\nWHERE AuftragId IN (1, 2);\n',
          loesungSql:
            'SELECT AuftragId, Bezeichnung, ROW_NUMBER() OVER (PARTITION BY AuftragId ORDER BY PositionId) AS Nr FROM Positionen WHERE AuftragId IN (1, 2);',
          loesungsErklaerung:
            'Ohne PARTITION BY ist das Fenster das ganze Ergebnis, und ROW_NUMBER zählt einmal ' +
            'durch. Mit PARTITION BY AuftragId beginnt die Zählung in jedem Auftrag neu.',
          erwartetesErgebnis: {
            spalten: ['AuftragId', 'Bezeichnung', 'Nr'],
            zeilen: [
              [1, 'Arbeitszeit', '1'],
              [1, 'Steckdose Unterputz', '2'],
              [1, 'Kleinmaterial', '3'],
              [2, 'Arbeitszeit', '1'],
              [2, 'Dichtungssatz', '2'],
              [2, 'Anfahrt', '3'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          hinweise: [
            'Woran soll die Nummerierung neu beginnen?',
            'Das Fenster braucht eine Aufteilung, nicht nur eine Sortierung.',
          ],
          schwierigkeit: 3,
          konzepte: ['partition-by', 'fensterfunktion'],
        },
        {
          slug: 'a-teuerste-position-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Die teuerste Position je Auftrag',
          aufgabenstellung:
            'Schreibe eine Abfrage, die für jeden Auftrag mit Positionen die AuftragId und die ' +
            'Bezeichnung seiner teuersten Position liefert (größter Betrag aus Menge mal ' +
            'Einzelpreis).',
          startSql: 'WITH Rangliste AS (\n\n)\nSELECT AuftragId, Bezeichnung\nFROM Rangliste\n',
          loesungSql:
            'WITH Rangliste AS (SELECT AuftragId, Bezeichnung, ROW_NUMBER() OVER (PARTITION BY AuftragId ORDER BY Menge * Einzelpreis DESC) AS Nr FROM Positionen) SELECT AuftragId, Bezeichnung FROM Rangliste WHERE Nr = 1;',
          loesungsErklaerung:
            'In der CTE wird je Auftrag nach Betrag sortiert und nummeriert, außen bleibt je ' +
            'Auftrag die Nummer 1. Meist ist es die Arbeitszeit – bei Auftrag 4 die Anfahrt, bei 7 ' +
            'das Waschbecken und bei 9 die Thermostate.',
          erwartetesErgebnis: {
            spalten: ['AuftragId', 'Bezeichnung'],
            zeilen: [
              [1, 'Arbeitszeit'],
              [2, 'Arbeitszeit'],
              [3, 'Arbeitszeit'],
              [4, 'Anfahrt'],
              [5, 'Arbeitszeit'],
              [6, 'Arbeitszeit'],
              [7, 'Waschbecken'],
              [8, 'Arbeitszeit'],
              [9, 'Thermostat'],
              [10, 'Arbeitszeit'],
              [11, 'Arbeitszeit'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          hinweise: [
            'Erst je Auftrag eine Rangfolge nach Betrag bilden, dann filtern.',
            'Die Rangfolge beginnt mit PARTITION BY in jedem Auftrag neu.',
            'Gefiltert wird außerhalb der CTE, weil der Rang dort schon feststeht.',
          ],
          schwierigkeit: 5,
          konzepte: ['partition-by', 'cte', 'fensterfunktion'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-lag-und-lead',
      titel: 'Vorher und nachher',
      leitfrage: 'Wie viele Tage vergehen zwischen zwei Aufträgen derselben Kundin?',
      dauerMinuten: 16,
      datensatz: 'handwerk',
      konzepte: ['lag-lead', 'datumsfunktionen'],
      lernziele: [
        'Mit LAG auf den Wert der vorigen Zeile zugreifen',
        'Mit LEAD auf den Wert der nächsten Zeile zugreifen',
        'Abstände zwischen aufeinanderfolgenden Zeilen berechnen',
      ],
      text: `
\`LAG\` holt einen Wert aus der vorigen Zeile des Fensters, \`LEAD\` aus der
nächsten:

\`\`\`sql
SELECT AuftragId, Eingegangen,
       LAG(Eingegangen) OVER (ORDER BY Eingegangen) AS Vorher
FROM Auftraege
WHERE KundeId = 8;
\`\`\`

Die erste Zeile hat keine Vorgängerin – dort steht NULL. Mit Datumsfunktionen
aus Modul 5 wird daraus ein Abstand:

\`\`\`sql
DATEDIFF(day,
         LAG(Eingegangen) OVER (ORDER BY Eingegangen),
         Eingegangen)
\`\`\`

Mit \`PARTITION BY\` bleibt der Blick nach vorn und zurück in der eigenen
Gruppe: \`LEAD(Bezeichnung) OVER (PARTITION BY KundeId ORDER BY Eingegangen)\`
zeigt den nächsten Auftrag **derselben** Kundin – und NULL beim letzten.
`.trim(),
      aufgaben: [
        {
          slug: 'a-lag-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Der vorige Eingang',
          aufgabenstellung:
            'Die Hausverwaltung Süd hat drei Aufträge: vom 14.11.2025, 02.01.2026 und 10.03.2026. ' +
            'Sag das Ergebnis voraus: `SELECT AuftragId, LAG(Eingegangen) OVER (ORDER BY ' +
            'Eingegangen) AS Vorher FROM Auftraege WHERE KundeId = 8`.',
          erwartetesErgebnis: {
            spalten: ['AuftragId', 'Vorher'],
            zeilen: [
              [10, null],
              [11, new Date('2025-11-14T00:00:00Z')],
              [12, new Date('2026-01-02T00:00:00Z')],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql:
            'SELECT AuftragId, LAG(Eingegangen) OVER (ORDER BY Eingegangen) AS Vorher FROM Auftraege WHERE KundeId = 8;',
          loesungsErklaerung:
            'Der erste Auftrag hat keinen Vorgänger, deshalb NULL. Jeder weitere zeigt das ' +
            'Eingangsdatum des Auftrags davor.',
          hinweise: [
            'Sortiere die drei Aufträge nach Eingang.',
            'Was steht in der ersten Zeile, wenn es keine vorige gibt?',
          ],
          schwierigkeit: 3,
          konzepte: ['lag-lead'],
        },
        {
          slug: 'a-lag-erste-zeile',
          art: 'EINFACHAUSWAHL',
          titel: 'Ganz am Anfang',
          aufgabenstellung: 'Was liefert LAG in der ersten Zeile eines Fensters?',
          nutzlast: {
            optionen: ['NULL', '0', 'Den Wert der letzten Zeile', 'Die Abfrage bricht ab.'],
            richtig: 0,
            aufloesung:
              'Vor der ersten Zeile gibt es nichts. LAG liefert dann NULL – nicht 0, denn ein ' +
              'fehlender Wert ist unbekannt. Wer einen Ersatz braucht, umgibt LAG mit COALESCE.',
          },
          hinweise: [
            'Gibt es vor der ersten Zeile eine Zeile?',
            'Wie zeigt SQL einen Wert an, den es nicht gibt?',
          ],
          schwierigkeit: 2,
          konzepte: ['lag-lead', 'null-bedeutung'],
        },
        {
          slug: 'a-abstand-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Tage seit dem letzten Auftrag',
          aufgabenstellung:
            'Schreibe für die Hausverwaltung Süd (KundeId 8) eine Abfrage mit AuftragId und ' +
            '„TageSeitVorher“: der Zahl der Tage seit dem Eingang des vorigen Auftrags.',
          startSql: 'SELECT AuftragId,\nFROM Auftraege\nWHERE KundeId = 8;\n',
          loesungSql:
            'SELECT AuftragId, DATEDIFF(day, LAG(Eingegangen) OVER (ORDER BY Eingegangen), Eingegangen) AS TageSeitVorher FROM Auftraege WHERE KundeId = 8;',
          loesungsErklaerung:
            'LAG liefert das vorige Datum, DATEDIFF den Abstand zum eigenen. Beim ersten Auftrag ' +
            'ist das vorige Datum NULL – und damit auch der Abstand. Vom 14.11.2025 bis zum ' +
            '02.01.2026 sind es 49 Tage, von dort bis zum 10.03.2026 67 Tage.',
          erwartetesErgebnis: {
            spalten: ['AuftragId', 'TageSeitVorher'],
            zeilen: [
              [10, null],
              [11, 49],
              [12, 67],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Das Datum des vorigen Auftrags liefert eine Fensterfunktion.',
            'Den Abstand in Tagen berechnet eine Datumsfunktion aus Modul 5.',
            'Welches Datum gehört nach vorn, welches nach hinten?',
          ],
          schwierigkeit: 4,
          konzepte: ['lag-lead', 'datumsfunktionen'],
        },
        {
          slug: 'a-lead-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Was kam danach?',
          aufgabenstellung:
            'Für die Kundinnen und Kunden 1, 4 und 6 soll zu jedem Auftrag der nächste Auftrag ' +
            'derselben Person erscheinen. Schreibe eine Abfrage mit KundeId, Bezeichnung und ' +
            '„Naechster“.',
          startSql: 'SELECT KundeId, Bezeichnung,\nFROM Auftraege\nWHERE KundeId IN (1, 4, 6);\n',
          loesungSql:
            'SELECT KundeId, Bezeichnung, LEAD(Bezeichnung) OVER (PARTITION BY KundeId ORDER BY Eingegangen) AS Naechster FROM Auftraege WHERE KundeId IN (1, 4, 6);',
          loesungsErklaerung:
            'PARTITION BY KundeId hält den Blick in der eigenen Kundschaft, ORDER BY Eingegangen ' +
            'legt fest, was „danach“ heißt. Beim jeweils letzten Auftrag gibt es keinen nächsten – ' +
            'NULL.',
          erwartetesErgebnis: {
            spalten: ['KundeId', 'Bezeichnung', 'Naechster'],
            zeilen: [
              [1, 'Steckdosen im Wohnzimmer erneuern', 'Tropfenden Wasserhahn abdichten'],
              [1, 'Tropfenden Wasserhahn abdichten', null],
              [4, 'Jahreswartung Heizungsanlage', 'Beleuchtung Verkaufsraum erweitern'],
              [4, 'Beleuchtung Verkaufsraum erweitern', null],
              [6, 'Notbeleuchtung nachrüsten', 'Thermostate tauschen'],
              [6, 'Thermostate tauschen', null],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Gesucht ist der Wert aus der nächsten Zeile.',
            'Das Fenster muss je Kunde getrennt sein.',
            'Danach heißt: nach dem Eingangsdatum.',
          ],
          schwierigkeit: 4,
          konzepte: ['lag-lead', 'partition-by'],
        },
      ],
    },
  ],
};
