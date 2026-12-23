import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 3: Maschinelles Lernen. Wie Modelle aus Beispielen lernen, wie das
 * Training mit Fehlermaß, Gewichten und Lernrate arbeitet, warum man Daten
 * aufteilt, wie man Fehlalarme und übersehene Fälle gegeneinander abwägt und
 * wie Daten ein Modell prägen.
 *
 * Setzt `llm-grundlagen` voraus: Training und Inferenz sind dort eingeführt,
 * hier geht es eine Ebene tiefer. Steht hinter „KI verantwortungsvoll
 * einsetzen“ und vor Git, damit alle Pfade außer dem kompakten für
 * Entscheider:innen es nach dem Kern erreichen. Ohne Code und ohne Terminal.
 *
 * Keine Werkzeug-, Anbieter-, Modell- oder Produktnamen und keine
 * Rechtsaussagen. Quellen in docs/QUELLEN.md (Stufe 3), Einstufung STABLE für
 * die Grundbegriffe. Betriebe, Personen und Messwerte sind erfunden.
 */
export const mlGrundlagenModule: ModuleDraft = {
  slug: 'ml-grundlagen',
  title: 'Maschinelles Lernen: wie Modelle aus Daten lernen',
  summary:
    'Was hinter einem Modell steckt, das aus Beispielen lernt. Du lernst, wie das Training Schritt für Schritt Fehler verkleinert und warum man Daten aufteilt. Danach geht es um Fehlalarme, übersehene Fälle und die Schwelle dazwischen und darum, wie Daten ein Modell prägen. Ganz ohne Code.',
  rationale:
    'Sprachmodelle sind eine besondere Art des maschinellen Lernens. Wer weiß, wie Modelle allgemein lernen, kann ihre Zahlen lesen und ihre Grenzen einschätzen. Das gilt für die Kamera in der Fertigung genauso wie für den Assistenten im Büro. Das Modul baut auf den LLM-Grundlagen auf und geht dort eine Ebene tiefer.',
  prerequisiteModuleSlugs: ['llm-grundlagen'],
  status: 'PUBLISHED',
  lessons: [
    // ---------------------------------------------------------------- 1
    {
      slug: 'regeln-oder-beispiele',
      title: 'Regeln schreiben oder aus Beispielen lernen',
      learningObjectives: [
        'Du kannst KI, maschinelles Lernen, Deep Learning und Sprachmodelle in ihrer Beziehung zueinander einordnen.',
        'Du kannst an einer Aufgabe erkennen, ob sie Beispiele mit richtiger Antwort braucht und ob eine Kategorie oder eine Zahl herauskommt.',
      ],
      everydayProblem:
        'Ein Obsthof sortiert Äpfel bisher nach festen Regeln: zu klein, zu grün, mit Druckstelle. Jede neue Sorte braucht neue Regeln, und manche Mängel lassen sich kaum in Worte fassen. Die Leiterin fragt sich, ob ein Programm das aus Fotos lernen kann.',
      mentalModel:
        'Bei klassischer Software schreibt ein Mensch die Regeln. Beim maschinellen Lernen zeigt man dem Programm viele Beispiele mit der richtigen Antwort. Es sucht selbst den Zusammenhang und baut daraus ein Modell. Das Modell beantwortet dann neue Fälle. Deep Learning ist eine Art des maschinellen Lernens mit vielen Schichten. Große Sprachmodelle gehören dazu. KI ist der Oberbegriff für all das, auch für Verfahren, die gar nicht lernen.',
      workedExample: {
        summary: 'Der Obsthof prüft, ob sich die Sortierung aus Beispielen lernen lässt.',
        annotations: [
          {
            step: 1,
            text: 'Beispiele sammeln: 6.000 Fotos von Äpfeln. Fachleute notieren zu jedem Foto, ob der Apfel in den Handel darf oder in den Saft kommt.',
          },
          {
            step: 2,
            text: 'Eingabe und Antwort: Das Foto ist die Eingabe. „Handel“ oder „Saft“ ist die richtige Antwort, die das Modell lernen soll.',
          },
          {
            step: 3,
            text: 'Art der Aufgabe: Es kommt eine Kategorie heraus, also eine Klassifikation. Eine Vorhersage der Erntemenge in Kilo wäre eine Regression.',
          },
          {
            step: 4,
            text: 'Ohne Antworten: Ein Verfahren könnte die Fotos nur in ähnliche Gruppen ordnen. Was eine Gruppe bedeutet, müssten Menschen danach festlegen.',
          },
        ],
        outcome:
          'Der Obsthof braucht zuerst gut bezeichnete Beispiele. Statt Regeln zu schreiben, prüfen die Fachleute jetzt, ob die Beispiele stimmen und alle Sorten abdecken.',
      },
      reflectionPrompts: [
        'Welche Aufgabe in deinem Umfeld folgt festen Regeln, und welche lässt sich kaum in Regeln fassen?',
        'Wer müsste bei dir die richtigen Antworten zu den Beispielen liefern, und wie viel Zeit kostet das?',
      ],
      commonMistakes: [
        {
          mistake: 'KI und maschinelles Lernen als dasselbe behandeln.',
          why: 'KI ist der Oberbegriff. Dazu gehören auch Verfahren mit festen Regeln, die gar nichts lernen.',
          fix: 'Fragen, ob ein System aus Beispielen gelernt hat oder ob Menschen seine Regeln geschrieben haben.',
        },
        {
          mistake: 'Annehmen, ein Verfahren lerne ohne richtige Antworten dasselbe.',
          why: 'Ohne Antworten findet es nur Gruppen ähnlicher Beispiele. Was eine Gruppe bedeutet, weiß es nicht.',
          fix: 'Für Vorhersagen mit fester Antwort braucht es Beispiele, zu denen die richtige Antwort notiert ist.',
        },
        {
          mistake: 'Glauben, Sprachmodelle seien etwas ganz anderes als maschinelles Lernen.',
          why: 'Große Sprachmodelle sind tiefe neuronale Netze. Sie lernen aus Beispielen, nur in sehr großem Umfang.',
          fix: 'Was dieses Modul über Lernen, Daten und Fehler zeigt, gilt im Kern auch für Sprachmodelle.',
        },
      ],
      estimatedMinutes: 9,
      primaryConceptSlugs: ['ki-ml-deep-learning', 'lernen-aus-beispielen'],
      supportingConceptSlugs: ['training-vs-inferenz'],
      prerequisiteConceptSlugs: ['ki-faehigkeiten-und-grenzen', 'training-vs-inferenz'],
      exercises: [
        {
          slug: 'ml-begriffe-ordnen',
          type: 'ORDERING',
          title: 'Vom weiten zum engen Begriff',
          prompt: 'Wie hängen die vier Begriffe zusammen?',
          payload: {
            kind: 'ordering',
            instruction:
              'Ordne vom weitesten zum engsten Begriff. Jeder Begriff ist ein Teil des vorigen.',
            items: [
              { id: 'dl', text: 'Deep Learning' },
              { id: 'llm', text: 'Große Sprachmodelle, wie sie in Chat-Assistenten stecken' },
              { id: 'ki', text: 'Künstliche Intelligenz' },
              { id: 'ml', text: 'Maschinelles Lernen' },
            ],
            correctOrder: ['ki', 'ml', 'dl', 'llm'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welcher Begriff umfasst auch Verfahren, die gar nicht aus Beispielen lernen?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['ki-ml-deep-learning'],
        },
        {
          slug: 'ml-regel-oder-lernen',
          type: 'CLASSIFICATION',
          title: 'Regel oder Lernen?',
          prompt: 'Ordne jede Aufgabe zu.',
          payload: {
            kind: 'classification',
            instruction:
              'Reichen feste Regeln, oder lohnt sich ein Modell, das aus Beispielen lernt?',
            categories: [
              { id: 'regel', label: 'Feste Regeln reichen' },
              { id: 'lernen', label: 'Lernen aus Beispielen lohnt sich' },
            ],
            items: [
              {
                id: 'rabatt',
                text: 'Den Rabatt ausrechnen: ab 10 Stück 5 Prozent.',
                correctCategoryId: 'regel',
                feedback:
                  'Die Regel ist klar und vollständig. Ein gelerntes Modell würde hier nur Fehler hinzufügen.',
              },
              {
                id: 'ueberfaellig',
                text: 'Eine Rechnung als überfällig markieren, wenn das Zahlungsziel mehr als 30 Tage zurückliegt.',
                correctCategoryId: 'regel',
                feedback: 'Ein Datum und eine Grenze. Das lässt sich genau aufschreiben.',
              },
              {
                id: 'druckstelle',
                text: 'Auf Fotos erkennen, ob ein Apfel eine Druckstelle hat.',
                correctCategoryId: 'lernen',
                feedback:
                  'Wie eine Druckstelle aussieht, lässt sich kaum in Regeln fassen. An vielen Fotos mit Antwort lernt ein Modell es besser.',
              },
              {
                id: 'broetchen',
                text: 'Aus Wetter, Wochentag und Ferien abschätzen, wie viele Brötchen morgen verkauft werden.',
                correctCategoryId: 'lernen',
                feedback:
                  'Viele Einflüsse wirken zusammen. Aus den Verkäufen vergangener Tage lässt sich der Zusammenhang lernen.',
              },
              {
                id: 'veraergert',
                text: 'Erkennen, ob eine Kundennachricht verärgert klingt.',
                correctCategoryId: 'lernen',
                feedback:
                  'Ärger zeigt sich auf viele Arten. Eine Liste mit Schimpfwörtern verpasst die meisten.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Könntest du die Entscheidung vollständig in wenigen Sätzen aufschreiben?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['ki-ml-deep-learning', 'lernen-aus-beispielen'],
        },
        {
          slug: 'ml-kategorie-oder-zahl',
          type: 'MULTIPLE_CHOICE',
          title: 'Kategorie oder Zahl?',
          prompt:
            'Welche dieser Aufgaben sind Klassifikationen, also mit einer Kategorie als Ergebnis?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'werbung',
                text: 'Ist eine Mail Werbung oder nicht?',
                feedback: 'Richtig. Zwei Kategorien: Werbung oder keine Werbung.',
              },
              {
                id: 'sorte',
                text: 'Kommt ein Apfel in den Handel, in den Saft oder auf den Kompost?',
                feedback: 'Richtig. Auch drei Kategorien sind eine Klassifikation.',
              },
              {
                id: 'riss',
                text: 'Zeigt ein Foto einen Riss im Bauteil?',
                feedback: 'Richtig. Ja oder Nein ist die einfachste Form der Klassifikation.',
              },
              {
                id: 'menge',
                text: 'Wie viele Brötchen werden morgen verkauft?',
                feedback: 'Hier kommt eine Zahl heraus. Das ist eine Regression.',
              },
              {
                id: 'minuten',
                text: 'Wie viele Minuten dauert eine Lieferung?',
                feedback: 'Auch das ist eine Zahl und damit eine Regression.',
              },
            ],
            correctOptionIds: ['werbung', 'sorte', 'riss'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Lässt sich das Ergebnis in eine Schublade stecken, oder ist es eine Zahl auf einer Skala?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['lernen-aus-beispielen'],
        },
        {
          slug: 'ml-ohne-antworten',
          type: 'TRANSFER',
          title: 'Mails ohne Antworten',
          prompt: 'Was rätst du dem Shop?',
          transferContext: 'Dieselbe Frage nach den richtigen Antworten, jetzt bei Kundenmails.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Online-Shop hat 40.000 Kundenmails gesammelt, aber keine ist einer Abteilung zugeordnet. Der Chef möchte, dass ein Modell neue Mails automatisch an die richtige Abteilung schickt.',
            options: [
              {
                id: 'gruppen',
                text: 'Ein Verfahren ohne Antworten die Mails gruppieren lassen und die Gruppen direkt als Abteilungen nutzen.',
                quality: 'problematic',
                feedback:
                  'Die Gruppen folgen der Ähnlichkeit der Texte, nicht euren Abteilungen. Eine Gruppe kann Rechnungsfragen und Lob mischen.',
              },
              {
                id: 'bezeichnen',
                text: 'Erst einige tausend Mails von Fachleuten einer Abteilung zuordnen lassen und damit ein Modell trainieren. Gruppen dürfen beim Sichten helfen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Mit den notierten Abteilungen hat das Modell die richtigen Antworten, an denen es lernen kann.',
              },
              {
                id: 'abwarten',
                text: 'Ab heute bei jeder Mail notieren, welche Abteilung sie bearbeitet hat, und in einigen Monaten trainieren.',
                quality: 'acceptable',
                feedback:
                  'Das liefert gute Antworten, dauert aber. Schneller geht es, wenn Fachleute zusätzlich alte Mails zuordnen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Woher soll das Modell wissen, welche Abteilung zu einer Mail gehört?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['lernen-aus-beispielen'],
        },
      ],
    },
    // ---------------------------------------------------------------- 2
    {
      slug: 'wie-ein-modell-lernt',
      title: 'Wie ein Modell lernt: Fehler, Gewichte, Schritte',
      learningObjectives: [
        'Du kannst erklären, wie ein Fehlermaß und kleine Schritte an den Gewichten ein Modell verbessern.',
        'Du kannst an einem Verlauf erkennen, ob die Lernrate zu klein, passend oder zu groß ist.',
      ],
      everydayProblem:
        'Eine Bäckerei lässt ein Modell vorhersagen, wie viele Brote sie backen soll. In der Auswertung des Trainings sieht das Team nur eine Kurve, die mal sinkt und mal springt. Niemand weiß, ob das Training gut läuft.',
      mentalModel:
        'Ein Modell hat Stellschrauben, die Gewichte. Am Anfang stehen sie zufällig oder bei null. Das Fehlermaß sagt, wie weit die Vorhersagen danebenliegen. Training heißt: Fehler messen, die Richtung finden, in der er sinkt, und jede Schraube ein kleines Stück drehen. Das wiederholt sich viele Male. Wie weit ein Schritt geht, legt die Lernrate fest. Ein neuronales Netz ist eine sehr große Sammlung solcher Gewichte in Schichten. Das Prinzip bleibt gleich.',
      workedExample: {
        summary:
          'Ein Modell mit nur einem Gewicht lernt. Der Fehler ist am kleinsten, wenn das Gewicht bei 3 steht. Es startet bei 0.',
        annotations: [
          {
            step: 1,
            text: 'Start: Das Gewicht steht bei 0, der Fehler ist 9. Das Fehlermaß ist hier der quadrierte Abstand zum besten Gewicht.',
          },
          {
            step: 2,
            text: 'Lernrate 0,1: Jeder Schritt verkürzt den Abstand um ein Fünftel. Nach 10 Schritten steht das Gewicht bei etwa 2,68, der Fehler bei etwa 0,1.',
          },
          {
            step: 3,
            text: 'Lernrate 0,01: Nach 10 Schritten steht das Gewicht erst bei etwa 0,55. Der Fehler ist noch etwa 6.',
          },
          {
            step: 4,
            text: 'Lernrate 1,1: Das Gewicht springt über das Ziel hinaus, jedes Mal weiter. Nach 10 Schritten liegt der Fehler bei über 300.',
          },
        ],
        outcome:
          'Zu klein kommt nicht an, zu groß fliegt davon. Die passende Lernrate hängt vom Modell und von den Daten ab und wird ausprobiert.',
      },
      reflectionPrompts: [
        'Woran würdest du in einem Verlauf erkennen, dass das Training nicht mehr besser wird?',
        'Warum ist es teuer, die Lernrate bei einem sehr großen Modell durch Ausprobieren zu finden?',
      ],
      commonMistakes: [
        {
          mistake: 'Annehmen, das Modell kenne die richtigen Gewichte von Anfang an.',
          why: 'Die Gewichte starten zufällig oder bei null. Erst die vielen kleinen Schritte bringen sie in eine gute Lage.',
          fix: 'Den Verlauf des Fehlers während des Trainings ansehen.',
        },
        {
          mistake: 'Eine große Lernrate wählen, damit es schneller geht.',
          why: 'Zu große Schritte springen über das Ziel. Der Fehler schwankt oder wächst sogar.',
          fix: 'Mehrere Lernraten ausprobieren und die Verläufe des Fehlers vergleichen.',
        },
        {
          mistake: 'Gewichte und Lernrate verwechseln.',
          why: 'Die Gewichte lernt das Modell selbst. Die Lernrate legen Menschen vor dem Training fest.',
          fix: 'Gewichte gehören zum Modell, die Lernrate ist eine Einstellung des Trainings.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['fehlermass', 'gradientenabstieg', 'neuronales-netz'],
      supportingConceptSlugs: [],
      prerequisiteConceptSlugs: ['lernen-aus-beispielen'],
      exercises: [
        {
          slug: 'ml-trainingsrunde-ordnen',
          type: 'ORDERING',
          title: 'Eine Trainingsrunde',
          prompt: 'In welcher Reihenfolge läuft eine Runde des Trainings ab?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die fünf Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'richtung', text: 'Die Richtung bestimmen, in der der Fehler sinkt' },
              { id: 'vorhersagen', text: 'Für die Beispiele eine Vorhersage berechnen' },
              { id: 'wiederholen', text: 'Mit den neuen Gewichten von vorn beginnen' },
              { id: 'messen', text: 'Mit dem Fehlermaß messen, wie weit sie danebenliegt' },
              { id: 'drehen', text: 'Jedes Gewicht ein kleines Stück in diese Richtung ändern' },
            ],
            correctOrder: ['vorhersagen', 'messen', 'richtung', 'drehen', 'wiederholen'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was muss da sein, bevor sich ein Fehler messen lässt?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['fehlermass', 'gradientenabstieg'],
        },
        {
          slug: 'ml-lernrate-lesen',
          type: 'CLASSIFICATION',
          title: 'Verläufe lesen',
          prompt: 'Ordne jeden Verlauf des Fehlers zu.',
          payload: {
            kind: 'classification',
            instruction: 'Welche Lernrate passt zu diesem Verlauf?',
            categories: [
              { id: 'zu-klein', label: 'Lernrate zu klein' },
              { id: 'passend', label: 'Lernrate passend' },
              { id: 'zu-gross', label: 'Lernrate zu groß' },
            ],
            items: [
              {
                id: 'winzig',
                text: 'Der Fehler sinkt bei jedem Schritt ein winziges Stück. Nach 1.000 Schritten ist er immer noch hoch.',
                correctCategoryId: 'zu-klein',
                feedback:
                  'Die Richtung stimmt, die Schritte sind zu kurz. Das Training kommt kaum voran.',
              },
              {
                id: 'ruhig',
                text: 'Der Fehler sinkt erst schnell, dann langsamer und bleibt auf niedrigem Stand.',
                correctCategoryId: 'passend',
                feedback:
                  'So sieht ein Training aus, das ankommt. Weitere Schritte bringen kaum noch etwas.',
              },
              {
                id: 'waechst',
                text: 'Der Fehler springt auf und ab und wird von Schritt zu Schritt größer.',
                correctCategoryId: 'zu-gross',
                feedback: 'Jeder Schritt schießt über das Ziel hinaus, und zwar immer weiter.',
              },
              {
                id: 'unruhig',
                text: 'Der Fehler fällt, steigt wieder, fällt und steigt und kommt nie zur Ruhe.',
                correctCategoryId: 'zu-gross',
                feedback:
                  'Die Schritte sind zu weit. Das Gewicht pendelt um das Ziel herum, ohne anzukommen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Kommt der Fehler voran, aber zu langsam, oder schießt er über das Ziel hinaus?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['gradientenabstieg'],
        },
        {
          slug: 'ml-schritt-rechnen',
          type: 'FILL_IN',
          title: 'Einen Schritt rechnen',
          prompt:
            'Ein Gewicht steht bei 2. Der Fehler sinkt, wenn das Gewicht größer wird, und das Gefälle ist 4. Die Lernrate ist 0,1.',
          payload: {
            kind: 'fillIn',
            template:
              'Der Schritt ist Lernrate mal Gefälle, also {{blank:schritt}}. Das Gewicht steht danach bei {{blank:neu}}.',
            blanks: [
              {
                id: 'schritt',
                accepted: ['0,4', '0.4'],
                description: 'die Länge des Schritts',
                wrongHint: 'Rechne 0,1 mal 4.',
              },
              {
                id: 'neu',
                accepted: ['2,4', '2.4'],
                description: 'das Gewicht nach dem Schritt',
                wrongHint:
                  'Der Fehler sinkt, wenn das Gewicht größer wird. Also kommt der Schritt dazu.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Erst die Schrittlänge, dann die Richtung.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['gradientenabstieg'],
        },
        {
          slug: 'ml-netz-begruenden',
          type: 'TRANSFER',
          title: 'Denkt das Netz?',
          prompt: 'Wie geht ihr mit dem Netz um?',
          transferContext: 'Was ein neuronales Netz ist, jetzt bei einer Entscheidung im Betrieb.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein neuronales Netz soll Bauteile auf Fotos prüfen. Ein Kollege sagt: „Das Netz denkt wie ein Gehirn. Es weiß also, warum es ein Teil aussortiert.“',
            options: [
              {
                id: 'pruefen',
                text: 'Das Netz ist eine große Rechnung mit gelernten Gewichten in Schichten. Eine Begründung steht darin nicht. Ihr prüft es an Fotos, deren richtige Antwort ihr kennt.',
                quality: 'optimal',
                feedback:
                  'Richtig. Gewichte sind Zahlen, keine Gründe. Ob das Netz gut prüft, zeigt sich an Beispielen mit bekannter Antwort.',
              },
              {
                id: 'vertrauen',
                text: 'Dem Netz vertrauen wie einer erfahrenen Prüferin und auf eigene Prüffotos verzichten.',
                quality: 'problematic',
                feedback:
                  'Das Netz hat keine Erfahrung im menschlichen Sinn. Es hat Muster aus seinen Beispielen gelernt, auch falsche.',
              },
              {
                id: 'regeln',
                text: 'Statt des Netzes feste Regeln nehmen, weil man die verstehen kann.',
                quality: 'acceptable',
                feedback:
                  'Das kann passen, wenn sich die Mängel in Regeln fassen lassen. Bei Fotos gelingt das oft schlecht. Prüfen müsstet ihr die Regeln genauso.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was steckt nach dem Training in einem Netz: Gründe oder Zahlen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['neuronales-netz'],
        },
      ],
    },
    // ---------------------------------------------------------------- 3
    {
      slug: 'auswendig-oder-verallgemeinert',
      title: 'Auswendig gelernt oder verallgemeinert?',
      learningObjectives: [
        'Du kannst erklären, wofür Trainings-, Validierungs- und Testdaten da sind und warum die Testdaten nichts mitentscheiden.',
        'Du kannst Überanpassung und Datenlecks an ihren Zahlen erkennen.',
      ],
      everydayProblem:
        'Ein Team meldet stolz: Das neue Modell erkennt alle kranken Pflanzen auf den Trainingsfotos. Im Gewächshaus übersieht es dann jede vierte kranke Pflanze. Gemessen hatte das Team an denselben Fotos, an denen das Modell gelernt hatte.',
      mentalModel:
        'Stell dir eine Prüfung vor, deren Fragen man vorher auswendig lernen konnte. Die Note sagt dann nichts über das Können. Deshalb teilt man die Beispiele vorher auf. An den Trainingsdaten lernt das Modell. Mit den Validierungsdaten vergleicht man Fassungen und wählt aus. Die Testdaten kommen erst ganz am Ende. Lernt ein Modell die Trainingsdaten samt ihren Zufällen auswendig, ist es überangepasst. Es glänzt im Training und versagt bei neuen Fällen.',
      workedExample: {
        summary: 'Das Team wählt die Größe des Modells mit den Validierungsdaten.',
        annotations: [
          {
            step: 1,
            text: 'Aufteilen: 10.000 Fotos, gut gemischt. 7.000 zum Trainieren, 1.500 zum Auswählen, 1.500 für den Schluss.',
          },
          {
            step: 2,
            text: 'Sechs Größen trainieren: Das kleinste Modell macht im Training 24 Prozent Fehler, das größte 0 Prozent.',
          },
          {
            step: 3,
            text: 'Auf den Validierungsdaten sieht es anders aus: das kleinste 25 Prozent, das größte 24. Am besten ist eine mittlere Größe mit 11 Prozent.',
          },
          {
            step: 4,
            text: 'Erst jetzt und nur einmal: Die mittlere Größe macht auf den Testdaten 12 Prozent Fehler. Diese Zahl geht in den Bericht.',
          },
        ],
        outcome:
          'Nach dem Trainingsfehler hätte das Team das größte Modell gewählt. Das hatte auswendig gelernt, statt zu verallgemeinern.',
      },
      reflectionPrompts: [
        'Woher kämen bei dir Daten, die ein Modell beim Lernen nie gesehen hat?',
        'Wer im Team dürfte die Testdaten sehen, bevor das Modell fertig ist?',
      ],
      commonMistakes: [
        {
          mistake: 'Das Modell an den Trainingsdaten bewerten.',
          why: 'Dort kann es auswendig gelernte Antworten wiedergeben. Über neue Fälle sagt das nichts.',
          fix: 'Immer an Daten messen, die das Modell beim Lernen nicht gesehen hat.',
        },
        {
          mistake: 'Mit den Testdaten zwischen Fassungen wählen.',
          why: 'Dann passt die Wahl auch zu den Eigenheiten der Testdaten. Die Schlusszahl wird zu gut.',
          fix: 'Mit den Validierungsdaten auswählen. Die Testdaten erst zum Schluss nutzen und dann nichts mehr ändern.',
        },
        {
          mistake: 'Doppelte Beispiele in Training und Test stehen lassen.',
          why: 'Das Modell kennt diese Fälle schon. Die Zahl sieht besser aus, als das Modell ist.',
          fix: 'Vor dem Aufteilen Dubletten entfernen und prüfen, dass nichts aus den Testdaten ins Training gelangt.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['datenaufteilung', 'ueberanpassung', 'datenleck'],
      supportingConceptSlugs: ['fehlermass'],
      prerequisiteConceptSlugs: ['lernen-aus-beispielen', 'fehlermass'],
      exercises: [
        {
          slug: 'ml-welche-daten',
          type: 'CLASSIFICATION',
          title: 'Welche Daten wofür?',
          prompt: 'Ordne jeden Einsatz zu.',
          payload: {
            kind: 'classification',
            instruction: 'Welche Daten gehören zu diesem Schritt?',
            categories: [
              { id: 'training', label: 'Trainingsdaten' },
              { id: 'validierung', label: 'Validierungsdaten' },
              { id: 'test', label: 'Testdaten' },
            ],
            items: [
              {
                id: 'gewichte',
                text: 'An diesen Beispielen werden die Gewichte angepasst.',
                correctCategoryId: 'training',
                feedback: 'Richtig. Daraus lernt das Modell.',
              },
              {
                id: 'lernraten',
                text: 'Ihr vergleicht drei Lernraten und nehmt die beste.',
                correctCategoryId: 'validierung',
                feedback: 'Richtig. Zum Auswählen sind die Validierungsdaten da.',
              },
              {
                id: 'bericht',
                text: 'Die Zahl für den Abschlussbericht, ganz am Ende gemessen.',
                correctCategoryId: 'test',
                feedback: 'Richtig. Danach wird am Modell nichts mehr geändert.',
              },
              {
                id: 'groesse',
                text: 'Ihr entscheidet, ob das Modell größer oder kleiner sein soll.',
                correctCategoryId: 'validierung',
                feedback: 'Richtig. Auch das ist eine Auswahl zwischen Fassungen.',
              },
              {
                id: 'jede-runde',
                text: 'Das Modell sieht diese Fotos in jeder Trainingsrunde.',
                correctCategoryId: 'training',
                feedback: 'Richtig. Nur die Trainingsdaten sieht das Modell beim Lernen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Lernen, auswählen oder zum Schluss einmal messen?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['datenaufteilung'],
        },
        {
          slug: 'ml-welche-fassung',
          type: 'SINGLE_CHOICE',
          title: 'Welche Fassung nehmen?',
          prompt: 'Welche Fassung würdest du nehmen?',
          payload: {
            kind: 'singleChoice',
            context:
              'Vier Fassungen eines Modells, Fehler in Prozent. A: Training 22, Validierung 23. B: Training 10, Validierung 12. C: Training 3, Validierung 17. D: Training 0, Validierung 26.',
            options: [
              {
                id: 'a',
                text: 'Fassung A',
                feedback:
                  'Beide Zahlen sind hoch. Das Modell ist zu einfach, es ist unterangepasst.',
              },
              {
                id: 'b',
                text: 'Fassung B',
                feedback:
                  'Richtig. Der Validierungsfehler ist am kleinsten, und beide Zahlen liegen nah beieinander.',
              },
              {
                id: 'c',
                text: 'Fassung C',
                feedback:
                  'Der Abstand wächst. Das Modell beginnt, die Trainingsdaten auswendig zu lernen.',
              },
              {
                id: 'd',
                text: 'Fassung D',
                feedback:
                  'Null im Training, 26 bei neuen Fällen: Das Modell hat auswendig gelernt. Das ist Überanpassung.',
              },
            ],
            correctOptionId: 'b',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Zahl sagt etwas über neue Fälle?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['ueberanpassung'],
        },
        {
          slug: 'ml-zu-gute-zahl',
          type: 'MULTIPLE_CHOICE',
          title: 'Eine zu gute Zahl',
          prompt:
            'Ein Modell erreicht auf den Testdaten 99 Prozent. Im Betrieb sind es 80. Welche Ursachen kommen in Frage?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'dubletten',
                text: 'Viele Fotos stehen doppelt in Training und Test.',
                feedback: 'Richtig. Diese Fälle kennt das Modell schon, die Zahl wird zu gut.',
              },
              {
                id: 'zwanzig',
                text: 'Mit den Testdaten wurde zwischen zwanzig Fassungen gewählt.',
                feedback:
                  'Richtig. Dann passt die gewählte Fassung auch zu den Zufällen der Testdaten.',
              },
              {
                id: 'mittelwert',
                text: 'Der Mittelwert für das Aufbereiten der Fotos wurde über alle Daten berechnet, auch über die Testdaten.',
                feedback:
                  'Richtig. So fließt etwas aus den Testdaten in das Training ein. Das ist ein Datenleck.',
              },
              {
                id: 'gemischt',
                text: 'Die Testdaten wurden vor dem Aufteilen gut gemischt und zufällig gezogen.',
                feedback: 'Das ist richtig so. Es macht Training und Test vergleichbar.',
              },
              {
                id: 'einmal',
                text: 'Die Testdaten wurden nur einmal ganz am Ende genutzt.',
                feedback: 'Auch das ist richtig so. Genau dafür sind Testdaten da.',
              },
            ],
            correctOptionIds: ['dubletten', 'zwanzig', 'mittelwert'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Auf welchem Weg könnte das Modell die Testdaten schon gekannt haben?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['datenleck'],
        },
        {
          slug: 'ml-testdaten-nochmal',
          type: 'TRANSFER',
          title: 'Noch einmal testen?',
          prompt: 'Was rätst du dem Team?',
          transferContext: 'Dieselbe Regel für Testdaten, jetzt unter Zeitdruck.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Modell zum Lesen von Lieferscheinen liegt auf den Testdaten bei 88 Prozent. Die Abteilung will 90. Eine Kollegin schlägt vor, so lange Einstellungen zu ändern, bis die Testdaten 90 zeigen.',
            options: [
              {
                id: 'drehen',
                text: 'So machen. Dann stehen 90 Prozent im Bericht.',
                quality: 'problematic',
                feedback:
                  'Dann passen die Einstellungen zu genau diesen Testdaten. Die 90 Prozent sind zu optimistisch, im Betrieb wird es weniger.',
              },
              {
                id: 'frisch',
                text: 'Mit den Validierungsdaten weiter verbessern. Für die Schlusszahl neue Testdaten sammeln, die bisher niemand angesehen hat.',
                quality: 'optimal',
                feedback:
                  'Richtig. Testdaten nutzen sich ab, je öfter man auf sie schaut. Frische Daten geben wieder eine ehrliche Zahl.',
              },
              {
                id: 'bleiben',
                text: 'Bei 88 Prozent bleiben und offen sagen, dass das Ziel nicht erreicht ist.',
                quality: 'acceptable',
                feedback:
                  'Ehrlich und sicher. Verbessern darf das Team trotzdem weiter, nur eben mit den Validierungsdaten.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was sagt eine Zahl noch, wenn man so lange dreht, bis sie passt?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['datenaufteilung', 'datenleck'],
        },
      ],
    },
    // ---------------------------------------------------------------- 4
    {
      slug: 'fehlalarm-oder-uebersehen',
      title: 'Fehlalarm oder übersehen: Modelle bewerten',
      learningObjectives: [
        'Du kannst die vier Felder einer Wahrheitsmatrix lesen und erklären, warum die Genauigkeit bei seltenen Fällen täuscht.',
        'Du kannst begründen, wo eine Entscheidungsschwelle liegen sollte, wenn ein Fehler teurer ist als der andere.',
      ],
      everydayProblem:
        'Eine Kamera prüft Dichtungen, und das Modell meldet 99,1 Prozent Genauigkeit. Trotzdem beschweren sich Kunden über undichte Teile. Unter 1.000 Dichtungen sind nur 10 defekt, und das Modell hat 9 davon durchgelassen.',
      mentalModel:
        'Ein Modell für Ja oder Nein liefert meist einen Wert zwischen 0 und 1. Erst eine Schwelle macht daraus eine Entscheidung. Dabei gibt es zwei Arten von Fehlern. Ein Fehlalarm meldet einen Defekt, wo keiner ist. Ein übersehener Fall lässt einen Defekt durch. Senkt man die Schwelle, findet das Modell mehr Defekte und schlägt öfter falsch Alarm. Hebt man sie, ist es umgekehrt. Wo sie liegen soll, hängt davon ab, welcher Fehler teurer ist.',
      workedExample: {
        summary: 'Das Team zählt bei 1.000 Dichtungen die vier möglichen Ausgänge.',
        annotations: [
          {
            step: 1,
            text: 'Schwelle 0,5: 1 Defekt gefunden, 9 übersehen, 0 Fehlalarme, 990 Teile richtig durchgelassen. Die Genauigkeit ist 99,1 Prozent.',
          },
          {
            step: 2,
            text: 'Gefunden wurde 1 von 10 Defekten, also 10 Prozent. Diese Zahl heißt Trefferquote.',
          },
          {
            step: 3,
            text: 'Schwelle 0,2: 8 Defekte gefunden, 2 übersehen, 30 Fehlalarme, 960 richtig durchgelassen. Die Genauigkeit sinkt auf 96,8 Prozent.',
          },
          {
            step: 4,
            text: 'Kosten: Ein Fehlalarm kostet 5 Euro für die Nachprüfung, eine undichte Dichtung beim Kunden 400 Euro. Bei 0,5 sind das 3.600 Euro, bei 0,2 sind es 950 Euro.',
          },
        ],
        outcome:
          'Bei 0,2 ist die Genauigkeit schlechter, die Kosten sind aber fast viermal kleiner. Bei seltenen Fällen zählt, wie viele man findet und was jeder Fehler kostet.',
      },
      reflectionPrompts: [
        'Welcher Fehler wäre in deinem Umfeld teurer: ein Fehlalarm oder ein übersehener Fall?',
        'Wer sollte festlegen, wo die Schwelle liegt, und wer muss davon erfahren?',
      ],
      commonMistakes: [
        {
          mistake: 'Nur auf die Genauigkeit schauen.',
          why: 'Bei seltenen Fällen erreicht sogar ein Modell hohe Werte, das immer „in Ordnung“ sagt.',
          fix: 'Die Wahrheitsmatrix ansehen und zählen, wie viele der echten Fälle gefunden werden.',
        },
        {
          mistake: 'Die Schwelle einfach bei 0,5 lassen.',
          why: '0,5 wirkt neutral, passt aber selten, wenn ein Fehler viel teurer ist als der andere.',
          fix: 'Die Kosten beider Fehler schätzen und die Schwelle an Validierungsdaten wählen.',
        },
        {
          mistake: 'Den Wert des Modells als sichere Wahrscheinlichkeit lesen.',
          why: 'Ein Wert von 0,9 ist eine Einschätzung des Modells, keine Gewissheit. Auch hohe Werte können falsch sein.',
          fix: 'Nachzählen, wie oft das Modell bei Fällen mit bekannter Antwort richtig liegt.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['fehlerarten', 'entscheidungsschwelle'],
      supportingConceptSlugs: ['datenaufteilung'],
      prerequisiteConceptSlugs: ['lernen-aus-beispielen', 'datenaufteilung'],
      exercises: [
        {
          slug: 'ml-vier-ausgaenge',
          type: 'CLASSIFICATION',
          title: 'Die vier Ausgänge',
          prompt: 'Ein Filter soll Werbung erkennen. Ordne jeden Fall zu.',
          payload: {
            kind: 'classification',
            instruction: 'Welches Feld der Wahrheitsmatrix ist das?',
            categories: [
              { id: 'gefunden', label: 'Richtig gefunden' },
              { id: 'fehlalarm', label: 'Fehlalarm' },
              { id: 'uebersehen', label: 'Übersehen' },
              { id: 'durchgelassen', label: 'Richtig durchgelassen' },
            ],
            items: [
              {
                id: 'werbung-ordner',
                text: 'Eine Werbemail landet im Werbeordner.',
                correctCategoryId: 'gefunden',
                feedback: 'Richtig. Werbung, und der Filter hat sie erkannt.',
              },
              {
                id: 'rechnung-ordner',
                text: 'Die Rechnung eines Kunden landet im Werbeordner.',
                correctCategoryId: 'fehlalarm',
                feedback: 'Richtig. Der Filter schlägt Alarm, obwohl es keine Werbung ist.',
              },
              {
                id: 'bestellung-ordner',
                text: 'Eine echte Bestellung landet im Werbeordner.',
                correctCategoryId: 'fehlalarm',
                feedback: 'Richtig. Auch das ist ein Fehlalarm, und hier ein teurer.',
              },
              {
                id: 'werbung-eingang',
                text: 'Eine Werbemail landet im Posteingang.',
                correctCategoryId: 'uebersehen',
                feedback: 'Richtig. Werbung, die der Filter durchgelassen hat.',
              },
              {
                id: 'termin-eingang',
                text: 'Eine Terminabsprache landet im Posteingang.',
                correctCategoryId: 'durchgelassen',
                feedback: 'Richtig. Keine Werbung, und der Filter lässt sie durch.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Frag zweimal: Ist es Werbung? Und was hat der Filter getan?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['fehlerarten'],
        },
        {
          slug: 'ml-trefferquote-rechnen',
          type: 'FILL_IN',
          title: 'Trefferquote rechnen',
          prompt:
            'Unter 200 Rechnungen sind 8 gefälscht. Das Modell meldet 10 Rechnungen, 6 davon sind wirklich gefälscht.',
          payload: {
            kind: 'fillIn',
            template:
              'Das Modell findet {{blank:gefunden}} von 8 Fälschungen. Die Trefferquote ist also {{blank:quote}} Prozent. Von den 10 Meldungen sind {{blank:fehlalarm}} Fehlalarme.',
            blanks: [
              {
                id: 'gefunden',
                accepted: ['6', 'sechs'],
                description: 'die gefundenen Fälschungen',
                wrongHint: 'Wie viele der 10 Meldungen sind wirklich gefälscht?',
              },
              {
                id: 'quote',
                accepted: ['75'],
                description: 'die Trefferquote in Prozent',
                wrongHint: 'Teile die gefundenen durch alle 8 Fälschungen.',
              },
              {
                id: 'fehlalarm',
                accepted: ['4', 'vier'],
                description: 'die Fehlalarme unter den Meldungen',
                wrongHint: 'Ziehe die echten Fälschungen von den 10 Meldungen ab.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Die Trefferquote fragt: Wie viele der echten Fälle wurden gefunden?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['fehlerarten'],
        },
        {
          slug: 'ml-genauigkeit-taeuscht',
          type: 'SINGLE_CHOICE',
          title: 'Hohe Genauigkeit, kein Treffer',
          prompt: 'Was stimmt?',
          payload: {
            kind: 'singleChoice',
            context:
              'In einem Lager sind 2 von 100 Paketen beschädigt. Ein Modell sagt bei jedem Paket „in Ordnung“.',
            options: [
              {
                id: 'beides',
                text: 'Das Modell hat 98 Prozent Genauigkeit und findet keinen einzigen Schaden.',
                feedback:
                  'Richtig. Die hohe Genauigkeit kommt nur daher, dass Schäden selten sind. Die Trefferquote ist null.',
              },
              {
                id: 'zwei',
                text: 'Das Modell hat 2 Prozent Genauigkeit.',
                feedback: 'Es liegt bei 98 von 100 Paketen richtig. Nutzlos ist es trotzdem.',
              },
              {
                id: 'gut',
                text: 'Mit 98 Prozent ist das Modell gut genug.',
                feedback: 'Es übersieht jeden Schaden. Die Genauigkeit verdeckt das.',
              },
            ],
            correctOptionId: 'beides',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie oft liegt das Modell richtig, und wie viele Schäden findet es?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['fehlerarten'],
        },
        {
          slug: 'ml-schwelle-waehlen',
          type: 'TRANSFER',
          title: 'Wo liegt die Schwelle?',
          prompt: 'Was rätst du den Stadtwerken?',
          transferContext: 'Dieselbe Abwägung zwischen den Fehlern, jetzt bei Wasserleitungen.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Modell schätzt, ob eine Wasserleitung ein Leck hat. Ein übersehenes Leck kostet im Schnitt 2.000 Euro Wasserschaden. Ein Fehlalarm kostet einen Besuch für 80 Euro. Die Schwelle steht bei 0,5.',
            options: [
              {
                id: 'kosten',
                text: 'An Validierungsdaten die Schwelle wählen, bei der die Kosten beider Fehler zusammen am kleinsten sind. Das wird hier eher eine niedrigere Schwelle.',
                quality: 'optimal',
                feedback:
                  'Richtig. Ein übersehenes Leck kostet so viel wie 25 Besuche. Mehr Fehlalarme lohnen sich, wenn dafür Lecks gefunden werden.',
              },
              {
                id: 'hoch',
                text: 'Die Schwelle auf 0,9 heben, damit niemand umsonst ausrückt.',
                quality: 'problematic',
                feedback:
                  'Dann gibt es weniger Fehlalarme, aber mehr übersehene Lecks. Die sind hier viel teurer.',
              },
              {
                id: 'bleiben',
                text: 'Bei 0,5 bleiben, bis mehr Erfahrung da ist.',
                quality: 'acceptable',
                feedback:
                  'Das ist vorsichtig, aber 0,5 ist keine neutrale Wahl. Mit den Validierungsdaten lässt sich schon heute nachrechnen, welche Schwelle weniger kostet.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie viele Besuche kostet ein einziges übersehenes Leck?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['entscheidungsschwelle'],
        },
      ],
    },
    // ---------------------------------------------------------------- 5
    {
      slug: 'daten-praegen-das-modell',
      title: 'Daten prägen das Modell',
      learningObjectives: [
        'Du kannst erklären, wie Lücken und alte Muster in den Trainingsdaten zu schlechteren Ergebnissen für einzelne Gruppen führen.',
        'Du kannst begründen, warum ein Modell nach dem Start laufend gemessen wird und was beim Anpassen eines großen Grundmodells mitkommt.',
      ],
      everydayProblem:
        'Eine Kamera prüft seit einem Jahr Bauteile, zuverlässig in der Tagschicht. Seit auch nachts produziert wird, steigen die Reklamationen. Am Modell hat niemand etwas geändert.',
      mentalModel:
        'Ein Modell lernt nur, was in seinen Beispielen steckt. Fehlt eine Gruppe oder ist sie selten, wird sie oft schlechter erkannt. Stecken alte Ungleichheiten in den Daten, lernt das Modell sie mit. Auch die Welt bleibt nicht stehen. Kommen neues Licht oder neue Produkte, sieht das Modell andere Daten als im Training. Große Modelle lernen zuerst allgemein aus sehr vielen Daten und werden dann angepasst. Ihre Schwächen erben die angepassten Fassungen oft mit.',
      workedExample: {
        summary: 'Das Team sucht, warum die Kamera nachts schlechter prüft.',
        annotations: [
          {
            step: 1,
            text: 'Zahlen je Schicht: tagsüber 4 Prozent Fehler, nachts 21 Prozent. Zusammen sind es nur gut 8 Prozent, weil nachts nur ein Viertel der Teile entsteht.',
          },
          {
            step: 2,
            text: 'Ursache: Fast alle Trainingsfotos stammen aus der Tagschicht. Nachts ist das Licht anders, und das kannte das Modell nicht.',
          },
          {
            step: 3,
            text: 'Mehr Fotos aus der Tagschicht helfen kaum. Fachleute bezeichnen deshalb 2.000 Fotos aus der Nachtschicht, und das Modell wird neu trainiert.',
          },
          {
            step: 4,
            text: 'Danach: tagsüber 4 Prozent, nachts 6 Prozent. Das Team misst ab jetzt jede Woche je Schicht.',
          },
        ],
        outcome:
          'Der Gesamtwert hatte das Problem verdeckt. Erst die Zahl je Gruppe zeigte, wo das Modell versagt.',
      },
      reflectionPrompts: [
        'Welche Gruppen kommen bei dir selten vor, und wie würdest du ihre Zahl getrennt messen?',
        'Was könnte sich in deinem Umfeld ändern, sodass ein Modell plötzlich andere Daten sieht?',
      ],
      commonMistakes: [
        {
          mistake: 'Nur den Gesamtwert berichten.',
          why: 'Er kann verdecken, dass es für eine kleine Gruppe schlecht läuft.',
          fix: 'Für jede wichtige Gruppe eine eigene Zahl messen, zusammen mit der Anzahl der Fälle.',
        },
        {
          mistake: 'Annehmen, ein Modell sei neutral, weil es rechnet.',
          why: 'Es lernt die Muster seiner Daten, auch Lücken und alte Ungleichheiten.',
          fix: 'Prüfen, woher die Daten stammen, wer darin fehlt und wer die richtigen Antworten festgelegt hat.',
        },
        {
          mistake: 'Ein Modell nach dem Start nicht mehr messen.',
          why: 'Die Daten im Betrieb ändern sich. Das Modell wird schlechter, ohne dass jemand etwas ändert.',
          fix: 'Regelmäßig mit frischen Fällen messen, deren Antwort bekannt ist, und neu trainieren, wenn die Zahlen sinken.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: [
        'verzerrung-durch-daten',
        'datenverschiebung',
        'vortraining-und-anpassung',
      ],
      supportingConceptSlugs: ['ueberanpassung'],
      prerequisiteConceptSlugs: ['datenaufteilung', 'fehlerarten', 'neuronales-netz'],
      exercises: [
        {
          slug: 'ml-woher-verzerrung',
          type: 'MULTIPLE_CHOICE',
          title: 'Woher die Verzerrung kommt',
          prompt:
            'Ein Modell soll auf Fotos von Wohnungen Schäden erkennen. Welche Datenlagen führen eher zu schlechteren Ergebnissen für eine Gruppe?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'neubau',
                text: 'Fast alle Fotos stammen aus Neubauten, kaum welche aus Altbauten.',
                feedback:
                  'Richtig. Altbauten kennt das Modell kaum und erkennt ihre Schäden schlechter.',
              },
              {
                id: 'licht',
                text: 'Die Fotos aus Altbauten wurden mit alten Handys bei schlechtem Licht gemacht.',
                feedback:
                  'Richtig. Dann lernt das Modell schlechtes Licht und Altbau zusammen. Bei Altbauten wird es unsicherer.',
              },
              {
                id: 'eine-person',
                text: 'Die Schäden hat nur eine Person bewertet, die Altbauten grundsätzlich für schadhaft hält.',
                feedback:
                  'Richtig. Auch die richtigen Antworten stammen von Menschen. Das Modell übernimmt ihre Sicht.',
              },
              {
                id: 'wie-wirklich',
                text: 'Neu- und Altbauten sind so vertreten wie in Wirklichkeit, und je Gruppe gibt es genug Fälle.',
                feedback: 'Das ist eine gute Datenlage. Gemessen wird trotzdem je Gruppe.',
              },
              {
                id: 'zwei-personen',
                text: 'Zwei Fachleute haben jedes Foto unabhängig bewertet und Abweichungen geklärt.',
                feedback:
                  'Das macht die Antworten verlässlicher. Es ist kein Grund für eine Verzerrung.',
              },
            ],
            correctOptionIds: ['neubau', 'licht', 'eine-person'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was fehlt in den Daten, und wessen Sicht steckt in den Antworten?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['verzerrung-durch-daten'],
        },
        {
          slug: 'ml-gesamtwert-rechnen',
          type: 'FILL_IN',
          title: 'Was der Gesamtwert verdeckt',
          prompt:
            'Ein Modell schreibt Anrufe mit. 900 Anrufe sind in Hochdeutsch, 100 in starkem Dialekt. Bei Hochdeutsch irrt es in 3 Prozent der Anrufe, beim Dialekt in 30 Prozent.',
          payload: {
            kind: 'fillIn',
            template:
              'Das sind {{blank:hoch}} Fehler bei Hochdeutsch und {{blank:dialekt}} beim Dialekt. Zusammen irrt es in {{blank:gesamt}} Prozent der Anrufe.',
            blanks: [
              {
                id: 'hoch',
                accepted: ['27'],
                description: 'die Fehler bei Hochdeutsch',
                wrongHint: '3 Prozent von 900.',
              },
              {
                id: 'dialekt',
                accepted: ['30', 'dreißig'],
                description: 'die Fehler beim Dialekt',
                wrongHint: '30 Prozent von 100.',
              },
              {
                id: 'gesamt',
                accepted: ['5,7', '5.7'],
                description: 'der Anteil der Fehler über alle Anrufe in Prozent',
                wrongHint: 'Zähle beide Fehler zusammen und teile durch alle 1.000 Anrufe.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Erst die Fehler je Gruppe zählen, dann den Anteil an allen Anrufen.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['verzerrung-durch-daten'],
        },
        {
          slug: 'ml-verschiebung-erkennen',
          type: 'SINGLE_CHOICE',
          title: 'Plötzlich daneben',
          prompt: 'Was ist am wahrscheinlichsten passiert?',
          payload: {
            kind: 'singleChoice',
            context:
              'Ein Modell sagt seit zwei Jahren gut voraus, wie viele Leihräder an jeder Station gebraucht werden. Seit eine neue Straßenbahnlinie fährt, liegt es an fünf Stationen deutlich daneben.',
            options: [
              {
                id: 'welt',
                text: 'Die Fahrten sehen jetzt anders aus als in den Trainingsdaten. Die neue Lage kennt das Modell nicht.',
                feedback:
                  'Richtig. Das ist eine Datenverschiebung. Abhilfe: mit aktuellen Fahrten neu trainieren und laufend messen.',
              },
              {
                id: 'vergessen',
                text: 'Das Modell hat vergessen, was es gelernt hat.',
                feedback:
                  'Im Betrieb ändern sich die Gewichte nicht. Das Modell ist gleich geblieben, die Daten nicht.',
              },
              {
                id: 'ueberangepasst',
                text: 'Das Modell war von Anfang an überangepasst.',
                feedback:
                  'Dann wären die Vorhersagen schon vorher schlecht gewesen. Zwei Jahre lief es gut.',
              },
            ],
            correctOptionId: 'welt',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was hat sich geändert: das Modell oder die Welt um es herum?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['datenverschiebung'],
        },
        {
          slug: 'ml-grundmodell-anpassen',
          type: 'TRANSFER',
          title: 'Ein Grundmodell anpassen',
          prompt: 'Wie geht die Versicherung vor?',
          transferContext: 'Was ein angepasstes Modell erbt, jetzt bei Schadensmeldungen.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Versicherung will ein großes Grundmodell mit 3.000 eigenen Schadensmeldungen anpassen. Danach soll es Meldungen der richtigen Abteilung zuordnen. Bekannt ist: Das Grundmodell versteht Fachbegriffe aus der Landwirtschaft schlecht.',
            options: [
              {
                id: 'pruefen',
                text: 'Anpassen und das angepasste Modell an eigenen Testfällen prüfen. Dabei gezielt Meldungen aus der Landwirtschaft mitnehmen und ihre Zahl getrennt ansehen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Die bekannte Schwäche kann mitgekommen sein. Nur eine eigene Prüfung zeigt, ob sie noch da ist.',
              },
              {
                id: 'annehmen',
                text: 'Anpassen und davon ausgehen, dass die 3.000 Beispiele die Schwäche beheben.',
                quality: 'problematic',
                feedback:
                  'Das kann sein, muss aber nicht. Schwächen des Grundmodells erben angepasste Fassungen oft. Ohne eigene Prüfung weiß das niemand.',
              },
              {
                id: 'von-null',
                text: 'Kein Grundmodell nutzen und ein eigenes Modell von null an trainieren.',
                quality: 'acceptable',
                feedback:
                  'Möglich, aber mit 3.000 Beispielen lernt ein Modell von null an oft deutlich weniger. Prüfen müsstet ihr es genauso.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Verschwindet eine bekannte Schwäche durch das Anpassen von selbst?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['vortraining-und-anpassung'],
        },
      ],
    },
  ],
};
