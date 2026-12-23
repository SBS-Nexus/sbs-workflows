import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Modul 3: LLM-Grundlagen. Das eigentliche Herzstück dieser Ausbaustufe —
 * wie Sprachmodelle tatsächlich arbeiten, ohne Marketingsprache.
 */
export const llmGrundlagenModule: ModuleDraft = {
  slug: 'llm-grundlagen',
  title: 'LLM-Grundlagen',
  summary: 'Tokens, Embeddings, Aufmerksamkeit, Kontextfenster, Nachrichtenrollen, Halluzination.',
  rationale:
    'Das ist der eigentliche Kern von AIPfad: keine Blackbox mehr, sondern nachvollziehbare Mechanik. Jede spätere Lektion zu Prompting, RAG oder Agents baut auf diesem Wortschatz auf.',
  // Kein Begriff aus dem Terminal-Modul wird hier gebraucht; so können Pfade
  // ohne Terminal und Git direkt von der Orientierung hierher führen.
  prerequisiteModuleSlugs: ['orientierung'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'tokens-und-tokenisierung',
      title: 'Tokens und Tokenisierung',
      learningObjectives: [
        'Du kannst erklären, warum ein Sprachmodell Text als Tokens statt als Buchstaben verarbeitet.',
        'Du erkennst an einem Beispielsatz, wie eine grobe Tokenisierung aussehen könnte.',
      ],
      everydayProblem:
        'Warum kostet eine Anfrage an ein Sprachmodell unterschiedlich viel, je nachdem, in welcher Sprache man schreibt? Die Antwort liegt in der Tokenisierung.',
      mentalModel:
        'Tokens sind wie Puzzleteile eines Wortes. "Sprachmodell" könnte in "Sprach" und "modell" zerfallen — zwei Teile statt eines. Ein Modell rechnet ausschließlich mit solchen Teilen, nie mit ganzen Sätzen auf einmal.',
      workedExample: {
        summary:
          'Der Satz "Verstehe, was ein Sprachmodell wirklich sieht." in einer beispielhaften Zerlegung.',
        annotations: [
          { step: 1, text: '"Ver" + "stehe" — ein längeres Wort wird in zwei Teile zerlegt.' },
          { step: 2, text: '"," — Satzzeichen sind oft eigene Tokens.' },
          {
            step: 3,
            text: '" Sprach" + "modell" — ein deutsches Kompositum zerfällt in zwei Teile.',
          },
        ],
        outcome:
          'Aus einem Satz mit sechs Wörtern werden rund 10 Tokens — die Anzahl hängt von der Sprache und den Wörtern ab.',
      },
      reflectionPrompts: [
        'Warum könnten seltene Fachbegriffe in mehr Tokens zerfallen als alltägliche Wörter?',
        'Welche Wörter aus deinem eigenen Alltag könnten in besonders viele Tokens zerfallen?',
      ],
      commonMistakes: [
        {
          mistake: 'Annehmen, ein Token entspreche immer einem ganzen Wort.',
          why: 'Lange, seltene oder zusammengesetzte Wörter — im Deutschen besonders häufig — zerfallen oft in mehrere Tokens.',
          fix: 'Bei der Einschätzung der Kosten oder Länge einer Anfrage lieber mit "etwas mehr Tokens als Wörter" rechnen.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['token', 'tokenisierung'],
      supportingConceptSlugs: [],
      prerequisiteConceptSlugs: [],
      exercises: [
        {
          slug: 'token-zerlegung-erkennen',
          type: 'SINGLE_CHOICE',
          title: 'So sieht ein Modell ein Wort',
          prompt: 'Wie könnte ein Sprachmodell das Wort „Haustürschlüssel“ verarbeiten?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'buchstaben',
                text: 'Immer Buchstabe für Buchstabe: H, a, u, s und so weiter',
                feedback:
                  'Einzelne Buchstaben wären sehr viele Teile. Häufige Wortteile fasst das Modell zusammen.',
              },
              {
                id: 'ganz',
                text: 'Immer als ein einziges Teil, weil es ein Wort ist',
                feedback: 'Lange, zusammengesetzte Wörter zerfallen oft in mehrere Teile.',
              },
              {
                id: 'teile',
                text: 'In Teilen wie „Haus“, „tür“ und „schlüssel“',
                feedback:
                  'Richtig. So ähnlich zerlegen viele Modelle lange Wörter. Die genauen Teile hängen vom Modell ab.',
              },
            ],
            correctOptionId: 'teile',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Denk an Puzzleteile, nicht an Buchstaben und nicht an ganze Wörter.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['token'],
        },
        {
          slug: 'tokens-ordering',
          type: 'ORDERING',
          title: 'Vom Text zur Antwort',
          prompt:
            'Bring die Schritte in die richtige Reihenfolge, bevor ein Sprachmodell antwortet.',
          payload: {
            kind: 'ordering',
            instruction: 'Reihenfolge von der Eingabe bis zur Verarbeitung.',
            items: [
              { id: 'text', text: 'Der eingegebene Text liegt als Zeichenkette vor.' },
              { id: 'tokens', text: 'Der Text wird in Tokens zerlegt.' },
              { id: 'embed', text: 'Jedes Token wird auf einen Bedeutungsvektor abgebildet.' },
              { id: 'verarbeitung', text: 'Das Modell verarbeitet die Vektorfolge.' },
            ],
            correctOrder: ['text', 'tokens', 'embed', 'verarbeitung'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was muss geschehen, bevor überhaupt gerechnet werden kann?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['token', 'tokenisierung'],
        },
        {
          slug: 'tokens-was-erhoeht',
          type: 'MULTIPLE_CHOICE',
          title: 'Was macht eine Anfrage länger?',
          prompt: 'Was erhöht die Zahl der Tokens in einer Anfrage? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'anhang',
                text: 'Du fügst den Text eines Protokolls an.',
                feedback: 'Richtig. Jeder zusätzliche Text wird mit zerlegt und mitgezählt.',
              },
              {
                id: 'uhrzeit',
                text: 'Du stellst die Frage abends statt morgens.',
                feedback: 'Die Uhrzeit ändert am Text nichts. Es bleiben gleich viele Tokens.',
              },
              {
                id: 'fachwoerter',
                text: 'Du ersetzt kurze Wörter durch lange, seltene Fachwörter.',
                feedback: 'Richtig. Seltene und lange Wörter zerfallen oft in mehrere Teile.',
              },
              {
                id: 'schrift',
                text: 'Du wählst im Fenster eine größere Schrift.',
                feedback: 'Die Schriftgröße ist nur Anzeige. Das Modell bekommt denselben Text.',
              },
              {
                id: 'wiederholen',
                text: 'Du wiederholst die Vorgaben am Ende noch einmal.',
                feedback: 'Richtig. Auch Wiederholtes zählt. Manchmal lohnt es sich trotzdem.',
              },
            ],
            correctOptionIds: ['anhang', 'fachwoerter', 'wiederholen'],
          },
          hints: [
            { level: 1, kind: 'impulse', text: 'Was ändert den Text, den das Modell bekommt?' },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['token', 'tokenisierung'],
        },
        {
          slug: 'tokens-menge-schaetzen',
          type: 'TRANSFER',
          title: 'Dreihundert Briefe',
          prompt: 'Wie schätzt das Team die Menge ein?',
          transferContext: 'Dieselbe Zerlegung in Tokens, jetzt als Grundlage einer Schätzung.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Team will 300 deutsche Kundenbriefe mit je rund 400 Wörtern zusammenfassen lassen. Abgerechnet wird nach Tokens. Vorab soll jemand die Menge schätzen.',
            options: [
              {
                id: 'messen',
                text: 'Zehn echte Briefe zerlegen lassen, den Durchschnitt nehmen und auf 300 hochrechnen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Der Wert kommt aus den echten Texten und aus dem Modell, das ihr nutzt.',
              },
              {
                id: 'woerter',
                text: 'Mit genau 120.000 Tokens rechnen, denn 300 mal 400 Wörter sind 120.000.',
                quality: 'problematic',
                feedback:
                  'Wörter und Tokens sind nicht dasselbe. Im Deutschen sind es meist mehr Tokens als Wörter.',
              },
              {
                id: 'aufschlag',
                text: 'Von 120.000 Wörtern ausgehen und großzügig etwas aufschlagen.',
                quality: 'acceptable',
                feedback:
                  'Als erste Schätzung brauchbar. Wie groß der Aufschlag sein muss, zeigt erst eine Probe.',
              },
            ],
          },
          hints: [
            { level: 1, kind: 'impulse', text: 'Sind Wörter und Tokens dasselbe?' },
            {
              level: 2,
              kind: 'concept',
              text: 'Wie viele Tokens entstehen, hängt von Sprache, Wörtern und Modell ab. Das lässt sich messen.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['tokenisierung'],
        },
      ],
    },
    {
      slug: 'embeddings-und-aufmerksamkeit',
      title: 'Embeddings und Aufmerksamkeit',
      learningObjectives: [
        'Du kannst erklären, was ein Embedding über ein Token aussagt.',
        'Du erkennst die Rolle von Aufmerksamkeit (Attention) bei der Interpretation eines Satzes.',
      ],
      everydayProblem:
        'Wie "weiß" ein Modell, dass sich "es" im Satz "Die Katze jagte die Maus, weil es hungrig war" auf die Katze bezieht und nicht auf die Maus?',
      mentalModel:
        'Ein Embedding ist wie eine Koordinate auf einer Bedeutungslandkarte — ähnliche Begriffe liegen nah beieinander. Aufmerksamkeit ist der Blick, mit dem das Modell für jedes Wort entscheidet, welche anderen Wörter im Satz gerade wichtig sind.',
      workedExample: {
        summary: 'Aufmerksamkeit löst eine Mehrdeutigkeit auf.',
        annotations: [
          { step: 1, text: 'Satz: "Die Katze jagte die Maus, weil es hungrig war."' },
          { step: 2, text: 'Für das Wort "es" gewichtet das Modell "Katze" stärker als "Maus".' },
          {
            step: 3,
            text: 'Grund: Kater/Katze und Hunger passen im gelernten Muster besser zusammen als Maus und Jagdverhalten.',
          },
        ],
        outcome:
          'Die richtige Zuordnung entsteht aus gelernten Gewichtungen, nicht aus echtem Verstehen im menschlichen Sinn.',
      },
      reflectionPrompts: [
        'Fällt dir ein Satz ein, der ohne Kontext mehrdeutig wäre?',
        'Wie würdest du einer anderen Person in einem Satz erklären, was ein Embedding ist?',
      ],
      commonMistakes: [
        {
          mistake:
            'Embeddings mit "das Modell versteht die Bedeutung wie ein Mensch" gleichsetzen.',
          why: 'Ein Embedding ist eine erlernte statistische Position, kein bewusstes Verständnis.',
          fix: 'Embeddings als "Ähnlichkeit gemäß Trainingsdaten" verstehen, nicht als echtes Begreifen.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['embedding', 'transformer-aufmerksamkeit'],
      supportingConceptSlugs: ['token'],
      prerequisiteConceptSlugs: ['tokenisierung'],
      exercises: [
        {
          slug: 'embedding-single-choice',
          type: 'SINGLE_CHOICE',
          title: 'Bedeutungsnähe erkennen',
          prompt:
            'Welche zwei Wörter lägen in einem gut trainierten Embedding-Raum vermutlich am nächsten beieinander?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: '"König" und "Königin"',
                feedback: 'Richtig — beide Wörter treten in sehr ähnlichen Zusammenhängen auf.',
              },
              {
                id: 'b',
                text: '"König" und "Fahrrad"',
                feedback: 'Diese Begriffe teilen kaum gemeinsame Verwendungskontexte.',
              },
              {
                id: 'c',
                text: '"König" und "gestern"',
                feedback: 'Ein Substantiv und ein Zeitwort ohne inhaltliche Nähe.',
              },
            ],
            correctOptionId: 'a',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Embeddings gruppieren Wörter, die in ähnlichen Sätzen auftauchen.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['embedding'],
        },
        {
          slug: 'embedding-oder-aufmerksamkeit',
          type: 'CLASSIFICATION',
          title: 'Welcher Baustein ist gemeint?',
          prompt: 'Ordne jede Beschreibung zu.',
          payload: {
            kind: 'classification',
            instruction: 'Geht es um das Embedding oder um die Aufmerksamkeit?',
            categories: [
              { id: 'embedding', label: 'Embedding' },
              { id: 'aufmerksamkeit', label: 'Aufmerksamkeit' },
            ],
            items: [
              {
                id: 'karte',
                text: 'Gibt einem Token einen Ort auf der Bedeutungslandkarte.',
                correctCategoryId: 'embedding',
                feedback: 'Das Embedding ist die Koordinate. Ähnliches liegt nah beieinander.',
              },
              {
                id: 'gewicht',
                text: 'Gewichtet, welche anderen Wörter im Satz gerade wichtig sind.',
                correctCategoryId: 'aufmerksamkeit',
                feedback: 'Die Aufmerksamkeit verteilt Gewicht auf die anderen Teile des Satzes.',
              },
              {
                id: 'bezug',
                text: 'Hilft, „sie“ im Satz einer Person zuzuordnen.',
                correctCategoryId: 'aufmerksamkeit',
                feedback: 'Bezüge entstehen durch den Blick auf die anderen Wörter.',
              },
              {
                id: 'naehe',
                text: 'Sorgt dafür, dass „Hund“ und „Katze“ näher beieinanderliegen als „Hund“ und „Steuer“.',
                correctCategoryId: 'embedding',
                feedback: 'Nähe auf der Landkarte ist die Sache des Embeddings.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Geht es um den Ort eines Begriffs oder um den Blick auf die anderen Wörter?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['embedding', 'transformer-aufmerksamkeit'],
        },
        {
          slug: 'aufmerksamkeit-bank',
          type: 'MULTIPLE_CHOICE',
          title: 'Welche Bank ist gemeint?',
          prompt:
            'Welche Wörter helfen am meisten, „Bank“ hier als Sitzbank zu verstehen? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            context: 'Satz: „Nach der langen Wanderung setzte sie sich im Park auf eine Bank.“',
            options: [
              {
                id: 'nach',
                text: '„Nach“',
                feedback: 'Das Wort verrät nichts darüber, welche Bank gemeint ist.',
              },
              {
                id: 'setzte',
                text: '„setzte“',
                feedback:
                  'Richtig. Auf eine Sitzbank setzt man sich. Zu einem Geldinstitut passt das nicht.',
              },
              {
                id: 'park',
                text: '„Park“',
                feedback: 'Richtig. Der Ort spricht deutlich für die Sitzbank.',
              },
              {
                id: 'der',
                text: '„der“',
                feedback: 'Artikel helfen bei dieser Frage nicht weiter.',
              },
            ],
            correctOptionIds: ['setzte', 'park'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Wörter würden in einem Satz über ein Geldinstitut stören?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['transformer-aufmerksamkeit'],
        },
        {
          slug: 'attention-transfer',
          type: 'TRANSFER',
          title: 'Aufmerksamkeit in einem neuen Satz',
          prompt:
            'Im Satz "Der Arzt sprach mit der Patientin, bevor sie das Zimmer verließ" — worauf bezieht sich "sie" am wahrscheinlichsten, und warum ist das für ein Modell keine sichere Entscheidung?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Sprachmodell muss "sie" im obigen Satz einem Bezugswort zuordnen, ohne zusätzlichen Kontext.',
            options: [
              {
                id: 'a',
                text: '"sie" bezieht sich eindeutig und garantiert auf die Patientin.',
                quality: 'problematic',
                feedback:
                  'Grammatisch naheliegend, aber ohne weiteren Kontext keine Garantie — Sprache lässt hier Spielraum.',
              },
              {
                id: 'b',
                text: 'Die Zuordnung ist eine wahrscheinlichkeitsbasierte Schätzung, keine sichere Ableitung.',
                quality: 'optimal',
                feedback:
                  'Genau — Aufmerksamkeit liefert eine Gewichtung, keinen Beweis. Bei mehrdeutigen Sätzen kann sie danebenliegen.',
              },
              {
                id: 'c',
                text: 'Das Modell fragt in so einem Fall automatisch nach, welche Person gemeint ist.',
                quality: 'problematic',
                feedback:
                  'Ohne explizite Aufforderung dazu trifft das Modell in der Regel einfach die wahrscheinlichste Annahme.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Ist die Zuordnung eine Gewissheit oder eine Wahrscheinlichkeit?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 6,
          transferContext: 'Neuer Beispielsatz, nicht aus dem Lektionsbeispiel übernommen.',
          conceptSlugs: ['transformer-aufmerksamkeit'],
        },
      ],
    },
    {
      slug: 'training-inferenz-und-kontext',
      title: 'Training, Inferenz und Kontextfenster',
      learningObjectives: [
        'Du kannst Training und Inferenz an ihrem jeweiligen Zweck unterscheiden.',
        'Du kannst erklären, warum ein Chatverlauf irgendwann "vergessen" wirkt.',
      ],
      everydayProblem:
        'Nach einer langen Unterhaltung mit einem Chatbot wirkt er plötzlich, als hätte er den Anfang des Gesprächs vergessen — obwohl nichts gelöscht wurde.',
      mentalModel:
        'Training ist wie das jahrelange Auswendiglernen eines Nachschlagewerks — einmalig, aufwendig, danach abgeschlossen. Inferenz ist das schnelle Nachschlagen bei einer konkreten Frage, ohne dabei etwas Neues zu lernen. Das Kontextfenster ist der Schreibtisch, auf dem nur begrenzt viele Notizzettel gleichzeitig Platz haben.',
      workedExample: {
        summary: 'Ein Kontextfenster füllt sich im Laufe eines Gesprächs.',
        annotations: [
          {
            step: 1,
            text: 'Nachricht 1–5: passen bequem auf den Schreibtisch (das Kontextfenster).',
          },
          {
            step: 2,
            text: 'Nachricht 30: der Schreibtisch ist voll, ältere Zettel fallen herunter.',
          },
          {
            step: 3,
            text: 'Das Modell antwortet weiterhin — aber ohne die frühen Nachrichten vor Augen zu haben.',
          },
        ],
        outcome:
          'Kein Fehler, sondern eine feste Grenze: Was nicht mehr im Kontextfenster liegt, ist für die aktuelle Antwort unsichtbar.',
      },
      reflectionPrompts: [
        'Was würdest du tun, wenn ein wichtiges Detail früh im Gespräch stand und lang zurückliegt?',
        'Woran könntest du im Gespräch selbst merken, dass ältere Nachrichten nicht mehr berücksichtigt werden?',
      ],
      commonMistakes: [
        {
          mistake: '"Das Modell lernt aus unserem Gespräch dazu" annehmen.',
          why: 'Inferenz verändert die Modellgewichte nicht — nach dem Gespräch ist nichts dauerhaft gelernt.',
          fix: 'Wichtige, wiederkehrende Informationen jedes Mal erneut mitgeben, statt auf Erinnerung zu hoffen.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['training-vs-inferenz', 'context-window'],
      supportingConceptSlugs: [],
      prerequisiteConceptSlugs: ['transformer-aufmerksamkeit'],
      exercises: [
        {
          slug: 'context-window-single-choice',
          type: 'SINGLE_CHOICE',
          title: 'Kontextfenster einschätzen',
          prompt:
            'Ein Gespräch wird sehr lang. Was passiert am ehesten, wenn das Kontextfenster voll ist?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: 'Das Modell verweigert jede weitere Antwort.',
                feedback:
                  'In der Regel antwortet das Modell weiter — nur ohne die ältesten Inhalte im Blick.',
              },
              {
                id: 'b',
                text: 'Ältere Inhalte fallen heraus oder werden gekürzt und sind für die nächste Antwort nicht mehr sichtbar.',
                feedback: 'Richtig.',
              },
              {
                id: 'c',
                text: 'Das Modell speichert automatisch alles dauerhaft in einer Datenbank.',
                feedback:
                  'Das würde eine zusätzliche, bewusst gebaute Funktion voraussetzen — nicht das Standardverhalten.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            { level: 1, kind: 'impulse', text: 'Denk an den Schreibtisch mit begrenztem Platz.' },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['context-window'],
        },
        {
          slug: 'training-inferenz-multiple-choice',
          type: 'MULTIPLE_CHOICE',
          title: 'Training oder Inferenz?',
          prompt: 'Welche Aussagen treffen auf Inferenz zu (nicht auf Training)? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'a',
                text: 'Findet bei jeder einzelnen Anfrage statt.',
                feedback: 'Richtig — jede Nachricht löst eine neue Inferenz aus.',
              },
              {
                id: 'b',
                text: 'Verändert die Modellgewichte dauerhaft.',
                feedback: 'Das ist Training, nicht Inferenz.',
              },
              {
                id: 'c',
                text: 'Nutzt bereits fertig gelernte, eingefrorene Gewichte.',
                feedback: 'Richtig — Inferenz verwendet, was Training zuvor gelernt hat.',
              },
              {
                id: 'd',
                text: 'Braucht typischerweise riesige Textmengen über Tage oder Wochen.',
                feedback: 'Das beschreibt Training.',
              },
            ],
            correctOptionIds: ['a', 'c'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was passiert bei jeder deiner Chatnachrichten — Lernen oder Anwenden?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['training-vs-inferenz'],
        },
        {
          slug: 'kontextfenster-rechnen',
          type: 'FILL_IN',
          title: 'Wie viel Platz bleibt?',
          prompt: 'Rechne aus, wie viel Platz für die Antwort bleibt.',
          payload: {
            kind: 'fillIn',
            template:
              'Das Kontextfenster fasst 8.000 Tokens. Die Anweisungen brauchen 500, der bisherige Verlauf 5.500 und deine neue Frage mit Anhang 1.200. Zusammen belegt das {{blank:belegt}} Tokens. Für die Antwort bleiben {{blank:rest}} Tokens.',
            blanks: [
              {
                id: 'belegt',
                accepted: ['7200', '7.200', '7 200'],
                description: 'Summe aus Anweisungen, Verlauf und Frage',
                wrongHint: 'Zähle alle drei Teile zusammen: 500, 5.500 und 1.200.',
              },
              {
                id: 'rest',
                accepted: ['800'],
                description: 'Freier Platz im Fenster',
                wrongHint: 'Zieh die Summe von 8.000 ab.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'In diesem Beispiel teilen sich Eingabe und Antwort dasselbe Fenster.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['context-window'],
        },
        {
          slug: 'kontext-vorgabe-verloren',
          type: 'TRANSFER',
          title: 'Die Vorgabe ist weg',
          prompt: 'Wie bekommst du wieder passende Texte?',
          transferContext: 'Das Kontextfenster, jetzt in einer langen eigenen Unterhaltung.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Du schreibst mit einem Chatbot Texte für Kinder ab acht Jahren. Die Altersangabe hast du ganz am Anfang gemacht. Nach vielen langen Nachrichten klingen die Texte plötzlich wie für Erwachsene.',
            options: [
              {
                id: 'erinnern',
                text: 'Schreiben: „Erinnere dich bitte an den Anfang unseres Gesprächs.“',
                quality: 'problematic',
                feedback:
                  'Liegt der Anfang nicht mehr im Kontextfenster, hilft auch Bitten nicht. Das Modell sieht ihn nicht.',
              },
              {
                id: 'trainieren',
                text: 'Die Vorgabe zehnmal hintereinander schreiben, damit das Modell sie lernt und dauerhaft behält.',
                quality: 'problematic',
                feedback:
                  'Im Gespräch lernt das Modell nichts dauerhaft. Einmal genügt, solange die Vorgabe im Fenster liegt.',
              },
              {
                id: 'anpassen',
                text: 'Die Texte ab jetzt von Hand kindgerecht umschreiben.',
                quality: 'acceptable',
                feedback: 'Das Ergebnis stimmt, kostet aber jedes Mal Arbeit. Die Ursache bleibt.',
              },
              {
                id: 'mitgeben',
                text: 'Die Vorgabe erneut mitgeben, am besten in einem neuen Gespräch mit kurzer Zusammenfassung.',
                quality: 'optimal',
                feedback:
                  'Richtig. So liegt das Wichtige wieder auf dem Schreibtisch, und es ist Platz für Neues.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was sieht das Modell von der ersten Nachricht noch?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Was nicht mehr im Kontextfenster liegt, ist für die Antwort unsichtbar.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['context-window', 'training-vs-inferenz'],
        },
      ],
    },
    {
      slug: 'nachrichtenrollen-und-halluzination',
      title: 'Nachrichtenrollen und Halluzination',
      learningObjectives: [
        'Du kannst die drei Nachrichtenrollen System, User und Assistant unterscheiden.',
        'Du kannst erklären, warum Halluzinationen strukturell entstehen, nicht zufällig.',
      ],
      everydayProblem:
        'Ein Chatbot nennt eine Quelle, die es gar nicht gibt — mit vollem Selbstvertrauen. Wie kann das passieren, ohne dass etwas "kaputt" ist?',
      mentalModel:
        'Ein Chatverlauf ist ein Skript mit drei Sprechrollen: System (die Regieanweisung im Hintergrund), User (deine Zeilen) und Assistant (die bisherigen Antworten). Eine Halluzination entsteht, weil das Modell bei jedem Wort nur das plausibelste nächste Token vorhersagt — ohne eingebauten Abgleich mit einer Faktendatenbank.',
      workedExample: {
        summary: 'Drei Rollen füllen gemeinsam das Kontextfenster.',
        annotations: [
          { step: 1, text: 'System: "Antworte auf Deutsch, höflich und knapp."' },
          { step: 2, text: 'User: "Was ist ein Kontextfenster?"' },
          {
            step: 3,
            text: 'Assistant: die vorherige Antwort des Modells — für den nächsten Zug wieder Teil des Kontexts.',
          },
        ],
        outcome: 'Alle drei Rollen zusammen bestimmen, wie die nächste Antwort ausfällt.',
      },
      reflectionPrompts: [
        'Wann würdest du einer KI-Antwort mit einer konkreten Zahl oder einem Zitat besonders kritisch begegnen?',
        'Welche der drei Nachrichtenrollen bestimmst du beim Chatten selbst, welche nicht?',
      ],
      commonMistakes: [
        {
          mistake:
            'Eine Halluzination als seltenen "Ausrutscher" statt als strukturelle Eigenschaft verstehen.',
          why: 'Ohne eingebauten Faktenabgleich kann jede Antwort — nicht nur seltene Ausnahmen — plausibel und falsch zugleich sein.',
          fix: 'Bei Fakten, Zahlen, Zitaten und Quellenangaben grundsätzlich gegenprüfen, unabhängig davon, wie sicher die Antwort klingt.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['nachrichtenrollen', 'halluzination'],
      supportingConceptSlugs: ['training-vs-inferenz'],
      prerequisiteConceptSlugs: ['context-window', 'training-vs-inferenz'],
      exercises: [
        {
          slug: 'nachrichtenrollen-zuordnen',
          type: 'CLASSIFICATION',
          title: 'Wer spricht hier?',
          prompt: 'Ordne jede Zeile ihrer Rolle zu.',
          payload: {
            kind: 'classification',
            instruction: 'Aus welcher Rolle stammt die Zeile?',
            categories: [
              { id: 'system', label: 'System' },
              { id: 'user', label: 'User' },
              { id: 'assistant', label: 'Assistant' },
            ],
            items: [
              {
                id: 'regie',
                text: '„Antworte immer auf Deutsch und in höchstens drei Sätzen.“',
                correctCategoryId: 'system',
                feedback: 'Eine Regieanweisung für das ganze Gespräch.',
              },
              {
                id: 'frage',
                text: '„Was bedeutet das Wort Inferenz?“',
                correctCategoryId: 'user',
                feedback: 'Eine Frage der Person, die den Chat benutzt.',
              },
              {
                id: 'antwort',
                text: '„Inferenz nennt man das Anwenden eines fertig trainierten Modells.“',
                correctCategoryId: 'assistant',
                feedback: 'Eine Antwort des Modells. Für den nächsten Zug gehört sie zum Kontext.',
              },
              {
                id: 'nachfrage',
                text: '„Kannst du dafür ein Beispiel geben?“',
                correctCategoryId: 'user',
                feedback: 'Auch eine Nachfrage kommt von der Person im Chat.',
              },
            ],
          },
          hints: [
            { level: 1, kind: 'impulse', text: 'Wer gibt Regeln vor, wer fragt, wer antwortet?' },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['nachrichtenrollen'],
        },
        {
          slug: 'nachrichtenrollen-ordering',
          type: 'ORDERING',
          title: 'Rollen zuordnen',
          prompt:
            'Ordne die Zeilen eines Gesprächsausschnitts den passenden Rollen zu — von System bis zur aktuellen Frage.',
          payload: {
            kind: 'ordering',
            instruction: 'In der Reihenfolge, in der sie im Kontextfenster stehen.',
            items: [
              { id: 'system', text: 'System: "Antworte knapp und auf Deutsch."' },
              { id: 'user1', text: 'User: "Was ist ein Token?"' },
              {
                id: 'assistant1',
                text: 'Assistant: "Die kleinste Texteinheit, mit der ein Modell rechnet."',
              },
              { id: 'user2', text: 'User: "Und was ist ein Kontextfenster?"' },
            ],
            correctOrder: ['system', 'user1', 'assistant1', 'user2'],
          },
          hints: [{ level: 1, kind: 'impulse', text: 'Die Regieanweisung steht immer zuerst.' }],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['nachrichtenrollen'],
        },
        {
          slug: 'halluzination-wo-hoch',
          type: 'MULTIPLE_CHOICE',
          title: 'Wo ist Vorsicht nötig?',
          prompt:
            'Bei welchen Bitten ist das Risiko einer erfundenen Angabe besonders hoch? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'quelle',
                text: '„Nenne mir drei Studien dazu, mit Titel und Seitenzahl.“',
                feedback:
                  'Richtig. Quellenangaben haben eine feste Form. Das Modell kann sie täuschend echt nachbilden.',
              },
              {
                id: 'umformulieren',
                text: '„Formuliere meinen Absatz freundlicher.“',
                feedback: 'Der Inhalt kommt von dir. Neue Fakten sind dafür nicht nötig.',
              },
              {
                id: 'firma',
                text: '„In welchem Jahr wurde diese kleine Tischlerei gegründet?“',
                feedback:
                  'Richtig. Zu seltenen Einzelheiten gibt es wenig Trainingstext. Das Modell füllt die Lücke plausibel.',
              },
              {
                id: 'zitat',
                text: '„Was hat die Bürgermeisterin dazu wörtlich gesagt?“',
                feedback:
                  'Richtig. Ein wörtliches Zitat muss stimmen. Das Modell erzeugt aber nur wahrscheinliche Sätze.',
              },
              {
                id: 'sortieren',
                text: '„Ordne meine zehn Stichpunkte nach Thema.“',
                feedback:
                  'Du lieferst alles selbst. Prüfen kannst du das Ergebnis mit einem Blick.',
              },
            ],
            correctOptionIds: ['quelle', 'firma', 'zitat'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wo müsste das Modell etwas wissen, das du ihm nicht gegeben hast?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['halluzination'],
        },
        {
          slug: 'halluzination-scenario',
          type: 'SCENARIO_DECISION',
          title: 'Mit einer möglichen Halluzination umgehen',
          prompt:
            'Ein Sprachmodell nennt in einer Antwort ein konkretes Gesetz mit Paragraf und Jahr. Wie gehst du am besten damit um?',
          payload: {
            kind: 'scenarioDecision',
            scenario: 'Du brauchst die Angabe für ein offizielles Dokument.',
            options: [
              {
                id: 'a',
                text: 'Übernehmen — die Angabe klingt präzise und sicher formuliert.',
                quality: 'problematic',
                feedback:
                  'Sicherer Tonfall ist kein Beleg für Richtigkeit — das ist genau das Risiko einer Halluzination.',
              },
              {
                id: 'b',
                text: 'Die Angabe an einer offiziellen Quelle gegenprüfen, bevor sie verwendet wird.',
                quality: 'optimal',
                feedback:
                  'Richtig — bei Fakten mit Konsequenzen gehört eine unabhängige Prüfung dazu.',
              },
              {
                id: 'c',
                text: 'Das Modell erneut fragen, ob die Angabe stimmt.',
                quality: 'acceptable',
                feedback:
                  'Kann helfen, ist aber kein verlässlicher Beweis — dasselbe Modell kann seinen eigenen Fehler wiederholen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was sagt der selbstsichere Tonfall über die Richtigkeit aus?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['halluzination'],
        },
      ],
    },
  ],
};
