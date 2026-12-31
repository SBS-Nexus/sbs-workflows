# Lernerlebnis: Grundsätze, Entscheidungen, Etappen

Stand: 31.12.2026

Dieses Dokument hält fest, wie sich das Lernen in AIPfad, PythonPfad und
SQLPfad anfühlen soll und warum. Es ergänzt den
[Design-System-Vertrag](LEARNING-DESIGN-SYSTEM.md): Dort stehen die gemeinsamen
Regeln der Oberfläche, hier die Bühne für das Lernen selbst.

Grundlage ist ein Audit aller drei Apps am 22.12.2026 mit 115 Bildern (Rechner,
Telefon, hell, dunkel) und Messungen aus mehreren Blickwinkeln: Klarheit,
Bedienbarkeit auf jedem Gerät, Sog, Freude am Ausprobieren und Zusammenhang.

## 1. Zielbild

**Clean und modern, mit einem Augenzwinkern.** Ruhige Flächen, eine Sache zur
Zeit, große Bedienflächen. Das Spielerische kommt aus dem Anfassen und aus den
gesammelten Modulzeichen, nicht aus Punkten oder Konfetti.

## 2. Grundsätze

1. **Eine Sache zur Zeit.** Jede Ansicht hat genau eine nächste Handlung. Alles
   andere ist einen Tipp entfernt.
2. **Farbe heißt Ort, Bernstein heißt Handlung.** Die Farbe eines Themenfelds
   sagt „hier bist du“. Der Akzent der App sagt „hier kannst du etwas tun“.
3. **Erst tun, dann lesen.** Beispiele werden Schritt für Schritt aufgedeckt.
   „Alles zeigen“ steht immer daneben.
4. **Ein Tipp reicht.** Bedienflächen sind mindestens 44 px hoch. Karten und
   Knöpfe geben beim Drücken nach.
5. **Fortschritt gehört dir.** Ein Modulzeichen steht für Können und wird nie
   wieder weggenommen.
6. **Jedes Ende ist ein Anfang.** Nach einer Lektion stehen die nächste Lektion
   und das passende Lab da.
7. **Namen statt Kennungen.** Wer lernt, sieht Begriffe und Stufen in Worten,
   nie einen Slug oder einen internen Zustand.

## 3. Bausteine der Lernbühne

Was in allen drei Apps gleich ist, steht als Vertrag in `docs/learning-stage/`
(Lektion und Lernpfad) und `docs/learning-shell/` (Kopf, Schnellsuche, Hell und
Dunkel). Jede App führt bytegleiche Kopien unter `src/components/lernbuehne/`
und in ihrer Navigation. Die Tabelle nennt die Dateien in AIPfad.

| Baustein            | Was er leistet                                                         | Datei in AIPfad                                         |
| ------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------- |
| Themenfelder        | Sieben Felder mit je einer Farbe, dazu die Zuordnung der Labs          | `src/domain/design/themenfelder.ts`                     |
| Modulzeichen        | 23 eigene Zeichen, offen, begonnen oder fertig                         | `src/components/ui/modul-zeichen.tsx`                   |
| Bühnenkopf          | Helle Kopffläche in der Farbe des Felds, mit Zeichen und Modul         | `src/components/lernbuehne/buehnen-kopf.tsx`            |
| Schrittleiste       | Idee, Beispiel, Aufgaben, Rückblick; antippbar, mit Zustand je Aufgabe | `src/components/lernbuehne/schritt-leiste.tsx`          |
| Beispiel aufdecken  | Ein Schritt je Tipp, „Alles zeigen“ daneben, beim zweiten Besuch offen | `src/components/lernbuehne/aufdeck-liste.tsx`           |
| Antwortkarte        | Auswahl und Zuordnung mit einem Tipp, Haken plus Rand plus Fläche      | `.lp-stage-choice` in `src/styles/learning-stage.css`   |
| Modulweg            | Lernpfad als Weg, nur das aktuelle Modul ist offen                     | `src/components/lernbuehne/modul-weg.tsx`               |
| Kleines Modell      | Ein Bild zum Drehen direkt in der Idee, mit einem Satz als Ergebnis    | `src/components/lektion/modelle/`                       |
| Bibliothek, Glossar | Suche über Module, Lektionen und Begriffe                              | `src/components/bibliothek/`, `src/components/glossar/` |
| Schnellsuche        | Ein Fenster für Lektionen, Bereiche, Begriffe und Aktionen, Strg + K   | `src/components/app/quick-search-dialog.tsx`            |
| Hell und Dunkel     | Ein Knopf im Kopf, die Wahl gilt am Konto und damit auf jedem Gerät    | `src/components/app/theme-toggle.tsx`                   |
| Wissenslandkarte    | Sieben Felder, ein Begriff im Blick: worauf er baut, wohin er führt    | `src/components/landkarte/landkarte.tsx`                |
| Auftragszettel      | Wer fragt, worum es geht, was am Ende stimmen soll, Stempel „Erledigt“ | `src/components/lernbuehne/auftrags-zettel.tsx`         |
| Der Betrieb         | Fünf Personen und ein Vorschlag „Passt jetzt“, in allen Apps gleich    | `src/lib/betrieb.ts`                                    |

