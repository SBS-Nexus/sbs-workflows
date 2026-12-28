import type { AuftragsEntwurf } from '@/domain/auftraege/auftrag';

export const anfahrtSkript: AuftragsEntwurf = {
  slug: 'anfahrt-skript',
  titel: 'Die Anfahrt stimmt nicht mehr',
  von: 'denk',
  kurz: 'Ein kleines Skript rechnet falsch. Ändere es so, dass alle der Änderung trauen.',
  lage: 'Paul Denk braucht das Skript, das die Kosten der Anfahrt ausrechnet.',
  nachricht:
    'Unser Skript rechnet für jede Anfahrt 35 Euro aus. Seit wir weiter fahren, passt das nicht mehr. Bis 20 Kilometer bleibt es bei 35 Euro, jeder Kilometer darüber kostet 1,20 Euro. Ändere das bitte mit dem Assistenten, und zwar so, dass die anderen es prüfen können.',
  minuten: 20,
  ergebnis: {
    titel: 'Das neue Skript für die Anfahrt',
    text: 'Paul Denk rechnet ab heute richtig ab, und jeder Schritt dahin ist nachvollziehbar.',
  },
  ziele: [
    {
      slug: 'datei-finden',
      ziel: 'Das alte Skript finden und lesen',
      lektion: 'terminal-grundlagen',
      aufgabe: {
        slug: 'auf-anfahrt-datei-finden',
        title: 'Wo liegt das Skript?',
        prompt: 'Sieh dir im Terminal an, was das Skript heute tut. Drei Befehle reichen.',
        payload: {
          kind: 'terminalSimulation',
          goalDescription:
            'Wechsle in den Ordner „werkstatt“. Sieh nach, was darin liegt. Zeig dann den Inhalt von anfahrt.py an.',
          startingDirectory: '/home/lernperson',
          fileSystem: {
            '/home/lernperson': null,
            '/home/lernperson/werkstatt': null,
            '/home/lernperson/werkstatt/anfahrt.py': 'def anfahrt(km):\n    return 35',
            '/home/lernperson/werkstatt/liesmich.txt': 'Skripte für das Büro',
            '/home/lernperson/fotos': null,
          },
          allowedCommands: ['pwd', 'ls', 'cd', 'cat'],
          dangerousCommands: [],
          expectedCommands: ['cd werkstatt', 'ls', 'cat anfahrt.py'],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Was musst du zuerst tun, damit das Terminal den richtigen Ordner meint?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'cd wechselt in einen Ordner, ls zeigt den Inhalt, cat zeigt eine Datei.',
          },
        ],
        conceptSlugs: ['terminal-grundbegriffe'],
      },
      stueck: {
        titel: 'Der Ausgangspunkt',
        text: 'In werkstatt/anfahrt.py steht eine einzige Regel: Jede Fahrt kostet 35 Euro.',
      },
    },
    {
      slug: 'tests-festlegen',
      ziel: 'Vorher festlegen, welche Ergebnisse richtig sind',
      lektion: 'tests-als-abnahme',
      aufgabe: {
        slug: 'auf-anfahrt-tests-festlegen',
        title: 'Erst die Ergebnisse, dann der Code',
        prompt:
          'Bis 20 Kilometer kostet die Anfahrt 35 Euro. Jeder Kilometer darüber kostet 1,20 Euro. Welche Ergebnisse erwarten die drei Tests?',
        payload: {
          kind: 'fillIn',
          template:
            'Für 20 Kilometer erwartet der Test {{blank:grenze}} Euro. Für 21 Kilometer erwartet er {{blank:dahinter}} Euro. Für 30 Kilometer erwartet er {{blank:weit}} Euro.',
          blanks: [
            {
              id: 'grenze',
              accepted: ['35', '35,00', '35.00'],
              description: 'Preis für genau 20 Kilometer',
              wrongHint: 'Bis 20 Kilometer gilt noch der feste Preis. 20 gehört dazu.',
            },
            {
              id: 'dahinter',
              accepted: ['36,20', '36,2', '36.20', '36.2'],
              description: 'Preis für 21 Kilometer',
              wrongHint: 'Nur ein Kilometer liegt über der Grenze. Er kostet 1,20 Euro.',
            },
            {
              id: 'weit',
              accepted: ['47', '47,00', '47.00'],
              description: 'Preis für 30 Kilometer',
              wrongHint: 'Zehn Kilometer liegen über der Grenze: 10 mal 1,20 Euro kommen dazu.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Wie viele Kilometer liegen jeweils über der Grenze?',
          },
          {
            level: 2,
            kind: 'structure',
            text: 'Rechne 35 Euro plus 1,20 Euro für jeden Kilometer über 20.',
          },
        ],
        conceptSlugs: ['test-als-abnahme'],
      },
      stueck: {
        titel: 'Drei Tests',
        text: '20 Kilometer ergeben 35 Euro, 21 ergeben 36,20 Euro, 30 ergeben 47 Euro. Die Werte stammen aus der Regel, nicht aus dem Code.',
      },
    },
    {
      slug: 'diff-lesen',
      ziel: 'Den Vorschlag des Assistenten lesen, bevor er zählt',
      lektion: 'diff-und-verlauf',
      aufgabe: {
        slug: 'auf-anfahrt-diff-lesen',
        title: 'Was rechnet die neue Fassung?',
        prompt:
          'Der Assistent hat die Funktion geändert. Lies den Diff und rechne mit 30 Kilometern nach.',
        payload: {
          kind: 'interpretation',
          ansicht: {
            art: 'diff',
            pfad: 'werkstatt/anfahrt.py',
            zeilen: [
              { marke: 'kontext', text: 'def anfahrt(km):' },
              { marke: 'weg', text: '    return 35' },
              { marke: 'hinzu', text: '    if km <= 20:' },
              { marke: 'hinzu', text: '        return 35' },
              { marke: 'hinzu', text: '    return 35 + km * 1.20' },
            ],
          },
          frage: 'Was kostet eine Fahrt über 30 Kilometer nach dieser Änderung?',
          options: [
            {
              id: 'richtig',
              text: '47 Euro, genau wie im Test',
              feedback:
                'Dafür müsste die letzte Zeile nur die Kilometer über 20 zählen. Sie nimmt aber alle.',
            },
            {
              id: 'alt',
              text: '35 Euro, es hat sich nichts geändert',
              feedback:
                'Die 35 Euro gelten nur noch, wenn km höchstens 20 ist. Für 30 läuft das Programm weiter zur letzten Zeile.',
            },
            {
              id: 'zuviel',
              text: '71 Euro, weil alle 30 Kilometer zählen',
              feedback:
                'Genau. 35 plus 30 mal 1,20 sind 71 Euro. Richtig wäre (km - 20) in der letzten Zeile.',
            },
          ],
          correctOptionId: 'zuviel',
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Welche der drei neuen Zeilen gilt, wenn km den Wert 30 hat?',
          },
          {
            level: 2,
            kind: 'partial',
            text: 'Setz 30 in die letzte Zeile ein. Mit welcher Zahl wird 1.20 malgenommen?',
          },
        ],
        conceptSlugs: ['diff'],
      },
      stueck: {
        titel: 'Der Fund im Diff',
        text: 'Die erste Fassung hätte 24 Euro zu viel verlangt. Jetzt zählt die letzte Zeile nur die Kilometer über 20.',
      },
    },
    {
      slug: 'anmerkung-klaeren',
      ziel: 'Eine Anmerkung aus der Durchsicht richtig klären',
      lektion: 'durchsicht-und-pruefungen',
      aufgabe: {
        slug: 'auf-anfahrt-anmerkung-klaeren',
        title: 'Und bei halben Kilometern?',
        prompt: 'Was machst du mit der Anmerkung?',
        payload: {
          kind: 'scenarioDecision',
          scenario:
            'Katrin Storz sieht deinen Pull Request durch und schreibt: „Bei 20,5 Kilometern kommen 35,60 Euro heraus. Soll das so sein?“ Deine drei Tests sind grün. In der Nachricht von Paul Denk steht dazu nichts.',
          options: [
            {
              id: 'fragen',
              text: 'Paul Denk fragen, wie gerundet wird. Die Antwort als vierten Test festhalten und Katrin Storz Bescheid geben.',
              quality: 'optimal',
              feedback:
                'Die Regel gehört dem Betrieb, nicht dem Code. Mit dem Test bleibt die Antwort erhalten.',
            },
            {
              id: 'schliessen',
              text: 'Die Anmerkung schließen. Die Tests sind grün, also stimmt der Code.',
              quality: 'problematic',
              feedback:
                'Grün heißt nur: Die drei Fälle stimmen. Ein halber Kilometer kommt in keinem Test vor.',
            },
            {
              id: 'runden',
              text: 'Auf volle Kilometer aufrunden, weil das üblich klingt, und die Anmerkung als erledigt markieren.',
              quality: 'acceptable',
              feedback:
                'Du nimmst die Frage ernst. Aber du entscheidest etwas, das auf jeder Rechnung steht. Das klärt Paul Denk.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Wer darf entscheiden, ob halbe Kilometer zählen?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Eine gute Durchsicht findet Fragen, die kein Test stellt. Die Antwort kommt von dem, der die Regel kennt.',
          },
        ],
        conceptSlugs: ['code-review'],
      },
      stueck: {
        titel: 'Die geklärte Frage',
        text: 'Paul Denk rechnet angefangene Kilometer voll ab. Das steht jetzt als vierter Test im Projekt.',
      },
    },
    {
      slug: 'ausliefern',
      ziel: 'Die Änderung in der richtigen Reihenfolge ausliefern',
      lektion: 'vom-commit-zur-pipeline',
      aufgabe: {
        slug: 'auf-anfahrt-ausliefern',
        title: 'Von deinem Rechner ins Büro',
        prompt: 'Wie kommt die Änderung sicher bei Paul Denk an?',
        payload: {
          kind: 'ordering',
          instruction: 'Erst prüft die Maschine, dann ein Mensch. Ordne die fünf Schritte.',
          items: [
            { id: 'durchsicht', text: 'Katrin Storz sieht die Änderung durch und gibt sie frei.' },
            { id: 'rechnung', text: 'Paul Denk prüft mit einer echten Fahrt nach.' },
            { id: 'push', text: 'Du lädst deinen Branch hoch und öffnest den Pull Request.' },
            { id: 'merge', text: 'Die Änderung kommt auf den Hauptzweig und wird ausgeliefert.' },
            { id: 'pipeline', text: 'Die Pipeline führt von selbst alle Tests aus.' },
          ],
          correctOrder: ['push', 'pipeline', 'durchsicht', 'merge', 'rechnung'],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Was muss passiert sein, bevor die Pipeline überhaupt etwas prüfen kann?',
          },
          {
            level: 2,
            kind: 'structure',
            text: 'Hochladen, prüfen lassen, freigeben, übernehmen, im Alltag nachsehen.',
          },
        ],
        conceptSlugs: ['pipeline-stufen'],
      },
      stueck: {
        titel: 'Der Weg ins Büro',
        text: 'Hochgeladen, von der Pipeline geprüft, von Katrin Storz freigegeben, ausgeliefert und an einer echten Fahrt nachgerechnet.',
      },
    },
  ],
};
