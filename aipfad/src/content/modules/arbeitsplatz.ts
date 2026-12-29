import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Modul 2: Technischer Arbeitsplatz (kompakt). Pfade, Terminal,
 * Umgebungsvariablen — die Grundlage, auf der jeder spätere Umgang mit
 * AI-Werkzeugen aufbaut.
 */
export const arbeitsplatzModule: ModuleDraft = {
  slug: 'technischer-arbeitsplatz',
  title: 'Technischer Arbeitsplatz',
  summary:
    'Pfade, Terminal und Umgebungsvariablen — die Werkzeuge, auf denen alles Weitere aufbaut.',
  rationale:
    'Bevor es um AI-Konzepte geht, braucht es einen gemeinsamen technischen Boden. Wer nie ein Terminal geöffnet hat, kann spätere Setup-Anleitungen nicht befolgen — diese kurze Stufe schließt genau diese Lücke.',
  prerequisiteModuleSlugs: ['orientierung'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'pfade-und-ordner',
      title: 'Pfade, Ordner und Dateiendungen',
      learningObjectives: [
        'Du kannst einen absoluten von einem relativen Pfad unterscheiden.',
        'Du erkennst an einer Dateiendung, um welche Art von Datei es sich vermutlich handelt.',
      ],
      everydayProblem:
        'Eine Fehlermeldung wie "Datei nicht gefunden: config.json" ist ohne Verständnis von Pfaden nicht zu beheben — man weiß nicht, wo der Computer überhaupt gesucht hat.',
      mentalModel:
        'Ein Pfad ist eine Wegbeschreibung durch verschachtelte Schubladen. "/dokumente/notizen.txt" heißt: öffne die Schublade "dokumente", darin liegt "notizen.txt". Ein relativer Pfad beschreibt den Weg ab der Schublade, in der du gerade stehst — nicht ab der Wurzel.',
      workedExample: {
        summary: 'Zwei Pfade zur selben Datei, aus unterschiedlichen Startpunkten.',
        annotations: [
          {
            step: 1,
            text: 'Absolut: /Users/mira/projekte/aipfad/README.md — funktioniert von überall.',
          },
          {
            step: 2,
            text: 'Relativ, wenn du bereits in /Users/mira/projekte/aipfad stehst: README.md.',
          },
          { step: 3, text: 'Relativ, wenn du in /Users/mira stehst: projekte/aipfad/README.md.' },
          {
            step: 4,
            text: 'Die Endung verrät den Inhalt: .md und .txt sind Text, .json sind strukturierte Daten, .png ist ein Bild.',
          },
        ],
        outcome: 'Derselbe Ort, drei gültige Schreibweisen — je nachdem, wo du gerade stehst.',
      },
      reflectionPrompts: [
        'Wo auf deinem Rechner findest du typischerweise heruntergeladene Dateien wieder?',
        'Kannst du dir den Pfad zu einer Datei vorstellen, die du heute schon geöffnet hast?',
      ],
      commonMistakes: [
        {
          mistake:
            'Einen relativen Pfad verwenden und sich wundern, warum die Datei "nicht gefunden" wird.',
          why: 'Ein relativer Pfad hängt vom aktuellen Arbeitsverzeichnis ab — steht man an einer anderen Stelle, zeigt derselbe Text auf einen anderen Ort.',
          fix: 'Bei Unsicherheit erst prüfen, wo man gerade "steht" (siehe nächste Lektion, Befehl pwd).',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['pfad-und-pfadtrennzeichen'],
      supportingConceptSlugs: [],
      prerequisiteConceptSlugs: [],
      exercises: [
        {
          slug: 'pfade-absolut-oder-relativ',
          type: 'CLASSIFICATION',
          title: 'Absolut oder relativ?',
          prompt: 'Ordne jeden Pfad ein.',
          payload: {
            kind: 'classification',
            instruction: 'Beginnt der Weg an der Wurzel oder dort, wo du gerade stehst?',
            categories: [
              { id: 'absolut', label: 'Absoluter Pfad' },
              { id: 'relativ', label: 'Relativer Pfad' },
            ],
            items: [
              {
                id: 'bild',
                text: '/Users/mira/bilder/hund.png',
                correctCategoryId: 'absolut',
                feedback:
                  'Der Schrägstrich am Anfang steht für die Wurzel. Dieser Pfad gilt von überall.',
              },
              {
                id: 'notizen',
                text: 'notizen.txt',
                correctCategoryId: 'relativ',
                feedback:
                  'Kein Schrägstrich am Anfang. Gesucht wird in dem Ordner, in dem du stehst.',
              },
              {
                id: 'projekt',
                text: 'projekte/aipfad/README.md',
                correctCategoryId: 'relativ',
                feedback:
                  'Schrägstriche in der Mitte trennen nur Ordner. Der Weg beginnt trotzdem dort, wo du stehst.',
              },
              {
                id: 'protokoll',
                text: '/var/log/system.log',
                correctCategoryId: 'absolut',
                feedback:
                  'Auch hier steht der Schrägstrich ganz vorn. Der Weg beginnt an der Wurzel.',
              },
            ],
          },
          hints: [{ level: 1, kind: 'impulse', text: 'Schau nur auf das erste Zeichen.' }],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['pfad-und-pfadtrennzeichen'],
        },
        {
          slug: 'pfade-dateiendungen',
          type: 'MULTIPLE_CHOICE',
          title: 'Was verrät die Endung?',
          prompt:
            'Welche dieser Dateien kannst du vermutlich in einem Texteditor lesen? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'txt',
                text: 'notizen.txt',
                feedback: 'Richtig. .txt steht für einfachen Text.',
              },
              {
                id: 'json',
                text: 'einstellungen.json',
                feedback:
                  'Richtig. JSON ist Text mit fester Struktur. Viele Programme speichern so ihre Einstellungen.',
              },
              {
                id: 'png',
                text: 'foto.png',
                feedback: '.png steht für ein Bild. Ein Texteditor zeigt dort nur Zeichensalat.',
              },
              {
                id: 'md',
                text: 'README.md',
                feedback:
                  'Richtig. .md steht für Text mit einfachen Zeichen für Überschriften und Listen.',
              },
              {
                id: 'zip',
                text: 'archiv.zip',
                feedback: '.zip ist ein gepacktes Archiv. Du musst es erst entpacken.',
              },
            ],
            correctOptionIds: ['txt', 'json', 'md'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Endungen stehen für Text, welche für ein Bild oder ein Paket?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['pfad-und-pfadtrennzeichen'],
        },
        {
          slug: 'pfade-fill-in',
          type: 'FILL_IN',
          title: 'Pfad vervollständigen',
          prompt: 'Ergänze die fehlenden Begriffe.',
          payload: {
            kind: 'fillIn',
            template:
              'Ein Pfad, der mit einem Schrägstrich beginnt, heißt {{blank:art}}-Pfad. Er beginnt immer an der {{blank:ort}} des Dateisystems.',
            blanks: [
              {
                id: 'art',
                accepted: ['absoluter', 'absolut'],
                description: 'Art des Pfads',
                wrongHint: 'Denk an das Gegenteil von "relativ".',
              },
              {
                id: 'ort',
                accepted: ['wurzel'],
                description: 'Startpunkt im Dateisystem',
                wrongHint: 'Der oberste Punkt der Ordnerstruktur.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Ein absoluter Pfad braucht keinen Bezugspunkt — er ist von überall gültig.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['pfad-und-pfadtrennzeichen'],
        },
        {
          slug: 'pfade-datei-finden',
          type: 'SINGLE_CHOICE',
          title: '„Datei nicht gefunden“',
          prompt: 'Mit welchem Pfad findet das Programm die Datei?',
          payload: {
            kind: 'singleChoice',
            context:
              'Du stehst in /Users/mira. Die Datei liegt unter /Users/mira/projekte/aipfad/config.json. Ein Programm meldet: „Datei nicht gefunden: config.json“.',
            options: [
              {
                id: 'name',
                text: 'config.json',
                feedback:
                  'So sucht das Programm direkt in /Users/mira. Genau dort liegt die Datei nicht.',
              },
              {
                id: 'wurzel',
                text: '/projekte/aipfad/config.json',
                feedback:
                  'Der Schrägstrich vorn beginnt an der Wurzel. Dort gibt es keinen Ordner projekte.',
              },
              {
                id: 'kurz',
                text: 'aipfad/config.json',
                feedback:
                  'Der Ordner aipfad liegt nicht direkt in /Users/mira. Der Zwischenschritt über projekte fehlt.',
              },
              {
                id: 'weg',
                text: 'projekte/aipfad/config.json',
                feedback: 'Richtig. Von /Users/mira aus geht es erst in projekte, dann in aipfad.',
              },
            ],
            correctOptionId: 'weg',
          },
          hints: [
            { level: 1, kind: 'impulse', text: 'Welcher Teil des Weges fehlt ab deinem Standort?' },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein relativer Pfad beginnt immer in dem Ordner, in dem du gerade stehst.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['pfad-und-pfadtrennzeichen'],
        },
      ],
    },
    {
      slug: 'terminal-grundlagen',
      title: 'Das Terminal',
      learningObjectives: [
        'Du kannst die Befehle pwd, ls, cd, mkdir und cat richtig einsetzen.',
        'Du erkennst, warum rm -rf besondere Vorsicht verlangt.',
      ],
      everydayProblem:
        'Viele Setup-Anleitungen für Entwicklerwerkzeuge bestehen aus Terminalbefehlen. Ohne Grundverständnis wirkt das wie eine Fremdsprache.',
      mentalModel:
        'Das Terminal ist ein Gespräch mit dem Computer in ganzen, kurzen Sätzen: ein Befehl, manchmal mit Zusatzangaben. Der Computer antwortet mit Text statt mit einem Klick-Ergebnis.',
      workedExample: {
        summary: 'Eine typische kurze Sitzung im Terminal.',
        annotations: [
          { step: 1, text: 'pwd zeigt: /Users/mira — hier "stehst" du gerade.' },
          { step: 2, text: 'ls zeigt den Inhalt dieses Ordners.' },
          { step: 3, text: 'cd projekte wechselt in den Unterordner "projekte".' },
          { step: 4, text: 'mkdir neu legt dort einen neuen, leeren Ordner an.' },
        ],
        outcome: 'Vier kurze Befehle genügen, um sich sicher im Dateisystem zu bewegen.',
      },
      reflectionPrompts: [
        'Welcher der fünf Befehle wirkt für dich am nützlichsten für den Alltag?',
        'Bei welchem Befehl würdest du dir vor dem Ausführen am ehesten Zeit zum Prüfen nehmen?',
      ],
      commonMistakes: [
        {
          mistake: 'rm -rf auf einen Ordner ausführen, ohne den Pfad noch einmal zu prüfen.',
          why: 'Der Befehl löscht sofort und endgültig — es gibt keinen Papierkorb und keine Rückfrage.',
          fix: 'Vor jedem rm -rf: pwd und ls ausführen, um sicherzugehen, im richtigen Ordner zu sein.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['terminal-grundbegriffe'],
      supportingConceptSlugs: ['pfad-und-pfadtrennzeichen'],
      prerequisiteConceptSlugs: ['pfad-und-pfadtrennzeichen'],
      exercises: [
        {
          slug: 'terminal-zeigen-oder-aendern',
          type: 'CLASSIFICATION',
          title: 'Zeigen oder verändern?',
          prompt: 'Ordne jeden Befehl ein.',
          payload: {
            kind: 'classification',
            instruction: 'Zeigt der Befehl nur etwas an, oder verändert er Dateien oder Ordner?',
            categories: [
              { id: 'zeigt', label: 'Zeigt nur etwas an' },
              { id: 'aendert', label: 'Verändert etwas' },
            ],
            items: [
              {
                id: 'pwd',
                text: 'pwd',
                correctCategoryId: 'zeigt',
                feedback: 'pwd nennt den Ordner, in dem du stehst. Dabei ändert sich nichts.',
              },
              {
                id: 'mkdir',
                text: 'mkdir fotos',
                correctCategoryId: 'aendert',
                feedback: 'mkdir legt einen neuen Ordner an.',
              },
              {
                id: 'ls',
                text: 'ls',
                correctCategoryId: 'zeigt',
                feedback: 'ls listet auf, was im Ordner liegt.',
              },
              {
                id: 'rm',
                text: 'rm -rf alt',
                correctCategoryId: 'aendert',
                feedback: 'rm -rf löscht den Ordner samt Inhalt sofort und endgültig.',
              },
              {
                id: 'cat',
                text: 'cat brief.txt',
                correctCategoryId: 'zeigt',
                feedback: 'cat gibt den Inhalt einer Datei aus. Die Datei bleibt, wie sie ist.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Nach welchem Befehl sieht der Ordner anders aus als vorher?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['terminal-grundbegriffe'],
        },
        {
          slug: 'terminal-simulation-uebung',
          type: 'TERMINAL_SIMULATION',
          title: 'Im Terminal navigieren',
          prompt: 'Finde die Datei "brief.txt" und zeige ihren Inhalt an.',
          payload: {
            kind: 'terminalSimulation',
            goalDescription:
              'Wechsle in den Ordner "post", liste seinen Inhalt auf und zeige den Inhalt von brief.txt an.',
            startingDirectory: '/home/lernperson',
            fileSystem: {
              '/home/lernperson': null,
              '/home/lernperson/post': null,
              '/home/lernperson/post/brief.txt': 'Liebe Grüße aus dem Terminal!',
              '/home/lernperson/bilder': null,
            },
            allowedCommands: ['pwd', 'ls', 'cd', 'cat'],
            dangerousCommands: [],
            expectedCommands: ['cd post', 'ls', 'cat brief.txt'],
          },
          hints: [
            { level: 1, kind: 'impulse', text: 'Welcher Befehl wechselt in einen Ordner?' },
            {
              level: 2,
              kind: 'concept',
              text: 'cd + Ordnername, danach ls zum Nachsehen, dann cat + Dateiname.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['terminal-grundbegriffe'],
        },
        {
          slug: 'terminal-ordner-anlegen',
          type: 'TERMINAL_SIMULATION',
          title: 'Einen Ordner anlegen',
          prompt: 'Lege einen neuen Ordner an und prüfe, wo du stehst. Vier Befehle reichen.',
          payload: {
            kind: 'terminalSimulation',
            goalDescription:
              'Wechsle in den Ordner „projekte“. Lege dort den Ordner „notizen“ an und wechsle hinein. Lass dir zum Schluss anzeigen, wo du stehst.',
            startingDirectory: '/home/lernperson',
            fileSystem: {
              '/home/lernperson': null,
              '/home/lernperson/projekte': null,
              '/home/lernperson/projekte/idee.txt': 'Ein Kräuterbeet für den Balkon',
              '/home/lernperson/bilder': null,
            },
            allowedCommands: ['pwd', 'ls', 'cd', 'mkdir', 'cat'],
            dangerousCommands: [],
            expectedCommands: ['cd projekte', 'mkdir notizen', 'cd notizen', 'pwd'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Zerlege den Auftrag in vier kleine Schritte. Welcher kommt zuerst?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'cd wechselt den Ordner, mkdir legt einen an, pwd zeigt den Standort.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['terminal-grundbegriffe', 'pfad-und-pfadtrennzeichen'],
        },
        {
          slug: 'terminal-scenario-rm',
          type: 'SCENARIO_DECISION',
          title: 'Gefährlichen Befehl einschätzen',
          prompt:
            'Du siehst in einer Anleitung den Befehl "rm -rf ./build". Was ist der sinnvollste erste Schritt?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Online-Anleitung schlägt vor, vor einem Neustart den Ordner "build" mit rm -rf zu löschen. Du bist dir nicht sicher, ob du gerade im richtigen Projektordner stehst.',
            options: [
              {
                id: 'a',
                text: 'Direkt ausführen — die Anleitung wird schon stimmen.',
                quality: 'problematic',
                feedback:
                  'rm -rf lässt sich nicht rückgängig machen. Ungeprüft ausführen ist ein vermeidbares Risiko.',
              },
              {
                id: 'b',
                text: 'Erst pwd und ls ausführen, um den aktuellen Ort und Inhalt zu prüfen.',
                quality: 'optimal',
                feedback:
                  'Genau — bei nicht rückgängig zu machenden Befehlen lohnt sich die zusätzliche halbe Minute Prüfung immer.',
              },
              {
                id: 'c',
                text: 'Den ganzen Rechner neu starten, um sicherzugehen.',
                quality: 'problematic',
                feedback:
                  'Das löst das eigentliche Problem nicht — die Unsicherheit über den aktuellen Ort bleibt bestehen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was kannst du prüfen, bevor etwas Unwiderrufliches passiert?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['terminal-grundbegriffe'],
        },
      ],
    },
    {
      slug: 'umgebungsvariablen-und-geheimnisse',
      title: 'Umgebungsvariablen und .gitignore',
      learningObjectives: [
        'Du kannst erklären, wofür eine .env-Datei verwendet wird.',
        'Du erkennst, warum Geheimnisse nicht in den Quelltext gehören.',
      ],
      everydayProblem:
        'Ein versehentlich veröffentlichter Zugangsschlüssel in einem öffentlichen Code-Repository ist einer der häufigsten Sicherheitsvorfälle bei Einsteiger-Projekten.',
      mentalModel:
        'Der Quelltext ist wie ein Schaufenster — irgendwann sichtbar für andere. Eine .env-Datei ist die verschlossene Schublade dahinter: Zugangsschlüssel und Passwörter bleiben lokal, die .gitignore-Datei sorgt dafür, dass diese Schublade nie versehentlich mit ins Schaufenster wandert.',
      workedExample: {
        summary: 'Eine Zeile in .gitignore verhindert ein Datenleck.',
        annotations: [
          { step: 1, text: 'Die Datei .env enthält: API_SCHLUESSEL=geheim123' },
          { step: 2, text: 'Die Datei .gitignore enthält die Zeile: .env' },
          { step: 3, text: 'Git überspringt .env bei jedem Commit — der Schlüssel bleibt lokal.' },
        ],
        outcome:
          'Ohne diese eine Zeile würde der Schlüssel beim nächsten Hochladen öffentlich sichtbar.',
      },
      reflectionPrompts: [
        'Was würde im schlimmsten Fall passieren, wenn ein Zugangsschlüssel öffentlich einsehbar wäre?',
        'Kennst du ein Projekt, in dem du bereits mit einer .env-Datei gearbeitet hast?',
      ],
      commonMistakes: [
        {
          mistake:
            'Einen Zugangsschlüssel direkt in eine Quelltextdatei schreiben, "nur zum Testen".',
          why: 'Testcode wird oft versehentlich mit hochgeladen — "nur zum Testen" hält sich in der Praxis selten.',
          fix: 'Von Anfang an über eine .env-Datei arbeiten, die in .gitignore steht.',
        },
      ],
      estimatedMinutes: 9,
      primaryConceptSlugs: ['umgebungsvariablen'],
      supportingConceptSlugs: [],
      prerequisiteConceptSlugs: ['terminal-grundbegriffe'],
      exercises: [
        {
          slug: 'umgebungsvariablen-single-choice',
          type: 'SINGLE_CHOICE',
          title: 'Geheimnisse richtig ablegen',
          prompt: 'Wo sollte ein API-Zugangsschlüssel in einem Softwareprojekt stehen?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: 'Direkt im Quelltext, gut sichtbar für alle Mitwirkenden.',
                feedback:
                  'Quelltext wird oft geteilt oder veröffentlicht — das ist der falsche Ort.',
              },
              {
                id: 'b',
                text: 'In einer .env-Datei, die nicht in die Versionsverwaltung aufgenommen wird.',
                feedback: 'Richtig — lokal, getrennt vom Quelltext, per .gitignore ausgeschlossen.',
              },
              {
                id: 'c',
                text: 'In einem Kommentar über der Zeile, die ihn verwendet.',
                feedback: 'Kommentare landen genauso im Quelltext wie Code — kein sichererer Ort.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was passiert mit Quelltext, wenn ein Projekt geteilt wird?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['umgebungsvariablen'],
        },
        {
          slug: 'env-oder-quelltext',
          type: 'CLASSIFICATION',
          title: 'Geheim oder nicht?',
          prompt: 'Ordne jede Angabe dem richtigen Ort zu.',
          payload: {
            kind: 'classification',
            instruction: 'Wohin gehört die Angabe?',
            categories: [
              { id: 'env', label: 'In die .env-Datei' },
              { id: 'code', label: 'Darf in den Quelltext' },
            ],
            items: [
              {
                id: 'schluessel',
                text: 'Der Zugangsschlüssel für einen Kartendienst',
                correctCategoryId: 'env',
                feedback: 'Wer den Schlüssel hat, kann den Dienst auf deine Kosten nutzen.',
              },
              {
                id: 'ueberschrift',
                text: 'Die Überschrift der Startseite',
                correctCategoryId: 'code',
                feedback: 'Die sieht ohnehin jede Person, die die Seite öffnet.',
              },
              {
                id: 'passwort',
                text: 'Das Passwort der Datenbank',
                correctCategoryId: 'env',
                feedback: 'Ein Passwort gehört nie in den Quelltext, auch nicht vorübergehend.',
              },
              {
                id: 'anzahl',
                text: 'Wie viele Einträge eine Liste pro Seite zeigt',
                correctCategoryId: 'code',
                feedback: 'Eine normale Einstellung ohne Geheimnis.',
              },
              {
                id: 'mail',
                text: 'Das Zugangstoken für den Mailversand',
                correctCategoryId: 'env',
                feedback: 'Mit dem Token könnten Fremde Mails in deinem Namen verschicken.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was könnte jemand anrichten, der diese Angabe kennt?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['umgebungsvariablen'],
        },
        {
          slug: 'env-gitignore-zeile',
          type: 'FILL_IN',
          title: 'Die Schublade verschließen',
          prompt: 'Ergänze die zwei Dateinamen.',
          payload: {
            kind: 'fillIn',
            template:
              'Die Schlüssel stehen in der Datei .env. Damit Git sie nicht in Commits aufnimmt, schreibst du in die Datei {{blank:datei}} die Zeile {{blank:zeile}}.',
            blanks: [
              {
                id: 'datei',
                accepted: ['.gitignore', 'gitignore'],
                description: 'Datei mit den Ausnahmen für Git',
                wrongHint:
                  'Gesucht ist die Datei, in der steht, was Git überspringen soll. Ihr Name beginnt mit einem Punkt.',
              },
              {
                id: 'zeile',
                accepted: ['.env'],
                description: 'Der Eintrag für die Schlüsseldatei',
                wrongHint: 'Eingetragen wird der Name der Datei, die Git überspringen soll.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Der Name der ersten Datei sagt auf Englisch, was Git tun soll: ignorieren.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['umgebungsvariablen'],
        },
        {
          slug: 'env-schluessel-veroeffentlicht',
          type: 'SCENARIO_DECISION',
          title: 'Der Schlüssel ist öffentlich',
          prompt: 'Was tust du?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Kollege hat vor einer Stunde einen Zugangsschlüssel in ein öffentliches Repository hochgeladen. Er hat die Zeile schon gelöscht und einen neuen Commit hochgeladen.',
            options: [
              {
                id: 'erledigt',
                text: 'Nichts weiter, die Zeile ist ja im neuesten Stand schon gelöscht.',
                quality: 'problematic',
                feedback:
                  'Der alte Stand bleibt im Verlauf sichtbar. Außerdem kann den Schlüssel in dieser Stunde jemand kopiert haben.',
              },
              {
                id: 'sperren',
                text: 'Den Schlüssel sofort sperren und einen neuen in der .env-Datei ablegen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Ein gesperrter Schlüssel ist wertlos, egal wer ihn kopiert hat.',
              },
              {
                id: 'verlauf',
                text: 'Erst den Verlauf des Repositories bereinigen und danach den Schlüssel sperren.',
                quality: 'acceptable',
                feedback:
                  'Am Ende stimmt beides. Bis zum Sperren bleibt der Schlüssel aber benutzbar, deshalb kommt das zuerst.',
              },
            ],
          },
          hints: [
            { level: 1, kind: 'impulse', text: 'Wer könnte den Schlüssel inzwischen haben?' },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine gelöschte Zeile bleibt in früheren Ständen lesbar. Nur ein gesperrter Schlüssel ist sicher.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['umgebungsvariablen'],
        },
      ],
    },
  ],
};