**Neues Modul?** In `themenfelder.ts` einem Feld zuordnen, ein Zeichen in
`modul-zeichen.tsx` ergänzen und jedes neue Lab in `MODUL_VON_LAB` eintragen.
`tests/unit/themenfelder.test.ts` meldet alles, was fehlt, und rechnet die
Kontraste beider Farbschemata nach.

**Neuer Begriff?** Er erscheint von selbst auf der Landkarte, beim Modul der
Lektion, die ihn einführt. `tests/unit/landkarte.test.ts` prüft, dass keiner
fehlt und jede Verbindung in beide Richtungen stimmt.

**Neue Lektion?** Vier Aufgaben sind die Regel: kennenlernen, üben, drehen,
allein anwenden. Die Hilfe nimmt dabei ab, mindestens drei Aufgabenformen
wechseln sich ab. `tests/unit/gleiche-tiefe.test.ts` prüft das für den ganzen
Kurs und löst jede Aufgabe einmal mit ihrer hinterlegten Lösung.

**Neues kleines Modell?** Nur, wo ein Regler mehr erklärt als ein Absatz. Die
Regeln stehen ohne Oberfläche in `src/domain/lektion/modelle.ts` und nutzen
dieselben Funktionen wie die Labs. Dort trägt `MODELL_VON_LEKTION` ein, welche
Lektion es zeigt. Die Karte (`modell-karte.tsx`) bringt Regler, Ergebnissatz und
Ansage für Vorleseprogramme mit. Knöpfe im Modell bleiben ruhig, denn die eine
nächste Handlung der Seite ist „Weiter“.

**Aufgaben kommen später dazu?** Wer eine Lektion schon abgeschlossen hat,
behält den Abschluss. Der Rückblick sagt dann „Hier gibt es Neues“ und nennt die
offenen Aufgaben.

**Neuer Auftrag?** Ein Auftrag kommt von einer Person aus dem Betrieb und endet
mit etwas, das man vorzeigen kann. Er verlangt nichts, was der Kurs bis dahin
nicht gelehrt hat. In AIPfad steht er unter `src/content/auftraege/`, in
PythonPfad in `src/content/betrieb-projekte.ts`, in SQLPfad in
`src/content/projekte.ts`. Wer im Betrieb arbeitet, steht für alle drei Apps in
`docs/learning-stage/betrieb.ts`. Die Tests prüfen Personen, Reihenfolge und
Textlängen. Jeder Auftrag wird dort einmal gelöst.

## 4. Was bewusst nicht kommt

- Punkte, Münzen, Leben, Ranglisten und Serien, die man verlieren kann. Das
  schließt schon das Lernmodell aus (`pythonpfad/docs/LERNMODELL.md`, § 8).
- Dauerhafte Bewegung, Töne und Konfetti.
- Figuren, Zeichen oder Gestaltung, die an fremde Marken erinnern.
- 3D-Szenen. Sie kosten Ladezeit und erklären hier nichts.

## 5. Etappen

| Etappe | Name           | Inhalt                                                                                                                    | Stand     |
| ------ | -------------- | ------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1      | Neue Lernbühne | Bausteine aus Abschnitt 3 in AIPfad, dazu die Fehler aus dem Audit                                                        | umgesetzt |
| 2      | Gleiche Tiefe  | Vier Aufgaben je Lektion in den zehn kürzeren Modulen (75 neue Aufgaben), kleine Modelle zum Drehen direkt in der Lektion | umgesetzt |
| 3      | Eine Familie   | Dieselbe Bühne in PythonPfad und SQLPfad, Schnellsuche und Umschalter hell/dunkel überall, Landkarte nach Themenfeldern   | umgesetzt |
| 4      | Aufträge       | Aufträge über mehrere Module, ein Betrieb, der in allen drei Apps wiederkehrt                                             | umgesetzt |
| 5      | Zum Anfassen   | Ein kleines Modell je Modul auch in PythonPfad und SQLPfad, Aufgaben in SQLPfad vom Erkennen zum Schreiben                | umgesetzt |

