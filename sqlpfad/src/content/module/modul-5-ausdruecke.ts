import type { Modul } from '../typen';

/**
 * Modul 5 – Ausdrücke und Funktionen.
 *
 * Bis hierher liefert eine Abfrage, was in den Tabellen steht – gefiltert,
 * verbunden, gezählt. Dieses Modul macht aus den Rohwerten etwas Lesbares:
 * Fallunterscheidungen mit CASE, Text, Datum und der Umgang mit NULL und
 * Datentypen. Zwei Stellen sind bewusst gesetzt:
 *
 * Text + NULL ergibt NULL. Das ist die stillste Falle beim Zusammensetzen von
 * Text und bekommt deshalb eine eigene Aufgabe – mit Elif Yilmaz, die keine
 * Stadt hinterlegt hat.
 *
 * 7 / 2 ist in SQL Server 3. Ganzzahldivision und AVG über ganze Zahlen
 * liefern ohne jede Warnung abgeschnittene Ergebnisse; wer das nicht weiß,
 * hat irgendwann einen Durchschnitt, der nie stimmt.
 */
export const MODUL_5: Modul = {
  slug: 'modul-ausdruecke-und-funktionen',
  titel: 'Ausdrücke und Funktionen',
  beschreibung:
    'Werte in der Abfrage selbst aufbereiten: Fallunterscheidungen, Text, Datum, fehlende ' +
    'Werte und Datentypen.',

  lektionen: [
    // -----------------------------------------------------------------
    {
      slug: 'lektion-fallunterscheidung-mit-case',
      titel: 'Fallunterscheidung mit CASE',
      leitfrage: 'Wie wird aus einem Datum eine Statusangabe – direkt in der Abfrage?',
      dauerMinuten: 16,
      datensatz: 'handwerk',
      konzepte: ['case-ausdruck', 'berechnete-spalten'],
      lernziele: [
        'Mit CASE WHEN … THEN … ELSE … END eine berechnete Spalte bilden',
        'Vorhersagen, welcher Zweig greift, wenn mehrere Bedingungen zutreffen',
        'Erkennen, dass ein CASE ohne ELSE für alle übrigen Zeilen NULL liefert',
      ],
      text: `
Mit \`CASE\` trifft eine Abfrage für jede Zeile eine Entscheidung:

\`\`\`sql
SELECT Bezeichnung,
       CASE
         WHEN Abgeschlossen IS NULL THEN N'offen'
         ELSE N'erledigt'
       END AS Status
FROM Auftraege;
\`\`\`

Das Ergebnis ist eine neue Spalte, wie eine Rechnung mit \`Menge * Einzelpreis\`.
Die Tabelle selbst ändert sich nicht.

**Die Zweige werden von oben nach unten geprüft, und der erste passende
gewinnt.** Bei Stufen gehört deshalb die strengste Bedingung nach oben:

\`\`\`sql
CASE
  WHEN Stundensatz >= 70 THEN N'Stufe 2'
  WHEN Stundensatz >= 60 THEN N'Stufe 1'
END
\`\`\`

Stünde \`>= 60\` oben, bekäme auch Paul Denk mit 71 Euro „Stufe 1“ – der zweite
Zweig käme nie zum Zug.

**Ohne \`ELSE\` liefert \`CASE\` für alle übrigen Zeilen NULL.** Das ist kein
Fehler, aber selten gewollt. Wer sicher sein will, dass jede Zeile einen Wert
bekommt, schreibt einen \`ELSE\`-Zweig dazu.
`.trim(),
      aufgaben: [
        {
          slug: 'a-case-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Wer ist teuer?',
          aufgabenstellung:
            "Sag das Ergebnis voraus: `SELECT Name, CASE WHEN Stundensatz >= 70 THEN N'hoch' " +
            "ELSE N'normal' END AS Stufe FROM Mitarbeitende`. Die Stundensätze stehen im " +
            'Schema-Explorer.',
          erwartetesErgebnis: {
            spalten: ['Name', 'Stufe'],
            zeilen: [
              ['Katrin Storz', 'normal'],
              ['Tobias Renner', 'normal'],
              ['Miriam Hoff', 'normal'],
              ['Paul Denk', 'hoch'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql:
            "SELECT Name, CASE WHEN Stundensatz >= 70 THEN N'hoch' ELSE N'normal' END AS Stufe " +
            'FROM Mitarbeitende;',
          loesungsErklaerung:
            'Nur Paul Denk liegt mit 71 Euro bei 70 oder mehr. Alle anderen fallen in den ' +
            'ELSE-Zweig. Die Zahl der Zeilen bleibt vier – CASE filtert nicht, es entscheidet je Zeile.',
          hinweise: [
            'Wie viele Zeilen hat Mitarbeitende, und filtert CASE welche weg?',
            'Wer hat einen Stundensatz von 70 oder mehr?',
          ],
          schwierigkeit: 2,
          konzepte: ['case-ausdruck'],
        },
        {
          slug: 'a-case-ohne-else',
          art: 'EINFACHAUSWAHL',
          titel: 'Wenn kein Zweig passt',
          aufgabenstellung:
            'Was steht für Tobias Renner (64,50 Euro) in der Spalte Stufe bei `CASE WHEN ' +
            "Stundensatz >= 68 THEN N'hoch' END AS Stufe`?",
          nutzlast: {
            optionen: ['NULL', 'hoch', 'normal', 'Die Abfrage bricht mit einem Fehler ab.'],
            richtig: 0,
            aufloesung:
              'Kein Zweig trifft zu, und ein ELSE gibt es nicht. Dann liefert CASE NULL – ohne ' +
              'Fehlermeldung. Wer für jede Zeile einen Wert erwartet, braucht einen ELSE-Zweig.',
          },
          hinweise: [
            'Trifft die Bedingung bei 64,50 zu?',
            'Was bleibt übrig, wenn weder ein WHEN noch ein ELSE greift?',
          ],
          schwierigkeit: 2,
          konzepte: ['case-ausdruck', 'null-bedeutung'],
        },
        {
          slug: 'a-case-status-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Offen oder erledigt?',
          aufgabenstellung:
            'Schreibe eine Abfrage, die für jeden Auftrag die Bezeichnung und eine Spalte ' +
            '„Status“ liefert: „offen“, wenn noch kein Abschlussdatum eingetragen ist, sonst ' +
            '„erledigt“.',
          startSql: 'SELECT Bezeichnung,\n       \nFROM Auftraege;\n',
          loesungSql:
            "SELECT Bezeichnung, CASE WHEN Abgeschlossen IS NULL THEN N'offen' ELSE N'erledigt' " +
            'END AS Status FROM Auftraege;',
          loesungsErklaerung:
            'Ein fehlendes Datum ist NULL, und NULL prüft man mit IS NULL – ein Vergleich mit = ' +
            'träfe nie zu. Der ELSE-Zweig sorgt dafür, dass jede Zeile einen Status bekommt.',
          erwartetesErgebnis: {
            spalten: ['Bezeichnung', 'Status'],
            zeilen: [
              ['Steckdosen im Wohnzimmer erneuern', 'erledigt'],
              ['Tropfenden Wasserhahn abdichten', 'erledigt'],
              ['Sicherungskasten prüfen', 'erledigt'],
              ['Heizung macht Geräusche', 'offen'],
              ['Jahreswartung Heizungsanlage', 'erledigt'],
              ['Beleuchtung Verkaufsraum erweitern', 'erledigt'],
              ['Neues Waschbecken einbauen', 'offen'],
              ['Notbeleuchtung nachrüsten', 'erledigt'],
              ['Thermostate tauschen', 'offen'],
              ['Treppenhauslicht auf Bewegungsmelder', 'erledigt'],
              ['Rohrbruch im Keller', 'erledigt'],
              ['Angebot für Elektroprüfung', 'offen'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Woran erkennt man in der Tabelle einen offenen Auftrag?',
            'Ein fehlendes Datum prüft man nicht mit =.',
            'Die neue Spalte bekommt mit AS ihren Namen.',
          ],
          schwierigkeit: 3,
          konzepte: ['case-ausdruck', 'null-bedeutung'],
        },
        {
          slug: 'a-case-reihenfolge-fehler',
          art: 'FEHLER_FINDEN',
          titel: 'Stufe 2 kommt nie vor',
          aufgabenstellung:
            'Ab 70 Euro soll „Stufe 2“ erscheinen, ab 60 Euro „Stufe 1“. Die Abfrage im Editor ' +
            'läuft fehlerfrei, aber Paul Denk mit 71 Euro bekommt „Stufe 1“. Finde den Fehler ' +
            'und korrigiere die Abfrage.',
          startSql:
            "SELECT Name,\n       CASE\n         WHEN Stundensatz >= 60 THEN N'Stufe 1'\n         " +
            "WHEN Stundensatz >= 70 THEN N'Stufe 2'\n       END AS Stufe\nFROM Mitarbeitende;\n",
          loesungSql:
            "SELECT Name, CASE WHEN Stundensatz >= 70 THEN N'Stufe 2' WHEN Stundensatz >= 60 " +
            "THEN N'Stufe 1' END AS Stufe FROM Mitarbeitende;",
          loesungsErklaerung:
            'CASE nimmt den ersten Zweig, der zutrifft. 71 ist auch >= 60, deshalb kam der zweite ' +
            'Zweig nie zum Zug. Die strengere Bedingung gehört nach oben.',
          erwartetesErgebnis: {
            spalten: ['Name', 'Stufe'],
            zeilen: [
              ['Katrin Storz', 'Stufe 1'],
              ['Tobias Renner', 'Stufe 1'],
              ['Miriam Hoff', 'Stufe 1'],
              ['Paul Denk', 'Stufe 2'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          hinweise: [
            'Prüfe die Zweige für 71 Euro von oben nach unten.',
            'Trifft bei 71 schon der erste Zweig zu?',
            'In welcher Reihenfolge müssen Stufen stehen, damit die höhere eine Chance hat?',
          ],
          schwierigkeit: 3,
          konzepte: ['case-ausdruck'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-mit-text-arbeiten',
      titel: 'Mit Text arbeiten',
      leitfrage: 'Wie wird aus einem Namen ein Kürzel – und was passiert, wenn ein Teil fehlt?',
      dauerMinuten: 15,
      datensatz: 'handwerk',
      konzepte: ['textfunktionen', 'null-bedeutung'],
      lernziele: [
        'Mit LEFT, UPPER, LEN und TRIM Text in der Abfrage aufbereiten',
        'Text mit + und mit CONCAT zusammensetzen',
        'Vorhersagen, dass Text + NULL insgesamt NULL ergibt',
      ],
      text: `
Text lässt sich in der Abfrage zerlegen, umformen und zusammensetzen:

| Funktion | Beispiel | Ergebnis |
| --- | --- | --- |
| \`LEFT(Name, 3)\` | \`LEFT(N'Katrin', 3)\` | \`Kat\` |
| \`UPPER(…)\` | \`UPPER(N'Kat')\` | \`KAT\` |
| \`LEN(…)\` | \`LEN(N'Paul Denk')\` | \`9\` |
| \`TRIM(…)\` | \`TRIM(N'  Ulm  ')\` | \`Ulm\` |

Funktionen lassen sich verschachteln: \`UPPER(LEFT(Name, 3))\` nimmt erst die
ersten drei Zeichen und schreibt sie dann groß. Gelesen wird von innen nach
außen.

**Zusammensetzen mit \`+\` hat eine Falle.** Ist ein Teil NULL, ist das ganze
Ergebnis NULL:

\`\`\`sql
SELECT Name + N', ' + Stadt AS Zeile FROM Kunden;
\`\`\`

Bei Elif Yilmaz, die keine Stadt hinterlegt hat, steht danach nicht
„Elif Yilmaz, “, sondern gar nichts. \`CONCAT(Name, N', ', Stadt)\` behandelt
NULL dagegen wie leeren Text. Welche Variante richtig ist, hängt von der Frage
ab – nur wissen sollte man es. In Lektion 4 kommt mit \`COALESCE\` ein dritter
Weg dazu.
`.trim(),
      aufgaben: [
        {
          slug: 'a-text-plus-null',
          art: 'EINFACHAUSWAHL',
          titel: 'Ein Teil fehlt',
          aufgabenstellung:
            "Was liefert `Name + N', ' + Stadt` für Elif Yilmaz, bei der Stadt NULL ist?",
          nutzlast: {
            optionen: ['NULL', 'Elif Yilmaz, ', 'Elif Yilmaz', 'Die Abfrage bricht ab.'],
            richtig: 0,
            aufloesung:
              'Mit + gilt: Ein unbekannter Teil macht das ganze Ergebnis unbekannt. Es gibt keine ' +
              'Fehlermeldung, die Zelle ist einfach leer. CONCAT würde NULL dagegen wie leeren ' +
              'Text behandeln.',
          },
          hinweise: [
            'Was ergibt „etwas Bekanntes plus etwas Unbekanntes“?',
            'Erinnere dich an NULL aus Modul 1: unbekannt, nicht leer.',
          ],
          schwierigkeit: 3,
          konzepte: ['textfunktionen', 'null-bedeutung'],
        },
        {
          slug: 'a-kuerzel-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Kürzel für den Dienstplan',
          aufgabenstellung:
            'Für den Dienstplan bekommt jede Person ein Kürzel aus den ersten drei Buchstaben ' +
            'ihres Namens in Großbuchstaben. Schreibe eine Abfrage, die Name und „Kuerzel“ für ' +
            'alle Mitarbeitenden liefert.',
          startSql: 'SELECT Name,\nFROM Mitarbeitende;\n',
          loesungSql: 'SELECT Name, UPPER(LEFT(Name, 3)) AS Kuerzel FROM Mitarbeitende;',
          loesungsErklaerung:
            'LEFT nimmt die ersten drei Zeichen, UPPER schreibt sie groß. Gelesen wird von innen ' +
            'nach außen. Die umgekehrte Schachtelung LEFT(UPPER(Name), 3) liefert dasselbe.',
          erwartetesErgebnis: {
            spalten: ['Name', 'Kuerzel'],
            zeilen: [
              ['Katrin Storz', 'KAT'],
              ['Tobias Renner', 'TOB'],
              ['Miriam Hoff', 'MIR'],
              ['Paul Denk', 'PAU'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Zwei Schritte: ein Stück abschneiden und großschreiben.',
            'LEFT(Text, Anzahl) liefert den Anfang eines Textes.',
            'Funktionen lassen sich ineinander schreiben.',
          ],
          schwierigkeit: 2,
          konzepte: ['textfunktionen', 'berechnete-spalten'],
        },
        {
          slug: 'a-len-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Wie lang ist ein Name?',
          aufgabenstellung:
            'Sag das Ergebnis voraus: `SELECT Name, LEN(Name) AS Laenge FROM Mitarbeitende WHERE ' +
            "Gewerk = N'Elektro'`. Leerzeichen zwischen Vor- und Nachname zählen mit.",
          erwartetesErgebnis: {
            spalten: ['Name', 'Laenge'],
            zeilen: [
              ['Katrin Storz', 12],
              ['Miriam Hoff', 11],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql:
            "SELECT Name, LEN(Name) AS Laenge FROM Mitarbeitende WHERE Gewerk = N'Elektro';",
          loesungsErklaerung:
            'Zwei Zeilen, weil nur zwei Personen im Gewerk Elektro arbeiten. „Katrin Storz“ hat ' +
            '6 + 1 + 5 = 12 Zeichen, „Miriam Hoff“ 6 + 1 + 4 = 11. Das Leerzeichen zählt mit.',
          hinweise: [
            'Wie viele Zeilen lässt das WHERE übrig?',
            'Zähle Buchstaben und Leerzeichen.',
          ],
          schwierigkeit: 2,
          konzepte: ['textfunktionen'],
        },
        {
          slug: 'a-text-bereinigen',
          art: 'MEHRFACHAUSWAHL',
          titel: 'Leerzeichen entfernen',
          aufgabenstellung:
            "In einer importierten Liste steht die Stadt als `N'  Mannheim  '` – mit " +
            'Leerzeichen davor und dahinter. Welche Ausdrücke liefern genau „Mannheim“?',
          nutzlast: {
            optionen: ['TRIM(Stadt)', 'LTRIM(RTRIM(Stadt))', 'UPPER(Stadt)', 'LEFT(Stadt, 8)'],
            richtig: [0, 1],
            aufloesung:
              'TRIM entfernt Leerzeichen an beiden Enden, LTRIM und RTRIM jeweils an einer Seite – ' +
              'zusammen dasselbe. UPPER ändert nur die Schreibweise. LEFT(Stadt, 8) nimmt die ' +
              'ersten acht Zeichen, also zwei Leerzeichen und „Mannhe“.',
          },
          hinweise: [
            'Welche Funktionen haben mit Leerzeichen zu tun?',
            'Was sind die ersten acht Zeichen, wenn vorne zwei Leerzeichen stehen?',
          ],
          schwierigkeit: 3,
          konzepte: ['textfunktionen'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-mit-datum-rechnen',
      titel: 'Mit Datum rechnen',
      leitfrage: 'Wie lange hat jeder Auftrag gedauert, und wann ist die Rechnung fällig?',
      dauerMinuten: 17,
      datensatz: 'handwerk',
      konzepte: ['datumsfunktionen', 'gruppierung'],
      lernziele: [
        'Mit DATEDIFF den Abstand zweier Daten in Tagen oder Monaten berechnen',
        'Mit DATEADD ein Datum um eine Frist verschieben',
        'Mit YEAR und MONTH nach Zeiträumen filtern und gruppieren',
      ],
      text: `
Mit Datumswerten lässt sich rechnen:

\`\`\`sql
SELECT AuftragId,
       DATEDIFF(day, Eingegangen, Abgeschlossen) AS Tage
FROM Auftraege
WHERE Abgeschlossen IS NOT NULL;
\`\`\`

\`DATEDIFF(Einheit, Anfang, Ende)\` zählt, wie viele Grenzen der Einheit
zwischen den beiden Daten liegen. **Die Reihenfolge zählt:** Steht das spätere
Datum vorne, wird das Ergebnis negativ – ohne Fehlermeldung.

**DATEDIFF zählt Grenzen, keine vollen Einheiten.** Vom 31. Januar zum
1. Februar ist es ein Tag, aber auch „ein Monat“, weil eine Monatsgrenze
dazwischenliegt. Für Fristen in Monaten ist das oft nicht die Antwort, die
man erwartet.

\`DATEADD(Einheit, Anzahl, Datum)\` verschiebt ein Datum, etwa um eine
Zahlungsfrist von 14 Tagen. \`YEAR(…)\` und \`MONTH(…)\` holen Teile heraus – zum
Filtern und zum Gruppieren:

\`\`\`sql
SELECT MONTH(Eingegangen) AS Monat, COUNT(*) AS Anzahl
FROM Auftraege
WHERE YEAR(Eingegangen) = 2026
GROUP BY MONTH(Eingegangen);
\`\`\`

Im GROUP BY steht derselbe Ausdruck wie im SELECT, nicht der Alias – SQL
Server gruppiert, bevor es die Spalten benennt (siehe Modul 2).
`.trim(),
      aufgaben: [
        {
          slug: 'a-dauer-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Wie lange hat es gedauert?',
          aufgabenstellung:
            'Schreibe eine Abfrage, die für jeden abgeschlossenen Auftrag die AuftragId und die ' +
            'Dauer in Tagen als „Tage“ liefert – vom Eingang bis zum Abschluss.',
          startSql: 'SELECT AuftragId,\nFROM Auftraege\n',
          loesungSql:
            'SELECT AuftragId, DATEDIFF(day, Eingegangen, Abgeschlossen) AS Tage FROM Auftraege ' +
            'WHERE Abgeschlossen IS NOT NULL;',
          loesungsErklaerung:
            'Offene Aufträge haben kein Abschlussdatum; DATEDIFF würde für sie NULL liefern. Das ' +
            'WHERE nimmt sie heraus. Der Rohrbruch wurde am selben Tag erledigt – 0 Tage.',
          erwartetesErgebnis: {
            spalten: ['AuftragId', 'Tage'],
            zeilen: [
              [1, 7],
              [2, 1],
              [3, 8],
              [5, 1],
              [6, 14],
              [8, 20],
              [10, 15],
              [11, 0],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Welche Aufträge haben überhaupt ein Abschlussdatum?',
            'DATEDIFF braucht eine Einheit, ein Anfangs- und ein Enddatum.',
            'Steht das spätere Datum an zweiter Stelle, wird das Ergebnis positiv.',
          ],
          schwierigkeit: 3,
          konzepte: ['datumsfunktionen', 'null-bedeutung'],
        },
        {
          slug: 'a-datediff-grenzen',
          art: 'EINFACHAUSWAHL',
          titel: 'Ein Tag, ein Monat?',
          aufgabenstellung: "Was liefert `DATEDIFF(month, '2026-01-31', '2026-02-01')`?",
          nutzlast: {
            optionen: ['1', '0', 'NULL', 'Die Abfrage bricht ab.'],
            richtig: 0,
            aufloesung:
              'DATEDIFF zählt Grenzen, keine vollen Einheiten. Zwischen den beiden Daten liegt ' +
              'der Monatswechsel – also 1, obwohl nur ein Tag vergangen ist.',
          },
          hinweise: [
            'Zählt DATEDIFF vergangene volle Monate oder überschrittene Monatsgrenzen?',
            'Liegt zwischen den beiden Daten ein Monatswechsel?',
          ],
          schwierigkeit: 4,
          konzepte: ['datumsfunktionen'],
        },
        {
          slug: 'a-monat-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Aufträge je Monat',
          aufgabenstellung:
            'Sag das Ergebnis voraus: `SELECT MONTH(Eingegangen) AS Monat, COUNT(*) AS Anzahl FROM ' +
            'Auftraege WHERE YEAR(Eingegangen) = 2026 GROUP BY MONTH(Eingegangen)`.',
          erwartetesErgebnis: {
            spalten: ['Monat', 'Anzahl'],
            zeilen: [
              [1, 5],
              [2, 3],
              [3, 3],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql:
            'SELECT MONTH(Eingegangen) AS Monat, COUNT(*) AS Anzahl FROM Auftraege WHERE ' +
            'YEAR(Eingegangen) = 2026 GROUP BY MONTH(Eingegangen);',
          loesungsErklaerung:
            'Der Auftrag vom November 2025 fällt durch das WHERE heraus. Von den übrigen elf ' +
            'gingen fünf im Januar ein, je drei im Februar und im März.',
          hinweise: ['Welcher Auftrag stammt nicht aus 2026?', 'Zähle die Eingangsdaten je Monat.'],
          schwierigkeit: 3,
          konzepte: ['datumsfunktionen', 'gruppierung'],
        },
        {
          slug: 'a-datediff-fehler',
          art: 'FEHLER_FINDEN',
          titel: 'Minus sieben Tage',
          aufgabenstellung:
            'Die Abfrage im Editor soll die Dauer der Aufträge 1 und 3 in Tagen liefern, zeigt ' +
            'aber -7 und -8. Finde den Fehler und korrigiere die Abfrage.',
          startSql:
            'SELECT AuftragId, DATEDIFF(day, Abgeschlossen, Eingegangen) AS Tage\nFROM Auftraege\n' +
            'WHERE AuftragId IN (1, 3);\n',
          loesungSql:
            'SELECT AuftragId, DATEDIFF(day, Eingegangen, Abgeschlossen) AS Tage FROM Auftraege ' +
            'WHERE AuftragId IN (1, 3);',
          loesungsErklaerung:
            'DATEDIFF rechnet vom zweiten zum dritten Argument. Steht das spätere Datum vorne, ' +
            'wird das Ergebnis negativ. Die Abfrage lief fehlerfrei – nur das Vorzeichen verriet ' +
            'den Fehler.',
          erwartetesErgebnis: {
            spalten: ['AuftragId', 'Tage'],
            zeilen: [
              [1, 7],
              [3, 8],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          hinweise: [
            'Ein negatives Ergebnis heißt: Das Ende liegt vor dem Anfang.',
            'Welches der beiden Daten ist das frühere?',
          ],
          schwierigkeit: 2,
          konzepte: ['datumsfunktionen'],
        },
        {
          slug: 'a-faellig-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Wann ist die Rechnung fällig?',
          aufgabenstellung:
            'Rechnungen sind 14 Tage nach Abschluss fällig. Schreibe eine Abfrage, die für alle ' +
            'Aufträge, die ab dem 1. Februar 2026 abgeschlossen wurden, die AuftragId und das ' +
            'Fälligkeitsdatum als „Faellig“ liefert.',
          startSql: 'SELECT AuftragId,\nFROM Auftraege\n',
          loesungSql:
            'SELECT AuftragId, DATEADD(day, 14, Abgeschlossen) AS Faellig FROM Auftraege WHERE ' +
            "Abgeschlossen >= '2026-02-01';",
          loesungsErklaerung:
            'DATEADD verschiebt das Abschlussdatum um 14 Tage. Offene Aufträge fallen von selbst ' +
            'heraus, weil NULL >= ein Datum nicht wahr ist. Der 1. Februar zählt mit – deshalb >=.',
          erwartetesErgebnis: {
            spalten: ['AuftragId', 'Faellig'],
            zeilen: [
              [2, new Date('2026-02-17T00:00:00Z')],
              [6, new Date('2026-03-18T00:00:00Z')],
              [8, new Date('2026-02-15T00:00:00Z')],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Welche Aufträge wurden ab dem 1. Februar abgeschlossen?',
            'DATEADD braucht eine Einheit, eine Anzahl und ein Datum.',
            'Gehört der 1. Februar selbst dazu?',
          ],
          schwierigkeit: 3,
          konzepte: ['datumsfunktionen', 'where-filter'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-null-ersetzen-und-umwandeln',
      titel: 'Fehlendes ersetzen, Typen umwandeln',
      leitfrage: 'Wie steht „keine Nummer“ statt einer leeren Zelle – und warum ist 7 / 2 hier 3?',
      dauerMinuten: 17,
      datensatz: 'handwerk',
      konzepte: ['null-ersetzen', 'typumwandlung-sql'],
      lernziele: [
        'Mit COALESCE fehlende Werte durch einen Ersatz zeigen',
        'Vorhersagen, dass die Division zweier ganzer Zahlen den Rest abschneidet',
        'Mit CAST in einen Datentyp umwandeln, der Nachkommastellen kennt',
      ],
      text: `
**Fehlende Werte ersetzen.** \`COALESCE\` nimmt den ersten Wert, der nicht NULL
ist:

\`\`\`sql
SELECT Name, COALESCE(Telefon, N'keine Nummer') AS Telefon
FROM Kunden;
\`\`\`

Die Tabelle bleibt, wie sie ist; nur die Anzeige bekommt einen Ersatz. Das
funktioniert auch mit Zahlen, etwa \`COALESCE(SUM(…), 0)\` für eine Kundin ohne
Aufträge.

**Ganze Zahlen teilen.** In SQL Server ergibt \`7 / 2\` nicht 3,5, sondern 3.
Sind beide Zahlen ganzzahlig, ist es auch das Ergebnis – der Rest wird ohne
Warnung abgeschnitten. Dasselbe gilt für \`AVG\` über eine Spalte vom Typ
\`int\`.

Abhilfe schafft eine Umwandlung:

\`\`\`sql
SELECT 7 / 2 AS A,
       CAST(7 AS decimal(4, 1)) / 2 AS B;
\`\`\`

\`A\` ist 3, \`B\` ist 3,5. \`CAST(Wert AS Typ)\` wandelt um; ist einer der beiden
Werte eine Kommazahl, rechnet SQL Server mit Nachkommastellen.
`.trim(),
      aufgaben: [
        {
          slug: 'a-coalesce-telefon',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Telefonliste ohne Lücken',
          aufgabenstellung:
            'Für die Telefonliste soll bei jeder Kundin und jedem Kunden etwas stehen. Schreibe ' +
            'eine Abfrage mit Name und „Telefon“; wo keine Nummer hinterlegt ist, soll „keine ' +
            'Nummer“ erscheinen.',
          startSql: 'SELECT Name,\nFROM Kunden;\n',
          loesungSql: "SELECT Name, COALESCE(Telefon, N'keine Nummer') AS Telefon FROM Kunden;",
          loesungsErklaerung:
            'COALESCE nimmt den ersten Wert, der nicht NULL ist. Bei Mehmet Kaya und Jonas ' +
            "Brandt ist das der Ersatztext. ISNULL(Telefon, N'keine Nummer') liefert hier " +
            'dasselbe.',
          erwartetesErgebnis: {
            spalten: ['Name', 'Telefon'],
            zeilen: [
              ['Anna Brandt', '0621 445566'],
              ['Mehmet Kaya', 'keine Nummer'],
              ['Sofia Adler', '0621 998877'],
              ['Bäckerei Lindner', '06221 33221'],
              ['Jonas Brandt', 'keine Nummer'],
              ['Praxis Dr. Weiß', '0621 112233'],
              ['Elif Yilmaz', '0621 776655'],
              ['Hausverwaltung Süd', '06232 44556'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Gesucht ist eine Funktion, die einen Ersatz für NULL einsetzt.',
            'Sie nimmt den ersten Wert, der nicht NULL ist.',
            'Die Spalte soll trotzdem „Telefon“ heißen.',
          ],
          schwierigkeit: 2,
          konzepte: ['null-ersetzen'],
        },
        {
          slug: 'a-coalesce-erster-wert',
          art: 'EINFACHAUSWAHL',
          titel: 'Der erste bekannte Wert',
          aufgabenstellung: "Was liefert `COALESCE(NULL, NULL, N'Ulm', N'Kiel')`?",
          nutzlast: {
            optionen: ['Ulm', 'Kiel', 'NULL', 'Ulm, Kiel'],
            richtig: 0,
            aufloesung:
              'COALESCE geht von links nach rechts und nimmt den ersten Wert, der nicht NULL ist. ' +
              'Das ist „Ulm“; „Kiel“ wird gar nicht mehr betrachtet.',
          },
          hinweise: [
            'In welcher Richtung geht COALESCE die Werte durch?',
            'Gesucht ist der erste Wert, der nicht NULL ist – nicht alle.',
          ],
          schwierigkeit: 2,
          konzepte: ['null-ersetzen', 'null-bedeutung'],
        },
        {
          slug: 'a-ganzzahl-division',
          art: 'EINFACHAUSWAHL',
          titel: 'Sieben durch zwei',
          aufgabenstellung: 'Was liefert `SELECT 7 / 2` in SQL Server?',
          nutzlast: {
            optionen: ['3', '3.5', '4', 'Die Abfrage bricht ab.'],
            richtig: 0,
            aufloesung:
              'Beide Zahlen sind ganzzahlig, also ist es auch das Ergebnis. Der Rest wird ' +
              'abgeschnitten, nicht gerundet – deshalb 3 und nicht 4.',
          },
          hinweise: [
            'Welchen Typ haben 7 und 2?',
            'Wird bei ganzen Zahlen gerundet oder abgeschnitten?',
          ],
          schwierigkeit: 3,
          konzepte: ['typumwandlung-sql'],
        },
        {
          slug: 'a-cast-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Mit und ohne Umwandlung',
          aufgabenstellung:
            'Sag das Ergebnis voraus: `SELECT 7 / 2 AS A, CAST(7 AS decimal(4, 1)) / 2 AS B`.',
          erwartetesErgebnis: {
            spalten: ['A', 'B'],
            zeilen: [[3, 3.5]],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql: 'SELECT 7 / 2 AS A, CAST(7 AS decimal(4, 1)) / 2 AS B;',
          loesungsErklaerung:
            'A teilt zwei ganze Zahlen und schneidet ab: 3. Bei B ist die 7 vorher eine Kommazahl ' +
            'geworden; damit rechnet SQL Server mit Nachkommastellen und liefert 3,5.',
          hinweise: [
            'Eine Zeile, zwei Spalten. Welche Rechnung ist rein ganzzahlig?',
            'Was ändert sich, wenn einer der beiden Werte eine Kommazahl ist?',
          ],
          schwierigkeit: 3,
          konzepte: ['typumwandlung-sql'],
        },
        {
          slug: 'a-avg-ganzzahl',
          art: 'FREITEXT',
          titel: 'Ein Durchschnitt ohne Komma',
          aufgabenstellung:
            'Die MitarbeiterIds sind 1, 2, 3 und 4. Trotzdem liefert `SELECT AVG(MitarbeiterId) ' +
            'FROM Mitarbeitende` die 2 und nicht 2,5. Erkläre, warum, und wie man 2,5 bekäme.',
          nutzlast: {
            erwarteteStichworte: ['int', 'CAST'],
            musterantwort:
              'MitarbeiterId ist vom Typ int. AVG über eine int-Spalte liefert wieder int und ' +
              'schneidet die Nachkommastellen ab. Mit AVG(CAST(MitarbeiterId AS decimal(5, 2))) ' +
              'rechnet SQL Server mit Kommazahlen und liefert 2,5.',
          },
          hinweise: [
            'Welchen Datentyp hat die Spalte laut Schema-Explorer?',
            'Was passiert bei ganzen Zahlen mit dem Rest – auch beim Durchschnitt?',
          ],
          schwierigkeit: 4,
          konzepte: ['typumwandlung-sql', 'aggregatfunktion'],
        },
        {
          slug: 'a-umsatz-je-kunde-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Übertragen: Umsatz je Kunde',
          aufgabenstellung:
            'Für die Kundenübersicht soll jede Kundin und jeder Kunde mit dem Gesamtumsatz ' +
            'erscheinen – Summe aus Menge mal Einzelpreis über alle Positionen ihrer Aufträge. ' +
            'Wer noch keinen Umsatz hat, bekommt 0 statt einer leeren Zelle. Spalten: Name und ' +
            '„Umsatz“.',
          startSql: 'SELECT k.Name,\nFROM Kunden AS k\n',
          loesungSql:
            'SELECT k.Name, COALESCE(SUM(p.Menge * p.Einzelpreis), 0) AS Umsatz FROM Kunden AS k ' +
            'LEFT JOIN Auftraege AS a ON a.KundeId = k.KundeId LEFT JOIN Positionen AS p ON ' +
            'p.AuftragId = a.AuftragId GROUP BY k.Name;',
          loesungsErklaerung:
            'Die beiden LEFT JOINs aus Modul 3 sorgen dafür, dass auch Elif Yilmaz ohne Auftrag ' +
            'im Ergebnis bleibt. Ihre Summe ist NULL – COALESCE macht daraus 0. Mit INNER JOIN ' +
            'fehlte sie ganz.',
          erwartetesErgebnis: {
            spalten: ['Name', 'Umsatz'],
            zeilen: [
              ['Anna Brandt', 477.85],
              ['Mehmet Kaya', 253.6],
              ['Sofia Adler', 35],
              ['Bäckerei Lindner', 1390.5],
              ['Jonas Brandt', 412.5],
              ['Praxis Dr. Weiß', 1264.4],
              ['Elif Yilmaz', 0],
              ['Hausverwaltung Süd', 898.1],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Wer keine Aufträge hat, soll trotzdem erscheinen. Welcher JOIN behält solche Zeilen?',
            'Der Weg führt von Kunden über Auftraege zu Positionen.',
            'Die Summe einer Kundin ohne Positionen ist NULL. Was macht daraus eine 0?',
          ],
          schwierigkeit: 5,
          konzepte: ['null-ersetzen', 'left-join', 'aggregatfunktion'],
        },
      ],
    },
  ],
};
