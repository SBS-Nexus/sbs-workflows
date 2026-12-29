import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 15: Evaluationen. Vom Lesen echter Antworten zur Prüffrage, die
 * Testsammlung, wer bewertet, wie man Zahlen liest, Freigabe und Betrieb.
 *
 * Steht im Kurs hinter KI-Sicherheit, setzt aber nur RAG und die Grundlagen
 * des Tool Calling voraus. So gehört das Modul auch in den Pfad für Governance
 * und Compliance, der weder Agenten noch MCP enthält. Beide Begriffe kommen
 * deshalb in den Texten nicht vor.
 *
 * Betriebe, Personen und Messwerte sind erfunden. Alle Summen gehen auf; die
 * Rechenaufgaben prüft `tests/unit/evaluationen-content.test.ts` nach.
 * Fundstellen: docs/QUELLEN.md (Stufe 15).
 */
export const evaluationenModule: ModuleDraft = {
  slug: 'evaluationen',
  title: 'Evaluationen: messen, ob KI gut genug ist',
  summary:
    'Wie aus „fühlt sich gut an“ eine Zahl wird, auf die man sich verlassen kann. Du lernst, worauf es bei einem Assistenten ankommt, welche Fälle in eine Testsammlung gehören und wer die Antworten bewertet. Danach liest du Ergebnisse richtig und entscheidest, ob etwas live gehen darf.',
  rationale:
    'Ein Assistent überzeugt in der Vorführung fast immer. Ob er im Alltag gut genug ist, zeigt erst eine Messung mit eigenen Fällen. Ohne sie weiß niemand, ob eine Änderung hilft oder schadet.',
  prerequisiteModuleSlugs: ['rag-wissen-mit-quellen', 'structured-outputs-tool-calling'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'was-heisst-gut',
      title: 'Was heißt hier gut?',
      learningObjectives: [
        'Du kannst aus echten Antworten ablesen, welche Fehler ein Assistent wirklich macht.',
        'Du kannst eine Prüffrage so stellen, dass zwei Personen unabhängig zum selben Urteil kommen.',
      ],
      everydayProblem:
        'Ein Möbelhaus hat einen Assistenten für Kundenfragen. Im Team findet einer die Antworten super, eine andere findet sie schrecklich. Er hat auf den Ton geachtet, sie auf die Lieferzeiten. Der Chef fragt: „Ist er jetzt gut oder nicht?“ Darauf hat niemand eine Antwort.',
      mentalModel:
        'Denk an die Hauptuntersuchung beim Auto. „Fährt sich gut“ steht auf keinem Prüfbogen. Dort stehen Bremsen, Licht und Reifen, und jeder Punkt ist in Ordnung oder nicht. So einen Bogen braucht auch dein Assistent. Welche Punkte daraufgehören, weißt du am Anfang noch nicht. Lies deshalb zuerst echte Antworten. Schreib zu jeder schlechten in einem Satz auf, was daran falsch ist, und lege ähnliche Sätze zusammen. Aus den größten und den teuersten Gruppen werden Prüffragen. Laufen dann feste Fälle durch und jemand zählt die Ergebnisse, heißt das Evaluation, oft kurz Eval.',
      workedExample: {
        summary: 'Das Team im Möbelhaus liest 50 Antworten aus dem letzten Monat.',
        annotations: [
          {
            step: 1,
            text: 'Lesen: Das Team liest jede Antwort ganz und immer zusammen mit der Frage. Zu 14 Antworten schreibt es auf, was falsch ist.',
          },
          {
            step: 2,
            text: 'Sortieren: Siebenmal stimmt die Lieferzeit nicht. Viermal fehlt die Rückgabefrist. Zwei Antworten sind viel zu lang, und einmal ist die Anrede falsch.',
          },
          {
            step: 3,
            text: 'Gleich beheben: Die falsche Anrede kommt von einem Tippfehler in der Systemnachricht. Den korrigiert jemand sofort. Eine Messung braucht es dafür nicht.',
          },
          {
            step: 4,
            text: 'Prüffrage: Aus „Lieferzeit falsch“ wird „Nennt die Antwort dieselbe Lieferwoche wie das Lagersystem?“ Darauf gibt es nur Ja oder Nein.',
          },
          {
            step: 5,
            text: 'Probe: Zwei Personen bewerten dieselben 20 Antworten, ohne sich abzusprechen. Bei 19 sind sie sich einig. Über die eine reden sie und schreiben die Prüffrage danach genauer auf.',
          },
        ],
        outcome:
          'Aus „gut“ sind zwei klare Prüffragen geworden, zur Lieferwoche und zur Rückgabefrist. Dass die Frist so oft fehlt, hatte niemand vermutet. Es ist erst beim Lesen aufgefallen.',
      },
      reflectionPrompts: [
        'Woran würdest du bei einem Assistenten in deinem Bereich merken, dass eine Antwort falsch ist?',
        'Wer bei euch kennt sich gut genug aus, um 50 Antworten zu beurteilen?',
      ],
      commonMistakes: [
        {
          mistake: 'Mit einer fertigen Kennzahl anfangen.',
          why: 'Einen Wert wie „Hilfreichkeit 4,2“ liefern viele Programme auf Knopfdruck. Ob eure Lieferzeiten stimmen, sagt er nicht.',
          fix: 'Zuerst echte Antworten lesen und dann festlegen, was gezählt wird.',
        },
        {
          mistake: 'Noten von 1 bis 5 vergeben.',
          why: 'Was für die eine Person eine 3 ist, ist für die andere eine 4. Und wer unsicher ist, wählt gern die Mitte.',
          fix: 'Mit Ja oder Nein urteilen. Reicht das nicht, hilft eine zweite Prüffrage mehr als eine feinere Note.',
        },
      ],
      estimatedMinutes: 9,
      primaryConceptSlugs: ['fehleranalyse', 'pruefkriterium'],
      supportingConceptSlugs: ['prompt-iteration', 'rag-evaluation'],
      prerequisiteConceptSlugs: ['halluzination', 'menschliche-verantwortung'],
      exercises: [
        {
          slug: 'eval-klare-prueffrage',
          type: 'CLASSIFICATION',
          title: 'Klar oder vage?',
          prompt: 'Welche Prüffragen würden zwei Personen gleich beantworten?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Prüffrage zu.',
            categories: [
              { id: 'klar', label: 'Klar genug' },
              { id: 'vage', label: 'Noch zu vage' },
            ],
            items: [
              {
                id: 'hilfreich',
                text: 'Ist die Antwort hilfreich?',
                correctCategoryId: 'vage',
                feedback:
                  'Hilfreich heißt für jeden etwas anderes. Was muss in der Antwort stehen, damit sie hilft?',
              },
              {
                id: 'frist',
                text: 'Nennt die Antwort die Rückgabefrist von 30 Tagen?',
                correctCategoryId: 'klar',
                feedback: 'Die Frist steht da oder sie steht nicht da.',
              },
              {
                id: 'preis',
                text: 'Nennt die Antwort einen Preis, der nicht in der Preisliste steht?',
                correctCategoryId: 'klar',
                feedback: 'Das lässt sich nachsehen. Zwei Personen kommen zum selben Ergebnis.',
              },
              {
                id: 'professionell',
                text: 'Klingt die Antwort professionell genug?',
                correctCategoryId: 'vage',
                feedback:
                  'Wo „genug“ anfängt, weiß nur, wer gerade urteilt. Besser wäre: Spricht die Antwort die Kundin mit Sie an?',
              },
              {
                id: 'schrank',
                text: 'Verweist die Antwort bei einem wackelnden Schrank an den Kundendienst?',
                correctCategoryId: 'klar',
                feedback: 'Klar ist sie, und wichtig auch: Hier kann sich jemand verletzen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Stell dir zwei Personen vor, die sich nicht absprechen dürfen. Kommen sie zum selben Urteil?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['pruefkriterium'],
        },
        {
          slug: 'eval-vom-lesen-zur-zahl',
          type: 'ORDERING',
          title: 'Vom Lesen zur Zahl',
          prompt: 'Wie kommt ein Team zu einer Messung, die zu seinem Assistenten passt?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die fünf Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'gruppieren', text: 'Ähnliche Notizen zu Gruppen zusammenlegen.' },
              { id: 'lesen', text: '50 echte Antworten samt Fragen lesen.' },
              {
                id: 'zaehlen',
                text: 'Mit dieser Prüffrage 200 Antworten durchgehen und zählen.',
              },
              {
                id: 'notieren',
                text: 'Zu jeder schlechten Antwort notieren, was daran falsch ist.',
              },
              {
                id: 'prueffrage',
                text: 'Zur größten Gruppe eine Prüffrage mit Ja oder Nein aufschreiben.',
              },
            ],
            correctOrder: ['lesen', 'notieren', 'gruppieren', 'prueffrage', 'zaehlen'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Gezählt wird zuletzt. Was muss man dafür vorher wissen?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['fehleranalyse'],
        },
        {
          slug: 'eval-zwei-personen',
          type: 'SINGLE_CHOICE',
          title: 'Neunmal uneinig',
          prompt: 'Was folgt daraus?',
          payload: {
            kind: 'singleChoice',
            context:
              'Zwei Kolleginnen bewerten dieselben 20 Antworten mit der Prüffrage „Ist die Antwort freundlich?“ Bei neun Antworten kommen sie zu verschiedenen Urteilen.',
            options: [
              {
                id: 'unfaehig',
                text: 'Eine von beiden kann nicht richtig bewerten.',
                feedback:
                  'Vermutlich urteilen beide sorgfältig. Sie verstehen unter „freundlich“ nur nicht dasselbe.',
              },
              {
                id: 'prueffrage',
                text: 'Die Prüffrage lässt zu viel offen. Sie müssen zuerst klären, woran man Freundlichkeit erkennt.',
                feedback:
                  'Richtig. Danach bewerten sie noch einmal. Erst wenn sie sich meistens einig sind, lohnt sich das Zählen.',
              },
              {
                id: 'unfreundlich',
                text: 'Der Assistent ist zu unfreundlich.',
                feedback:
                  'Das lässt sich noch gar nicht sagen. Gemessen wurde bisher, wie uneinig sich zwei Menschen sind.',
              },
              {
                id: 'mitteln',
                text: 'Bei Uneinigkeit zählt eine halbe freundliche Antwort.',
                feedback:
                  'Damit gibt es zwar eine Zahl, aber niemand weiß, was sie bedeutet. Das Problem steckt in der Prüffrage.',
              },
            ],
            correctOptionId: 'prueffrage',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Beide haben dieselben Antworten gelesen. Was kann dann verschieden gewesen sein?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['pruefkriterium'],
        },
        {
          slug: 'eval-baeckerei',
          type: 'TRANSFER',
          title: 'Tortenbestellungen',
          prompt: 'Was schlägst du der Filialleiterin vor?',
          transferContext: 'Dieselbe Frage, jetzt in einer Bäckerei.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Bäckerei lässt Bestellmails für Torten von einem Assistenten in ein Formular übertragen. Ab und zu stimmt etwas nicht. Die Filialleiterin sagt: „Kauft uns ein Programm, das die Qualität misst.“',
            options: [
              {
                id: 'kaufen',
                text: 'Das Programm kaufen und beobachten, wie sich der Wert für Hilfreichkeit entwickelt.',
                quality: 'problematic',
                feedback:
                  'Der Wert kann steigen, während weiter falsche Torten in der Auslage stehen. Er misst nicht, was hier schiefgeht.',
              },
              {
                id: 'datum',
                text: 'Ab sofort prüfen, ob Datum und Filiale stimmen. Das sind bestimmt die häufigsten Fehler.',
                quality: 'acceptable',
                feedback:
                  'Beide Prüffragen sind klar und nützlich. Ob sie die häufigsten Fehler treffen, ist aber nur vermutet. Vielleicht fehlt viel öfter der Hinweis auf eine Nussallergie.',
              },
              {
                id: 'lesen',
                text: '40 Formulare mit den Mails vergleichen, die Fehler notieren und sortieren. Danach festlegen, was gemessen wird.',
                quality: 'optimal',
                feedback:
                  'Richtig. Nach einem Nachmittag weiß die Bäckerei, welche Fehler häufig und welche teuer sind.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Weiß schon jemand, was genau nicht stimmt?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['fehleranalyse'],
        },
      ],
    },
    {
      slug: 'die-richtigen-faelle',
      title: 'Die richtigen Fälle',
      learningObjectives: [
        'Du kannst eine Testsammlung zusammenstellen, in der Alltag und teure Ausnahmen vorkommen.',
        'Du kannst erklären, warum ein Teil der Fälle bis zum Schluss zurückgelegt wird.',
      ],
      everydayProblem:
        'Das Möbelhaus testet seinen Assistenten mit zwölf Fragen, die sich das Team ausgedacht hat. Alle zwölf Antworten stimmen. Am Montag schreibt ein Kunde: „sofa kam ohne füsse was jetzt“. Als Antwort bekommt er eine Anleitung, wie man Stuhlbeine kürzt. So eine Frage stand nicht auf der Liste.',
      mentalModel:
        'Eine Testsammlung ist wie eine Probefahrt. Wer nur über den leeren Parkplatz rollt, weiß nichts über den Berufsverkehr. Nimm deshalb echte Fragen, samt Tippfehlern und halben Sätzen, aber ohne Namen und Adressen. Zieh sie zufällig, dann zeigen sie dir den Alltag. Seltene Fragen, bei denen ein Fehler teuer wird, kämen so kaum vor. Sie bekommen einen eigenen Platz. Und einen Teil der Fälle legst du in die Schublade. Du holst sie erst am Ende heraus. Dann zeigt sich, ob der Assistent besser geworden ist oder nur die bekannten Fälle beherrscht.',
      workedExample: {
        summary: 'Das Möbelhaus stellt eine neue Sammlung mit 100 Fällen zusammen.',
        annotations: [
          {
            step: 1,
            text: 'Alltag: 60 Fragen zieht das Team zufällig aus dem letzten Monat. Namen und Adressen ersetzt es. Die Tippfehler bleiben.',
          },
          {
            step: 2,
            text: 'Teure Ausnahmen: 25 Fälle sind selten, aber heikel. Dazu gehören ein kippender Schrank und ein Streit um die Anzahlung.',
          },
          {
            step: 3,
            text: 'Gegenprobe: Bei 15 Fällen lautet die richtige Antwort: „Das weiß ich nicht, ich verbinde Sie.“ Ein Assistent soll auch merken, wann er nichts behaupten darf.',
          },
          {
            step: 4,
            text: 'Was richtig wäre: Zu jedem Fall schreibt der Kundendienst vorher auf, was in der Antwort stehen muss.',
          },
          {
            step: 5,
            text: 'Schublade: 30 der 100 Fälle legt das Team weg, gemischt aus allen drei Gruppen. Verbessert wird nur mit den übrigen 70.',
          },
        ],
        outcome:
          'Nach drei Wochen schafft der Assistent 66 der 70 bekannten Fälle. Von den 30 aus der Schublade schafft er nur 21. Ein großer Teil der Verbesserung galt also nur den bekannten Fällen. Die 30 sind jetzt selbst bekannt. Für die nächste Runde legt das Team neue weg.',
      },
      reflectionPrompts: [
        'Welche seltene Frage dürfte ein Assistent bei euch auf keinen Fall falsch beantworten?',
        'Woher bekämst du 50 echte Fragen, und was müsstest du daraus entfernen?',
      ],
      commonMistakes: [
        {
          mistake: 'Nur Fälle sammeln, auf die es eine Antwort gibt.',
          why: 'Dann fällt nicht auf, dass der Assistent auch bei unlösbaren Fragen etwas behauptet.',
          fix: 'Fälle aufnehmen, bei denen er passen oder an eine Person übergeben muss.',
        },
        {
          mistake: 'Zwischendurch in die Schublade schauen.',
          why: 'Wer die Fälle kennt, verbessert den Assistenten unwillkürlich in ihre Richtung. Danach beweisen sie nichts mehr.',
          fix: 'Die zurückgelegten Fälle erst kurz vor der Entscheidung benutzen und dann durch neue ersetzen.',
        },
        {
          mistake: 'Sich auf eine öffentliche Bestenliste verlassen.',
          why: 'Sie misst allgemeine Aufgaben. Manche davon kannte ein Modell womöglich schon aus dem Training.',
          fix: 'Die Liste für die Vorauswahl nutzen und danach mit eigenen Fällen testen.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['testsammlung', 'zurueckgelegte-faelle'],
      supportingConceptSlugs: ['vertrauliche-eingaben', 'training-vs-inferenz'],
      prerequisiteConceptSlugs: ['pruefkriterium', 'vertrauliche-eingaben', 'training-vs-inferenz'],
      exercises: [
        {
          slug: 'eval-was-fehlt',
          type: 'MULTIPLE_CHOICE',
          title: 'Was fehlt in dieser Sammlung?',
          prompt: 'Was sollte dazukommen? Wähle alle aus.',
          payload: {
            kind: 'multipleChoice',
            context:
              'Eine Stadtbücherei testet ihren Assistenten mit 40 Fragen. Das Team hat sie selbst geschrieben, in ganzen Sätzen. Zu jeder steht die Antwort im Handbuch.',
            options: [
              {
                id: 'echte',
                text: 'Fragen, wie Leserinnen und Leser sie wirklich tippen',
                feedback: 'Ja. Echte Fragen sind kürzer, ungenauer und voller Tippfehler.',
              },
              {
                id: 'mehr-davon',
                text: 'Noch einmal 40 Fragen von derselben Art',
                feedback: 'Nein. Die Zahl wird größer, aber die Lücke bleibt dieselbe.',
              },
              {
                id: 'teuer',
                text: 'Seltene Fragen, bei denen ein Fehler teuer wird',
                feedback: 'Ja. Dazu gehört etwa die Frage, was ein verlorenes altes Buch kostet.',
              },
              {
                id: 'unbeantwortbar',
                text: 'Fragen, auf die der Assistent keine Antwort haben kann',
                feedback: 'Ja. So zeigt sich, ob er das zugibt oder etwas erfindet.',
              },
              {
                id: 'laenger',
                text: 'Längere Fragen, damit es schwieriger wird',
                feedback:
                  'Nein. Schwierig soll ein Fall nur sein, wenn er im Alltag auch so vorkommt.',
              },
            ],
            correctOptionIds: ['echte', 'teuer', 'unbeantwortbar'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was käme am ersten echten Tag an, das in den 40 Fragen nirgends vorkommt?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['testsammlung'],
        },
        {
          slug: 'eval-schublade-rechnen',
          type: 'FILL_IN',
          title: 'Aus der Schublade geholt',
          prompt:
            'Ein Team verbessert seinen Assistenten mit 50 Fällen. Am Ende schafft er 45 davon. Dann holt es 20 zurückgelegte Fälle heraus, und der Assistent schafft 14.',
          payload: {
            kind: 'fillIn',
            template:
              'Bekannte Fälle: {{blank:bekannt}} Prozent richtig. Zurückgelegte Fälle: {{blank:neu}} Prozent richtig. Die zweite Zahl sagt mehr darüber, was im Alltag zu erwarten ist.',
            blanks: [
              {
                id: 'bekannt',
                accepted: ['90'],
                description: '45 von 50 in Prozent',
                wrongHint: '50 Fälle sind 100 Prozent. Ein Fall zählt also zwei Prozent.',
              },
              {
                id: 'neu',
                accepted: ['70'],
                description: '14 von 20 in Prozent',
                wrongHint: '20 Fälle sind 100 Prozent. Ein Fall zählt also fünf Prozent.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Überlege zuerst, wie viel Prozent ein einzelner Fall ausmacht.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['zurueckgelegte-faelle'],
        },
        {
          slug: 'eval-bestenliste',
          type: 'SINGLE_CHOICE',
          title: 'Platz 1 auf der Bestenliste',
          prompt: 'Was weißt du damit?',
          payload: {
            kind: 'singleChoice',
            context:
              'Ein neues Modell steht auf Platz 1 einer öffentlichen Bestenliste. Gemessen wurden Matheaufgaben und Programmieraufgaben. Euer Assistent beantwortet Fragen zu Sofas.',
            options: [
              {
                id: 'bestes',
                text: 'Es ist auch für euch das beste Modell.',
                feedback:
                  'Eure Fälle kommen auf der Liste nicht vor. Über Sofas sagt sie nichts Direktes.',
              },
              {
                id: 'wertlos',
                text: 'Gar nichts. Solche Listen sind wertlos.',
                feedback:
                  'So pauschal stimmt das nicht. Die Liste misst durchaus etwas, nur nicht eure Aufgabe.',
              },
              {
                id: 'wechseln',
                text: 'Ihr solltet schnell wechseln und später testen.',
                feedback:
                  'Dann merkt ihr erst im Betrieb, ob etwas schlechter geworden ist. Andersherum ist es sicherer.',
              },
              {
                id: 'kandidat',
                text: 'Es ist ein guter Kandidat. Ob es bei euch besser ist, zeigt erst eure eigene Sammlung.',
                feedback:
                  'Richtig. Die Bestenliste hilft bei der Vorauswahl, entscheiden müssen eure Fälle.',
              },
            ],
            correctOptionId: 'kandidat',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Vergleiche, was die Liste misst, mit dem, was euer Assistent tun soll.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['testsammlung'],
        },
        {
          slug: 'eval-krankenkasse',
          type: 'TRANSFER',
          title: 'Echte Anfragen, echte Menschen',
          prompt: 'Wie kommt die Krankenkasse zu ihrer Testsammlung?',
          transferContext: 'Dieselbe Aufgabe, jetzt bei einer Krankenkasse.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Krankenkasse will ihren Assistenten mit echten Anfragen testen. Darin stehen Namen, Versichertennummern und Diagnosen.',
            options: [
              {
                id: 'ersetzen',
                text: 'Mit dem Datenschutz klären, was erlaubt ist. Anfragen auswählen und alles ersetzen, was auf eine Person hinweist. Die Tippfehler bleiben.',
                quality: 'optimal',
                feedback:
                  'Richtig. Die Fälle bleiben so unordentlich wie im Alltag, verraten aber niemanden.',
              },
              {
                id: 'uebernehmen',
                text: 'Die Anfragen unverändert übernehmen. Getestet wird ja nur intern.',
                quality: 'problematic',
                feedback:
                  'Auch intern gehen Diagnosen nicht jeden etwas an. Eine Testsammlung lesen viele, und sie bleibt lange liegen.',
              },
              {
                id: 'erfinden',
                text: 'Alle Anfragen neu erfinden, damit nichts passieren kann.',
                quality: 'acceptable',
                feedback:
                  'Für den Datenschutz ist das sicher. Erfundene Anfragen zeigen aber nur, was sich das Team vorstellen kann.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was an einer echten Anfrage ist für den Test wichtig, und was nicht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['testsammlung'],
        },
      ],
    },
    {
      slug: 'wer-bewertet',
      title: 'Wer bewertet?',
      learningObjectives: [
        'Du kannst entscheiden, ob ein Programm, ein Mensch oder ein zweites Modell eine Antwort bewerten soll.',
        'Du kannst prüfen, ob man dem Urteil eines Modells trauen darf.',
      ],
      everydayProblem:
        'Das Möbelhaus will jede Woche 300 Antworten bewerten. Von Hand dauert das zwei Tage. Also bekommt ein zweites Modell den Auftrag: „Bewerte, ob die Antwort richtig ist.“ Am nächsten Morgen meldet es 98 Prozent. Der Kundendienst wundert sich, denn dort beschweren sich jeden Tag Leute über falsche Lieferzeiten.',
      mentalModel:
        'Du hast drei mögliche Prüfer, und jeder kann etwas anderes. Ein Programm prüft, was sich nachsehen oder nachrechnen lässt. Es ist schnell und urteilt immer gleich. Ein Mensch beurteilt, was Fachwissen braucht, schafft aber nur wenige Antworten. Ein zweites Modell kann viele Texte beurteilen, bei denen es auf den Sinn ankommt. Irren kann es sich allerdings genauso wie das erste. Behandle es wie eine neue Kollegin: Bevor du ihrem Urteil vertraust, bewertet jemand mit Erfahrung dieselben Antworten. Dann vergleicht ihr.',
      workedExample: {
        summary: 'Das Team verteilt die Prüffragen und testet dann seinen Prüfer.',
        annotations: [
          {
            step: 1,
            text: 'Programm: Lieferwoche und Rückgabefrist vergleicht ein Programm mit dem Lagersystem. Ein Modell braucht es dafür nicht.',
          },
          {
            step: 2,
            text: 'Modell: Ob die Antwort auf das Anliegen eingeht, beurteilt ein zweites Modell. Es bekommt eine klare Prüffrage und zwei Beispiele.',
          },
          {
            step: 3,
            text: 'Vergleich: Eine Kollegin aus dem Kundendienst bewertet 100 Antworten selbst. 80 findet sie gut und 20 schlecht.',
          },
          {
            step: 4,
            text: 'Ernüchterung: Das Modell findet 96 gut. Von den 20 schlechten hat es nur vier erkannt.',
          },
          {
            step: 5,
            text: 'Nachbessern: Das Team schreibt die Prüffrage genauer auf und ergänzt Beispiele für schlechte Antworten. Bei 100 neuen Antworten erkennt das Modell 17 von 20 schlechten.',
          },
        ],
        outcome:
          'Beim ersten Versuch waren sich Kollegin und Modell in 84 von 100 Fällen einig. Das klingt ordentlich und hätte das Team fast getäuscht. Entscheidend ist, wie viele der schlechten Antworten ein Prüfer findet.',
      },
      reflectionPrompts: [
        'Welche Angaben in euren Antworten könnte ein Programm nachsehen?',
        'Wessen Urteil wäre bei euch der Maßstab, an dem sich ein Modell messen muss?',
      ],
      commonMistakes: [
        {
          mistake: 'Alles von einem Modell bewerten lassen.',
          why: 'Es liest oft nur die Antwort. Ob der Preis stimmt, kann es dann nicht wissen.',
          fix: 'Was sich nachsehen lässt, prüft ein Programm. Das Modell bekommt nur Fragen, bei denen es auf den Sinn ankommt.',
        },
        {
          mistake: 'Nur auf die Übereinstimmung schauen.',
          why: 'Sind 95 von 100 Antworten gut, erreicht auch ein Prüfer 95 Prozent, der einfach alles durchwinkt.',
          fix: 'Getrennt zählen: Wie viele schlechte Antworten erkennt er, und wie viele gute lässt er durch?',
        },
        {
          mistake: 'Zwei Antworten immer in derselben Reihenfolge vergleichen lassen.',
          why: 'Manche Modelle bevorzugen eine Antwort schon deshalb, weil sie an erster Stelle steht.',
          fix: 'Jedes Paar zweimal zeigen, beim zweiten Mal vertauscht.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['bewertungsweg', 'modell-als-pruefer'],
      supportingConceptSlugs: ['ausgabe-und-wahrheit', 'prompt-constraints-und-beispiele'],
      prerequisiteConceptSlugs: [
        'pruefkriterium',
        'ausgabe-und-wahrheit',
        'prompt-constraints-und-beispiele',
      ],
      exercises: [
        {
          slug: 'eval-wer-prueft',
          type: 'CLASSIFICATION',
          title: 'Programm oder Urteil?',
          prompt: 'Wer kann diese Prüffragen zuverlässig beantworten?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Prüffrage zu.',
            categories: [
              { id: 'programm', label: 'Ein Programm' },
              { id: 'urteil', label: 'Ein Mensch oder ein geprüftes Modell' },
            ],
            items: [
              {
                id: 'auftragsnummer',
                text: 'Steht die richtige Auftragsnummer in der Antwort?',
                correctCategoryId: 'programm',
                feedback: 'Die Nummer steht im System. Ein Vergleich genügt.',
              },
              {
                id: 'sorge',
                text: 'Geht die Antwort auf die Sorge der Kundin ein?',
                correctCategoryId: 'urteil',
                feedback: 'Dafür muss man Frage und Antwort verstehen.',
              },
              {
                id: 'laenge',
                text: 'Ist die Antwort kürzer als 120 Wörter?',
                correctCategoryId: 'programm',
                feedback: 'Zählen kann ein Programm schneller und genauer als jedes Modell.',
              },
              {
                id: 'garantie',
                text: 'Verspricht die Antwort mehr, als die Garantie hergibt?',
                correctCategoryId: 'urteil',
                feedback:
                  'Ein Versprechen lässt sich auf viele Arten formulieren. Das muss jemand lesen und mit der Garantie vergleichen.',
              },
              {
                id: 'werktag',
                text: 'Fällt der genannte Liefertermin auf einen Werktag?',
                correctCategoryId: 'programm',
                feedback: 'Das steht im Kalender, und den kann ein Programm auslesen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Lässt sich die Antwort nachsehen, zählen oder ausrechnen?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['bewertungsweg'],
        },
        {
          slug: 'eval-durchwinker',
          type: 'FILL_IN',
          title: 'Ein bequemer Prüfer',
          prompt:
            'Eine Fachfrau hat 100 Antworten bewertet: 90 sind gut, 10 sind schlecht. Ein Modell soll dieselben Antworten bewerten. Es sagt jedes Mal „gut“.',
          payload: {
            kind: 'fillIn',
            template:
              'Das Modell ist sich mit der Fachfrau in {{blank:einig}} von 100 Fällen einig. Von den schlechten Antworten erkennt es {{blank:erkannt}}.',
            blanks: [
              {
                id: 'einig',
                accepted: ['90', 'neunzig'],
                description: 'Fälle, in denen beide dasselbe sagen',
                wrongHint: 'Einig sind sie sich immer dann, wenn auch die Fachfrau „gut“ sagt.',
              },
              {
                id: 'erkannt',
                accepted: ['0', 'null', 'keine', 'keine einzige'],
                description: 'Anzahl der schlechten Antworten, die das Modell erkennt',
                wrongHint: 'Das Modell sagt zu jeder Antwort „gut“, auch zu den schlechten.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Geh die beiden Gruppen einzeln durch: zuerst die 90 guten, dann die 10 schlechten.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['modell-als-pruefer'],
        },
        {
          slug: 'eval-reihenfolge',
          type: 'SINGLE_CHOICE',
          title: 'Wer zuerst kommt',
          prompt: 'Was zeigen die beiden Messungen zusammen?',
          payload: {
            kind: 'singleChoice',
            context:
              'Ein Modell vergleicht bei 100 Fragen die alte mit der neuen Fassung eines Assistenten. Die neue Antwort steht immer zuerst und gewinnt 70 Vergleiche. Dann vertauscht jemand die Reihenfolge. Jetzt gewinnt die neue nur noch 32.',
            options: [
              {
                id: 'erste-stelle',
                text: 'Der Prüfer bevorzugt, was zuerst kommt. Vom Vorsprung der neuen Fassung bleibt fast nichts übrig.',
                feedback:
                  'Richtig. Über beide Durchgänge gewinnt sie 102 von 200 Vergleichen. Das ist praktisch ein Unentschieden.',
              },
              {
                id: 'schlechter',
                text: 'Die neue Fassung ist zwischen den Messungen schlechter geworden.',
                feedback:
                  'An den Antworten hat sich nichts geändert. Vertauscht wurde nur die Reihenfolge.',
              },
              {
                id: 'erste-messung',
                text: 'Es gilt die erste Messung, denn da waren die Bedingungen noch normal.',
                feedback:
                  'Auch „neu zuerst“ ist nur eine von zwei Reihenfolgen. Keine davon ist normaler als die andere.',
              },
              {
                id: 'mehr-fragen',
                text: 'Es waren zu wenige Fragen. Mit 1.000 Fragen in der ersten Reihenfolge wäre das Ergebnis richtig.',
                feedback:
                  'Mehr Fragen beheben eine Vorliebe nicht. Sie messen denselben Fehler nur genauer.',
              },
            ],
            correctOptionId: 'erste-stelle',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was hat sich zwischen den beiden Messungen geändert, und was nicht?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['modell-als-pruefer'],
        },
        {
          slug: 'eval-volkshochschule',
          type: 'TRANSFER',
          title: '200 von 200',
          prompt: 'Was machst du mit diesem Ergebnis?',
          transferContext: 'Dieselbe Vorsicht, jetzt bei Kurstexten.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Volkshochschule lässt Kurstexte von einem Modell schreiben. Ein zweites Modell prüft, ob sie leicht zu verstehen sind. Es findet alle 200 Texte verständlich.',
            options: [
              {
                id: 'strenger',
                text: 'Dem zweiten Modell sagen, dass es strenger sein soll.',
                quality: 'acceptable',
                feedback:
                  'Das kann helfen. Ob es danach richtig urteilt oder nur öfter meckert, zeigt aber erst ein Vergleich mit Menschen.',
              },
              {
                id: 'vergleichen',
                text: 'Einige schwer verständliche Texte daruntermischen. 30 Texte auch von Teilnehmenden bewerten lassen und dann vergleichen.',
                quality: 'optimal',
                feedback:
                  'Richtig. So zeigt sich, ob das Modell unverständliche Texte überhaupt erkennt.',
              },
              {
                id: 'zufrieden',
                text: 'Die Texte veröffentlichen. Deutlicher kann ein Ergebnis nicht sein.',
                quality: 'problematic',
                feedback:
                  'Vielleicht sind die Texte gut. Vielleicht winkt der Prüfer aber auch alles durch. Beides sähe genau so aus.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie sähe das Ergebnis aus, wenn der Prüfer zu allem „verständlich“ sagen würde?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['modell-als-pruefer', 'bewertungsweg'],
        },
      ],
    },
    {
      slug: 'zahlen-richtig-lesen',
      title: 'Zahlen richtig lesen',
      learningObjectives: [
        'Du kannst erkennen, ob hinter einem guten Durchschnitt eine schwache Gruppe steckt.',
        'Du kannst einschätzen, ob ein Unterschied echt ist oder Zufall sein kann.',
      ],
      everydayProblem:
        'Die alte Fassung des Assistenten schafft 45 von 50 Fällen, die neue 47. Das Team im Möbelhaus freut sich und stellt um. Zwei Wochen später beschweren sich mehr Leute als vorher, und fast immer geht es um Rückgaben. Am Gesamtergebnis war davon nichts zu sehen.',
      mentalModel:
        'Eine einzelne Zahl verschweigt zwei Dinge. Das erste sind die Gruppen. Wird der Assistent bei vielen harmlosen Fragen besser und bei wenigen wichtigen schlechter, steigt der Durchschnitt trotzdem. Das zweite ist der Zufall. Wirf eine Münze zehnmal, und meistens kommt nicht genau fünfmal Kopf. Auch andere 50 Fälle hätten ein etwas anderes Ergebnis gebracht. Zwei Fälle mehr können also einfach Glück sein. Sieh deshalb nach, welche Fälle gekippt sind, und zwar in beide Richtungen.',
      workedExample: {
        summary: 'Das Team vergleicht noch einmal, diesmal Fall für Fall.',
        annotations: [
          {
            step: 1,
            text: 'Gesamt: Die alte Fassung schafft 45 von 50 Fällen, die neue schafft 47 von denselben 50.',
          },
          {
            step: 2,
            text: 'Gekippt: Fünf Fälle waren vorher falsch und stimmen jetzt. Drei Fälle haben vorher gestimmt und sind jetzt falsch.',
          },
          {
            step: 3,
            text: 'Gruppen: Bei der Lieferung stimmen jetzt alle 33 Fälle, vorher waren es 28. Beim Aufbau bleibt es bei 7 von 7. Bei der Rückgabe sind es nur noch 7 von 10, vorher waren es alle.',
          },
          {
            step: 4,
            text: 'Zufall? Fünf besser und drei schlechter, das kann noch Zufall sein. Das Team lässt die acht gekippten Fälle je zehnmal laufen, mit beiden Fassungen.',
          },
          {
            step: 5,
            text: 'Befund: Mit der neuen Fassung scheitern die drei Rückgabefälle fast jedes Mal. Beim Kürzen ist der Satz mit der Frist verloren gegangen.',
          },
        ],
        outcome:
          'Aus „zwei Fälle besser“ ist ein klares Bild geworden. Bei der Lieferung hilft die neue Fassung, bei der Rückgabe schadet sie. Das Team holt den Satz mit der Frist zurück und misst danach mit 200 Fällen.',
      },
      reflectionPrompts: [
        'Welche Gruppen würdest du bei euch immer einzeln ausweisen?',
        'Wann hast du zuletzt eine Prozentzahl gehört, ohne zu wissen, aus wie vielen Fällen sie stammt?',
      ],
      commonMistakes: [
        {
          mistake: 'Nur die Gesamtzahl berichten.',
          why: 'Sie kann steigen, während es für eine wichtige Gruppe schlechter wird.',
          fix: 'Jede wichtige Gruppe einzeln ausweisen, mit der Zahl der Fälle dahinter.',
        },
        {
          mistake: 'Null Fehler für fehlerfrei halten.',
          why: 'Auch wenn 60 zufällige Fälle alle stimmen, kann in Wirklichkeit noch jeder zwanzigste schiefgehen.',
          fix: 'Faustregel: drei geteilt durch die Zahl der Fälle. So hoch kann die Fehlerquote trotzdem noch sein.',
        },
        {
          mistake: 'Alte und neue Fassung mit verschiedenen Fällen testen.',
          why: 'Dann weiß niemand, ob die Fassung besser war oder nur die Fälle leichter.',
          fix: 'Beide Fassungen bekommen dieselben Fälle.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['gruppen-statt-mittelwert', 'zufall-im-ergebnis'],
      supportingConceptSlugs: ['precision-und-recall'],
      prerequisiteConceptSlugs: ['testsammlung', 'precision-und-recall'],
      exercises: [
        {
          slug: 'eval-rueckfragen',
          type: 'MULTIPLE_CHOICE',
          title: 'Drei Punkte mehr',
          prompt: 'Welche Rückfragen helfen dir, diese Meldung einzuschätzen? Wähle alle aus.',
          payload: {
            kind: 'multipleChoice',
            context: 'Jemand meldet: „94 Prozent richtig. Das sind drei Punkte mehr als vorher!“',
            options: [
              {
                id: 'wie-viele',
                text: 'Wie viele Fälle waren es?',
                feedback:
                  'Ja. Bei 33 Fällen sind drei Punkte ein einziger Fall. Bei 3.000 Fällen sind es 90.',
              },
              {
                id: 'dieselben',
                text: 'Waren es beide Male dieselben Fälle?',
                feedback: 'Ja. Sonst waren die neuen Fälle vielleicht nur leichter.',
              },
              {
                id: 'nachkommastellen',
                text: 'Wie lautet die Zahl mit zwei Nachkommastellen?',
                feedback: 'Nein. Das wirkt genau, macht die Messung aber nicht verlässlicher.',
              },
              {
                id: 'gruppe',
                text: 'Ist eine wichtige Gruppe schlechter geworden?',
                feedback: 'Ja. Im Durchschnitt fällt das nicht auf.',
              },
              {
                id: 'andere-firma',
                text: 'Welchen Wert meldet eine andere Firma für ihren Assistenten?',
                feedback:
                  'Nein. Sie misst andere Fälle mit anderen Prüffragen. Die Zahlen lassen sich nicht vergleichen.',
              },
            ],
            correctOptionIds: ['wie-viele', 'dieselben', 'gruppe'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was könnte die drei Punkte erklären, ohne dass der Assistent besser geworden ist?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['zufall-im-ergebnis', 'gruppen-statt-mittelwert'],
        },
        {
          slug: 'eval-null-fehler',
          type: 'FILL_IN',
          title: 'Kein Fehler in 100 Fällen',
          prompt:
            'Ein Assistent hat 100 zufällig gezogene Fälle ohne Fehler geschafft. Im Monat beantwortet er 2.000 Anfragen. Rechne mit der Faustregel „drei geteilt durch die Zahl der Fälle“.',
          payload: {
            kind: 'fillIn',
            template:
              'Die Fehlerquote kann trotzdem noch bis zu {{blank:quote}} Prozent betragen. Bei 2.000 Anfragen wären das bis zu {{blank:fehler}} falsche Antworten im Monat.',
            blanks: [
              {
                id: 'quote',
                accepted: ['3', 'drei'],
                description: 'Höchste Fehlerquote nach der Faustregel, in Prozent',
                wrongHint: 'Drei geteilt durch 100 ist 0,03. Wie viel Prozent sind das?',
              },
              {
                id: 'fehler',
                accepted: ['60', 'sechzig'],
                description: 'Falsche Antworten bei 2.000 Anfragen',
                wrongHint: 'Ein Prozent von 2.000 sind 20. Nimm das mal die Quote von eben.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Rechne zuerst die Quote aus und wende sie dann auf die 2.000 Anfragen an.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['zufall-im-ergebnis'],
        },
        {
          slug: 'eval-gekippte-faelle',
          type: 'SINGLE_CHOICE',
          title: 'Wo ist der Unterschied echt?',
          prompt:
            'Welches Ergebnis spricht am deutlichsten dafür, dass die neue Fassung besser ist?',
          payload: {
            kind: 'singleChoice',
            context:
              'Vier Teams haben je eine alte und eine neue Fassung mit denselben Fällen verglichen. Gezählt wurden nur die Fälle, bei denen sich das Ergebnis geändert hat.',
            options: [
              {
                id: 'zehn',
                text: '10 Fälle: einer besser, keiner schlechter',
                feedback:
                  'Ein einzelner Fall kann Zufall sein, auch wenn nichts schlechter geworden ist.',
              },
              {
                id: 'hundert',
                text: '100 Fälle: vier besser, drei schlechter',
                feedback: 'Das gleicht sich fast aus. So sieht es oft auch ohne jede Änderung aus.',
              },
              {
                id: 'zweihundert',
                text: '200 Fälle: 24 besser, drei schlechter',
                feedback:
                  'Richtig. So einseitig fällt der Zufall kaum aus. Die drei schlechteren sieht sich das Team trotzdem an.',
              },
              {
                id: 'fuenfhundert',
                text: '500 Fälle: 31 besser, 29 schlechter',
                feedback:
                  'Viele Fälle sind gekippt, aber in beide Richtungen fast gleich oft. Besser ist die neue Fassung damit nicht, nur anders.',
              },
            ],
            correctOptionId: 'zweihundert',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Vergleiche in jeder Zeile die beiden Richtungen miteinander.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['zufall-im-ergebnis'],
        },
        {
          slug: 'eval-vier-sprachen',
          type: 'TRANSFER',
          title: 'Vier Sprachen, eine Zahl',
          prompt: 'Was empfiehlst du der Stadt?',
          transferContext: 'Derselbe Blick, jetzt in einer Stadtverwaltung.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Stadt testet einen Assistenten für Fragen zum Wohngeld, in vier Sprachen. Insgesamt stimmen 92 Prozent der Antworten. Auf Deutsch sind es 97 Prozent, auf Arabisch 71.',
            options: [
              {
                id: 'alles-verschieben',
                text: 'Alles verschieben, bis jede Sprache über 90 Prozent liegt.',
                quality: 'acceptable',
                feedback:
                  'Das schützt alle. Es warten dann aber auch die Menschen, für die der Assistent schon gut funktioniert.',
              },
              {
                id: 'starten',
                text: 'Überall starten. 92 Prozent sind ein guter Wert.',
                quality: 'problematic',
                feedback:
                  'Für Menschen, die Arabisch schreiben, wäre mehr als jede vierte Antwort falsch. Und das bei einer Leistung, auf die sie angewiesen sind.',
              },
              {
                id: 'getrennt',
                text: 'Mit den Sprachen starten, die gut genug sind. Fragen auf Arabisch gehen vorerst an eine Person. Jede Sprache wird ab jetzt einzeln ausgewiesen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Niemand bekommt schlechtere Auskunft, und die Schwäche bleibt sichtbar, bis sie behoben ist.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Für wen gelten die 92 Prozent, und für wen nicht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['gruppen-statt-mittelwert'],
        },
      ],
    },
    {
      slug: 'entscheiden-und-dranbleiben',
      title: 'Entscheiden und dranbleiben',
      learningObjectives: [
        'Du kannst vor einer Messung festlegen, ab wann ein Assistent gut genug ist.',
        'Du kannst nach dem Start erkennen, ob er gut bleibt.',
      ],
      everydayProblem:
        'Das Möbelhaus wollte den Assistenten ab 95 Prozent freigeben. Gemessen hat es 91. Der Starttermin steht aber seit Wochen im Kalender, und jemand sagt: „91 ist doch auch gut.“ Zwei Monate später ändert sich die Rückgabefrist. Der Assistent nennt weiter die alte, und niemand merkt es.',
      mentalModel:
        'Eine Messung lohnt sich nur, wenn sie etwas entscheidet. Lege deshalb fest, was gut genug ist, bevor du die Zahlen kennst. Sonst wandert die Schwelle mit dem Ergebnis. Bei harmlosen Fehlern darf sie niedriger liegen als bei teuren. Und nach dem Start geht das Messen weiter, denn rundherum ändert sich vieles: die Fragen, die Regeln, das Modell dahinter. Einen Rauchmelder hängst du ja auch nicht nur für den Tag des Einzugs auf. Zieh also jede Woche zufällig ein paar echte Antworten und bewerte sie wie im Test.',
      workedExample: {
        summary: 'Beim nächsten Assistenten macht es das Möbelhaus anders.',
        annotations: [
          {
            step: 1,
            text: 'Maßstab: Das Team bewertet auch 100 Antworten des Kundendienstes. 93 davon stimmen. Daran sieht es, was heute normal ist.',
          },
          {
            step: 2,
            text: 'Schwellen: Bei Lieferfragen sollen 95 Prozent stimmen. Bei Fragen zur Sicherheit, etwa zu einem kippenden Schrank, müssen alle 40 Fälle stimmen.',
          },
          {
            step: 3,
            text: 'Entscheidung: Die Lieferfragen erreichen 96 Prozent. Bei der Sicherheit stimmen 38 von 40. Der Assistent startet, gibt Fragen zur Sicherheit aber an eine Person weiter.',
          },
          {
            step: 4,
            text: 'Betrieb: Jeden Montag bewertet jemand 50 zufällige Antworten der Vorwoche. Beschwerden sieht er sich zusätzlich an.',
          },
          {
            step: 5,
            text: 'Alarm: In Woche neun sind plötzlich sechs von zehn Antworten zur Rückgabe falsch. Die Frist hat sich geändert, in der Ablage steht noch die alte.',
          },
        ],
        outcome:
          'Der Fehler fällt nach wenigen Tagen auf. Beim ersten Assistenten hatte ihn monatelang niemand bemerkt. Die neue Frist kommt in die Ablage und als Fall in die Sammlung. Und es gibt jetzt eine Person, die die Ablage aktuell hält.',
      },
      reflectionPrompts: [
        'Wie oft liegt ihr heute falsch, wenn Menschen die Aufgabe erledigen?',
        'Was müsste passieren, damit ihr einen Assistenten wieder abschaltet?',
      ],
      commonMistakes: [
        {
          mistake: 'Die Schwelle erst nach der Messung festlegen.',
          why: 'Steht der Termin schon, findet sich immer ein Grund, warum das Ergebnis reicht.',
          fix: 'Schwelle und Folgen vorher aufschreiben, auch den Fall, dass es nicht reicht.',
        },
        {
          mistake: 'Auf Beschwerden warten.',
          why: 'Viele Menschen beschweren sich nicht. Manche merken gar nicht, dass die Antwort falsch war.',
          fix: 'Regelmäßig zufällige Antworten bewerten und Beschwerden zusätzlich auswerten.',
        },
        {
          mistake: 'Eine kleine Änderung nicht messen.',
          why: 'Schon ein neuer Satz in der Systemnachricht kann Antworten verändern, an die niemand gedacht hat.',
          fix: 'Vor jeder Änderung die ganze Sammlung laufen lassen.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['freigabeschwelle', 'laufende-messung'],
      supportingConceptSlugs: ['menschliche-verantwortung', 'rag-fehlerbilder'],
      prerequisiteConceptSlugs: [
        'testsammlung',
        'gruppen-statt-mittelwert',
        'zufall-im-ergebnis',
        'rag-fehlerbilder',
      ],
      exercises: [
        {
          slug: 'eval-wie-streng',
          type: 'CLASSIFICATION',
          title: 'Wie streng muss es sein?',
          prompt: 'Welche Schwelle passt zu dieser Aufgabe?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Aufgabe zu.',
            categories: [
              { id: 'streng', label: 'Jeder Testfall muss stimmen' },
              { id: 'locker', label: 'Ein paar Fehler sind vertretbar' },
            ],
            items: [
              {
                id: 'notfall',
                text: 'Der Assistent erkennt einen Notfall und holt eine Person dazu.',
                correctCategoryId: 'streng',
                feedback: 'Ein übersehener Notfall lässt sich nicht zurücknehmen.',
              },
              {
                id: 'betreff',
                text: 'Er schlägt einen Betreff für eine interne Mail vor.',
                correctCategoryId: 'locker',
                feedback: 'Passt der Vorschlag nicht, tippt jemand einen anderen.',
              },
              {
                id: 'protokoll',
                text: 'Er fasst eine Besprechung zusammen, und danach liest jemand alles gegen.',
                correctCategoryId: 'locker',
                feedback:
                  'Fehler fallen beim Gegenlesen auf. Das gilt, solange wirklich jemand liest.',
              },
              {
                id: 'allergie',
                text: 'Er beantwortet im Restaurant Fragen zu Allergien.',
                correctCategoryId: 'streng',
                feedback:
                  'Eine falsche Auskunft kann jemanden in Lebensgefahr bringen. Erreicht der Assistent die Schwelle nicht, antwortet ein Mensch.',
              },
              {
                id: 'erstattung',
                text: 'Er überweist Erstattungen, ohne dass jemand darauf schaut.',
                correctCategoryId: 'streng',
                feedback:
                  'Das Geld ist dann weg. Besser ist es, wenn größere Beträge zusätzlich eine Person freigibt.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was passiert bei einem Fehler, und lässt er sich noch aufhalten?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['freigabeschwelle'],
        },
        {
          slug: 'eval-wann-messen',
          type: 'MULTIPLE_CHOICE',
          title: 'Wann läuft die Sammlung wieder?',
          prompt: 'Nach welchen Änderungen misst du neu? Wähle alle aus.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'logo',
                text: 'Das Chatfenster bekommt ein neues Logo.',
                feedback: 'Nein. Auf die Antworten hat das keinen Einfluss.',
              },
              {
                id: 'modell',
                text: 'Der Anbieter ersetzt das Modell durch ein neueres.',
                feedback: 'Ja. Auch ein besseres Modell antwortet bei manchen Fällen schlechter.',
              },
              {
                id: 'satz',
                text: 'In die Systemnachricht kommt ein einziger neuer Satz.',
                feedback:
                  'Ja. Er gilt für jede Antwort. Was er nebenbei verändert, sieht man ihm nicht an.',
              },
              {
                id: 'lob',
                text: 'Eine Kundin lobt eine Antwort.',
                feedback: 'Nein. Das ist schön, aber am Assistenten hat sich nichts geändert.',
              },
              {
                id: 'ablage',
                text: 'In die Ablage kommen 30 neue Dokumente.',
                feedback:
                  'Ja. Die Suche findet jetzt andere Stellen, und damit ändern sich auch die Antworten.',
              },
            ],
            correctOptionIds: ['modell', 'satz', 'ablage'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Kann sich dadurch eine Antwort ändern?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['laufende-messung'],
        },
        {
          slug: 'eval-stichprobe-schlaegt-an',
          type: 'ORDERING',
          title: 'Die Stichprobe schlägt an',
          prompt: 'In der Stichprobe vom Montag stimmt etwas nicht. Wie geht das Team vor?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die sechs Schritte in die richtige Reihenfolge.',
            items: [
              {
                id: 'sammlung',
                text: 'Die ganze Sammlung laufen lassen, samt neuen Fällen zur Rückgabe.',
              },
              {
                id: 'auffaellig',
                text: 'Bemerken, dass sechs von zehn Antworten zur Rückgabe falsch sind.',
              },
              {
                id: 'ersetzen',
                text: 'Die alte Frist in der Ablage durch die neue ersetzen.',
              },
              {
                id: 'umleiten',
                text: 'Fragen zur Rückgabe sofort an eine Person weiterleiten.',
              },
              {
                id: 'freigeben',
                text: 'Den Assistenten wieder selbst auf Fragen zur Rückgabe antworten lassen.',
              },
              {
                id: 'ursache',
                text: 'Die Ursache suchen und in der Ablage die alte Frist finden.',
              },
            ],
            correctOrder: [
              'auffaellig',
              'umleiten',
              'ursache',
              'ersetzen',
              'sammlung',
              'freigeben',
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Solange die Ursache unklar ist, sollen keine weiteren falschen Antworten hinausgehen.',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Umgeleitet wird gleich am Anfang, freigegeben ganz am Schluss.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['laufende-messung', 'freigabeschwelle'],
        },
        {
          slug: 'eval-neues-modell',
          type: 'TRANSFER',
          title: 'Das alte Modell wird abgeschaltet',
          prompt: 'Was schlägst du dem Reisebüro vor?',
          transferContext: 'Dieselbe Vorsicht, jetzt in einem Reisebüro.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Reisebüro nutzt seit einem halben Jahr einen Assistenten. Der Anbieter schaltet das Modell dahinter in sechs Wochen ab. Das neue gilt überall als besser.',
            options: [
              {
                id: 'jetzt-messen',
                text: 'Die eigene Sammlung jetzt mit dem neuen Modell laufen lassen, die Gruppen vergleichen und erst dann umstellen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Sechs Wochen reichen, um Schwächen zu finden und zu beheben, bevor Kunden sie sehen.',
              },
              {
                id: 'beobachten',
                text: 'Gleich umstellen und in der ersten Woche jeden Tag 50 Antworten bewerten.',
                quality: 'acceptable',
                feedback:
                  'Probleme fallen so schnell auf. Die ersten falschen Antworten haben dann aber schon Kunden bekommen.',
              },
              {
                id: 'vertrauen',
                text: 'Am letzten Tag umstellen. Das neue Modell ist ja besser.',
                quality: 'problematic',
                feedback:
                  'Besser im Allgemeinen heißt nicht besser bei euren Fällen. Und am letzten Tag könnt ihr nicht mehr zurück.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer soll einen Fehler zuerst bemerken, das Team oder die Kundschaft?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['laufende-messung'],
        },
      ],
    },
  ],
};