## 6. Etappe 1 in Zahlen

Gemessen am lokalen Produktionsbuild mit einem frischen Konto.

| Messgröße                                         | vorher    | Ziel       | nachher  |
| ------------------------------------------------- | --------- | ---------- | -------- |
| Höhe des Lernpfads am Rechner (1280 px)           | 9.814 px  | < 3.500 px | 3.112 px |
| Höhe des Lernpfads am Telefon (390 px)            | 12.195 px | < 5.000 px | 3.868 px |
| Module mit eigenem Zeichen                        | 0 von 23  | 23 von 23  | 23       |
| Tipps je Zeile beim Zuordnen                      | 2 bis 3   | 1          | 1        |
| Labs mit richtiger Bezeichnung in der Übersicht   | 12 von 23 | 23 von 23  | 23       |
| Seiten mit falschem Kopf für angemeldete Personen | 5         | 0          | 0        |

`e2e/lernbuehne.spec.ts` hält Höhe, Kopf, Zeichen und Zuordnung fest.

**Behobene Fehler:** falscher Seitenkopf nach der Anmeldung, falsche
Bezeichnungen bei elf Labs, interne Hinweise in Texten für Lernende, Kennungen
statt Begriffe in der Rückmeldung, fehlende Angaben auf der Startkarte und eine
Lektionsspalte in PythonPfad, die am Telefon über den Rand lief.

## 7. Etappe 2 in Zahlen

| Messgröße                                   | vorher | nachher |
| ------------------------------------------- | ------ | ------- |
| Aufgaben im Kurs                            | 349    | 424     |
| Lektionen mit weniger als vier Aufgaben     | 39     | 0       |
| Lektionen mit einem kleinen Modell          | 0      | 7       |
| Aufgaben, deren Lösung ein Test nachrechnet | einige | alle    |

Die sieben Modelle: Kontextfenster, die drei Orte einer Datei, Branches als
Zeiger, die zwei Arten von Merge, Winkel zwischen zwei Pfeilen, Größe der
Trefferliste und Zuschnitt von Chunks. `e2e/lernbuehne.spec.ts` bedient sie mit
der Tastatur, prüft sie bei 320 px Breite und in beiden Farbschemata.

## 8. Etappe 3 in Zahlen

Höhen am lokalen Produktionsbuild, Rechner mit 1280 px und Telefon mit 390 px
Breite.

| Messgröße                                       | vorher               | nachher                        |
| ----------------------------------------------- | -------------------- | ------------------------------ |
| Lernpfad in PythonPfad (Rechner / Telefon)      | 6.511 / 7.949 px     | 1.973 / 2.481 px               |
| Lernpfad in SQLPfad (Rechner / Telefon)         | 4.845 / 8.611 px     | 1.525 / 1.807 px               |
| Lektion in PythonPfad am Rechner                | eine Seite, 4.907 px | Schritte zu 1.029 bis 1.923 px |
| Lektion in SQLPfad am Rechner                   | eine Seite, 3.120 px | Schritte zu 1.003 bis 2.574 px |
| Apps mit Schnellsuche                           | 1 von 3              | 3 von 3                        |
| Apps mit Farbschema-Knopf im Kopf               | 2 von 3              | 3 von 3                        |
| Apps, deren Farbschema-Knopf am Konto speichert | 0 von 3              | 3 von 3                        |
| Wissenslandkarte in AIPfad seitlich schieben    | nötig                | nicht nötig                    |

**Landkarte.** 196 Begriffe mit 312 Verbindungen sind als Netz nicht lesbar.
Die Karte zeigt das Ganze als sieben Felder und die Verbindungen immer nur für
den Begriff im Blick. Welcher das ist, steht in der Adresse. Deshalb geht der
Zurück-Knopf einen Begriff zurück, und die Karte funktioniert auch ohne
JavaScript.

**Datenschutz.** Gesucht wird im Browser. Was jemand eintippt, verlässt das
Gerät nicht und wird nicht gespeichert.

Geprüft von `e2e/schnellsuche.spec.ts` in allen drei Apps,
`aipfad/e2e/landkarte.spec.ts` und den gemeinsamen Hilfen
`buehnen-pruefung.ts` und `suche-pruefung.ts`.

## 9. Etappe 4 in Zahlen

Ein Handwerksbetrieb für Elektro, Sanitär und Heizung mit vier Leuten und einer
Chefin. SQLPfad kannte ihn schon aus den Übungsdaten, jetzt arbeiten alle drei
Apps für ihn.

