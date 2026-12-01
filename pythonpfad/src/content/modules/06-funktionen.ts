import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 6 – Funktionen.
 *
 * Bis hierher laufen Programme von oben nach unten. Mit Funktionen bekommt
 * ein Ablauf einen Namen und lässt sich wiederverwenden. Der häufigste
 * Stolperstein ist der Unterschied zwischen print() und return – deshalb
 * zieht er sich durch alle vier Lektionen: Eine Funktion, die nur ausgibt,
 * lässt sich nicht weiterverwenden.
 */
export const modulFunktionen: ModuleDraft = {
  slug: 'funktionen',
  title: 'Funktionen',
  summary:
    'Funktionen definieren und aufrufen, Parameter und Rückgabewerte, Standardwerte und benannte Argumente, Gültigkeitsbereich – damit ein Ablauf einen Namen bekommt und sich beliebig oft verwenden lässt.',
  rationale:
    'Mit Listen und Wörterbüchern gibt es jetzt Abläufe, die sich lohnen, in Funktionen zu fassen: summieren, zählen, auswerten. Funktionen machen Programme kürzer, prüfbar und verständlich. Sie sind Voraussetzung für Modul 7, in dem Fehler gezielt gesucht und mit eigenen Prüfungen abgesichert werden.',
  prerequisiteModuleSlugs: ['woerterbuecher-und-mengen'],
  lessons: [
    // ---------------------------------------------------------------------
    {
      slug: 'funktionen-definieren',
      title: 'Funktionen definieren und aufrufen',
      learningObjectives: [
        'Du kannst mit def eine Funktion ohne Parameter definieren und sie über ihren Namen mit Klammern aufrufen.',
        'Du weißt, dass die Definition allein nichts ausführt, und kannst vorhersagen, wann der Rumpf läuft.',
        'Du erkennst den Fehler, eine Funktion vor ihrer Definition aufzurufen, an der Meldung NameError.',
      ],
      everydayProblem:
        'In einem Bericht soll zwischen allen Abschnitten dieselbe Trennlinie stehen. Kopierst du die Zeile fünfmal und willst später eine andere Linie, musst du fünf Stellen ändern – und übersiehst garantiert eine.',
      mentalModel:
        'Eine Funktion ist eine Rezeptkarte. Mit def schreibst du das Rezept auf und gibst ihm einen Namen – gekocht wird dabei noch nichts. Erst der Aufruf trennlinie() holt die Karte hervor und arbeitet sie Zeile für Zeile ab. Danach geht es an der Stelle weiter, an der aufgerufen wurde. Weil Python das Programm von oben nach unten liest, muss die Karte geschrieben sein, bevor jemand nach ihr fragt.',
      workedExample: {
        code: `def trennlinie():
    print("-" * 20)

print("Bericht")
trennlinie()
print("Umsatz: 1200 Euro")
trennlinie()`,
        annotations: [
          {
            line: 1,
            text: 'def, der Name, leere Klammern und ein Doppelpunkt. Damit beginnt die Definition.',
          },
          {
            line: 2,
            text: 'Der eingerückte Rumpf. "-" * 20 wiederholt den Strich zwanzigmal.',
          },
          {
            line: 4,
            text: 'Hier beginnt das eigentliche Programm. Bis hierher wurde nichts ausgegeben.',
          },
          {
            line: 5,
            text: 'Der Aufruf: Name und Klammern. Jetzt läuft der Rumpf, danach geht es mit Zeile 6 weiter.',
          },
        ],
        output: 'Bericht\n--------------------\nUmsatz: 1200 Euro\n--------------------',
        trace: [
          {
            step: 1,
            description: 'Definition gelesen.',
            state: 'trennlinie ist bekannt, nichts ausgegeben',
          },
          { step: 2, description: 'Erster Aufruf.', state: 'Rumpf läuft: Linie' },
          { step: 3, description: 'Zweiter Aufruf.', state: 'Rumpf läuft erneut: Linie' },
        ],
      },
      reflectionPrompts: [
        'Woran erkennst du in einem Programm, dass eine Stelle eine eigene Funktion verdient?',
        'Was ändert sich für die Wartung, wenn die Trennlinie nur noch an einer Stelle steht?',
      ],
      commonMistakes: [
        {
          mistake: 'Die Funktion aufrufen, bevor sie definiert ist.',
          why: 'Python liest von oben nach unten. Beim Aufruf ist der Name noch unbekannt – es gibt einen NameError.',
          fix: 'Definitionen an den Anfang des Programms stellen, Aufrufe danach.',
        },
        {
          mistake: 'Beim Aufruf die Klammern vergessen: trennlinie statt trennlinie().',
          why: 'Ohne Klammern wird die Funktion nur erwähnt, aber nicht ausgeführt. Es passiert nichts.',
          fix: 'Zum Aufrufen immer Name und Klammern schreiben.',
        },
        {
          mistake: 'Den Rumpf nicht einrücken.',
          why: 'Ohne Einrückung gehört die Zeile nicht zur Funktion. Python meldet einen IndentationError oder führt sie sofort aus.',
          fix: 'Alles, was zur Funktion gehört, eine Stufe einrücken – wie bei if und for.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['funktion-definieren'],
      supportingConceptSlugs: ['code-tracing', 'fehlermeldung'],
      prerequisiteConceptSlugs: ['print-ausgabe', 'for-schleife'],
      exercises: [
        {
          slug: 'e6-aufruf-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Wann läuft der Rumpf?',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `def hallo():
    print("Hallo")
    print("Willkommen")

print("Start")
hallo()
hallo()
print("Ende")`,
            expectedOutput: 'Start\nHallo\nWillkommen\nHallo\nWillkommen\nEnde',
            explanation:
              'Die Definition gibt nichts aus. Zuerst erscheint "Start". Jeder der beiden Aufrufe führt den Rumpf vollständig aus, also zweimal Hallo und Willkommen. Danach folgt "Ende".',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Zeile wird als erste wirklich ausgeführt?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'def legt nur fest, was später passieren soll. Ausgeführt wird der Rumpf bei jedem Aufruf neu.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['funktion-definieren', 'code-tracing'],
        },
        {
          slug: 'e6-def-ohne-aufruf',
          type: 'SINGLE_CHOICE',
          title: 'Nur definiert',
          prompt: 'Was gibt dieses Programm aus?',
          payload: {
            kind: 'singleChoice',
            code: 'def melden():\n    print("Gemeldet")',
            options: [
              {
                id: 'a',
                text: 'Gemeldet',
                feedback:
                  'Das stünde da, wenn melden() aufgerufen würde. Das Programm definiert die Funktion aber nur.',
              },
              {
                id: 'b',
                text: 'Gar nichts',
                feedback:
                  'Genau. Eine Definition beschreibt nur, was beim Aufruf passieren soll. Ohne Aufruf läuft der Rumpf nie.',
              },
              {
                id: 'c',
                text: 'Eine Fehlermeldung',
                feedback:
                  'Die Definition ist fehlerfrei. Es fehlt nur der Aufruf – das ist kein Fehler.',
              },
              {
                id: 'd',
                text: 'melden',
                feedback:
                  'Der Name einer Funktion wird nicht ausgegeben, nur weil sie definiert wird.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Suche im Programm eine Zeile, in der melden mit Klammern steht, ohne def davor.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein Rumpf läuft nur bei einem Aufruf.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['funktion-definieren'],
        },
        {
          slug: 'e6-aufruf-vor-definition',
          type: 'FIND_ERROR',
          title: 'Zu früh gefragt',
          prompt: 'Das Programm bricht sofort ab. Markiere die Zeile, die den Fehler verursacht.',
          payload: {
            kind: 'findError',
            codeLines: ['begruessen()', '', 'def begruessen():', '    print("Guten Morgen")'],
            faultyLineNumbers: [1],
            explanation:
              'Python liest von oben nach unten. In Zeile 1 ist begruessen noch unbekannt, weil die Definition erst in Zeile 3 kommt – deshalb der NameError. Der Aufruf gehört hinter die Definition.',
            traceback:
              'Traceback (most recent call last):\n  File "<exec>", line 1, in <module>\nNameError: name \'begruessen\' is not defined',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'In welcher Reihenfolge liest Python die Zeilen, und was weiß es in Zeile 1 schon?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein NameError bedeutet: Dieser Name ist an dieser Stelle noch nicht bekannt.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['funktion-definieren', 'fehlermeldung'],
        },
        {
          slug: 'e6-kopfzeile-schreiben',
          type: 'WRITE_CODE',
          title: 'Kassenzettel mit Kopfzeile',
          prompt:
            'Auf jedem Kassenzettel des Cafés steht oben dieselbe Zeile. Schreibe eine Funktion kopfzeile(), die genau diese Zeile ausgibt:\n\n*** Café am Markt ***\n\nRufe sie vor jeder der beiden Bestellungen auf, sodass die Ausgabe lautet:\n\n*** Café am Markt ***\nKaffee 2.50\n*** Café am Markt ***\nTee 2.20\n\nDer Text der Kopfzeile soll im Programm nur einmal vorkommen.',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'def',
                description: 'Es wird eine Funktion kopfzeile definiert.',
                mustMatch: 'def\\s+kopfzeile\\s*\\(\\s*\\)\\s*:',
                message: 'Definiere die Funktion mit def kopfzeile():.',
              },
              {
                id: 'einmal',
                description: 'Der Text der Kopfzeile steht nur einmal im Programm.',
                mustNotMatch: 'Café am Markt[\\s\\S]*Café am Markt',
                message:
                  'Der Text steht noch mehrfach im Programm. Er gehört nur in die Funktion; an den anderen Stellen steht der Aufruf.',
              },
            ],
          },
          starterCode: '',
          solution: `def kopfzeile():
    print("*** Café am Markt ***")

kopfzeile()
print("Kaffee 2.50")
kopfzeile()
print("Tee 2.20")`,
          solutionNotes:
            'Die Kopfzeile steht genau einmal im Programm – in der Funktion. Soll sie sich ändern, reicht eine Änderung. Die Aufrufe stehen nach der Definition, weil Python von oben nach unten liest.',
          publicTests: [
            {
              id: 't1',
              name: 'Kopfzeile vor jeder Bestellung',
              expectedStdout: '*** Café am Markt ***\nKaffee 2.50\n*** Café am Markt ***\nTee 2.20',
              failureHint: 'Rufe kopfzeile() vor jeder der beiden Bestellungen auf.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'kopfzeile ist eine Funktion',
              assertion: 'assert callable(kopfzeile), "kopfzeile soll eine Funktion sein"',
              failureHint: 'Definiere kopfzeile mit def, nicht als Variable.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Zeile wiederholt sich? Genau die gehört in die Funktion.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'def name(): mit eingerücktem Rumpf definiert, name() ruft auf.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: zuerst die Definition mit der Ausgabe im Rumpf, danach abwechselnd Aufruf und Bestellung.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Definition:',
              code: 'def kopfzeile():\n    print("*** Café am Markt ***")',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Die Definition merkt sich nur, was zu tun ist. Der erste Aufruf gibt die Kopfzeile aus, dann folgt "Kaffee 2.50". Der zweite Aufruf gibt sie erneut aus, dann folgt "Tee 2.20". Der Text steht dabei nur einmal im Programm.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['funktion-definieren', 'print-ausgabe'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'parameter-und-rueckgabe',
      title: 'Parameter und Rückgabewert',
      learningObjectives: [
        'Du kannst einer Funktion über Parameter Werte übergeben und mit return ein Ergebnis zurückgeben.',
        'Du kannst print() und return unterscheiden und weißt, dass eine Funktion ohne return None zurückgibt.',
        'Du erkennst, wenn eine Fehlermeldung an einer anderen Stelle erscheint als die eigentliche Ursache.',
      ],
      everydayProblem:
        'Im Shop soll an vielen Stellen aus einem Nettopreis der Bruttopreis werden: in der Produktliste, im Warenkorb, auf der Rechnung. Eine Funktion, die den Bruttopreis nur ausgibt, hilft im Warenkorb nicht – dort soll mit dem Ergebnis weitergerechnet werden.',
      mentalModel:
        'Eine Funktion mit Parametern ist ein Automat mit Einwurfschlitz und Ausgabefach. Beim Aufruf brutto(100) wirfst du 100 ein; im Automaten heißt der eingeworfene Wert netto. return legt das Ergebnis ins Ausgabefach – der Aufrufer kann es nehmen, speichern und weiterverwenden. print() dagegen ist ein Display am Automaten: Du siehst den Wert, aber im Ausgabefach liegt nichts. Wer dann trotzdem hineingreift, bekommt None.',
      workedExample: {
        code: `def brutto(netto):
    return round(netto * 1.19, 2)

preis = brutto(100)
print(preis)
print(brutto(25))

def zeige_brutto(netto):
    print(round(netto * 1.19, 2))

ergebnis = zeige_brutto(10)
print(ergebnis)`,
        annotations: [
          {
            line: 1,
            text: 'netto ist ein Parameter: eine Variable, die beim Aufruf ihren Wert bekommt.',
          },
          {
            line: 2,
            text: 'return gibt das Ergebnis an den Aufrufer zurück und beendet die Funktion.',
          },
          {
            line: 4,
            text: 'Der Aufruf liefert 119.0, das in preis gespeichert wird.',
          },
          {
            line: 9,
            text: 'Diese Funktion zeigt das Ergebnis nur an. Ein return fehlt.',
          },
          {
            line: 11,
            text: 'Der Aufruf gibt 11.9 aus. In ergebnis landet aber None – es gab nichts zurück.',
          },
        ],
        output: '119.0\n29.75\n11.9\nNone',
        trace: [
          { step: 1, description: 'brutto(100).', state: 'netto = 100, Rückgabe 119.0' },
          { step: 2, description: 'brutto(25).', state: 'netto = 25, Rückgabe 29.75' },
          {
            step: 3,
            description: 'zeige_brutto(10).',
            state: 'Ausgabe 11.9, Rückgabe None',
          },
        ],
      },
      reflectionPrompts: [
        'Wie erkennst du an einer Funktion, ob du mit ihrem Ergebnis weiterrechnen kannst?',
        'Warum ist eine Funktion mit return vielseitiger als eine, die das Ergebnis nur ausgibt?',
      ],
      commonMistakes: [
        {
          mistake: 'print() statt return verwenden, wenn das Ergebnis weitergebraucht wird.',
          why: 'Die Funktion gibt dann None zurück. Rechnungen mit dem Ergebnis scheitern mit einem TypeError.',
          fix: 'Ergebnisse mit return zurückgeben und erst beim Aufrufer ausgeben.',
        },
        {
          mistake: 'Code nach return erwarten.',
          why: 'return beendet die Funktion sofort. Zeilen danach laufen nicht mehr.',
          fix: 'return als letzte Zeile eines Ablaufs setzen.',
        },
        {
          mistake: 'Beim Aufruf weniger Werte übergeben, als die Funktion Parameter hat.',
          why: 'Python weiß nicht, welchen Wert der fehlende Parameter haben soll, und meldet einen TypeError.',
          fix: 'Für jeden Parameter einen Wert übergeben oder – nächste Lektion – einen Standardwert festlegen.',
        },
      ],
      estimatedMinutes: 15,
      primaryConceptSlugs: ['parameter-rueckgabe'],
      supportingConceptSlugs: ['funktion-definieren', 'arithmetik'],
      prerequisiteConceptSlugs: ['funktion-definieren', 'arithmetik', 'listen-auswerten'],
      exercises: [
        {
          slug: 'e6-return-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Zurückgeben oder anzeigen?',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `def verdoppeln(zahl):
    return zahl * 2

def drucke_doppelt(zahl):
    print(zahl * 2)

a = verdoppeln(4)
b = drucke_doppelt(5)
print(a)
print(b)`,
            expectedOutput: '10\n8\nNone',
            explanation:
              'verdoppeln(4) gibt nichts aus, sondern liefert 8 zurück. drucke_doppelt(5) gibt sofort 10 aus – das ist die erste Zeile der Ausgabe – und liefert None zurück. Danach folgen a mit 8 und b mit None.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche der beiden Funktionen gibt beim Aufruf schon etwas aus?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'print() zeigt an und gibt nichts zurück, return gibt zurück und zeigt nichts an.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['parameter-rueckgabe', 'code-tracing'],
        },
        {
          slug: 'e6-return-aussagen',
          type: 'MULTIPLE_CHOICE',
          title: 'Was stimmt über return?',
          prompt: 'Welche Aussagen treffen zu? Wähle alle richtigen.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'a',
                text: 'return beendet die Funktion sofort.',
                feedback: 'Richtig. Zeilen nach einem ausgeführten return laufen nicht mehr.',
              },
              {
                id: 'b',
                text: 'Eine Funktion ohne return gibt None zurück.',
                feedback: 'Richtig. None steht für „kein Wert“.',
              },
              {
                id: 'c',
                text: 'print() in einer Funktion gibt den Wert an den Aufrufer zurück.',
                feedback:
                  'Nein. print() zeigt den Wert nur an. Zurückgegeben wird nur, was hinter return steht.',
              },
              {
                id: 'd',
                text: 'Ein Parameter ist eine Variable, die beim Aufruf ihren Wert bekommt.',
                feedback: 'Richtig. Bei brutto(100) hat netto im Rumpf den Wert 100.',
              },
            ],
            correctOptionIds: ['a', 'b', 'd'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Denk an den Automaten: Was ist das Display, was das Ausgabefach?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Nur return füllt das Ausgabefach. Ohne return liegt dort None.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['parameter-rueckgabe'],
        },
        {
          slug: 'e6-flaeche-luecken',
          type: 'CODE_COMPLETION',
          title: 'Fläche berechnen',
          prompt:
            'Ergänze die Lücken so, dass die Funktion die Fläche eines Rechtecks zurückgibt und 12 ausgegeben wird.',
          payload: {
            kind: 'codeCompletion',
            template: `def flaeche(laenge, {{blank:parameter}}):
    {{blank:rueckgabe}} laenge * breite

print(flaeche(4, 3))`,
            blanks: [
              {
                id: 'parameter',
                accepted: ['breite'],
                caseSensitive: true,
                description: 'zweiter Parameter',
                wrongHint:
                  'Im Rumpf wird ein Name verwendet, der noch nirgends festgelegt ist. Genau der fehlt hier.',
              },
              {
                id: 'rueckgabe',
                accepted: ['return'],
                caseSensitive: true,
                description: 'Schlüsselwort für die Rückgabe',
                wrongHint:
                  'Das Ergebnis soll an print() übergeben werden. Welches Schlüsselwort gibt einen Wert zurück?',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Namen verwendet der Rumpf, und woher bekommen sie ihre Werte?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Jeder Name im Rumpf muss ein Parameter oder vorher zugewiesen sein. Das Ergebnis geht mit return zurück.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['parameter-rueckgabe'],
        },
        {
          slug: 'e6-print-statt-return',
          type: 'FIND_ERROR',
          title: 'Die Ursache liegt woanders',
          prompt:
            'Python meldet den Fehler in Zeile 4. Die Ursache steht aber in einer anderen Zeile. Markiere die Zeile, die korrigiert werden muss.',
          payload: {
            kind: 'findError',
            codeLines: [
              'def netto(brutto):',
              '    print(round(brutto / 1.19, 2))',
              '',
              'summe = netto(119) + netto(238)',
              'print(summe)',
            ],
            faultyLineNumbers: [2],
            explanation:
              'netto() gibt das Ergebnis nur aus und liefert deshalb None zurück. In Zeile 4 wird versucht, None + None zu rechnen – dort kracht es. Die Ursache ist aber Zeile 2: Mit return round(brutto / 1.19, 2) würde die Funktion ihr Ergebnis zurückgeben.',
            traceback:
              "Traceback (most recent call last):\n  File \"<exec>\", line 4, in <module>\nTypeError: unsupported operand type(s) for +: 'NoneType' and 'NoneType'",
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Die Meldung spricht von NoneType. Woher kommt in diesem Programm ein None?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine Funktion ohne return liefert None. Mit None lässt sich nicht rechnen.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['parameter-rueckgabe', 'fehlermeldung'],
        },
        {
          slug: 'e6-durchschnitt-schreiben',
          type: 'WRITE_CODE',
          title: 'Notendurchschnitt als Funktion',
          prompt:
            'Schreibe eine Funktion durchschnitt(werte), die den Durchschnitt einer Liste auf eine Nachkommastelle gerundet zurückgibt. Für eine leere Liste soll sie 0 zurückgeben, statt abzubrechen.\n\nRufe sie danach für die beiden Klassen auf und gib aus:\n\nSchnitt Klasse A: 2.3\nSchnitt Klasse B: 0',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'def',
                description: 'Es wird eine Funktion durchschnitt mit einem Parameter definiert.',
                mustMatch: 'def\\s+durchschnitt\\s*\\(\\s*\\w+\\s*\\)\\s*:',
                message: 'Definiere die Funktion mit def durchschnitt(werte):.',
              },
              {
                id: 'return',
                description: 'Das Ergebnis wird zurückgegeben.',
                mustMatch: '\\breturn\\b',
                message:
                  'Die Funktion soll ihr Ergebnis mit return zurückgeben, nicht nur ausgeben.',
              },
            ],
          },
          starterCode: 'klasse_a = [1, 2, 4]\nklasse_b = []\n',
          solution: `def durchschnitt(werte):
    if not werte:
        return 0
    return round(sum(werte) / len(werte), 1)

klasse_a = [1, 2, 4]
klasse_b = []

print(f"Schnitt Klasse A: {durchschnitt(klasse_a)}")
print(f"Schnitt Klasse B: {durchschnitt(klasse_b)}")`,
          solutionNotes:
            'Die leere Liste wird zuerst abgefangen – sonst teilt len() durch 0. Das erste return beendet die Funktion dann sofort. Weil die Funktion zurückgibt statt auszugeben, lässt sie sich im f-String und überall sonst verwenden.',
          publicTests: [
            {
              id: 't1',
              name: 'Beide Klassen',
              expectedStdout: 'Schnitt Klasse A: 2.3\nSchnitt Klasse B: 0',
              failureHint: 'Prüfe die Rundung auf eine Stelle und den Sonderfall der leeren Liste.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Rechnet auch mit anderen Werten',
              assertion:
                'assert durchschnitt([2, 4]) == 3.0 and durchschnitt([1, 2, 2]) == 1.7, "durchschnitt soll für jede Liste den gerundeten Mittelwert zurückgeben"',
              failureHint:
                'Die Funktion soll mit jeder Liste funktionieren, nicht nur mit klasse_a.',
            },
            {
              id: 't3',
              name: 'Leere Liste ergibt 0',
              assertion: 'assert durchschnitt([]) == 0, "Für eine leere Liste soll 0 zurückkommen"',
              failureHint: 'Fange die leere Liste ab, bevor du teilst.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was passiert bei sum(werte) / len(werte), wenn die Liste leer ist?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine leere Liste gilt als False. Ein frühes return beendet die Funktion, bevor geteilt wird.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: def mit Parameter, if not werte: return 0, sonst gerundeten Durchschnitt zurückgeben. Danach zwei Ausgaben mit dem Aufruf im f-String.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Funktion beginnt so:',
              code: 'def durchschnitt(werte):\n    if not werte:\n        return 0',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Für [1, 2, 4] ist die Liste nicht leer, die Summe 7 geteilt durch 3 ergibt 2.333…, gerundet 2.3. Für [] greift das erste return und liefert 0, ohne dass geteilt wird. Weil beide Male return verwendet wird, steht das Ergebnis direkt im f-String zur Verfügung.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['parameter-rueckgabe', 'listen-auswerten', 'truthiness'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'standardwerte',
      title: 'Standardwerte und benannte Argumente',
      learningObjectives: [
        'Du kannst einem Parameter einen Standardwert geben, damit er beim Aufruf weggelassen werden darf.',
        'Du kannst Argumente beim Namen übergeben und weißt, dass dann die Reihenfolge keine Rolle spielt.',
        'Du erkennst, warum Parameter mit Standardwert hinter denen ohne stehen müssen.',
      ],
      everydayProblem:
        'Fast alle Bestellungen gehen mit Standardversand raus, nur wenige per Express. Wer bei jedem Aufruf ausdrücklich „kein Express“ angeben muss, schreibt viel Überflüssiges – und vergisst es irgendwann. Gebraucht wird eine Voreinstellung, die nur bei Bedarf geändert wird.',
      mentalModel:
        'Ein Standardwert ist ein vorausgefülltes Feld in einem Formular. Lässt du es in Ruhe, gilt die Voreinstellung; trägst du etwas ein, gilt dein Wert. Benannte Argumente sind wie ein Formular, bei dem du das Feld beim Namen nennst: rabatt=5 – dann ist egal, in welcher Reihenfolge du ausfüllst. Pflichtfelder stehen im Formular zuerst, sonst wüsste niemand, welcher Wert ohne Namen wohin gehört.',
      workedExample: {
        code: `def preis_mit_rabatt(preis, rabatt=10):
    return preis - preis * rabatt / 100

print(preis_mit_rabatt(200))
print(preis_mit_rabatt(200, 25))
print(preis_mit_rabatt(rabatt=5, preis=80))`,
        annotations: [
          {
            line: 1,
            text: 'rabatt=10 ist ein Standardwert. Wird beim Aufruf nichts angegeben, gilt 10.',
          },
          { line: 4, text: 'Nur der Preis wird übergeben – rabatt bleibt bei 10.' },
          { line: 5, text: 'Der zweite Wert überschreibt den Standardwert.' },
          {
            line: 6,
            text: 'Beim Namen genannt, ist die Reihenfolge egal. Das macht Aufrufe mit mehreren Zahlen lesbarer.',
          },
        ],
        output: '180.0\n150.0\n76.0',
        trace: [
          {
            step: 1,
            description: 'Standardwert greift.',
            state: 'preis = 200, rabatt = 10 → 180.0',
          },
          { step: 2, description: 'Wert übergeben.', state: 'preis = 200, rabatt = 25 → 150.0' },
          { step: 3, description: 'Beim Namen übergeben.', state: 'preis = 80, rabatt = 5 → 76.0' },
        ],
      },
      reflectionPrompts: [
        'Welche Werte in deinen bisherigen Programmen wären gute Standardwerte, weil sie fast immer gleich sind?',
        'Wann macht ein benanntes Argument einen Aufruf verständlicher, auch wenn die Reihenfolge stimmt?',
      ],
      commonMistakes: [
        {
          mistake: 'Einen Parameter mit Standardwert vor einen ohne stellen.',
          why: 'Python kann dann nicht entscheiden, welcher Wert ohne Namen wohin gehört, und meldet einen SyntaxError.',
          fix: 'Erst alle Parameter ohne Standardwert, dann die mit.',
        },
        {
          mistake: 'Einen Pflichtparameter beim Aufruf weglassen.',
          why: 'Nur Parameter mit Standardwert dürfen fehlen. Sonst meldet Python „missing required positional argument“.',
          fix: 'Für jeden Parameter ohne Standardwert einen Wert übergeben.',
        },
        {
          mistake: 'Einen benannten Parameter falsch schreiben, etwa rabat=5.',
          why: 'Python kennt keinen Parameter dieses Namens und meldet „unexpected keyword argument“.',
          fix: 'Den Namen aus der def-Zeile übernehmen.',
        },
      ],
      estimatedMinutes: 13,
      primaryConceptSlugs: ['standardwerte'],
      supportingConceptSlugs: ['parameter-rueckgabe', 'boolean'],
      prerequisiteConceptSlugs: ['parameter-rueckgabe', 'if-bedingung', 'boolean'],
      exercises: [
        {
          slug: 'e6-standard-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Begrüßungen',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `def begruessung(name, anrede="Hallo"):
    return f"{anrede}, {name}!"

print(begruessung("Mira"))
print(begruessung("Jonas", "Moin"))
print(begruessung(anrede="Servus", name="Elif"))`,
            expectedOutput: 'Hallo, Mira!\nMoin, Jonas!\nServus, Elif!',
            explanation:
              'Beim ersten Aufruf fehlt die Anrede, der Standardwert "Hallo" greift. Beim zweiten überschreibt "Moin" ihn. Beim dritten sind beide Argumente beim Namen genannt, deshalb landet "Elif" trotz der Reihenfolge in name.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welchen Wert hat anrede in jedem der drei Aufrufe?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein Standardwert gilt nur, wenn nichts übergeben wird. Beim Namen übergebene Werte landen im gleichnamigen Parameter.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['standardwerte'],
        },
        {
          slug: 'e6-standard-reihenfolge',
          type: 'SINGLE_CHOICE',
          title: 'Welche Definition ist gültig?',
          prompt:
            'Eine Funktion soll Versandkosten berechnen. Das Land ist Pflicht, das Gewicht hat den Standardwert 1. Welche Zeile ist gültig?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: 'def versand(gewicht=1, land):',
                feedback:
                  'Ein Parameter ohne Standardwert darf nicht hinter einem mit Standardwert stehen. Python meldet einen SyntaxError.',
              },
              {
                id: 'b',
                text: 'def versand(land, gewicht=1):',
                feedback: 'Genau. Erst der Pflichtparameter, dann der mit Standardwert.',
              },
              {
                id: 'c',
                text: 'def versand(land, gewicht=):',
                feedback: 'Nach dem Gleichheitszeichen muss ein Wert stehen.',
              },
              {
                id: 'd',
                text: 'def versand(land=, gewicht=1):',
                feedback: 'land soll Pflicht sein und bekommt deshalb kein Gleichheitszeichen.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Parameter dürfen beim Aufruf fehlen, welche nicht?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Parameter ohne Standardwert kommen zuerst, Parameter mit Standardwert danach.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['standardwerte'],
        },
        {
          slug: 'e6-argument-fehlt',
          type: 'FIND_ERROR',
          title: 'Ein Wert fehlt',
          prompt:
            'Das Programm gibt eine Zeile aus und bricht dann ab. Markiere die Zeile, die den Fehler verursacht.',
          payload: {
            kind: 'findError',
            codeLines: [
              'def rechnung(betrag, steuersatz):',
              '    return round(betrag * (1 + steuersatz / 100), 2)',
              '',
              'print(rechnung(100, 19))',
              'print(rechnung(50))',
            ],
            faultyLineNumbers: [5],
            explanation:
              'rechnung() hat zwei Pflichtparameter. In Zeile 5 wird nur einer übergeben, deshalb fehlt steuersatz. Abhilfe: rechnung(50, 19) schreiben oder in der Definition steuersatz=19 als Standardwert festlegen.',
            traceback:
              'Traceback (most recent call last):\n  File "<exec>", line 5, in <module>\nTypeError: rechnung() missing 1 required positional argument: \'steuersatz\'',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Zähle die Parameter in Zeile 1 und die Werte in jedem Aufruf.',
            },
            {
              level: 2,
              kind: 'concept',
              text: '„missing required positional argument“ heißt: Für einen Parameter ohne Standardwert wurde kein Wert übergeben.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['standardwerte', 'fehlermeldung'],
        },
        {
          slug: 'e6-versand-schreiben',
          type: 'WRITE_CODE',
          title: 'Versandkosten',
          prompt:
            'Schreibe eine Funktion versandkosten(gewicht, express=False), die die Versandkosten zurückgibt:\n\n- bis einschließlich 2 kg: 4.99 Euro\n- darüber: 6.99 Euro\n- mit express=True kommen 5.00 Euro dazu\n\nRunde das Ergebnis auf zwei Stellen. Gib danach diese drei Zeilen aus:\n\nPaket 1.5 kg: 4.99 Euro\nPaket 3 kg: 6.99 Euro\nExpress 1 kg: 9.99 Euro',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'standardwert',
                description: 'express hat den Standardwert False.',
                mustMatch:
                  'def\\s+versandkosten\\s*\\(\\s*gewicht\\s*,\\s*express\\s*=\\s*False\\s*\\)',
                message: 'Definiere die Funktion mit def versandkosten(gewicht, express=False):.',
              },
              {
                id: 'benannt',
                description: 'Express wird beim Namen übergeben.',
                mustMatch: 'express\\s*=\\s*True',
                message:
                  'Rufe die Express-Variante mit express=True auf – das liest sich deutlicher als ein bloßes True.',
              },
            ],
          },
          starterCode: '',
          solution: `def versandkosten(gewicht, express=False):
    if gewicht <= 2:
        kosten = 4.99
    else:
        kosten = 6.99
    if express:
        kosten = kosten + 5.00
    return round(kosten, 2)

print(f"Paket 1.5 kg: {versandkosten(1.5):.2f} Euro")
print(f"Paket 3 kg: {versandkosten(3):.2f} Euro")
print(f"Express 1 kg: {versandkosten(1, express=True):.2f} Euro")`,
          solutionNotes:
            'Der Standardwert False sorgt dafür, dass die meisten Aufrufe nur das Gewicht brauchen. Die beiden if-Abfragen sind unabhängig: erst der Grundpreis, dann der Zuschlag. round() glättet den Rest, der beim Addieren von Kommazahlen entsteht.',
          publicTests: [
            {
              id: 't1',
              name: 'Drei Pakete',
              expectedStdout:
                'Paket 1.5 kg: 4.99 Euro\nPaket 3 kg: 6.99 Euro\nExpress 1 kg: 9.99 Euro',
              failureHint: 'Prüfe die Grenze bei 2 kg und den Express-Zuschlag.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Grenze und Express auch bei schweren Paketen',
              assertion:
                'assert versandkosten(2) == 4.99 and versandkosten(2.5, True) == 11.99, "Bis einschließlich 2 kg gilt 4.99, Express kommt immer dazu"',
              failureHint:
                '„Bis einschließlich 2 kg“ heißt gewicht <= 2. Der Zuschlag gilt auch für schwere Pakete.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie viele Entscheidungen trifft die Funktion, und hängen sie voneinander ab?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'express=False in der def-Zeile macht den Parameter optional. if express: prüft, ob er True ist.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Grundpreis mit if und else, dann ein eigenes if für den Zuschlag, return mit round(). Danach drei Ausgaben.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Funktion beginnt so:',
              code: 'def versandkosten(gewicht, express=False):\n    if gewicht <= 2:\n        kosten = 4.99',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Für 1.5 kg greift der erste Zweig, express bleibt False: 4.99. Für 3 kg greift else: 6.99. Für 1 kg mit express=True ist der Grundpreis 4.99, der Zuschlag macht daraus 9.99. Der Aufruf mit express=True zeigt beim Lesen sofort, was der Wert bedeutet.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['standardwerte', 'if-bedingung', 'parameter-rueckgabe'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'gueltigkeitsbereich',
      title: 'Gültigkeitsbereich und Zerlegen',
      learningObjectives: [
        'Du weißt, dass Variablen, die in einer Funktion entstehen, nur dort gelten, und kannst den NameError außerhalb erklären.',
        'Du erkennst, dass eine Funktion eine übergebene Liste verändern kann und diese Änderung außerhalb sichtbar ist.',
        'Du kannst doppelten Code in eine Funktion mit Parameter und Rückgabe zerlegen.',
      ],
      everydayProblem:
        'Ein Programm berechnet die Summe von drei Rechnungen – dreimal mit fast derselben Schleife. Ein Fehler in einer Kopie fällt erst auf, wenn die Zahlen nicht stimmen. Außerdem verlassen sich manche Stellen darauf, dass eine Variable von woanders her noch da ist.',
      mentalModel:
        'Jeder Aufruf einer Funktion bekommt einen eigenen Notizblock. Was im Rumpf zugewiesen wird, steht auf diesem Block und wird nach dem Aufruf weggeworfen – draußen ist es unbekannt. Gleichnamige Variablen draußen bleiben davon unberührt. Hinein kommt etwas über Parameter, heraus über return. Eine Ausnahme ist wichtig: Übergibst du eine Liste, bekommt die Funktion keine Abschrift, sondern dieselbe Liste. append() im Rumpf verändert also die Liste des Aufrufers.',
      workedExample: {
        code: `def summe_netto(posten):
    summe = 0
    for betrag in posten:
        summe = summe + betrag
    return summe

def mit_steuer(betrag):
    return round(betrag * 1.19, 2)

rechnung = [40, 25, 35]
netto = summe_netto(rechnung)
print(netto)
print(mit_steuer(netto))`,
        annotations: [
          {
            line: 2,
            text: 'summe entsteht im Rumpf. Sie gilt nur während des Aufrufs und ist danach verschwunden.',
          },
          {
            line: 5,
            text: 'Nur über return verlässt das Ergebnis die Funktion.',
          },
          {
            line: 7,
            text: 'Eine zweite, kleine Funktion. Jede erledigt genau eine Aufgabe.',
          },
          {
            line: 13,
            text: 'Die Ergebnisse lassen sich verketten: Was die eine zurückgibt, nimmt die andere entgegen.',
          },
        ],
        output: '100\n119.0',
        trace: [
          {
            step: 1,
            description: 'summe_netto läuft.',
            state: 'posten = [40, 25, 35], summe wächst auf 100',
          },
          { step: 2, description: 'Rückgabe.', state: 'netto = 100, summe existiert nicht mehr' },
          { step: 3, description: 'mit_steuer(100).', state: 'Rückgabe 119.0' },
        ],
      },
      reflectionPrompts: [
        'Warum ist es ein Vorteil, dass Variablen aus einer Funktion nach dem Aufruf verschwinden?',
        'Wann ist es erwünscht, dass eine Funktion eine übergebene Liste verändert, und wann wäre es eine Überraschung?',
      ],
      commonMistakes: [
        {
          mistake:
            'Außerhalb einer Funktion auf eine Variable zugreifen, die nur im Rumpf entstanden ist.',
          why: 'Lokale Variablen gelten nur während des Aufrufs. Außerhalb gibt es einen NameError.',
          fix: 'Den Wert mit return zurückgeben und beim Aufruf in einer Variable speichern.',
        },
        {
          mistake: 'Erwarten, dass eine Funktion mit einer Kopie der Liste arbeitet.',
          why: 'Übergeben wird dieselbe Liste. append() oder remove() im Rumpf verändern die Liste des Aufrufers.',
          fix: 'Wenn das Original unberührt bleiben soll, im Rumpf mit einer Abschrift arbeiten, etwa sorted(liste) oder liste[:].',
        },
        {
          mistake: 'In einer Funktion auf Variablen von draußen bauen statt auf Parameter.',
          why: 'Die Funktion funktioniert dann nur in genau diesem Programm und nur, wenn die Variable gerade den richtigen Wert hat.',
          fix: 'Alles, was die Funktion braucht, als Parameter übergeben.',
        },
      ],
      estimatedMinutes: 15,
      primaryConceptSlugs: ['gueltigkeitsbereich'],
      supportingConceptSlugs: ['akkumulator', 'listen-veraendern', 'woerterbuch-durchlaufen'],
      prerequisiteConceptSlugs: [
        'parameter-rueckgabe',
        'listen-veraendern',
        'akkumulator',
        'elif-kette',
      ],
      exercises: [
        {
          slug: 'e6-lokal-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Zwei Variablen gleichen Namens',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `zaehler = 10

def erhoehen():
    zaehler = 1
    return zaehler + 1

print(erhoehen())
print(zaehler)`,
            expectedOutput: '2\n10',
            explanation:
              'Im Rumpf entsteht eine eigene, lokale Variable zaehler mit dem Wert 1. Die Funktion gibt 2 zurück. Die Variable zaehler draußen ist eine andere – sie bleibt bei 10.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie viele Variablen namens zaehler gibt es während des Aufrufs?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine Zuweisung im Rumpf legt eine lokale Variable an. Die Variable draußen bleibt unverändert.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['gueltigkeitsbereich', 'code-tracing'],
        },
        {
          slug: 'e6-lokal-fehler',
          type: 'FIND_ERROR',
          title: 'Verschwundener Rabatt',
          prompt:
            'Das Programm gibt eine Zeile aus und bricht dann ab. Markiere die Zeile, die den Fehler verursacht.',
          payload: {
            kind: 'findError',
            codeLines: [
              'def berechne_rabatt(preis):',
              '    rabatt = preis * 0.1',
              '    return preis - rabatt',
              '',
              'print(berechne_rabatt(50))',
              'print(rabatt)',
            ],
            faultyLineNumbers: [6],
            explanation:
              'rabatt entsteht im Rumpf der Funktion und gilt nur dort. Nach dem Aufruf ist die Variable verschwunden, deshalb meldet Zeile 6 einen NameError. Wird der Rabatt draußen gebraucht, muss die Funktion ihn zurückgeben.',
            traceback:
              'Traceback (most recent call last):\n  File "<exec>", line 6, in <module>\nNameError: name \'rabatt\' is not defined',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wo entsteht rabatt, und wo wird es verwendet?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Variablen aus dem Rumpf gelten nur während des Aufrufs.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['gueltigkeitsbereich', 'fehlermeldung'],
        },
        {
          slug: 'e6-liste-argument',
          type: 'MULTIPLE_CHOICE',
          title: 'Dieselbe Liste',
          prompt:
            'def markieren(liste):\n    liste.append("erledigt")\n\naufgaben = ["Mails"]\nmarkieren(aufgaben)\nprint(aufgaben)\n\nWelche Aussagen treffen zu? Wähle alle richtigen.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'a',
                text: "Die Ausgabe ist ['Mails', 'erledigt'].",
                feedback:
                  'Richtig. append() hat die Liste verändert, die auch draußen aufgaben heißt.',
              },
              {
                id: 'b',
                text: 'Die Funktion bekommt eine Kopie der Liste.',
                feedback:
                  'Nein. liste und aufgaben bezeichnen dieselbe Liste. Deshalb ist die Änderung draußen sichtbar.',
              },
              {
                id: 'c',
                text: 'Veränderungen an einer übergebenen Liste wirken auch außerhalb der Funktion.',
                feedback: 'Richtig. Das gilt für alle Methoden, die eine Liste selbst verändern.',
              },
              {
                id: 'd',
                text: 'Die Funktion gibt die veränderte Liste zurück.',
                feedback:
                  'Nein. Es gibt kein return – die Funktion liefert None. Die Änderung wirkt trotzdem.',
              },
            ],
            correctOptionIds: ['a', 'c'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wird beim Aufruf eine neue Liste angelegt, oder bekommt die Liste nur einen zweiten Namen?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein Parameter ist ein zweiter Name für denselben Wert. Bei Listen heißt das: dieselbe Liste.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['gueltigkeitsbereich', 'listen-veraendern'],
        },
        {
          slug: 'e6-zerlegen-refactor',
          type: 'REFACTOR',
          title: 'Doppelte Schleife zerlegen',
          prompt:
            'Das Programm berechnet zwei Rechnungssummen mit zwei fast gleichen Schleifen. Schreibe eine Funktion summe(posten), die die Summe einer Liste zurückgibt, und verwende sie für beide Rechnungen. Die Ausgabe bleibt:\n\nRechnung 1: 85\nRechnung 2: 140',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'def',
                description: 'Es gibt eine Funktion summe mit einem Parameter.',
                mustMatch: 'def\\s+summe\\s*\\(\\s*\\w+\\s*\\)\\s*:',
                message: 'Definiere die Funktion mit def summe(posten):.',
              },
              {
                id: 'eine-schleife',
                description: 'Es bleibt höchstens eine Schleife.',
                mustNotMatch: '\\bfor\\b[\\s\\S]*\\bfor\\b',
                message:
                  'Es stehen noch zwei Schleifen im Programm. Die Schleife gehört einmal in die Funktion; beide Rechnungen rufen sie auf.',
              },
            ],
          },
          starterCode: `rechnung_1 = [40, 25, 20]
rechnung_2 = [100, 40]

gesamt_1 = 0
for betrag in rechnung_1:
    gesamt_1 = gesamt_1 + betrag
print(f"Rechnung 1: {gesamt_1}")

gesamt_2 = 0
for betrag in rechnung_2:
    gesamt_2 = gesamt_2 + betrag
print(f"Rechnung 2: {gesamt_2}")
`,
          solution: `def summe(posten):
    gesamt = 0
    for betrag in posten:
        gesamt = gesamt + betrag
    return gesamt

rechnung_1 = [40, 25, 20]
rechnung_2 = [100, 40]

print(f"Rechnung 1: {summe(rechnung_1)}")
print(f"Rechnung 2: {summe(rechnung_2)}")`,
          solutionNotes:
            'Die Schleife steht jetzt nur noch einmal. Was sich zwischen den beiden Kopien unterschied – die Liste –, ist zum Parameter geworden. Die eingebaute Funktion sum() würde dasselbe leisten; hier geht es um das Zerlegen selbst.',
          publicTests: [
            {
              id: 't1',
              name: 'Beide Summen',
              expectedStdout: 'Rechnung 1: 85\nRechnung 2: 140',
              failureHint: 'Rufe summe() für beide Rechnungen auf und gib das Ergebnis aus.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'summe funktioniert mit jeder Liste',
              assertion:
                'assert summe([1, 2, 3]) == 6 and summe([]) == 0, "summe soll für jede Liste die Summe zurückgeben"',
              failureHint:
                'Die Funktion soll mit jeder Liste funktionieren, auch mit einer leeren.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was unterscheidet die beiden Schleifen? Genau das wird zum Parameter.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Was sich zwischen Kopien unterscheidet, wird Parameter. Das Ergebnis geht mit return zurück.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Definition mit Akkumulator, Schleife und return, danach die beiden Listen und zwei Ausgaben mit dem Aufruf.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Funktion:',
              code: 'def summe(posten):\n    gesamt = 0\n    for betrag in posten:\n        gesamt = gesamt + betrag\n    return gesamt',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Beim ersten Aufruf ist posten die Liste [40, 25, 20], gesamt wächst auf 85 und wird zurückgegeben. Beim zweiten Aufruf ist posten [100, 40], das Ergebnis ist 140. gesamt und betrag sind lokal – jeder Aufruf beginnt mit einem frischen Notizblock.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['gueltigkeitsbereich', 'parameter-rueckgabe', 'akkumulator'],
        },
        {
          slug: 'e6-noten-transfer',
          type: 'TRANSFER',
          title: 'Übertragen: Noten vergeben',
          prompt:
            'Schreibe eine Funktion note(punkte), die nach diesen Grenzen ein Urteil zurückgibt:\n\n- ab 90 Punkten: "sehr gut"\n- ab 75: "gut"\n- ab 60: "befriedigend"\n- darunter: "nicht bestanden"\n\nDurchlaufe dann das Wörterbuch ergebnisse und gib je Person eine Zeile aus:\n\nAda: sehr gut\nBen: befriedigend\nCem: nicht bestanden\nDana: gut',
          transferContext:
            'Die elif-Kette aus Modul 2, jetzt in einer Funktion mit Rückgabe, angewendet auf ein Wörterbuch aus Modul 5.',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'def',
                description: 'Es gibt eine Funktion note mit einem Parameter.',
                mustMatch: 'def\\s+note\\s*\\(\\s*\\w+\\s*\\)\\s*:',
                message: 'Definiere die Funktion mit def note(punkte):.',
              },
              {
                id: 'return',
                description: 'Das Urteil wird zurückgegeben.',
                mustMatch: '\\breturn\\b',
                message:
                  'note() soll das Urteil mit return zurückgeben; ausgegeben wird es beim Aufrufer.',
              },
              {
                id: 'items',
                description: 'Das Wörterbuch wird mit items() durchlaufen.',
                mustMatch: '\\.items\\(',
                message: 'Durchlaufe ergebnisse mit for name, punkte in ergebnisse.items():.',
              },
            ],
          },
          starterCode: 'ergebnisse = {"Ada": 93, "Ben": 71, "Cem": 58, "Dana": 88}\n',
          solution: `def note(punkte):
    if punkte >= 90:
        return "sehr gut"
    elif punkte >= 75:
        return "gut"
    elif punkte >= 60:
        return "befriedigend"
    else:
        return "nicht bestanden"

ergebnisse = {"Ada": 93, "Ben": 71, "Cem": 58, "Dana": 88}

for name, punkte in ergebnisse.items():
    print(f"{name}: {note(punkte)}")`,
          solutionNotes:
            'Jedes return beendet die Funktion, deshalb wird nach dem ersten passenden Zweig nichts mehr geprüft. Weil note() zurückgibt statt auszugeben, lässt sie sich direkt im f-String verwenden – und später ebenso in einer Statistik oder einem Bericht.',
          publicTests: [
            {
              id: 't1',
              name: 'Alle vier Personen',
              expectedStdout: 'Ada: sehr gut\nBen: befriedigend\nCem: nicht bestanden\nDana: gut',
              failureHint: 'Prüfe die Reihenfolge der Grenzen: von der höchsten zur niedrigsten.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Die Grenzen stimmen genau',
              assertion:
                'assert note(90) == "sehr gut" and note(75) == "gut" and note(60) == "befriedigend" and note(59) == "nicht bestanden", "ab 90, ab 75 und ab 60 sollen jeweils schon zählen"',
              failureHint: '„Ab“ heißt einschließlich: punkte >= 90 und so weiter.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'In welcher Reihenfolge müssen die Grenzen geprüft werden, damit 93 nicht schon bei „ab 60“ hängen bleibt?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine elif-Kette von der höchsten zur niedrigsten Grenze; jeder Zweig gibt sein Urteil mit return zurück.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: def note(punkte): mit if, zwei elif und else, je ein return. Danach eine Schleife mit items(), die note() im f-String aufruft.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Funktion beginnt so:',
              code: 'def note(punkte):\n    if punkte >= 90:\n        return "sehr gut"',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Für Ada mit 93 greift der erste Zweig. Ben mit 71 scheitert an 90 und 75, landet bei befriedigend. Cem mit 58 erreicht keine Grenze, also else. Dana mit 88 scheitert an 90, erfüllt aber 75. Weil jedes return die Funktion beendet, wird nie mehr als ein Urteil geliefert.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['parameter-rueckgabe', 'elif-kette', 'woerterbuch-durchlaufen'],
        },
      ],
    },
  ],
};
