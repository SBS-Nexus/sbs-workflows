import type { Konzept } from './typen';

/**
 * Die Begriffe, deren Beherrschung einzeln verfolgt wird.
 *
 * Sie sind kleiner geschnitten als Lektionen: „NULL" und „Dreiwertige Logik"
 * sind zwei Konzepte, obwohl sie in derselben Lektion vorkommen. Wer das erste
 * verstanden hat und beim zweiten stolpert, soll das zweite wiederholen und
 * nicht die ganze Lektion.
 *
 * Die Schwierigkeit ist eine Einschätzung für die Reihenfolge, kein Urteil
 * über die Person. Sie steuert, was zuerst drankommt.
 */
export const KONZEPTE: readonly Konzept[] = [
  // --- Modul 1: Tabellen und Daten ----------------------------------------
  {
    slug: 'tabelle-zeile-spalte',
    titel: 'Tabelle, Zeile, Spalte',
    beschreibung:
      'Eine Zeile ist ein Ding, eine Spalte eine Eigenschaft aller Dinge. Klingt banal und ist ' +
      'die Grundlage jeder späteren Entscheidung.',
    schwierigkeit: 1,
  },
  {
    slug: 'datentyp',
    titel: 'Datentypen',
    beschreibung:
      'Was in einer Spalte stehen darf – und wie sie sich beim Vergleichen und Rechnen verhält.',
    schwierigkeit: 2,
  },
  {
    slug: 'null-bedeutung',
    titel: 'NULL',
    beschreibung:
      'Kein Wert. Nicht null, nicht leerer Text, nicht „unbekannt gleich nichts". Der häufigste ' +
      'Irrtum überhaupt.',
    schwierigkeit: 2,
  },
  {
    slug: 'dreiwertige-logik',
    titel: 'Wahr, falsch, unbekannt',
    beschreibung:
      'Ein Vergleich mit NULL ergibt weder wahr noch falsch. Deshalb greift WHERE dort nicht.',
    schwierigkeit: 3,
  },
  {
    slug: 'primaerschluessel',
    titel: 'Primärschlüssel',
    beschreibung: 'Die Spalte, die eine Zeile eindeutig benennt.',
    schwierigkeit: 1,
  },
  {
    slug: 'fremdschluessel',
    titel: 'Fremdschlüssel',
    beschreibung:
      'Ein Verweis von einer Tabelle auf eine andere. Die Stelle, an der aus Tabellen ein Modell ' +
      'wird.',
    schwierigkeit: 2,
  },
  {
    slug: 'select-grundform',
    titel: 'SELECT und FROM',
    beschreibung: 'Welche Spalten aus welcher Tabelle. Die kürzeste vollständige Abfrage.',
    schwierigkeit: 1,
  },
  {
    slug: 'alias',
    titel: 'Aliase',
    beschreibung: 'Spalten und Tabellen für die Dauer einer Abfrage umbenennen.',
    schwierigkeit: 2,
  },

  // --- Modul 2: Abfragen ---------------------------------------------------
  {
    slug: 'where-filter',
    titel: 'Zeilen auswählen mit WHERE',
    beschreibung: 'Aus allen Zeilen die herausnehmen, auf die eine Bedingung zutrifft.',
    schwierigkeit: 1,
  },
  {
    slug: 'vergleichsoperatoren',
    titel: 'Vergleichen',
    beschreibung:
      'Gleich, ungleich, größer, kleiner – und wie sich Text, Zahl und Datum dabei verhalten.',
    schwierigkeit: 2,
  },
  {
    slug: 'logische-verknuepfung',
    titel: 'AND, OR und Klammern',
    beschreibung:
      'Mehrere Bedingungen verbinden. AND bindet stärker als OR – die Stelle, an der Klammern ' +
      'über das Ergebnis entscheiden.',
    schwierigkeit: 3,
  },
  {
    slug: 'bereich-und-liste',
    titel: 'BETWEEN und IN',
    beschreibung: 'Kurzschreibweisen für „von bis" und „einer von diesen".',
    schwierigkeit: 2,
  },
  {
    slug: 'sortierung',
    titel: 'ORDER BY',
    beschreibung:
      'Ohne ORDER BY hat ein Ergebnis keine verlässliche Reihenfolge – auch wenn es zufällig ' +
      'sortiert aussieht.',
    schwierigkeit: 2,
  },
  {
    slug: 'mustersuche',
    titel: 'LIKE',
    beschreibung: 'Nach einem Textmuster suchen statt nach einem genauen Wert.',
    schwierigkeit: 2,
  },
  {
    slug: 'berechnete-spalten',
    titel: 'Rechnen im SELECT',
    beschreibung: 'Aus vorhandenen Spalten neue Werte bilden, ohne etwas zu speichern.',
    schwierigkeit: 2,
  },
  {
    slug: 'verarbeitungsreihenfolge',
    titel: 'Die Reihenfolge der Verarbeitung',
    beschreibung:
      'SQL Server arbeitet FROM, WHERE, SELECT, ORDER BY in dieser Reihenfolge ab – nicht in ' +
      'der, in der man sie schreibt. Daraus folgt das meiste, was zunächst willkürlich wirkt.',
    schwierigkeit: 4,
  },

  // --- Modul 3: Verbinden und Gruppieren -----------------------------------
  {
    slug: 'inner-join',
    titel: 'INNER JOIN',
    beschreibung:
      'Zwei Tabellen über ihre Schlüssel verbinden. Es kommen nur Zeilen, die auf beiden Seiten ' +
      'einen Partner haben.',
    schwierigkeit: 3,
  },
  {
    slug: 'join-bedingung',
    titel: 'Die ON-Bedingung',
    beschreibung:
      'Woran hängen die beiden Tabellen zusammen? Fehlt die Antwort, verbindet die Datenbank ' +
      'jede Zeile mit jeder.',
    schwierigkeit: 3,
  },
  {
    slug: 'left-join',
    titel: 'LEFT JOIN',
    beschreibung:
      'Alle Zeilen der linken Tabelle behalten – auch die ohne Gegenstück. Dort steht dann NULL.',
    schwierigkeit: 4,
  },
  {
    slug: 'aggregatfunktion',
    titel: 'Zusammenfassen',
    beschreibung: 'COUNT, SUM, AVG, MIN und MAX machen aus vielen Zeilen einen Wert.',
    schwierigkeit: 3,
  },
  {
    slug: 'count-und-null',
    titel: 'COUNT(*) und COUNT(Spalte)',
    beschreibung:
      'COUNT(*) zählt Zeilen, COUNT(Spalte) zählt Werte – und NULL ist keiner. Der Unterschied ' +
      'ist eine der häufigsten stillen Fehlerquellen.',
    schwierigkeit: 4,
  },
  {
    slug: 'gruppierung',
    titel: 'GROUP BY',
    beschreibung: 'Zeilen zu Gruppen zusammenfassen und je Gruppe rechnen.',
    schwierigkeit: 4,
  },
  {
    slug: 'having',
    titel: 'HAVING',
    beschreibung:
      'Auf Gruppen filtern statt auf Zeilen. WHERE kommt vor der Gruppierung, HAVING danach.',
    schwierigkeit: 4,
  },
  {
    slug: 'unterabfrage',
    titel: 'Unterabfragen',
    beschreibung: 'Eine Abfrage innerhalb einer Abfrage – als einzelner Wert oder als Liste.',
    schwierigkeit: 4,
  },

  // --- Modul 4: Ändern und Struktur ----------------------------------------
  {
    slug: 'einfuegen',
    titel: 'INSERT',
    beschreibung:
      'Neue Zeilen hinzufügen. Welche Spalten genannt werden, entscheidet mit darüber, ob die ' +
      'Anweisung morgen noch funktioniert.',
    schwierigkeit: 3,
  },
  {
    slug: 'aendern-mit-where',
    titel: 'UPDATE und sein WHERE',
    beschreibung:
      'Ein UPDATE ohne WHERE ändert jede Zeile der Tabelle. Es ist kein Fehler, den die ' +
      'Datenbank meldet – sie führt ihn aus.',
    schwierigkeit: 4,
  },
  {
    slug: 'loeschen',
    titel: 'DELETE',
    beschreibung:
      'Zeilen entfernen. Vorher dieselbe Bedingung als SELECT zu lesen, ist keine Vorsicht, ' +
      'sondern Handwerk.',
    schwierigkeit: 4,
  },
  {
    slug: 'transaktion',
    titel: 'Transaktion',
    beschreibung:
      'Mehrere Anweisungen als eine Einheit: Entweder wirken alle, oder keine. Dazwischen gibt ' +
      'es keinen Zustand, den jemand anderes sieht.',
    schwierigkeit: 4,
  },
  {
    slug: 'zuruecknehmen',
    titel: 'ROLLBACK und COMMIT',
    beschreibung:
      'COMMIT macht die Änderungen endgültig, ROLLBACK nimmt sie zurück. Ohne eines von beiden ' +
      'bleibt die Transaktion offen und hält Sperren.',
    schwierigkeit: 4,
  },
  {
    slug: 'tabelle-anlegen',
    titel: 'CREATE TABLE',
    beschreibung:
      'Eine Tabelle entsteht als Beschreibung dessen, was in ihr stehen darf – nicht als leeres ' +
      'Blatt, das alles annimmt.',
    schwierigkeit: 3,
  },
  // Datentypen kommen schon in Modul 1 vor und bekommen hier keinen zweiten
  // Eintrag: Ein Konzept, das zweimal in der Wissenslandkarte steht, misst
  // dasselbe Wissen an zwei Stellen und ist an keiner von beiden vollständig.
  {
    slug: 'einschraenkung',
    titel: 'Einschränkungen',
    beschreibung:
      'NOT NULL, PRIMARY KEY, FOREIGN KEY und CHECK sind Regeln, die die Datenbank selbst ' +
      'durchsetzt – zuverlässiger als jede Anwendung davor.',
    schwierigkeit: 4,
  },

  // ---------------------------------------------------------------------
  // Modul 5 – Ausdrücke und Funktionen
  // ---------------------------------------------------------------------
  {
    slug: 'case-ausdruck',
    titel: 'Fallunterscheidung mit CASE',
    beschreibung:
      'CASE WHEN … THEN … ELSE … END entscheidet je Zeile und liefert eine berechnete Spalte. ' +
      'Der erste passende Zweig gewinnt; ohne ELSE bleibt der Rest NULL.',
    schwierigkeit: 3,
  },
  {
    slug: 'textfunktionen',
    titel: 'Textfunktionen',
    beschreibung:
      'LEFT, UPPER, LEN und TRIM bereiten Text in der Abfrage auf. Beim Zusammensetzen mit + ' +
      'macht ein NULL das ganze Ergebnis NULL, CONCAT behandelt es wie leeren Text.',
    schwierigkeit: 2,
  },
  {
    slug: 'datumsfunktionen',
    titel: 'Mit Datum rechnen',
    beschreibung:
      'DATEDIFF zählt Grenzen zwischen zwei Daten, DATEADD verschiebt ein Datum, YEAR und MONTH ' +
      'holen Teile heraus. Bei DATEDIFF entscheidet die Reihenfolge über das Vorzeichen.',
    schwierigkeit: 3,
  },
  {
    slug: 'null-ersetzen',
    titel: 'Fehlende Werte ersetzen',
    beschreibung:
      'COALESCE liefert den ersten Wert, der nicht NULL ist – für eine lesbare Anzeige oder ' +
      'eine 0 statt einer leeren Summe. Die Daten selbst bleiben unverändert.',
    schwierigkeit: 3,
  },
  {
    slug: 'typumwandlung-sql',
    titel: 'Datentypen umwandeln',
    beschreibung:
      'Die Division zweier ganzer Zahlen schneidet den Rest ab, auch AVG über int. CAST wandelt ' +
      'in einen Typ mit Nachkommastellen um, damit richtig gerechnet wird.',
    schwierigkeit: 4,
  },

  // ---------------------------------------------------------------------
  // Modul 6 – Unterabfragen und CTEs
  // ---------------------------------------------------------------------
  {
    slug: 'not-in-und-null',
    titel: 'NOT IN und NULL',
    beschreibung:
      'NOT IN mit einer Unterabfrage findet, was fehlt – liefert aber gar nichts, sobald die ' +
      'Liste ein NULL enthält. Abhilfe: IS NOT NULL in der Unterabfrage oder NOT EXISTS.',
    schwierigkeit: 5,
  },
  {
    slug: 'exists',
    titel: 'EXISTS',
    beschreibung:
      'EXISTS prüft je Zeile, ob eine verknüpfte Unterabfrage mindestens eine Zeile liefert. ' +
      'NOT EXISTS ist die NULL-sichere Form von „gibt es nicht“.',
    schwierigkeit: 4,
  },
  {
    slug: 'cte',
    titel: 'Zwischenergebnisse mit WITH',
    beschreibung:
      'Eine CTE gibt einem Zwischenergebnis einen Namen, unter dem die folgende Abfrage es wie ' +
      'eine Tabelle verwendet. Jede Spalte braucht einen Namen; gespeichert wird nichts.',
    schwierigkeit: 4,
  },
  {
    slug: 'mengenoperationen',
    titel: 'Ergebnisse kombinieren',
    beschreibung:
      'UNION, UNION ALL, EXCEPT und INTERSECT stellen Zeilen zweier Abfragen untereinander oder ' +
      'vergleichen sie. Beide Teile brauchen gleich viele Spalten; UNION entfernt Doppelungen.',
    schwierigkeit: 3,
  },

  // ---------------------------------------------------------------------
  // Modul 7 – Auswertungen mit Fenstern
  // ---------------------------------------------------------------------
  {
    slug: 'fensterfunktion',
    titel: 'Fensterfunktionen und Rangfolgen',
    beschreibung:
      'Eine Funktion mit OVER (…) rechnet über mehrere Zeilen und behält jede Zeile. ROW_NUMBER ' +
      'zählt durch, RANK und DENSE_RANK vergeben bei Gleichstand denselben Rang.',
    schwierigkeit: 4,
  },
  {
    slug: 'laufende-summe',
    titel: 'Laufende Summen und Anteile',
    beschreibung:
      'SUM(…) OVER (ORDER BY …) summiert bis zur eigenen Zeile, SUM(…) OVER () schreibt die ' +
      'Gesamtsumme in jede Zeile – Grundlage für Anteile in einer einzigen Abfrage.',
    schwierigkeit: 4,
  },
  {
    slug: 'partition-by',
    titel: 'Je Gruppe mit PARTITION BY',
    beschreibung:
      'PARTITION BY teilt ein Fenster in Gruppen, ohne Zeilen zusammenzufassen. Mit einer ' +
      'Rangfunktion und einer CTE entsteht daraus der Spitzenwert je Gruppe.',
    schwierigkeit: 4,
  },
  {
    slug: 'lag-lead',
    titel: 'Vorige und nächste Zeile',
    beschreibung:
      'LAG und LEAD holen einen Wert aus der vorigen oder nächsten Zeile des Fensters. Am Rand ' +
      'steht NULL; mit PARTITION BY bleibt der Blick in der eigenen Gruppe.',
    schwierigkeit: 4,
  },

  // ---------------------------------------------------------------------
  // Modul 8 – Datenmodell und Leistung
  // ---------------------------------------------------------------------
  {
    slug: 'normalisierung',
    titel: 'Jede Angabe genau einmal',
    beschreibung:
      'Mehrfach gespeicherte Angaben führen zu Widersprüchen. Eigene Tabellen mit ' +
      'Fremdschlüsseln halten jede Angabe an einer Stelle; die bequeme Liste entsteht per JOIN.',
    schwierigkeit: 3,
  },
  {
    slug: 'unique-und-default',
    titel: 'UNIQUE und DEFAULT',
    beschreibung:
      'UNIQUE verhindert Doppelungen in einer Spalte (in SQL Server mit genau einem NULL), ' +
      'DEFAULT setzt einen Vorgabewert – auch für vorhandene Zeilen einer neuen NOT-NULL-Spalte.',
    schwierigkeit: 4,
  },
  {
    slug: 'index',
    titel: 'Indizes',
    beschreibung:
      'Ein Index ist ein sortiertes Verzeichnis, mit dem SQL Server gezielt springt (Seek) statt ' +
      'alles zu lesen (Scan). Er beschleunigt Suchen, kostet beim Schreiben und ändert nie das Ergebnis.',
    schwierigkeit: 4,
  },
  {
    slug: 'sicht',
    titel: 'Sichten',
    beschreibung:
      'CREATE VIEW speichert eine Abfrage unter einem Namen. Gelesen wird sie wie eine Tabelle, ' +
      'ist immer aktuell und speichert selbst keine Daten.',
    schwierigkeit: 3,
  },
] as const;
