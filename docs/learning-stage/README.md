# Lernbühne: Vertrag für Lektion und Lernpfad

Die Lernbühne ist das, was in AIPfad, PythonPfad und SQLPfad beim Lernen gleich
aussieht und sich gleich bedienen lässt: der helle Kopf mit Modulzeichen, die
Schrittleiste, die Spalten darunter, der Weg durch die Module und die Zeilen
der Lektionen. Wie die Apps darauf gekommen sind, steht in
[LERNERLEBNIS.md](../LERNERLEBNIS.md).

## Ablage und Synchronisation

Die drei Apps bleiben unabhängig baubar. Kanonisch ist dieser Ordner, jede App
führt **bytegleiche Kopien**:

| Kanonisch (`docs/learning-stage/`) | Kopie je App                                                           |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `learning-stage.css`               | `src/styles/learning-stage.css` (eingebunden in `src/app/globals.css`) |
| `learning-stage.ts`                | `src/lib/learning-stage.ts`                                            |
| `learning-stage.test.ts`           | `tests/unit/learning-stage.test.ts`                                    |
| `betrieb.ts`                       | `src/lib/betrieb.ts` (die Personen und der Vorschlag „Passt jetzt“)    |
| `buehnen-pruefung.ts`              | `e2e/buehnen-pruefung.ts` (Prüfungen im Browser)                       |
| `*.tsx`                            | `src/components/lernbuehne/*.tsx`                                      |

Geändert wird nur hier, danach in alle drei Apps kopieren. Formatiert wird mit
der Prettier-Einstellung von AIPfad (`aipfad/.prettierrc.json`), damit die
Kopien in jeder App-CI bestehen. Prüfen:

```bash
node scripts/check-learning-stage.mjs
```

Der Check scheitert, wenn eine Kopie fehlt oder abweicht, eine App das CSS
nicht einbindet, eigene `.lp-stage`-Regeln in ihre `globals.css` schreibt oder
ihre Lektionsseite Kopf und Schrittleiste, ihr Auftrag den Zettel oder ein
kleines Modell die gemeinsame Karte nicht benutzt. Er läuft in
`.github/workflows/lernpfade-ci.yml` als eigener Job.

## Bausteine

| Baustein         | Aufgabe                                                                           |
| ---------------- | --------------------------------------------------------------------------------- |
| `BuehnenKopf`    | Heller Kopf in der Farbe des Moduls: Zeichen, Weg zurück, Titel, Schrittleiste    |
| `SchrittLeiste`  | Jeder Schritt hat Namen und Adresse. Mit `beiWechsel` ohne Neuladen               |
| `ZeichenRahmen`  | Rahmen der Modulzeichen: gestrichelt (offen), Kontur (begonnen), gefüllt (fertig) |
| `ModulWeg`       | Module untereinander, höchstens eines offen, mit Linie als Lernpfad               |
| `LektionsZeilen` | Lektionen eines Moduls mit Stand und Dauer                                        |
| `AufdeckListe`   | Ein Beispiel Schritt für Schritt aufdecken, am Ende das Ergebnis                  |
| `BuehnenSymbol`  | Die Zeichen der Schrittleiste                                                     |
| `AuftragsZettel` | Ein Auftrag aus dem Betrieb: Person, Nachricht, Ziele, Stempel „Erledigt“         |
| `AuftragsKarte`  | Derselbe Auftrag in der Übersicht, mit Stand in Worten und „Passt jetzt“          |
| `Haekchen`       | Das Kästchen vor einem Ziel, auch für ein echtes Ankreuzfeld daneben              |
| `ModellKarte`    | Kleines Modell in der Idee: Auftrag, Bedienung, Bild, Urteil                      |
| `Regler`, `Wahl` | Schieberegler und Auswahl für ein Modell, groß genug für den Daumen               |
| `ProgrammZeilen` | Wenige Zeilen Programm, jede mit ihrem Zustand in Worten                          |

`learning-stage.ts` rechnet: Reihenfolge der Schritte, Stand eines Schritts,
Stand eines Moduls, gültige `?schritt=`-Werte. Sie kennt keine Datenbank.

## Regeln

- **Farbe heißt Ort.** Die Bühne trägt die Farbe des Moduls (`--akzent`,
  `--akzent-soft` oder `--akzent-weich`). Knöpfe behalten den Akzent der App.
- **Ein Schritt je Bildschirm.** Idee, Beispiel, Aufgaben, Rückblick. Ohne
  Beispiel: `lernSchritte(aufgaben, { beispiel: false })`.
- **Der Stand steht nie nur in der Farbe.** Zeichen, Linie und gesprochener
  Text sagen dasselbe.
- **Kein Zwang.** Alle Schritte sind immer erreichbar, auch der Rückblick. Kein
  Auftrag ist gesperrt, höchstens einer trägt „Passt jetzt“.
- **44 px** Mindesthöhe für alles, was man antippt.
- **Das Urteil trägt das Modell.** Bild und Farbe sind Beiwerk. Ein Modell wird
  nicht bewertet und nicht gespeichert, seine Knöpfe bleiben leise.
- „Bewegung reduzieren“ schaltet Aufdecken und Stempel ab.

## App-eigen bleiben

Die Motive der Modulzeichen, die Aufgaben und Aufträge selbst, was ein Modell
zeigt und rechnet, die Texte und die zweite Spalte (in PythonPfad Idee und
Beispiel, in SQLPfad die Tabellen).
