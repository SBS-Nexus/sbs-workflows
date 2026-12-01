import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 5 – Wörterbücher und Mengen.
 *
 * Listen ordnen Werte nach Position. Viele Fragen aus dem Alltag gehen aber
 * über einen Namen: „Was kostet der Kaffee?“, „Wie oft wurde Rad gewählt?“.
 * Dieses Modul führt Wörterbücher als Zuordnung von Schlüssel zu Wert ein,
 * zeigt das Zählen mit get() und baut daraus Listen von Datensätzen – die
 * Form, in der Daten später auch aus Tabellen und Dateien kommen. Mengen
 * schließen das Modul ab, weil sie die Frage „Wer ist dabei?“ ohne
 * Doppelungen beantworten.
 */
export const modulWoerterbuecherUndMengen: ModuleDraft = {
  slug: 'woerterbuecher-und-mengen',
  title: 'Wörterbücher und Mengen',
  summary:
    'Schlüssel und Werte, Durchlaufen und Zählen, Listen von Datensätzen und Mengen – damit Daten über Namen statt über Positionen erreichbar werden.',
  rationale:
    'Nach Listen ist das Wörterbuch die zweite Sammlung, die praktisch jedes Programm braucht. Es setzt Index, Veränderbarkeit und Entpacken aus Modul 4 voraus. Listen von Datensätzen bilden die Brücke zu Tabellen in SQL und zu den Funktionen in Modul 6, die solche Daten verarbeiten.',
  prerequisiteModuleSlugs: ['listen-und-tupel'],
  lessons: [
    // ---------------------------------------------------------------------
    {
      slug: 'schluessel-und-werte',
      title: 'Schlüssel und Werte',
      learningObjectives: [
        'Du kannst ein Wörterbuch anlegen und über einen Schlüssel auf den zugehörigen Wert zugreifen.',
        'Du kannst Einträge hinzufügen und ändern und weißt, dass beides mit derselben Zuweisung geschieht.',
        'Du kannst mit in und get() fehlende Schlüssel abfangen, statt das Programm mit einem KeyError abbrechen zu lassen.',
      ],
      everydayProblem:
        'An der Kasse eines Cafés soll zu jedem Getränk der Preis erscheinen. Mit zwei parallelen Listen müsstest du erst die Position des Getränks suchen und dann in der zweiten Liste nachsehen. Bei jeder neuen Sorte droht, dass beide Listen nicht mehr zueinander passen.',
      mentalModel:
        'Ein Wörterbuch ist wie eine Preistafel: Links steht der Name, rechts der Preis. Du fragst nicht „Was steht an Position 2?“, sondern „Was kostet Tee?“. Der Name links heißt Schlüssel, die Angabe rechts Wert. Jeder Schlüssel kommt genau einmal vor. Schreibst du einen Wert unter einen Schlüssel, der schon da ist, wird der alte überschrieben; ist er neu, entsteht eine neue Zeile. Fragst du nach einem Schlüssel, den es nicht gibt, meldet Python einen KeyError – außer du fragst höflich mit get().',
      workedExample: {
        code: `preise = {"Kaffee": 2.5, "Tee": 2.0}
print(preise["Kaffee"])

preise["Kakao"] = 3.0
preise["Tee"] = 2.2
print(preise)

print("Saft" in preise)
print(preise.get("Saft", 0))
print(len(preise))`,
        annotations: [
          {
            line: 1,
            text: 'Geschweifte Klammern, je Eintrag Schlüssel: Wert. Die Einträge trennen Kommas.',
          },
          { line: 2, text: 'In eckigen Klammern steht der Schlüssel, nicht eine Position.' },
          { line: 4, text: '"Kakao" gibt es noch nicht – es entsteht ein neuer Eintrag.' },
          {
            line: 5,
            text: '"Tee" gibt es schon – der alte Wert 2.0 wird überschrieben.',
          },
          {
            line: 8,
            text: 'in prüft bei einem Wörterbuch die Schlüssel. "Saft" kommt nicht vor.',
          },
          {
            line: 9,
            text: 'get() liefert den Wert oder, wenn der Schlüssel fehlt, den angegebenen Ersatzwert – hier 0. Es gibt keinen Abbruch.',
          },
        ],
        output: "2.5\n{'Kaffee': 2.5, 'Tee': 2.2, 'Kakao': 3.0}\nFalse\n0\n3",
        trace: [
          { step: 1, description: 'Zugriff über den Schlüssel.', state: 'preise["Kaffee"] = 2.5' },
          {
            step: 2,
            description: 'Ein neuer, ein geänderter Eintrag.',
            state: 'preise = {"Kaffee": 2.5, "Tee": 2.2, "Kakao": 3.0}',
          },
          {
            step: 3,
            description: 'Fehlender Schlüssel.',
            state: '"Saft" in preise → False, get → 0',
          },
        ],
      },
      reflectionPrompts: [
        'Woran erkennst du, ob für eine Aufgabe eine Liste oder ein Wörterbuch besser passt?',
        'Warum ist es sinnvoll, dass dieselbe Zuweisung einen Eintrag anlegt oder ändert – und wo kann das zur Falle werden?',
      ],
      commonMistakes: [
        {
          mistake: 'Auf einen Schlüssel zugreifen, den es nicht gibt.',
          why: 'Python bricht mit einem KeyError ab. Anders als bei get() gibt es keinen Ersatzwert.',
          fix: 'Vorher mit if schluessel in woerterbuch: prüfen oder woerterbuch.get(schluessel, ersatz) verwenden.',
        },
        {
          mistake: 'Mit in nach einem Wert suchen.',
          why: 'in prüft bei Wörterbüchern nur die Schlüssel. 2.5 in preise ergibt False, auch wenn ein Eintrag 2.5 kostet.',
          fix: 'Für Werte preise.values() verwenden: 2.5 in preise.values().',
        },
        {
          mistake: 'Schlüssel in anderer Schreibweise verwenden, etwa "tee" statt "Tee".',
          why: 'Schlüssel werden exakt verglichen, Groß- und Kleinschreibung zählt.',
          fix: 'Schlüssel einheitlich schreiben, zum Beispiel immer klein, und Eingaben vor dem Nachschlagen mit lower() angleichen.',
        },
      ],
      estimatedMinutes: 13,
      primaryConceptSlugs: ['woerterbuch'],
      supportingConceptSlugs: ['fehlermeldung', 'f-string'],
      prerequisiteConceptSlugs: ['liste', 'listenindex', 'if-bedingung', 'zuweisung'],
      exercises: [
        {
          slug: 'e5-dict-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Was liegt im Lager?',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `lager = {"Äpfel": 12, "Birnen": 5}
lager["Birnen"] = lager["Birnen"] - 2
lager["Kirschen"] = 30

print(lager["Birnen"])
print(len(lager))
print("Äpfel" in lager)
print(12 in lager)`,
            expectedOutput: '3\n3\nTrue\nFalse',
            explanation:
              'Birnen sinken von 5 auf 3. Mit Kirschen gibt es drei Einträge. "Äpfel" ist ein Schlüssel, deshalb True. 12 ist zwar ein Wert im Lager, aber kein Schlüssel – in prüft nur die Schlüssel, also False.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Schreib das Wörterbuch nach jeder Zuweisung neu auf. Was prüft in genau?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Bei Wörterbüchern prüft in, ob ein Schlüssel vorkommt. Die Werte spielen dabei keine Rolle.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['woerterbuch', 'code-tracing'],
        },
        {
          slug: 'e5-dict-keyerror',
          type: 'FIND_ERROR',
          title: 'Unbekannte Nummer',
          prompt: 'Das Programm bricht ab. Markiere die Zeile, die den Fehler verursacht.',
          payload: {
            kind: 'findError',
            codeLines: [
              'telefon = {"Mira": "0151 123", "Jonas": "0160 456"}',
              'print(telefon["Mira"])',
              'print(telefon["Elif"])',
            ],
            faultyLineNumbers: [3],
            explanation:
              'Im Wörterbuch gibt es nur die Schlüssel "Mira" und "Jonas". Zeile 3 fragt nach "Elif" – diesen Schlüssel gibt es nicht, deshalb meldet Python einen KeyError. Mit telefon.get("Elif", "unbekannt") gäbe es stattdessen einen Ersatzwert.',
            traceback:
              'Traceback (most recent call last):\n  File "<exec>", line 3, in <module>\nKeyError: \'Elif\'',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Schlüssel stehen in Zeile 1, und nach welchen wird gefragt?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein KeyError nennt den Schlüssel, den es nicht gibt.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['woerterbuch', 'fehlermeldung'],
        },
        {
          slug: 'e5-dict-get',
          type: 'SINGLE_CHOICE',
          title: 'Sicher nachschlagen',
          prompt:
            'Für eine Telefonliste soll zu einem Namen die Nummer erscheinen – und "unbekannt", wenn der Name fehlt. Das Programm soll dabei nicht abbrechen. Welcher Ausdruck leistet das?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: 'telefon["Elif"]',
                feedback: 'Fehlt "Elif", bricht das Programm mit einem KeyError ab.',
              },
              {
                id: 'b',
                text: 'telefon.get("Elif", "unbekannt")',
                feedback:
                  'Genau. get() liefert den Wert, wenn es den Schlüssel gibt, und sonst den Ersatzwert.',
              },
              {
                id: 'c',
                text: 'telefon.get("unbekannt")',
                feedback:
                  'Hier wird nach dem Schlüssel "unbekannt" gesucht. Der Name taucht gar nicht auf, und das Ergebnis ist None.',
              },
              {
                id: 'd',
                text: '"Elif" in telefon',
                feedback:
                  'Das prüft nur, ob es den Namen gibt, und liefert True oder False – aber nicht die Nummer.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was soll herauskommen, wenn der Name vorhanden ist, und was, wenn nicht?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'get(schluessel, ersatz) nimmt zuerst den Schlüssel und dann den Ersatzwert.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['woerterbuch'],
        },
        {
          slug: 'e5-preisliste-schreiben',
          type: 'WRITE_CODE',
          title: 'Bäckerei-Kasse',
          prompt:
            'In preise stehen die Preise der Bäckerei, in bestellung die Wünsche einer Kundin.\n\n1. Der Croissant kostet ab heute 1.35 Euro.\n2. Neu im Sortiment ist die Laugenstange für 1.10 Euro.\n3. Gib für jeden Wunsch eine Zeile aus. Gibt es den Artikel, erscheint der Preis mit zwei Nachkommastellen, sonst der Hinweis „nicht im Sortiment“:\n\nBrezel: 0.90 Euro\nCroissant: 1.35 Euro\nMuffin: nicht im Sortiment',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'aendern',
                description: 'Der Preis des Croissants wird im Wörterbuch geändert.',
                mustMatch: 'preise\\[\\s*"Croissant"\\s*\\]\\s*=',
                message: 'Ändere den Preis direkt im Wörterbuch: preise["Croissant"] = 1.35.',
              },
              {
                id: 'pruefen',
                description: 'Vor dem Nachschlagen wird geprüft, ob es den Artikel gibt.',
                mustMatch: '\\bin\\s+preise\\b|preise\\.get\\(',
                message:
                  'Prüfe mit artikel in preise, ob es den Artikel gibt. Sonst bricht das Programm beim Muffin ab.',
              },
            ],
          },
          starterCode:
            'preise = {"Brötchen": 0.45, "Croissant": 1.2, "Brezel": 0.9}\nbestellung = ["Brezel", "Croissant", "Muffin"]\n',
          solution: `preise = {"Brötchen": 0.45, "Croissant": 1.2, "Brezel": 0.9}
bestellung = ["Brezel", "Croissant", "Muffin"]

preise["Croissant"] = 1.35
preise["Laugenstange"] = 1.1

for artikel in bestellung:
    if artikel in preise:
        print(f"{artikel}: {preise[artikel]:.2f} Euro")
    else:
        print(f"{artikel}: nicht im Sortiment")`,
          solutionNotes:
            'Ändern und Hinzufügen sehen gleich aus: Eine Zuweisung an einen vorhandenen Schlüssel überschreibt, an einen neuen legt an. Die Prüfung mit in verhindert den KeyError beim Muffin. :.2f zeigt 0.9 als 0.90.',
          publicTests: [
            {
              id: 't1',
              name: 'Alle Wünsche werden richtig beantwortet',
              expectedStdout: 'Brezel: 0.90 Euro\nCroissant: 1.35 Euro\nMuffin: nicht im Sortiment',
              failureHint:
                'Prüfe den neuen Croissant-Preis und die Formatangabe :.2f. Der Muffin darf das Programm nicht abbrechen.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Das Sortiment ist aktualisiert',
              assertion:
                'assert preise == {"Brötchen": 0.45, "Croissant": 1.35, "Brezel": 0.9, "Laugenstange": 1.1}, "preise soll den neuen Croissant-Preis und die Laugenstange enthalten"',
              failureHint:
                'Die Laugenstange gehört ins Wörterbuch preise, auch wenn sie in dieser Bestellung nicht vorkommt.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche zwei Zeilen verändern das Sortiment, und was passiert, wenn jemand etwas bestellt, das es nicht gibt?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'woerterbuch[schluessel] = wert ändert oder legt an. schluessel in woerterbuch prüft, ob es einen Eintrag gibt.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: zwei Zuweisungen an preise, dann eine Schleife über bestellung mit if artikel in preise: und else.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Schleife beginnt so:',
              code: 'for artikel in bestellung:\n    if artikel in preise:',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Nach den beiden Zuweisungen enthält preise vier Einträge, der Croissant kostet 1.35. In der Schleife ist artikel nacheinander "Brezel", "Croissant" und "Muffin". Die ersten beiden gibt es, ihr Preis wird mit zwei Nachkommastellen ausgegeben. "Muffin" ist kein Schlüssel – der else-Zweig gibt den Hinweis aus, statt dass ein KeyError entsteht.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['woerterbuch', 'if-bedingung', 'f-string'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'woerterbuch-durchlaufen',
      title: 'Durchlaufen und zählen',
      learningObjectives: [
        'Du kannst mit items() alle Einträge eines Wörterbuchs durchlaufen und Schlüssel und Wert in der for-Zeile entpacken.',
        'Du kannst mit get(schluessel, 0) + 1 zählen, wie oft jeder Wert in einer Liste vorkommt.',
        'Du erkennst, dass eine Schleife direkt über ein Wörterbuch nur die Schlüssel liefert.',
      ],
      everydayProblem:
        'Nach einer Umfrage liegen dreißig Antworten vor: Bus, Rad, Auto, Rad, zu Fuß … Gefragt ist, wie oft jede Antwort gegeben wurde. Für jede mögliche Antwort einen eigenen Zähler anzulegen, geht nur, wenn man alle Antworten schon vorher kennt – und die nächste Umfrage hat andere.',
      mentalModel:
        'Ein Wörterbuch kann eine Strichliste sein: Links steht die Antwort, rechts die Zahl der Striche. Für jede neue Antwort schaust du nach, wie viele Striche sie schon hat – get(antwort, 0) liefert 0, wenn sie noch gar nicht auf der Liste steht – und schreibst einen mehr hin. So entsteht die Liste beim Durchlaufen von selbst. Zum Auswerten liest du sie mit items() Zeile für Zeile: Jede Zeile ist ein Paar aus Schlüssel und Wert, das du wie ein Tupel entpackst.',
      workedExample: {
        code: `woerter = ["ja", "nein", "ja", "vielleicht", "ja"]

zaehlung = {}
for wort in woerter:
    zaehlung[wort] = zaehlung.get(wort, 0) + 1

print(zaehlung)
for wort, anzahl in zaehlung.items():
    print(f"{wort}: {anzahl}")
print(sum(zaehlung.values()))`,
        annotations: [
          { line: 3, text: 'Ein leeres Wörterbuch als Strichliste.' },
          {
            line: 5,
            text: 'get(wort, 0) liefert die bisherige Anzahl oder 0 beim ersten Mal. Plus eins, zurück ins Wörterbuch.',
          },
          {
            line: 8,
            text: 'items() liefert Paare aus Schlüssel und Wert, die direkt in der for-Zeile entpackt werden.',
          },
          {
            line: 10,
            text: 'values() liefert nur die Werte. Ihre Summe ist die Zahl aller Antworten.',
          },
        ],
        output: "{'ja': 3, 'nein': 1, 'vielleicht': 1}\nja: 3\nnein: 1\nvielleicht: 1\n5",
        trace: [
          { step: 1, description: 'Erstes "ja".', state: 'zaehlung = {"ja": 1}' },
          { step: 2, description: 'Erstes "nein".', state: 'zaehlung = {"ja": 1, "nein": 1}' },
          { step: 3, description: 'Zweites "ja".', state: 'zaehlung = {"ja": 2, "nein": 1}' },
          {
            step: 4,
            description: 'Nach allen fünf Wörtern.',
            state: 'zaehlung = {"ja": 3, "nein": 1, "vielleicht": 1}',
          },
        ],
      },
      reflectionPrompts: [
        'Warum braucht die Zählzeile get() mit dem Ersatzwert 0 und nicht einfach zaehlung[wort] + 1?',
        'In welcher Reihenfolge erscheinen die Einträge bei items(), und woran liegt das?',
      ],
      commonMistakes: [
        {
          mistake: 'zaehlung[wort] = zaehlung[wort] + 1 beim ersten Vorkommen.',
          why: 'Beim ersten Mal gibt es den Schlüssel noch nicht – das Lesen auf der rechten Seite löst einen KeyError aus.',
          fix: 'zaehlung.get(wort, 0) + 1 verwenden. get() liefert beim ersten Mal 0.',
        },
        {
          mistake: 'for schluessel, wert in woerterbuch: schreiben.',
          why: 'Eine Schleife direkt über ein Wörterbuch liefert nur die Schlüssel. Ein einzelner Schlüssel lässt sich nicht in zwei Namen entpacken.',
          fix: 'items() ergänzen: for schluessel, wert in woerterbuch.items():.',
        },
        {
          mistake: 'Das Wörterbuch innerhalb der Schleife neu anlegen.',
          why: 'Mit zaehlung = {} im Rumpf beginnt die Strichliste in jedem Durchlauf von vorn.',
          fix: 'Das leere Wörterbuch einmal vor der Schleife anlegen, genau wie einen Akkumulator.',
        },
      ],
      estimatedMinutes: 15,
      primaryConceptSlugs: ['woerterbuch-durchlaufen'],
      supportingConceptSlugs: ['akkumulator', 'tupel'],
      prerequisiteConceptSlugs: ['woerterbuch', 'for-schleife', 'akkumulator', 'tupel'],
      exercises: [
        {
          slug: 'e5-items-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Arbeitsstunden',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `stunden = {"Mo": 8, "Di": 6, "Mi": 7}

gesamt = 0
for tag, h in stunden.items():
    gesamt = gesamt + h

print(gesamt)
print(len(stunden))
print(max(stunden.values()))`,
            expectedOutput: '21\n3\n8',
            explanation:
              'items() liefert drei Paare. h ist nacheinander 8, 6 und 7, die Summe 21. len() zählt die Einträge, also 3. max() über die Werte liefert 8.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Werte bekommt h in den drei Durchläufen?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'items() liefert Paare aus Schlüssel und Wert. values() liefert nur die Werte.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['woerterbuch-durchlaufen', 'akkumulator'],
        },
        {
          slug: 'e5-zaehlen-luecken',
          type: 'CODE_COMPLETION',
          title: 'Strichliste',
          prompt:
            "Ergänze die Lücken so, dass gezählt wird, wie oft jede Farbe vorkommt. Die Ausgabe soll lauten:\n\n{'rot': 3, 'blau': 1, 'grün': 1}",
          payload: {
            kind: 'codeCompletion',
            template: `farben = ["rot", "blau", "rot", "grün", "rot"]

anzahl = {}
for farbe in farben:
    anzahl[farbe] = anzahl.{{blank:methode}}(farbe, {{blank:start}}) + 1

print(anzahl)`,
            blanks: [
              {
                id: 'methode',
                accepted: ['get'],
                caseSensitive: true,
                description: 'Methode, die einen Ersatzwert erlaubt',
                wrongHint:
                  'Gesucht ist die Methode, die bei einem fehlenden Schlüssel einen Ersatzwert liefert statt abzubrechen.',
              },
              {
                id: 'start',
                accepted: ['0'],
                caseSensitive: true,
                description: 'Ersatzwert beim ersten Vorkommen',
                wrongHint: 'Wie oft wurde eine Farbe gezählt, bevor sie zum ersten Mal auftaucht?',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was soll beim allerersten "rot" auf der rechten Seite herauskommen?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'get(schluessel, ersatz) liefert beim ersten Mal den Ersatzwert. Plus eins ergibt dann 1.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['woerterbuch-durchlaufen', 'zaehler-variable'],
        },
        {
          slug: 'e5-items-parsons',
          type: 'PARSONS',
          title: 'Werkzeuglager',
          prompt:
            'Ordne die Zeilen so an, dass für jedes Werkzeug entweder die Stückzahl oder „ausverkauft“ erscheint. Achte auf die Einrückung.',
          payload: {
            kind: 'parsons',
            lines: [
              {
                id: 'p1',
                code: 'bestand = {"Hammer": 4, "Zange": 0, "Säge": 2}',
                indent: 0,
                distractor: false,
              },
              {
                id: 'p2',
                code: 'for werkzeug, menge in bestand.items():',
                indent: 0,
                distractor: false,
              },
              { id: 'p3', code: 'if menge == 0:', indent: 1, distractor: false },
              { id: 'p4', code: 'print(f"{werkzeug}: ausverkauft")', indent: 2, distractor: false },
              { id: 'p5', code: 'else:', indent: 1, distractor: false },
              {
                id: 'p6',
                code: 'print(f"{werkzeug}: {menge} Stück")',
                indent: 2,
                distractor: false,
              },
              { id: 'p7', code: 'for werkzeug, menge in bestand:', indent: 0, distractor: true },
            ],
            correctOrder: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'],
            checkIndentation: true,
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Zwei for-Zeilen stehen zur Auswahl. Welche liefert wirklich zwei Werte je Durchlauf?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine Schleife direkt über ein Wörterbuch liefert nur Schlüssel. Paare liefert erst items().',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Wörterbuch, for mit items(), darin if und else auf gleicher Stufe, jeweils eine eingerückte Ausgabe.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['woerterbuch-durchlaufen', 'else-zweig'],
        },
        {
          slug: 'e5-umfrage-schreiben',
          type: 'WRITE_CODE',
          title: 'Wie kommst du zur Arbeit?',
          prompt:
            'In antworten stehen die Antworten einer Umfrage.\n\n1. Zähle in einem Wörterbuch namens zaehlung, wie oft jede Antwort vorkommt.\n2. Gib je Antwort eine Zeile aus, in der Reihenfolge, in der die Antworten zum ersten Mal auftauchen.\n3. Gib danach die häufigste Antwort aus.\n\nBus: 2\nRad: 3\nAuto: 1\nzu Fuß: 1\nHäufigste Antwort: Rad',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'get',
                description: 'Gezählt wird mit einem Ersatzwert.',
                mustMatch: '\\.get\\(|\\bin\\s+zaehlung\\b',
                message:
                  'Zähle mit zaehlung.get(antwort, 0) + 1. Ohne Ersatzwert bricht das Programm beim ersten Vorkommen ab.',
              },
              {
                id: 'items',
                description: 'Die Zählung wird mit items() ausgegeben.',
                mustMatch: '\\.items\\(',
                message: 'Gib die Zählung mit for antwort, anzahl in zaehlung.items(): aus.',
              },
            ],
          },
          starterCode: 'antworten = ["Bus", "Rad", "Auto", "Rad", "Bus", "Rad", "zu Fuß"]\n',
          solution: `antworten = ["Bus", "Rad", "Auto", "Rad", "Bus", "Rad", "zu Fuß"]

zaehlung = {}
for antwort in antworten:
    zaehlung[antwort] = zaehlung.get(antwort, 0) + 1

for antwort, anzahl in zaehlung.items():
    print(f"{antwort}: {anzahl}")

haeufigste = ""
hoechste = 0
for antwort, anzahl in zaehlung.items():
    if anzahl > hoechste:
        haeufigste = antwort
        hoechste = anzahl
print(f"Häufigste Antwort: {haeufigste}")`,
          solutionNotes:
            'Die Zählung entsteht beim Durchlaufen von selbst. Wörterbücher behalten die Reihenfolge, in der Schlüssel zum ersten Mal hinzugefügt wurden – deshalb steht Bus vorn. Für die häufigste Antwort merkt sich die zweite Schleife den bisher höchsten Wert, wie beim Suchen eines Maximums von Hand.',
          publicTests: [
            {
              id: 't1',
              name: 'Zählung und häufigste Antwort',
              expectedStdout: 'Bus: 2\nRad: 3\nAuto: 1\nzu Fuß: 1\nHäufigste Antwort: Rad',
              failureHint:
                'Prüfe, ob jede Antwort genau einmal ausgegeben wird und die häufigste nur am Ende erscheint.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'zaehlung enthält alle Antworten',
              assertion:
                'assert zaehlung == {"Bus": 2, "Rad": 3, "Auto": 1, "zu Fuß": 1}, "zaehlung soll jede Antwort mit ihrer Anzahl enthalten"',
              failureHint: 'Lege die Zählung in einem Wörterbuch namens zaehlung ab.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie sähe die Strichliste nach den ersten drei Antworten aus?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'zaehlung.get(antwort, 0) + 1 zählt. Für die häufigste Antwort merkst du dir beim Durchlaufen den bisher höchsten Wert.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: leeres Wörterbuch, Schleife zum Zählen, Schleife mit items() zum Ausgeben, Schleife mit Merkvariablen für das Maximum, Ausgabe.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Das Zählen sieht so aus:',
              code: 'zaehlung = {}\nfor antwort in antworten:\n    zaehlung[antwort] = zaehlung.get(antwort, 0) + 1',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Nach dem Zählen steht in zaehlung {"Bus": 2, "Rad": 3, "Auto": 1, "zu Fuß": 1}. items() liefert die Paare in dieser Reihenfolge. Für das Maximum beginnt hoechste bei 0. Bus mit 2 ist größer – gemerkt. Rad mit 3 ist größer – gemerkt. Auto und zu Fuß sind kleiner. Am Ende steht in haeufigste "Rad".',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['woerterbuch-durchlaufen', 'akkumulator', 'if-bedingung'],
        },
        {
          slug: 'e5-woerter-transfer',
          type: 'TRANSFER',
          title: 'Übertragen: Doppelte Wörter',
          prompt:
            'In einem Text sollen Wörter gefunden werden, die mehrfach vorkommen.\n\nZerlege satz mit split() in Wörter, zähle sie und gib nur die Wörter aus, die mehr als einmal vorkommen:\n\nder: 3\nund: 2',
          transferContext:
            'Dieselbe Strichliste wie bei der Umfrage. Neu ist, dass die Liste erst aus einem Text entsteht und nur ein Teil der Zählung ausgegeben wird.',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'split',
                description: 'Der Text wird mit split() zerlegt.',
                mustMatch: '\\.split\\(',
                message: 'Zerlege den Text mit satz.split() in eine Liste von Wörtern.',
              },
              {
                id: 'items',
                description: 'Die Zählung wird mit items() durchlaufen.',
                mustMatch: '\\.items\\(',
                message:
                  'Durchlaufe die Zählung mit items() und gib nur Einträge mit mehr als 1 aus.',
              },
            ],
          },
          starterCode: 'satz = "der hund und der ball und der garten"\n',
          solution: `satz = "der hund und der ball und der garten"

zaehlung = {}
for wort in satz.split():
    zaehlung[wort] = zaehlung.get(wort, 0) + 1

for wort, anzahl in zaehlung.items():
    if anzahl > 1:
        print(f"{wort}: {anzahl}")`,
          solutionNotes:
            'split() ohne Angabe trennt an Leerzeichen und liefert eine Liste. Gezählt wird wie bisher; die Bedingung beim Ausgeben filtert die Einzelgänger heraus.',
          publicTests: [
            {
              id: 't1',
              name: 'Nur mehrfach vorkommende Wörter',
              expectedStdout: 'der: 3\nund: 2',
              failureHint: 'Gib nur Wörter mit einer Anzahl größer als 1 aus.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'Die Zählung ist vollständig',
              assertion:
                'assert zaehlung == {"der": 3, "hund": 1, "und": 2, "ball": 1, "garten": 1}, "zaehlung soll alle Wörter enthalten"',
              failureHint:
                'Zähle alle Wörter in einem Wörterbuch namens zaehlung und filtere erst beim Ausgeben.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Woher bekommst du aus einem Text eine Liste von Wörtern?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'satz.split() liefert eine Liste. Gezählt wird mit get(wort, 0) + 1, ausgegeben mit einer Bedingung.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: leeres Wörterbuch, Schleife über satz.split() zum Zählen, Schleife über items() mit if anzahl > 1.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Ausgabe-Schleife:',
              code: 'for wort, anzahl in zaehlung.items():\n    if anzahl > 1:',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'split() liefert acht Wörter. Nach dem Zählen hat "der" 3 Striche, "und" 2, alle anderen 1. Die zweite Schleife lässt durch die Bedingung nur "der" und "und" durch – in der Reihenfolge, in der sie zum ersten Mal vorkamen.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['woerterbuch-durchlaufen', 'string'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'listen-von-datensaetzen',
      title: 'Listen von Datensätzen',
      learningObjectives: [
        'Du kannst eine Liste von Wörterbüchern als Tabelle lesen, in der jedes Wörterbuch eine Zeile ist.',
        'Du kannst mit zwei Zugriffen hintereinander wie liste[0]["name"] auf einen einzelnen Wert zugreifen.',
        'Du kannst Datensätze nach einer Bedingung filtern, Werte aufsummieren und nach einem Merkmal gruppieren.',
      ],
      everydayProblem:
        'Aus dem Bestellsystem kommen Bestellungen mit Kunde, Betrag und dem Vermerk, ob schon bezahlt wurde. Die Buchhaltung will wissen, welche Bestellungen offen sind und wie viel Geld insgesamt aussteht. Die Daten stehen nicht in einer Liste von Zahlen, sondern in Datensätzen mit mehreren Feldern.',
      mentalModel:
        'Eine Liste von Wörterbüchern ist eine Tabelle: Die Liste ist der Stapel der Zeilen, jedes Wörterbuch eine Zeile, die Schlüssel sind die Spaltenüberschriften. bestellungen[1] holt die zweite Zeile, bestellungen[1]["betrag"] daraus die Spalte „betrag“. Eine Schleife über die Liste liest Zeile für Zeile. Genau so werden später Tabellen in SQL ausgewertet: filtern, summieren, gruppieren.',
      workedExample: {
        code: `bestellungen = [
    {"kunde": "Meyer", "betrag": 120.0, "bezahlt": True},
    {"kunde": "Öztürk", "betrag": 75.5, "bezahlt": False},
    {"kunde": "Schulz", "betrag": 210.0, "bezahlt": False},
]

offen = 0
for b in bestellungen:
    if not b["bezahlt"]:
        print(f"Offen: {b['kunde']} mit {b['betrag']:.2f} Euro")
        offen = offen + b["betrag"]

print(f"Summe offen: {offen:.2f} Euro")`,
        annotations: [
          {
            line: 1,
            text: 'Eine Liste mit drei Wörterbüchern. Alle haben dieselben Schlüssel – wie Zeilen einer Tabelle mit denselben Spalten.',
          },
          { line: 8, text: 'b ist in jedem Durchlauf ein ganzes Wörterbuch, also eine Zeile.' },
          {
            line: 9,
            text: 'not kehrt den Wahrheitswert um: Die Bedingung trifft auf unbezahlte Bestellungen zu.',
          },
          {
            line: 10,
            text: 'Im f-String stehen die Schlüssel in einfachen Anführungszeichen, weil der f-String selbst doppelte verwendet.',
          },
        ],
        output:
          'Offen: Öztürk mit 75.50 Euro\nOffen: Schulz mit 210.00 Euro\nSumme offen: 285.50 Euro',
        trace: [
          { step: 1, description: 'Meyer ist bezahlt.', state: 'Bedingung False, offen = 0' },
          { step: 2, description: 'Öztürk ist offen.', state: 'Ausgabe, offen = 75.5' },
          { step: 3, description: 'Schulz ist offen.', state: 'Ausgabe, offen = 285.5' },
        ],
      },
      reflectionPrompts: [
        'Welche Daten aus deinem Arbeitsalltag ließen sich als Liste von Datensätzen aufschreiben, und welche Felder hätten sie?',
        'Was ist der Vorteil gegenüber drei getrennten Listen für Kunde, Betrag und bezahlt?',
      ],
      commonMistakes: [
        {
          mistake: 'Die Reihenfolge der Zugriffe vertauschen, etwa kunden["ort"][0].',
          why: 'Die äußere Sammlung ist eine Liste und braucht zuerst eine Position. Erst das Ergebnis ist ein Wörterbuch.',
          fix: 'Von außen nach innen lesen: erst die Zeile mit [position], dann die Spalte mit ["schluessel"].',
        },
        {
          mistake: 'Einen Schlüssel anders schreiben als in den Daten, etwa "Preis" statt "preis".',
          why: 'Schlüssel werden exakt verglichen. Python meldet einen KeyError mit dem falschen Schlüssel.',
          fix: 'Den Schlüssel aus den Daten kopieren statt ihn neu zu tippen.',
        },
        {
          mistake:
            'Im f-String dieselben Anführungszeichen für den Schlüssel verwenden wie für den f-String.',
          why: 'In älteren Python-Versionen beendet das den f-String vorzeitig und führt zu einem SyntaxError.',
          fix: 'Im f-String für Schlüssel die jeweils anderen Anführungszeichen verwenden: f"{b[\'kunde\']}".',
        },
      ],
      estimatedMinutes: 16,
      primaryConceptSlugs: ['datensaetze'],
      supportingConceptSlugs: ['woerterbuch', 'akkumulator'],
      prerequisiteConceptSlugs: [
        'woerterbuch',
        'woerterbuch-durchlaufen',
        'listen-auswerten',
        'logische-operatoren',
      ],
      exercises: [
        {
          slug: 'e5-datensatz-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Wer ist wer?',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `team = [
    {"name": "Ada", "rolle": "Admin"},
    {"name": "Ben", "rolle": "Lernend"},
]

print(team[1]["name"])
print(len(team))
print(team[0]["rolle"] == "Admin")`,
            expectedOutput: 'Ben\n2\nTrue',
            explanation:
              'team[1] ist die zweite Zeile, ihr "name" ist "Ben". len() zählt die Zeilen der Liste, nicht die Schlüssel: 2. team[0]["rolle"] ist "Admin", der Vergleich ergibt True.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Lies jeden Zugriff von links nach rechts: erst die Zeile, dann die Spalte.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'team ist eine Liste. len() zählt ihre Elemente, also die Datensätze.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['datensaetze', 'listenindex'],
        },
        {
          slug: 'e5-datensatz-zugriff',
          type: 'MULTIPLE_CHOICE',
          title: 'Den Ort finden',
          prompt:
            'kunden = [{"name": "Meyer", "ort": "Ulm"}, {"name": "Schulz", "ort": "Kiel"}]\n\nWelche Ausdrücke liefern "Ulm"? Wähle alle richtigen.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'a',
                text: 'kunden[0]["ort"]',
                feedback: 'Richtig. Erst die erste Zeile, dann die Spalte "ort".',
              },
              {
                id: 'b',
                text: 'kunden["ort"][0]',
                feedback:
                  'Nein. kunden ist eine Liste, ihre Elemente erreicht man über Positionen. Ein Text als Index führt zu einem TypeError.',
              },
              {
                id: 'c',
                text: 'kunden[0].get("ort")',
                feedback:
                  'Richtig. get() funktioniert auf dem Wörterbuch der ersten Zeile genauso.',
              },
              {
                id: 'd',
                text: 'kunden[-2]["ort"]',
                feedback:
                  'Richtig. Bei zwei Zeilen ist -2 dieselbe Zeile wie 0 – vom Ende her gezählt.',
              },
            ],
            correctOptionIds: ['a', 'c', 'd'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was ist kunden selbst: eine Liste oder ein Wörterbuch? Und was ist kunden[0]?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Listen brauchen eine Position, Wörterbücher einen Schlüssel. Negative Positionen zählen vom Ende.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['datensaetze', 'listenindex'],
        },
        {
          slug: 'e5-datensatz-fehler',
          type: 'FIND_ERROR',
          title: 'Großgeschrieben',
          prompt:
            'Das Programm soll die Preise addieren, bricht aber ab. Markiere die Zeile, die den Fehler verursacht.',
          payload: {
            kind: 'findError',
            codeLines: [
              'produkte = [{"name": "Tee", "preis": 3.2}, {"name": "Kaffee", "preis": 4.5}]',
              'summe = 0',
              'for produkt in produkte:',
              '    summe = summe + produkt["Preis"]',
              'print(summe)',
            ],
            faultyLineNumbers: [4],
            explanation:
              'In den Daten heißt der Schlüssel "preis" mit kleinem p. Zeile 4 fragt nach "Preis" – diesen Schlüssel gibt es nicht, Python meldet einen KeyError. Richtig wäre produkt["preis"].',
            traceback:
              'Traceback (most recent call last):\n  File "<exec>", line 4, in <module>\nKeyError: \'Preis\'',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Vergleiche den Schlüssel in Zeile 4 Zeichen für Zeichen mit denen in Zeile 1.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Schlüssel werden exakt verglichen. Groß- und Kleinschreibung machen einen Unterschied.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['datensaetze', 'fehlermeldung'],
        },
        {
          slug: 'e5-mitarbeitende-schreiben',
          type: 'WRITE_CODE',
          title: 'Stundenübersicht',
          prompt:
            'mitarbeitende ist eine Liste von Datensätzen mit Name, Abteilung und Wochenstunden.\n\n1. Gib für jede Person aus dem Vertrieb eine Zeile aus.\n2. Summiere ihre Stunden in einer Variable stunden_vertrieb.\n3. Finde die Person mit den meisten Stunden.\n\nDie Ausgabe lautet:\n\nIm Vertrieb: Ada\nIm Vertrieb: Cem\nStunden im Vertrieb: 58\nMeiste Stunden: Ben (40)',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'feld',
                description: 'Auf die Felder wird über Schlüssel zugegriffen.',
                mustMatch: '\\[\\s*"abteilung"\\s*\\]|\\[\\s*\'abteilung\'\\s*\\]',
                message:
                  'Prüfe die Abteilung über den Schlüssel, etwa person["abteilung"] == "Vertrieb".',
              },
            ],
          },
          starterCode: `mitarbeitende = [
    {"name": "Ada", "abteilung": "Vertrieb", "stunden": 38},
    {"name": "Ben", "abteilung": "Technik", "stunden": 40},
    {"name": "Cem", "abteilung": "Vertrieb", "stunden": 20},
    {"name": "Dana", "abteilung": "Technik", "stunden": 30},
]
`,
          solution: `mitarbeitende = [
    {"name": "Ada", "abteilung": "Vertrieb", "stunden": 38},
    {"name": "Ben", "abteilung": "Technik", "stunden": 40},
    {"name": "Cem", "abteilung": "Vertrieb", "stunden": 20},
    {"name": "Dana", "abteilung": "Technik", "stunden": 30},
]

stunden_vertrieb = 0
meiste = mitarbeitende[0]
for person in mitarbeitende:
    if person["abteilung"] == "Vertrieb":
        print(f"Im Vertrieb: {person['name']}")
        stunden_vertrieb = stunden_vertrieb + person["stunden"]
    if person["stunden"] > meiste["stunden"]:
        meiste = person

print(f"Stunden im Vertrieb: {stunden_vertrieb}")
print(f"Meiste Stunden: {meiste['name']} ({meiste['stunden']})")`,
          solutionNotes:
            'Eine einzige Schleife beantwortet alle drei Fragen. Für das Maximum merkt sich meiste nicht nur eine Zahl, sondern den ganzen Datensatz – so sind Name und Stunden am Ende beide greifbar.',
          publicTests: [
            {
              id: 't1',
              name: 'Vertrieb, Summe und meiste Stunden',
              expectedStdout:
                'Im Vertrieb: Ada\nIm Vertrieb: Cem\nStunden im Vertrieb: 58\nMeiste Stunden: Ben (40)',
              failureHint:
                'Die beiden Abschlusszeilen stehen nach der Schleife. Prüfe die Klammern um die Stundenzahl in der letzten Zeile.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'stunden_vertrieb stimmt',
              assertion:
                'assert stunden_vertrieb == 58, "stunden_vertrieb soll die Summe des Vertriebs enthalten"',
              failureHint:
                'Summiere die Stunden des Vertriebs in einer Variable namens stunden_vertrieb.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche der drei Fragen betreffen nur den Vertrieb, welche alle Personen?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'person["abteilung"] liest ein Feld. Für ein Maximum merkst du dir den bisher besten Datensatz.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: Summe auf 0, meiste auf die erste Person, Schleife mit zwei getrennten if-Abfragen, danach zwei Ausgaben.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Schleife beginnt so:',
              code: 'for person in mitarbeitende:\n    if person["abteilung"] == "Vertrieb":',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Ada und Cem sind im Vertrieb: Beide werden ausgegeben, ihre Stunden ergeben 38 + 20 = 58. Unabhängig davon vergleicht das zweite if jede Person mit dem bisherigen Spitzenwert. meiste startet bei Ada (38), wird bei Ben (40) ersetzt und bleibt danach, weil niemand mehr als 40 hat.',
            },
          ],
          difficulty: 4,
          scaffoldLevel: 5,
          conceptSlugs: ['datensaetze', 'akkumulator', 'if-bedingung'],
        },
        {
          slug: 'e5-gruppieren-transfer',
          type: 'TRANSFER',
          title: 'Übertragen: Stunden je Abteilung',
          prompt:
            'Für die Personalplanung werden die Stunden je Abteilung gebraucht. Lege ein Wörterbuch stunden_je_abteilung an, in dem zu jeder Abteilung die Summe ihrer Stunden steht, und gib es zeilenweise aus:\n\nVertrieb: 58 Stunden\nTechnik: 70 Stunden\n\nDie Abteilungen sollen nicht fest eingetragen sein – kommt eine neue hinzu, muss sie von selbst erscheinen.',
          transferContext:
            'Die Strichliste aus der vorigen Lektion, nur dass statt einer 1 die Stunden hinzukommen. In SQL heißt dieselbe Idee GROUP BY.',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'ersatzwert',
                description: 'Es wird mit einem Ersatzwert aufsummiert.',
                mustMatch: '\\.get\\(|\\bin\\s+stunden_je_abteilung\\b',
                message:
                  'Summiere mit stunden_je_abteilung.get(abteilung, 0) + person["stunden"], damit neue Abteilungen von selbst entstehen.',
              },
              {
                id: 'nicht-fest',
                description: 'Die Abteilungen sind nicht fest eingetragen.',
                mustNotMatch: '\\{\\s*"Vertrieb"\\s*:',
                message:
                  'Trage die Abteilungen nicht von Hand ein. Das Wörterbuch soll beim Durchlaufen entstehen.',
              },
            ],
          },
          starterCode: `mitarbeitende = [
    {"name": "Ada", "abteilung": "Vertrieb", "stunden": 38},
    {"name": "Ben", "abteilung": "Technik", "stunden": 40},
    {"name": "Cem", "abteilung": "Vertrieb", "stunden": 20},
    {"name": "Dana", "abteilung": "Technik", "stunden": 30},
]
`,
          solution: `mitarbeitende = [
    {"name": "Ada", "abteilung": "Vertrieb", "stunden": 38},
    {"name": "Ben", "abteilung": "Technik", "stunden": 40},
    {"name": "Cem", "abteilung": "Vertrieb", "stunden": 20},
    {"name": "Dana", "abteilung": "Technik", "stunden": 30},
]

stunden_je_abteilung = {}
for person in mitarbeitende:
    abteilung = person["abteilung"]
    stunden_je_abteilung[abteilung] = stunden_je_abteilung.get(abteilung, 0) + person["stunden"]

for abteilung, stunden in stunden_je_abteilung.items():
    print(f"{abteilung}: {stunden} Stunden")`,
          solutionNotes:
            'Wie beim Zählen entsteht das Wörterbuch beim Durchlaufen. Der Unterschied: Statt 1 kommt person["stunden"] hinzu. Genau diese Gruppierung übernimmt in SQL eine Abfrage mit GROUP BY und SUM().',
          publicTests: [
            {
              id: 't1',
              name: 'Beide Abteilungen mit ihrer Summe',
              expectedStdout: 'Vertrieb: 58 Stunden\nTechnik: 70 Stunden',
              failureHint:
                'Jede Abteilung soll genau einmal erscheinen, mit der Summe ihrer Stunden.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'stunden_je_abteilung stimmt',
              assertion:
                'assert stunden_je_abteilung == {"Vertrieb": 58, "Technik": 70}, "stunden_je_abteilung soll die Summen je Abteilung enthalten"',
              failureHint: 'Lege die Summen in einem Wörterbuch namens stunden_je_abteilung ab.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was steht nach der ersten Person im Wörterbuch, was nach der zweiten?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Wie beim Zählen: get(abteilung, 0) liefert die bisherige Summe oder 0. Dazu kommen die Stunden der Person.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: leeres Wörterbuch, Schleife über die Personen mit einer Zeile zum Aufsummieren, dann Schleife mit items() zum Ausgeben.',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die Zeile zum Aufsummieren:',
              code: 'stunden_je_abteilung[abteilung] = stunden_je_abteilung.get(abteilung, 0) + person["stunden"]',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'Nach Ada steht {"Vertrieb": 38} im Wörterbuch, nach Ben kommt "Technik": 40 hinzu. Cem erhöht den Vertrieb auf 58, Dana die Technik auf 70. items() liefert die Abteilungen in der Reihenfolge ihres ersten Auftretens.',
            },
          ],
          difficulty: 4,
          scaffoldLevel: 5,
          conceptSlugs: ['datensaetze', 'woerterbuch-durchlaufen'],
        },
      ],
    },

    // ---------------------------------------------------------------------
    {
      slug: 'mengen',
      title: 'Mengen',
      learningObjectives: [
        'Du kannst mit set() Doppelungen aus einer Liste entfernen und mit len() zählen, wie viele verschiedene Werte es gibt.',
        'Du kannst mit &, | und - Schnittmenge, Vereinigung und Differenz zweier Mengen bilden.',
        'Du weißt, dass Mengen keine feste Reihenfolge haben, und kannst sie für eine verlässliche Ausgabe mit sorted() ordnen.',
      ],
      everydayProblem:
        'Für einen Newsletter haben sich manche Leute zweimal angemeldet, andere haben sich wieder abgemeldet. Verschickt werden soll an jede Adresse genau einmal, an Abgemeldete gar nicht. Mit Listen müsstest du mühsam Doppelte suchen und Abgemeldete einzeln streichen.',
      mentalModel:
        'Eine Menge ist eine Gästeliste an der Tür: Jeder Name steht höchstens einmal darauf, und es zählt nur, ob jemand dabei ist – nicht, an welcher Stelle. Deshalb hat eine Menge keinen Index und keine feste Reihenfolge. Zwei Gästelisten lassen sich vergleichen: & sind die, die auf beiden stehen, | alle zusammen, - die auf der ersten, aber nicht auf der zweiten. Wer die Gäste geordnet ausgeben will, sortiert sie vorher mit sorted() in eine Liste.',
      workedExample: {
        code: `besucher_mo = {"Ada", "Ben", "Cem"}
besucher_di = {"Ben", "Dana"}

print(len(besucher_mo | besucher_di))
print(sorted(besucher_mo & besucher_di))
print(sorted(besucher_mo - besucher_di))

teilnahmen = ["Ada", "Ben", "Ada", "Cem", "Ben"]
print(len(set(teilnahmen)))`,
        annotations: [
          {
            line: 1,
            text: 'Geschweifte Klammern ohne Doppelpunkte: eine Menge, kein Wörterbuch.',
          },
          { line: 4, text: '| vereinigt beide Mengen. Ben zählt dabei nur einmal.' },
          {
            line: 5,
            text: '& liefert die Namen auf beiden Listen. sorted() macht daraus eine geordnete Liste für die Ausgabe.',
          },
          { line: 6, text: '- liefert die Namen vom Montag, die am Dienstag nicht da waren.' },
          {
            line: 9,
            text: 'set() entfernt die Doppelungen aus der Liste. Übrig bleiben drei Namen.',
          },
        ],
        output: "4\n['Ben']\n['Ada', 'Cem']\n3",
        trace: [
          { step: 1, description: 'Vereinigung.', state: 'Ada, Ben, Cem, Dana → 4' },
          { step: 2, description: 'Schnittmenge.', state: 'Ben' },
          { step: 3, description: 'Differenz.', state: 'Ada, Cem' },
          { step: 4, description: 'Doppelungen entfernt.', state: 'Ada, Ben, Cem → 3' },
        ],
      },
      reflectionPrompts: [
        'Wann ist es ein Vorteil, dass eine Menge keine Reihenfolge kennt, und wann ein Nachteil?',
        'Welche Frage aus deinem Alltag ließe sich mit einer Schnittmenge beantworten?',
      ],
      commonMistakes: [
        {
          mistake: 'Eine leere Menge mit {} anlegen.',
          why: '{} ist ein leeres Wörterbuch. Danach scheitert etwa add() mit einem AttributeError.',
          fix: 'Eine leere Menge immer mit set() anlegen.',
        },
        {
          mistake: 'Eine Menge direkt ausgeben und eine bestimmte Reihenfolge erwarten.',
          why: 'Mengen haben keine feste Reihenfolge. Die Ausgabe kann von Lauf zu Lauf anders aussehen.',
          fix: 'Für die Ausgabe sorted(menge) verwenden.',
        },
        {
          mistake: 'Mit menge[0] auf ein Element zugreifen.',
          why: 'Eine Menge hat keine Positionen. Python meldet einen TypeError.',
          fix: 'Mit in prüfen, ob ein Wert dabei ist, oder die Menge mit sorted() in eine Liste umwandeln.',
        },
      ],
      estimatedMinutes: 13,
      primaryConceptSlugs: ['menge'],
      supportingConceptSlugs: ['sortieren', 'listen-auswerten'],
      prerequisiteConceptSlugs: ['liste', 'listen-auswerten', 'sortieren', 'woerterbuch'],
      exercises: [
        {
          slug: 'e5-menge-vorhersage',
          type: 'PREDICT_OUTPUT',
          title: 'Wie viele verschiedene?',
          prompt: 'Welche Ausgabe entsteht?',
          payload: {
            kind: 'predictOutput',
            code: `zahlen = [3, 1, 3, 2, 1]
eindeutig = set(zahlen)

print(len(eindeutig))
print(sorted(eindeutig))
eindeutig.add(2)
print(len(eindeutig))`,
            expectedOutput: '3\n[1, 2, 3]\n3',
            explanation:
              'set() entfernt die doppelte 3 und die doppelte 1, übrig sind 1, 2 und 3. sorted() liefert sie geordnet als Liste. add(2) fügt nichts hinzu, weil die 2 schon dabei ist – die Anzahl bleibt 3.',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Zahlen kommen in der Liste überhaupt vor, jede nur einmal gezählt?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine Menge enthält jeden Wert höchstens einmal. Ein bereits vorhandener Wert wird bei add() nicht noch einmal aufgenommen.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['menge'],
        },
        {
          slug: 'e5-menge-leer',
          type: 'SINGLE_CHOICE',
          title: 'Eine leere Menge',
          prompt:
            'Du willst während eines Durchlaufs mit add() alle verschiedenen Orte sammeln. Womit legst du die leere Sammlung vorher an?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: 'orte = {}',
                feedback:
                  'Das ist ein leeres Wörterbuch. Wörterbücher kennen kein add() – Python meldet einen AttributeError.',
              },
              {
                id: 'b',
                text: 'orte = set()',
                feedback: 'Genau. Eine leere Menge entsteht nur mit set().',
              },
              {
                id: 'c',
                text: 'orte = []',
                feedback:
                  'Das ist eine leere Liste. Sie hat append(), aber kein add() – und sie würde Doppelungen behalten.',
              },
              {
                id: 'd',
                text: 'orte = {""}',
                feedback:
                  'Das ist eine Menge, aber nicht leer: Sie enthält bereits einen leeren Text.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Geschweifte Klammern werden für zwei verschiedene Sammlungen verwendet. Welche entsteht, wenn sie leer sind?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Leere geschweifte Klammern sind ein Wörterbuch. Für eine leere Menge gibt es eine eigene Funktion.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['menge', 'woerterbuch'],
        },
        {
          slug: 'e5-menge-operationen',
          type: 'MULTIPLE_CHOICE',
          title: 'Zwei Kurse vergleichen',
          prompt:
            'kurs_a = {"Ada", "Ben", "Cem"}\nkurs_b = {"Ben", "Dana"}\n\nWelche Aussagen treffen zu? Wähle alle richtigen.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'a',
                text: 'kurs_a & kurs_b enthält nur "Ben".',
                feedback: 'Richtig. Nur Ben steht in beiden Kursen.',
              },
              {
                id: 'b',
                text: 'kurs_a | kurs_b hat vier Elemente.',
                feedback: 'Richtig. Ada, Ben, Cem und Dana – Ben zählt nur einmal.',
              },
              {
                id: 'c',
                text: 'kurs_a - kurs_b enthält "Dana".',
                feedback:
                  'Nein. - liefert, was in kurs_a, aber nicht in kurs_b steht: Ada und Cem. Dana ist gar nicht in kurs_a.',
              },
              {
                id: 'd',
                text: '"Dana" in kurs_a ergibt False.',
                feedback: 'Richtig. Dana ist nur in kurs_b angemeldet.',
              },
            ],
            correctOptionIds: ['a', 'b', 'd'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Zeichne zwei Kreise, die sich überlappen, und trage die Namen ein.',
            },
            {
              level: 2,
              kind: 'concept',
              text: '& ist die Überlappung, | sind beide Kreise zusammen, - ist der erste Kreis ohne die Überlappung.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['menge'],
        },
        {
          slug: 'e5-newsletter-schreiben',
          type: 'WRITE_CODE',
          title: 'Newsletter-Verteiler',
          prompt:
            'In anmeldungen stehen alle Anmeldungen, manche doppelt. In abmeldungen stehen Adressen, die keinen Newsletter mehr wollen.\n\n1. Lege eine Menge versand mit allen angemeldeten Adressen ohne Doppelungen und ohne die Abgemeldeten an.\n2. Gib die Anzahl und danach jede Adresse in alphabetischer Reihenfolge aus:\n\n2 Adressen erhalten den Newsletter\nada@example.org\ncem@example.org',
          payload: {
            kind: 'code',
            sourceChecks: [
              {
                id: 'set',
                description: 'Doppelungen werden mit einer Menge entfernt.',
                mustMatch: 'set\\(',
                message: 'Entferne die Doppelungen mit set(anmeldungen).',
              },
              {
                id: 'differenz',
                description: 'Die Abgemeldeten werden mit einer Differenz entfernt.',
                mustMatch: '-\\s*abmeldungen',
                message: 'Entferne die Abgemeldeten mit einer Differenz: … - abmeldungen.',
              },
              {
                id: 'sortiert',
                description: 'Die Ausgabe ist sortiert.',
                mustMatch: 'sorted\\(',
                message: 'Mengen haben keine feste Reihenfolge. Gib sie mit sorted() geordnet aus.',
              },
            ],
          },
          starterCode:
            'anmeldungen = ["ada@example.org", "ben@example.org", "ada@example.org", "cem@example.org"]\nabmeldungen = {"ben@example.org"}\n',
          solution: `anmeldungen = ["ada@example.org", "ben@example.org", "ada@example.org", "cem@example.org"]
abmeldungen = {"ben@example.org"}

versand = set(anmeldungen) - abmeldungen

print(f"{len(versand)} Adressen erhalten den Newsletter")
for adresse in sorted(versand):
    print(adresse)`,
          solutionNotes:
            'set(anmeldungen) entfernt die doppelte Anmeldung von Ada. Die Differenz mit abmeldungen streicht Ben. Weil Mengen keine Reihenfolge haben, sorgt sorted() für eine Ausgabe, die bei jedem Lauf gleich aussieht.',
          publicTests: [
            {
              id: 't1',
              name: 'Anzahl und Adressen in alphabetischer Reihenfolge',
              expectedStdout:
                '2 Adressen erhalten den Newsletter\nada@example.org\ncem@example.org',
              failureHint:
                'Prüfe, ob Ada nur einmal vorkommt, Ben fehlt und die Adressen sortiert ausgegeben werden.',
            },
          ],
          hiddenTests: [
            {
              id: 't2',
              name: 'versand ist eine Menge mit den richtigen Adressen',
              assertion:
                'assert versand == {"ada@example.org", "cem@example.org"}, "versand soll genau die beiden verbleibenden Adressen enthalten"',
              failureHint: 'Lege das Ergebnis in einer Menge namens versand ab.',
            },
          ],
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Zwei Schritte: Doppelungen loswerden und Abgemeldete herausnehmen. Welche Mengenoperation passt zum zweiten?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'set() entfernt Doppelungen, - bildet die Differenz, sorted() ordnet für die Ausgabe.',
            },
            {
              level: 3,
              kind: 'structure',
              text: 'Struktur: versand in einer Zeile aus set() und Differenz bilden, Anzahl ausgeben, dann Schleife über sorted(versand).',
            },
            {
              level: 4,
              kind: 'partial',
              text: 'Die erste Zeile:',
              code: 'versand = set(anmeldungen) - abmeldungen',
            },
            {
              level: 5,
              kind: 'explanation',
              text: 'set(anmeldungen) ergibt drei Adressen: Ada, Ben und Cem. Minus abmeldungen bleiben Ada und Cem, also 2. sorted(versand) liefert ["ada@example.org", "cem@example.org"], die Schleife gibt beide in dieser Reihenfolge aus.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['menge', 'sortieren', 'f-string'],
        },
      ],
    },
  ],
};
