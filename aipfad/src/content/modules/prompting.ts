import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Modul 4: Prompting-Grundlagen. Prompting als Handwerk, nicht als
 * Formelsammlung — Ziel, Kontext, Constraints, Zerlegung, Iteration.
 */
export const promptingModule: ModuleDraft = {
  slug: 'prompting-grundlagen',
  title: 'Prompting-Grundlagen',
  summary: 'Ziel, Kontext, Constraints, Zerlegung, Iteration — wirksame Prompts als Handwerk.',
  rationale:
    'Sobald der technische Wortschatz aus LLM-Grundlagen sitzt, lässt sich Prompting nicht mehr als Zauberformeln lehren, sondern als Anwendung dessen, was ein Modell tatsächlich braucht: Ziel, Kontext und Grenzen.',
  prerequisiteModuleSlugs: ['llm-grundlagen'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'ziel-und-kontext',
      title: 'Ziel und Kontext',
      learningObjectives: [
        'Du kannst einen vagen Prompt an fehlendem Ziel oder Kontext erkennen.',
        'Du kannst einen Prompt um ein konkretes Ziel und nötigen Kontext ergänzen.',
      ],
      everydayProblem:
        '"Schreib mir was über unser Produkt" liefert fast immer ein enttäuschendes Ergebnis — nicht, weil das Modell schwach ist, sondern weil die Aufgabe selbst unterbestimmt ist.',
      mentalModel:
        'Ein Prompt ohne Ziel und Kontext ist wie eine Wegbeschreibung ohne Zielort: "Fahr einfach los" — jede Richtung ist technisch korrekt und trotzdem meistens falsch.',
      workedExample: {
        summary: 'Derselbe Auftrag, einmal vage und einmal konkret.',
        annotations: [
          { step: 1, text: 'Vage: "Schreib was über unser Produkt."' },
          { step: 2, text: 'Ziel ergänzt: "...für eine Ankündigung an bestehende Kundschaft."' },
          {
            step: 3,
            text: 'Kontext ergänzt: "Das Produkt ist eine Terminplanungs-App für kleine Praxen, Hauptvorteil: weniger Telefonanrufe."',
          },
        ],
        outcome: 'Erst mit Ziel und Kontext kann das Modell den Ergebnisraum sinnvoll eingrenzen.',
      },
      reflectionPrompts: [
        'Woran erkennst du im Rückblick, dass eine deiner eigenen Anfragen zu vage war?',
        'Welches Ziel hättest du bei deiner letzten KI-Anfrage genauer benennen können?',
      ],
      commonMistakes: [
        {
          mistake: 'Bei einem enttäuschenden Ergebnis sofort das Modell wechseln.',
          why: 'Oft liegt es nicht am Modell, sondern am fehlenden Ziel oder Kontext im Prompt.',
          fix: 'Erst prüfen: Steht das Ziel klar da? Fehlt Hintergrundwissen, das das Modell nicht haben kann?',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['prompt-ziel-und-kontext'],
      supportingConceptSlugs: [],
      prerequisiteConceptSlugs: ['nachrichtenrollen'],
      exercises: [
        {
          slug: 'ziel-kontext-single-choice',
          type: 'SINGLE_CHOICE',
          title: 'Was fehlt hier?',
          prompt:
            'Prompt: "Verbessere diesen Text." — Was fehlt für ein verlässliches Ergebnis am ehesten?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'a',
                text: 'Nichts — der Prompt ist bereits klar genug.',
                feedback:
                  'Ohne zu wissen, WOFÜR verbessert werden soll (kürzer? förmlicher? fehlerfrei?), bleibt viel Interpretationsspielraum.',
              },
              {
                id: 'b',
                text: 'Ziel und Kontext: wofür der Text gebraucht wird und was "besser" hier bedeuten soll.',
                feedback: 'Richtig.',
              },
              {
                id: 'c',
                text: 'Ein längerer, formellerer Satzbau.',
                feedback: 'Länge allein macht einen Prompt nicht präziser.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            { level: 1, kind: 'impulse', text: 'Was bedeutet "besser" in diesem Fall konkret?' },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['prompt-ziel-und-kontext'],
        },
        {
          slug: 'ziel-oder-kontext',
          type: 'CLASSIFICATION',
          title: 'Ziel oder Kontext?',
          prompt: 'Du bittest um einen Text für ein Nachbarschaftsfest. Ordne jeden Satz ein.',
          payload: {
            kind: 'classification',
            instruction: 'Sagt der Satz, was herauskommen soll, oder beschreibt er die Lage?',
            categories: [
              { id: 'ziel', label: 'Ziel' },
              { id: 'kontext', label: 'Kontext' },
            ],
            items: [
              {
                id: 'einladung',
                text: '„Schreibe eine Einladung zum Nachbarschaftsfest.“',
                correctCategoryId: 'ziel',
                feedback: 'Der Satz sagt, was entstehen soll.',
              },
              {
                id: 'familien',
                text: '„Eingeladen sind 40 Leute, viele mit kleinen Kindern.“',
                correctCategoryId: 'kontext',
                feedback: 'Der Satz beschreibt, für wen der Text ist.',
              },
              {
                id: 'mitbringen',
                text: '„Danach soll jede Person wissen, was sie mitbringt.“',
                correctCategoryId: 'ziel',
                feedback: 'Der Satz nennt die gewünschte Wirkung. Auch das gehört zum Ziel.',
              },
              {
                id: 'vorjahr',
                text: '„Im letzten Jahr fehlte am Ende das Geschirr.“',
                correctCategoryId: 'kontext',
                feedback: 'Hintergrund, den das Modell sonst nicht kennen kann.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Kannst du vor den Satz „Am Ende möchte ich“ stellen?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['prompt-ziel-und-kontext'],
        },
        {
          slug: 'ziel-lieferant-reparieren',
          type: 'PROMPT_REPAIR',
          title: 'Eine Mail mit Auftrag',
          prompt: 'Verbessere den folgenden Prompt.',
          payload: {
            kind: 'promptRepair',
            flawedPrompt: 'Schreib eine Mail an unseren Lieferanten.',
            flaws: [
              'Das Ziel fehlt: Was soll der Lieferant danach tun?',
              'Der Kontext fehlt: Was ist passiert?',
            ],
            options: [
              {
                id: 'gut',
                text: 'Schreib eine wirklich gute, freundliche und professionelle Mail an unseren Lieferanten, die sofort überzeugt.',
                quality: 'problematic',
                feedback:
                  '„Gut“ und „professionell“ nennen weder Anlass noch Ziel. Das Modell muss weiter raten.',
              },
              {
                id: 'anlass',
                text: 'Schreib eine Mail an unseren Lieferanten. Am Montag fehlten 20 Stühle. Er soll einen Termin für die Nachlieferung nennen.',
                quality: 'optimal',
                feedback: 'Richtig. Der Anlass steht da, und das Ziel ist klar: ein Termin.',
              },
              {
                id: 'nur-anlass',
                text: 'Schreib eine Mail an unseren Lieferanten. Bei der Lieferung von Montag haben 20 Stühle gefehlt, und wir haben uns sehr geärgert.',
                quality: 'acceptable',
                feedback: 'Der Kontext stimmt. Was der Lieferant tun soll, bleibt aber offen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was müsste eine Kollegin wissen, die diese Mail für dich schreibt?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['prompt-ziel-und-kontext'],
        },
        {
          slug: 'kontext-fuer-die-vertretung',
          type: 'TRANSFER',
          title: 'Eine Übergabe an Menschen',
          prompt: 'Welche Angaben braucht die Kollegin wirklich? Mehrfachauswahl.',
          transferContext: 'Ziel und Kontext, jetzt bei einer Übergabe an einen Menschen.',
          payload: {
            kind: 'multipleChoice',
            context:
              'Du bist krank und schreibst einer Kollegin: „Kannst du bitte das mit dem Angebot machen?“',
            options: [
              {
                id: 'welches',
                text: 'Um welches Angebot und welche Kundin es geht',
                feedback: 'Richtig. Ohne diese Angabe kann sie nicht einmal anfangen.',
              },
              {
                id: 'ausrufe',
                text: 'Drei Ausrufezeichen, damit klar ist, wie dringend es ist',
                feedback: 'Dringend klingt noch nicht klar. Ein Termin sagt mehr.',
              },
              {
                id: 'bis-wann',
                text: 'Was bis wann fertig sein soll',
                feedback: 'Richtig. Das ist das Ziel, und es lässt sich prüfen.',
              },
              {
                id: 'absprache',
                text: 'Was mit der Kundin schon besprochen ist',
                feedback: 'Richtig. Dieses Hintergrundwissen hast nur du.',
              },
              {
                id: 'lebenslauf',
                text: 'Wie lange du schon in der Firma arbeitest',
                feedback: 'Das stimmt vielleicht, hilft bei der Aufgabe aber nicht.',
              },
            ],
            correctOptionIds: ['welches', 'bis-wann', 'absprache'],
          },
          hints: [
            { level: 1, kind: 'impulse', text: 'Was würdest du an ihrer Stelle zurückfragen?' },
            {
              level: 2,
              kind: 'concept',
              text: 'Ziel heißt: Was soll herauskommen? Kontext heißt: Was muss man dafür wissen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['prompt-ziel-und-kontext'],
        },
      ],
    },
    {
      slug: 'constraints-und-beispiele',
      title: 'Constraints und Beispiele',
      learningObjectives: [
        'Du kannst erklären, wie Einschränkungen den Ergebnisraum eines Prompts eingrenzen.',
        'Du kannst ein Beispiel gezielt einsetzen, um ein gewünschtes Format zu zeigen.',
      ],
      everydayProblem:
        'Eine Antwort ist inhaltlich richtig, aber viel zu lang, im falschen Tonfall oder im falschen Format — und muss von Hand nachbearbeitet werden.',
      mentalModel:
        'Constraints sind die Leitplanken einer Straße: Sie verhindern nicht die Fahrt, sie verhindern das Abkommen von der Strecke. Ein Beispiel ist ein Wegweiser mit Foto — "so soll das Ziel ungefähr aussehen".',
      workedExample: {
        summary: 'Ein Prompt mit Ziel, Kontext und zusätzlichen Constraints.',
        annotations: [
          {
            step: 1,
            text: 'Ziel + Kontext: Ankündigungstext für Terminplanungs-App, Zielgruppe Praxen.',
          },
          { step: 2, text: 'Constraint: "Maximal 80 Wörter, keine Ausrufezeichen, Sie-Form."' },
          {
            step: 3,
            text: 'Beispiel: ein kurzer Beispielsatz im gewünschten Ton wird mitgegeben.',
          },
        ],
        outcome:
          'Constraints und ein Beispiel schränken den Ergebnisraum spürbar ein — weniger Nacharbeit.',
      },
      reflectionPrompts: [
        'Welche Einschränkung (Länge, Tonfall, Format) fehlt dir am häufigsten in eigenen Prompts?',
        'Wann hast du zuletzt ein Beispiel genutzt, um ein gewünschtes Format zu zeigen?',
      ],
      commonMistakes: [
        {
          mistake: 'Viele Constraints auf einmal ohne Priorität nennen.',
          why: 'Widersprüchliche oder zu viele gleichzeitige Einschränkungen verwirren das Ergebnis eher, als es zu schärfen.',
          fix: 'Die zwei bis drei wichtigsten Einschränkungen zuerst nennen, den Rest bei Bedarf nachschärfen.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['prompt-constraints-und-beispiele'],
      supportingConceptSlugs: ['prompt-ziel-und-kontext'],
      prerequisiteConceptSlugs: ['prompt-ziel-und-kontext'],
      exercises: [
        {
          slug: 'beispiel-zeigt-format',
          type: 'SINGLE_CHOICE',
          title: 'Ein Format zeigen',
          prompt:
            'Du brauchst eine Preisliste, in der jede Zeile gleich aufgebaut ist. Womit zeigst du das am klarsten?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'ordentlich',
                text: '„Bitte ordentlich und übersichtlich.“',
                feedback: 'Darunter versteht jede Person etwas anderes. Das Modell muss raten.',
              },
              {
                id: 'immer',
                text: '„Mach es so wie immer.“',
                feedback: 'Das Modell kennt dein „immer“ nicht.',
              },
              {
                id: 'muster',
                text: '„Schreibe jede Zeile so: Brötchen: 0,45 Euro“',
                feedback:
                  'Richtig. Ein Beispiel zeigt Reihenfolge, Zeichen und Währung auf einen Blick.',
              },
            ],
            correctOptionId: 'muster',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Vorgabe könntest du an der fertigen Liste Zeile für Zeile prüfen?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['prompt-constraints-und-beispiele'],
        },
        {
          slug: 'constraints-multiple-choice',
          type: 'MULTIPLE_CHOICE',
          title: 'Echte Constraints erkennen',
          prompt: 'Welche der folgenden Zusätze sind echte Constraints? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'a',
                text: '"Maximal 80 Wörter."',
                feedback: 'Richtig — eine klare, prüfbare Grenze.',
              },
              {
                id: 'b',
                text: '"Mach es gut."',
                feedback: 'Zu unbestimmt, um den Ergebnisraum tatsächlich einzugrenzen.',
              },
              {
                id: 'c',
                text: '"Keine Ausrufezeichen verwenden."',
                feedback: 'Richtig — eine konkrete, prüfbare Regel.',
              },
              {
                id: 'd',
                text: '"Im Stil dieses Beispiels: [Beispieltext]"',
                feedback: 'Richtig — ein Beispiel ist eine Form von Constraint durch Vorbild.',
              },
            ],
            correctOptionIds: ['a', 'c', 'd'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Eine echte Einschränkung lässt sich hinterher prüfen — wurde sie eingehalten oder nicht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['prompt-constraints-und-beispiele'],
        },
        {
          slug: 'constraints-widerspruch',
          type: 'SCENARIO_DECISION',
          title: 'Zu viele Regeln',
          prompt: 'Wie änderst du den Prompt?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Dein Prompt verlangt: „Erkläre es ausführlich mit allen Einzelheiten, höchstens 40 Wörter, als Tabelle, in Reimform und ohne Fachwörter.“ Das Ergebnis ist ein Durcheinander.',
            options: [
              {
                id: 'mehr',
                text: 'Noch drei Regeln ergänzen, die das Ergebnis genauer beschreiben.',
                quality: 'problematic',
                feedback:
                  'Mehr Regeln lösen den Widerspruch nicht. Ausführlich und 40 Wörter passen nicht zusammen.',
              },
              {
                id: 'wichtigste',
                text: 'Die zwei oder drei wichtigsten Vorgaben behalten und die widersprüchlichen streichen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Wenige klare Leitplanken wirken besser als viele, die sich im Weg stehen.',
              },
              {
                id: 'aufteilen',
                text: 'Zwei Prompts daraus machen: einen für die kurze und einen für die ausführliche Fassung.',
                quality: 'acceptable',
                feedback:
                  'Das löst den größten Widerspruch. Reim und Tabelle stehen sich dann aber noch im Weg.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche dieser Vorgaben können nicht gleichzeitig erfüllt sein?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['prompt-constraints-und-beispiele'],
        },
        {
          slug: 'constraints-flasche-reparieren',
          type: 'PROMPT_REPAIR',
          title: 'Aus vage wird prüfbar',
          prompt: 'Verbessere den folgenden Prompt.',
          payload: {
            kind: 'promptRepair',
            flawedPrompt:
              'Schreibe eine kurze, ansprechende Beschreibung für unsere Trinkflasche. Sie hält Getränke zwölf Stunden kalt.',
            flaws: [
              '„Kurz“ lässt sich nicht prüfen.',
              '„Ansprechend“ sagt nichts über den Ton.',
              'Es fehlt ein Beispiel für den gewünschten Aufbau.',
            ],
            options: [
              {
                id: 'pruefbar',
                text: 'Beschreibe unsere Trinkflasche in höchstens 40 Wörtern und mit Du. Sie hält Getränke zwölf Stunden kalt. Aufbau wie: „Rucksack Nord: leicht und wasserdicht.“',
                quality: 'optimal',
                feedback:
                  'Richtig. Länge und Anrede sind prüfbar, und das Beispiel zeigt den Aufbau.',
              },
              {
                id: 'superlativ',
                text: 'Schreibe eine sehr kurze, wirklich ansprechende und mitreißende Beschreibung für unsere Trinkflasche, die alle begeistert. Sie hält Getränke zwölf Stunden kalt.',
                quality: 'problematic',
                feedback: 'Stärkere Adjektive sind keine Vorgaben. Prüfen lässt sich davon nichts.',
              },
              {
                id: 'laenge',
                text: 'Beschreibe unsere Trinkflasche in höchstens 40 Wörtern. Sie hält Getränke zwölf Stunden kalt.',
                quality: 'acceptable',
                feedback: 'Die Länge ist jetzt klar. Ton und Aufbau bleiben dem Zufall überlassen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Fassung könntest du Punkt für Punkt abhaken?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Eine gute Vorgabe ist prüfbar. Ein Beispiel zeigt, was sich schwer beschreiben lässt.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['prompt-constraints-und-beispiele', 'prompt-ziel-und-kontext'],
        },
      ],
    },
    {
      slug: 'zerlegung-und-iteration',
      title: 'Zerlegung und Iteration',
      learningObjectives: [
        'Du kannst eine große, vage Aufgabe in prüfbare Teilschritte zerlegen.',
        'Du kannst ein unbefriedigendes Ergebnis gezielt nachbessern statt komplett neu zu formulieren.',
      ],
      everydayProblem:
        '"Erstelle mir ein komplettes Konzept für unsere Markteinführung" ist zu groß für eine einzelne Anfrage — das Ergebnis wird oberflächlich, egal wie gut das Modell ist.',
      mentalModel:
        'Ein großer Auftrag ist wie ein ganzes Haus auf einmal bauen zu wollen. Zerlegung heißt: erst das Fundament, dann die Wände, dann das Dach — jeder Schritt einzeln prüfbar.',
      workedExample: {
        summary: 'Eine große Aufgabe wird in Teilschritte zerlegt und iterativ verbessert.',
        annotations: [
          {
            step: 1,
            text: 'Groß: "Markteinführungskonzept" — zu vage für einen einzelnen Prompt.',
          },
          {
            step: 2,
            text: 'Zerlegt: erst Zielgruppenbeschreibung, dann Kernbotschaft, dann Kanalplan.',
          },
          {
            step: 3,
            text: 'Iteration: "Die Kernbotschaft ist zu technisch — bitte einfacher, für Laien."',
          },
        ],
        outcome:
          'Kleinere, geprüfte Teilergebnisse summieren sich zu einem tragfähigen Gesamtergebnis.',
      },
      reflectionPrompts: [
        'Bei welcher eigenen Aufgabe hättest du rückblickend besser in kleinere Schritte zerlegen sollen?',
        'Wie sieht für dich der Unterschied zwischen "neu formulieren" und "gezielt nachbessern" aus?',
      ],
      commonMistakes: [
        {
          mistake: 'Bei einem enttäuschenden Ergebnis den gesamten Prompt neu schreiben.',
          why: 'Oft ist nur ein Teil des Ergebnisses das Problem — Neuschreiben verliert die brauchbaren Teile mit.',
          fix: 'Gezielt nachbessern: "Der erste Absatz passt, der zweite ist zu lang — kürze nur den zweiten."',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['prompt-iteration'],
      supportingConceptSlugs: ['prompt-constraints-und-beispiele'],
      prerequisiteConceptSlugs: ['prompt-constraints-und-beispiele'],
      exercises: [
        {
          slug: 'iteration-gezielt',
          type: 'SINGLE_CHOICE',
          title: 'Gezielt nachbessern',
          prompt: 'Ein Reiseplan gefällt dir. Nur der Nachmittag ist zu voll. Was schreibst du?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'nochmal',
                text: '„Das gefällt mir nicht. Bitte noch einmal.“',
                feedback:
                  'Das Modell erfährt nicht, was stört. Es ändert vielleicht auch den Vormittag.',
              },
              {
                id: 'nachmittag',
                text: '„Lass den Vormittag so. Streiche am Nachmittag zwei Punkte.“',
                feedback: 'Richtig. Du sagst, was bleibt, was sich ändert und wie viel.',
              },
              {
                id: 'besser',
                text: '„Mach den ganzen Plan besser und entspannter.“',
                feedback:
                  '„Besser“ ist nicht prüfbar, und der ganze Plan war gar nicht das Problem.',
              },
            ],
            correctOptionId: 'nachmittag',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Nachricht schützt den Teil, der schon gut ist?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['prompt-iteration'],
        },
        {
          slug: 'zerlegung-workshop-ordnen',
          type: 'ORDERING',
          title: 'Einen Workshop zerlegen',
          prompt: 'In welcher Reihenfolge lässt du die Teile entstehen?',
          payload: {
            kind: 'ordering',
            instruction: 'Jeder Schritt baut auf dem Ergebnis des vorigen auf.',
            items: [
              { id: 'einladung', text: 'Aus Ziel und Zeitplan die Einladung schreiben' },
              { id: 'themen', text: 'Aus dem Ziel die drei wichtigsten Themen ableiten' },
              {
                id: 'ziel',
                text: 'Beschreiben, wer teilnimmt und was die Gruppe danach können soll',
              },
              { id: 'zeitplan', text: 'Die Themen auf den Vormittag verteilen' },
            ],
            correctOrder: ['ziel', 'themen', 'zeitplan', 'einladung'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was musst du wissen, bevor du Themen auswählen kannst?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['prompt-iteration'],
        },
        {
          slug: 'zerlegung-prompt-repair',
          type: 'PROMPT_REPAIR',
          title: 'Einen zu großen Prompt reparieren',
          prompt: 'Verbessere den folgenden Prompt.',
          payload: {
            kind: 'promptRepair',
            flawedPrompt: 'Erstelle mir ein komplettes Marketingkonzept für unser neues Produkt.',
            flaws: [
              'Kein konkretes Ziel für einen einzelnen Arbeitsschritt.',
              'Keine Zerlegung — "komplettes Konzept" ist mehrere Aufgaben auf einmal.',
              'Kein Kontext zum Produkt oder zur Zielgruppe.',
            ],
            options: [
              {
                id: 'a',
                text: 'Erstelle mir ein noch ausführlicheres, komplettes Marketingkonzept mit allen Details.',
                quality: 'problematic',
                feedback: 'Das vergrößert das Problem, statt es zu zerlegen.',
              },
              {
                id: 'b',
                text: 'Beschreibe zunächst nur die Zielgruppe für unsere neue Terminplanungs-App für kleine Praxen — wer sie nutzt und welches Problem sie löst. Weitere Schritte folgen danach einzeln.',
                quality: 'optimal',
                feedback:
                  'Richtig — ein einzelner, konkreter erster Teilschritt mit Kontext, statt die ganze Aufgabe auf einmal.',
              },
              {
                id: 'c',
                text: 'Erstelle mir ein Marketingkonzept, aber mach es kurz.',
                quality: 'acceptable',
                feedback:
                  'Kürze allein löst das eigentliche Problem nicht — die Aufgabe bleibt mehrdeutig und unzerlegt.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welcher einzelne, kleine Teilschritt käme zuerst?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Zerlegung heißt: ein prüfbarer Schritt nach dem anderen, nicht alles auf einmal.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['prompt-iteration'],
        },
        {
          slug: 'zerlegung-fehler-im-ersten-schritt',
          type: 'TRANSFER',
          title: 'Der Fehler steckt im ersten Schritt',
          prompt: 'Wie gehst du vor?',
          transferContext: 'Zerlegung in Schritte, jetzt mit einem Fehler am Anfang der Kette.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Ratgeber entsteht in vier Schritten: Zielgruppe, Gliederung, Kapitel, Einleitung. Beim vierten Schritt merkst du, dass die Zielgruppe falsch beschrieben ist. Gemeint waren Anfänger, nicht Fachleute.',
            options: [
              {
                id: 'einleitung',
                text: 'Nur die Einleitung anpassen, denn dort ist es aufgefallen.',
                quality: 'problematic',
                feedback:
                  'Gliederung und Kapitel richten sich weiter an Fachleute. Der Ratgeber passt dann nicht zusammen.',
              },
              {
                id: 'neu',
                text: 'Alles verwerfen und mit einem einzigen neuen Prompt von vorn beginnen.',
                quality: 'acceptable',
                feedback:
                  'So verschwindet der Fehler, aber auch alles Brauchbare. Und die Aufgabe ist wieder zu groß.',
              },
              {
                id: 'zurueck',
                text: 'Die Zielgruppe berichtigen und dann die Schritte prüfen, die darauf aufbauen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Weil jeder Schritt einzeln vorliegt, weißt du genau, was neu geprüft werden muss.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Teile sind aus der falschen Zielgruppe entstanden?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Zerlegte Schritte lassen sich einzeln berichtigen. Was darauf aufbaut, muss danach geprüft werden.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['prompt-iteration'],
        },
      ],
    },
  ],
};
