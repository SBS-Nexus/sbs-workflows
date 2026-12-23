# Lernerlebnis: Grundsätze, Entscheidungen, Etappen

Stand: 23.12.2026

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

| Baustein            | Was er leistet                                                         | Datei in AIPfad                                         |
| ------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------- |
| Themenfelder        | Sieben Felder mit je einer Farbe, dazu die Zuordnung der Labs          | `src/domain/design/themenfelder.ts`                     |
| Modulzeichen        | 23 eigene Zeichen, offen, begonnen oder fertig                         | `src/components/ui/modul-zeichen.tsx`                   |
| Bühnenkopf          | Helle Kopffläche in der Farbe des Felds, mit Zeichen und Modul         | `src/components/ui/buehnen-kopf.tsx`                    |
| Schrittleiste       | Idee, Beispiel, Aufgaben, Rückblick; antippbar, mit Zustand je Aufgabe | `src/components/lektion/schritt-leiste.tsx`             |
| Beispiel aufdecken  | Ein Schritt je Tipp, „Alles zeigen“ daneben, beim zweiten Besuch offen | `src/components/lektion/beispiel-schritte.tsx`          |
| Antwortkarte        | Auswahl und Zuordnung mit einem Tipp, Haken plus Rand plus Fläche      | `.wahlkarte` in `src/app/globals.css`                   |
| Modulweg            | Lernpfad als Weg, nur das aktuelle Modul ist offen                     | `src/components/pfad/modul-weg.tsx`                     |
| Kleines Modell      | Ein Bild zum Drehen direkt in der Idee, mit einem Satz als Ergebnis    | `src/components/lektion/modelle/`                       |
| Bibliothek, Glossar | Suche über Module, Lektionen und Begriffe                              | `src/components/bibliothek/`, `src/components/glossar/` |

**Neues Modul?** In `themenfelder.ts` einem Feld zuordnen, ein Zeichen in
`modul-zeichen.tsx` ergänzen und jedes neue Lab in `MODUL_VON_LAB` eintragen.
`tests/unit/themenfelder.test.ts` meldet alles, was fehlt, und rechnet die
Kontraste beider Farbschemata nach.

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
| 3      | Eine Familie   | Dieselbe Bühne in PythonPfad und SQLPfad, Schnellsuche und Umschalter hell/dunkel überall, Landkarte nach Themenfeldern   | geplant   |
| 4      | Aufträge       | Aufträge über mehrere Module, ein Betrieb, der in allen drei Apps wiederkehrt                                             | geplant   |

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
