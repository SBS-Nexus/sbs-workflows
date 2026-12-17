# Lerninhalte: Ausbau auf acht Module je Pfad

Stand 01.12.2026. Ziel: Jeder Pfad trägt einen vollständigen Einstieg mit
mindestens acht Modulen. Das ist zugleich die Schwelle, ab der „Plus“ für
Privatpersonen kommen darf (`docs/E7-PLAN.md`, E7.6).

## 1. Ausgangslage (vor dem Ausbau)

| Pfad   | Module heute                                                                        | Fehlt bis 8 |
| ------ | ----------------------------------------------------------------------------------- | ----------- |
| Python | 0 Digitale Grundlagen, 1 Erste Schritte, 2 Entscheidungen, 3 Schleifen              | 4           |
| SQL    | 1 Tabellen und Daten, 2 Abfragen, 3 Verbinden und Gruppieren, 4 Ändern und Struktur | 4           |
| AI     | 9 Module (Orientierung bis Structured Tools)                                        | –           |

## 2. Reihenfolge

Jedes Modul setzt nur voraus, was vorher eingeführt wurde; die
Inhaltsprüfung jeder App erzwingt das über den Konzeptgraphen.

**Python** (folgt den Stufen aus `pythonpfad/docs/ARCHITEKTUR.md`:
Datenstrukturen, Funktionen, Fehlersuche):

| #   | Modul                       | Lektionen                                                                                 | Begründung                                                                                      |
| --- | --------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 4   | Listen und Tupel            | Index und Ausschnitt · Listen verändern · Durchsuchen und auswerten · Tupel und Entpacken | Listen kamen bisher nur in Schleifen vor; ohne Index und Veränderbarkeit trägt nichts Späteres. |
| 5   | Wörterbücher und Mengen     | Schlüssel und Werte · Durchlaufen und zählen · Listen von Datensätzen · Mengen            | Datensätze als Wörterbücher sind die Brücke zu Tabellen in SQL.                                 |
| 6   | Funktionen                  | Definieren und aufrufen · Parameter und Rückgabe · Standardwerte · Gültigkeitsbereich     | Erst mit Listen und Wörterbüchern gibt es genug, das sich lohnt, in Funktionen zu fassen.       |
| 7   | Fehler finden und behandeln | Tracebacks lesen · Systematisch suchen · Ausnahmen abfangen · Eigene Prüfungen            | Schließt den Einstieg: selbstständig weiterkommen, wenn etwas nicht läuft.                      |

**SQL** (SQL Server, Übungsdaten „Handwerk“):

| #   | Modul                     | Lektionen                                                               |
| --- | ------------------------- | ----------------------------------------------------------------------- |
| 5   | Ausdrücke und Funktionen  | CASE · Text · Datum · NULL ersetzen und umwandeln                       |
| 6   | Unterabfragen und CTEs    | Unterabfrage im WHERE · EXISTS · WITH · Mengenoperationen               |
| 7   | Auswertungen mit Fenstern | ROW_NUMBER und RANK · laufende Summen · PARTITION BY · LAG und LEAD     |
| 8   | Datenmodell und Leistung  | Normalisieren · Einschränkungen · Indizes und Ausführungsplan · Sichten |

## 3. Qualitätsregeln

- Jede Lektion: Alltagsproblem, mentales Modell, Beispiel mit Ablauf,
  typische Fehler, mindestens zwei Aufgabenformen und eine Aufgabe mit
  reduzierten Hilfen.
- Jede Musterlösung besteht ihre eigenen Tests in der CI
  (`pythonpfad/scripts/verify_solutions.py`).
- Seit Modul 4 laufen dort auch alle Beispielprogramme und alle Aufgaben
  „Ausgabe vorhersagen“ in echtem Python. Die hinterlegte Ausgabe muss exakt
  stimmen; das hat bereits einen Fehler in Modul 2 aufgedeckt.
- Ein Modul je Pull-Request, damit jede Etappe einzeln geprüft und
  ausgerollt wird.

## 4. Stand

- **01.12.2026:** Python Modul 4 „Listen und Tupel“ gebaut (4 Lektionen, 19
  Aufgaben, 5 neue Konzepte, eine Wiederholungsrunde, Vokabular für den
  Editor).
- **01.12.2026:** Python Modul 5 „Wörterbücher und Mengen“ gebaut (4 Lektionen,
  18 Aufgaben, 4 neue Konzepte, eine Wiederholungsrunde, Vokabular für den
  Editor).
- **01.12.2026:** Python Modul 6 „Funktionen“ gebaut (4 Lektionen, 19 Aufgaben,
  4 neue Konzepte, eine Wiederholungsrunde).
- **01.12.2026:** Python Modul 7 „Fehler finden und behandeln“ gebaut (4 Lektionen,
  19 Aufgaben, 4 neue Konzepte, eine Wiederholungsrunde, Vokabular für try,
  except, raise, assert). Damit hat PythonPfad acht Module.
- **01.12.2026:** SQL Module 5 bis 8 gebaut: Ausdrücke und Funktionen (19
  Aufgaben), Unterabfragen und CTEs (18), Auswertungen mit Fenstern (17),
  Datenmodell und Leistung (17); zusammen 17 neue Konzepte. Erwartete
  Ergebnisse vorab mit SQLite gegengerechnet, in der CI auf SQL Server
  bestätigt. Dabei aufgefallen: ROW_NUMBER und RANK liefern bigint, das der
  Treiber als Text weitergibt – die erwarteten Ränge stehen deshalb als Text da.
- **01.12.2026:** Die gemeinsame Modulpalette hat acht statt vier Farben
  (Ziegel, Tanne, Indigo, Schiefer; #136), damit kein Modul die Farbe eines
  anderen wiederholt.
- **Ergebnis:** PythonPfad und SQLPfad haben je acht Module, AIPfad neun. Die
  Schwelle aus `docs/E7-PLAN.md` für „Plus“ (E7.6) ist damit erreicht.
