import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 17: KI-Governance in Deutschland, Österreich und der Schweiz. Von der
 * Frage, was überhaupt Gesetz ist, über Einstufung, menschliche Aufsicht und
 * Beteiligung bis zu den drei Ländern und dem laufenden Betrieb.
 *
 * Steht im Kurs am Ende, setzt aber nur `ki-verantwortung` voraus. So passt das
 * Modul auch in die Pfade für Governance und für Entscheider:innen.
 *
 * Aussagen zum Recht sind als Fakt, Auslegung oder Empfehlung gekennzeichnet.
 * Rechtsstand 17. Dezember 2026, geprüft an den Primärquellen in
 * docs/QUELLEN.md (Stufe 17). Einstufung EVOLVING: spätestens zum nächsten
 * Prüftermin und bei jeder Gesetzesänderung neu prüfen. Betriebe, Personen und
 * Zahlen sind erfunden. Informations- und Lerninhalt, keine Rechtsberatung.
 */
export const kiGovernanceModule: ModuleDraft = {
  slug: 'ki-governance',
  title: 'KI-Governance in Deutschland, Österreich und der Schweiz',
  summary:
    'Welche Regeln für KI in deiner Firma gelten und was davon nur ein guter Rat ist. Du lernst, Einsätze zu erfassen und einzustufen, Menschen wirklich entscheiden zu lassen und vor dem Start die Richtigen zu fragen. Zum Schluss geht es um die Unterschiede zwischen den drei Ländern und um den Alltag danach.',
  rationale:
    'Wer KI in einer Firma einführt, hört viele Behauptungen darüber, was Pflicht ist. Manche stimmen, manche sind veraltet, und manche waren nie Gesetz. Das Modul trennt deshalb Fakt, Auslegung und Empfehlung. Es ist Informations- und Lerninhalt, keine individuelle Rechtsberatung. Stand der Rechtslage: 17. Dezember 2026.',
  prerequisiteModuleSlugs: ['ki-verantwortung'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'was-gilt-und-was-ist-rat',
      title: 'Was gilt und was ist nur Rat?',
      learningObjectives: [
        'Du kannst bei einer Aussage über KI-Regeln unterscheiden, ob sie Gesetz, Auslegung oder Empfehlung ist.',
        'Du kannst die KI-Einsätze deiner Firma in einem Verzeichnis festhalten, das bei der Prüfung hilft.',
      ],
      everydayProblem:
        'In der Besprechung sagt jemand: „Für jedes KI-Werkzeug brauchen wir eine Genehmigung, das steht im Gesetz.“ Eine Kollegin hat dagegen gelesen, ein Formular reiche aus. Beide klingen sicher. Wo das steht, können beide nicht sagen.',
      mentalModel:
        'Stell dir drei Schubladen vor. In der ersten liegen Fakten: Das steht so im Gesetz, und du kannst die Stelle zeigen. In der zweiten liegen Auslegungen: So verstehen Gerichte und Behörden den Text. EU-Recht legt nur der Gerichtshof der Europäischen Union verbindlich aus. In der dritten liegen Empfehlungen: Das ist klug, aber kein Gesetz verlangt es. Ordne jede Aussage zuerst ein. Damit du weißt, worauf die Regeln bei euch treffen, brauchst du außerdem ein KI-Verzeichnis, also eine Liste eurer KI-Einsätze. Rechtsstand: 17. Dezember 2026, keine Rechtsberatung.',
      workedExample: {
        summary: 'Eine Hausverwaltung mit 60 Beschäftigten legt ihr KI-Verzeichnis an.',
        annotations: [
          {
            step: 1,
            text: 'Sammeln: Jede Abteilung meldet, wo KI mitarbeitet. Auch Zusatzfunktionen in vorhandener Software zählen. Erwartet hatte die Geschäftsführung zwei Einsätze. Es sind sieben.',
          },
          {
            step: 2,
            text: 'Eintragen: Jeder Einsatz bekommt eine Zeile. Darin stehen der Zweck, die Art der Daten, die Menschen, die das Ergebnis betrifft, und eine verantwortliche Person.',
          },
          {
            step: 3,
            text: 'Fakt: Die DSGVO verlangt ein Verzeichnis der Tätigkeiten, bei denen Personendaten verarbeitet werden (Art. 30). Ein regelmäßiger KI-Einsatz mit solchen Daten gehört hinein.',
          },
          {
            step: 4,
            text: 'Empfehlung: Eine Liste aller KI-Einsätze verlangt die KI-Verordnung von Betreibern nicht. Die Hausverwaltung führt sie trotzdem. Ohne Überblick kann sie nicht prüfen, welche Pflichten sie hat.',
          },
          {
            step: 5,
            text: 'Auslegung: Zu einer Frage findet das Team nur eine Leitlinie der EU-Kommission. Es trägt sie auch als Leitlinie ein, mit Fundstelle und Datum. Sie hilft, bindet aber kein Gericht.',
          },
        ],
        outcome:
          'Fünf Einsätze kannte vorher niemand in der Geschäftsführung. Einer davon schlägt vor, welche Mietinteressenten einen Termin bekommen. Den sieht sich das Team als Erstes genauer an.',
      },
      reflectionPrompts: [
        'Welche KI-Funktion in eurer Software ist irgendwann einfach dazugekommen, ohne dass jemand sie freigegeben hat?',
        'Welche Regel über KI hast du zuletzt gehört, ohne dass jemand die Stelle nennen konnte?',
      ],
      commonMistakes: [
        {
          mistake: 'Eine Checkliste aus dem Internet für das Gesetz halten.',
          why: 'Viele Checklisten mischen Pflichten und Ratschläge, und oft fehlt das Datum. Die KI-Verordnung wurde zum Beispiel erst im Juli 2026 geändert.',
          fix: 'Zu jedem Punkt die Fundstelle suchen und in der aktuellen Fassung nachlesen.',
        },
        {
          mistake: 'Eine Empfehlung als Pflicht ausgeben, damit sich alle daran halten.',
          why: 'Fällt das auf, glaubt dir auch bei den echten Pflichten niemand mehr.',
          fix: 'Offen sagen: Das verlangt kein Gesetz. Wir machen es trotzdem, und zwar aus diesem Grund.',
        },
        {
          mistake: 'Im Verzeichnis nur die Namen der Werkzeuge sammeln.',
          why: 'Dasselbe Werkzeug kann harmlos oder heikel sein. Das hängt davon ab, wofür es jemand benutzt.',
          fix: 'Für jeden Zweck eine eigene Zeile anlegen, auch wenn das Werkzeug dasselbe ist.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['fakt-auslegung-empfehlung', 'ki-verzeichnis'],
      supportingConceptSlugs: ['ki-kompetenz'],
      prerequisiteConceptSlugs: ['ki-verordnung-risikostufen', 'vertrauliche-eingaben'],
      exercises: [
        {
          slug: 'gov-drei-schubladen',
          type: 'CLASSIFICATION',
          title: 'Drei Schubladen',
          prompt: 'In welche Schublade gehört jede Aussage?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Aussage zu.',
            categories: [
              { id: 'fakt', label: 'Fakt: steht im Gesetz' },
              { id: 'auslegung', label: 'Auslegung: so wird es verstanden' },
              { id: 'empfehlung', label: 'Empfehlung: guter Rat' },
            ],
            items: [
              {
                id: 'emotionen',
                text: 'Art. 5 der KI-Verordnung verbietet es, Gefühle von Beschäftigten am Arbeitsplatz per KI zu erkennen, außer für Medizin und Sicherheit.',
                correctCategoryId: 'fakt',
                feedback: 'Die Stelle ist genannt, und dort steht es auch.',
              },
              {
                id: 'termin',
                text: 'Seht euch jeden KI-Einsatz alle sechs Monate neu an.',
                correctCategoryId: 'empfehlung',
                feedback:
                  'Ein guter Rhythmus. So eine feste Frist steht aber in keinem der Gesetze aus diesem Modul.',
              },
              {
                id: 'leitlinie',
                text: 'Die EU-Kommission beschreibt in Leitlinien, was sie unter einer echten Prüfung von KI-Texten versteht.',
                correctCategoryId: 'auslegung',
                feedback:
                  'Leitlinien erklären, wie eine Behörde den Text liest. In diesen hier steht selbst, dass sie nicht verbindlich sind.',
              },
              {
                id: 'zeitdruck',
                text: 'Die deutschen Datenschutzbehörden schreiben in einer Orientierungshilfe, dass niemand KI-Vorschläge aus Zeitdruck ungeprüft übernehmen darf.',
                correctCategoryId: 'auslegung',
                feedback:
                  'Im Gesetz steht nichts von Zeitdruck. Die Behörden erklären damit, was sie unter einer menschlichen Entscheidung verstehen.',
              },
              {
                id: 'protokolle',
                text: 'Laut Art. 26 der KI-Verordnung heben Betreiber die Protokolle eines Hochrisiko-Systems, über die sie verfügen, mindestens sechs Monate auf.',
                correctCategoryId: 'fakt',
                feedback:
                  'Auch das ist nachzulesen. Ab wann es gilt, ist eine zweite Frage: für die Bereiche aus Anhang III ab dem 2. Dezember 2027.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wird ein Artikel genannt, erklärt jemand einen Artikel, oder gibt jemand einen Tipp?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['fakt-auslegung-empfehlung'],
        },
        {
          slug: 'gov-zeile-im-verzeichnis',
          type: 'MULTIPLE_CHOICE',
          title: 'Eine Zeile im Verzeichnis',
          prompt: 'Was gehört zu jedem KI-Einsatz in das Verzeichnis?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'eingaben',
                text: 'Alles, was Beschäftigte in das Werkzeug tippen',
                feedback:
                  'Damit entstünde eine neue Sammlung heikler Daten. Es reicht, welche Art von Daten hineinkommt.',
              },
              {
                id: 'zweck',
                text: 'Wofür das Ergebnis gebraucht wird',
                feedback: 'Richtig. Am Zweck hängt, welche Regeln gelten.',
              },
              {
                id: 'betroffene',
                text: 'Wen das Ergebnis betrifft',
                feedback:
                  'Richtig. Ein Speiseplan betrifft Menschen anders als ein Vorschlag, wer eine Wohnung bekommt.',
              },
              {
                id: 'beliebtheit',
                text: 'Wie gern das Team mit dem Werkzeug arbeitet',
                feedback: 'Schön zu wissen, aber für die Prüfung hilft es nicht.',
              },
              {
                id: 'verantwortlich',
                text: 'Wer für den Einsatz verantwortlich ist',
                feedback: 'Richtig. Geht etwas schief, muss klar sein, wen man anruft.',
              },
            ],
            correctOptionIds: ['zweck', 'betroffene', 'verantwortlich'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was müsstest du wissen, um zu entscheiden, ob ein Einsatz heikel ist?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['ki-verzeichnis'],
        },
        {
          slug: 'gov-stimmt-das',
          type: 'ORDERING',
          title: '„Das ist Pflicht“',
          prompt: 'Jemand behauptet, etwas sei Pflicht. Wie prüfst du das?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die vier Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'gilt', text: 'Prüfen, ob die Regel für eure Rolle und schon heute gilt.' },
              { id: 'eintragen', text: 'Das Ergebnis mit Datum ins Verzeichnis schreiben.' },
              { id: 'fundstelle', text: 'Nach der Fundstelle fragen.' },
              { id: 'lesen', text: 'Die Stelle in der aktuellen Fassung lesen.' },
            ],
            correctOrder: ['fundstelle', 'lesen', 'gilt', 'eintragen'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was brauchst du, bevor du überhaupt nachlesen kannst?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['fakt-auslegung-empfehlung', 'ki-verzeichnis'],
        },
        {
          slug: 'gov-siegel-im-prospekt',
          type: 'TRANSFER',
          title: 'Das Siegel im Prospekt',
          prompt: 'Was rätst du dem Chef?',
          transferContext: 'Dieselbe Prüfung, jetzt bei einem Werbeversprechen.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Sanitärbetrieb will ein Programm kaufen, das mit KI Angebote schreibt. Im Prospekt steht: „Mit unserem Siegel erfüllt ihr die KI-Verordnung.“ Der Chef möchte das Thema damit abhaken.',
            options: [
              {
                id: 'abhaken',
                text: 'Das Programm kaufen und das Siegel in den Ordner legen.',
                quality: 'problematic',
                feedback:
                  'Die eigenen Pflichten nimmt dem Betrieb kein Siegel ab. Er muss zum Beispiel selbst dafür sorgen, dass sich seine Leute mit KI auskennen.',
              },
              {
                id: 'nachfragen',
                text: 'Fragen, welche Artikel gemeint sind, dort nachlesen und den Einsatz selbst ins Verzeichnis eintragen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Vielleicht stimmt der Satz für den Anbieter sogar. Danach weiß der Chef, welche Pflichten beim Betrieb bleiben.',
              },
              {
                id: 'verzichten',
                text: 'Auf das Programm verzichten, weil die Werbung übertreibt.',
                quality: 'acceptable',
                feedback:
                  'Das ist sicher, aber voreilig. Angebote für Badezimmer sind vermutlich ein harmloser Zweck. Eine kurze Prüfung hätte das gezeigt.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Für wen kann der Anbieter etwas versprechen, und für wen nicht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['fakt-auslegung-empfehlung', 'ki-verzeichnis'],
        },
      ],
    },
    {
      slug: 'rolle-und-risiko-bestimmen',
      title: 'Rolle und Risiko bestimmen',
      learningObjectives: [
        'Du kannst erkennen, wann eine Firma vom Betreiber zum Anbieter wird.',
        'Du kannst einen Einsatz nach seinem Zweck einstufen und prüfen, ob eine Ausnahme greift.',
      ],
      everydayProblem:
        'Eine Spedition nutzt seit einem Jahr einen KI-Assistenten für Briefe und Protokolle. Jetzt soll er auch Bewerbungen bewerten. „Den haben wir doch längst freigegeben“, heißt es aus der Personalabteilung. Am Werkzeug hat sich wirklich nichts geändert. An den Regeln schon.',
      mentalModel:
        'Mit einem Küchenmesser schneidest du Brot. Am Flughafen nimmt man es dir ab, obwohl es dasselbe Messer ist. So denkt auch die KI-Verordnung: Es kommt darauf an, wofür du ein Werkzeug einsetzt. Steht der Zweck in Anhang III, etwa Bewerbungen, Prüfungen oder Kredite? Dann ist der Einsatz bis auf wenige Ausnahmen hochriskant. Und welche Rolle habt ihr? Wer ein gekauftes System wie vorgesehen nutzt, ist Betreiber. Wer ihm einen hochriskanten Zweck gibt, für den es nie gedacht war, gilt selbst als Anbieter und hat viel mehr Pflichten. Rechtsstand: 17. Dezember 2026, keine Rechtsberatung.',
      workedExample: {
        summary:
          'Die Spedition prüft drei Aufgaben, die der Assistent in der Personalabteilung übernehmen soll.',
        annotations: [
          {
            step: 1,
            text: 'Fakt: Bisher nutzt die Spedition den gekauften Assistenten so, wie der Hersteller es vorsieht. Damit ist sie Betreiber (Art. 3 Nr. 4).',
          },
          {
            step: 2,
            text: 'Fakt: Anhang III nennt bei der Personalauswahl das gezielte Schalten von Anzeigen und das Filtern und Bewerten von Bewerbungen. Eine Anzeige nur umzuformulieren steht dort nicht.',
          },
          {
            step: 3,
            text: 'Auslegung: Bewerbungen nach Stelle in Ordner zu legen gehört zur Auswahl, ist aber eine eng begrenzte Aufgabe. Für solche Hilfsaufgaben gibt es Ausnahmen (Art. 6 Abs. 3). Das Einordnen von Dokumenten nennt die Verordnung in ihren Erwägungsgründen selbst als Beispiel. Das Team hält eine Ausnahme deshalb für passend und schreibt auf, warum.',
          },
          {
            step: 4,
            text: 'Fakt: Bewerbungen mit Punkten zu bewerten ist ein Zweck aus Anhang III. Weil die Software dabei persönliche Eigenschaften bewertet, heißt das Profiling. Dann greift keine Ausnahme, selbst wenn am Ende ein Mensch entscheidet.',
          },
          {
            step: 5,
            text: 'Fakt: Laut Hersteller ist der Assistent dafür nicht gedacht. Mit dem neuen Zweck würde die Spedition selbst zum Anbieter eines Hochrisiko-Systems (Art. 25). Dasselbe gilt für Firmen, die so ein System unter eigenem Namen anbieten oder wesentlich verändern.',
          },
          {
            step: 6,
            text: 'Empfehlung: Vor jedem neuen Zweck fragt das Team beim Hersteller nach, wofür das System gedacht ist. Die Antwort kommt ins Verzeichnis.',
          },
        ],
        outcome:
          'Die ersten beiden Aufgaben übernimmt der Assistent. Bewertet werden Bewerbungen weiter von Menschen. Die Pflichten für Systeme nach Anhang III gelten zwar erst ab dem 2. Dezember 2027. Die DSGVO gilt aber schon heute.',
      },
      reflectionPrompts: [
        'Welches Werkzeug bei euch wird inzwischen für mehr benutzt, als anfangs geplant war?',
        'Woher wüsstest du, wofür der Hersteller sein System vorgesehen hat?',
      ],
      commonMistakes: [
        {
          mistake: 'Werkzeuge freigeben statt Zwecke.',
          why: 'Einen Assistenten für alles kann jemand auch für etwas Hochriskantes benutzen. Eine Freigabe für das ganze Werkzeug erlaubt das stillschweigend mit.',
          fix: 'Jeden Zweck einzeln freigeben. Wer einen neuen hat, meldet ihn vorher.',
        },
        {
          mistake: 'Sich darauf verlassen, dass am Ende ein Mensch entscheidet.',
          why: 'Für die Einstufung genügt das nicht. Ein System, das in einem Bereich aus Anhang III Menschen bewertet, ist immer hochriskant.',
          fix: 'Zuerst einstufen. Wie der Mensch prüft, kommt danach.',
        },
      ],
      estimatedMinutes: 13,
      primaryConceptSlugs: ['rollenwechsel-zum-anbieter', 'hochrisiko-einstufung'],
      supportingConceptSlugs: ['menschliche-verantwortung'],
      prerequisiteConceptSlugs: ['ki-verordnung-risikostufen', 'ki-verzeichnis'],
      exercises: [
        {
          slug: 'gov-zwecke-aus-anhang-drei',
          type: 'MULTIPLE_CHOICE',
          title: 'Was steht in Anhang III?',
          prompt: 'Welche Zwecke nennt Anhang III der KI-Verordnung als hochriskant?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'pruefung',
                text: 'Abschlussprüfungen an einer Berufsschule bewerten',
                feedback: 'Richtig, Nummer 3. Eine Note kann über den Berufsweg entscheiden.',
              },
              {
                id: 'kredit',
                text: 'Einschätzen, ob eine Privatperson einen Kredit zurückzahlt',
                feedback: 'Richtig, Nummer 5. Daran hängt, ob jemand einen Vertrag bekommt.',
              },
              {
                id: 'protokoll',
                text: 'Eine Besprechung zusammenfassen',
                feedback:
                  'Das steht nicht im Anhang. Was mit den Namen im Protokoll geschieht, regelt die DSGVO.',
              },
              {
                id: 'schichten',
                text: 'Aufgaben danach verteilen, wie sich Beschäftigte verhalten',
                feedback:
                  'Richtig, Nummer 4. Dort geht es nicht nur um Bewerbungen, sondern auch um Menschen, die schon im Betrieb arbeiten.',
              },
              {
                id: 'betrug',
                text: 'Betrug bei Kartenzahlungen aufdecken',
                feedback:
                  'Das klingt heikel. Nummer 5 nimmt das Aufdecken von Finanzbetrug aber ausdrücklich aus.',
              },
            ],
            correctOptionIds: ['pruefung', 'kredit', 'schichten'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Bei welchen Zwecken hängt der Weg eines Menschen vom Ergebnis ab?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Drei Antworten stimmen. Eine der beiden übrigen nimmt der Anhang ausdrücklich aus.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['hochrisiko-einstufung'],
        },
        {
          slug: 'gov-betreiber-oder-anbieter',
          type: 'CLASSIFICATION',
          title: 'Betreiber oder Anbieter?',
          prompt: 'Welche Rolle hat die Firma jeweils nach der KI-Verordnung?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Firma zu.',
            categories: [
              { id: 'betreiber', label: 'Betreiber' },
              { id: 'anbieter', label: 'Anbieter' },
            ],
            items: [
              {
                id: 'kanzlei',
                text: 'Eine Steuerkanzlei liest Belege mit einem gekauften Programm ein.',
                correctCategoryId: 'betreiber',
                feedback: 'Sie nutzt das Programm genau so, wie es gedacht ist.',
              },
              {
                id: 'marke',
                text: 'Ein Personaldienstleister verkauft eine fremde Bewerbungssoftware unter eigenem Namen weiter.',
                correctCategoryId: 'anbieter',
                feedback:
                  'Der eigene Name auf einem Hochrisiko-System: Das ist der erste Fall in Art. 25.',
              },
              {
                id: 'akademie',
                text: 'Eine Akademie lässt einen allgemeinen Assistenten Prüfungen benoten. Der Hersteller hat das nie vorgesehen.',
                correctCategoryId: 'anbieter',
                feedback:
                  'Durch den neuen Zweck wird aus dem harmlosen System ein hochriskantes. Damit gilt die Akademie selbst als Anbieter.',
              },
              {
                id: 'museum',
                text: 'Ein Museum lässt Einladungen von einem gekauften Assistenten entwerfen.',
                correctCategoryId: 'betreiber',
                feedback: 'Ein gewöhnlicher Einsatz mit einem gekauften Werkzeug.',
              },
              {
                id: 'chatbot',
                text: 'Ein Online-Shop lässt sich einen Chatbot bauen und setzt ihn unter eigenem Namen ein.',
                correctCategoryId: 'anbieter',
                feedback:
                  'Anbieter ist auch, wer ein System entwickeln lässt und unter eigenem Namen betreibt (Art. 3 Nr. 3). Hochriskant ist der Chatbot deshalb noch lange nicht.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wessen Name steht auf dem System, und wofür war es gedacht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['rollenwechsel-zum-anbieter'],
        },
        {
          slug: 'gov-nur-vorbereitung',
          type: 'SINGLE_CHOICE',
          title: '„Das ist nur Vorbereitung“',
          prompt: 'Was stimmt?',
          payload: {
            kind: 'singleChoice',
            context:
              'Eine Software gibt jeder Person, die sich bewirbt, einen Wert für Zuverlässigkeit. Die Personalchefin sagt: „Das ist nur Vorbereitung, entscheiden tun wir. Also kein Hochrisiko.“',
            options: [
              {
                id: 'mensch',
                text: 'Sie hat recht, weil am Ende ein Mensch entscheidet.',
                feedback:
                  'Das klingt einleuchtend. Die Ausnahme hängt aber daran, was das System tut. Hier bewertet es Menschen.',
              },
              {
                id: 'personal',
                text: 'Sie hat unrecht, weil jede KI in einer Personalabteilung hochriskant ist.',
                feedback:
                  'Unrecht hat sie, aber nicht deshalb. Eine Stellenanzeige umzuformulieren ist zum Beispiel harmlos.',
              },
              {
                id: 'profiling',
                text: 'Sie hat unrecht, weil die Software Menschen bewertet. Dann greift die Ausnahme nicht.',
                feedback:
                  'Richtig. Zuverlässigkeit ist eine persönliche Eigenschaft. Wer sie automatisch bewertet, betreibt Profiling.',
              },
              {
                id: 'spaeter',
                text: 'Sie hat recht, solange die Pflichten dafür noch nicht gelten.',
                feedback:
                  'Ab wann Pflichten gelten, ist eine eigene Frage. Der Einsatz selbst wird dadurch nicht harmlos, und die DSGVO gilt schon jetzt.',
              },
            ],
            correctOptionId: 'profiling',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was genau rechnet die Software über die Menschen aus?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['hochrisiko-einstufung'],
        },
        {
          slug: 'gov-sprachschule',
          type: 'TRANSFER',
          title: 'Noten vom Assistenten',
          prompt: 'Was antwortest du der Leiterin?',
          transferContext: 'Dieselbe Einstufung, jetzt in einer Sprachschule.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Sprachschule schreibt ihre Übungstexte mit einem allgemeinen KI-Assistenten. Nun soll er auch die Abschlussprüfungen benoten. Mit dem Zertifikat bewerben sich viele um einen Studienplatz. Die Leiterin fragt, ob das geht.',
            options: [
              {
                id: 'unterschrift',
                text: 'Ja, wenn eine Lehrkraft die Noten des Assistenten unterschreibt.',
                quality: 'problematic',
                feedback:
                  'An der Einstufung ändert die Unterschrift nichts. Und wer nur unterschreibt, hat die Prüfung nicht gelesen.',
              },
              {
                id: 'verbieten',
                text: 'Nein, und auch die Übungstexte schreiben ab jetzt wieder Menschen.',
                quality: 'acceptable',
                feedback:
                  'Bei den Prüfungen ist das sicher. Die Übungstexte waren aber nie das Problem, und die Arbeit kommt jetzt zurück.',
              },
              {
                id: 'trennen',
                text: 'Übungstexte ja, Noten nein. Für Prüfungen kommt höchstens ein System in Frage, das genau dafür vorgesehen ist.',
                quality: 'optimal',
                feedback:
                  'Richtig. Der Zweck trennt den harmlosen Einsatz vom heiklen. Auch bei einem passenden System bleiben der Schule die Pflichten als Betreiber.',
              },
              {
                id: 'umbenennen',
                text: 'Ja, im Verzeichnis heißt der Einsatz dann „Textanalyse“.',
                quality: 'problematic',
                feedback:
                  'Ein anderer Name ändert nichts daran, wofür die Note gebraucht wird. Wer später prüft, fühlt sich getäuscht.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Beide Aufgaben macht dasselbe Werkzeug. Was ist trotzdem verschieden?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['hochrisiko-einstufung', 'rollenwechsel-zum-anbieter'],
        },
      ],
    },
    {
      slug: 'wer-entscheidet-wirklich',
      title: 'Wer entscheidet wirklich?',
      learningObjectives: [
        'Du kannst erkennen, ob ein Mensch wirklich entscheidet oder nur bestätigt.',
        'Du kannst Betroffenen erklären, wie eine Entscheidung mit KI entstanden ist und was sie dagegen tun können.',
      ],
      everydayProblem:
        'Ein Möbelhaus bietet Ratenkauf an. Eine Software schlägt vor, wer abgelehnt wird. Ein Mitarbeiter klickt 600-mal in der Woche auf „Übernehmen“. Fragt man die Filialleitung, wer entscheidet, zeigt sie auf ihn. Er selbst zeigt auf den Bildschirm.',
      mentalModel:
        'Wer auf dem Beifahrersitz schläft, passt nicht auf, auch wenn er im Auto sitzt. Genauso reicht es nicht, dass irgendwo ein Mensch klickt. Entscheidet allein ein Computer und trifft das jemanden schwer, ist es nach Art. 22 DSGVO nur in Ausnahmen erlaubt. Ob wirklich ein Mensch entscheidet, erkennst du an vier Fragen. Hat die Person genug Zeit? Sieht sie alle wichtigen Angaben? Kennt sie sich aus? Und darf sie anders entscheiden? Lautet eine Antwort Nein, bestätigt sie nur, was die Software vorgibt. Rechtsstand: 17. Dezember 2026, keine Rechtsberatung.',
      workedExample: {
        summary: 'Das Möbelhaus sieht sich eine Woche Ratenkauf genauer an.',
        annotations: [
          {
            step: 1,
            text: 'Zählen: Die Software machte 600 Vorschläge. Der Mitarbeiter änderte zwei. Im Schnitt sah er sich einen Fall 20 Sekunden lang an.',
          },
          {
            step: 2,
            text: 'Auslegung: Nach einem Urteil des Gerichtshofs der Europäischen Union kann schon ein Punktwert eine automatisierte Entscheidung sein, wenn sich jemand maßgeblich darauf stützt (C-634/21). Das sieht hier ganz danach aus.',
          },
          {
            step: 3,
            text: 'Fakt: Erlaubt ist so eine Entscheidung etwa, wenn ein Vertrag sie erfordert oder jemand ausdrücklich zugestimmt hat. Auch dann dürfen Betroffene ihre Sicht schildern, die Entscheidung anfechten und verlangen, dass ein Mensch eingreift (Art. 22 DSGVO). Bisher steht auf der Absage nicht einmal eine Telefonnummer.',
          },
          {
            step: 4,
            text: 'Umbau: Zwei geschulte Personen prüfen jede vorgeschlagene Ablehnung. Sie sehen alle Angaben, rufen bei Unklarheiten an und dürfen anders entscheiden. Dafür haben sie sechs Minuten je Fall.',
          },
          {
            step: 5,
            text: 'Empfehlung: Einmal im Monat zählt das Möbelhaus, wie oft Vorschlag und Entscheidung auseinandergehen. Passiert das nie, sucht das Team nach dem Grund.',
          },
        ],
        outcome:
          'Im ersten Monat kippen die beiden jede achte Ablehnung. Meistens kannte die Software eine Angabe nicht, zum Beispiel einen neuen Arbeitsvertrag. Ab dem 2. Dezember 2027 kommen die Pflichten für Hochrisiko-Systeme dazu, denn hier wird geprüft, ob Privatpersonen zahlen können.',
      },
      reflectionPrompts: [
        'Wo bestätigt bei euch jemand Vorschläge, ohne sie noch zu lesen?',
        'Könntest du einer abgelehnten Person in zwei Sätzen sagen, woran es lag?',
      ],
      commonMistakes: [
        {
          mistake: 'Einen Menschen einplanen, aber keine Zeit.',
          why: 'Wer 20 Sekunden hat, kann nur bestätigen. Das nennen auch die deutschen Datenschutzbehörden als Problem.',
          fix: 'Zuerst messen, wie lange eine echte Prüfung dauert. Danach richtet sich, wie viele Fälle eine Person bekommt.',
        },
        {
          mistake: 'Auf Nachfragen mit „Betriebsgeheimnis“ antworten.',
          why: 'Wer automatisiert bewertet wurde, darf erfahren, nach welcher Logik (Art. 15 Abs. 1 Buchst. h DSGVO). Ein Geschäftsgeheimnis beendet die Frage nicht. Im Streit wägt eine Behörde oder ein Gericht ab.',
          fix: 'In einfachen Worten sagen, welche Angaben verwendet wurden und wie sie gewirkt haben. Die Rechenformel allein hilft niemandem.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['automatisierte-entscheidung', 'wirksame-aufsicht'],
      supportingConceptSlugs: ['hochrisiko-einstufung'],
      prerequisiteConceptSlugs: ['menschliche-verantwortung', 'fakt-auslegung-empfehlung'],
      exercises: [
        {
          slug: 'gov-zeit-je-fall',
          type: 'FILL_IN',
          title: 'Wie viel Zeit bleibt?',
          prompt:
            'Eine Person soll in vier Stunden 480 Vorschläge prüfen. Eine echte Prüfung dauert sechs Minuten. Rechne nach.',
          payload: {
            kind: 'fillIn',
            template:
              'Für jeden Vorschlag bleiben {{blank:sekunden}} Sekunden. Prüft die Person wirklich, schafft sie in vier Stunden {{blank:faelle}} Fälle.',
            blanks: [
              {
                id: 'sekunden',
                accepted: ['30', 'dreißig', 'dreissig'],
                description: 'Vier Stunden in Sekunden, geteilt durch 480',
                wrongHint: 'In einer Stunde sind es 120 Vorschläge, also zwei in der Minute.',
              },
              {
                id: 'faelle',
                accepted: ['40', 'vierzig'],
                description: 'Vier Stunden in Minuten, geteilt durch sechs',
                wrongHint: 'Vier Stunden sind 240 Minuten.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Rechne zuerst aus, wie viele Vorschläge auf eine Stunde kommen.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['wirksame-aufsicht'],
        },
        {
          slug: 'gov-pruefung-oder-stempel',
          type: 'CLASSIFICATION',
          title: 'Prüfung oder Stempel?',
          prompt: 'Wo entscheidet wirklich ein Mensch?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Beschreibung zu.',
            categories: [
              { id: 'pruefung', label: 'Echte Prüfung' },
              { id: 'stempel', label: 'Nur ein Stempel' },
            ],
            items: [
              {
                id: 'ergebnis',
                text: 'Die Sachbearbeiterin sieht nur das Wort „abgelehnt“.',
                correctCategoryId: 'stempel',
                feedback: 'Ohne die Angaben dahinter kann sie nichts prüfen.',
              },
              {
                id: 'anruf',
                text: 'Die Prüferin liest die Unterlagen und ruft an, wenn etwas unklar ist.',
                correctCategoryId: 'pruefung',
                feedback: 'Sie kennt die Angaben und kann Fehler finden.',
              },
              {
                id: 'stunde',
                text: 'Für 300 Fälle ist eine Stunde eingeplant.',
                correctCategoryId: 'stempel',
                feedback: 'Das sind zwölf Sekunden je Fall. Mehr als ein Klick ist da nicht drin.',
              },
              {
                id: 'genehmigung',
                text: 'Wer vom Vorschlag abweichen will, braucht die Erlaubnis der Geschäftsführung.',
                correctCategoryId: 'stempel',
                feedback: 'Wer nicht anders entscheiden darf, entscheidet auch nicht.',
              },
              {
                id: 'begruendung',
                text: 'Der Teamleiter kennt das Fach, entscheidet manchmal anders und schreibt kurz auf, warum.',
                correctCategoryId: 'pruefung',
                feedback:
                  'Er versteht die Fälle und nutzt seinen Spielraum. Die Notizen helfen, falls jemand nachfragt.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Geh die vier Fragen durch: Zeit, Angaben, Wissen, Spielraum.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['wirksame-aufsicht'],
        },
        {
          slug: 'gov-wir-liefern-nur-eine-zahl',
          type: 'SINGLE_CHOICE',
          title: '„Wir liefern nur eine Zahl“',
          prompt: 'Was folgt aus dem Urteil des Gerichtshofs der Europäischen Union?',
          payload: {
            kind: 'singleChoice',
            context:
              'Ein Fahrradgeschäft holt bei jeder Finanzierung einen Punktwert von einem Dienstleister. Ist er schlecht, lehnt das Geschäft fast immer ab. Der Dienstleister sagt: „Wir liefern nur eine Zahl. Entscheiden tut das Geschäft.“',
            options: [
              {
                id: 'zahl',
                text: 'Schon die Zahl kann die Entscheidung sein, weil das Geschäft ihr fast immer folgt.',
                feedback:
                  'Richtig. Sonst könnte sich jeder herausreden: der Dienstleister mit dem Geschäft und das Geschäft mit der Zahl.',
              },
              {
                id: 'absender',
                text: 'Er hat recht. Es zählt nur, wer die Absage verschickt.',
                feedback:
                  'Genau das hat das Gericht anders gesehen. Es fragt, worauf die Absage in Wirklichkeit beruht.',
              },
              {
                id: 'verbot',
                text: 'Solche Punktwerte sind damit verboten.',
                feedback:
                  'So weit geht das Urteil nicht. Art. 22 kennt Ausnahmen. Dann gehören aber die Rechte der Betroffenen dazu.',
              },
              {
                id: 'klick',
                text: 'Im Geschäft muss nur jemand auf „Ablehnen“ klicken, dann gilt Art. 22 nicht mehr.',
                feedback:
                  'Ein Klick ohne eigene Prüfung ändert wenig. Es kommt darauf an, ob die Person wirklich abwägt.',
              },
            ],
            correctOptionId: 'zahl',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie oft weicht das Geschäft von der Zahl ab?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['automatisierte-entscheidung'],
        },
        {
          slug: 'gov-absagen-im-hotel',
          type: 'TRANSFER',
          title: '1.600 Absagen',
          prompt: 'Was schlägst du der Personalleitung vor?',
          transferContext: 'Dieselbe Frage, jetzt bei Bewerbungen.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Hotelkette bekommt 2.000 Bewerbungen für 30 Stellen. Eine Software sortiert 1.600 aus und könnte die Absagen gleich verschicken. In der Personalabteilung arbeiten drei Leute, und alle haben genug zu tun.',
            options: [
              {
                id: 'lesen',
                text: 'Die Kriterien vorher festlegen und jede Absage von einer geschulten Person prüfen lassen. Dafür wird Zeit eingeplant.',
                quality: 'optimal',
                feedback:
                  'Richtig. Das kostet Arbeitszeit, aber es geht um Menschen und ihre Stelle. Eingestuft werden muss die Software trotzdem noch: Sie filtert Bewerbungen.',
              },
              {
                id: 'liste',
                text: 'Die Personalleitung gibt die Liste mit den 1.600 Namen am Abend frei.',
                quality: 'problematic',
                feedback: 'Über niemanden auf der Liste hat damit ein Mensch einzeln nachgedacht.',
              },
              {
                id: 'ohne',
                text: 'Die Software abschalten und alle Bewerbungen von Hand durchgehen.',
                quality: 'acceptable',
                feedback:
                  'Sauber, aber mühsam. Doppelte Bewerbungen könnte die Software zum Beispiel weiter heraussuchen, ohne jemanden zu bewerten.',
              },
              {
                id: 'hinweis',
                text: 'In die Stellenanzeige schreiben, dass eine KI auswählt, und die Absagen verschicken.',
                quality: 'problematic',
                feedback:
                  'Der Hinweis ist richtig, aber er prüft nichts. Für 1.600 Menschen entscheidet weiter allein die Software.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welcher Vorschlag sorgt dafür, dass jemand die einzelne Bewerbung kennt?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['automatisierte-entscheidung', 'wirksame-aufsicht'],
        },
      ],
    },
    {
      slug: 'vor-dem-start-beteiligen',
      title: 'Wer vor dem Start mitredet',
      learningObjectives: [
        'Du kannst vor einem KI-Einsatz klären, welche Stellen du einbeziehen musst.',
        'Du kannst entscheiden, wann Menschen erfahren müssen, dass KI im Spiel ist.',
      ],
      everydayProblem:
        'Der Kundendienst eines Reisebüros bekommt ein neues KI-Werkzeug. Es ist gekauft, die Schulung steht für Montag im Kalender. Am Freitag ruft der Betriebsrat an: „Stimmt es, dass man damit sieht, wer wie schnell antwortet?“ Der Start fällt aus.',
      mentalModel:
        'Wer ein Haus umbaut, fragt die Statikerin, bevor die Wand weg ist. Bei KI sind es vier Fragen vor dem Start. Verarbeitet der Anbieter Personendaten in eurem Auftrag? Dann braucht ihr einen Vertrag. Kann der Einsatz Menschen stark treffen? Dann schätzt ihr die Folgen vorab ab. Kann das Werkzeug zeigen, wie sich Beschäftigte verhalten oder was sie leisten? Dann redet der Betriebsrat mit. Und könnte jemand nicht merken, dass KI im Spiel ist? Dann braucht es oft einen Hinweis. Rechtsstand: 17. Dezember 2026, keine Rechtsberatung.',
      workedExample: {
        summary: 'Das Reisebüro in Deutschland holt nach, was vor dem Kauf hätte passieren sollen.',
        annotations: [
          {
            step: 1,
            text: 'Fakt: Der Anbieter speichert Kundendaten im Auftrag des Reisebüros. Im Vertrag nach Art. 28 DSGVO steht, dass er nur nach Weisung arbeitet, wann er andere Firmen einschalten darf und was am Ende mit den Daten geschieht.',
          },
          {
            step: 2,
            text: 'Fakt: Der Betriebsrat bestimmt bei Technik mit, die Verhalten oder Leistung der Beschäftigten überwachen soll (§ 87 Abs. 1 Nr. 6 BetrVG).',
          },
          {
            step: 3,
            text: 'Auslegung: Laut Bundesarbeitsgericht genügt es, dass sich die Technik dafür eignet. Ob die Chefin jemanden überwachen will, spielt keine Rolle.',
          },
          {
            step: 4,
            text: 'Fakt: Droht Menschen ein hohes Risiko, ist vorab eine Datenschutz-Folgenabschätzung Pflicht (Art. 35 DSGVO). Im Chat erwähnen Reisende auch Krankheiten. Das Team holt deshalb die Datenschutzbeauftragte dazu. Gemeinsam schreiben sie auf, was schiefgehen kann und was sie dagegen tun.',
          },
          {
            step: 5,
            text: 'Fakt: Der Chat auf der Website antwortet mit KI. Das müssen Menschen spätestens beim ersten Kontakt erfahren, und der Anbieter muss das System dafür passend bauen (Art. 50 Abs. 1 und 5). Das Reisebüro sieht nach, ob der Satz in der ersten Nachricht wirklich erscheint.',
          },
          {
            step: 6,
            text: 'Fakt: Auch KI-Texte zu öffentlichen Themen brauchen einen Hinweis, wenn niemand sie wirklich geprüft hat. Die Reisewarnungen im Blog liest deshalb vorher jemand Satz für Satz und übernimmt die Verantwortung (Art. 50 Abs. 4).',
          },
          {
            step: 7,
            text: 'Empfehlung: Beim nächsten Werkzeug stellt das Reisebüro die vier Fragen, bevor es unterschreibt.',
          },
        ],
        outcome:
          'Der Betriebsrat stimmt zu, nachdem die Auswertung je Person abgeschaltet ist. Das Werkzeug startet vier Wochen später als geplant. Ein Anruf vor dem Kauf hätte das erspart.',
      },
      reflectionPrompts: [
        'Wen würdest du bei euch anrufen, bevor ein neues KI-Werkzeug bestellt wird?',
        'Welches eurer Werkzeuge könnte zeigen, wer wie schnell arbeitet, auch wenn niemand hinsieht?',
      ],
      commonMistakes: [
        {
          mistake: 'Den Betriebsrat erst zur Schulung einladen.',
          why: 'In Deutschland muss der Arbeitgeber ihn rechtzeitig unterrichten, wenn er KI in der Arbeit plant (§ 90 BetrVG). In Österreich brauchen viele Systeme, die Beschäftigtendaten auswerten, seine Zustimmung (§§ 96 und 96a ArbVG).',
          fix: 'Anrufen, solange noch nichts unterschrieben ist.',
        },
        {
          mistake: 'Den Hinweis auf KI in den Nutzungsbedingungen verstecken.',
          why: 'Er muss klar erkennbar sein. Wer schnell etwas fragen will, liest vorher keine Nutzungsbedingungen.',
          fix: 'Ein Satz in der ersten Nachricht reicht: „Hier antwortet eine KI.“ Zeigt euer Chat ihn nicht an, fragt beim Anbieter nach.',
        },
        {
          mistake: 'Vorsichtshalber an alles einen KI-Hinweis hängen.',
          why: 'Steht er überall, liest ihn bald niemand mehr. Interne Notizen gelten nach den Leitlinien der EU-Kommission gar nicht als veröffentlicht.',
          fix: 'Den Hinweis dort setzen, wo ihn jemand braucht: bei Gesprächen, täuschend echten Bildern und ungeprüften Texten zu öffentlichen Themen.',
        },
      ],
      estimatedMinutes: 13,
      primaryConceptSlugs: ['beteiligung-vor-dem-start', 'hinweis-auf-ki'],
      supportingConceptSlugs: ['wirksame-aufsicht'],
      prerequisiteConceptSlugs: ['vertrauliche-eingaben', 'ki-verzeichnis'],
      exercises: [
        {
          slug: 'gov-wer-oder-was-hilft',
          type: 'CLASSIFICATION',
          title: 'Vertrag, Folgen oder Betriebsrat?',
          prompt: 'Was ist jeweils gemeint?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Beschreibung zu.',
            categories: [
              { id: 'vertrag', label: 'Vertrag mit dem Anbieter' },
              { id: 'folgen', label: 'Datenschutz-Folgenabschätzung' },
              { id: 'betriebsrat', label: 'Betriebsrat' },
            ],
            items: [
              {
                id: 'schaden',
                text: 'Ihr beschreibt vorab, was Menschen schaden könnte und was ihr dagegen tut.',
                correctCategoryId: 'folgen',
                feedback: 'So steht es in Art. 35 DSGVO. Nach dem Start wäre es zu spät.',
              },
              {
                id: 'kuendigung',
                text: 'Hier steht, was mit den Daten passiert, wenn ihr das Werkzeug kündigt.',
                correctCategoryId: 'vertrag',
                feedback:
                  'Löschen oder zurückgeben: Das gehört in die Vereinbarung nach Art. 28 DSGVO.',
              },
              {
                id: 'leistung',
                text: 'Redet mit, wenn ein Werkzeug die Leistung einzelner Beschäftigter erfassen kann.',
                correctCategoryId: 'betriebsrat',
                feedback: 'In Deutschland bestimmt er hier mit.',
              },
              {
                id: 'gesundheit',
                text: 'Ist Pflicht, wenn im großen Stil Gesundheitsdaten verarbeitet werden.',
                correctCategoryId: 'folgen',
                feedback: 'Das ist einer der Fälle, die Art. 35 ausdrücklich nennt.',
              },
              {
                id: 'weisung',
                text: 'Hier steht, dass Kundendaten nur nach eurer Weisung verwendet werden.',
                correctCategoryId: 'vertrag',
                feedback: 'Damit arbeitet der Anbieter für euch und nicht für eigene Zwecke.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Frag jedes Mal: Geht es um den Anbieter, um mögliche Schäden oder um die Beschäftigten?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['beteiligung-vor-dem-start'],
        },
        {
          slug: 'gov-wo-steht-der-hinweis',
          type: 'MULTIPLE_CHOICE',
          title: 'Wo muss es stehen?',
          prompt: 'In welchen Fällen müssen Menschen erfahren, dass KI im Spiel ist?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'chat',
                text: 'Ein Chat auf der Website antwortet mit KI. Anmerken würde man es ihm nicht.',
                feedback: 'Richtig. Wer mit einer KI spricht, soll das von Anfang an wissen.',
              },
              {
                id: 'notiz',
                text: 'KI fasst eine Besprechung für das eigene Team zusammen.',
                feedback:
                  'Der Text bleibt im Haus und täuscht niemanden. Eine Pflicht aus Art. 50 trifft das Team hier nicht.',
              },
              {
                id: 'redaktion',
                text: 'Eine Redakteurin prüft die Fakten in einem KI-Artikel über die Schulpolitik, ändert ihn und steht mit ihrem Namen dafür ein.',
                feedback:
                  'Wird der Text wirklich geprüft und übernimmt jemand die Verantwortung, entfällt die Pflicht (Art. 50 Abs. 4).',
              },
              {
                id: 'video',
                text: 'Ein KI-Video zeigt die Bürgermeisterin bei einer Rede, die sie nie gehalten hat.',
                feedback: 'Richtig. Täuschend echte Videos müssen offengelegt werden.',
              },
              {
                id: 'wahl',
                text: 'Ein KI-Text zur Gemeindewahl geht ungelesen online.',
                feedback:
                  'Richtig. Das Thema ist von öffentlichem Interesse, und niemand hat den Text geprüft.',
              },
            ],
            correctOptionIds: ['chat', 'video', 'wahl'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wo könnte jemand getäuscht werden, weil er nichts von der KI weiß?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['hinweis-auf-ki'],
        },
        {
          slug: 'gov-wir-schauen-nicht-hin',
          type: 'SINGLE_CHOICE',
          title: '„Wir schauen da nie rein“',
          prompt: 'Hat der Chef recht?',
          payload: {
            kind: 'singleChoice',
            context:
              'Ein Lager in Kassel führt ein Programm ein, das mit KI die Wege plant. Nebenbei speichert es, wer wie viele Pakete packt. Der Chef sagt: „Die Zahlen sehen wir uns nie an. Also geht es den Betriebsrat nichts an.“',
            options: [
              {
                id: 'absicht',
                text: 'Ja, solange er sich an sein Wort hält.',
                feedback:
                  'Auf das Versprechen kommt es nicht an. Die Zahlen sind da, und jemand anderes könnte sie auswerten.',
              },
              {
                id: 'eignung',
                text: 'Nein. Es zählt, dass das Programm die Leistung erfassen kann.',
                feedback:
                  'Richtig, so sieht es das Bundesarbeitsgericht. Vielleicht lässt sich das Speichern ja abschalten. Auch das ist ein gutes Thema für das Gespräch.',
              },
              {
                id: 'aushang',
                text: 'Nein, aber ein Aushang im Lager genügt.',
                feedback:
                  'Die Beschäftigten zu informieren ist gut. Mitbestimmen heißt aber, dass der Betriebsrat vorher zustimmt.',
              },
              {
                id: 'ki',
                text: 'Ja, denn mitreden darf der Betriebsrat nur bei KI, die Menschen einstellt.',
                feedback:
                  'Das Recht ist viel älter als die KI-Verordnung. Es gilt für jede Technik, mit der sich Beschäftigte überwachen lassen.',
              },
            ],
            correctOptionId: 'eignung',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Kommt es darauf an, was der Chef vorhat, oder darauf, was das Programm kann?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['beteiligung-vor-dem-start'],
        },
        {
          slug: 'gov-schon-in-betrieb',
          type: 'TRANSFER',
          title: 'Es läuft schon',
          prompt: 'Was tust du?',
          transferContext: 'Diesmal ist das Werkzeug schon da, und zwar in Österreich.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Autohaus in Graz nutzt seit drei Wochen ein Werkzeug, das Mails an Kunden auswertet und jeder Person im Verkauf eine Note gibt. Einen Vertrag zum Datenschutz gibt es nicht. Der Betriebsrat weiß von nichts.',
            options: [
              {
                id: 'weiter',
                text: 'Weiterlaufen lassen und die Unterlagen im nächsten Quartal nachreichen.',
                quality: 'problematic',
                feedback:
                  'Jeden Tag kommen neue Noten dazu, für die es keine Grundlage gibt. Mit der Zeit wird das nicht besser.',
              },
              {
                id: 'kuendigen',
                text: 'Das Werkzeug kündigen und nicht weiter darüber reden.',
                quality: 'acceptable',
                feedback:
                  'Damit kommen keine neuen Noten dazu. Die alten liegen aber noch beim Anbieter, und die Betroffenen wissen nichts davon.',
              },
              {
                id: 'datum',
                text: 'Den Vertrag unterschreiben und das Datum von vor drei Wochen eintragen.',
                quality: 'problematic',
                feedback:
                  'Damit wird aus einem Versäumnis eine Täuschung. Der Betriebsrat weiß dann immer noch nichts.',
              },
              {
                id: 'anhalten',
                text: 'Anhalten, mit dem Betriebsrat reden, Vertrag und Folgenabschätzung nachholen und den Zweck einstufen. Erst dann entscheiden, ob es weitergeht.',
                quality: 'optimal',
                feedback:
                  'Richtig. Vielleicht kommt dabei heraus, dass es ohne Noten für einzelne Personen geht. Leistung zu bewerten ist ein Zweck aus Anhang III.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was muss zuerst aufhören, und wer muss es erfahren?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['beteiligung-vor-dem-start'],
        },
      ],
    },
    {
      slug: 'drei-laender-und-der-alltag',
      title: 'Drei Länder und der Alltag danach',
      learningObjectives: [
        'Du kannst für einen Einsatz herausfinden, welche Regeln in Deutschland, Österreich und der Schweiz gelten.',
        'Du kannst festlegen, wie ein KI-Einsatz nach dem Start beobachtet und neu geprüft wird.',
      ],
      everydayProblem:
        'Eine Handelsfirma hat ihren Sitz in St. Gallen und Filialen in Bregenz und Lindau. Eine Software bewertet die Bewerbungen für alle drei Orte. „Die KI-Verordnung ist EU-Recht, das betrifft uns nicht“, heißt es in der Zentrale. In Lindau ist man sich da nicht so sicher.',
      mentalModel:
        'Im Straßenverkehr gelten die Regeln des Landes, in dem du fährst. Wo du wohnst, ist egal. Bei KI ist es ähnlich: Frag nicht nur, wo die Firma sitzt, sondern auch, wo das Ergebnis verwendet wird. In Deutschland und Österreich gelten die KI-Verordnung und die DSGVO direkt. Die Schweiz hat kein eigenes KI-Gesetz. Für Personendaten gilt dort das Datenschutzgesetz (DSG). Mit dem Start ist es außerdem nicht getan. Software, Zwecke und Gesetze ändern sich. Jeder Einsatz braucht deshalb eine Person, die hinsieht, und einen Termin. Rechtsstand: 17. Dezember 2026, keine Rechtsberatung.',
      workedExample: {
        summary: 'Die Handelsfirma geht ihre drei Orte durch und plant den Alltag danach.',
        annotations: [
          {
            step: 1,
            text: 'Fakt: In Lindau gelten KI-Verordnung und DSGVO. Ein deutsches Gesetz macht die Bundesnetzagentur zur Marktüberwachungsbehörde. Für einige Bereiche, etwa die Finanzbranche, sind andere zuständig.',
          },
          {
            step: 2,
            text: 'Fakt: In Bregenz gelten dieselben EU-Regeln. Das österreichische Gesetz zur Durchführung ist erst ein Entwurf. Fragen beantwortet schon heute die KI-Servicestelle bei der RTR, der österreichischen Regulierungsbehörde.',
          },
          {
            step: 3,
            text: 'Fakt: In St. Gallen gilt das DSG. Entscheidet allein ein Computer über etwas Wichtiges, muss die Firma das sagen. Auf Wunsch prüft ein Mensch die Entscheidung (Art. 21 DSG, mit Ausnahmen).',
          },
          {
            step: 4,
            text: 'Fakt: Die KI-Verordnung kann auch Firmen außerhalb der EU treffen, wenn das Ergebnis in der EU verwendet wird (Art. 2 Abs. 1 Buchst. c).',
          },
          {
            step: 5,
            text: 'Auslegung: Die Zentrale bewertet auch Bewerbungen für Lindau und Bregenz. Das Team versteht die Stelle so, dass die Regeln der EU dafür gelten. Es holt Rechtsrat ein und schreibt das Datum dazu.',
          },
          {
            step: 6,
            text: 'Empfehlung: Alle drei Orte arbeiten nach denselben, strengeren Regeln. Ein Blatt je Land hält die Unterschiede fest, zum Beispiel beim Betriebsrat und bei der zuständigen Stelle.',
          },
          {
            step: 7,
            text: 'Empfehlung: Jeden Monat liest jemand 20 Bewertungen nach. Nach einem Update oder bei einem neuen Zweck beginnt die Prüfung von vorn. Für April 2027 steht ein Termin im Kalender, weil dann das österreichische Gesetz in Kraft treten soll.',
          },
        ],
        outcome:
          'Solange es nur um Stellen in St. Gallen geht, hat die Zentrale recht. Für Lindau und Bregenz gelten auch die Regeln der EU. Im Alltag macht das kaum Mühe, weil jetzt alle gleich arbeiten.',
      },
      reflectionPrompts: [
        'In welchen Ländern leben die Menschen, die ein KI-Ergebnis aus deiner Firma betrifft?',
        'Wer würde bei euch merken, dass eine Software nach einem Update plötzlich mehr kann?',
      ],
      commonMistakes: [
        {
          mistake: 'Nur auf den Sitz der Firma schauen.',
          why: 'Für die KI-Verordnung kann es reichen, dass das Ergebnis in der EU verwendet wird. Auch die DSGVO erfasst Firmen von außerhalb, wenn sie Menschen in der EU etwas anbieten oder ihr Verhalten beobachten (Art. 3 Abs. 2).',
          fix: 'Zu jedem Einsatz aufschreiben, wo die betroffenen Menschen sind.',
        },
        {
          mistake: 'Einen Einsatz einmal prüfen und dann vergessen.',
          why: 'Nach einem Update kann dieselbe Software plötzlich mehr, zum Beispiel den Schreibstil bewerten. Im Verzeichnis steht dann ein Einsatz, den es so nicht mehr gibt.',
          fix: 'Einen festen Termin eintragen, und dazu die Anlässe, bei denen sofort neu geprüft wird.',
        },
      ],
      estimatedMinutes: 13,
      primaryConceptSlugs: ['regeln-je-land', 'governance-im-betrieb'],
      supportingConceptSlugs: ['beteiligung-vor-dem-start'],
      prerequisiteConceptSlugs: ['hochrisiko-einstufung', 'automatisierte-entscheidung'],
      exercises: [
        {
          slug: 'gov-welches-land',
          type: 'CLASSIFICATION',
          title: 'Welches Land?',
          prompt: 'Zu welchem Land passt die Aussage? Stand ist der 17. Dezember 2026.',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Aussage einem Land zu.',
            categories: [
              { id: 'de', label: 'Deutschland' },
              { id: 'at', label: 'Österreich' },
              { id: 'ch', label: 'Schweiz' },
            ],
            items: [
              {
                id: 'entwurf',
                text: 'Das Gesetz zur Durchführung der KI-Verordnung ist erst ein Entwurf.',
                correctCategoryId: 'at',
                feedback:
                  'Die KI-Verordnung selbst gilt trotzdem schon. Der Entwurf regelt vor allem, welche Behörde zuständig ist.',
              },
              {
                id: 'bundesnetzagentur',
                text: 'Über die KI-Verordnung wacht die Bundesnetzagentur, mit Ausnahmen für einzelne Bereiche.',
                correctCategoryId: 'de',
                feedback: 'Das steht in einem Gesetz vom Juli 2026.',
              },
              {
                id: 'kein-gesetz',
                text: 'Ein eigenes KI-Gesetz gibt es nicht. Für Personendaten gilt das DSG.',
                correctCategoryId: 'ch',
                feedback: 'Was dazukommen soll, will der Bundesrat erst noch vorschlagen.',
              },
              {
                id: 'servicestelle',
                text: 'Fragen zu KI-Regeln beantwortet eine Servicestelle bei der RTR.',
                correctCategoryId: 'at',
                feedback: 'Sie arbeitet schon, obwohl das Gesetz noch fehlt.',
              },
              {
                id: 'verhalten',
                text: 'Systeme, die das Verhalten der Beschäftigten überwachen sollen, verbietet eine Verordnung zum Arbeitsgesetz.',
                correctCategoryId: 'ch',
                feedback:
                  'Das ist Art. 26 der Verordnung 3 zum Arbeitsgesetz. Auch ohne KI-Gesetz ist also nicht alles erlaubt.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welches Land ist nicht in der EU, und welches hat sein Gesetz schon fertig?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['regeln-je-land'],
        },
        {
          slug: 'gov-server-in-der-schweiz',
          type: 'SINGLE_CHOICE',
          title: 'Sitz in Zürich, Büro in Stuttgart',
          prompt: 'Kann die KI-Verordnung hier gelten?',
          payload: {
            kind: 'singleChoice',
            context:
              'Eine Firma aus Zürich lässt Bewerbungen für ihr Büro in Stuttgart von einer Software bewerten. Die Software läuft auf einem Server in der Schweiz. In Stuttgart lädt man danach zu Gesprächen ein.',
            options: [
              {
                id: 'server',
                text: 'Nein, der Server steht in der Schweiz.',
                feedback: 'Wo der Rechner steht, sagt nichts darüber, wen das Ergebnis trifft.',
              },
              {
                id: 'sitz',
                text: 'Nein, die Firma sitzt in der Schweiz.',
                feedback:
                  'Die KI-Verordnung nennt ausdrücklich auch Betreiber aus Ländern außerhalb der EU.',
              },
              {
                id: 'alle',
                text: 'Ja, sie gilt für jede Firma in der Schweiz.',
                feedback:
                  'Das geht zu weit. Bleibt alles in der Schweiz, ist die Firma kein Fall für die KI-Verordnung.',
              },
              {
                id: 'stuttgart',
                text: 'Ja, denn das Ergebnis wird in Stuttgart verwendet.',
                feedback:
                  'Richtig, darauf stellt Art. 2 ab. Für die Bewerberdaten sollte die Firma auch die DSGVO prüfen.',
              },
            ],
            correctOptionId: 'stuttgart',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wo hat das Ergebnis der Software Folgen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['regeln-je-land'],
        },
        {
          slug: 'gov-falsche-ablehnungen',
          type: 'ORDERING',
          title: 'Nach dem Update',
          prompt:
            'Seit einem Update sortiert eine Bewerbungssoftware alle aus, die in Teilzeit arbeiten möchten. Was passiert in welcher Reihenfolge?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die fünf Schritte in eine sinnvolle Reihenfolge.',
            items: [
              {
                id: 'pruefen',
                text: 'Die Absagen seit dem Update von Menschen neu prüfen lassen.',
              },
              { id: 'freigeben', text: 'Die Software wieder freigeben.' },
              {
                id: 'melden',
                text: 'Noch am selben Tag den Anbieter informieren und klären, ob auch die Behörde es erfahren muss.',
              },
              { id: 'anhalten', text: 'Die Software anhalten.' },
              {
                id: 'testen',
                text: 'Die korrigierte Fassung mit bekannten Bewerbungen testen.',
              },
            ],
            correctOrder: ['anhalten', 'melden', 'pruefen', 'testen', 'freigeben'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Zuerst darf kein neuer Schaden entstehen. Wer muss danach am schnellsten Bescheid wissen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['governance-im-betrieb'],
        },
        {
          slug: 'gov-pflegeheim-linz',
          type: 'TRANSFER',
          title: 'Ein Jahr später',
          prompt: 'Was schlägst du der Heimleitung vor?',
          transferContext: 'Dasselbe Verzeichnis, ein Jahr später, in einem Pflegeheim.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Pflegeheim in Linz hat fünf KI-Einsätze im Verzeichnis. Wer es angelegt hat, arbeitet nicht mehr dort. Der Dienstplaner kann seit einem Update etwas Neues: Er schlägt vor, wer wegen häufiger Krankmeldungen keine Nachtdienste mehr bekommt.',
            options: [
              {
                id: 'ausprobieren',
                text: 'Die Funktion ausprobieren. Der Dienstplaner steht ja schon im Verzeichnis.',
                quality: 'problematic',
                feedback:
                  'Dort steht der alte Zweck. Jetzt bewertet die Software Beschäftigte nach Gesundheitsdaten. Das ist ein neuer Einsatz, und ein heikler dazu.',
              },
              {
                id: 'neu-einstufen',
                text: 'Die neue Funktion abschalten und eine verantwortliche Person benennen. Sie stuft den Einsatz mit Betriebsrat und Datenschutz neu ein.',
                quality: 'optimal',
                feedback:
                  'Richtig. Der normale Dienstplan läuft weiter, und für die neue Funktion beginnt die Prüfung von vorn.',
              },
              {
                id: 'alles-stoppen',
                text: 'Alle fünf Einsätze stoppen, bis das Verzeichnis neu geschrieben ist.',
                quality: 'acceptable',
                feedback:
                  'Vorsichtig, aber zu viel. Vier Einsätze haben sich nicht geändert, und morgen früh braucht die Station einen Dienstplan.',
              },
              {
                id: 'jahrestermin',
                text: 'Bis zum nächsten festen Prüftermin im Sommer warten.',
                quality: 'problematic',
                feedback:
                  'Bis dahin hätten Menschen wegen ihrer Krankmeldungen schon Dienste und Zuschläge verloren. Ein Update ist ein Anlass, sofort hinzusehen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was hat sich geändert, und was nicht?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['governance-im-betrieb', 'hochrisiko-einstufung'],
        },
      ],
    },
  ],
};
