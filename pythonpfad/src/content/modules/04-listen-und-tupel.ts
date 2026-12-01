import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 4 – Listen und Tupel.
 *
 * Listen kamen in Modul 3 nur als etwas vor, über das eine Schleife läuft.
 * Hier werden sie zum Werkzeug: gezielt auf einzelne Elemente zugreifen,
 * Listen verändern, auswerten und mit Tupeln zusammengehörige Werte bündeln.
 * Der rote Faden ist die Frage, ob eine Operation die Liste selbst verändert
 * oder etwas Neues liefert – daran scheitern später die meisten Programme.
 */
export const modulListenUndTupel: ModuleDraft = {
  slug: 'listen-und-tupel',
  title: 'Listen und Tupel',
  summary:
    'Index und Ausschnitt, Listen verändern und sortieren, Listen durchsuchen und auswerten, Tupel und Entpacken – damit aus einer Ansammlung von Werten ein Werkzeug wird.',
  rationale:
    'Fast jedes echte Programm verarbeitet nicht einen Wert, sondern viele: Messwerte, Bestellungen, Teilnehmende. Modul 3 hat gezeigt, wie man eine Liste durchläuft. Dieses Modul baut darauf auf und macht Listen zum Arbeitsmaterial. Es kommt vor Wörterbüchern, weil Index und Veränderbarkeit dort wieder gebraucht werden.',
  prerequisiteModuleSlugs: ['schleifen'],
  lessons: [
    // ---------------------------------------------------------------------
    {
      slug: 'index-und-ausschnitt',
      title: 'Auf Elemente zugreifen',
      learningObjectives: [
        'Du kannst mit einem Index gezielt auf ein Element einer Liste zugreifen und weißt, dass die Zählung bei 0 beginnt.',
        'Du kannst mit negativen Indizes vom Ende her zugreifen, ohne die Länge der Liste zu kennen.',
        'Du kannst mit einem Ausschnitt wie liste[1:3] mehrere Elemente auf einmal herauslösen und vorhersagen, welche dazugehören.',
      ],
      everydayProblem:
        'In einer Liste stehen die Umsätze einer Woche, von Montag bis Sonntag. Für den Wochenbericht brauchst du den Umsatz vom Montag, den vom Sonntag und die drei Werktage dazwischen. Die ganze Liste zu durchlaufen, um drei bestimmte Werte zu finden, wäre umständlich.',
      mentalModel:
        'Stell dir eine Liste als Reihe nummerierter Schließfächer vor. Das erste Fach trägt die Nummer 0, nicht 1 – die Nummer sagt, wie viele Fächer davor liegen. Mit liste[2] öffnest du genau ein Fach. Negative Nummern zählen von hinten: liste[-1] ist das letzte Fach, egal wie lang die Reihe ist. Ein Ausschnitt liste[1:4] nimmt die Fächer ab Nummer 1 bis vor Nummer 4 heraus – die Endnummer selbst gehört nicht mehr dazu, genau wie bei range().',
      workedExample: {
        code: `umsaetze = [320, 410, 380, 295, 450, 610, 0]

print(umsaetze[0])
print(umsaetze[-1])
print(umsaetze[1:4])
print(len(umsaetze))`,
        annotations: [
          {
            line: 1,
            text: 'Sieben Werte, einer je Wochentag. Montag steht an Position 0, Sonntag an Position 6.',
          },
          {
            line: 3,
            text: 'Index 0 ist das erste Element: der Montag.',
          },
          {
            line: 4,
            text: 'Index -1 ist das letzte Element. Das funktioniert auch, wenn sich die Länge der Liste ändert.',
          },
          {
            line: 5,
            text: 'Der Ausschnitt beginnt bei Index 1 und endet vor Index 4. Heraus kommt eine neue Liste mit drei Werten.',
          },
          {
            line: 6,
            text: 'len() zählt die Elemente. Der höchste gültige Index ist deshalb immer len(umsaetze) - 1.',
          },
        ],
        output: '320\n0\n[410, 380, 295]\n7',
        trace: [
          { step: 1, description: 'Zugriff auf Index 0.', state: 'umsaetze[0] = 320' },
          {
            step: 2,
            description: 'Zugriff vom Ende her.',
            state: 'umsaetze[-1] = umsaetze[6] = 0',
          },
          {
            step: 3,
            description: 'Ausschnitt von Index 1 bis vor Index 4.',
            state: 'Indizes 1, 2, 3 → [410, 380, 295]',
          },
          { step: 4, description: 'Anzahl der Elemente.', state: 'len(umsaetze) = 7' },
        ],
      },
      reflectionPrompts: [
        'Warum ist der höchste gültige Index einer Liste immer um eins kleiner als ihre Länge?',
        'In welcher Situation ist ein negativer Index lesbarer als eine Rechnung mit len()?',
      ],
      commonMistakes: [
        {
          mistake: 'Das erste Element mit liste[1] abrufen.',
          why: 'Die Zählung beginnt bei 0. liste[1] ist bereits das zweite Element.',
          fix: 'Index als „Anzahl der Elemente davor“ lesen: Vor dem ersten Element steht keines, also Index 0.',
        },
        {
          mistake: 'Das letzte Element mit liste[len(liste)] abrufen.',
          why: 'Bei sieben Elementen gibt es die Indizes 0 bis 6. Index 7 gibt es nicht, Python meldet einen IndexError.',
          fix: 'liste[-1] verwenden oder liste[len(liste) - 1] schreiben.',
        },
        {
          mistake: 'Erwarten, dass der Ausschnitt liste[1:3] drei Elemente enthält.',
          why: 'Die Endangabe gehört nicht mehr dazu. Heraus kommen nur die Indizes 1 und 2.',
          fix: 'Die Anzahl eines Ausschnitts ist Ende minus Anfang: 3 - 1 = 2 Elemente.',
        },
      ],
      estimatedMinutes: 13,
      primaryConceptSlugs: ['listenindex'],
      supportingConceptSlugs: ['code-tracing', 'fehlermeldung'],
      prerequisiteConceptSlugs: ['liste', 'for-schleife', 'range-funktion'],
      exercises: [
        {
          slug: 'e4-index-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Welcher Tag ist gemeint?',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `tage = ["Mo", "Di", "Mi", "Do", "Fr"]

print(tage[1])
print(tage[-1])
print(tage[1:3])`,
            expectedOutput: `Di\nFr\n['Di', 'Mi']`,
            explanation:
              'Index 1 ist das zweite Element, weil die Zählung bei 0 beginnt: "Di". Index -1 ist das letzte Element: "Fr". Der Ausschnitt [1:3] enthält die Indizes 1 und 2 – die 3 gehört nicht mehr dazu. Python zeigt eine Liste von Texten mit einfachen Anführungszeichen an.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Schreib dir über jeden Tag seine Nummer, beginnend bei 0.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Negative Indizes zählen von hinten, -1 ist das letzte Element. Beim Ausschnitt gehört die Endnummer nicht dazu.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['listenindex', 'code-tracing'],
        },
        {
          slug: 'e4-index-letztes',
          type: 'SINGLE_CHOICE',
          title: 'Immer das letzte Element',
          prompt:
            'Die Liste messwerte wird jeden Tag länger. Welcher Ausdruck liefert zuverlässig den neuesten, also den letzten Messwert?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: 'messwerte[len(messwerte)]',
                feedback:
                  'Bei fünf Werten wäre das messwerte[5]. Die Indizes reichen aber nur von 0 bis 4 – Python meldet einen IndexError.',
              },
              {
                id: 'b',
                text: 'messwerte[-1]',
                feedback:
                  'Genau. -1 bezeichnet immer das letzte Element, gleich wie lang die Liste gerade ist.',
              },
              {
                id: 'c',
                text: 'messwerte[1]',
                feedback:
                  'Das ist das zweite Element, weil die Zählung bei 0 beginnt. Mit dem neuesten Wert hat es nichts zu tun.',
              },
              {
                id: 'd',
                text: 'messwerte[0]',
                feedback:
                  'Index 0 ist der älteste Wert, also das erste Element. Gesucht ist das Gegenteil.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Probiere jede Antwort gedanklich mit einer Liste aus fünf Werten aus.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Der höchste gültige Index ist len(liste) - 1. Für das Ende gibt es zusätzlich eine Kurzschreibweise.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['listenindex'],
        },
        {
          slug: 'e4-index-fehler',
          type: 'FIND_ERROR',
          title: 'Eins zu weit',
          prompt:
            'Dieses Programm soll den ersten und den letzten Wert ausgeben, bricht aber ab. Markiere die Zeile, die den Fehler verursacht.',
          payload: {
            kind: 'findError',
            codeLines: [
              'punkte = [7, 9, 4]',
              'print("Erster Wert:", punkte[0])',
              'print("Letzter Wert:", punkte[3])',
            ],
            faultyLineNumbers: [3],
            explanation:
              'Die Liste hat drei Elemente mit den Indizes 0, 1 und 2. punkte[3] gibt es nicht, deshalb meldet Python in Zeile 3 einen IndexError. Richtig wäre punkte[2] oder – unabhängig von der Länge – punkte[-1].',
            traceback:
              'Traceback (most recent call last):\n  File "<exec>", line 3, in <module>\nIndexError: list index out of range',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Die Meldung nennt eine Zeile und das Wort „index“. Welche Indizes hat eine Liste mit drei Elementen?',
            },
            {
              level: 2,
              kind: 'concept',
              text: '„list index out of range“ heißt: Der Index liegt außerhalb von 0 bis len(liste) - 1.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['listenindex', 'fehlermeldung'],
        },
        {
          slug: 'e4-ausschnitt-schreiben',
          type: 'WRITE_CODE',
          title: 'Wochenbericht',
          prompt:
            'Die Liste verkaeufe enthält die verkauften Stück je Tag, von Montag bis Sonntag.\n\nGib genau diese drei Zeilen aus:\n\nWochenanfang: [120, 95, 140]\nWochenende: [130, 110]\nMitte der Woche: 180\n\nNutze für den Wochenanfang und das Wochenende Ausschnitte, für das Wochenende einen negativen Index. Den Index der Mitte berechnest du aus der Länge der Liste.',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'ausschnitt',
                description: 'Es wird ein Ausschnitt verwendet.',
                mustMatch: '\\[[^\\]]*:[^\\]]*\\]',
                message:
                  'Es fehlt noch ein Ausschnitt mit Doppelpunkt, etwa verkaeufe[:3]. Einzelne Indizes für jedes Element wären hier mühsam.',
              },
              {
                id: 'negativ',
                description: 'Das Wochenende wird vom Ende her bestimmt.',
                mustMatch: '\\[\\s*-\\s*2\\s*:',
                message:
                  'Bestimme das Wochenende vom Ende her mit verkaeufe[-2:]. So stimmt es auch, wenn die Liste einmal länger wird.',
              },
              {
                id: 'laenge',
                description: 'Die Mitte wird aus der Länge berechnet.',
                mustMatch: 'len\\(',
                message:
                  'Berechne den Index der Mitte mit len(verkaeufe) // 2, statt eine 3 fest einzutragen.',
              },
            ],
          },
          starterCode: 'verkaeufe = [120, 95, 140, 180, 160, 130, 110]\n',
          solution: `verkaeufe = [120, 95, 140, 180, 160, 130, 110]

print(f"Wochenanfang: {verkaeufe[:3]}")
print(f"Wochenende: {verkaeufe[-2:]}")

mitte = len(verkaeufe) // 2
print(f"Mitte der Woche: {verkaeufe[mitte]}")`,
          solutionNotes:
            'verkaeufe[:3] beginnt ohne Angabe bei Index 0 und endet vor Index 3. verkaeufe[-2:] beginnt beim vorletzten Element und läuft ohne Endangabe bis zum Schluss. len(verkaeufe) // 2 ergibt bei sieben Tagen 3 – das ist der Donnerstag in der Mitte.',
          publicTests: [
            {
              id: 't1',
              name: 'Alle drei Zeilen stimmen',
              expectedStdout:
                'Wochenanfang: [120, 95, 140]\nWochenende: [130, 110]\nMitte der Woche: 180',
              failureHint:
                'Prüfe die Grenzen der Ausschnitte: Die Endangabe gehört nicht dazu, eine fehlende Angabe bedeutet „bis zum Rand“.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Die Liste bleibt unverändert',
              assertion:
                'assert verkaeufe == [120, 95, 140, 180, 160, 130, 110], "Die Liste verkaeufe soll unverändert bleiben"',
              failureHint:
                'Ausschnitte lesen nur. Die vorgegebene Liste soll nicht verändert werden.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Indizes gehören zum Wochenanfang, welche zum Wochenende?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein Ausschnitt [a:b] reicht von a bis vor b. Lässt du a oder b weg, geht er bis zum Rand der Liste.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: eine Ausgabe mit verkaeufe[:3], eine mit verkaeufe[-2:], dann den Index der Mitte mit // berechnen und damit auf ein Element zugreifen.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die ersten beiden Ausgaben sehen so aus:',
              code: 'print(f"Wochenanfang: {verkaeufe[:3]}")\nprint(f"Wochenende: {verkaeufe[-2:]}")',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'verkaeufe[:3] liefert die Indizes 0, 1 und 2, also Montag bis Mittwoch. verkaeufe[-2:] beginnt beim vorletzten Element und läuft bis zum Ende: Samstag und Sonntag. len(verkaeufe) ist 7, 7 // 2 ergibt 3 – das ganzzahlige Teilen schneidet den Rest ab. verkaeufe[3] ist 180.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['listenindex', 'arithmetik', 'f-string'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'listen-veraendern',
      title: 'Listen verändern',
      learningObjectives: [
        'Du kannst Elemente mit append() und insert() hinzufügen und mit remove() und pop() entfernen.',
        'Du kannst sort() und sorted() unterscheiden und weißt, welche der beiden die Liste selbst verändert.',
        'Du erkennst den Fehler, das Ergebnis von liste.sort() einer Variable zuzuweisen, und kannst ihn beheben.',
      ],
      everydayProblem:
        'Eine Einkaufsliste ist nie fertig: Es kommt etwas dazu, etwas ist schon im Korb, etwas soll ganz nach oben. Wer für jede Änderung eine neue Liste von Hand abschreibt, macht Fehler. Gebraucht wird eine Liste, die sich selbst verändern lässt.',
      mentalModel:
        'Eine Liste ist ein Notizzettel, kein Foto. append() schreibt unten eine Zeile dazu, insert() schiebt eine Zeile an eine bestimmte Stelle, remove() streicht den ersten passenden Eintrag, pop() reißt einen Eintrag ab und gibt ihn dir in die Hand. All diese Methoden verändern den Zettel selbst und geben dafür nichts Brauchbares zurück. sorted() dagegen ist ein Kopierer: Es lässt den Zettel, wie er ist, und gibt dir eine sortierte Abschrift.',
      workedExample: {
        code: `einkauf = ["Brot", "Milch"]

einkauf.append("Eier")
einkauf.insert(0, "Kaffee")
einkauf.remove("Milch")
erledigt = einkauf.pop()

print(einkauf)
print(f"Im Korb: {erledigt}")
print(sorted(einkauf))`,
        annotations: [
          { line: 1, text: 'Die Liste beginnt mit zwei Einträgen.' },
          { line: 3, text: 'append() hängt einen Eintrag am Ende an.' },
          {
            line: 4,
            text: 'insert(0, …) fügt vor Index 0 ein – der neue Eintrag steht danach ganz vorne.',
          },
          { line: 5, text: 'remove() entfernt den ersten Eintrag mit genau diesem Wert.' },
          {
            line: 6,
            text: 'pop() ohne Angabe entfernt das letzte Element und gibt es zurück. Deshalb lohnt es sich, das Ergebnis aufzufangen.',
          },
          {
            line: 10,
            text: 'sorted() liefert eine neue, alphabetisch sortierte Liste. einkauf selbst bleibt in seiner Reihenfolge.',
          },
        ],
        output: "['Kaffee', 'Brot']\nIm Korb: Eier\n['Brot', 'Kaffee']",
        trace: [
          { step: 1, description: 'Nach append().', state: 'einkauf = ["Brot", "Milch", "Eier"]' },
          {
            step: 2,
            description: 'Nach insert(0, "Kaffee").',
            state: 'einkauf = ["Kaffee", "Brot", "Milch", "Eier"]',
          },
          {
            step: 3,
            description: 'Nach remove("Milch").',
            state: 'einkauf = ["Kaffee", "Brot", "Eier"]',
          },
          {
            step: 4,
            description: 'Nach pop().',
            state: 'einkauf = ["Kaffee", "Brot"], erledigt = "Eier"',
          },
          {
            step: 5,
            description: 'sorted() erzeugt eine Abschrift.',
            state: 'Ausgabe ["Brot", "Kaffee"], einkauf unverändert',
          },
        ],
      },
      reflectionPrompts: [
        'Woran erkennst du an einer Zeile, ob sie die Liste selbst verändert oder eine neue erzeugt?',
        'Wann würdest du sorted() wählen, obwohl sort() kürzer zu schreiben ist?',
      ],
      commonMistakes: [
        {
          mistake: 'zahlen = zahlen.sort() schreiben.',
          why: 'sort() sortiert die Liste selbst und gibt None zurück. Danach steht in zahlen nur noch None.',
          fix: 'Entweder zahlen.sort() allein in eine Zeile schreiben oder zahlen = sorted(zahlen) verwenden.',
        },
        {
          mistake: 'remove() mit einem Wert aufrufen, der nicht in der Liste steht.',
          why: 'remove() sucht den Wert. Gibt es ihn nicht, meldet Python einen ValueError.',
          fix: 'Vorher mit if wert in liste: prüfen, ob der Wert vorhanden ist.',
        },
        {
          mistake: 'pop() und remove() verwechseln.',
          why: 'pop() erwartet einen Index (oder nichts für das letzte Element), remove() erwartet einen Wert.',
          fix: 'Fragen: Weiß ich die Position oder den Inhalt? Position → pop(), Inhalt → remove().',
        },
      ],
      estimatedMinutes: 15,
      primaryConceptSlugs: ['listen-veraendern', 'sortieren'],
      supportingConceptSlugs: ['listenindex', 'truthiness'],
      prerequisiteConceptSlugs: ['liste', 'listenindex', 'while-schleife'],
      exercises: [
        {
          slug: 'e4-veraendern-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Was bleibt auf der Liste?',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `aufgaben = ["Mails", "Bericht"]
aufgaben.append("Anruf")
aufgaben.insert(1, "Kaffee")
aufgaben.remove("Mails")

print(aufgaben)
print(len(aufgaben))`,
            expectedOutput: "['Kaffee', 'Bericht', 'Anruf']\n3",
            explanation:
              'Nach append() steht "Anruf" am Ende. insert(1, …) schiebt "Kaffee" vor das bisherige Element an Index 1, also zwischen "Mails" und "Bericht". remove("Mails") streicht den ersten Eintrag. Übrig bleiben drei Einträge in der Reihenfolge Kaffee, Bericht, Anruf.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Schreib die Liste nach jeder Zeile neu auf.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'insert(i, wert) fügt vor dem Element ein, das bisher an Index i steht.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['listen-veraendern', 'code-tracing'],
        },
        {
          slug: 'e4-sort-sorted',
          type: 'MULTIPLE_CHOICE',
          title: 'sort() oder sorted()?',
          prompt: 'Welche Aussagen über zahlen = [3, 1, 2] treffen zu? Wähle alle richtigen.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'a',
                text: 'sorted(zahlen) liefert eine neue, sortierte Liste; zahlen bleibt [3, 1, 2].',
                feedback:
                  'Richtig. sorted() erzeugt eine Abschrift und lässt das Original in Ruhe.',
              },
              {
                id: 'b',
                text: 'zahlen.sort() sortiert zahlen selbst und gibt None zurück.',
                feedback:
                  'Richtig. Methoden, die eine Liste verändern, geben in Python in der Regel None zurück.',
              },
              {
                id: 'c',
                text: 'Nach zahlen = zahlen.sort() steht in zahlen die sortierte Liste.',
                feedback:
                  'Nein. sort() gibt None zurück, und genau das wird zahlen zugewiesen. Die sortierte Liste ist danach verloren.',
              },
              {
                id: 'd',
                text: 'sorted(zahlen, reverse=True) liefert [3, 2, 1].',
                feedback: 'Richtig. reverse=True sortiert absteigend.',
              },
            ],
            correctOptionIds: ['a', 'b', 'd'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Frage bei jeder Aussage: Wird hier die Liste selbst verändert oder eine neue erzeugt?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Methoden wie sort() und append() verändern die Liste und geben None zurück. sorted() ist eine Funktion und gibt eine neue Liste zurück.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['sortieren'],
        },
        {
          slug: 'e4-sort-none-erklaeren',
          type: 'EXPLAIN_ERROR',
          title: 'Warum steht da None?',
          prompt:
            'Dieses Programm soll die sortierte Liste ausgeben, zeigt aber None. Erkläre in eigenen Worten, was passiert und wie es richtig wäre.',
          payload: {
            kind: 'freeText',
            code: 'zahlen = [3, 1, 2]\nzahlen = zahlen.sort()\nprint(zahlen)',
            requiredKeywordGroups: [
              {
                id: 'none',
                anyOf: ['none', 'nichts', 'kein ergebnis', 'keinen wert'],
                missingHint: 'Sage ausdrücklich, was sort() als Ergebnis zurückgibt.',
              },
              {
                id: 'veraendert',
                anyOf: [
                  'selbst',
                  'verändert',
                  'veraendert',
                  'direkt',
                  'an ort und stelle',
                  'die liste sortiert',
                ],
                missingHint:
                  'Beschreibe, was sort() mit der Liste macht – ob es sie selbst ändert oder eine neue erzeugt.',
              },
              {
                id: 'loesung',
                anyOf: [
                  'sorted',
                  'ohne zuweisung',
                  'nur zahlen.sort()',
                  'eigene zeile',
                  'weglassen',
                ],
                missingHint:
                  'Nenne eine Korrektur: entweder sort() ohne Zuweisung oder sorted() mit Zuweisung.',
              },
            ],
            minLength: 60,
            sampleAnswer:
              'zahlen.sort() sortiert die Liste selbst und gibt None zurück. In Zeile 2 wird dieses None der Variable zahlen zugewiesen, die sortierte Liste ist damit verloren. Richtig wäre zahlen.sort() in einer eigenen Zeile ohne Zuweisung oder zahlen = sorted(zahlen).',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was steht rechts vom Gleichheitszeichen in Zeile 2, und was liefert es zurück?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine Methode, die eine Liste verändert, gibt in Python None zurück.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Gliedere deine Antwort: Was macht sort()? Was gibt es zurück? Was landet deshalb in zahlen? Wie geht es richtig?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['sortieren', 'listen-veraendern'],
        },
        {
          slug: 'e4-warteschlange-parsons',
          type: 'PARSONS',
          title: 'Warteschlange abarbeiten',
          prompt:
            'Ordne die Zeilen so an, dass die Personen in der Reihenfolge bedient werden, in der sie gekommen sind, und danach eine Abschlusszeile erscheint. Achte auf die Einrückung.',
          payload: {
            kind: 'parsons',
            lines: [
              {
                id: 'w1',
                code: 'warteschlange = ["Anna", "Ben", "Cem"]',
                indent: 0,
                distractor: false,
              },
              { id: 'w2', code: 'while warteschlange:', indent: 0, distractor: false },
              { id: 'w3', code: 'naechste = warteschlange.pop(0)', indent: 1, distractor: false },
              { id: 'w4', code: 'print(f"Jetzt dran: {naechste}")', indent: 1, distractor: false },
              { id: 'w5', code: 'print("Alle bedient")', indent: 0, distractor: false },
              { id: 'w6', code: 'naechste = warteschlange.pop()', indent: 1, distractor: true },
            ],
            correctOrder: ['w1', 'w2', 'w3', 'w4', 'w5'],
            checkIndentation: true,
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer zuerst gekommen ist, steht vorne in der Liste. Welches Element muss also zuerst herausgenommen werden?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'pop() ohne Angabe nimmt das letzte Element, pop(0) das erste. Eine leere Liste gilt als False – damit endet die while-Schleife.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Liste anlegen, while mit der Liste als Bedingung, eingerückt herausnehmen und ausgeben, danach nicht eingerückt die Abschlusszeile.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['listen-veraendern', 'while-schleife', 'truthiness'],
        },
        {
          slug: 'e4-bestenliste-schreiben',
          type: 'WRITE_CODE',
          title: 'Bestenliste',
          prompt:
            'In punkte stehen die bisherigen Ergebnisse eines Quiz. Eine neue Teilnehmerin hat 79 Punkte erreicht.\n\n1. Füge 79 zu punkte hinzu.\n2. Lege in einer Variable bestenliste eine absteigend sortierte Fassung an. punkte selbst soll in seiner Reihenfolge bleiben.\n3. Gib genau diese zwei Zeilen aus:\n\nBestenliste: [95, 91, 88, 79, 72, 64]\nPlatz 1 bis 3: [95, 91, 88]',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'append',
                description: 'Die neue Punktzahl wird angehängt.',
                mustMatch: '\\.append\\(',
                message:
                  'Füge die 79 mit punkte.append(79) hinzu, statt die Liste neu zu schreiben.',
              },
              {
                id: 'sorted',
                description: 'Es wird eine sortierte Abschrift erzeugt.',
                mustMatch: 'sorted\\(',
                message:
                  'punkte soll unverändert bleiben. Dafür brauchst du sorted(), das eine neue Liste liefert.',
              },
              {
                id: 'keine-zuweisung-sort',
                description: 'Das Ergebnis von sort() wird nicht zugewiesen.',
                mustNotMatch: '=\\s*\\w+\\.sort\\(',
                message:
                  'sort() gibt None zurück. Weise sein Ergebnis keiner Variable zu – nimm sorted().',
              },
            ],
          },
          starterCode: 'punkte = [72, 95, 64, 88, 91]\n',
          solution: `punkte = [72, 95, 64, 88, 91]

punkte.append(79)
bestenliste = sorted(punkte, reverse=True)

print(f"Bestenliste: {bestenliste}")
print(f"Platz 1 bis 3: {bestenliste[:3]}")`,
          solutionNotes:
            'append() verändert punkte selbst. sorted(…, reverse=True) liefert eine neue, absteigend sortierte Liste, punkte behält seine Reihenfolge. Die ersten drei Plätze sind ein Ausschnitt aus der Bestenliste – das verbindet diese Lektion mit der vorigen.',
          publicTests: [
            {
              id: 't1',
              name: 'Bestenliste und die ersten drei Plätze',
              expectedStdout: 'Bestenliste: [95, 91, 88, 79, 72, 64]\nPlatz 1 bis 3: [95, 91, 88]',
              failureHint:
                'Prüfe, ob die 79 enthalten ist und ob absteigend sortiert wurde (reverse=True).',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'bestenliste enthält die sortierte Fassung',
              assertion:
                'assert bestenliste == [95, 91, 88, 79, 72, 64], "In bestenliste soll die absteigend sortierte Liste stehen"',
              failureHint: 'Lege die sortierte Fassung in einer Variable namens bestenliste ab.',
            },
            {
              id: 't3',
              name: 'punkte behält seine Reihenfolge',
              assertion:
                'assert punkte == [72, 95, 64, 88, 91, 79], "punkte soll nur um 79 ergänzt, aber nicht sortiert werden"',
              failureHint:
                'punkte soll in der ursprünglichen Reihenfolge bleiben und nur die 79 am Ende bekommen.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Zeile verändert punkte, und welche soll eine neue Liste erzeugen?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'append() hängt an und verändert die Liste. sorted() liefert eine neue Liste; reverse=True sortiert absteigend.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: anhängen, sortierte Abschrift in bestenliste speichern, zwei Ausgaben – die zweite mit einem Ausschnitt.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die ersten beiden Schritte:',
              code: 'punkte.append(79)\nbestenliste = sorted(punkte, reverse=True)',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Nach append(79) enthält punkte sechs Werte in der ursprünglichen Reihenfolge. sorted(punkte, reverse=True) liest punkte und baut daraus eine neue Liste von groß nach klein. bestenliste[:3] nimmt die ersten drei Elemente dieser neuen Liste. Hättest du punkte.sort() verwendet, wäre die ursprüngliche Reihenfolge verloren.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['listen-veraendern', 'sortieren', 'listenindex'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'listen-auswerten',
      title: 'Listen durchsuchen und auswerten',
      learningObjectives: [
        'Du kannst mit in prüfen, ob ein Wert in einer Liste vorkommt, und mit count() zählen, wie oft.',
        'Du kannst mit min(), max() und sum() Kennzahlen einer Liste ermitteln, ohne eine eigene Schleife zu schreiben.',
        'Du kannst mit enumerate() beim Durchlaufen zugleich Position und Wert verwenden.',
      ],
      everydayProblem:
        'Eine Woche lang wurde jeden Mittag die Temperatur notiert. Jetzt soll ein kurzer Bericht entstehen: höchster und niedrigster Wert, an welchem Tag sie gemessen wurden, der Durchschnitt und wie viele Tage über 20 Grad lagen. Für jede Frage eine eigene Schleife zu schreiben, wäre viel Code für wenig Erkenntnis.',
      mentalModel:
        'Für die häufigsten Fragen an eine Liste hat Python fertige Werkzeuge: in fragt „Ist das dabei?“, count() fragt „Wie oft?“, index() fragt „Wo zuerst?“, min(), max() und sum() fassen alle Werte zu einer Zahl zusammen. Eine eigene Schleife brauchst du erst, wenn die Frage eine Bedingung enthält, etwa „Wie viele über 20?“. enumerate() ist dabei ein Helfer, der jedem Wert seine Platznummer mitgibt – wie eine nummerierte Teilnehmerliste.',
      workedExample: {
        code: `noten = [2, 1, 3, 2, 4]

print(3 in noten)
print(noten.count(2))
print(min(noten), max(noten))
print(sum(noten) / len(noten))

for nummer, note in enumerate(noten, start=1):
    if note > 2:
        print(f"Arbeit {nummer}: Note {note}")`,
        annotations: [
          { line: 3, text: 'in liefert True oder False – ideal als Bedingung in einem if.' },
          { line: 4, text: 'count() zählt, wie oft genau dieser Wert vorkommt.' },
          { line: 5, text: 'min() und max() liefern den kleinsten und den größten Wert.' },
          {
            line: 6,
            text: 'sum() addiert alle Werte. Geteilt durch die Anzahl ergibt sich der Durchschnitt.',
          },
          {
            line: 8,
            text: 'enumerate() liefert je Durchlauf zwei Werte: eine Nummer und das Element. start=1 lässt die Zählung bei 1 beginnen, wie man es im Alltag gewohnt ist.',
          },
        ],
        output: 'True\n2\n1 4\n2.4\nArbeit 3: Note 3\nArbeit 5: Note 4',
        trace: [
          {
            step: 1,
            description: 'Prüfen, zählen, Kennzahlen.',
            state: 'True, 2, min 1, max 4, Schnitt 2.4',
          },
          {
            step: 2,
            description: 'enumerate, Durchlauf 3.',
            state: 'nummer = 3, note = 3 → Ausgabe',
          },
          {
            step: 3,
            description: 'enumerate, Durchlauf 5.',
            state: 'nummer = 5, note = 4 → Ausgabe',
          },
        ],
      },
      reflectionPrompts: [
        'Welche Fragen an eine Liste beantwortet Python mit einer einzigen Funktion, und wann brauchst du trotzdem eine Schleife?',
        'Wann ist enumerate() lesbarer als eine Schleife über range(len(liste))?',
      ],
      commonMistakes: [
        {
          mistake: 'Mit liste.index(wert) prüfen, ob ein Wert vorkommt.',
          why: 'Fehlt der Wert, meldet index() einen ValueError. Steht er an Position 0, ergibt die Bedingung außerdem False.',
          fix: 'Zum Prüfen immer wert in liste verwenden. index() erst danach, wenn die Position gebraucht wird.',
        },
        {
          mistake: 'sum() auf eine leere Liste anwenden und durch len() teilen.',
          why: 'len() ist dann 0, und Python meldet ZeroDivisionError.',
          fix: 'Vor dem Teilen prüfen, ob die Liste Werte enthält, etwa mit if noten:.',
        },
        {
          mistake: 'Bei enumerate() die Reihenfolge von Nummer und Wert vertauschen.',
          why: 'enumerate() liefert immer zuerst die Nummer, dann das Element.',
          fix: 'Die Laufvariablen in der Reihenfolge „nummer, wert“ benennen.',
        },
      ],
      estimatedMinutes: 15,
      primaryConceptSlugs: ['listen-auswerten'],
      supportingConceptSlugs: ['akkumulator', 'for-schleife'],
      prerequisiteConceptSlugs: ['liste', 'listenindex', 'for-schleife', 'akkumulator'],
      exercises: [
        {
          slug: 'e4-auswerten-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Kennzahlen vorhersagen',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `wartezeiten = [5, 12, 7, 12, 3]

print(max(wartezeiten), min(wartezeiten))
print(wartezeiten.count(12))
print(wartezeiten.index(12))
print(10 in wartezeiten)`,
            expectedOutput: '12 3\n2\n1\nFalse',
            explanation:
              'max() und min() liefern 12 und 3. count(12) zählt beide Zwölfen. index(12) nennt nur die erste Fundstelle, das ist Index 1. Die 10 kommt nicht vor, deshalb ergibt 10 in wartezeiten False.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Die 12 kommt zweimal vor. Welche der Fragen interessiert sich für alle Vorkommen, welche nur für das erste?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'count() zählt alle Vorkommen, index() nennt die erste Position.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['listen-auswerten', 'code-tracing'],
        },
        {
          slug: 'e4-in-pruefen',
          type: 'SINGLE_CHOICE',
          title: 'Ist es dabei?',
          prompt:
            'In der Liste allergene stehen die Allergene eines Gerichts. Welche Bedingung prüft am zuverlässigsten, ob "Nüsse" darunter sind?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: 'if allergene.index("Nüsse"):',
                feedback:
                  'Fehlen die Nüsse, bricht das Programm mit einem ValueError ab. Stehen sie an Position 0, ergibt die Bedingung außerdem False – obwohl sie dabei sind.',
              },
              {
                id: 'b',
                text: 'if "Nüsse" in allergene:',
                feedback:
                  'Genau. in liefert True oder False und funktioniert unabhängig von der Position.',
              },
              {
                id: 'c',
                text: 'if allergene == "Nüsse":',
                feedback:
                  'Das vergleicht die ganze Liste mit einem einzelnen Text. Das ergibt immer False, auch wenn Nüsse enthalten sind.',
              },
              {
                id: 'd',
                text: 'if allergene.count("Nüsse") > 1:',
                feedback:
                  'count() wäre möglich, aber > 1 verlangt mindestens zwei Vorkommen. Ein einzelnes Vorkommen würde übersehen.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Spiele jede Antwort mit einer Liste durch, in der „Nüsse“ ganz vorne steht, und mit einer ohne Nüsse.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Für die Frage „Kommt das vor?“ gibt es einen eigenen Operator, der direkt True oder False liefert.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['listen-auswerten', 'if-bedingung'],
        },
        {
          slug: 'e4-enumerate-luecken',
          type: 'CODE_COMPLETION',
          title: 'Nummerierte Liste',
          prompt: 'Ergänze die Lücken so, dass die Ausgabe lautet:\n\n1. Mira\n2. Jonas\n3. Elif',
          payload: {
            kind: 'codeCompletion',
            template: `teilnehmende = ["Mira", "Jonas", "Elif"]

for nummer, name in {{blank:funktion}}(teilnehmende, start={{blank:start}}):
    print(f"{nummer}. {name}")`,
            blanks: [
              {
                id: 'funktion',
                accepted: ['enumerate'],
                caseSensitive: true,
                description: 'Funktion, die Nummer und Element liefert',
                wrongHint:
                  'Gesucht ist die Funktion, die zu jedem Element eine laufende Nummer liefert.',
              },
              {
                id: 'start',
                accepted: ['1'],
                caseSensitive: true,
                description: 'Startwert der Nummerierung',
                wrongHint:
                  'Ohne Angabe beginnt die Zählung bei 0. Mit welcher Zahl soll die erste Zeile beginnen?',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'In der for-Zeile stehen zwei Laufvariablen. Woher kommen zwei Werte je Durchlauf?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'enumerate(liste, start=…) liefert je Durchlauf ein Paar aus Nummer und Element.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['listen-auswerten', 'for-schleife'],
        },
        {
          slug: 'e4-temperaturen-schreiben',
          type: 'WRITE_CODE',
          title: 'Wetterbericht der Woche',
          prompt:
            'In temperaturen stehen die Mittagstemperaturen von Montag (Tag 1) bis Sonntag (Tag 7).\n\nGib genau diese vier Zeilen aus:\n\nHöchstwert: 23.5 Grad an Tag 5\nTiefstwert: 14.5 Grad an Tag 1\nDurchschnitt: 19.1 Grad\nTage über 20 Grad: 3\n\nDer Durchschnitt hat eine Nachkommastelle. Ermittle alle Werte aus der Liste, nichts davon soll fest eingetragen sein.',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'max-min',
                description: 'Höchst- und Tiefstwert kommen aus max() und min().',
                mustMatch: 'max\\([\\s\\S]*min\\(|min\\([\\s\\S]*max\\(',
                message: 'Nutze max() und min(), statt die Werte selbst herauszusuchen.',
              },
              {
                id: 'sum',
                description: 'Der Durchschnitt wird mit sum() berechnet.',
                mustMatch: 'sum\\(',
                message: 'Berechne den Durchschnitt mit sum(temperaturen) / len(temperaturen).',
              },
              {
                id: 'tag',
                description: 'Der Tag wird über die Position ermittelt.',
                mustMatch: '\\.index\\(|enumerate\\(',
                message:
                  'Den Tag bestimmst du über die Position des Werts, etwa mit temperaturen.index(hoechst) + 1.',
              },
            ],
          },
          starterCode: 'temperaturen = [14.5, 17.0, 21.5, 19.0, 23.5, 22.0, 16.5]\n',
          solution: `temperaturen = [14.5, 17.0, 21.5, 19.0, 23.5, 22.0, 16.5]

hoechst = max(temperaturen)
tiefst = min(temperaturen)
print(f"Höchstwert: {hoechst} Grad an Tag {temperaturen.index(hoechst) + 1}")
print(f"Tiefstwert: {tiefst} Grad an Tag {temperaturen.index(tiefst) + 1}")

durchschnitt = sum(temperaturen) / len(temperaturen)
print(f"Durchschnitt: {durchschnitt:.1f} Grad")

warme_tage = 0
for temperatur in temperaturen:
    if temperatur > 20:
        warme_tage = warme_tage + 1
print(f"Tage über 20 Grad: {warme_tage}")`,
          solutionNotes:
            'Für Höchst-, Tiefst- und Durchschnittswert gibt es fertige Funktionen. index() liefert die Position ab 0, deshalb + 1 für die Tagesnummer. „Über 20 Grad“ ist eine Frage mit Bedingung – dafür braucht es weiterhin einen Zähler in einer Schleife.',
          publicTests: [
            {
              id: 't1',
              name: 'Alle vier Zeilen stimmen',
              expectedStdout:
                'Höchstwert: 23.5 Grad an Tag 5\nTiefstwert: 14.5 Grad an Tag 1\nDurchschnitt: 19.1 Grad\nTage über 20 Grad: 3',
              failureHint:
                'Prüfe die Tagesnummer (Position + 1) und die Formatangabe :.1f beim Durchschnitt.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Die Liste bleibt unverändert',
              assertion:
                'assert temperaturen == [14.5, 17.0, 21.5, 19.0, 23.5, 22.0, 16.5], "temperaturen soll unverändert bleiben"',
              failureHint:
                'Für den Bericht wird die Liste nur gelesen, nicht sortiert oder verändert.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche der vier Fragen beantwortet eine fertige Funktion, und welche braucht eine Bedingung?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'max(), min() und sum() fassen die Liste zusammen. index() liefert die Position eines Werts, beginnend bei 0.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Höchst- und Tiefstwert bestimmen und mit Position + 1 ausgeben, Durchschnitt mit :.1f ausgeben, dann mit einem Zähler die warmen Tage zählen.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die erste Ausgabe sieht so aus:',
              code: 'hoechst = max(temperaturen)\nprint(f"Höchstwert: {hoechst} Grad an Tag {temperaturen.index(hoechst) + 1}")',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'max() liefert 23.5, das an Index 4 steht – also Tag 5. min() liefert 14.5 an Index 0, also Tag 1. Die Summe aller Werte ist 134.0, geteilt durch 7 ergibt 19.142…, mit :.1f gerundet 19.1. Über 20 Grad liegen 21.5, 23.5 und 22.0 – der Zähler erhöht sich dreimal.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['listen-auswerten', 'zaehler-variable', 'f-string'],
        },
        {
          slug: 'e4-lager-transfer',
          type: 'TRANSFER',
          title: 'Übertragen: Nachbestellen',
          prompt:
            'Im Lager stehen zwei Listen: artikel mit den Namen und bestand mit der Menge je Artikel – an derselben Position gehören sie zusammen.\n\nGib für jeden Artikel mit Bestand 0 eine Zeile aus:\n\nNachbestellen: Dübel\n\nGib danach genau eine Zeile mit der Anzahl aus:\n\n2 Artikel nachbestellen',
          transferContext:
            'Dieselbe Zählung mit Bedingung wie bei den warmen Tagen. Neu ist, dass die Position eines Werts den Weg in eine zweite Liste weist.',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'position',
                description: 'Die Position wird beim Durchlaufen mitgeführt.',
                mustMatch: 'enumerate\\(|range\\(\\s*len\\(',
                message:
                  'Du brauchst je Durchlauf die Position, um in artikel den passenden Namen zu finden. enumerate(bestand) liefert sie mit.',
              },
            ],
          },
          starterCode:
            'artikel = ["Schrauben", "Dübel", "Nägel", "Haken"]\nbestand = [120, 0, 45, 0]\n',
          solution: `artikel = ["Schrauben", "Dübel", "Nägel", "Haken"]
bestand = [120, 0, 45, 0]

anzahl = 0
for position, menge in enumerate(bestand):
    if menge == 0:
        print(f"Nachbestellen: {artikel[position]}")
        anzahl = anzahl + 1

print(f"{anzahl} Artikel nachbestellen")`,
          solutionNotes:
            'enumerate(bestand) liefert Position und Menge. Mit derselben Position steht in artikel der zugehörige Name. Der Zähler erhöht sich nur innerhalb des if. bestand.count(0) würde die Anzahl ebenfalls liefern – die Namen bekäme man damit aber nicht.',
          publicTests: [
            {
              id: 't1',
              name: 'Beide fehlenden Artikel und die Anzahl',
              expectedStdout: 'Nachbestellen: Dübel\nNachbestellen: Haken\n2 Artikel nachbestellen',
              failureHint:
                'Die Anzahl soll nur einmal am Ende erscheinen. Prüfe außerdem, ob du mit der Position den richtigen Namen erwischst.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Die Listen bleiben unverändert',
              assertion:
                'assert artikel == ["Schrauben", "Dübel", "Nägel", "Haken"] and bestand == [120, 0, 45, 0], "Die Listen sollen unverändert bleiben"',
              failureHint: 'Die beiden Listen werden nur gelesen, nicht verändert.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wenn du in bestand eine 0 findest: Woher weißt du, welcher Name dazugehört?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Gleiche Position heißt gleicher Artikel. enumerate() gibt dir zu jeder Menge ihre Position.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Zähler auf 0, Schleife mit enumerate über bestand, im if den Namen über die Position ausgeben und zählen, nach der Schleife die Anzahl.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Schleife beginnt so:',
              code: 'for position, menge in enumerate(bestand):\n    if menge == 0:',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'An den Positionen 1 und 3 steht in bestand eine 0. artikel[1] ist "Dübel", artikel[3] ist "Haken". Bei jedem Treffer erhöht sich der Zähler um eins, nach der Schleife steht er auf 2. Die Abschlusszeile steht am linken Rand und läuft deshalb nur einmal.',
            },
          ],
          difficulty: 4,
          scaffoldLevel: 5,
          conceptSlugs: ['listen-auswerten', 'listenindex', 'zaehler-variable'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'tupel-und-entpacken',
      title: 'Tupel und Entpacken',
      learningObjectives: [
        'Du kannst ein Tupel anlegen und weißt, dass es sich nach dem Anlegen nicht mehr verändern lässt.',
        'Du kannst ein Tupel in mehrere Variablen entpacken und so zwei Werte ohne Hilfsvariable tauschen.',
        'Du kannst eine Liste von Tupeln durchlaufen und die Teile direkt in der for-Zeile entpacken.',
      ],
      everydayProblem:
        'Ein Produkt hat einen Namen und einen Preis, ein Ort eine Breite und eine Länge, ein Termin ein Datum und eine Uhrzeit. Solche Werte gehören fest zusammen. Sie in zwei getrennten Listen zu führen, ist fehleranfällig: Wird in einer Liste etwas eingefügt, passt die Zuordnung nicht mehr.',
      mentalModel:
        'Ein Tupel ist ein verschweißtes Päckchen. Du schreibst es mit runden statt eckigen Klammern, und was einmal drin ist, bleibt drin – kein append(), keine Zuweisung an einen Index. Gerade das macht es verlässlich für Werte, die zusammengehören. Beim Entpacken öffnest du das Päckchen und verteilst den Inhalt auf mehrere Variablen in einem Zug: name, preis = produkt. Die Anzahl der Variablen links muss zur Anzahl der Teile passen.',
      workedExample: {
        code: `produkt = ("Kaffee", 4.5)
name, preis = produkt
print(f"{name} kostet {preis:.2f} Euro")

warenkorb = [("Tee", 3.2), ("Kuchen", 2.8)]
for name, preis in warenkorb:
    print(f"{name}: {preis:.2f} Euro")

links, rechts = "A", "B"
links, rechts = rechts, links
print(links, rechts)`,
        annotations: [
          { line: 1, text: 'Runde Klammern: ein Tupel aus zwei Werten.' },
          {
            line: 2,
            text: 'Entpacken: Der erste Teil landet in name, der zweite in preis.',
          },
          {
            line: 5,
            text: 'Eine Liste von Tupeln – jedes Tupel hält Name und Preis zusammen.',
          },
          {
            line: 6,
            text: 'Das Entpacken geschieht direkt in der for-Zeile. Je Durchlauf bekommen name und preis ihre Werte.',
          },
          {
            line: 10,
            text: 'Rechts entsteht zuerst ein Tupel ("B", "A"), das dann links entpackt wird. So tauschen zwei Variablen ihre Werte ohne Hilfsvariable.',
          },
        ],
        output: 'Kaffee kostet 4.50 Euro\nTee: 3.20 Euro\nKuchen: 2.80 Euro\nB A',
        trace: [
          { step: 1, description: 'Entpacken.', state: 'name = "Kaffee", preis = 4.5' },
          { step: 2, description: 'Erster Durchlauf.', state: 'name = "Tee", preis = 3.2' },
          { step: 3, description: 'Zweiter Durchlauf.', state: 'name = "Kuchen", preis = 2.8' },
          { step: 4, description: 'Tausch.', state: 'links = "B", rechts = "A"' },
        ],
      },
      reflectionPrompts: [
        'Bei welchen Daten aus deinem Alltag wäre es ein Vorteil, dass sie sich nicht versehentlich ändern lassen?',
        'Was passiert vermutlich, wenn links weniger Variablen stehen, als das Tupel Teile hat?',
      ],
      commonMistakes: [
        {
          mistake: 'Ein Element eines Tupels per Index überschreiben wollen.',
          why: 'Tupel sind unveränderlich. Python meldet einen TypeError.',
          fix: 'Ein neues Tupel mit dem geänderten Wert anlegen oder, wenn sich Werte oft ändern, eine Liste verwenden.',
        },
        {
          mistake: 'Beim Entpacken eine falsche Anzahl von Variablen angeben.',
          why: 'Python verlangt, dass links genau so viele Namen stehen, wie das Tupel Teile hat. Sonst gibt es einen ValueError.',
          fix: 'Vorher zählen, wie viele Werte im Tupel stehen.',
        },
        {
          mistake: 'Beim Tauschen zuerst a = b schreiben und dann b = a.',
          why: 'Nach a = b ist der alte Wert von a verloren. Beide Variablen haben danach denselben Wert.',
          fix: 'a, b = b, a in einer einzigen Zeile schreiben.',
        },
      ],
      estimatedMinutes: 14,
      primaryConceptSlugs: ['tupel'],
      supportingConceptSlugs: ['for-schleife', 'listen-veraendern'],
      prerequisiteConceptSlugs: ['liste', 'listenindex', 'listen-veraendern', 'f-string'],
      exercises: [
        {
          slug: 'e4-tupel-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Auspacken und tauschen',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `punkt = (3, 7)
x, y = punkt
print(x + y)

a = 1
b = 2
a, b = b, a
print(a, b)`,
            expectedOutput: '10\n2 1',
            explanation:
              'Beim Entpacken bekommt x den ersten Teil (3) und y den zweiten (7), die Summe ist 10. In a, b = b, a entsteht rechts zuerst das Tupel (2, 1). Erst danach wird es links verteilt – deshalb tauschen a und b ihre Werte.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was steht rechts vom Gleichheitszeichen, bevor links irgendetwas zugewiesen wird?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Python wertet die rechte Seite vollständig aus und verteilt das Ergebnis dann von links nach rechts auf die Namen.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['tupel', 'zuweisung'],
        },
        {
          slug: 'e4-tupel-fehler',
          type: 'FIND_ERROR',
          title: 'Öffnungszeiten ändern',
          prompt:
            'Das Programm soll die Schließzeit auf 20 Uhr verlängern, bricht aber ab. Markiere die Zeile, die den Fehler verursacht.',
          payload: {
            kind: 'findError',
            codeLines: [
              'oeffnungszeiten = ("08:00", "18:00")',
              'print("Öffnet um", oeffnungszeiten[0])',
              'oeffnungszeiten[1] = "20:00"',
              'print("Schließt um", oeffnungszeiten[1])',
            ],
            faultyLineNumbers: [3],
            explanation:
              'oeffnungszeiten ist ein Tupel, erkennbar an den runden Klammern. Lesen per Index klappt (Zeile 2), aber Zeile 3 will einen Teil überschreiben. Das lässt ein Tupel nicht zu. Richtig wäre ein neues Tupel: oeffnungszeiten = (oeffnungszeiten[0], "20:00").',
            traceback:
              'Traceback (most recent call last):\n  File "<exec>", line 3, in <module>\nTypeError: \'tuple\' object does not support item assignment',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Achte auf die Klammern in Zeile 1. Was für ein Wert ist das?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein Tupel lässt sich lesen, aber nicht verändern. „does not support item assignment“ heißt: Zuweisung an einen Teil nicht erlaubt.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['tupel', 'fehlermeldung'],
        },
        {
          slug: 'e4-liste-oder-tupel',
          type: 'MULTIPLE_CHOICE',
          title: 'Liste oder Tupel?',
          prompt: 'Für welche Daten passt ein Tupel besser als eine Liste? Wähle alle passenden.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'a',
                text: 'Die Koordinaten eines Ortes als (Breite, Länge)',
                feedback:
                  'Passt. Zwei Werte mit fester Bedeutung, die zusammengehören und sich nicht einzeln ändern sollen.',
              },
              {
                id: 'b',
                text: 'Eine Einkaufsliste, die im Laufe des Tages wächst',
                feedback:
                  'Passt nicht. Hier wird angehängt und gestrichen – dafür braucht es eine veränderbare Liste.',
              },
              {
                id: 'c',
                text: 'Ein Datum als (Jahr, Monat, Tag)',
                feedback: 'Passt. Feste Anzahl, feste Bedeutung je Position.',
              },
              {
                id: 'd',
                text: 'Eine Warteschlange, aus der vorne Personen entnommen werden',
                feedback: 'Passt nicht. pop() verändert die Sammlung – das kann ein Tupel nicht.',
              },
            ],
            correctOptionIds: ['a', 'c'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Frage bei jedem Beispiel: Ändert sich die Anzahl der Werte im Lauf des Programms?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Tupel passen zu einer festen Anzahl von Werten mit fester Bedeutung je Position. Listen passen zu Sammlungen, die wachsen oder schrumpfen.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['tupel', 'liste'],
        },
        {
          slug: 'e4-tausch-refactor',
          type: 'REFACTOR',
          title: 'Tauschen ohne Hilfsvariable',
          prompt:
            'Das Programm tauscht die Werte von links und rechts mit einer Hilfsvariable. Schreibe es so um, dass der Tausch in einer einzigen Zeile ohne Hilfsvariable geschieht. Die Ausgabe bleibt:\n\nTee Kaffee',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'ohne-hilfe',
                description: 'Es wird keine Hilfsvariable verwendet.',
                mustNotMatch: '\\bhilfe\\b',
                message:
                  'Die Variable hilfe soll verschwinden. Ein Tupel kann den Tausch allein erledigen.',
              },
              {
                id: 'tausch',
                description: 'Der Tausch geschieht durch Entpacken.',
                mustMatch: 'links\\s*,\\s*rechts\\s*=\\s*rechts\\s*,\\s*links',
                message: 'Tausche mit links, rechts = rechts, links.',
              },
            ],
          },
          starterCode:
            'links = "Kaffee"\nrechts = "Tee"\n\nhilfe = links\nlinks = rechts\nrechts = hilfe\n\nprint(links, rechts)\n',
          solution: `links = "Kaffee"
rechts = "Tee"

links, rechts = rechts, links

print(links, rechts)`,
          solutionNotes:
            'Rechts vom Gleichheitszeichen entsteht zuerst das Tupel ("Tee", "Kaffee"). Erst danach wird es auf links und rechts verteilt. Deshalb geht kein Wert verloren, und die Hilfsvariable ist überflüssig.',
          publicTests: [
            {
              id: 't1',
              name: 'Die Werte sind getauscht',
              expectedStdout: 'Tee Kaffee',
              failureHint: 'links soll danach "Tee" enthalten und rechts "Kaffee".',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Beide Variablen haben die getauschten Werte',
              assertion:
                'assert (links, rechts) == ("Tee", "Kaffee"), "links und rechts sollen getauscht sein"',
              failureHint: 'Prüfe, ob wirklich beide Variablen ihren Wert gewechselt haben.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Warum braucht die Vorlage überhaupt eine Hilfsvariable? Was ginge ohne sie verloren?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Beim Entpacken wird die rechte Seite vollständig ausgewertet, bevor links etwas zugewiesen wird.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Die drei Zeilen mit hilfe durch eine einzige Zeile ersetzen, in der links und rechts zugleich ihre neuen Werte bekommen.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Links vom Gleichheitszeichen steht:',
              code: 'links, rechts = …',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'links, rechts = rechts, links baut rechts zuerst ("Tee", "Kaffee") und verteilt das dann: links bekommt "Tee", rechts bekommt "Kaffee". Weil beide Werte schon gelesen sind, bevor einer überschrieben wird, braucht es keine Hilfsvariable.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['tupel', 'zuweisung'],
        },
        {
          slug: 'e4-produkte-schreiben',
          type: 'WRITE_CODE',
          title: 'Kassenbon',
          prompt:
            'warenkorb ist eine Liste von Tupeln aus Produktname und Preis.\n\nGib für jedes Produkt eine Zeile aus und danach die Summe:\n\nKaffee: 4.50 Euro\nTee: 3.20 Euro\nKuchen: 2.80 Euro\nSumme: 10.50 Euro\n\nEntpacke Name und Preis direkt in der for-Zeile.',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'entpacken',
                description: 'Name und Preis werden in der for-Zeile entpackt.',
                mustMatch: 'for\\s+\\w+\\s*,\\s*\\w+\\s+in\\b',
                message:
                  'Entpacke direkt in der for-Zeile, etwa: for name, preis in warenkorb:. Das ist lesbarer als produkt[0] und produkt[1].',
              },
            ],
          },
          starterCode: 'warenkorb = [("Kaffee", 4.5), ("Tee", 3.2), ("Kuchen", 2.8)]\n',
          solution: `warenkorb = [("Kaffee", 4.5), ("Tee", 3.2), ("Kuchen", 2.8)]

summe = 0
for name, preis in warenkorb:
    print(f"{name}: {preis:.2f} Euro")
    summe = summe + preis

print(f"Summe: {summe:.2f} Euro")`,
          solutionNotes:
            'In der for-Zeile wird jedes Tupel in name und preis entpackt. Der Akkumulator summe sammelt die Preise. :.2f sorgt für zwei Nachkommastellen – das gleicht auch kleine Rundungsreste beim Rechnen mit Kommazahlen aus.',
          publicTests: [
            {
              id: 't1',
              name: 'Alle Positionen und die Summe',
              expectedStdout:
                'Kaffee: 4.50 Euro\nTee: 3.20 Euro\nKuchen: 2.80 Euro\nSumme: 10.50 Euro',
              failureHint:
                'Achte auf zwei Nachkommastellen und darauf, dass die Summe nur einmal am Ende erscheint.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'summe enthält den Gesamtbetrag',
              assertion: 'assert round(summe, 2) == 10.5, "In summe soll der Gesamtbetrag stehen"',
              failureHint: 'Sammle die Preise in einer Variable namens summe.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Jedes Element von warenkorb hat zwei Teile. Wie kommst du in der for-Zeile an beide heran?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'In der for-Zeile darf links eine Gruppe von Namen stehen: for name, preis in warenkorb:.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Summe auf 0, for mit Entpacken, eingerückt ausgeben und aufsummieren, danach die Summe ausgeben.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Schleife sieht so aus:',
              code: 'for name, preis in warenkorb:\n    print(f"{name}: {preis:.2f} Euro")',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Im ersten Durchlauf wird ("Kaffee", 4.5) in name = "Kaffee" und preis = 4.5 entpackt, in den nächsten entsprechend Tee und Kuchen. summe wächst auf 4.5, 7.7 und 10.5. Die Ausgabe der Summe steht am linken Rand und läuft einmal nach der Schleife.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['tupel', 'for-schleife', 'akkumulator'],
        },
      ],
    },
  ],
};
