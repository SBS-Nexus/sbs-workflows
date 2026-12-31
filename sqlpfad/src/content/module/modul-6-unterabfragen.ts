import type { Modul } from '../typen';

/**
 * Modul 6 – Unterabfragen und CTEs.
 *
 * Modul 3 hat die Unterabfrage als einzelnen Wert eingeführt. Hier wird sie
 * zum Werkzeug für Fragen wie „Wer hat keinen Auftrag?“ und „Gibt es
 * mindestens einen offenen?“. Eine Stelle ist bewusst gesetzt:
 *
 * NOT IN mit einer Unterabfrage, die NULL enthält, liefert gar nichts. Das
 * ist die heimtückischste Falle des Moduls, weil die Abfrage fehlerfrei
 * läuft und plausibel leer aussieht. Sie bekommt eine Vorhersage und eine
 * Erklärung – und NOT EXISTS als robuste Alternative.
 */
export const MODUL_6: Modul = {
  slug: 'modul-unterabfragen-und-ctes',
  titel: 'Unterabfragen und CTEs',
  beschreibung:
    'Fragen in Schritten beantworten: Listen aus Unterabfragen, „gibt es mindestens einen?“, ' +
    'benannte Zwischenergebnisse und Ergebnisse, die sich kombinieren lassen.',

  lektionen: [
    // -----------------------------------------------------------------
    {
      slug: 'lektion-unterabfrage-als-liste',
      titel: 'Unterabfragen als Liste',
      leitfrage: 'Welche Kundinnen haben noch nie einen Auftrag erteilt?',
      dauerMinuten: 17,
      datensatz: 'handwerk',
      konzepte: ['unterabfrage', 'not-in-und-null'],
      lernziele: [
        'Mit IN und einer Unterabfrage nach einer Liste von Werten filtern',
        'Mit NOT IN finden, was in einer anderen Tabelle fehlt',
        'Erklären, warum NOT IN nichts liefert, sobald die Unterabfrage NULL enthält',
      ],
      text: `
Eine Unterabfrage darf mehr als einen Wert liefern, wenn der Operator eine
Liste verträgt. Mit \`IN\`:

\`\`\`sql
SELECT Bezeichnung
FROM Auftraege
WHERE KundeId IN (SELECT KundeId FROM Kunden WHERE Stadt = N'Mannheim');
\`\`\`

Die innere Abfrage liefert die Nummern aller Kundinnen aus Mannheim, die
äußere nimmt jeden Auftrag, dessen KundeId in dieser Liste steht.

Mit \`NOT IN\` fragt man umgekehrt, was **nicht** vorkommt – etwa Kundinnen ohne
Auftrag:

\`\`\`sql
SELECT Name
FROM Kunden
WHERE KundeId NOT IN (SELECT KundeId FROM Auftraege);
\`\`\`

**Die gefährlichste Falle dieses Moduls:** Steht in der Liste einer NOT
IN-Unterabfrage auch nur ein NULL, liefert die ganze Abfrage keine einzige
Zeile. \`x NOT IN (1, NULL)\` heißt „x ist nicht 1 und x ist nicht unbekannt“ –
und ob x ungleich einem unbekannten Wert ist, weiß niemand. Das Ergebnis ist
nie wahr, nur unbekannt. Die Abfrage läuft fehlerfrei und sieht plausibel leer
aus.

Abhilfe: in der Unterabfrage \`WHERE … IS NOT NULL\` ergänzen – oder gleich
\`NOT EXISTS\` aus der nächsten Lektion verwenden.
`.trim(),
      aufgaben: [
        {
          slug: 'a-in-liste-lesen',
          art: 'EINFACHAUSWAHL',
          titel: 'Was steht in der Klammer?',
          aufgabenstellung:
            "In `WHERE KundeId IN (SELECT KundeId FROM Kunden WHERE Stadt = N'Mannheim')` wird " +
            'zuerst die Klammer ausgewertet. Was liefert sie?',
          nutzlast: {
            optionen: [
              'Die Namen aller Kundinnen und Kunden aus Mannheim.',
              'Die Nummern aller Kundinnen und Kunden aus Mannheim.',
              'Die Aufträge aller Kundinnen und Kunden aus Mannheim.',
              'Nur die erste passende Nummer.',
            ],
            richtig: 1,
            aufloesung:
              'Im SELECT der Klammer steht nur KundeId, also entsteht eine Liste von Nummern: ' +
              '1, 3 und 5. Die äußere Abfrage vergleicht jede Zeile mit dieser Liste.',
          },
          hinweise: [
            'Lies in der Klammer nur, was hinter SELECT steht.',
            'IN verträgt mehrere Werte. Eine einzelne Zahl braucht es dafür nicht.',
          ],
          schwierigkeit: 2,
          konzepte: ['unterabfrage'],
        },
        {
          slug: 'a-in-unterabfrage-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Aufträge aus Mannheim',
          aufgabenstellung:
            'Schreibe eine Abfrage, die die Bezeichnung aller Aufträge liefert, die von ' +
            'Kundinnen und Kunden aus Mannheim stammen. Verwende eine Unterabfrage mit IN.',
          startSql: 'SELECT Bezeichnung\nFROM Auftraege\nWHERE KundeId IN (\n',
          loesungSql:
            "SELECT Bezeichnung FROM Auftraege WHERE KundeId IN (SELECT KundeId FROM Kunden WHERE Stadt = N'Mannheim');",
          loesungsErklaerung:
            'Die innere Abfrage liefert die Nummern 1, 3 und 5. Jeder Auftrag mit einer dieser ' +
            'Nummern kommt ins Ergebnis. Mit = statt IN gäbe es Fehler 512 aus Modul 3.',
          erwartetesErgebnis: {
            spalten: ['Bezeichnung'],
            zeilen: [
              ['Steckdosen im Wohnzimmer erneuern'],
              ['Tropfenden Wasserhahn abdichten'],
              ['Heizung macht Geräusche'],
              ['Neues Waschbecken einbauen'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          hinweise: [
            'Zuerst die Frage für sich: Welche KundeIds gehören zu Mannheim?',
            'Diese Liste kommt in Klammern hinter IN.',
            'Die innere Abfrage liefert nur eine Spalte: KundeId.',
          ],
          schwierigkeit: 3,
          konzepte: ['unterabfrage', 'bereich-und-liste'],
        },
        {
          slug: 'a-not-in-ohne-auftrag',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Noch nie beauftragt',
          aufgabenstellung:
            'Schreibe eine Abfrage, die die Namen aller Kundinnen und Kunden liefert, für die es ' +
            'keinen einzigen Auftrag gibt. Verwende eine Unterabfrage mit NOT IN.',
          startSql: 'SELECT Name\nFROM Kunden\nWHERE KundeId NOT IN (\n',
          loesungSql:
            'SELECT Name FROM Kunden WHERE KundeId NOT IN (SELECT KundeId FROM Auftraege);',
          loesungsErklaerung:
            'Die Unterabfrage liefert alle KundeIds, die in Aufträgen vorkommen. Elif Yilmaz ist ' +
            'nicht darunter. Hier geht NOT IN gut, weil KundeId in Auftraege nie NULL ist – ' +
            'die Spalte ist als NOT NULL angelegt.',
          erwartetesErgebnis: {
            spalten: ['Name'],
            zeilen: [['Elif Yilmaz']],
          },
          vergleich: { reihenfolgeZaehlt: false },
          hinweise: [
            'Welche KundeIds kommen in Auftraege überhaupt vor?',
            'Gesucht ist, was in dieser Liste nicht steht.',
          ],
          schwierigkeit: 3,
          konzepte: ['unterabfrage', 'not-in-und-null'],
        },
        {
          slug: 'a-not-in-null-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Wer wohnt woanders?',
          aufgabenstellung:
            'Seit 2025 sind Jonas Brandt (Mannheim) und Elif Yilmaz (ohne Stadt) dazugekommen. ' +
            'Sag das Ergebnis voraus: `SELECT Name FROM Kunden WHERE Stadt NOT IN (SELECT Stadt ' +
            "FROM Kunden WHERE KundeSeit >= '2025-01-01')`.",
          erwartetesErgebnis: {
            spalten: ['Name'],
            zeilen: [],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql:
            "SELECT Name FROM Kunden WHERE Stadt NOT IN (SELECT Stadt FROM Kunden WHERE KundeSeit >= '2025-01-01');",
          loesungsErklaerung:
            'Keine einzige Zeile. Die Unterabfrage liefert Mannheim und NULL. Für Weinheim fragt ' +
            'NOT IN: „ungleich Mannheim und ungleich unbekannt?“ – das Zweite ist nie wahr, nur ' +
            'unbekannt. Also fällt jede Zeile heraus, ohne dass eine Fehlermeldung erscheint.',
          hinweise: [
            'Welche Werte liefert die Unterabfrage – auch der von Elif Yilmaz?',
            'Ist „Weinheim ist ungleich unbekannt“ wahr, falsch oder unbekannt?',
          ],
          schwierigkeit: 5,
          konzepte: ['not-in-und-null', 'dreiwertige-logik'],
        },
        {
          slug: 'a-not-in-null-erklaeren',
          art: 'FEHLER_ERKLAEREN',
          titel: 'Plausibel leer',
          aufgabenstellung:
            'Die Abfrage aus der vorigen Aufgabe läuft fehlerfrei, liefert aber keine Zeile, ' +
            'obwohl es Kundinnen außerhalb Mannheims gibt. Erkläre, woran das liegt ' +
            'und wie man die Abfrage richtig schreibt.',
          nutzlast: {
            erwarteteStichworte: ['NULL', 'IS NOT NULL'],
            musterantwort:
              'Die Unterabfrage enthält ein NULL, weil Elif Yilmaz keine Stadt hat. NOT IN prüft ' +
              'für jede Zeile „ungleich allen Werten der Liste“, und der Vergleich mit NULL ist nie ' +
              'wahr, sondern unbekannt. Deshalb fällt jede Zeile heraus. Richtig wird es mit ' +
              'WHERE Stadt IS NOT NULL in der Unterabfrage oder mit NOT EXISTS.',
          },
          hinweise: [
            'Führe die Unterabfrage für sich aus. Was steht in der zweiten Zeile?',
            'Was ergibt ein Vergleich mit NULL?',
          ],
          schwierigkeit: 5,
          konzepte: ['not-in-und-null', 'null-bedeutung'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-exists',
      titel: 'Gibt es mindestens einen?',
      leitfrage: 'Welche Kundinnen haben gerade einen offenen Auftrag?',
      dauerMinuten: 17,
      datensatz: 'handwerk',
      konzepte: ['exists', 'unterabfrage'],
      lernziele: [
        'Mit EXISTS prüfen, ob es zu einer Zeile mindestens eine passende Zeile gibt',
        'Eine Unterabfrage mit der äußeren Abfrage verknüpfen',
        'NOT EXISTS als NULL-sichere Form von „gibt es nicht“ verwenden',
      ],
      text: `
\`EXISTS\` fragt nur: Liefert die Unterabfrage mindestens eine Zeile?

\`\`\`sql
SELECT k.Name
FROM Kunden AS k
WHERE EXISTS (
  SELECT 1
  FROM Auftraege AS a
  WHERE a.KundeId = k.KundeId
    AND a.Abgeschlossen IS NULL
);
\`\`\`

Neu ist die Zeile \`a.KundeId = k.KundeId\`: Die innere Abfrage bezieht sich auf
die Zeile, die außen gerade geprüft wird. Für jede Kundin läuft sie gedanklich
einmal – mit genau deren Nummer. Man nennt das eine **korrelierte
Unterabfrage**.

Was im inneren SELECT steht, ist gleichgültig; EXISTS schaut nur, ob es eine
Zeile gibt. \`SELECT 1\` macht das sichtbar.

**\`NOT EXISTS\` ist die verlässliche Form von „gibt es nicht“.** Es fragt pro
Zeile „gibt es keine passende?“ und kennt die NULL-Falle von NOT IN nicht:
Eine Zeile mit NULL passt einfach nicht zur Bedingung, statt das Ergebnis
unbekannt zu machen.
`.trim(),
      aufgaben: [
        {
          slug: 'a-exists-select-1',
          art: 'EINFACHAUSWAHL',
          titel: 'Warum SELECT 1?',
          aufgabenstellung:
            'In EXISTS-Unterabfragen steht oft `SELECT 1` statt einer Spalte. Warum funktioniert ' +
            'das?',
          nutzlast: {
            optionen: [
              'EXISTS prüft nur, ob es eine Zeile gibt – welche Spalten sie hat, ist gleichgültig.',
              'Die 1 steht in SQL für „wahr“.',
              'Mit einer Spalte gäbe es einen Fehler.',
              'SQL Server liest dann nur die erste Zeile der Tabelle.',
            ],
            richtig: 0,
            aufloesung:
              'EXISTS liefert wahr, sobald die Unterabfrage eine Zeile hat. Was in dieser Zeile ' +
              'steht, wird nie angesehen. SELECT 1 macht das beim Lesen deutlich; SELECT * ginge ' +
              'ebenso.',
          },
          hinweise: [
            'Was genau prüft EXISTS – den Inhalt oder das Vorhandensein?',
            'Würde sich das Ergebnis ändern, wenn dort SELECT * stünde?',
          ],
          schwierigkeit: 3,
          konzepte: ['exists'],
        },
        {
          slug: 'a-exists-reihenfolge',
          art: 'REIHENFOLGE',
          titel: 'Eine korrelierte Unterabfrage bauen',
          aufgabenstellung:
            'Bring die Teile in die richtige Reihenfolge, sodass eine Abfrage entsteht, die alle ' +
            'Kundinnen und Kunden ohne Auftrag liefert.',
          nutzlast: {
            optionen: [
              'SELECT k.Name',
              'FROM Kunden AS k',
              'WHERE NOT EXISTS (',
              'SELECT 1 FROM Auftraege AS a',
              'WHERE a.KundeId = k.KundeId)',
            ],
            richtig: [0, 1, 2, 3, 4],
            aufloesung:
              'Außen steht eine gewöhnliche Abfrage auf Kunden. Im WHERE folgt NOT EXISTS mit ' +
              'einer Unterabfrage, deren eigene Bedingung auf k.KundeId verweist – den Alias von ' +
              'außen. Erst dadurch fragt sie je Kundin.',
          },
          hinweise: [
            'Die äußere Abfrage beginnt wie jede andere.',
            'Die innere Bedingung braucht den Alias k – er muss vorher eingeführt sein.',
          ],
          schwierigkeit: 3,
          konzepte: ['exists', 'unterabfrage'],
        },
        {
          slug: 'a-exists-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Gerade in Arbeit',
          aufgabenstellung:
            'Schreibe eine Abfrage mit EXISTS, die die Namen aller Kundinnen und Kunden liefert, ' +
            'für die es mindestens einen offenen Auftrag gibt (ohne Abschlussdatum).',
          startSql: 'SELECT k.Name\nFROM Kunden AS k\nWHERE EXISTS (\n',
          loesungSql:
            'SELECT k.Name FROM Kunden AS k WHERE EXISTS (SELECT 1 FROM Auftraege AS a WHERE a.KundeId = k.KundeId AND a.Abgeschlossen IS NULL);',
          loesungsErklaerung:
            'Die innere Abfrage sucht zu jeder Kundin einen offenen Auftrag. Gibt es einen, kommt ' +
            'die Kundin ins Ergebnis – genau einmal, auch wenn sie mehrere offene Aufträge hätte. ' +
            'Ein JOIN würde sie in diesem Fall mehrfach liefern.',
          erwartetesErgebnis: {
            spalten: ['Name'],
            zeilen: [
              ['Sofia Adler'],
              ['Jonas Brandt'],
              ['Praxis Dr. Weiß'],
              ['Hausverwaltung Süd'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          hinweise: [
            'Die innere Abfrage braucht zwei Bedingungen: dieselbe Kundin und kein Abschlussdatum.',
            'Die Verbindung nach außen ist die KundeId.',
            'Was im inneren SELECT steht, ist für EXISTS gleichgültig.',
          ],
          schwierigkeit: 4,
          konzepte: ['exists'],
        },
        {
          slug: 'a-not-exists-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Gerade frei',
          aufgabenstellung:
            'Schreibe eine Abfrage mit NOT EXISTS, die die Namen aller Mitarbeitenden liefert, ' +
            'die im Moment keinen offenen Auftrag haben.',
          startSql: 'SELECT m.Name\nFROM Mitarbeitende AS m\nWHERE NOT EXISTS (\n',
          loesungSql:
            'SELECT m.Name FROM Mitarbeitende AS m WHERE NOT EXISTS (SELECT 1 FROM Auftraege AS a WHERE a.MitarbeiterId = m.MitarbeiterId AND a.Abgeschlossen IS NULL);',
          loesungsErklaerung:
            'Offen sind die Aufträge 4, 7, 9 und 12. Zwei davon haben noch niemanden zugeteilt ' +
            '(MitarbeiterId NULL), die anderen beiden Tobias Renner und Paul Denk. NOT EXISTS ' +
            'stört sich an den NULL-Zeilen nicht – sie passen einfach zu niemandem.',
          erwartetesErgebnis: {
            spalten: ['Name'],
            zeilen: [['Katrin Storz'], ['Miriam Hoff']],
          },
          vergleich: { reihenfolgeZaehlt: false },
          hinweise: [
            'Gesucht sind Personen, zu denen es keinen offenen Auftrag gibt.',
            'Die Verbindung nach außen ist die MitarbeiterId.',
            'Offen heißt: kein Abschlussdatum.',
          ],
          schwierigkeit: 4,
          konzepte: ['exists', 'not-in-und-null'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-zwischenergebnisse-mit-with',
      titel: 'Zwischenergebnisse mit WITH',
      leitfrage:
        'Welche Aufträge liegen über 400 Euro – ohne eine Abfrage in der Abfrage zu verstecken?',
      dauerMinuten: 17,
      datensatz: 'handwerk',
      konzepte: ['cte', 'gruppierung'],
      lernziele: [
        'Mit WITH ein benanntes Zwischenergebnis anlegen und weiterverwenden',
        'Eine Auswertung in lesbare Schritte zerlegen: erst rechnen, dann filtern und verbinden',
        'Erkennen, dass jede Spalte eines Zwischenergebnisses einen Namen braucht',
      ],
      text: `
Manche Fragen haben zwei Schritte: erst je Auftrag summieren, dann die großen
heraussuchen und mit der Bezeichnung zeigen. Mit \`WITH\` bekommt der erste
Schritt einen Namen:

\`\`\`sql
WITH Summen AS (
  SELECT AuftragId, SUM(Menge * Einzelpreis) AS Gesamt
  FROM Positionen
  GROUP BY AuftragId
)
SELECT a.Bezeichnung, s.Gesamt
FROM Summen AS s
JOIN Auftraege AS a ON a.AuftragId = s.AuftragId
WHERE s.Gesamt > 400;
\`\`\`

\`Summen\` heißt **Common Table Expression**, kurz CTE. In der Abfrage danach
verhält sie sich wie eine Tabelle: Man kann sie filtern, verbinden und
gruppieren. Gespeichert wird nichts – die CTE gilt nur für die eine Abfrage,
die direkt folgt.

Zwei Regeln:

- **Jede Spalte braucht einen Namen.** \`SUM(Menge * Einzelpreis)\` ohne \`AS\`
  hat keinen; SQL Server meldet dann Fehler 8155.
- **Weitere CTEs werden mit Komma angehängt:** \`WITH A AS (…), B AS (…)\` –
  und B darf A schon verwenden.
`.trim(),
      aufgaben: [
        {
          slug: 'a-cte-aussagen',
          art: 'MEHRFACHAUSWAHL',
          titel: 'Was eine CTE ist',
          aufgabenstellung: 'Welche Aussagen über CTEs mit WITH treffen zu?',
          nutzlast: {
            optionen: [
              'Eine CTE gilt nur für die eine Abfrage, die direkt folgt.',
              'Eine CTE legt eine Tabelle an, die danach dauerhaft bestehen bleibt.',
              'Jede Spalte einer CTE braucht einen Namen.',
              'In der folgenden Abfrage lässt sich eine CTE wie eine Tabelle verbinden und filtern.',
            ],
            richtig: [0, 2, 3],
            aufloesung:
              'Eine CTE ist ein benanntes Zwischenergebnis für genau eine Abfrage. Gespeichert wird ' +
              'nichts; wer ein dauerhaftes Ergebnis braucht, legt eine Tabelle oder eine Sicht an.',
          },
          hinweise: [
            'Was passiert mit einer CTE, nachdem die Abfrage gelaufen ist?',
            'Wie spricht die folgende Abfrage eine Spalte der CTE an?',
          ],
          schwierigkeit: 3,
          konzepte: ['cte'],
        },
        {
          slug: 'a-cte-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Aufträge im Gewerk Elektro',
          aufgabenstellung:
            'Sag das Ergebnis voraus: `WITH Elektro AS (SELECT MitarbeiterId, Name FROM ' +
            "Mitarbeitende WHERE Gewerk = N'Elektro') SELECT e.Name, COUNT(*) AS Auftraege FROM " +
            'Elektro AS e JOIN Auftraege AS a ON a.MitarbeiterId = e.MitarbeiterId GROUP BY e.Name`.',
          erwartetesErgebnis: {
            spalten: ['Name', 'Auftraege'],
            zeilen: [
              ['Katrin Storz', 3],
              ['Miriam Hoff', 2],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql:
            "WITH Elektro AS (SELECT MitarbeiterId, Name FROM Mitarbeitende WHERE Gewerk = N'Elektro') SELECT e.Name, COUNT(*) AS Auftraege FROM Elektro AS e JOIN Auftraege AS a ON a.MitarbeiterId = e.MitarbeiterId GROUP BY e.Name;",
          loesungsErklaerung:
            'Die CTE enthält zwei Personen. Katrin Storz ist für die Aufträge 1, 6 und 10 ' +
            'eingeteilt, Miriam Hoff für 3 und 8. Aufträge ohne Zuteilung passen zu niemandem.',
          hinweise: [
            'Wer gehört zum Gewerk Elektro?',
            'Zähle für diese Personen die Aufträge in Auftraege.',
          ],
          schwierigkeit: 3,
          konzepte: ['cte', 'gruppierung'],
        },
        {
          slug: 'a-cte-spaltenname-fehler',
          art: 'FEHLER_FINDEN',
          titel: 'Fehler 8155',
          aufgabenstellung:
            'Die Abfrage im Editor soll alle Aufträge mit einer Summe unter 100 Euro liefern und ' +
            'bricht mit Fehler 8155 ab: „No column name was specified for column 2 of Summen“. ' +
            'Finde den Fehler und korrigiere die Abfrage; die Summe soll „Gesamt“ heißen.',
          startSql:
            'WITH Summen AS (\n  SELECT AuftragId, SUM(Menge * Einzelpreis)\n  FROM Positionen\n  ' +
            'GROUP BY AuftragId\n)\nSELECT AuftragId, Gesamt\nFROM Summen\nWHERE Gesamt < 100;\n',
          loesungSql:
            'WITH Summen AS (SELECT AuftragId, SUM(Menge * Einzelpreis) AS Gesamt FROM Positionen GROUP BY AuftragId) SELECT AuftragId, Gesamt FROM Summen WHERE Gesamt < 100;',
          loesungsErklaerung:
            'In einer normalen Abfrage darf eine berechnete Spalte namenlos bleiben, in einer CTE ' +
            'nicht: Die folgende Abfrage muss sie ansprechen können. AS Gesamt gibt ihr den Namen, ' +
            'den das äußere SELECT erwartet.',
          erwartetesErgebnis: {
            spalten: ['AuftragId', 'Gesamt'],
            zeilen: [[4, 35]],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Die Meldung nennt Spalte 2 der CTE. Welche ist das?',
            'Unter welchem Namen will die äußere Abfrage diese Spalte ansprechen?',
          ],
          schwierigkeit: 3,
          konzepte: ['cte'],
        },
        {
          slug: 'a-cte-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Große Aufträge',
          aufgabenstellung:
            'Schreibe eine Abfrage mit WITH, die für alle Aufträge mit einer Positionssumme über ' +
            '400 Euro die Bezeichnung und die Summe als „Gesamt“ liefert.',
          startSql: 'WITH Summen AS (\n\n)\nSELECT\n',
          loesungSql:
            'WITH Summen AS (SELECT AuftragId, SUM(Menge * Einzelpreis) AS Gesamt FROM Positionen GROUP BY AuftragId) SELECT a.Bezeichnung, s.Gesamt FROM Summen AS s JOIN Auftraege AS a ON a.AuftragId = s.AuftragId WHERE s.Gesamt > 400;',
          loesungsErklaerung:
            'Der erste Schritt rechnet je Auftrag, der zweite filtert und holt die Bezeichnung ' +
            'dazu. Dasselbe ginge mit HAVING und einem JOIN in einer Abfrage – mit WITH lässt ' +
            'sich jeder Schritt einzeln lesen und prüfen.',
          erwartetesErgebnis: {
            spalten: ['Bezeichnung', 'Gesamt'],
            zeilen: [
              ['Beleuchtung Verkaufsraum erweitern', 1165],
              ['Neues Waschbecken einbauen', 412.5],
              ['Notbeleuchtung nachrüsten', 955],
              ['Treppenhauslicht auf Bewegungsmelder', 459.2],
              ['Rohrbruch im Keller', 438.9],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Erster Schritt: die Summe je AuftragId aus Positionen.',
            'Zweiter Schritt: das Zwischenergebnis mit Auftraege verbinden und filtern.',
            'Die Summenspalte braucht im ersten Schritt einen Namen.',
          ],
          schwierigkeit: 4,
          konzepte: ['cte', 'aggregatfunktion', 'inner-join'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-ergebnisse-kombinieren',
      titel: 'Ergebnisse kombinieren',
      leitfrage: 'Wie entsteht eine gemeinsame Kontaktliste aus Kundinnen und Team?',
      dauerMinuten: 16,
      datensatz: 'handwerk',
      konzepte: ['mengenoperationen'],
      lernziele: [
        'Mit UNION und UNION ALL die Zeilen zweier Abfragen untereinander stellen',
        'Mit EXCEPT und INTERSECT Unterschied und Überschneidung zweier Ergebnisse bilden',
        'Vorhersagen, dass UNION Doppelungen entfernt und UNION ALL nicht',
      ],
      text: `
Ein JOIN stellt Spalten nebeneinander. Mengenoperationen stellen **Zeilen
untereinander** oder vergleichen zwei Ergebnisse:

| Operation | liefert |
| --- | --- |
| \`A UNION B\` | alle Zeilen aus A und B, Doppelungen nur einmal |
| \`A UNION ALL B\` | alle Zeilen aus A und B, auch doppelte |
| \`A EXCEPT B\` | Zeilen aus A, die in B nicht vorkommen |
| \`A INTERSECT B\` | Zeilen, die in A und in B vorkommen |

\`\`\`sql
SELECT Name, N'Kunde' AS Rolle FROM Kunden
UNION ALL
SELECT Name, N'Team' FROM Mitarbeitende;
\`\`\`

Regeln: **Beide Teile brauchen gleich viele Spalten mit verträglichen Typen.**
Die Spaltennamen kommen aus dem ersten Teil. Ein ORDER BY steht, wenn
überhaupt, einmal ganz am Ende.

**UNION entfernt Doppelungen – auch innerhalb eines Teils.** Wer zählen will,
wie viele Zeilen es wirklich gibt, braucht UNION ALL. Und weil UNION dafür
erst vergleichen muss, ist UNION ALL bei großen Datenmengen deutlich
schneller.
`.trim(),
      aufgaben: [
        {
          slug: 'a-union-all-zaehlen',
          art: 'EINFACHAUSWAHL',
          titel: 'Wie viele Zeilen?',
          aufgabenstellung:
            "Wie viele Zeilen liefert `SELECT Stadt FROM Kunden WHERE Stadt = N'Mannheim' UNION ALL " +
            "SELECT Stadt FROM Kunden WHERE Stadt = N'Mannheim'`?",
          nutzlast: {
            optionen: ['6', '3', '1', '2'],
            richtig: 0,
            aufloesung:
              'Jeder Teil liefert drei Zeilen. UNION ALL stellt sie untereinander, ohne Doppelungen ' +
              'zu entfernen: sechs Zeilen. Mit UNION bliebe eine.',
          },
          hinweise: [
            'Wie viele Zeilen liefert jeder der beiden Teile für sich?',
            'Entfernt UNION ALL Doppelungen?',
          ],
          schwierigkeit: 2,
          konzepte: ['mengenoperationen'],
        },
        {
          slug: 'a-union-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Zweimal Mannheim',
          aufgabenstellung:
            'Drei Kundinnen wohnen in Mannheim. Sag das Ergebnis voraus: `SELECT Stadt FROM Kunden ' +
            "WHERE Stadt LIKE N'M%' UNION SELECT Stadt FROM Kunden WHERE Stadt = N'Mannheim'`.",
          erwartetesErgebnis: {
            spalten: ['Stadt'],
            zeilen: [['Mannheim']],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql:
            "SELECT Stadt FROM Kunden WHERE Stadt LIKE N'M%' UNION SELECT Stadt FROM Kunden WHERE Stadt = N'Mannheim';",
          loesungsErklaerung:
            'Beide Teile liefern dreimal Mannheim. UNION entfernt alle Doppelungen – auch die ' +
            'innerhalb eines Teils. Übrig bleibt eine einzige Zeile. Mit UNION ALL wären es sechs.',
          hinweise: [
            'Welche Städte beginnen mit M?',
            'Was macht UNION mit Zeilen, die mehrfach vorkommen?',
          ],
          schwierigkeit: 3,
          konzepte: ['mengenoperationen'],
        },
        {
          slug: 'a-union-spaltenzahl',
          art: 'EINFACHAUSWAHL',
          titel: 'Ungleiche Teile',
          aufgabenstellung:
            'Was passiert bei `SELECT Name, Stadt FROM Kunden UNION SELECT Name FROM Mitarbeitende`?',
          nutzlast: {
            optionen: [
              'Die Abfrage bricht ab, weil beide Teile gleich viele Spalten haben müssen.',
              'Für Mitarbeitende wird Stadt mit NULL aufgefüllt.',
              'Nur die Spalte Name wird kombiniert, Stadt fällt weg.',
              'Die Mitarbeitenden werden weggelassen.',
            ],
            richtig: 0,
            aufloesung:
              'UNION verlangt gleich viele Spalten. SQL Server füllt nichts auf und rät nichts – ' +
              'es meldet Fehler 205. Wer die Spalte braucht, schreibt im zweiten Teil NULL AS Stadt.',
          },
          hinweise: [
            'Zähle die Spalten in beiden Teilen.',
            'Füllt SQL Server fehlende Spalten von sich aus?',
          ],
          schwierigkeit: 2,
          konzepte: ['mengenoperationen'],
        },
        {
          slug: 'a-kontaktliste-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Eine gemeinsame Kontaktliste',
          aufgabenstellung:
            'Für den Jahresbrief soll eine Liste mit allen Namen entstehen: Kundinnen und Kunden ' +
            'mit der Rolle „Kunde“, Mitarbeitende mit der Rolle „Team“. Schreibe eine Abfrage mit ' +
            'den Spalten Name und Rolle.',
          startSql: "SELECT Name, N'Kunde' AS Rolle FROM Kunden\n",
          loesungSql:
            "SELECT Name, N'Kunde' AS Rolle FROM Kunden UNION ALL SELECT Name, N'Team' FROM Mitarbeitende;",
          loesungsErklaerung:
            'Beide Teile liefern zwei Spalten, die Namen stammen aus dem ersten Teil. UNION ALL ist ' +
            'hier die ehrliche Wahl: Eine Person, die zugleich Kundin und Mitarbeiterin wäre, ' +
            'soll in beiden Rollen erscheinen. UNION hätte hier dasselbe Ergebnis, weil die Rolle ' +
            'die Zeilen unterscheidet.',
          erwartetesErgebnis: {
            spalten: ['Name', 'Rolle'],
            zeilen: [
              ['Anna Brandt', 'Kunde'],
              ['Mehmet Kaya', 'Kunde'],
              ['Sofia Adler', 'Kunde'],
              ['Bäckerei Lindner', 'Kunde'],
              ['Jonas Brandt', 'Kunde'],
              ['Praxis Dr. Weiß', 'Kunde'],
              ['Elif Yilmaz', 'Kunde'],
              ['Hausverwaltung Süd', 'Kunde'],
              ['Katrin Storz', 'Team'],
              ['Tobias Renner', 'Team'],
              ['Miriam Hoff', 'Team'],
              ['Paul Denk', 'Team'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false, spaltennamenZaehlen: true },
          hinweise: [
            'Zwei Abfragen mit gleich vielen Spalten untereinander.',
            'Die Rolle ist ein fester Text je Teil.',
            'Die Spaltennamen kommen aus dem ersten Teil.',
          ],
          schwierigkeit: 3,
          konzepte: ['mengenoperationen'],
        },
        {
          slug: 'a-except-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Städte ohne offene Arbeit',
          aufgabenstellung:
            'Schreibe eine Abfrage mit EXCEPT, die alle Städte liefert, in denen Kundinnen oder ' +
            'Kunden wohnen, in denen aber gerade kein offener Auftrag läuft. Kundinnen ohne Stadt ' +
            'bleiben außen vor.',
          startSql: 'SELECT Stadt FROM Kunden WHERE Stadt IS NOT NULL\nEXCEPT\n',
          loesungSql:
            'SELECT Stadt FROM Kunden WHERE Stadt IS NOT NULL EXCEPT SELECT k.Stadt FROM Kunden AS k JOIN Auftraege AS a ON a.KundeId = k.KundeId WHERE a.Abgeschlossen IS NULL;',
          loesungsErklaerung:
            'Der erste Teil liefert alle Städte, der zweite die Städte mit offenem Auftrag: ' +
            'Mannheim, Ludwigshafen und Speyer. EXCEPT nimmt sie heraus und entfernt dabei ' +
            'Doppelungen. Übrig bleiben Weinheim und Heidelberg.',
          erwartetesErgebnis: {
            spalten: ['Stadt'],
            zeilen: [['Weinheim'], ['Heidelberg']],
          },
          vergleich: { reihenfolgeZaehlt: false },
          hinweise: [
            'Zweiter Teil: In welchen Städten gibt es einen Auftrag ohne Abschlussdatum?',
            'Dafür braucht es einen JOIN zwischen Kunden und Auftraege.',
            'EXCEPT nimmt aus dem ersten Ergebnis alles heraus, was im zweiten vorkommt.',
          ],
          schwierigkeit: 4,
          konzepte: ['mengenoperationen', 'inner-join'],
        },
      ],
    },
  ],
};
