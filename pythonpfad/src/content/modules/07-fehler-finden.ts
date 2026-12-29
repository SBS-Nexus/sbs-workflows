import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 7 – Fehler finden und behandeln.
 *
 * Der Abschluss des Einstiegs: Wer hier ankommt, schreibt Programme, die
 * scheitern können – an falschen Eingaben, an Tippfehlern, an Denkfehlern.
 * Ziel ist, selbstständig weiterzukommen: eine Meldung lesen, einen Fehler
 * ohne Meldung eingrenzen, erwartbare Fehler abfangen und die eigenen
 * Funktionen mit Prüfungen absichern.
 */
export const modulFehlerFinden: ModuleDraft = {
  slug: 'fehler-finden-und-behandeln',
  title: 'Fehler finden und behandeln',
  summary:
    'Fehlermeldungen lesen, Fehler ohne Meldung systematisch eingrenzen, Ausnahmen mit try und except abfangen und eigene Funktionen mit raise und assert absichern.',
  rationale:
    'Fehler gehören zum Programmieren wie Rechtschreibfehler zum Schreiben. Bisher wurden sie in einzelnen Aufgaben gezeigt; jetzt werden sie zum Thema. Funktionen aus Modul 6 sind die Voraussetzung, weil sich Fehler dort sauber eingrenzen und eigene Prüfungen gezielt schreiben lassen. Danach können Lernende auch ohne Hinweisleiter weiterkommen.',
  prerequisiteModuleSlugs: ['funktionen'],
  lessons: [
    // ---------------------------------------------------------------------
    {
      slug: 'fehlermeldungen-lesen',
      title: 'Fehlermeldungen lesen',
      learningObjectives: [
        'Du kannst in einem Traceback die letzte Zeile als Fehlertyp und Beschreibung lesen und daraus die Ursache ableiten.',
        'Du kannst einem Traceback mit mehreren Zeilenangaben entnehmen, wo der Fehler auftrat und von wo aus die Funktion aufgerufen wurde.',
        'Du kannst NameError, TypeError, ValueError, IndexError und KeyError ihrer typischen Ursache zuordnen.',
      ],
      everydayProblem:
        'Ein Programm bricht ab, und auf dem Bildschirm stehen mehrere Zeilen englischer Text. Der erste Reflex ist, die Meldung wegzuklicken und den Code anzustarren. Dabei steht in der Meldung fast immer schon, was schiefging und wo.',
      mentalModel:
        'Ein Traceback ist ein Unfallbericht, den man von unten nach oben liest. Die letzte Zeile ist das Wichtigste: Fehlertyp und Beschreibung, etwa „TypeError: can only concatenate str (not "int") to str“ – Text und Zahl wurden mit + verbunden. Darüber stehen die Stationen bis zum Unfall: Die unterste File-Zeile ist der Unfallort, die Zeilen darüber zeigen, wer dorthin geschickt hat. Der Fehlertyp verrät die Art des Problems, bevor du überhaupt in den Code schaust.',
      workedExample: {
        code: `def gesamtpreis(preise):
    summe = 0
    for preis in preise:
        summe = summe + preis
    return summe

warenkorb = [12, 8, 5]
print("Summe: " + str(gesamtpreis(warenkorb)) + " Euro")`,
        annotations: [
          {
            line: 1,
            text: 'Die Funktion selbst war fehlerfrei. Der Fehler steckte in der letzten Zeile.',
          },
          {
            line: 8,
            text: 'Vorher stand hier "Summe: " + gesamtpreis(warenkorb) + " Euro". Die letzte Zeile des Tracebacks lautete: TypeError: can only concatenate str (not "int") to str.',
          },
          {
            line: 8,
            text: 'Die Meldung sagt: Ein Text sollte mit einer Zahl verbunden werden. str() wandelt die Zahl in Text – damit passt es. Ein f-String wäre ebenso richtig.',
          },
        ],
        output: 'Summe: 25 Euro',
        trace: [
          {
            step: 1,
            description: 'Letzte Zeile des Tracebacks gelesen.',
            state: 'TypeError: Text + Zahl',
          },
          {
            step: 2,
            description: 'Zeilenangabe im Traceback.',
            state: 'line 8 – die Ausgabe, nicht die Funktion',
          },
          { step: 3, description: 'Korrektur mit str().', state: 'Ausgabe: Summe: 25 Euro' },
        ],
      },
      reflectionPrompts: [
        'Welchen Fehlertyp hast du bisher am häufigsten gesehen, und was war meistens die Ursache?',
        'Warum lohnt es sich, einen Traceback von unten nach oben zu lesen?',
      ],
      commonMistakes: [
        {
          mistake: 'Nur die erste Zeile „Traceback (most recent call last)“ lesen.',
          why: 'Sie sagt lediglich, dass ein Bericht folgt. Das Entscheidende steht in der letzten Zeile.',
          fix: 'Immer zuerst die letzte Zeile lesen: Fehlertyp und Beschreibung.',
        },
        {
          mistake: 'Den Fehler immer in der genannten Zeile suchen.',
          why: 'Die Zeile zeigt, wo Python abbrechen musste. Die Ursache kann früher liegen, etwa ein falscher Wert, der dort ankommt.',
          fix: 'Fragen: Woher kommen die Werte, die in dieser Zeile verwendet werden?',
        },
        {
          mistake: 'Bei mehreren File-Zeilen nur die oberste beachten.',
          why: 'Die oberste Zeile ist der Einstieg, die unterste der eigentliche Unfallort.',
          fix: 'Die unterste File-Zeile ansehen und dann nach oben verfolgen, wer die Funktion aufgerufen hat.',
        },
      ],
      estimatedMinutes: 14,
      primaryConceptSlugs: ['traceback-lesen'],
      supportingConceptSlugs: ['fehlermeldung', 'typumwandlung'],
      prerequisiteConceptSlugs: ['funktion-definieren', 'typumwandlung'],
      exercises: [
        {
          slug: 'e7-traceback-letzte-zeile',
          type: 'SINGLE_CHOICE',
          title: 'Wo steht, was passiert ist?',
          prompt: 'Welche Zeile dieses Tracebacks sagt dir, was schiefgegangen ist?',
          payload: {
            kind: 'singleChoice',
            code: 'Traceback (most recent call last):\n  File "<exec>", line 2, in <module>\nValueError: invalid literal for int() with base 10: \'zwölf\'',
            options: [
              {
                id: 'a',
                text: 'Traceback (most recent call last):',
                feedback:
                  'Diese Zeile kündigt nur den Bericht an. Sie steht bei jedem Fehler gleich da.',
              },
              {
                id: 'b',
                text: 'File "<exec>", line 2, in <module>',
                feedback:
                  'Diese Zeile sagt, wo der Fehler auftrat – wichtig, aber noch nicht, was passiert ist.',
              },
              {
                id: 'c',
                text: "ValueError: invalid literal for int() with base 10: 'zwölf'",
                feedback:
                  'Genau. int() hat den Text "zwölf" bekommen und kann ihn nicht in eine Zahl umwandeln.',
              },
              {
                id: 'd',
                text: 'Keine – der Traceback ist nur für Fachleute lesbar.',
                feedback:
                  'Die letzte Zeile ist gut lesbar: Fehlertyp und Beschreibung. Mit etwas Übung reicht sie oft schon für die Lösung.',
              },
            ],
            correctOptionId: 'c',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche der Zeilen würde bei einem ganz anderen Fehler genauso aussehen?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Die letzte Zeile nennt Fehlertyp und Beschreibung.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['traceback-lesen'],
        },
        {
          slug: 'e7-traceback-funktion',
          type: 'FIND_ERROR',
          title: 'Zwei Zeilenangaben',
          prompt:
            'Der Traceback nennt zwei Zeilen: wo der Fehler auftrat und von wo aus die Funktion aufgerufen wurde. Markiere beide.',
          payload: {
            kind: 'findError',
            codeLines: [
              'def stueckpreis(gesamt, anzahl):',
              '    return gesamt / anzahl',
              '',
              'print(stueckpreis(30, 3))',
              'print(stueckpreis(20, 0))',
            ],
            faultyLineNumbers: [2, 5],
            explanation:
              'Die unterste File-Zeile nennt Zeile 2: Dort wird geteilt, und dort bricht Python ab. Die Zeile darüber nennt Zeile 5: Von dort kam der Aufruf mit anzahl = 0. Die eigentliche Frage ist, was das Programm bei 0 Stück tun soll – das lässt sich in der Funktion oder beim Aufruf klären.',
            traceback:
              'Traceback (most recent call last):\n  File "<exec>", line 5, in <module>\n  File "<exec>", line 2, in stueckpreis\nZeroDivisionError: division by zero',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Im Traceback stehen zwei File-Zeilen. Welche Zeilennummern nennen sie?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Die unterste File-Zeile ist der Ort des Abbruchs, die darüber der Aufruf, der dorthin geführt hat.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['traceback-lesen', 'parameter-rueckgabe'],
        },
        {
          slug: 'e7-fehlertypen',
          type: 'MULTIPLE_CHOICE',
          title: 'Fehlertypen zuordnen',
          prompt: 'Welche Zuordnungen stimmen? Wähle alle richtigen.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'a',
                text: 'NameError: Ein Name ist an dieser Stelle unbekannt, etwa wegen eines Tippfehlers.',
                feedback:
                  'Richtig. Häufig ein Tippfehler oder eine Variable, die nur in einer Funktion existierte.',
              },
              {
                id: 'b',
                text: 'TypeError: Ein Wert hat für diese Operation den falschen Typ, etwa Text + Zahl.',
                feedback: 'Richtig. Auch Rechnen mit None führt zu einem TypeError.',
              },
              {
                id: 'c',
                text: 'IndexError: Ein Schlüssel fehlt in einem Wörterbuch.',
                feedback:
                  'Nein. Ein fehlender Schlüssel führt zu einem KeyError. IndexError heißt: Die Position liegt außerhalb einer Liste.',
              },
              {
                id: 'd',
                text: 'ValueError: Der Typ passt, aber der Wert nicht, etwa int("zwölf").',
                feedback:
                  'Richtig. int() nimmt Text an – aber nur Text, der wie eine ganze Zahl aussieht.',
              },
            ],
            correctOptionIds: ['a', 'b', 'd'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Denk an die Fehler aus den früheren Modulen: Listen, Wörterbücher, Eingaben.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Index gehört zu Positionen in Listen, Key zu Schlüsseln in Wörterbüchern.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['traceback-lesen', 'fehlermeldung'],
        },
        {
          slug: 'e7-traceback-erklaeren',
          type: 'EXPLAIN_ERROR',
          title: 'Ein Jahr älter',
          prompt:
            'Das Programm soll das Alter im nächsten Jahr ausgeben und bricht nach der Eingabe ab. Erkläre anhand der letzten Zeile des Tracebacks, was passiert, und wie es richtig wäre.',
          payload: {
            kind: 'freeText',
            code: 'alter = input("Alter: ")\nprint(alter + 1)\n\n# Traceback (most recent call last):\n#   File "<exec>", line 2, in <module>\n# TypeError: can only concatenate str (not "int") to str',
            requiredKeywordGroups: [
              {
                id: 'text',
                anyOf: ['text', 'string', 'str', 'zeichenkette'],
                missingHint: 'Sage, welchen Typ input() liefert.',
              },
              {
                id: 'umwandeln',
                anyOf: ['int(', 'int', 'umwandeln', 'umwandlung', 'umgewandelt', 'in eine zahl'],
                missingHint: 'Nenne, womit sich der Text in eine Zahl umwandeln lässt.',
              },
            ],
            minLength: 60,
            sampleAnswer:
              'input() liefert immer Text, auch wenn eine Zahl eingegeben wird. In Zeile 2 soll dieser Text mit der Zahl 1 per + verbunden werden – das meldet der TypeError. Richtig wäre, den Text vorher mit int() in eine Zahl umzuwandeln: alter = int(input("Alter: ")).',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was steht in der Meldung zwischen „concatenate“ und „to str“?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'input() gibt immer einen Text zurück. Zum Rechnen braucht es eine Typumwandlung.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Gliedere: Was liefert input()? Was versucht Zeile 2? Was sagt die Meldung? Wie lautet die Korrektur?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['traceback-lesen', 'typumwandlung'],
        },
        {
          slug: 'e7-bestellung-reparieren',
          type: 'WRITE_CODE',
          title: 'Bestellzeile reparieren',
          prompt:
            'Das Programm bricht mit „TypeError: can only concatenate str (not "int") to str“ ab. Repariere es, sodass es ausgibt:\n\nBestellt: 3x Kaffee',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'kein-plus-zahl',
                description: 'Die Zahl wird nicht mehr direkt mit Text verbunden.',
                mustNotMatch: '"\\s*\\+\\s*menge\\b',
                message:
                  'menge ist eine Zahl und wird noch direkt per + an Text gehängt. Nimm einen f-String oder str(menge).',
              },
            ],
          },
          starterCode:
            'artikel = "Kaffee"\nmenge = 3\nprint("Bestellt: " + menge + "x " + artikel)\n',
          solution: `artikel = "Kaffee"
menge = 3
print(f"Bestellt: {menge}x {artikel}")`,
          solutionNotes:
            'Der f-String wandelt menge beim Einsetzen selbst in Text um. Gleichwertig wäre "Bestellt: " + str(menge) + "x " + artikel – der f-String ist kürzer und weniger fehleranfällig.',
          publicTests: [
            {
              id: 't1',
              name: 'Die Bestellzeile erscheint',
              expectedStdout: 'Bestellt: 3x Kaffee',
              failureHint:
                'Achte auf das kleine x direkt hinter der Zahl und das Leerzeichen danach.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Die Werte bleiben unverändert',
              assertion:
                'assert menge == 3 and artikel == "Kaffee", "menge soll eine Zahl bleiben und artikel unverändert"',
              failureHint: 'Repariere die Ausgabe, nicht die Daten: menge bleibt die Zahl 3.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Die Meldung nennt „str“ und „int“. Welche Werte in Zeile 3 haben welchen Typ?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Text und Zahl lassen sich nicht mit + verbinden. Ein f-String oder str() hilft.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Die ersten beiden Zeilen bleiben, nur die Ausgabe wird umgeschrieben.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Mit f-String beginnt die Zeile so:',
              code: 'print(f"Bestellt: {menge}x ',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'In der Vorlage steht "Bestellt: " + menge – Text plus Zahl, das ergibt den TypeError. Im f-String werden {menge} und {artikel} beim Einsetzen in Text umgewandelt. Heraus kommt "Bestellt: 3x Kaffee".',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['traceback-lesen', 'f-string', 'typumwandlung'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'systematisch-suchen',
      title: 'Systematisch Fehler suchen',
      learningObjectives: [
        'Du kannst für eine kleine Eingabe von Hand ausrechnen, was ein Programm ausgeben sollte, und es mit der tatsächlichen Ausgabe vergleichen.',
        'Du kannst mit beschrifteten Kontrollausgaben Zwischenstände sichtbar machen und daran die fehlerhafte Zeile erkennen.',
        'Du erkennst typische Denkfehler ohne Fehlermeldung, etwa eine vergessene Grenze oder einen Akkumulator, der überschrieben statt erhöht wird.',
      ],
      everydayProblem:
        'Das Programm läuft durch, keine Meldung, alles scheint in Ordnung – nur die Zahl am Ende stimmt nicht. Hier hilft kein Traceback. Wer jetzt zufällig Zeilen ändert, macht aus einem Fehler oft zwei.',
      mentalModel:
        'Fehlersuche ohne Meldung ist Detektivarbeit. Erst klärst du, was passieren soll: Für eine kleine Eingabe rechnest du das Ergebnis von Hand aus. Dann machst du sichtbar, was wirklich passiert: Kontrollausgaben mit Beschriftung zeigen den Zustand der Variablen nach jedem Schritt. Die erste Stelle, an der Soll und Ist auseinanderlaufen, ist der Tatort. Danach werden die Kontrollausgaben wieder entfernt.',
      workedExample: {
        code: `def durchschnitt(werte):
    summe = 0
    for wert in werte:
        summe = summe + wert
        print(f"Kontrolle: wert={wert}, summe={summe}")
    return summe / len(werte)

print(durchschnitt([2, 4, 6]))`,
        annotations: [
          {
            line: 5,
            text: 'Eine Kontrollausgabe mit Beschriftung. Ohne die Namen davor wären die Zahlen nicht zuzuordnen.',
          },
          {
            line: 5,
            text: 'Sie steht im Schleifenrumpf und zeigt deshalb den Stand nach jedem Durchlauf.',
          },
          {
            line: 8,
            text: 'Eine kleine Eingabe, deren Ergebnis du im Kopf kennst: (2 + 4 + 6) / 3 = 4.0.',
          },
        ],
        output:
          'Kontrolle: wert=2, summe=2\nKontrolle: wert=4, summe=6\nKontrolle: wert=6, summe=12\n4.0',
        trace: [
          { step: 1, description: 'Soll.', state: 'Von Hand: 12 / 3 = 4.0' },
          { step: 2, description: 'Ist, Schritt für Schritt.', state: 'summe 2 → 6 → 12' },
          {
            step: 3,
            description: 'Vergleich.',
            state: 'Soll und Ist stimmen überein – Kontrolle wieder entfernen',
          },
        ],
      },
      reflectionPrompts: [
        'Warum ist eine kleine Eingabe beim Suchen hilfreicher als die echten Daten?',
        'Woran würdest du merken, dass du statt systematisch nur noch zufällig änderst?',
      ],
      commonMistakes: [
        {
          mistake: 'Kontrollausgaben ohne Beschriftung, etwa print(summe).',
          why: 'Bei mehreren Ausgaben ist nicht mehr zu erkennen, welche Zahl zu welcher Variable gehört.',
          fix: 'Immer beschriften: print(f"summe={summe}").',
        },
        {
          mistake: 'Mehrere Dinge auf einmal ändern.',
          why: 'Klappt es danach, weiß niemand, welche Änderung geholfen hat – und ob eine andere etwas kaputt gemacht hat.',
          fix: 'Eine Vermutung, eine Änderung, ein Test.',
        },
        {
          mistake: 'Kontrollausgaben nach der Suche stehen lassen.',
          why: 'Sie verfälschen die Ausgabe des Programms und lassen automatische Prüfungen scheitern.',
          fix: 'Nach dem Fund alle Kontrollausgaben wieder entfernen.',
        },
      ],
      estimatedMinutes: 15,
      primaryConceptSlugs: ['systematisch-debuggen'],
      supportingConceptSlugs: ['code-tracing', 'akkumulator', 'vergleichsoperator'],
      prerequisiteConceptSlugs: ['traceback-lesen', 'parameter-rueckgabe'],
      exercises: [
        {
          slug: 'e7-kontrollausgabe-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Was verraten die Kontrollausgaben?',
          prompt:
            'Das Programm soll 10 ausgeben, die Summe der Punkte. Welche Ausgabe entsteht wirklich?',
          payload: {
            kind: 'predictOutput',
            code: `punkte = [3, 5, 2]
gesamt = 0
for p in punkte:
    gesamt = p
    print(f"p={p}, gesamt={gesamt}")
print(gesamt)`,
            expectedOutput: 'p=3, gesamt=3\np=5, gesamt=5\np=2, gesamt=2\n2',
            explanation:
              'In Zeile 4 wird gesamt in jedem Durchlauf überschrieben, statt erhöht zu werden. Die Kontrollausgaben zeigen das sofort: gesamt ist immer gleich p. Richtig wäre gesamt = gesamt + p.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was steht in Zeile 4 rechts vom Gleichheitszeichen – kommt gesamt dort vor?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein Akkumulator braucht seinen alten Wert auf der rechten Seite. Sonst wird er nur überschrieben.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['systematisch-debuggen', 'akkumulator'],
        },
        {
          slug: 'e7-erster-schritt',
          type: 'SINGLE_CHOICE',
          title: 'Der erste Schritt',
          prompt:
            'Ein Programm liefert ein falsches Ergebnis, aber keine Fehlermeldung. Was ist der sinnvollste erste Schritt?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: 'So lange Zeilen ändern, bis das Ergebnis stimmt.',
                feedback:
                  'Damit entstehen oft neue Fehler, und niemand weiß, warum es am Ende funktioniert.',
              },
              {
                id: 'b',
                text: 'Für eine kleine Eingabe von Hand ausrechnen, was herauskommen sollte, und mit der tatsächlichen Ausgabe vergleichen.',
                feedback:
                  'Genau. Erst wenn Soll und Ist für einen überschaubaren Fall feststehen, lässt sich der Fehler gezielt eingrenzen.',
              },
              {
                id: 'c',
                text: 'Das Programm komplett neu schreiben.',
                feedback:
                  'Das ist aufwendig und garantiert nicht, dass derselbe Denkfehler nicht wieder passiert.',
              },
              {
                id: 'd',
                text: 'Warten, ob der Fehler beim nächsten Lauf verschwindet.',
                feedback:
                  'Bei gleichen Eingaben rechnet ein Programm jedes Mal gleich. Der Fehler bleibt.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Woher weißt du überhaupt, welches Ergebnis richtig wäre?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Fehlersuche beginnt mit dem Vergleich von Soll und Ist an einem kleinen Beispiel.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['systematisch-debuggen'],
        },
        {
          slug: 'e7-logikfehler',
          type: 'FIND_ERROR',
          title: 'Einer fehlt',
          prompt:
            'Erwartet wird „3 von 4 bestanden“ – bestanden hat, wer mindestens 50 Punkte erreicht. Das Programm gibt aber „2 von 4 bestanden“ aus. Markiere die Zeile mit dem Fehler.',
          payload: {
            kind: 'findError',
            codeLines: [
              'ergebnisse = [72, 50, 38, 91]',
              'bestanden = 0',
              'for punkte in ergebnisse:',
              '    if punkte > 50:',
              '        bestanden = bestanden + 1',
              'print(f"{bestanden} von {len(ergebnisse)} bestanden")',
            ],
            faultyLineNumbers: [4],
            explanation:
              '„Mindestens 50“ schließt die 50 ein. punkte > 50 lässt aber genau die 50 durchfallen. Mit punkte >= 50 zählt das Programm 72, 50 und 91 – also 3.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche der vier Punktzahlen liegt genau auf der Grenze?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Grenzwerte sind die häufigste Quelle stiller Fehler. „Mindestens“ heißt >=.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['systematisch-debuggen', 'vergleichsoperator'],
        },
        {
          slug: 'e7-rabatt-reparieren',
          type: 'WRITE_CODE',
          title: 'Rabatt, der keiner ist',
          prompt:
            'endpreis(80, 25) soll 60.0 ergeben, endpreis(200, 10) soll 180.0 ergeben. Die Funktion liefert aber 79.75 und 199.9. Finde den Denkfehler und repariere die Funktion, sodass ausgegeben wird:\n\n60.0\n180.0',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'def',
                description: 'Die Funktion endpreis bleibt erhalten.',
                mustMatch: 'def\\s+endpreis\\s*\\(',
                message: 'Repariere die vorhandene Funktion endpreis, statt sie zu entfernen.',
              },
            ],
          },
          starterCode:
            'def endpreis(preis, rabatt_prozent):\n    return preis - rabatt_prozent / 100\n\nprint(endpreis(80, 25))\nprint(endpreis(200, 10))\n',
          solution: `def endpreis(preis, rabatt_prozent):
    return preis - preis * rabatt_prozent / 100

print(endpreis(80, 25))
print(endpreis(200, 10))`,
          solutionNotes:
            'Abgezogen wurde nur rabatt_prozent / 100, also 0.25 Euro statt 25 Prozent des Preises. Die Ist-Werte 79.75 und 199.9 verraten das: Es fehlt genau ein Faktor preis.',
          publicTests: [
            {
              id: 't1',
              name: 'Beide Beispiele stimmen',
              expectedStdout: '60.0\n180.0',
              failureHint:
                'Rechne von Hand: 25 Prozent von 80 sind 20 Euro. Was zieht die Funktion stattdessen ab?',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Randfälle 0 und 100 Prozent',
              assertion:
                'assert endpreis(50, 0) == 50 and endpreis(100, 100) == 0, "Ohne Rabatt bleibt der Preis, mit 100 Prozent wird er 0"',
              failureHint: 'Prüfe die Formel auch mit 0 und 100 Prozent.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Vergleiche Soll und Ist: 80 - 60 = 20 sollten abgezogen werden. Wie viel wird tatsächlich abgezogen?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'x Prozent von einem Preis sind preis * x / 100.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Nur die return-Zeile ändert sich. Der Abzug muss vom Preis abhängen.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Der Abzug lautet:',
              code: 'preis * rabatt_prozent / 100',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Die Vorlage zieht 25 / 100 = 0.25 ab, deshalb 79.75. Gemeint sind 25 Prozent von 80, also 80 * 25 / 100 = 20. Mit preis - preis * rabatt_prozent / 100 ergibt sich 60.0 und für das zweite Beispiel 200 - 20 = 180.0.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['systematisch-debuggen', 'arithmetik', 'parameter-rueckgabe'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'ausnahmen-abfangen',
      title: 'Ausnahmen abfangen',
      learningObjectives: [
        'Du kannst mit try und except einen erwartbaren Fehler wie ValueError abfangen, sodass das Programm weiterläuft.',
        'Du kannst den else-Zweig nutzen, um Code nur dann auszuführen, wenn im try kein Fehler auftrat.',
        'Du erkennst, warum ein except ohne Fehlertyp echte Programmierfehler versteckt.',
      ],
      everydayProblem:
        'Aus einem Formular kommen Stückzahlen als Text. Meistens steht dort eine Zahl, manchmal „zwei“, manchmal gar nichts. Ein einziger ungültiger Eintrag soll nicht die ganze Auswertung abbrechen – er soll erkannt und übersprungen werden.',
      mentalModel:
        'try und except sind ein Sicherheitsnetz unter einem Drahtseilakt. Im try-Block steht der Versuch. Geht er gut, wird das Netz nicht gebraucht, und der else-Zweig läuft. Stürzt er mit genau dem Fehler ab, der im except steht, fängt das Netz ihn auf, und das Programm macht hinter dem Block weiter. Ein Netz ohne Fehlertyp fängt alles auf – auch Tippfehler im eigenen Code. Deshalb wird immer genau der Fehler benannt, mit dem zu rechnen ist.',
      workedExample: {
        code: `eingaben = ["12", "sieben", "5"]

summe = 0
for text in eingaben:
    try:
        zahl = int(text)
    except ValueError:
        print(f"Übersprungen: {text}")
    else:
        summe = summe + zahl

print(f"Summe: {summe}")`,
        annotations: [
          { line: 5, text: 'Im try-Block steht der Versuch, der scheitern kann.' },
          {
            line: 7,
            text: 'Nur ein ValueError wird abgefangen – genau der Fehler, den int() bei ungültigem Text auslöst.',
          },
          {
            line: 9,
            text: 'else läuft nur, wenn der Versuch geklappt hat. So wird nur eine gültige Zahl addiert.',
          },
          {
            line: 12,
            text: 'Das Programm läuft nach einem abgefangenen Fehler weiter und kommt bis hierher.',
          },
        ],
        output: 'Übersprungen: sieben\nSumme: 17',
        trace: [
          { step: 1, description: 'Eintrag "12".', state: 'int gelingt, else: summe = 12' },
          { step: 2, description: 'Eintrag "sieben".', state: 'ValueError abgefangen, Meldung' },
          { step: 3, description: 'Eintrag "5".', state: 'int gelingt, else: summe = 17' },
        ],
      },
      reflectionPrompts: [
        'Welche Fehler in deinen Programmen sind erwartbar, weil sie von außen kommen, und welche sind Programmierfehler?',
        'Warum ist es besser, einen Fehler genau zu benennen, als einfach alles abzufangen?',
      ],
      commonMistakes: [
        {
          mistake: 'except ohne Fehlertyp schreiben.',
          why: 'Dann wird jeder Fehler aufgefangen, auch ein NameError durch einen Tippfehler. Das Programm läuft scheinbar, rechnet aber falsch.',
          fix: 'Immer den erwarteten Fehlertyp nennen, etwa except ValueError:.',
        },
        {
          mistake: 'Zu viel Code in den try-Block packen.',
          why: 'Je mehr dort steht, desto unklarer ist, welche Zeile den Fehler ausgelöst hat.',
          fix: 'Nur die Zeile in try schreiben, die scheitern kann; den Rest in else.',
        },
        {
          mistake: 'Den Fehler abfangen, ohne etwas zu tun.',
          why: 'Ein leeres except lässt Probleme spurlos verschwinden. Später weiß niemand, warum Daten fehlen.',
          fix: 'Im except mindestens eine verständliche Meldung ausgeben oder den Eintrag zählen.',
        },
      ],
      estimatedMinutes: 15,
      primaryConceptSlugs: ['ausnahmen-behandeln'],
      supportingConceptSlugs: ['typumwandlung', 'else-zweig'],
      prerequisiteConceptSlugs: [
        'traceback-lesen',
        'typumwandlung',
        'for-schleife',
        'parameter-rueckgabe',
      ],
      exercises: [
        {
          slug: 'e7-try-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Netz unter jedem Versuch',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `werte = ["3", "x", "4"]

for w in werte:
    try:
        print(int(w) * 2)
    except ValueError:
        print("keine Zahl")

print("fertig")`,
            expectedOutput: '6\nkeine Zahl\n8\nfertig',
            explanation:
              '"3" lässt sich umwandeln, 3 * 2 = 6. Bei "x" scheitert int() mit einem ValueError, das except gibt "keine Zahl" aus, und die Schleife läuft weiter. "4" ergibt 8. Danach folgt "fertig" – das Programm ist nicht abgebrochen.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was passiert bei "x" – bricht die Schleife ab oder geht es weiter?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein abgefangener Fehler beendet nur den try-Block. Danach läuft das Programm normal weiter.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['ausnahmen-behandeln'],
        },
        {
          slug: 'e7-try-luecken',
          type: 'CODE_COMPLETION',
          title: 'Komma oder Punkt',
          prompt:
            'Kommazahlen kommen manchmal mit Komma statt Punkt. Ergänze die Lücken so, dass beide Schreibweisen funktionieren und 12.5 ausgegeben wird.',
          payload: {
            kind: 'codeCompletion',
            template: `text = "12,5"

{{blank:versuch}}:
    wert = float(text)
except {{blank:fehler}}:
    wert = float(text.replace(",", "."))

print(wert)`,
            blanks: [
              {
                id: 'versuch',
                accepted: ['try'],
                caseSensitive: true,
                description: 'Beginn des Versuchs',
                wrongHint: 'Gesucht ist das Schlüsselwort, das einen Versuch einleitet.',
              },
              {
                id: 'fehler',
                accepted: ['ValueError'],
                caseSensitive: true,
                description: 'erwarteter Fehlertyp',
                wrongHint:
                  'float("12,5") scheitert, weil der Wert nicht passt, obwohl es Text ist. Welcher Fehlertyp ist das?',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was passiert bei float("12,5")?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'try leitet den Versuch ein. Passt der Wert nicht zum Umwandeln, meldet Python einen ValueError.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['ausnahmen-behandeln', 'typumwandlung'],
        },
        {
          slug: 'e7-except-aussagen',
          type: 'MULTIPLE_CHOICE',
          title: 'Was leisten try und except?',
          prompt: 'Welche Aussagen treffen zu? Wähle alle richtigen.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'a',
                text: 'Ein except ohne Fehlertyp fängt auch Tippfehler wie einen NameError ab und versteckt sie.',
                feedback: 'Richtig. Deshalb wird immer der erwartete Fehlertyp genannt.',
              },
              {
                id: 'b',
                text: 'Der else-Zweig läuft nur, wenn im try-Block kein Fehler auftrat.',
                feedback: 'Richtig. Dort steht, was nur bei Erfolg passieren soll.',
              },
              {
                id: 'c',
                text: 'Nach einem abgefangenen Fehler läuft das Programm hinter dem try-Block weiter.',
                feedback: 'Richtig. Genau dafür ist das Abfangen da.',
              },
              {
                id: 'd',
                text: 'try macht falsche Ergebnisse richtig.',
                feedback:
                  'Nein. try hilft nur bei Abbrüchen. Ein Denkfehler, der ohne Meldung falsch rechnet, bleibt bestehen.',
              },
            ],
            correctOptionIds: ['a', 'b', 'c'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Denk an das Sicherheitsnetz: Wann wird es gebraucht, und was fängt es auf?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'except fängt Abbrüche des genannten Typs auf. Stille Rechenfehler lösen keinen Abbruch aus.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['ausnahmen-behandeln'],
        },
        {
          slug: 'e7-except-zu-breit',
          type: 'FIND_ERROR',
          title: 'Das Netz fängt zu viel',
          prompt:
            'verdoppeln("21") soll 42 liefern, das Programm gibt aber „Bitte eine Zahl eingeben“ aus – obwohl "21" eine Zahl ist. Markiere die Zeile mit dem eigentlichen Fehler.',
          payload: {
            kind: 'findError',
            codeLines: [
              'def verdoppeln(text):',
              '    try:',
              '        return int(txt) * 2',
              '    except:',
              '        return "Bitte eine Zahl eingeben"',
              '',
              'print(verdoppeln("21"))',
            ],
            faultyLineNumbers: [3],
            explanation:
              'In Zeile 3 steht txt statt text – ein Tippfehler, der einen NameError auslöst. Weil das except in Zeile 4 keinen Fehlertyp nennt, fängt es auch diesen NameError auf und verdeckt ihn. Mit except ValueError: wäre der Tippfehler sofort als Traceback sichtbar geworden.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Vergleiche den Namen des Parameters mit dem Namen, der in Zeile 3 verwendet wird.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein except ohne Fehlertyp fängt jeden Fehler auf – auch einen NameError.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['ausnahmen-behandeln', 'traceback-lesen'],
        },
        {
          slug: 'e7-mengen-einlesen',
          type: 'WRITE_CODE',
          title: 'Formulareingaben auswerten',
          prompt:
            'Schreibe eine Funktion als_zahl(text), die text als ganze Zahl zurückgibt – oder None, wenn das nicht geht. Fange dafür genau den passenden Fehler ab.\n\nWerte dann die Liste bestellungen aus und gib aus:\n\nGültige Stückzahl: 8\nUngültige Einträge: 2',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'try',
                description: 'Die Umwandlung steht in einem try-Block.',
                mustMatch: '\\btry\\s*:',
                message: 'Versuche die Umwandlung in einem try-Block.',
              },
              {
                id: 'valueerror',
                description: 'Genau ValueError wird abgefangen.',
                mustMatch: 'except\\s+ValueError',
                message: 'Fange gezielt except ValueError: ab.',
              },
              {
                id: 'nicht-alles',
                description: 'Es gibt kein except ohne Fehlertyp.',
                mustNotMatch: 'except\\s*:',
                message:
                  'Ein except ohne Fehlertyp versteckt auch Tippfehler. Nenne den Fehlertyp.',
              },
            ],
          },
          starterCode: 'bestellungen = ["3", "zwei", "5", ""]\n',
          solution: `def als_zahl(text):
    try:
        return int(text)
    except ValueError:
        return None

bestellungen = ["3", "zwei", "5", ""]

gueltig = 0
ungueltig = 0
for eintrag in bestellungen:
    zahl = als_zahl(eintrag)
    if zahl is None:
        ungueltig = ungueltig + 1
    else:
        gueltig = gueltig + zahl

print(f"Gültige Stückzahl: {gueltig}")
print(f"Ungültige Einträge: {ungueltig}")`,
          solutionNotes:
            'Auch der leere Text löst bei int() einen ValueError aus. Die Funktion übersetzt den Fehler in None; der Aufrufer prüft mit is None. Eine 0 als Ersatz wäre hier gefährlich, weil sie von einer echten Bestellung über 0 Stück nicht zu unterscheiden wäre.',
          publicTests: [
            {
              id: 't1',
              name: 'Summe und Anzahl ungültiger Einträge',
              expectedStdout: 'Gültige Stückzahl: 8\nUngültige Einträge: 2',
              failureHint: 'Auch der leere Text "" ist ungültig.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'als_zahl liefert Zahl oder None',
              assertion:
                'assert als_zahl("7") == 7 and als_zahl("sieben") is None and als_zahl("") is None, "als_zahl soll eine Zahl oder None zurückgeben"',
              failureHint: 'Gib bei einem ValueError None zurück, sonst die Zahl.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Einträge kann int() nicht umwandeln, und welchen Fehler gibt es dabei?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'try mit return int(text), except ValueError mit return None. Der Aufrufer prüft mit is None.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Funktion mit try und except, dann zwei Zähler und eine Schleife, die für jeden Eintrag als_zahl() aufruft und je nach Ergebnis zählt.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Funktion:',
              code: 'def als_zahl(text):\n    try:\n        return int(text)\n    except ValueError:\n        return None',
            },
            {
              level: 5,
              kind: 'explanation',
              text: '"3" und "5" werden zu Zahlen und ergeben zusammen 8. "zwei" und "" lösen einen ValueError aus; als_zahl() gibt None zurück, und der Zähler für ungültige Einträge steigt auf 2. is None prüft genau auf diesen Ersatzwert.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['ausnahmen-behandeln', 'parameter-rueckgabe', 'zaehler-variable'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'eigene-pruefungen',
      title: 'Eigene Prüfungen mit raise und assert',
      learningObjectives: [
        'Du kannst mit raise ValueError eine ungültige Eingabe mit einer verständlichen Meldung zurückweisen, statt still weiterzurechnen.',
        'Du kannst eine ausgelöste Ausnahme mit except ValueError as fehler auffangen und ihre Meldung ausgeben.',
        'Du kannst mit assert kleine Tests für eigene Funktionen schreiben, die Grenzfälle einschließen.',
      ],
      everydayProblem:
        'Eine Funktion berechnet Rabatte. Jemand übergibt aus Versehen 150 Prozent, und heraus kommt ein negativer Preis – ohne jede Warnung. Im Bericht fällt der Fehler erst Wochen später auf. Besser wäre, wenn die Funktion den unsinnigen Wert sofort zurückweist.',
      mentalModel:
        'raise ist der Türsteher am Eingang einer Funktion: Wer mit einem unsinnigen Wert kommt, wird abgewiesen – mit einer klaren Begründung, die im Traceback erscheint oder per except as fehler gelesen werden kann. assert ist die Selbstkontrolle beim Bauen: assert rabatt(100, 20) == 80 sagt „das muss stimmen“. Stimmt es, passiert nichts; stimmt es nicht, bricht das Programm mit einem AssertionError ab. Ein paar solcher Zeilen, die auch Grenzfälle prüfen, sind die einfachste Form eines Tests.',
      workedExample: {
        code: `def rabatt(preis, prozent):
    if prozent < 0 or prozent > 100:
        raise ValueError("prozent muss zwischen 0 und 100 liegen")
    return preis - preis * prozent / 100

assert rabatt(100, 20) == 80
assert rabatt(50, 0) == 50

try:
    rabatt(100, 150)
except ValueError as fehler:
    print(f"Abgelehnt: {fehler}")

print("Alle Prüfungen bestanden")`,
        annotations: [
          {
            line: 2,
            text: 'Erst prüfen, dann rechnen. Unsinnige Werte kommen gar nicht erst bis zur Formel.',
          },
          {
            line: 3,
            text: 'raise löst einen ValueError mit eigener Meldung aus. Die Funktion endet hier.',
          },
          {
            line: 6,
            text: 'assert prüft eine Erwartung. Stimmt sie, läuft das Programm einfach weiter.',
          },
          {
            line: 11,
            text: 'as fehler gibt der aufgefangenen Ausnahme einen Namen. Im f-String erscheint ihre Meldung.',
          },
        ],
        output: 'Abgelehnt: prozent muss zwischen 0 und 100 liegen\nAlle Prüfungen bestanden',
        trace: [
          {
            step: 1,
            description: 'Zwei Prüfungen mit assert.',
            state: '80 == 80, 50 == 50 – beide stimmen',
          },
          {
            step: 2,
            description: 'rabatt(100, 150).',
            state: 'raise ValueError, im except aufgefangen',
          },
          { step: 3, description: 'Programmende.', state: 'Abschlusszeile erscheint' },
        ],
      },
      reflectionPrompts: [
        'Welche Eingaben wären für eine deiner bisherigen Funktionen unsinnig, und wie sollte sie darauf reagieren?',
        'Welche Grenzfälle würdest du mit assert prüfen, bevor du einer Funktion vertraust?',
      ],
      commonMistakes: [
        {
          mistake: 'Bei ungültigen Werten nur print("Fehler") ausgeben und weiterrechnen.',
          why: 'Der Aufrufer bekommt trotzdem ein Ergebnis und rechnet damit weiter. Der Fehler wandert unbemerkt durch das Programm.',
          fix: 'Mit raise ValueError("…") abbrechen. Der Aufrufer kann entscheiden, ob er den Fehler abfängt.',
        },
        {
          mistake: 'Nur den „normalen“ Fall mit assert prüfen.',
          why: 'Fehler verstecken sich meistens an den Rändern: bei 0, bei Grenzwerten, bei leeren Listen.',
          fix: 'Zu jedem Test einen Grenzfall dazuschreiben.',
        },
        {
          mistake: 'assert verwenden, um Eingaben von Nutzerinnen und Nutzern zu prüfen.',
          why: 'assert ist eine Selbstkontrolle für Entwicklende und lässt sich beim Ausführen abschalten. Für Eingaben ist es nicht verlässlich.',
          fix: 'Eingaben mit if und raise prüfen, assert für Tests der eigenen Funktionen verwenden.',
        },
      ],
      estimatedMinutes: 16,
      primaryConceptSlugs: ['eigene-pruefungen'],
      supportingConceptSlugs: ['ausnahmen-behandeln', 'logische-operatoren'],
      prerequisiteConceptSlugs: [
        'ausnahmen-behandeln',
        'parameter-rueckgabe',
        'logische-operatoren',
      ],
      exercises: [
        {
          slug: 'e7-raise-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Abgewiesen',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `def alter_pruefen(alter):
    if alter < 0:
        raise ValueError("Alter darf nicht negativ sein")
    return alter

for wert in [30, -2, 45]:
    try:
        print(alter_pruefen(wert))
    except ValueError as fehler:
        print(f"Fehler: {fehler}")`,
            expectedOutput: '30\nFehler: Alter darf nicht negativ sein\n45',
            explanation:
              '30 und 45 sind gültig und werden zurückgegeben. Bei -2 löst raise einen ValueError aus; die Funktion endet, ohne etwas zurückzugeben. Das except fängt ihn auf und gibt die Meldung aus, danach geht die Schleife weiter.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was passiert in der Funktion bei -2, und wo landet der Fehler?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'raise beendet die Funktion sofort. except ValueError as fehler fängt die Ausnahme auf und gibt ihr einen Namen.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['eigene-pruefungen', 'ausnahmen-behandeln'],
        },
        {
          slug: 'e7-raise-oder-print',
          type: 'SINGLE_CHOICE',
          title: 'Die richtige Reaktion',
          prompt:
            'Eine Funktion lagerwert(stueckzahl, preis) bekommt eine negative Stückzahl. Wie sollte sie reagieren?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: 'print("Fehler") ausgeben und trotzdem den Wert berechnen.',
                feedback:
                  'Der Aufrufer bekommt einen negativen Lagerwert und rechnet damit weiter. Die Meldung geht im Rest der Ausgabe unter.',
              },
              {
                id: 'b',
                text: 'raise ValueError("stueckzahl darf nicht negativ sein")',
                feedback:
                  'Genau. Der Fehler wird sofort sichtbar, und der Aufrufer kann ihn gezielt abfangen.',
              },
              {
                id: 'c',
                text: 'Still 0 zurückgeben.',
                feedback:
                  'Dann ist ein echter Lagerwert von 0 nicht mehr von einem Fehler zu unterscheiden.',
              },
              {
                id: 'd',
                text: 'Die negative Zahl einfach ins Positive drehen.',
                feedback:
                  'Damit wird eine Annahme getroffen, die niemand bestellt hat. Der eigentliche Fehler beim Aufrufer bleibt verborgen.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Bei welcher Reaktion merkt der Aufrufer zuverlässig, dass etwas nicht stimmt?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine Funktion, die mit einem Wert nichts Sinnvolles anfangen kann, weist ihn mit raise zurück.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['eigene-pruefungen'],
        },
        {
          slug: 'e7-tests-schreiben',
          type: 'WRITE_TEST',
          title: 'Tests für Schaltjahre',
          prompt:
            'Die Funktion ist_schaltjahr(jahr) ist fertig. Schreibe mindestens vier Prüfungen mit assert, darunter die beiden Jahrhundertregeln:\n\n- 2024 ist ein Schaltjahr, 2023 nicht.\n- 1900 ist keins (durch 100 teilbar).\n- 2000 ist eins (durch 400 teilbar).\n\nLass die Funktion unverändert. Wenn alle Prüfungen stimmen, erscheint am Ende:\n\nAlle Tests bestanden',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'vier-asserts',
                description: 'Es gibt mindestens vier Prüfungen.',
                mustMatch: '(assert[\\s\\S]*){4}',
                message: 'Schreibe mindestens vier Zeilen mit assert.',
              },
              {
                id: 'jahrhundert',
                description: 'Die Jahrhundertregel wird mit 1900 geprüft.',
                mustMatch: 'ist_schaltjahr\\(\\s*1900\\s*\\)',
                message:
                  'Prüfe auch 1900 – die Regel für volle Jahrhunderte ist der häufigste Fehler.',
              },
              {
                id: 'vierhundert',
                description: 'Die 400er-Regel wird mit 2000 geprüft.',
                mustMatch: 'ist_schaltjahr\\(\\s*2000\\s*\\)',
                message: 'Prüfe auch 2000 – durch 400 teilbare Jahre sind wieder Schaltjahre.',
              },
            ],
          },
          starterCode: `def ist_schaltjahr(jahr):
    if jahr % 400 == 0:
        return True
    if jahr % 100 == 0:
        return False
    return jahr % 4 == 0

# Deine Prüfungen mit assert

print("Alle Tests bestanden")
`,
          solution: `def ist_schaltjahr(jahr):
    if jahr % 400 == 0:
        return True
    if jahr % 100 == 0:
        return False
    return jahr % 4 == 0

assert ist_schaltjahr(2024)
assert not ist_schaltjahr(2023)
assert not ist_schaltjahr(1900)
assert ist_schaltjahr(2000)

print("Alle Tests bestanden")`,
          solutionNotes:
            'assert ist_schaltjahr(2024) erwartet True, assert not … erwartet False. 1900 und 2000 prüfen die beiden Ausnahmen der Regel – genau an diesen Rändern scheitern selbst geschriebene Schaltjahrfunktionen am häufigsten.',
          publicTests: [
            {
              id: 't1',
              name: 'Alle Prüfungen laufen durch',
              expectedStdout: 'Alle Tests bestanden',
              failureHint:
                'Wenn ein assert scheitert, prüfe, ob du für dieses Jahr wirklich True oder False erwartest.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Die Funktion ist unverändert richtig',
              assertion:
                'assert ist_schaltjahr(1600) and not ist_schaltjahr(2100) and ist_schaltjahr(1996), "ist_schaltjahr soll unverändert bleiben"',
              failureHint: 'Ändere die Funktion nicht – schreibe nur Prüfungen dazu.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was soll die Funktion für jedes der vier Jahre zurückgeben: True oder False?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'assert ausdruck prüft, dass der Ausdruck True ist. Für ein erwartetes False schreibst du assert not ausdruck.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: zwischen Funktion und Abschlusszeile vier assert-Zeilen, je eine pro Jahr.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die ersten beiden Prüfungen:',
              code: 'assert ist_schaltjahr(2024)\nassert not ist_schaltjahr(2023)',
            },
            {
              level: 5,
              kind: 'explanation',
              text: '2024 ist durch 4 teilbar, aber nicht durch 100: True. 2023 ist nicht durch 4 teilbar: False. 1900 ist durch 100, aber nicht durch 400 teilbar: False. 2000 ist durch 400 teilbar: True. Stimmen alle vier, läuft das Programm bis zur Abschlusszeile.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['eigene-pruefungen', 'boolean'],
        },
        {
          slug: 'e7-bestellwert-pruefen',
          type: 'WRITE_CODE',
          title: 'Bestellwert mit Türsteher',
          prompt:
            'Schreibe eine Funktion bestellwert(stueckpreis, menge), die den Bestellwert auf zwei Stellen gerundet zurückgibt. Ist menge 0 oder kleiner, soll sie mit raise ValueError("menge muss größer als 0 sein") abbrechen.\n\nGib dann den Wert für 4 Stück zu 2.50 Euro aus und fange beim Aufruf mit menge 0 den Fehler ab:\n\n10.0\nAbgelehnt: menge muss größer als 0 sein',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'raise',
                description: 'Ungültige Mengen werden mit raise ValueError zurückgewiesen.',
                mustMatch: 'raise\\s+ValueError\\(',
                message: 'Weise ungültige Mengen mit raise ValueError("…") zurück.',
              },
              {
                id: 'as',
                description: 'Die Meldung wird beim Abfangen gelesen.',
                mustMatch: 'except\\s+ValueError\\s+as\\s+\\w+',
                message:
                  'Fange den Fehler mit except ValueError as fehler: ab und gib die Meldung aus.',
              },
            ],
          },
          starterCode: '',
          solution: `def bestellwert(stueckpreis, menge):
    if menge <= 0:
        raise ValueError("menge muss größer als 0 sein")
    return round(stueckpreis * menge, 2)

print(bestellwert(2.5, 4))

try:
    bestellwert(2.5, 0)
except ValueError as fehler:
    print(f"Abgelehnt: {fehler}")`,
          solutionNotes:
            'Die Prüfung steht vor der Rechnung, damit ein ungültiger Wert gar nicht erst verarbeitet wird. Die Meldung aus raise erscheint über as fehler unverändert beim Aufrufer.',
          publicTests: [
            {
              id: 't1',
              name: 'Gültiger Wert und abgelehnte Menge',
              expectedStdout: '10.0\nAbgelehnt: menge muss größer als 0 sein',
              failureHint: 'Die Meldung im raise muss genau so lauten wie in der Aufgabe.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Rechnet richtig',
              assertion:
                'assert bestellwert(3, 2) == 6 and bestellwert(0.1, 3) == 0.3, "bestellwert soll Preis mal Menge auf zwei Stellen gerundet liefern"',
              failureHint: 'Runde das Ergebnis mit round(…, 2).',
            },
            {
              id: 't3',
              name: 'Negative Mengen werden abgelehnt',
              assertion:
                'try:\n    bestellwert(1, -1)\n    raise AssertionError("Negative Mengen sollen mit ValueError abgelehnt werden")\nexcept ValueError:\n    pass',
              failureHint: 'Auch negative Mengen sollen einen ValueError auslösen, nicht nur 0.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was soll passieren, bevor gerechnet wird?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'if menge <= 0: raise ValueError("…") – danach erst return. Beim Aufrufer: try und except ValueError as fehler.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Funktion mit Prüfung und return, eine Ausgabe für 4 Stück, dann try mit dem Aufruf für 0 Stück und except mit Ausgabe der Meldung.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Funktion:',
              code: 'def bestellwert(stueckpreis, menge):\n    if menge <= 0:\n        raise ValueError("menge muss größer als 0 sein")\n    return round(stueckpreis * menge, 2)',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Für 4 Stück zu 2.5 ist die Prüfung nicht erfüllt, das Ergebnis 10.0 wird zurückgegeben und ausgegeben. Bei menge 0 greift die Prüfung, raise löst den ValueError aus. Das except fängt ihn auf, fehler enthält die Meldung, und die f-String-Ausgabe zeigt sie mit „Abgelehnt:“ davor.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['eigene-pruefungen', 'ausnahmen-behandeln', 'parameter-rueckgabe'],
        },
        {
          slug: 'e7-prozent-transfer',
          type: 'TRANSFER',
          title: 'Übertragen: Prozentwerte einlesen',
          prompt:
            'Aus einer Konfigurationsdatei kommen Prozentwerte als Text, mal mit, mal ohne Prozentzeichen. Schreibe eine Funktion prozent_aus_text(text), die:\n\n- das Prozentzeichen entfernt und Leerzeichen abschneidet,\n- den Rest mit float() umwandelt,\n- bei einem Wert unter 0 oder über 100 raise ValueError("Prozentwert außerhalb von 0 bis 100") auslöst.\n\nGib dann für jeden Eintrag den Wert aus oder, wenn es nicht geht, „Ungültig:“ mit dem Eintrag:\n\n19.0\n7.0\nUngültig: abc\nUngültig: 150 %',
          transferContext:
            'Alles aus diesem Modul zusammen: Text aufbereiten wie in Modul 1, Umwandlung, die scheitern kann, eine eigene Prüfung mit raise – und beim Aufrufer ein except, das beide Fehler gleich behandelt.',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'raise',
                description: 'Werte außerhalb des Bereichs werden mit raise zurückgewiesen.',
                mustMatch: 'raise\\s+ValueError\\(',
                message: 'Weise Werte außerhalb von 0 bis 100 mit raise ValueError("…") zurück.',
              },
              {
                id: 'except',
                description: 'Beim Aufrufer wird ValueError abgefangen.',
                mustMatch: 'except\\s+ValueError',
                message: 'Fange beim Durchlaufen der Einträge except ValueError: ab.',
              },
              {
                id: 'nicht-alles',
                description: 'Es gibt kein except ohne Fehlertyp.',
                mustNotMatch: 'except\\s*:',
                message: 'Nenne den Fehlertyp im except, damit Tippfehler sichtbar bleiben.',
              },
            ],
          },
          starterCode: 'eintraege = ["19 %", "7%", "abc", "150 %"]\n',
          solution: `def prozent_aus_text(text):
    wert = float(text.replace("%", "").strip())
    if wert < 0 or wert > 100:
        raise ValueError("Prozentwert außerhalb von 0 bis 100")
    return wert

eintraege = ["19 %", "7%", "abc", "150 %"]

for eintrag in eintraege:
    try:
        print(prozent_aus_text(eintrag))
    except ValueError:
        print(f"Ungültig: {eintrag}")`,
          solutionNotes:
            'Beide Fehlerarten sind ValueError: float("abc") löst ihn selbst aus, 150 löst ihn über raise aus. Deshalb genügt beim Aufrufer ein einziges except. replace() und strip() bereiten den Text vor, bevor umgewandelt wird.',
          publicTests: [
            {
              id: 't1',
              name: 'Gültige und ungültige Einträge',
              expectedStdout: '19.0\n7.0\nUngültig: abc\nUngültig: 150 %',
              failureHint:
                'Entferne das Prozentzeichen vor der Umwandlung und prüfe den Bereich danach.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Leerzeichen und Grenzen',
              assertion:
                'assert prozent_aus_text(" 16 % ") == 16.0 and prozent_aus_text("0") == 0.0 and prozent_aus_text("100%") == 100.0, "Leerzeichen sollen ignoriert werden, 0 und 100 sind erlaubt"',
              failureHint: '0 und 100 gehören noch zum erlaubten Bereich.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche zwei verschiedenen Dinge können bei einem Eintrag schiefgehen?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'float() löst bei unpassendem Text selbst einen ValueError aus; für den Bereich löst du ihn mit raise aus. Ein except ValueError fängt beides.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: In der Funktion Text aufbereiten, umwandeln, Bereich prüfen, zurückgeben. Beim Aufrufer eine Schleife mit try und except.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die erste Zeile der Funktion:',
              code: 'wert = float(text.replace("%", "").strip())',
            },
            {
              level: 5,
              kind: 'explanation',
              text: '"19 %" wird zu "19" und dann zu 19.0, "7%" zu 7.0. Bei "abc" scheitert float() mit einem ValueError. "150 %" lässt sich umwandeln, aber die Prüfung schlägt an, und raise löst einen ValueError aus. Weil beides derselbe Fehlertyp ist, landen beide im selben except und erzeugen die Zeile mit „Ungültig:“.',
            },
          ],
          difficulty: 4,
          scaffoldLevel: 5,
          conceptSlugs: ['eigene-pruefungen', 'ausnahmen-behandeln', 'string'],
        },
      ],
    },
  ],
};