| Messgröße                                   | vorher                    | nachher                            |
| ------------------------------------------- | ------------------------- | ---------------------------------- |
| Aufträge in AIPfad                          | 0                         | 6 mit zusammen 25 Zielen           |
| Projekte in PythonPfad                      | 4, zu den Modulen 1 bis 4 | 8, zu allen Modulen                |
| Projekte in SQLPfad                         | 4, zu den Modulen 1 bis 4 | 8, zu allen Modulen                |
| Ende des Moduls nennt den passenden Auftrag | nie                       | in allen drei Apps, wo es ihn gibt |
| Aufträge, die gesperrt sind                 | entfällt                  | 0                                  |

**Was sich je App unterscheidet.** In AIPfad besteht ein Auftrag aus Zielen, die
nacheinander gelöst werden und über mehrere Module gehen. In PythonPfad ist er
ein Programm, das Tests abnehmen. In SQLPfad ist er eine Abfrage, die man selbst
an Kriterien misst. Die Häkchen dort sind eine Notiz an sich selbst und werden
nicht gespeichert.

**Nichts geht verloren.** Ein abgenommenes Projekt bleibt abgenommen, auch wenn
ein späterer Versuch scheitert. Eine Abgabe in SQLPfad bleibt bestehen, bis man
sie selbst zurücknimmt. Bloßes Ansehen beginnt noch kein Projekt.

**Nur Kulisse.** Vom Betrieb muss man nichts wissen. Preise und Zeiten stehen in
der Aufgabe, und die Personen sind erfunden.

Geprüft von `aipfad/e2e/auftraege.spec.ts`, `e2e/projekte.spec.ts` in PythonPfad
und SQLPfad und den Tests `handwerksbetrieb.test.ts`. Jede Lösung läuft einmal:
die Programme in Python, die Abfragen auf einem echten SQL Server.

## 10. Etappe 5 in Zahlen

| Messgröße                                             | vorher | nachher           |
| ----------------------------------------------------- | ------ | ----------------- |
| Kleine Modelle in PythonPfad                          | 0      | 8, eines je Modul |
| Kleine Modelle in SQLPfad                             | 0      | 8, eines je Modul |
| Stellungen der Modelle, die echtes Python nachrechnet | 0      | 702, also alle    |
| Lektionen in PythonPfad mit weniger als vier Aufgaben | 2      | 0                 |
| Lektionen in SQLPfad, die mit leerem Editor beginnen  | 11     | 0                 |

**Die Modelle in PythonPfad.** Fehlersuche in Eingabe, Verarbeitung und Ausgabe,
Tische für Teilen mit Rest, eine Treppe für `elif`, eine Drehtür für `while`,
Schließfächer für Ausschnitte, zwei Gästelisten für Mengen, ein Automat für
`return` und `print()`, ein Netz für `try` und `except`.

**Die Modelle in SQLPfad.** Drei Antworten bei NULL, die Reihenfolge der
Verarbeitung, INNER und LEFT JOIN, eine Transaktion, ein Kalender für
`DATEDIFF`, Mengenoperationen, das Fenster einer laufenden Summe und ein
Register für Indizes.

**Regeln für ein Modell.** Es steht nur dort, wo ein Regler mehr erklärt als ein
Absatz. Es wird nicht bewertet und nicht gespeichert, und es fragt keinen
Server. Das Urteil sagt in Worten, was gerade passiert. Ohne Bild und ohne Farbe
fehlt nichts.

**Kein Modell behauptet etwas Falsches.** Es rechnet im Browser und erklärt eine
andere Sprache. Deshalb laufen alle Stellungen auch in echtem Python und auf
einem echten SQL Server, bei der Transaktion sechs typische Abläufe. Nur das
Register rechnet vereinfacht und sagt das dazu.

**Reihenfolge der Aufgaben.** Eine Lektion beginnt mit Lesen oder Erkennen und
endet mit etwas Eigenem. In SQLPfad sind dafür 14 Lektionen umgeordnet. Wer
schon Aufgaben gelöst hat, behält sie: Der Stand hängt am Namen der Aufgabe,
nicht an ihrer Nummer.

Geprüft von `e2e/modelle.spec.ts` in PythonPfad und SQLPfad,
`aipfad/e2e/lernbuehne.spec.ts`, der gemeinsamen Hilfe `buehnen-pruefung.ts` und
den Tests `lektions-modelle.test.ts` und `gleiche-tiefe.test.ts`. Gegen die
echten Sprachen prüfen `pythonpfad/scripts/modell-proben.ts` und
`sqlpfad/tests/sql/modelle.integration.test.ts`.
