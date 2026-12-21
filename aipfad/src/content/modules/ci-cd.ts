import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 14: CI/CD. Jede Änderung läuft durch eine Pipeline, bevor sie live
 * geht: Stufen und schnelle Rückmeldung, Rot und wackelige Tests, Prüfungen für
 * fremde Pakete und KI-Teile, knappe Rechte der Pipeline und schrittweises
 * Ausliefern mit Kennzahlen.
 *
 * Setzt `git-zusammenarbeit` voraus, denn Commits, Pull Requests und die
 * automatischen Prüfungen daran sind der Anfang jeder Pipeline. Steht im Kurs
 * hinter AI-Coding und gehört nur zum Pfad für Entwickler:innen.
 *
 * Keine Werkzeug-, Plattform-, Anbieter- oder Modellnamen und keine echten
 * Paketnamen. Die Zahlen der Befragung von 2025 stehen mit Jahr und Größe da.
 * Quellen in docs/QUELLEN.md (Stufe 14), Einstufung EVOLVING. Projekte,
 * Personen und Messwerte sind erfunden.
 */
export const ciCdModule: ModuleDraft = {
  slug: 'ci-cd',
  title: 'CI/CD: automatisch prüfen und sicher ausliefern',
  summary:
    'Jede Änderung läuft durch eine Pipeline, bevor sie bei den Nutzer:innen ankommt. Du lernst, wie man sie in Stufen baut, was bei Rot zu tun ist und welche Prüfungen mitlaufen, auch für Prompts und Modelle. Danach geht es um die Rechte der Pipeline selbst und darum, eine Änderung schrittweise auszuliefern.',
  rationale:
    'Mit KI-Assistenten entstehen mehr Änderungen in kürzerer Zeit. Ob sie sicher ankommen, entscheidet die Pipeline. Sie prüft jede Änderung gleich, ganz gleich, wer oder was sie geschrieben hat. Das Modul baut auf der Zusammenarbeit mit Git auf: Commits, Pull Requests und die automatischen Prüfungen daran sind der Anfang jeder Pipeline.',
  prerequisiteModuleSlugs: ['git-zusammenarbeit'],
  status: 'PUBLISHED',
  lessons: [
    // ---------------------------------------------------------------- 1
    {
      slug: 'vom-commit-zur-pipeline',
      title: 'Vom Commit zur Pipeline',
      learningObjectives: [
        'Du kannst erklären, in welche Stufen eine Pipeline die Prüfung einer Änderung teilt und warum die schnellen zuerst laufen.',
        'Du kannst begründen, warum die Beschreibung der Pipeline im Repository liegt und wie Code durchgesehen wird.',
      ],
      everydayProblem:
        'Bei einer Online-Bäckerei dauert die Prüfung nach jedem Push 50 Minuten. In der Zeit fängt man schon die nächste Änderung an. Wird die Prüfung dann rot, muss man sich erst wieder hineindenken. Am Freitag warten zwölf Pull Requests, und keiner kommt voran.',
      mentalModel:
        'Stell dir eine Pipeline als Reihe von Kontrollen an einem Fließband vor. Vorn stehen die schnellen: übersetzen, Regeln prüfen, kleine Tests. Sie melden sich nach wenigen Minuten. Dahinter kommen die langsamen, etwa Tests mit Datenbank oder im Browser. Scheitert eine Stufe, hält das Band an, und die nächste startet gar nicht erst. Wie das Band läuft, steht in einer Datei im Repository. Sie wird geändert und durchgesehen wie jeder andere Code.',
      workedExample: {
        summary: 'Das Team der Bäckerei baut die Prüfung in Stufen um.',
        annotations: [
          {
            step: 1,
            text: 'Messen: Von den 50 Minuten entfallen 40 auf Tests im Browser, 7 auf Tests mit Datenbank und 3 auf Übersetzen, Regeln und kleine Tests.',
          },
          {
            step: 2,
            text: 'Erste Stufe: Übersetzen, Regeln und die kleinen Tests laufen bei jedem Push. Nach 3 Minuten steht fest, ob die Änderung grundsätzlich passt.',
          },
          {
            step: 3,
            text: 'Zweite Stufe: Die Tests mit Datenbank starten erst, wenn die erste Stufe grün ist. Sie brauchen 7 Minuten.',
          },
          {
            step: 4,
            text: 'Dritte Stufe: Die Browsertests laufen auf vier Rechnern gleichzeitig, jetzt in 10 statt 40 Minuten.',
          },
          {
            step: 5,
            text: 'Die neue Beschreibung der Pipeline geht als eigener Pull Request durch die Durchsicht.',
          },
        ],
        outcome:
          'Die erste Rückmeldung kommt nach 3 Minuten. Die ganze Pipeline braucht 20 statt 50 Minuten. Die meisten Fehler zeigt schon die erste Stufe.',
      },
      reflectionPrompts: [
        'Wie lange wartest du in deinem Projekt nach einem Push auf die erste Rückmeldung?',
        'Wer darf bei euch ändern, was die Pipeline prüft, und sieht jemand diese Änderung durch?',
      ],
      commonMistakes: [
        {
          mistake: 'Alle Prüfungen in eine lange Stufe packen.',
          why: 'Dann kommt jede Rückmeldung erst am Ende, auch die über einen Tippfehler.',
          fix: 'Schnelle Prüfungen nach vorn, langsame dahinter. Eine verbreitete Faustregel: Die erste Stufe ist nach etwa zehn Minuten fertig.',
        },
        {
          mistake: 'Die Pipeline nur auf dem Server von Hand einstellen.',
          why: 'Dann weiß niemand, wer wann was geändert hat. Eine Änderung lässt sich auch nicht einfach zurücknehmen.',
          fix: 'Die Beschreibung als Datei ins Repository legen und Änderungen daran durchsehen wie Code.',
        },
        {
          mistake: 'Langsame Tests nur noch nachts laufen lassen.',
          why: 'Dann fällt ein Fehler erst am nächsten Morgen auf, zwischen den Änderungen von vielen Leuten.',
          fix: 'Langsame Stufen schneller machen, etwa auf mehrere Rechner verteilen. Nachts läuft nur, was wirklich Stunden braucht.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['pipeline-stufen', 'pipeline-als-code'],
      supportingConceptSlugs: ['continuous-integration'],
      prerequisiteConceptSlugs: ['continuous-integration', 'code-review'],
      exercises: [
        {
          slug: 'cicd-stufen-ordnen',
          type: 'ORDERING',
          title: 'Die Stufen ordnen',
          prompt: 'In welcher Reihenfolge laufen die Schritte einer Pipeline?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die fünf Schritte in eine sinnvolle Reihenfolge.',
            items: [
              { id: 'browser', text: 'Tests im Browser, 10 Minuten auf vier Rechnern' },
              { id: 'bauen', text: 'Den Code übersetzen, 1 Minute' },
              { id: 'ausliefern', text: 'Den Stand auf die Testumgebung ausliefern' },
              { id: 'klein', text: 'Kleine Tests ohne Datenbank, 2 Minuten' },
              { id: 'datenbank', text: 'Tests mit Datenbank, 7 Minuten' },
            ],
            correctOrder: ['bauen', 'klein', 'datenbank', 'browser', 'ausliefern'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was muss da sein, bevor ein Test laufen kann? Und welcher Test kostet am wenigsten Zeit?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['pipeline-stufen'],
        },
        {
          slug: 'cicd-wo-steht-die-pipeline',
          type: 'SINGLE_CHOICE',
          title: 'Wo steht die Pipeline?',
          prompt: 'Was hätte das verhindert?',
          payload: {
            kind: 'singleChoice',
            context:
              'Die Pipeline eines Fahrradverleihs ist nur auf dem Server von Hand eingestellt. Seit gestern fehlen die Tests mit Datenbank, und niemand weiß, wer sie abgeschaltet hat.',
            options: [
              {
                id: 'datei',
                text: 'Die Beschreibung der Pipeline liegt als Datei im Repository, und jede Änderung daran geht durch die Durchsicht.',
                feedback:
                  'Richtig. Dann zeigt der Verlauf, wer die Tests wann entfernt hat. Die Durchsicht hätte es vorher bemerkt, und die Änderung lässt sich zurücknehmen.',
              },
              {
                id: 'passwort',
                text: 'Ein stärkeres Passwort für den Server.',
                feedback:
                  'Das schützt vor Fremden. Hier hat aber jemand mit Zugang die Tests entfernt, und dabei hilft kein Passwort.',
              },
              {
                id: 'nachts',
                text: 'Jede Nacht ein vollständiger Lauf aller Tests.',
                feedback:
                  'Der nächtliche Lauf nutzt dieselbe Einstellung. Sind die Tests dort entfernt, fehlen sie auch nachts.',
              },
            ],
            correctOptionId: 'datei',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie erfährst du sonst im Team, wer wann was geändert hat?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['pipeline-als-code'],
        },
        {
          slug: 'cicd-was-in-stufe-eins',
          type: 'MULTIPLE_CHOICE',
          title: 'Was gehört in die erste Stufe?',
          prompt: 'Welche Prüfungen gehören in die erste, schnelle Stufe?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'format',
                text: 'Formatierung und Regeln prüfen, unter einer Minute',
                feedback: 'Richtig. Schnell, eindeutig und bei jedem Push sinnvoll.',
              },
              {
                id: 'klein',
                text: 'Die kleinen Tests ohne Datenbank, 2 Minuten',
                feedback: 'Richtig. Sie zeigen die meisten Fehler und brauchen kaum Zeit.',
              },
              {
                id: 'schluessel',
                text: 'Die Suche nach eingecheckten Schlüsseln, unter einer Minute',
                feedback:
                  'Richtig. Ein Schlüssel soll gefunden werden, bevor der Stand weitergereicht wird.',
              },
              {
                id: 'last',
                text: 'Ein Lasttest mit tausend gleichzeitigen Bestellungen, 2 Stunden',
                feedback:
                  'Der gehört nicht in die erste Stufe. Sonst wartet jede Änderung zwei Stunden auf die erste Rückmeldung.',
              },
              {
                id: 'sprachen',
                text: 'Alle Browsertests in zwölf Sprachen nacheinander, 40 Minuten',
                feedback:
                  'Zu langsam für den Anfang. Solche Tests stehen weiter hinten und laufen besser verteilt.',
              },
            ],
            correctOptionIds: ['format', 'klein', 'schluessel'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Die erste Stufe soll nach wenigen Minuten antworten. Was passt in diese Zeit?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['pipeline-stufen'],
        },
        {
          slug: 'cicd-nur-nachts',
          type: 'TRANSFER',
          title: 'Nur noch nachts prüfen?',
          prompt: 'Was rätst du dem Team?',
          transferContext: 'Dieselbe Abwägung, jetzt bei einem Team, das Zeit sparen will.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Die Pipeline einer Versicherung braucht 45 Minuten. Der Teamleiter schlägt vor, nur noch nachts zu prüfen. Tagsüber soll jede Änderung direkt in den Hauptzweig gehen.',
            options: [
              {
                id: 'nachts',
                text: 'Dem Vorschlag folgen. Tagsüber wird schneller gearbeitet, und nachts fällt jeder Fehler auf.',
                quality: 'problematic',
                feedback:
                  'Der Fehler fällt dann erst morgens auf, zwischen den Änderungen eines ganzen Tages. Wer ihn eingebaut hat, muss erst gesucht werden.',
              },
              {
                id: 'stufen',
                text: 'Schnelle Prüfungen bei jedem Push, die langsamen dahinter und auf mehrere Rechner verteilt. Nachts läuft nur, was Stunden braucht.',
                quality: 'optimal',
                feedback:
                  'Richtig. Die erste Rückmeldung kommt nach Minuten, und kein Fehler wandert ungeprüft in den Hauptzweig.',
              },
              {
                id: 'lassen',
                text: 'Alles so lassen: 45 Minuten bei jedem Push.',
                quality: 'acceptable',
                feedback:
                  'Das ist sicher, aber langsam. Viele Teams fangen dann an, Änderungen zu großen Paketen zu bündeln, und die sind schwer zu prüfen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wann soll jemand erfahren, dass seine Änderung etwas kaputt macht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['pipeline-stufen'],
        },
      ],
    },
    // ---------------------------------------------------------------- 2
    {
      slug: 'wenn-die-pipeline-rot-ist',
      title: 'Wenn die Pipeline rot ist',
      learningObjectives: [
        'Du kannst entscheiden, was zu tun ist, wenn der Hauptzweig rot ist: sofort reparieren oder die letzte Änderung zurücknehmen.',
        'Du kannst einen wackeligen Test erkennen und behandeln, statt ihn so oft zu starten, bis er grün ist.',
      ],
      everydayProblem:
        'Seit Dienstag scheitert ein Test in der App einer Arztpraxis mal und mal nicht. Alle starten die Pipeline einfach neu, bis sie grün ist. Am Donnerstag ist sie aus einem echten Grund rot. Drei Leute starten sie viermal neu, bevor jemand die Meldung liest.',
      mentalModel:
        'Der Hauptzweig ist der gemeinsame Stand, auf dem alle aufbauen. Ist er rot, arbeiten alle auf einem kaputten Fundament. Deshalb gilt: sofort reparieren oder die letzte Änderung zurücknehmen. Ein wackeliger Test besteht ohne Änderung am Code mal und mal nicht. Häufige Ursachen sind Warten auf etwas Langsames, gleichzeitige Abläufe, Zufall und eine feste Reihenfolge der Tests. Wer ihn nur neu startet, gewöhnt das Team daran, Rot zu übersehen.',
      workedExample: {
        summary: 'Lea untersucht einen wackeligen Test.',
        annotations: [
          {
            step: 1,
            text: 'Lea lässt den Test über Nacht 5.000-mal laufen. Er scheitert dreimal.',
          },
          {
            step: 2,
            text: 'Sie liest die drei Meldungen. Jedes Mal enthält eine zufällig erzeugte Kennung die Buchstaben „ada“.',
          },
          {
            step: 3,
            text: 'Der Test prüft, dass nach dem Löschen eines Kontos der alte Name „Ada“ fehlt. Er sucht aber nach den drei Buchstaben, auch mitten in der Kennung.',
          },
          {
            step: 4,
            text: 'Sie ändert den Test. Er prüft jetzt, dass der Name als ganzes Wort fehlt und die alte Adresse weg ist.',
          },
          {
            step: 5,
            text: 'Wieder 5.000 Läufe: Der Test besteht jedes Mal.',
          },
        ],
        outcome:
          'Der Fehler lag im Test, nicht im Code. Gefunden hat ihn, wer die Meldungen gelesen hat. Neu starten hätte ihn nie aufgeklärt.',
      },
      reflectionPrompts: [
        'Welcher Test in deinem Projekt wird regelmäßig neu gestartet, ohne dass jemand nachsieht, warum?',
        'Wer ist bei euch zuständig, wenn der Hauptzweig rot ist?',
      ],
      commonMistakes: [
        {
          mistake: 'Weiterarbeiten, solange der Hauptzweig rot ist.',
          why: 'Jede neue Änderung baut auf dem Fehler auf. Je länger es dauert, desto schwerer findet man die Ursache.',
          fix: 'Sofort reparieren. Dauert das länger als ein paar Minuten, die letzte Änderung zurücknehmen und in Ruhe reparieren.',
        },
        {
          mistake: 'Einen wackeligen Test so lange neu starten, bis er grün ist.',
          why: 'Dann übersieht das Team auch echte Fehler, die nur manchmal auftreten. Und Rot verliert seine Bedeutung.',
          fix: 'Die Meldungen lesen, den Test oft hintereinander laufen lassen und die Ursache beheben.',
        },
        {
          mistake: 'Einen wackeligen Test einfach löschen.',
          why: 'Damit fällt auch die Prüfung weg, die er leisten sollte.',
          fix: 'Ihn vorübergehend beiseitestellen, mit einer zuständigen Person und einer Frist. Dann reparieren.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['roter-hauptzweig', 'wackeliger-test'],
      supportingConceptSlugs: ['aenderungen-zuruecknehmen'],
      prerequisiteConceptSlugs: ['pipeline-stufen', 'aenderungen-zuruecknehmen'],
      exercises: [
        {
          slug: 'cicd-hauptzweig-rot',
          type: 'SCENARIO_DECISION',
          title: 'Der Hauptzweig ist rot',
          prompt: 'Was tust du?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Kurz nach deinem Merge ist der Hauptzweig rot. Die Meldung nennt einen Test, den deine Änderung berührt. Die Ursache ist nicht sofort klar, und vier Kolleg:innen wollen gleich ihre Änderungen einreichen.',
            options: [
              {
                id: 'zurueck',
                text: 'Deinen Merge sofort mit revert zurücknehmen, den anderen Bescheid geben und dann in Ruhe reparieren.',
                quality: 'optimal',
                feedback:
                  'Richtig. Nach wenigen Minuten ist der Hauptzweig wieder grün, und niemand baut auf dem Fehler auf.',
              },
              {
                id: 'reparieren',
                text: 'Sofort selbst reparieren, ohne etwas zurückzunehmen.',
                quality: 'acceptable',
                feedback:
                  'Das geht gut, wenn es schnell geht. Dauert die Suche eine Stunde, warten so lange alle anderen.',
              },
              {
                id: 'spaeter',
                text: 'Erst die Mittagspause, dann nachsehen. Die anderen können ja schon mergen.',
                quality: 'problematic',
                feedback:
                  'Dann landen vier Änderungen auf einem kaputten Stand. Welche was verursacht, ist danach viel schwerer zu sagen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was ist der schnellste Weg zu einem grünen Hauptzweig, auch wenn die Ursache noch offen ist?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['roter-hauptzweig'],
        },
        {
          slug: 'cicd-wackelig-oder-echt',
          type: 'CLASSIFICATION',
          title: 'Wackelig oder echt?',
          prompt: 'Ordne jede Beobachtung zu.',
          payload: {
            kind: 'classification',
            instruction: 'Liegt eher ein wackeliger Test vor oder ein echter Fehler im Code?',
            categories: [
              { id: 'wackelig', label: 'Wackeliger Test' },
              { id: 'echt', label: 'Echter Fehler im Code' },
            ],
            items: [
              {
                id: 'reihenfolge',
                text: 'Ein Test scheitert nur, wenn ein bestimmter anderer Test vor ihm läuft.',
                correctCategoryId: 'wackelig',
                feedback:
                  'Der Test hängt von etwas ab, das ein anderer Test hinterlässt. Das ist eine häufige Ursache für wackelige Tests.',
              },
              {
                id: 'warten',
                text: 'Ein Test wartet fest zwei Sekunden auf eine Antwort. Ist der Rechner ausgelastet, kommt sie erst nach drei.',
                correctCategoryId: 'wackelig',
                feedback:
                  'Feste Wartezeiten reichen mal und mal nicht. Besser wartet der Test, bis die Antwort wirklich da ist.',
              },
              {
                id: 'gleichzeitig',
                text: 'Zwei Tests schreiben gleichzeitig in dieselbe Datei und überschreiben sich manchmal.',
                correctCategoryId: 'wackelig',
                feedback:
                  'Gleichzeitige Abläufe ohne Absprache. Ob es klappt, hängt davon ab, wer zuerst schreibt.',
              },
              {
                id: 'preis',
                text: 'Seit einer Änderung an der Preisberechnung scheitert ein Test bei jedem Lauf.',
                correctCategoryId: 'echt',
                feedback:
                  'Er scheitert immer, und zwar seit einer bestimmten Änderung. Das deutet auf einen echten Fehler hin.',
              },
              {
                id: 'version',
                text: 'Seit die Datumsbibliothek eine neue Version hat, scheitert ein Test bei jedem Lauf.',
                correctCategoryId: 'echt',
                feedback:
                  'Verlässlich rot nach einer Änderung an den Paketen. Der Code passt nicht mehr zur neuen Version.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Scheitert der Test immer, oder nur manchmal ohne Änderung am Code?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['wackeliger-test'],
        },
        {
          slug: 'cicd-was-wackeln-kostet',
          type: 'FILL_IN',
          title: 'Was ein wackeliger Test kostet',
          prompt:
            'Ein wackeliger Test scheitert bei 1 von 50 Läufen, ohne dass am Code etwas falsch ist. Die Pipeline läuft 400-mal im Monat. Jedes Mal, wenn sie rot ist, sieht jemand 10 Minuten nach.',
          payload: {
            kind: 'fillIn',
            template:
              'Wegen dieses Tests ist die Pipeline etwa {{blank:rot}}-mal im Monat rot. Das kostet im Monat etwa {{blank:minuten}} Minuten.',
            blanks: [
              {
                id: 'rot',
                accepted: ['8', 'acht'],
                description: 'wie oft die Pipeline im Monat wegen des Tests rot ist',
                wrongHint: '1 von 50 heißt: Bei 400 Läufen teilst du durch 50.',
              },
              {
                id: 'minuten',
                accepted: ['80', 'achtzig'],
                description: 'die Minuten, die das Nachsehen im Monat kostet',
                wrongHint: 'Nimm die Zahl der roten Läufe mal 10 Minuten.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Rechne erst die roten Läufe aus, dann die Zeit.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['wackeliger-test'],
        },
        {
          slug: 'cicd-test-loeschen',
          type: 'TRANSFER',
          title: 'Den Test einfach löschen?',
          prompt: 'Was rätst du?',
          transferContext: 'Derselbe wackelige Test, jetzt am Tag vor einem Release.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Am Tag vor einem Release scheitert ein Test zum Bezahlen etwa bei jedem zehnten Lauf. Ein Kollege will ihn löschen, damit die Pipeline verlässlich grün wird.',
            options: [
              {
                id: 'loeschen',
                text: 'Den Test löschen. Er stört nur.',
                quality: 'problematic',
                feedback:
                  'Dann fehlt die Prüfung des Bezahlens ganz, auch für echte Fehler. Und niemand erinnert sich später daran, dass sie fehlt.',
              },
              {
                id: 'beiseite',
                text: 'Den Test vorübergehend beiseitestellen, eine zuständige Person und eine Frist festlegen und das Bezahlen vor dem Release einmal von Hand prüfen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Das Release ist abgesichert, und der Test kommt repariert zurück, statt still zu verschwinden.',
              },
              {
                id: 'automatisch',
                text: 'Die Pipeline bei Rot automatisch dreimal neu starten lassen.',
                quality: 'acceptable',
                feedback:
                  'Das überbrückt den Tag. Es verdeckt aber auch andere Fehler, die nur manchmal auftreten, und wird leicht zur Dauerlösung.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was soll der Test eigentlich schützen, und wer kümmert sich nach dem Release darum?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['wackeliger-test', 'roter-hauptzweig'],
        },
      ],
    },
    // ---------------------------------------------------------------- 3
    {
      slug: 'pruefungen-die-mitlaufen',
      title: 'Prüfungen, die mitlaufen',
      learningObjectives: [
        'Du kannst erklären, warum eine Pipeline fremde Pakete in festgeschriebener Version mit Prüfsumme lädt.',
        'Du kannst festlegen, wann eine Änderung an Prompt oder Modell automatisch die Testsammlung durchlaufen muss.',
      ],
      everydayProblem:
        'Ein Assistent der Stadtwerke beantwortet Fragen zu Abschlägen. Eine Entwicklerin kürzt seinen Prompt um zwei Sätze, weil er zu lang wirkte. Die Pipeline ist grün, denn sie prüft nur den Code. Eine Woche später nennt der Assistent bei jeder dritten Frage die falsche Ansprechperson.',
      mentalModel:
        'Eine Pipeline prüft nur, was man ihr aufträgt. Zwei Lücken sind häufig. Die erste sind fremde Pakete: Steht nur eine ungefähre Version fest, lädt jeder Lauf vielleicht etwas anderes. Eine Sperrdatei hält Version und Prüfsumme fest, und ein Update kommt als eigener Pull Request. Die zweite sind KI-Teile: Prompt, Modellversion und Einstellungen gehören zum Code. Ändert sich eins davon, läuft die Testsammlung. Die Schwelle steht vorher fest.',
      workedExample: {
        summary: 'Das Team der Stadtwerke baut die Pipeline aus.',
        annotations: [
          {
            step: 1,
            text: 'Die Testsammlung aus 120 echten, geschwärzten Fragen läuft jetzt bei jeder Änderung an Prompt, Modellversion oder Einstellungen.',
          },
          {
            step: 2,
            text: 'Die Schwelle steht vorher fest: mindestens 114 von 120 richtig und keine falsche Ansprechperson.',
          },
          {
            step: 3,
            text: 'Mit dem gekürzten Prompt sind es 101 von 120. Die Pipeline stoppt und zeigt die 19 falschen Antworten.',
          },
          {
            step: 4,
            text: 'Die Entwicklerin nimmt einen der beiden Sätze zurück. Jetzt sind es 116 von 120, ohne falsche Ansprechperson.',
          },
          {
            step: 5,
            text: 'Neue Versionen fremder Pakete kommen nur noch als eigener Pull Request mit geänderter Sperrdatei.',
          },
        ],
        outcome:
          'Der Fehler fällt jetzt vor der Auslieferung auf statt eine Woche danach. Die Pipeline braucht dafür 6 Minuten länger.',
      },
      reflectionPrompts: [
        'Welche Teile deiner Anwendung ändern ihr Verhalten, ohne dass sich eine Zeile Code ändert?',
        'Woher weiß deine Pipeline, welche Version eines fremden Pakets sie lädt?',
      ],
      commonMistakes: [
        {
          mistake: 'Fremde Pakete mit „neueste Version“ angeben.',
          why: 'Dann lädt jeder Lauf vielleicht etwas anderes. Ein Fehler taucht auf, ohne dass jemand etwas geändert hat.',
          fix: 'Versionen und Prüfsummen in einer Sperrdatei festhalten und Updates als eigenen Pull Request durchsehen.',
        },
        {
          mistake: 'Prompt und Modellversion außerhalb der Pipeline ändern.',
          why: 'Dann prüft niemand, ob die Antworten noch stimmen. Und keiner sieht, was sich wann geändert hat.',
          fix: 'Prompt, Modellversion und Einstellungen ins Repository legen. Jede Änderung daran startet die Testsammlung.',
        },
        {
          mistake: 'Die Schwelle erst festlegen, wenn das Ergebnis da ist.',
          why: 'Dann passt man sie leicht dem Ergebnis an.',
          fix: 'Die Schwelle vorher aufschreiben, wie bei jeder Freigabe.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['abhaengigkeiten-festschreiben', 'ki-aenderung-pruefen'],
      supportingConceptSlugs: ['testsammlung', 'freigabeschwelle'],
      prerequisiteConceptSlugs: ['pipeline-als-code', 'erfundene-pakete', 'freigabeschwelle'],
      exercises: [
        {
          slug: 'cicd-neueste-version',
          type: 'INTERPRETATION',
          title: 'Was ändert diese Zeile?',
          prompt: 'Jemand schlägt diese Änderung an der Liste der fremden Pakete vor.',
          payload: {
            kind: 'interpretation',
            ansicht: {
              art: 'diff',
              pfad: 'pakete.txt',
              zeilen: [
                { marke: 'kontext', text: 'Paket für PDF-Rechnungen: Version 3.2.0' },
                { marke: 'weg', text: 'Paket für Datumsangaben: Version 2.4.1' },
                { marke: 'hinzu', text: 'Paket für Datumsangaben: neueste Version' },
              ],
            },
            frage: 'Was bedeutet diese Änderung für die Pipeline?',
            options: [
              {
                id: 'gleich',
                text: 'Nichts. Die Pipeline lädt weiter dieselbe Version.',
                feedback:
                  'Das gilt nur, bis eine neue Version erscheint. Ab dann lädt die Pipeline sie, ohne dass jemand sie geprüft hat.',
              },
              {
                id: 'jedes-mal',
                text: 'Jeder Lauf lädt die gerade neueste Version. Ein Lauf kann scheitern, ohne dass ihr etwas geändert habt, und fremder Code kommt ungeprüft herein.',
                feedback:
                  'Richtig. Mit fester Version und Prüfsumme lädt jeder Lauf dasselbe. Ein Update kommt dann als eigener Pull Request.',
              },
              {
                id: 'schneller',
                text: 'Die Pipeline wird schneller, weil sie keine Version mehr prüfen muss.',
                feedback:
                  'Schneller wird nichts. Es fällt nur eine Kontrolle weg, die vorher da war.',
              },
            ],
            correctOptionId: 'jedes-mal',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was passiert beim nächsten Lauf, wenn über Nacht eine neue Version erscheint?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine Sperrdatei hält Version und Prüfsumme fest, damit jeder Lauf dasselbe lädt.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['abhaengigkeiten-festschreiben'],
        },
        {
          slug: 'cicd-wann-testsammlung',
          type: 'MULTIPLE_CHOICE',
          title: 'Wann läuft die Testsammlung?',
          prompt:
            'Bei welchen Änderungen muss die Testsammlung des Assistenten der Stadtwerke laufen?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'prompt',
                text: 'Zwei Sätze im Prompt werden umformuliert.',
                feedback:
                  'Richtig. Schon kleine Änderungen am Prompt können die Antworten verändern.',
              },
              {
                id: 'modell',
                text: 'Das Team wechselt auf eine neuere Modellversion.',
                feedback:
                  'Richtig. Eine andere Modellversion kann dieselbe Frage anders beantworten.',
              },
              {
                id: 'einstellung',
                text: 'Eine Einstellung ändert sich, die steuert, wie zufällig die Antworten ausfallen.',
                feedback: 'Richtig. Auch Einstellungen gehören zu dem, was die Antworten bestimmt.',
              },
              {
                id: 'farbe',
                text: 'Das Chatfenster bekommt eine neue Farbe.',
                feedback:
                  'Das ändert keine Antwort. Hier reichen die üblichen Tests der Oberfläche.',
              },
              {
                id: 'impressum',
                text: 'Im Impressum der Website wird ein Tippfehler behoben.',
                feedback:
                  'Das berührt den Assistenten nicht. Die Testsammlung wäre hier verschwendete Zeit.',
              },
            ],
            correctOptionIds: ['prompt', 'modell', 'einstellung'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was bestimmt, welche Antwort der Assistent gibt?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['ki-aenderung-pruefen'],
        },
        {
          slug: 'cicd-update-als-pull-request',
          type: 'SINGLE_CHOICE',
          title: 'Eine neue Paketversion',
          prompt: 'Wie kommt die neue Version in euer Projekt?',
          payload: {
            kind: 'singleChoice',
            context:
              'Ein Programm meldet: Für das Paket, mit dem eure App PDF-Rechnungen erzeugt, gibt es eine neue Version. Sie schließt eine bekannte Schwachstelle.',
            options: [
              {
                id: 'pull-request',
                text: 'Als eigener Pull Request: Die Sperrdatei bekommt die neue Version und Prüfsumme, die Pipeline läuft, und jemand sieht durch.',
                feedback:
                  'Richtig. Die Lücke ist schnell zu, und trotzdem läuft die neue Version durch dieselben Prüfungen wie jede andere Änderung.',
              },
              {
                id: 'server',
                text: 'Direkt auf dem Server installieren, damit die Lücke sofort zu ist.',
                feedback:
                  'Dann läuft live ein Stand, den keine Pipeline geprüft hat. Beim nächsten Ausliefern ist die alte Version wieder da.',
              },
              {
                id: 'warten',
                text: 'Bis zum nächsten großen Release warten und dann alle Pakete zusammen erneuern.',
                feedback:
                  'So bleibt die bekannte Lücke wochenlang offen. Und viele Updates auf einmal sind schwer zu prüfen.',
              },
            ],
            correctOptionId: 'pull-request',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie kommt bei euch jede andere Änderung in den Livebetrieb?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['abhaengigkeiten-festschreiben'],
        },
        {
          slug: 'cicd-schwelle-senken',
          type: 'TRANSFER',
          title: 'Die Schwelle senken?',
          prompt: 'Was rätst du?',
          transferContext: 'Dieselbe Prüfung, jetzt mit Druck von oben.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Nach einem Wechsel der Modellversion meldet die Testsammlung 109 von 120 richtig. Vorher festgelegt waren 114. Die neue Version ist billiger, und die Leitung will sie bis Monatsende live haben.',
            options: [
              {
                id: 'senken',
                text: 'Die Schwelle auf 108 senken, damit die Pipeline grün wird.',
                quality: 'problematic',
                feedback:
                  'Dann misst die Schwelle nichts mehr. Sie folgt dem Ergebnis statt der Anforderung.',
              },
              {
                id: 'ansehen',
                text: 'Die 11 falschen Antworten ansehen, den Prompt für die neue Version anpassen und neu messen. Bleibt es unter 114, entscheidet die Leitung offen über das Risiko.',
                quality: 'optimal',
                feedback:
                  'Richtig. Die Schwelle bleibt, die Ursache wird gesucht, und eine Ausnahme ist eine sichtbare Entscheidung mit Namen.',
              },
              {
                id: 'bleiben',
                text: 'Bei der alten Modellversion bleiben, bis jemand Zeit hat.',
                quality: 'acceptable',
                feedback:
                  'Das ist sicher. Aber die Einsparung bleibt liegen, und die Leitung erfährt nicht, woran es hängt.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wofür steht die Schwelle, und wer darf eine Ausnahme verantworten?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['ki-aenderung-pruefen'],
        },
      ],
    },
    // ---------------------------------------------------------------- 4
    {
      slug: 'die-pipeline-schuetzen',
      title: 'Die Pipeline selbst schützen',
      learningObjectives: [
        'Du kannst die Rechte einer Pipeline so zuschneiden, dass jeder Schritt nur bekommt, was er braucht, und nur für die Dauer des Laufs.',
        'Du kannst erklären, warum ein Stand einmal gebaut und dann unverändert weitergereicht wird.',
      ],
      everydayProblem:
        'In der Pipeline eines Online-Shops steckt ein einziger Schlüssel. Er darf alles: Tests starten, in die Datenbank schreiben und live ausliefern. Er gilt seit drei Jahren. Jeder Pull Request läuft mit ihm, auch einer von außerhalb der Firma.',
      mentalModel:
        'Eine Pipeline ist ein Programm mit viel Macht: Sie liest Code, kennt Schlüssel und kann ausliefern. Deshalb bekommt jeder Schritt nur die Rechte, die er braucht, und nur für die Dauer des Laufs. Zugänge, die nach Minuten ablaufen, sind besser als Schlüssel, die jahrelang gelten. Pull Requests von außen laufen ohne Schlüssel oder erst nach Freigabe. Was live geht, wird einmal gebaut, mit einer Stückliste versehen und unverändert weitergereicht.',
      workedExample: {
        summary: 'Das Shop-Team teilt die Rechte auf.',
        annotations: [
          {
            step: 1,
            text: 'Tests und Prüfungen laufen ganz ohne Schlüssel. Sie brauchen keinen.',
          },
          {
            step: 2,
            text: 'Der Schritt, der live ausliefert, bekommt für jeden Lauf einen neuen Zugang. Er gilt 15 Minuten und nur für diesen Schritt.',
          },
          {
            step: 3,
            text: 'Pull Requests von außerhalb der Firma starten erst, wenn jemand aus dem Team sie freigegeben hat.',
          },
          {
            step: 4,
            text: 'Der Stand wird einmal gebaut. Dazu entsteht eine Stückliste: welche Pakete in welcher Version drin sind. Testumgebung und Livebetrieb bekommen genau diesen Stand.',
          },
          {
            step: 5,
            text: 'Der alte Schlüssel wird gesperrt, nicht nur gelöscht.',
          },
        ],
        outcome:
          'Gerät ein Zugang doch einmal in falsche Hände, ist er nach Minuten wertlos und kann nur einen Schritt. Und bei jeder neuen Schwachstelle sieht das Team, ob das Paket im Livebetrieb steckt.',
      },
      reflectionPrompts: [
        'Welche Schlüssel kennt deine Pipeline, und welcher Schritt braucht sie wirklich?',
        'Könntest du heute sagen, welche Pakete in dem Stand stecken, der gerade live läuft?',
      ],
      commonMistakes: [
        {
          mistake: 'Ein Schlüssel für alles und für immer.',
          why: 'Wird er bekannt, kann jemand alles, was die Pipeline kann, und das ohne Ende.',
          fix: 'Rechte je Schritt zuschneiden und Zugänge nutzen, die nach dem Lauf ablaufen.',
        },
        {
          mistake: 'Für den Livebetrieb neu bauen.',
          why: 'Dann läuft live ein anderer Stand als der geprüfte, etwa mit einer neueren Paketversion.',
          fix: 'Einmal bauen und denselben Stand in Testumgebung und Livebetrieb ausliefern.',
        },
        {
          mistake: 'Fremde Pull Requests mit allen Schlüsseln laufen lassen.',
          why: 'Ein fremder Pull Request kann auch die Beschreibung der Pipeline ändern. Liefe sie mit Schlüsseln, kämen Fremde an diese heran.',
          fix: 'Fremde Pull Requests ohne Schlüssel laufen lassen oder erst nach einer Freigabe aus dem Team.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['pipeline-rechte', 'einmal-bauen'],
      supportingConceptSlugs: ['geheimnisse-draussen'],
      prerequisiteConceptSlugs: [
        'pipeline-als-code',
        'geheimnisse-draussen',
        'abhaengigkeiten-festschreiben',
      ],
      exercises: [
        {
          slug: 'cicd-welche-rechte',
          type: 'CLASSIFICATION',
          title: 'Welcher Schritt braucht welche Rechte?',
          prompt: 'Ordne jeden Schritt zu.',
          payload: {
            kind: 'classification',
            instruction: 'Braucht der Schritt einen Zugang, und wenn ja, welchen?',
            categories: [
              { id: 'keiner', label: 'Braucht keinen Schlüssel' },
              { id: 'kurz', label: 'Braucht einen kurzen Zugang nur für diesen Schritt' },
            ],
            items: [
              {
                id: 'tests',
                text: 'Die kleinen Tests ausführen',
                correctCategoryId: 'keiner',
                feedback: 'Tests prüfen Code. Dafür braucht es keinen Zugang zu irgendetwas.',
              },
              {
                id: 'format',
                text: 'Die Formatierung prüfen',
                correctCategoryId: 'keiner',
                feedback: 'Reine Prüfung am Code, ohne jeden Zugang.',
              },
              {
                id: 'suche',
                text: 'Nach eingecheckten Schlüsseln suchen',
                correctCategoryId: 'keiner',
                feedback: 'Die Suche liest nur den Code. Sie braucht selbst keinen Schlüssel.',
              },
              {
                id: 'ablegen',
                text: 'Den gebauten Stand im Ablageort der Firma speichern',
                correctCategoryId: 'kurz',
                feedback:
                  'Dafür braucht es ein Schreibrecht, aber nur für den Ablageort und nur für diesen Lauf.',
              },
              {
                id: 'live',
                text: 'Den geprüften Stand live ausliefern',
                correctCategoryId: 'kurz',
                feedback:
                  'Der mächtigste Schritt. Er bekommt einen Zugang, der nur ihn erlaubt und nach Minuten abläuft.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Liest der Schritt nur Code, oder verändert er etwas außerhalb der Pipeline?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['pipeline-rechte'],
        },
        {
          slug: 'cicd-fremder-pull-request',
          type: 'SCENARIO_DECISION',
          title: 'Ein Pull Request von außen',
          prompt: 'Wie soll die Pipeline damit umgehen?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Euer Projekt ist öffentlich. Eine unbekannte Person reicht einen Pull Request ein. Er korrigiert einen Tippfehler und ändert nebenbei die Beschreibung der Pipeline.',
            options: [
              {
                id: 'freigabe',
                text: 'Die Pipeline startet erst nach Freigabe. Vorher liest jemand aus dem Team die Änderung an der Pipeline.',
                quality: 'optimal',
                feedback:
                  'Richtig. Hilfe von außen bleibt willkommen, aber kein fremder Code läuft mit euren Schlüsseln, bevor ihn jemand gelesen hat.',
              },
              {
                id: 'sofort',
                text: 'Die Pipeline läuft sofort mit allen Schlüsseln, wie bei jedem Pull Request.',
                quality: 'problematic',
                feedback:
                  'Dann führt die Pipeline die geänderte Beschreibung aus, und zwar mit euren Schlüsseln. Was darin steht, hat niemand gelesen.',
              },
              {
                id: 'ablehnen',
                text: 'Alle Pull Requests von außen grundsätzlich ablehnen.',
                quality: 'acceptable',
                feedback:
                  'Das ist sicher. Aber ein öffentliches Projekt verliert damit die Hilfe, für die es öffentlich ist.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wessen Anweisungen führt die Pipeline aus, wenn sie diesen Pull Request startet?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['pipeline-rechte'],
        },
        {
          slug: 'cicd-einmal-bauen-ablauf',
          type: 'ORDERING',
          title: 'Vom Merge bis live',
          prompt: 'In welcher Reihenfolge kommt ein Stand in den Livebetrieb?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die fünf Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'testumgebung', text: 'Genau diesen Stand auf die Testumgebung ausliefern' },
              { id: 'live', text: 'Denselben Stand live ausliefern' },
              { id: 'merge', text: 'Den Pull Request in den Hauptzweig übernehmen' },
              { id: 'pruefen', text: 'Auf der Testumgebung prüfen' },
              { id: 'bauen', text: 'Den Stand einmal bauen und die Stückliste erzeugen' },
            ],
            correctOrder: ['merge', 'bauen', 'testumgebung', 'pruefen', 'live'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie oft wird gebaut, wenn live genau das laufen soll, was geprüft wurde?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['einmal-bauen'],
        },
        {
          slug: 'cicd-schwachstelle-freitag',
          type: 'TRANSFER',
          title: 'Freitagabend, eine Schwachstelle',
          prompt: 'Was tust du zuerst?',
          transferContext: 'Die Stückliste, jetzt an einem Freitagabend.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Am Freitagabend wird eine schwere Schwachstelle in einem verbreiteten Paket für Protokolldateien bekannt. Die Leitung fragt, ob euer Shop betroffen ist.',
            options: [
              {
                id: 'stueckliste',
                text: 'In der Stückliste des Stands nachsehen, der gerade live läuft.',
                quality: 'optimal',
                feedback:
                  'Richtig. In wenigen Minuten steht fest, ob und in welcher Version das Paket drinsteckt. Dann weißt du, ob gehandelt werden muss.',
              },
              {
                id: 'suchen',
                text: 'Alle Repositories nach dem Namen des Pakets durchsuchen.',
                quality: 'acceptable',
                feedback:
                  'Das geht, dauert aber. Es zeigt auch nicht sicher, was gerade live läuft, denn Pakete kommen oft über andere Pakete herein.',
              },
              {
                id: 'abschalten',
                text: 'Vorsichtshalber den ganzen Shop bis Montag abschalten.',
                quality: 'problematic',
                feedback:
                  'Ohne zu wissen, ob ihr betroffen seid, kostet das ein ganzes Wochenende Umsatz. Erst nachsehen, dann entscheiden.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wo steht, welche Pakete im Live-Stand stecken?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['einmal-bauen'],
        },
      ],
    },
    // ---------------------------------------------------------------- 5
    {
      slug: 'schrittweise-ausliefern',
      title: 'Schrittweise ausliefern und messen',
      learningObjectives: [
        'Du kannst eine Änderung erst einem kleinen Teil geben, sie mit dem Rest vergleichen und rechtzeitig zurücknehmen.',
        'Du kannst mit wenigen Kennzahlen zeigen, ob ein Team schneller und trotzdem verlässlich ausliefert.',
      ],
      everydayProblem:
        'Ein Reiseportal liefert jeden Donnerstag alles auf einmal an alle aus. Nach dem letzten Release scheitert jede fünfte Suche. Bis jemand die Ursache findet, vergehen zwei Stunden. In dieser Zeit sind alle Kund:innen betroffen.',
      mentalModel:
        'Statt eine Änderung allen gleichzeitig zu geben, bekommt sie erst ein kleiner Teil, etwa 5 Prozent. Für eine feste Zeit vergleicht das Team wenige Kennzahlen mit dem Rest, etwa Fehlerquote und Antwortzeit. Sind sie schlechter, geht es sofort zurück auf den vorigen Stand. Zurücknehmen ist dabei ein normaler Weg, kein Notfall. Ob das Ganze wirkt, zeigen zwei Seiten: wie schnell Änderungen live sind und wie oft eine Auslieferung danebengeht.',
      workedExample: {
        summary: 'Das Reiseportal liefert die nächste Änderung schrittweise aus.',
        annotations: [
          {
            step: 1,
            text: 'Die neue Suche geht zuerst an 5 Prozent der Anfragen, für 30 Minuten.',
          },
          {
            step: 2,
            text: 'Verglichen werden zwei Zahlen mit dem Rest: der Anteil gescheiterter Suchen und die Antwortzeit.',
          },
          {
            step: 3,
            text: 'Nach 10 Minuten scheitern beim kleinen Teil 20 Prozent der Suchen, beim Rest so gut wie keine. Die Auslieferung stoppt von selbst und geht zurück auf den vorigen Stand.',
          },
          {
            step: 4,
            text: 'Auf alle Suchen gerechnet scheiterte durch den Fehler 1 Prozent, nicht 20 Prozent wie in der Vorwoche.',
          },
          {
            step: 5,
            text: 'Am nächsten Tag geht die reparierte Fassung an 5, dann an 25, dann an 100 Prozent.',
          },
        ],
        outcome:
          'Ein ähnlicher Fehler wie in der Vorwoche traf diesmal wenige Kund:innen für 10 Minuten statt alle für zwei Stunden.',
      },
      reflectionPrompts: [
        'Wie lange dauert es bei euch, einen fehlerhaften Stand zurückzunehmen?',
        'Welche zwei Zahlen würden dir nach einer Auslieferung zuerst zeigen, dass etwas schiefgeht?',
      ],
      commonMistakes: [
        {
          mistake: 'Alles auf einmal an alle ausliefern.',
          why: 'Ein Fehler trifft dann sofort alle. Und unter diesem Druck wird die Fehlersuche schwerer.',
          fix: 'Erst einen kleinen Anteil für eine feste Zeit, mit klaren Grenzen fürs Zurücknehmen.',
        },
        {
          mistake: 'Zu viele Kennzahlen vergleichen.',
          why: 'Bei vielen Zahlen weicht fast immer eine zufällig ab. Dann stoppt jede Auslieferung, oder das Team hört auf hinzusehen.',
          fix: 'Wenige Zahlen wählen, die echte Probleme der Nutzer:innen zeigen, etwa Fehlerquote und Antwortzeit.',
        },
        {
          mistake: 'Nur messen, wie schnell ausgeliefert wird.',
          why: 'Schneller ist nur ein Gewinn, wenn nicht gleichzeitig mehr schiefgeht. Gerade bei viel KI-Einsatz ist das ein bekanntes Muster.',
          fix: 'Immer beide Seiten ansehen: wie schnell Änderungen live sind und wie oft eine Auslieferung zurückgenommen oder nachgebessert werden muss.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['schrittweise-ausliefern', 'lieferkennzahlen'],
      supportingConceptSlugs: ['nutzen-messen'],
      prerequisiteConceptSlugs: ['einmal-bauen', 'roter-hauptzweig', 'nutzen-messen'],
      exercises: [
        {
          slug: 'cicd-anteil-rechnen',
          type: 'FILL_IN',
          title: 'Wie viele trifft der Fehler?',
          prompt:
            'Eine neue Fassung geht zuerst an 10 Prozent der Anfragen. Bei ihr scheitern 30 Prozent der Anfragen, beim Rest keine.',
          payload: {
            kind: 'fillIn',
            template:
              'Auf alle Anfragen gerechnet scheitern {{blank:gesamt}} Prozent. Hätte das Team gleich an alle ausgeliefert, wären es {{blank:alle}} Prozent gewesen.',
            blanks: [
              {
                id: 'gesamt',
                accepted: ['3', 'drei'],
                description: 'der Anteil gescheiterter Anfragen, auf alle Anfragen gerechnet',
                wrongHint: '30 Prozent von 10 Prozent der Anfragen. Rechne 10 mal 30 durch 100.',
              },
              {
                id: 'alle',
                accepted: ['30', 'dreißig', 'dreissig'],
                description:
                  'der Anteil gescheiterter Anfragen, wenn alle die neue Fassung bekämen',
                wrongHint: 'Dann bekämen alle die Fassung, bei der 30 Prozent scheitern.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Nur der kleine Teil bekommt die neue Fassung. Welcher Anteil davon scheitert?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['schrittweise-ausliefern'],
        },
        {
          slug: 'cicd-delivery-oder-deployment',
          type: 'SINGLE_CHOICE',
          title: 'Wie heißt das?',
          prompt: 'Welcher Begriff passt?',
          payload: {
            kind: 'singleChoice',
            context:
              'Bei einem Team ist jeder Stand im Hauptzweig fertig zum Ausliefern. Live geht er aber erst, wenn jemand auf einen Knopf drückt.',
            options: [
              {
                id: 'delivery',
                text: 'Continuous Delivery: Jeder Stand kann jederzeit live gehen. Wann, entscheidet ein Mensch.',
                feedback:
                  'Richtig. Die Pipeline sorgt dafür, dass es jederzeit geht. Den Zeitpunkt wählt das Team.',
              },
              {
                id: 'deployment',
                text: 'Continuous Deployment: Jeder grüne Stand geht automatisch live.',
                feedback:
                  'Dann gäbe es keinen Knopf. Jeder Stand, der alle Prüfungen besteht, ginge von selbst live.',
              },
              {
                id: 'integration',
                text: 'Continuous Integration: Alle führen ihre Änderungen oft im Hauptzweig zusammen.',
                feedback:
                  'Das ist die Grundlage für beides. Über das Ausliefern sagt es aber noch nichts.',
              },
            ],
            correctOptionId: 'delivery',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer entscheidet hier, wann ein Stand live geht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['schrittweise-ausliefern'],
        },
        {
          slug: 'cicd-tempo-oder-stabilitaet',
          type: 'CLASSIFICATION',
          title: 'Tempo oder Stabilität?',
          prompt: 'Ordne jede Kennzahl zu.',
          payload: {
            kind: 'classification',
            instruction: 'Was zeigt die Kennzahl vor allem?',
            categories: [
              { id: 'tempo', label: 'Wie schnell ausgeliefert wird' },
              { id: 'stabil', label: 'Wie verlässlich ausgeliefert wird' },
            ],
            items: [
              {
                id: 'dauer',
                text: 'Die Zeit vom Commit bis in den Livebetrieb',
                correctCategoryId: 'tempo',
                feedback: 'Sie zeigt, wie lange eine Änderung bis zu den Nutzer:innen braucht.',
              },
              {
                id: 'haeufigkeit',
                text: 'Die Zahl der Auslieferungen pro Woche',
                correctCategoryId: 'tempo',
                feedback:
                  'Häufiges Ausliefern heißt meist kleine Schritte und schnelle Rückmeldung.',
              },
              {
                id: 'fehlquote',
                text: 'Der Anteil der Auslieferungen, die zurückgenommen oder sofort nachgebessert werden müssen',
                correctCategoryId: 'stabil',
                feedback: 'Er zeigt, wie oft eine Auslieferung danebengeht.',
              },
              {
                id: 'ungeplant',
                text: 'Der Anteil ungeplanter Auslieferungen, die nur wegen eines Fehlers im Betrieb nötig wurden',
                correctCategoryId: 'stabil',
                feedback: 'Viel ungeplante Nacharbeit heißt: Es geht zu oft etwas schief.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Misst die Zahl Zeit und Menge, oder misst sie, was schiefging?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['lieferkennzahlen'],
        },
        {
          slug: 'cicd-schneller-aber',
          type: 'TRANSFER',
          title: 'Schneller, aber',
          prompt: 'Was rätst du der Leitung?',
          transferContext: 'Die Kennzahlen, jetzt nach der Einführung eines KI-Assistenten.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Seit das Team einen KI-Assistenten nutzt, liefert es 14 statt 8 Mal im Monat aus. Zurückgenommen oder sofort nachgebessert werden mussten 4 statt 1 dieser Auslieferungen. Die Leitung will den Assistenten jetzt in allen Teams einführen.',
            options: [
              {
                id: 'einfuehren',
                text: 'Sofort überall einführen. Fast doppelt so viele Auslieferungen sprechen für sich.',
                quality: 'problematic',
                feedback:
                  'Das sieht nur eine Seite. Der Anteil der Auslieferungen, die danebengehen, ist mehr als doppelt so hoch.',
              },
              {
                id: 'beide',
                text: 'Beide Seiten zeigen: Das Tempo ist gestiegen, aber der Anteil fehlgeschlagener Auslieferungen auch, von etwa 13 auf etwa 29 Prozent. Erst Pipeline und Durchsicht nachziehen, dann ausweiten.',
                quality: 'optimal',
                feedback:
                  'Richtig. Eine große Befragung von 2025 mit fast 5.000 Fachleuten fand dasselbe Muster: Mehr KI-Einsatz ging mit mehr Tempo einher, aber auch mit weniger stabilen Auslieferungen.',
              },
              {
                id: 'abschaffen',
                text: 'Den Assistenten wieder abschaffen, weil mehr schiefgeht.',
                quality: 'acceptable',
                feedback:
                  'Das verschenkt den Gewinn an Tempo, statt die Ursache anzugehen. Oft fehlen Prüfungen, die mit der Menge an Änderungen mitwachsen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Rechne für vorher und nachher aus, welcher Anteil der Auslieferungen danebenging.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['lieferkennzahlen'],
        },
      ],
    },
  ],
};
