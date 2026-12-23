import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 19: Fortgeschrittene Techniken. Wann sich Fine-Tuning lohnt, wie
 * Adapter Rechenarbeit sparen, wie man Modelle verkleinert, wann mehr
 * Rechenzeit beim Antworten hilft und was lange Kontexte, Bilder und Ton
 * verändern.
 *
 * Ausdrücklich optional und kein Anfänger-Kern (docs/LEHRPLAN.md). Setzt
 * maschinelles Lernen, RAG und Evaluationen voraus und steht deshalb am Ende
 * des Kurses. In den zugeschnittenen Pfaden fehlt es, im ganzen Kurs ist es
 * dabei. Ohne Code und ohne Terminal.
 *
 * Keine Werkzeug-, Anbieter-, Modell- oder Produktnamen und keine
 * Rechtsaussagen. Quellen in docs/QUELLEN.md (Stufe 19), Einstufung EVOLVING.
 * Betriebe, Personen und Messwerte sind erfunden.
 */
export const fortgeschritteneTechnikenModule: ModuleDraft = {
  slug: 'fortgeschrittene-techniken',
  title: 'Fortgeschritten: Modelle anpassen, verkleinern, nachdenken lassen',
  summary:
    'Für alle, die tiefer einsteigen wollen. Du lernst, wann sich Fine-Tuning lohnt und wie Adapter dabei Rechenarbeit sparen. Danach geht es um kleinere Modelle, um mehr Rechenzeit beim Antworten und um lange Kontexte, Bilder und Ton. Ganz ohne Code.',
  rationale:
    'Viele Teams stehen irgendwann vor der Frage, ob sie ein Modell anpassen, verkleinern oder länger nachdenken lassen sollen. Die Antworten hängen an wenigen Grundideen und einfachen Rechnungen. Das Modul ist ausdrücklich optional. Es setzt maschinelles Lernen, die Suche mit Quellen und Evaluationen voraus.',
  prerequisiteModuleSlugs: ['ml-grundlagen', 'rag-wissen-mit-quellen', 'evaluationen'],
  status: 'PUBLISHED',
  lessons: [
    // ---------------------------------------------------------------- 1
    {
      slug: 'anpassen-oder-nachschlagen',
      title: 'Anpassen, nachschlagen oder besser fragen',
      learningObjectives: [
        'Du kannst die drei Hebel Prompt, Nachschlagen und Fine-Tuning nach ihrem Aufwand ordnen.',
        'Du kannst begründen, warum Fakten, die sich ändern, eher in eine Suche mit Quellen gehören als in ein angepasstes Modell.',
      ],
      everydayProblem:
        'Ein Hersteller von Heizungen möchte, dass sein Assistent Fragen zu Ersatzteilen beantwortet. Ein Kollege schlägt vor, das Modell mit allen Teilelisten weiter zu trainieren. Die Listen ändern sich aber jeden Monat.',
      mentalModel:
        'Es gibt drei Hebel, vom billigsten zum teuersten. Erstens ein besserer Prompt mit Beispielen. Zweitens Nachschlagen: Eine Suche legt passende Dokumente in den Kontext. Drittens Fine-Tuning: Das Modell wird mit eigenen Beispielen weiter trainiert. Fine-Tuning prägt vor allem Form, Ton und Vorgehen. Neue Fakten lernt ein Modell so nur mühsam und erfindet danach oft mehr. Was sich ändert oder belegt werden muss, gehört deshalb in die Suche.',
      workedExample: {
        summary: 'Der Heizungshersteller prüft die drei Hebel der Reihe nach.',
        annotations: [
          {
            step: 1,
            text: 'Prompt zuerst: Ein klarer Auftrag mit zwei Beispielantworten macht die Antworten kürzer und freundlicher. Die Teilenummern stimmen aber oft nicht.',
          },
          {
            step: 2,
            text: 'Nachschlagen: Eine Suche legt die aktuelle Teileliste in den Kontext. Jetzt stimmen die Nummern, und jede Antwort nennt ihre Quelle.',
          },
          {
            step: 3,
            text: 'Fine-Tuning für die Form: Die Antworten sollen dem festen Aufbau der Servicetickets folgen. Das gelingt mit dem Prompt allein nicht zuverlässig. Dafür sammelt das Team einige hundert gute Beispiele.',
          },
          {
            step: 4,
            text: 'Kein Fine-Tuning für die Teilelisten: Jede neue Liste hieße neu trainieren. Und Nummern aus dem Training könnte das Modell weder belegen noch zuverlässig wiedergeben.',
          },
        ],
        outcome:
          'Die Fakten kommen aus der Suche, Ton und Länge aus dem Prompt. Fine-Tuning nutzt der Hersteller nur für den festen Aufbau, und das erst nach einer Messung.',
      },
      reflectionPrompts: [
        'Welches Wissen deines Teams ändert sich jeden Monat, und welches bleibt jahrelang gleich?',
        'Bei welcher Aufgabe stört dich eher die Form der Antworten als ihr Inhalt?',
      ],
      commonMistakes: [
        {
          mistake: 'Ein Modell mit den eigenen Dokumenten trainieren, damit es sie kennt.',
          why: 'Neue Fakten lernt ein Modell beim Fine-Tuning langsam. Untersuchungen zeigen, dass es danach oft mehr erfindet.',
          fix: 'Dokumente über eine Suche mit Quellen einbinden und Fine-Tuning für Form und Vorgehen nutzen.',
        },
        {
          mistake: 'Gleich mit Fine-Tuning anfangen.',
          why: 'Es kostet Beispiele, Rechenzeit und Pflege. Oft löst schon ein besserer Prompt das Problem.',
          fix: 'Erst den billigsten Hebel messen, dann den nächsten.',
        },
        {
          mistake: 'Glauben, ein angepasstes Modell bleibe von allein aktuell.',
          why: 'Es kennt nur den Stand seiner Trainingsbeispiele. Jede Änderung heißt neu trainieren und neu prüfen.',
          fix: 'Was sich oft ändert, in den Dokumenten der Suche pflegen.',
        },
      ],
      estimatedMinutes: 9,
      primaryConceptSlugs: ['feinabstimmung', 'wissen-oder-verhalten'],
      supportingConceptSlugs: ['vortraining-und-anpassung', 'rag-pipeline'],
      prerequisiteConceptSlugs: ['vortraining-und-anpassung', 'rag-pipeline', 'halluzination'],
      exercises: [
        {
          slug: 'ft-hebel-ordnen',
          type: 'ORDERING',
          title: 'Vom billigsten zum teuersten Hebel',
          prompt: 'In welcher Reihenfolge probierst du die Hebel aus?',
          payload: {
            kind: 'ordering',
            instruction: 'Ordne vom geringsten zum größten Aufwand.',
            items: [
              { id: 'fine', text: 'Das Modell mit eigenen Beispielen weiter trainieren' },
              { id: 'null', text: 'Ein eigenes Modell von null an trainieren' },
              { id: 'prompt', text: 'Den Prompt verbessern und Beispiele mitgeben' },
              {
                id: 'suche',
                text: 'Eine Suche einbinden, die passende Dokumente in den Kontext legt',
              },
            ],
            correctOrder: ['prompt', 'suche', 'fine', 'null'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was davon ändert das Modell selbst, und was nur seine Eingabe?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['feinabstimmung'],
        },
        {
          slug: 'ft-wissen-oder-form',
          type: 'CLASSIFICATION',
          title: 'Wissen oder Verhalten?',
          prompt: 'Ordne jeden Wunsch zu.',
          payload: {
            kind: 'classification',
            instruction: 'Gehört es in eine Suche mit Quellen, oder ist es Verhalten des Modells?',
            categories: [
              { id: 'suche', label: 'Gehört in eine Suche mit Quellen' },
              { id: 'verhalten', label: 'Ist Verhalten, das Prompt oder Fine-Tuning prägen' },
            ],
            items: [
              {
                id: 'oeffnung',
                text: 'Die aktuellen Öffnungszeiten aller Filialen.',
                correctCategoryId: 'suche',
                feedback:
                  'Öffnungszeiten ändern sich. Sie gehören in ein Dokument, das man pflegt.',
              },
              {
                id: 'aufbau',
                text: 'Jede Antwort folgt dem festen Aufbau der Servicetickets.',
                correctCategoryId: 'verhalten',
                feedback: 'Ein fester Aufbau ist Form. Dafür kann sich Fine-Tuning lohnen.',
              },
              {
                id: 'preise',
                text: 'Die Preise der Ersatzteile in diesem Monat.',
                correctCategoryId: 'suche',
                feedback:
                  'Preise ändern sich jeden Monat. Ein trainiertes Modell kennt nur den alten Stand.',
              },
              {
                id: 'ton',
                text: 'Der knappe, freundliche Ton, den die Kundschaft gewohnt ist.',
                correctCategoryId: 'verhalten',
                feedback:
                  'Ton ist Verhalten. Oft reicht der Prompt, sonst helfen gute Beispiele beim Fine-Tuning.',
              },
              {
                id: 'garantie',
                text: 'Die Abschnitte der Garantiebedingungen, auf die sich eine Antwort stützt.',
                correctCategoryId: 'suche',
                feedback:
                  'Wer sich auf einen Abschnitt stützt, muss ihn zeigen können. Das kann nur die Suche.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Ändert es sich mit der Zeit, oder muss jemand die Quelle sehen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['wissen-oder-verhalten'],
        },
        {
          slug: 'ft-was-stimmt',
          type: 'MULTIPLE_CHOICE',
          title: 'Was Fine-Tuning bewirkt',
          prompt: 'Welche Aussagen über Fine-Tuning stimmen?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'gewichte',
                text: 'Es verändert die Gewichte des Modells.',
                feedback: 'Richtig. Darin unterscheidet es sich vom Prompt und von der Suche.',
              },
              {
                id: 'wenige',
                text: 'Für Form und Aufbau können einige hundert sorgfältige Beispiele reichen.',
                feedback:
                  'Richtig. Untersuchungen zeigen, dass dafür oft wenige gute Beispiele genügen.',
              },
              {
                id: 'weiss-alles',
                text: 'Danach gibt das Modell alle Fakten aus den Beispielen zuverlässig wieder.',
                feedback:
                  'Nein. Neue Fakten lernt ein Modell so nur mühsam, und es erfindet danach oft mehr.',
              },
              {
                id: 'pruefen',
                text: 'Nach jeder Anpassung braucht die neue Fassung eine eigene Prüfung.',
                feedback: 'Richtig. Jede Fassung ist ein neues Modell und wird neu gemessen.',
              },
              {
                id: 'quelle',
                text: 'Ein angepasstes Modell zeigt zu jeder Antwort die Quelle.',
                feedback:
                  'Nein. Was im Training steckt, hat keine Quelle mehr. Belegen kann nur die Suche.',
              },
            ],
            correctOptionIds: ['gewichte', 'wenige', 'pruefen'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was steckt nach dem Training in den Gewichten, und was fehlt dort?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['feinabstimmung'],
        },
        {
          slug: 'ft-fahrradladen',
          type: 'TRANSFER',
          title: 'Der Bestand im Fahrradladen',
          prompt: 'Was rätst du dem Laden?',
          transferContext: 'Dieselbe Frage nach Wissen und Verhalten, jetzt in einem Laden.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Fahrradladen möchte einen Assistenten für Fragen zu Rädern im Lager. Der Bestand ändert sich täglich. Bisher nennt der Assistent oft Räder, die es gar nicht gibt.',
            options: [
              {
                id: 'nachts',
                text: 'Das Modell jede Nacht mit dem neuen Bestand weiter trainieren.',
                quality: 'problematic',
                feedback:
                  'Täglich trainieren ist teuer, und neue Fakten lernt ein Modell so nur unzuverlässig. Die erfundenen Räder verschwinden dadurch nicht.',
              },
              {
                id: 'suche',
                text: 'Eine Suche im aktuellen Bestand einbinden und den Assistenten anweisen, nur Räder aus den Treffern zu nennen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Der Bestand kommt jeden Tag frisch aus der Suche, und jede Antwort lässt sich prüfen.',
              },
              {
                id: 'prompt',
                text: 'Den Prompt um den Satz ergänzen, der Assistent solle keine Räder erfinden.',
                quality: 'acceptable',
                feedback:
                  'Das hilft ein wenig. Ohne den Bestand im Kontext weiß das Modell aber nicht, was da ist.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Woher soll der Assistent wissen, welche Räder heute im Lager stehen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['wissen-oder-verhalten', 'feinabstimmung'],
        },
      ],
    },
    // ---------------------------------------------------------------- 2
    {
      slug: 'schlank-anpassen',
      title: 'Schlank anpassen mit Adaptern',
      learningObjectives: [
        'Du kannst ausrechnen, wie viele Gewichte ein Adapter trainiert, und erklären, warum das so wenige sind.',
        'Du kannst Trainingsbeispiele auswählen und eine angepasste Fassung auch an alten Aufgaben prüfen.',
      ],
      everydayProblem:
        'Ein Hersteller von Küchengeräten will drei Fassungen eines Modells: für den Service, für den Vertrieb und für die Technik. Drei komplette Modelle zu trainieren und zu betreiben, wäre teuer. Die Leiterin fragt, ob es schlanker geht.',
      mentalModel:
        'Beim vollen Fine-Tuning ändern sich alle Gewichte. Ein Adapter lässt das Grundmodell eingefroren. Er fügt an einigen Stellen zwei schmale Zusatzmatrizen ein und trainiert nur diese. Ihre Breite heißt Rang. Ein kleiner Rang reicht oft schon. Mehrere Adapter teilen sich ein Grundmodell. Wichtiger als die Technik sind die Beispiele: wenige, geprüfte, typische. Danach prüft man die neue Aufgabe und die alten, denn Anpassen kann Gelerntes verdrängen.',
      workedExample: {
        summary: 'Die Technik rechnet aus, wie viel ein Adapter trainiert.',
        annotations: [
          {
            step: 1,
            text: 'Eine Gewichtsmatrix des Modells hat 1.000 mal 1.000 Gewichte, also eine Million. Volles Fine-Tuning würde alle ändern.',
          },
          {
            step: 2,
            text: 'Ein Adapter mit Rang 8 besteht aus zwei schmalen Matrizen: 1.000 mal 8 und 8 mal 1.000. Das sind 2 mal 1.000 mal 8, also 16.000 Gewichte.',
          },
          {
            step: 3,
            text: 'Das sind 1,6 Prozent der Matrix. Das Grundmodell bleibt unverändert, und alle drei Abteilungen teilen es sich.',
          },
          {
            step: 4,
            text: 'Für den Service nimmt das Team 600 echte Anfragen mit geprüften Antworten. 100 davon hält es für die Prüfung zurück.',
          },
        ],
        outcome:
          'Die Service-Fassung trifft in der Prüfung 90 von 100 Fällen. Zusätzlich wiederholt das Team die allgemeinen Prüffälle von vorher. Dort ist sie nicht schlechter geworden.',
      },
      reflectionPrompts: [
        'Welche drei typischen Fälle müssten in den Beispielen deines Teams unbedingt vorkommen?',
        'Woran würdest du merken, dass eine angepasste Fassung etwas verlernt hat?',
      ],
      commonMistakes: [
        {
          mistake: 'Möglichst viele Beispiele sammeln, egal wie gut.',
          why: 'Das Modell ahmt nach, was es sieht, auch Fehler und schlechten Stil. Wenige geprüfte Beispiele bringen oft mehr.',
          fix: 'Beispiele auswählen, prüfen und die typischen Fälle abdecken.',
        },
        {
          mistake: 'Den Rang so groß wie möglich wählen.',
          why: 'Ein großer Rang trainiert mehr Gewichte und braucht mehr Speicher. Oft bringt er kaum mehr.',
          fix: 'Mit kleinem Rang beginnen und an der Prüfung messen.',
        },
        {
          mistake: 'Nur die neue Aufgabe prüfen.',
          why: 'Beim Anpassen kann ein Modell Fähigkeiten verlieren, die es vorher hatte. Das fällt erst auf, wenn man danach sucht.',
          fix: 'Die alten Prüffälle bei jeder neuen Fassung wiederholen.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['adapter', 'trainingsbeispiele-kuratieren', 'vergessen-beim-anpassen'],
      supportingConceptSlugs: ['datenaufteilung', 'testsammlung'],
      prerequisiteConceptSlugs: ['feinabstimmung', 'datenaufteilung', 'testsammlung'],
      exercises: [
        {
          slug: 'ft-adapter-rechnen',
          type: 'FILL_IN',
          title: 'Einen Adapter ausrechnen',
          prompt: 'Eine Gewichtsmatrix hat 2.000 mal 2.000 Gewichte. Ein Adapter hat Rang 4.',
          payload: {
            kind: 'fillIn',
            template:
              'Der Adapter hat 2 mal 2.000 mal 4, also {{blank:adapter}} Gewichte. Die ganze Matrix hat {{blank:voll}} Gewichte. Der Adapter trainiert also {{blank:anteil}} Prozent davon.',
            blanks: [
              {
                id: 'adapter',
                accepted: ['16.000', '16000'],
                description: 'die Gewichte des Adapters',
                wrongHint: 'Rechne 2 mal 2.000 mal 4.',
              },
              {
                id: 'voll',
                accepted: ['4.000.000', '4000000', '4 Millionen'],
                description: 'die Gewichte der ganzen Matrix',
                wrongHint: 'Rechne 2.000 mal 2.000.',
              },
              {
                id: 'anteil',
                accepted: ['0,4', '0.4'],
                description: 'der Anteil in Prozent',
                wrongHint: 'Teile 16.000 durch 4.000.000 und nimm das Ergebnis mal 100.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Zwei schmale Matrizen: 2.000 mal 4 und 4 mal 2.000.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['adapter'],
        },
        {
          slug: 'ft-rang-waehlen',
          type: 'SINGLE_CHOICE',
          title: 'Welcher Rang reicht?',
          prompt: 'Welchen Rang nimmst du?',
          payload: {
            kind: 'singleChoice',
            context:
              'Vier Adapter, geprüft an 100 zurückgehaltenen Fällen. Rang 2: 78 Treffer. Rang 4: 88. Rang 8: 89. Rang 32: 89. Das Team braucht mindestens 85 Treffer.',
            options: [
              {
                id: 'r2',
                text: 'Rang 2',
                feedback: '78 Treffer reichen nicht. Der Adapter ist zu schmal für die Aufgabe.',
              },
              {
                id: 'r4',
                text: 'Rang 4',
                feedback:
                  'Richtig. 88 Treffer reichen, und kein kleinerer Rang schafft das. Größere bringen nur einen Treffer mehr.',
              },
              {
                id: 'r8',
                text: 'Rang 8',
                feedback:
                  'Das reicht, kostet aber doppelt so viele Gewichte wie Rang 4 für einen Treffer mehr.',
              },
              {
                id: 'r32',
                text: 'Rang 32',
                feedback: 'Achtmal so viele Gewichte wie Rang 4, aber nur ein Treffer mehr.',
              },
            ],
            correctOptionId: 'r4',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welcher ist der kleinste Rang, der das Ziel erreicht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['adapter'],
        },
        {
          slug: 'ft-beispiele-sichten',
          type: 'CLASSIFICATION',
          title: 'Beispiele sichten',
          prompt: 'Welche Beispiele nimmst du ins Training?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jedes Beispiel zu.',
            categories: [
              { id: 'aufnehmen', label: 'Gutes Trainingsbeispiel' },
              { id: 'weglassen', label: 'Weglassen oder erst überarbeiten' },
            ],
            items: [
              {
                id: 'geprueft',
                text: 'Eine echte Anfrage mit einer Antwort, die die Fachleute geprüft haben.',
                correctCategoryId: 'aufnehmen',
                feedback: 'Genau solche Beispiele soll das Modell nachahmen.',
              },
              {
                id: 'falsch',
                text: 'Eine Antwort, in der ein Kollege in Eile eine falsche Teilenummer genannt hat.',
                correctCategoryId: 'weglassen',
                feedback: 'Das Modell würde den Fehler mitlernen. Erst berichtigen oder weglassen.',
              },
              {
                id: 'doppelt',
                text: 'Zehnmal fast dieselbe Frage nach den Öffnungszeiten.',
                correctCategoryId: 'weglassen',
                feedback:
                  'Doppelte Beispiele geben einer Frage zu viel Gewicht. Eines oder zwei reichen.',
              },
              {
                id: 'selten',
                text: 'Eine seltene, aber typische Reklamation mit sauberer Antwort.',
                correctCategoryId: 'aufnehmen',
                feedback:
                  'Seltene, typische Fälle machen die Beispiele vielfältig. Sie gehören hinein.',
              },
              {
                id: 'adresse',
                text: 'Eine Anfrage mit vollem Namen und Adresse der Kundin.',
                correctCategoryId: 'weglassen',
                feedback:
                  'Persönliche Daten gehören nicht in Trainingsbeispiele. Erst entfernen oder ersetzen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Würdest du wollen, dass das Modell genau dieses Beispiel nachahmt?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['trainingsbeispiele-kuratieren'],
        },
        {
          slug: 'ft-verlernt',
          type: 'TRANSFER',
          title: 'Plötzlich schlechter bei Lieferzeiten',
          prompt: 'Was tust du?',
          transferContext: 'Dieselbe Frage nach dem Verlernen, jetzt nach dem Start.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Team hat sein Modell für Reklamationen angepasst. In der Prüfung zu Reklamationen ist es besser als vorher. Kurz nach dem Start melden Kolleginnen, dass es einfache Fragen zu Lieferzeiten schlechter beantwortet.',
            options: [
              {
                id: 'behalten',
                text: 'Die Fassung behalten, die Prüfung zu Reklamationen war ja besser.',
                quality: 'problematic',
                feedback:
                  'Die Prüfung hat nur die neue Aufgabe gemessen. Was das Modell verlernt hat, sieht man dort nicht.',
              },
              {
                id: 'vergleichen',
                text: 'Die alten Prüffälle mit beiden Fassungen wiederholen. Dann die neue nur für Reklamationen nutzen oder mit gemischten Beispielen neu anpassen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Erst zeigt die Messung, was verloren ging. Gemischte Beispiele helfen oft, das Alte zu behalten.',
              },
              {
                id: 'loeschen',
                text: 'Die neue Fassung sofort löschen und künftig nichts mehr anpassen.',
                quality: 'acceptable',
                feedback:
                  'Das beendet den Schaden, verschenkt aber den Gewinn bei Reklamationen. Erst messen, dann entscheiden.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Fälle hat die Prüfung vor dem Start gar nicht enthalten?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['vergessen-beim-anpassen'],
        },
      ],
    },
    // ---------------------------------------------------------------- 3
    {
      slug: 'modelle-verkleinern',
      title: 'Kleiner, schneller, billiger: Modelle verkleinern',
      learningObjectives: [
        'Du kannst den Speicher eines Modells aus der Zahl seiner Gewichte und den Bits je Gewicht abschätzen.',
        'Du kannst Quantisierung, Destillation und ein kleineres Modell als Wege zum Sparen unterscheiden und ihren Preis nennen.',
      ],
      everydayProblem:
        'Ein Logistikbetrieb will ein Sprachmodell auf eigenen Rechnern betreiben, weil Lieferdaten das Haus nicht verlassen sollen. Das Modell passt aber nicht in den Speicher der vorhandenen Grafikkarte. Der IT-Leiter fragt, ob man es kleiner machen kann.',
      mentalModel:
        'Ein Modell besteht aus Milliarden Gewichten. Jedes braucht Speicher, oft 16 Bit. Quantisierung speichert es mit weniger Bits, etwa 8 oder 4. Der Speicher sinkt im selben Maß, die Qualität oft nur leicht. Bei sehr wenigen Bits leidet sie oft deutlich. Destillation geht anders vor: Ein großes Modell erzeugt Antworten, ein kleines lernt sie nachzuahmen. Und für eine enge Aufgabe reicht manchmal einfach ein kleineres Modell. Gemessen wird immer mit eigenen Fällen.',
      workedExample: {
        summary: 'Der IT-Leiter rechnet nach, wie viel Speicher das Modell braucht.',
        annotations: [
          {
            step: 1,
            text: 'Das Modell hat 8 Milliarden Gewichte. Mit 16 Bit sind das 2 Byte je Gewicht, also 16 Milliarden Byte oder 16 GB. Die Karte hat 12 GB.',
          },
          {
            step: 2,
            text: 'Mit 8 Bit braucht jedes Gewicht 1 Byte. Das sind 8 GB. Dazu kommt Platz für den Kontext, hier etwa 2 GB. 10 GB passen auf die Karte.',
          },
          {
            step: 3,
            text: 'Mit 4 Bit wären es 4 GB plus 2 GB. Das passt erst recht, aber die Qualität könnte sinken.',
          },
          {
            step: 4,
            text: 'Das Team misst beide Fassungen an 200 eigenen Fällen. 8 Bit liegt gleichauf mit dem Original, 4 Bit trifft 6 Fälle weniger.',
          },
        ],
        outcome:
          'Der Betrieb nimmt die Fassung mit 8 Bit. Sie passt auf die Karte und hält die Qualität. Die Fassung mit 4 Bit bleibt als Reserve für kleinere Rechner.',
      },
      reflectionPrompts: [
        'Welche Aufgabe in deinem Umfeld ist so eng, dass ein kleines Modell reichen könnte?',
        'Welche 50 Fälle würdest du nehmen, um eine verkleinerte Fassung zu prüfen?',
      ],
      commonMistakes: [
        {
          mistake: 'Annehmen, weniger Bits seien immer genauso gut.',
          why: 'Bis 8 Bit verlieren viele Modelle kaum etwas. Darunter hängt der Verlust stark vom Modell und vom Verfahren ab.',
          fix: 'Jede Stufe an eigenen Fällen messen.',
        },
        {
          mistake: 'Nur den Speicher für die Gewichte rechnen.',
          why: 'Beim Antworten braucht auch der Kontext Platz, und er wächst mit langen Eingaben.',
          fix: 'Einen Zuschlag für den Kontext einplanen und mit langen Eingaben testen.',
        },
        {
          mistake: 'Ein destilliertes Modell für so gut wie das große halten.',
          why: 'Es ahmt das große Modell nach, oft nur bei den Aufgaben, an denen es gelernt hat. Daneben ist es oft schwächer.',
          fix: 'Das kleine Modell an seinen Aufgaben prüfen und an ein paar fremden.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['quantisierung', 'destillation', 'modellgroesse-nach-aufgabe'],
      supportingConceptSlugs: ['testsammlung', 'token-abrechnung'],
      prerequisiteConceptSlugs: ['neuronales-netz', 'training-vs-inferenz', 'testsammlung'],
      exercises: [
        {
          slug: 'ft-speicher-rechnen',
          type: 'FILL_IN',
          title: 'Speicher ausrechnen',
          prompt: 'Ein Modell hat 30 Milliarden Gewichte. Eine Milliarde Byte zählt hier als 1 GB.',
          payload: {
            kind: 'fillIn',
            template:
              'Mit 16 Bit braucht es {{blank:sechzehn}} GB. Mit 4 Bit braucht es {{blank:vier}} GB.',
            blanks: [
              {
                id: 'sechzehn',
                accepted: ['60'],
                description: 'der Speicher mit 16 Bit',
                wrongHint: '16 Bit sind 2 Byte. Rechne 30 mal 2.',
              },
              {
                id: 'vier',
                accepted: ['15'],
                description: 'der Speicher mit 4 Bit',
                wrongHint: '4 Bit sind ein halbes Byte. Rechne 30 mal 0,5.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Bits geteilt durch 8 ergibt Byte je Gewicht.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['quantisierung'],
        },
        {
          slug: 'ft-stufe-waehlen',
          type: 'SINGLE_CHOICE',
          title: 'Welche Stufe passt?',
          prompt: 'Mit wie vielen Bits betreibst du das Modell?',
          payload: {
            kind: 'singleChoice',
            context:
              'Ein Modell mit 20 Milliarden Gewichten. Die Karte hat 24 GB, der Kontext braucht 3 GB. Geprüft an 100 Fällen: 16 Bit 92 Treffer, 8 Bit 92, 4 Bit 89, 3 Bit 78. Ziel: mindestens 90 Treffer.',
            options: [
              {
                id: 'b16',
                text: '16 Bit',
                feedback: '40 GB plus 3 GB passen nicht auf eine Karte mit 24 GB.',
              },
              {
                id: 'b8',
                text: '8 Bit',
                feedback: 'Richtig. 20 GB plus 3 GB passen, und 92 Treffer reichen.',
              },
              {
                id: 'b4',
                text: '4 Bit',
                feedback: 'Das passt locker, aber 89 Treffer verfehlen das Ziel knapp.',
              },
              {
                id: 'b3',
                text: '3 Bit',
                feedback: 'Das passt, aber mit 78 Treffern leidet die Qualität deutlich.',
              },
            ],
            correctOptionId: 'b8',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Rechne für jede Stufe den Speicher aus und prüfe dann die Treffer.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['quantisierung'],
        },
        {
          slug: 'ft-sparweg',
          type: 'CLASSIFICATION',
          title: 'Welcher Weg zum Sparen?',
          prompt: 'Ordne jeden Fall zu.',
          payload: {
            kind: 'classification',
            instruction: 'Welcher Weg wird hier genutzt?',
            categories: [
              { id: 'quant', label: 'Quantisierung' },
              { id: 'destill', label: 'Destillation' },
              { id: 'klein', label: 'Ein kleineres Modell' },
            ],
            items: [
              {
                id: 'vierbit',
                text: 'Dasselbe Modell, aber jedes Gewicht mit 4 statt 16 Bit gespeichert.',
                correctCategoryId: 'quant',
                feedback: 'Weniger Bits je Gewicht, sonst bleibt das Modell gleich.',
              },
              {
                id: 'lehrer',
                text: 'Ein großes Modell beantwortet 50.000 Anfragen, ein kleines lernt an diesen Antworten.',
                correctCategoryId: 'destill',
                feedback: 'Das große Modell ist der Lehrer, das kleine der Schüler.',
              },
              {
                id: 'sortieren',
                text: 'Für das Sortieren von Mails nimmt das Team ein Modell mit einem Zehntel der Gewichte.',
                correctCategoryId: 'klein',
                feedback: 'Für eine enge Aufgabe reicht oft ein kleines Modell, ganz ohne Umbau.',
              },
              {
                id: 'achtbit',
                text: 'Die Gewichte werden auf 8 Bit gerundet, damit das Modell auf eine Karte passt.',
                correctCategoryId: 'quant',
                feedback: 'Gerundete Gewichte mit weniger Bits sind Quantisierung.',
              },
              {
                id: 'nachahmen',
                text: 'Ein kleines Modell lernt, die Zusammenfassungen eines großen nachzuahmen.',
                correctCategoryId: 'destill',
                feedback: 'Nachahmen eines großen Modells ist Destillation.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wird dasselbe Modell kleiner gespeichert, lernt ein kleines von einem großen, oder nimmt man gleich ein anderes?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['quantisierung', 'destillation', 'modellgroesse-nach-aufgabe'],
        },
        {
          slug: 'ft-kundenservice',
          type: 'TRANSFER',
          title: 'Ein Modell für alles',
          prompt: 'Was rätst du dem Kundenservice?',
          transferContext: 'Dieselbe Frage nach der passenden Größe, jetzt im Kundenservice.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Kundenservice nutzt ein sehr großes Modell für alles: Mails nach Thema sortieren und schwierige Beschwerden beantworten. Die Kosten steigen, und die Antworten auf einfache Mails dauern lange.',
            options: [
              {
                id: 'je-aufgabe',
                text: 'Für das Sortieren ein kleines Modell an eigenen Fällen prüfen und das große nur für schwierige Beschwerden behalten.',
                quality: 'optimal',
                feedback:
                  'Richtig. Jede Aufgabe bekommt die Größe, die sie braucht. Die Messung zeigt, ob das kleine reicht.',
              },
              {
                id: 'alles-klein',
                text: 'Alles auf das kleinste Modell umstellen.',
                quality: 'problematic',
                feedback:
                  'Bei schwierigen Beschwerden wird es oft schlechter. Erst messen, dann je Aufgabe wählen.',
              },
              {
                id: 'vier-bit',
                text: 'Das große Modell mit 4 Bit betreiben und weiter für alles nutzen.',
                quality: 'acceptable',
                feedback:
                  'Das spart Speicher und oft Zeit. Für das Sortieren wäre ein kleines Modell aber meist noch günstiger.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Brauchen beide Aufgaben wirklich dasselbe Modell?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['modellgroesse-nach-aufgabe'],
        },
      ],
    },
    // ---------------------------------------------------------------- 4
    {
      slug: 'nachdenken-lassen',
      title: 'Länger nachdenken lassen: Rechenzeit beim Antworten',
      learningObjectives: [
        'Du kannst erklären, wann Zwischenschritte und mehrere Läufe eine Antwort verbessern und was sie kosten.',
        'Du kannst begründen, warum eine überzeugende Begründung eine Antwort noch nicht richtig macht.',
      ],
      everydayProblem:
        'Ein Planungsbüro lässt einen Assistenten Mengen für Baustellen ausrechnen. Bei einfachen Fragen stimmt alles. Bei Aufgaben mit mehreren Schritten liegt er oft daneben und klingt dabei sehr sicher.',
      mentalModel:
        'Ein Modell erzeugt seine Antwort Token für Token. Schreibt es zuerst Zwischenschritte auf, hat jeder spätere Schritt mehr Grundlage. Das hilft oft bei Aufgaben mit mehreren Schritten. Lässt man es mehrmals antworten und nimmt die häufigste Antwort, gleichen sich zufällige Fehler oft aus. Beides kostet mehr Token und Zeit. Ob es sich lohnt, hängt von der Schwierigkeit ab. Und die geschriebene Begründung zeigt nicht sicher, warum das Modell so antwortet.',
      workedExample: {
        summary: 'Das Büro testet eine Mengenaufgabe mit mehreren Schritten.',
        annotations: [
          {
            step: 1,
            text: 'Die Aufgabe: 3 Räume mit je 20 Quadratmetern, 5 Fliesen je Quadratmeter, dazu 10 Prozent Reserve. Ohne Zwischenschritte antwortet der Assistent mal 300, mal 330.',
          },
          {
            step: 2,
            text: 'Nun soll er erst die Schritte aufschreiben. Er rechnet 3 mal 20 gleich 60, dann 60 mal 5 gleich 300, dann 300 plus 30 gleich 330. Das stimmt viel öfter.',
          },
          {
            step: 3,
            text: 'Zusätzlich lässt das Büro jede Aufgabe fünfmal rechnen. Viermal kommt 330 heraus, einmal 300. Die Mehrheit gewinnt.',
          },
          {
            step: 4,
            text: 'Der Preis: Eine kurze Antwort braucht etwa 100 Token, eine mit Schritten etwa 200. Fünf Läufe mit Schritten sind 1.000 Token, also zehnmal so viel.',
          },
        ],
        outcome:
          'Für Mengenaufgaben nutzt das Büro Zwischenschritte und fünf Läufe. Für einfache Fragen bleibt es bei einer kurzen Antwort. Zahlen, die bestellt werden, rechnet weiter ein Mensch nach.',
      },
      reflectionPrompts: [
        'Bei welchen Aufgaben in deinem Umfeld lohnt es sich, für eine bessere Antwort länger zu warten?',
        'Wie würdest du prüfen, ob eine Antwort stimmt, ohne der Begründung zu glauben?',
      ],
      commonMistakes: [
        {
          mistake: 'Für jede Frage Zwischenschritte und viele Läufe verlangen.',
          why: 'Bei einfachen Fragen bringt das kaum etwas und kostet trotzdem Token und Zeit.',
          fix: 'Mehr Rechenzeit nur für schwierige Aufgaben einplanen und den Gewinn messen.',
        },
        {
          mistake: 'Eine schlüssige Begründung als Beweis nehmen.',
          why: 'Untersuchungen zeigen: Modelle begründen manchmal eine falsche Antwort ganz flüssig. Die genannten Gründe müssen nicht die wahren sein.',
          fix: 'Das Ergebnis selbst prüfen, etwa nachrechnen oder mit einer Quelle vergleichen.',
        },
        {
          mistake: 'Bei drei verschiedenen Antworten einfach die erste nehmen.',
          why: 'Dann gibt es keine Mehrheit, und die erste Antwort ist nur ein einzelner Lauf.',
          fix: 'Eine klare Mehrheit verlangen, also mehr als die Hälfte der Läufe, sonst weiter rechnen lassen.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: [
        'schrittweises-denken',
        'mehrheit-aus-mehreren-laeufen',
        'rechenzeit-bei-der-antwort',
        'begruendung-ist-kein-beweis',
      ],
      supportingConceptSlugs: ['zufall-im-ergebnis', 'token-abrechnung'],
      prerequisiteConceptSlugs: ['token', 'halluzination', 'zufall-im-ergebnis'],
      exercises: [
        {
          slug: 'ft-laeufe-rechnen',
          type: 'FILL_IN',
          title: 'Sieben Läufe auszählen',
          prompt:
            'Eine Antwort mit Zwischenschritten braucht 300 Token. Das Team lässt eine Frage siebenmal rechnen. Fünf Läufe ergeben 48, zwei ergeben 46.',
          payload: {
            kind: 'fillIn',
            template:
              'Die sieben Läufe brauchen zusammen {{blank:token}} Token. Die Mehrheit sagt {{blank:antwort}}, mit {{blank:stimmen}} von 7 Stimmen.',
            blanks: [
              {
                id: 'token',
                accepted: ['2.100', '2100'],
                description: 'die Token aller Läufe',
                wrongHint: 'Rechne 7 mal 300.',
              },
              {
                id: 'antwort',
                accepted: ['48'],
                description: 'die Antwort der Mehrheit',
                wrongHint: 'Welche Antwort kommt öfter vor?',
              },
              {
                id: 'stimmen',
                accepted: ['5', 'fünf'],
                description: 'die Stimmen der Mehrheit',
                wrongHint: 'Wie viele Läufe ergeben diese Antwort?',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Erst die Kosten, dann zählen.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['mehrheit-aus-mehreren-laeufen'],
        },
        {
          slug: 'ft-wann-nachdenken',
          type: 'MULTIPLE_CHOICE',
          title: 'Wann lohnt mehr Rechenzeit?',
          prompt: 'Bei welchen Aufgaben lohnen Zwischenschritte und mehrere Läufe am ehesten?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'menge',
                text: 'Eine Mengenberechnung mit vier Schritten.',
                feedback: 'Richtig. Jeder Schritt baut auf dem vorigen auf.',
              },
              {
                id: 'plan',
                text: 'Einen Lieferplan aus mehreren Bedingungen zusammenstellen.',
                feedback: 'Richtig. Mehrere Bedingungen wollen der Reihe nach geprüft werden.',
              },
              {
                id: 'datum',
                text: 'Ein einzelnes Datum aus einem kurzen Text abschreiben.',
                feedback: 'Hier gibt es nichts abzuwägen. Mehr Rechenzeit kostet nur.',
              },
              {
                id: 'logik',
                text: 'Ein Rätsel, bei dem sich Teilergebnisse gegenseitig bedingen.',
                feedback: 'Richtig. Zwischenschritte machen die Teilergebnisse sichtbar.',
              },
              {
                id: 'wort',
                text: 'Ein einzelnes Wort übersetzen.',
                feedback: 'Eine kurze, einfache Aufgabe. Eine schnelle Antwort reicht meist.',
              },
            ],
            correctOptionIds: ['menge', 'plan', 'logik'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wo hängt das Ergebnis an mehreren Schritten?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['schrittweises-denken', 'rechenzeit-bei-der-antwort'],
        },
        {
          slug: 'ft-begruendung-pruefen',
          type: 'CLASSIFICATION',
          title: 'Prüfen oder glauben?',
          prompt: 'Ordne jedes Vorgehen zu.',
          payload: {
            kind: 'classification',
            instruction: 'Prüft das Vorgehen das Ergebnis, oder glaubt es der Begründung?',
            categories: [
              { id: 'prueft', label: 'Prüft das Ergebnis' },
              { id: 'glaubt', label: 'Glaubt der Begründung' },
            ],
            items: [
              {
                id: 'nachrechnen',
                text: 'Die Summe mit dem Taschenrechner nachrechnen.',
                correctCategoryId: 'prueft',
                feedback: 'Das Ergebnis wird unabhängig vom Modell geprüft.',
              },
              {
                id: 'schluessig',
                text: 'Die Antwort nehmen, weil die Schritte schlüssig klingen.',
                correctCategoryId: 'glaubt',
                feedback: 'Auch eine falsche Antwort kann schlüssig begründet sein.',
              },
              {
                id: 'tabelle',
                text: 'Die genannte Zahl in der Originaltabelle nachsehen.',
                correctCategoryId: 'prueft',
                feedback: 'Die Quelle entscheidet, nicht die Begründung.',
              },
              {
                id: 'sicher',
                text: 'Die Antwort nehmen, weil das Modell schreibt, es sei sich sicher.',
                correctCategoryId: 'glaubt',
                feedback: 'Wie sicher ein Modell klingt, sagt wenig darüber, ob es stimmt.',
              },
              {
                id: 'andere-zahlen',
                text: 'Dieselbe Aufgabe mit anderen Zahlen stellen und das Ergebnis selbst überschlagen.',
                correctCategoryId: 'prueft',
                feedback: 'Ein Überschlag prüft das Ergebnis, ohne der Begründung zu folgen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Braucht das Vorgehen etwas außerhalb der Antwort des Modells?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['begruendung-ist-kein-beweis'],
        },
        {
          slug: 'ft-onlineshop',
          type: 'TRANSFER',
          title: 'Fünf Läufe für jede Frage?',
          prompt: 'Was rätst du dem Shop?',
          transferContext:
            'Dieselbe Abwägung zwischen Rechenzeit und Nutzen, jetzt bei vielen einfachen Fragen.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Onlineshop beantwortet täglich 5.000 einfache Fragen zu Lieferzeiten. Jemand schlägt vor, jede Antwort mit Zwischenschritten und fünf Läufen zu erzeugen, damit sie genauer wird.',
            options: [
              {
                id: 'alle',
                text: 'Für alle Fragen einführen, Genauigkeit geht vor.',
                quality: 'problematic',
                feedback:
                  'Das kostet etwa zehnmal so viele Token und macht jede Antwort langsamer. Bei einfachen Fragen bringt es kaum etwas.',
              },
              {
                id: 'messen',
                text: 'An 200 echten Fragen messen, ob es besser wird. Nur dort einführen, wo es messbar hilft, etwa bei Fragen zu mehreren Bestellungen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Mehr Rechenzeit lohnt sich nur, wo sie messbar hilft. Das zeigt erst die Messung.',
              },
              {
                id: 'ein-lauf',
                text: 'Nur Zwischenschritte einführen, aber bei einem Lauf bleiben.',
                quality: 'acceptable',
                feedback:
                  'Das kostet weniger als fünf Läufe. Ob es bei einfachen Fragen hilft, zeigt aber erst eine Messung.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie schwierig sind die Fragen, und was kostet jeder zusätzliche Lauf?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['rechenzeit-bei-der-antwort'],
        },
      ],
    },
    // ---------------------------------------------------------------- 5
    {
      slug: 'lange-kontexte-und-bilder',
      title: 'Lange Kontexte, Bilder und Ton',
      learningObjectives: [
        'Du kannst erklären, warum Inhalte in der Mitte eines langen Kontexts oft schlechter genutzt werden, und den Kontext danach ordnen.',
        'Du kannst Nutzen und Risiken von Modellen nennen, die Bilder und Ton verarbeiten.',
      ],
      everydayProblem:
        'Ein Energieversorger gibt seinem Assistenten zu jeder Frage 30 Handbuchseiten mit. Trotzdem übersieht er oft die eine Seite, auf der die Antwort steht. Außerdem sollen Kunden bald Fotos ihrer Zählerstände schicken können.',
      mentalModel:
        'Ein großes Kontextfenster heißt nicht, dass alles darin gleich gut genutzt wird. Viele Modelle nutzen den Anfang und das Ende eines langen Kontexts besser als die Mitte. Deshalb hilft es, wenig und gut sortiert mitzugeben und das Wichtigste nach vorn zu stellen. Multimodale Modelle verarbeiten auch Bilder und Ton. Ein Bild wird in kleine Felder zerlegt, die wie Token wirken. Auch dabei irrt sich ein Modell, und Bilder können untergeschobene Anweisungen enthalten.',
      workedExample: {
        summary: 'Der Energieversorger misst, wo der Beleg im Kontext am besten wirkt.',
        annotations: [
          {
            step: 1,
            text: 'Das Team stellt 100 Fragen, deren Antwort auf genau einer Seite steht. Diese Seite legt es mal an den Anfang, mal in die Mitte, mal ans Ende der 30 Seiten.',
          },
          {
            step: 2,
            text: 'Steht die Seite vorn, stimmen 84 Antworten. Am Ende sind es 79, in der Mitte nur 61.',
          },
          {
            step: 3,
            text: 'Das Team gibt nur noch die 5 besten Treffer der Suche mit, den besten zuerst. Jetzt stimmen 88 Antworten, und jede Anfrage braucht weniger Token.',
          },
          {
            step: 4,
            text: 'Für die Fotos prüft das Team 200 echte Bilder von Zählern. Bei Spiegelungen und schrägen Fotos liest das Modell oft falsche Ziffern.',
          },
        ],
        outcome:
          'Der Kontext ist jetzt kurz und nach Rang sortiert. Zählerstände aus Fotos bestätigt die Kundschaft vor dem Speichern noch einmal selbst.',
      },
      reflectionPrompts: [
        'Wie viele Dokumente gibst du einem Assistenten mit, und wo steht das wichtigste?',
        'Welche Bilder aus deinem Arbeitsalltag könnte ein Modell missverstehen?',
      ],
      commonMistakes: [
        {
          mistake: 'Möglichst viel mitgeben, das Fenster ist ja groß.',
          why: 'Mehr Text kostet mehr, und das Wichtige rutscht leicht in die Mitte. Dort wird es oft schlechter genutzt.',
          fix: 'Wenig, aber passend mitgeben und das Wichtigste nach vorn stellen.',
        },
        {
          mistake: 'Bilder für harmlos halten, weil sie keinen Text sind.',
          why: 'Ein Bild kann Text enthalten, auch kaum sichtbaren. Das Modell liest ihn mit und kann ihm folgen.',
          fix: 'Bilder und Ton wie fremden Text behandeln und die Rechte des Assistenten klein halten.',
        },
        {
          mistake: 'Einer Ablesung aus einem Foto blind vertrauen.',
          why: 'Licht, Winkel und Spiegelungen führen oft zu falschen Ziffern. Das Modell nennt sie trotzdem sicher.',
          fix: 'Wichtige Werte bestätigen lassen oder mit einer zweiten Quelle vergleichen.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['mitte-des-kontexts', 'multimodales-modell', 'bilder-als-einfallstor'],
      supportingConceptSlugs: ['context-window', 'kontextbudget', 'einfallstor'],
      prerequisiteConceptSlugs: ['context-window', 'kontextbudget', 'prompt-injection'],
      exercises: [
        {
          slug: 'ft-beleg-platzieren',
          type: 'SINGLE_CHOICE',
          title: 'Was folgt aus der Messung?',
          prompt: 'Was folgt daraus für den Aufbau des Kontexts?',
          payload: {
            kind: 'singleChoice',
            context:
              'Eine Messung mit 100 Fragen und 20 mitgegebenen Seiten. Stand der Beleg auf Seite 1, stimmten 86 Antworten. Auf Seite 10 waren es 58, auf Seite 20 waren es 81.',
            options: [
              {
                id: 'vorn',
                text: 'Den wichtigsten Treffer an den Anfang stellen und den Kontext kurz halten.',
                feedback:
                  'Richtig. Vorn wirkt der Beleg am stärksten, und ein kurzer Kontext lässt wenig Mitte.',
              },
              {
                id: 'mitte',
                text: 'Den wichtigsten Treffer in die Mitte legen, damit er gut eingerahmt ist.',
                feedback: 'In der Mitte stimmten nur 58 Antworten. Dort wirkt er am schwächsten.',
              },
              {
                id: 'mehr',
                text: 'Mehr Seiten mitgeben, dann ist der Beleg sicher dabei.',
                feedback:
                  'Mehr Seiten verschieben den Beleg eher in die Mitte und kosten mehr Token.',
              },
              {
                id: 'egal',
                text: 'Die Reihenfolge ist egal, das Modell liest ja alles.',
                feedback: 'Die Messung zeigt das Gegenteil: 86 vorn, 58 in der Mitte.',
              },
            ],
            correctOptionId: 'vorn',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wo stimmten die meisten Antworten, und wo die wenigsten?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['mitte-des-kontexts'],
        },
        {
          slug: 'ft-kontext-kosten',
          type: 'FILL_IN',
          title: 'Weniger Seiten, weniger Token',
          prompt:
            'Jede Handbuchseite hat etwa 600 Token. Bisher gehen 30 Seiten mit, künftig nur die 5 besten.',
          payload: {
            kind: 'fillIn',
            template:
              'Bisher sind das {{blank:vorher}} Token je Anfrage, künftig {{blank:nachher}}. Das spart {{blank:gespart}} Token je Anfrage.',
            blanks: [
              {
                id: 'vorher',
                accepted: ['18.000', '18000'],
                description: 'die Token mit 30 Seiten',
                wrongHint: 'Rechne 30 mal 600.',
              },
              {
                id: 'nachher',
                accepted: ['3.000', '3000'],
                description: 'die Token mit 5 Seiten',
                wrongHint: 'Rechne 5 mal 600.',
              },
              {
                id: 'gespart',
                accepted: ['15.000', '15000'],
                description: 'die gesparten Token',
                wrongHint: 'Ziehe die neue Zahl von der alten ab.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Seiten mal Token je Seite.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['mitte-des-kontexts', 'kontextbudget'],
        },
        {
          slug: 'ft-bild-herkunft',
          type: 'CLASSIFICATION',
          title: 'Woher kommt das Bild?',
          prompt: 'Ordne jede Eingabe zu.',
          payload: {
            kind: 'classification',
            instruction:
              'Kann jemand Fremdes die Eingabe gestalten, oder stammt sie aus einer eigenen, geprüften Quelle?',
            categories: [
              { id: 'fremd', label: 'Fremde können sie gestalten' },
              { id: 'eigen', label: 'Stammt aus einer eigenen, geprüften Quelle' },
            ],
            items: [
              {
                id: 'mail-foto',
                text: 'Ein Foto, das eine Kundin per Mail schickt.',
                correctCategoryId: 'fremd',
                feedback: 'Wer das Foto schickt, bestimmt auch, was darauf steht.',
              },
              {
                id: 'webseite',
                text: 'Ein Bildschirmfoto einer fremden Webseite.',
                correctCategoryId: 'fremd',
                feedback: 'Die Webseite kann Text enthalten, den kaum jemand bemerkt.',
              },
              {
                id: 'sprachnachricht',
                text: 'Eine Sprachnachricht von einer unbekannten Nummer.',
                correctCategoryId: 'fremd',
                feedback: 'Auch gesprochene Sätze können Anweisungen an den Assistenten enthalten.',
              },
              {
                id: 'handbuch',
                text: 'Ein Schaubild aus dem eigenen, geprüften Handbuch.',
                correctCategoryId: 'eigen',
                feedback: 'Das Handbuch pflegt ihr selbst. Fremde können es nicht ändern.',
              },
              {
                id: 'pruefkamera',
                text: 'Ein Foto, das die eigene Prüfkamera an der Linie aufnimmt.',
                correctCategoryId: 'eigen',
                feedback:
                  'Die Kamera gehört zum Betrieb, und niemand von außen gestaltet ihr Bild.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer kann bestimmen, was auf dem Bild oder in der Aufnahme zu sehen und zu hören ist?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['bilder-als-einfallstor'],
        },
        {
          slug: 'ft-werkstatt-fotos',
          type: 'TRANSFER',
          title: 'Fotos von Schäden',
          prompt: 'Wie richtest du es ein?',
          transferContext: 'Dieselbe Vorsicht bei Bildern, jetzt mit Fotos von Kundschaft.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Autowerkstatt will, dass Kundschaft Fotos von Schäden hochlädt. Ein Assistent soll daraus einen Kostenvoranschlag erstellen und direkt per Mail verschicken.',
            options: [
              {
                id: 'entwurf',
                text: 'Das Modell erstellt aus dem Foto einen Entwurf. Eine Fachkraft prüft ihn und schickt ihn ab. Selbst senden darf das Modell nicht.',
                quality: 'optimal',
                feedback:
                  'Richtig. Das Modell hilft beim Erfassen, die Fachkraft prüft. Ein untergeschobener Auftrag im Bild kann nichts verschicken.',
              },
              {
                id: 'allein',
                text: 'Das Modell erstellt und verschickt den Voranschlag allein, das spart Zeit.',
                quality: 'problematic',
                feedback:
                  'Fotos können täuschen oder versteckten Text enthalten. Ein falscher Voranschlag ginge ungeprüft an die Kundschaft.',
              },
              {
                id: 'keine-fotos',
                text: 'Auf Fotos ganz verzichten.',
                quality: 'acceptable',
                feedback:
                  'Das vermeidet die Risiken, verschenkt aber die Hilfe beim Erfassen. Mit Prüfung durch eine Fachkraft geht beides.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was darf das Modell selbst tun, und wer schaut vorher drauf?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['multimodales-modell', 'bilder-als-einfallstor'],
        },
      ],
    },
  ],
};
