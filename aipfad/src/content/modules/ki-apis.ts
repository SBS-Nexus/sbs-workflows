import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 7: KI-APIs & SDKs. Anfrage und Verlauf, Stoppgründe, Token und
 * Kosten, Streaming, SDKs und Modellversionen.
 *
 * Baut auf „HTTP & APIs“ auf und steht vor dem Tool Calling. Das Modul kommt
 * ohne Terminal und ohne Konto bei einem Anbieter aus und gehört deshalb auch
 * in den Pfad für Product- und Business-Rollen (src/domain/path/lernziel.ts).
 *
 * Alle Beispiele nutzen eine erfundene API unter dem reservierten Namen
 * api.sprachmodell.example mit erfundenen Modellen und Preisen. Aussagen über
 * das Verhalten echter Anbieter stehen nur dort, wo mindestens zwei
 * Anbieterdokumentationen sie tragen oder die Aussage als „je nach Anbieter“
 * gekennzeichnet ist; Fundstellen: docs/QUELLEN.md (Stufe 7).
 */
export const kiApisModule: ModuleDraft = {
  slug: 'ki-apis-und-sdks',
  title: 'KI-APIs & SDKs',
  summary:
    'Wie Programme Sprachmodelle ansprechen: Verlauf mitschicken, Stoppgrund prüfen, Kosten rechnen, Antworten streamen und Modelle sicher wechseln.',
  rationale:
    'Zwischen einem guten Prompt und einer verlässlichen Anwendung liegt die API. Wer weiß, was eine Anfrage enthält, warum eine Antwort endet und was sie kostet, erkennt abgeschnittene Texte, teure Verläufe und riskante Modellwechsel, bevor Kundinnen und Kunden sie bemerken.',
  prerequisiteModuleSlugs: ['llm-grundlagen', 'http-und-apis'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'anfrage-an-ein-sprachmodell',
      title: 'Eine Anfrage an ein Sprachmodell',
      learningObjectives: [
        'Du kannst erklären, welche Angaben eine Anfrage an ein Sprachmodell braucht.',
        'Du kannst die Nachrichten für eine Rückfrage so zusammenstellen, dass das Modell den Zusammenhang kennt.',
      ],
      everydayProblem:
        'Im Chatfenster tippst du eine Frage, und das Modell scheint sich an alles zu erinnern. Jetzt soll euer eigenes Programm dasselbe können. Es schickt die Frage ab, bekommt eine gute Antwort, und bei der Rückfrage weiß das Modell plötzlich nicht mehr, worum es ging.',
      mentalModel:
        'Stell dir eine Expertin vor, die jeden Brief beantwortet und danach alles vergisst. Wer eine Rückfrage hat, legt deshalb den bisherigen Briefwechsel bei. Genauso arbeitet eine KI-API: Jede Anfrage nennt das Modell, die Nachrichten in der richtigen Reihenfolge und eine Obergrenze für die Länge der Antwort. Das Chatfenster legt den Verlauf nur unsichtbar für dich bei.',
      workedExample: {
        summary:
          'Ein Handwerksbetrieb lässt Terminfragen beantworten. Das Programm schickt POST an https://api.sprachmodell.example/v1/antworten, und im Body steht JSON.',
        annotations: [
          {
            step: 1,
            text: '"model": "modell-klein-2026-05" legt fest, welches Modell antwortet.',
          },
          {
            step: 2,
            text: '"max_tokens": 300 ist die Obergrenze für die Antwort. Sie ist kein Ziel: Eine kurze Antwort bleibt kurz.',
          },
          {
            step: 3,
            text: '"messages" enthält zuerst die Systemnachricht mit den Regeln des Betriebs, danach die Frage mit der Rolle user.',
          },
          {
            step: 4,
            text: 'Die Antwort kommt mit 200 zurück. Neben dem Text enthält sie den Stoppgrund und den Verbrauch in Token.',
          },
          {
            step: 5,
            text: 'Für die Rückfrage hängt das Programm die Antwort mit der Rolle assistant und die neue Frage mit der Rolle user an und schickt alles noch einmal.',
          },
        ],
        outcome:
          'Mit dem Verlauf versteht das Modell „Geht das auch am Freitag?“. Ohne ihn sieht es nur diesen einen Satz.',
      },
      reflectionPrompts: [
        'Welche Angaben aus eurem Alltag müsste ein Programm mitschicken, damit ein Modell eine typische Rückfrage versteht?',
        'Welche Daten würdest du nicht mitschicken, obwohl sie im Verlauf stehen?',
      ],
      commonMistakes: [
        {
          mistake: 'Nur die neue Frage schicken und erwarten, dass das Modell den Rest noch weiß.',
          why: 'Das Modell verarbeitet, was in der Anfrage steht. Das Gedächtnis im Chatfenster entsteht, weil das Programm den Verlauf jedes Mal mitschickt oder der Anbieter ihn anfügt.',
          fix: 'Den nötigen Verlauf mitschicken: eigene Fragen und die Antworten des Modells, in der ursprünglichen Reihenfolge.',
        },
        {
          mistake: 'Feldnamen eines Anbieters ungeprüft auf einen anderen übertragen.',
          why: 'Der Grundaufbau ähnelt sich, die Einzelheiten nicht. Systemanweisungen stehen je nach Anbieter in einer eigenen Nachricht oder in einem eigenen Feld.',
          fix: 'Vor dem ersten Aufruf die aktuelle Dokumentation des Anbieters lesen und ein kleines Beispiel ausprobieren.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['ki-api-anfrage', 'gespraechsverlauf-mitschicken'],
      supportingConceptSlugs: ['nachrichtenrollen', 'http-header-und-body'],
      prerequisiteConceptSlugs: [
        'nachrichtenrollen',
        'context-window',
        'http-anfrage-und-antwort',
        'http-header-und-body',
        'json-aufbau',
      ],
      exercises: [
        {
          slug: 'ki-anfrage-angaben-zuordnen',
          type: 'CLASSIFICATION',
          title: 'Wozu dient welche Angabe?',
          prompt: 'Ordne jeder Angabe aus der Anfrage ihre Aufgabe zu.',
          payload: {
            kind: 'classification',
            instruction: 'Wähle für jede Angabe die passende Aufgabe.',
            categories: [
              { id: 'wer', label: 'Wer fragt', description: 'Nachweis gegenüber dem Anbieter' },
              { id: 'womit', label: 'Womit', description: 'welches Modell antwortet' },
              { id: 'was', label: 'Was', description: 'Inhalt für das Modell' },
              { id: 'wieviel', label: 'Wie viel', description: 'Grenze für die Länge' },
            ],
            items: [
              {
                id: 'nachrichten',
                text: '"messages": [ … ]',
                correctCategoryId: 'was',
                feedback: 'Die Nachrichten sind alles, was das Modell über den Fall erfährt.',
              },
              {
                id: 'schluessel',
                text: 'Der API-Schlüssel im Header der Anfrage',
                correctCategoryId: 'wer',
                feedback:
                  'Der Schlüssel weist dein Programm aus. Er gehört in den Header und nie in die Nachrichten.',
              },
              {
                id: 'grenze',
                text: '"max_tokens": 300',
                correctCategoryId: 'wieviel',
                feedback: 'Spätestens bei dieser Zahl hört das Modell auf, auch mitten im Satz.',
              },
              {
                id: 'modell',
                text: '"model": "modell-klein-2026-05"',
                correctCategoryId: 'womit',
                feedback: 'Diese Kennung entscheidet über Können, Tempo und Preis.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Angabe würde dem Modell selbst beim Beantworten helfen, und welche braucht nur der Anbieter?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Jede Aufgabe kommt genau einmal vor. Beginne mit der Angabe, die im Header steht.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['ki-api-anfrage'],
        },
        {
          slug: 'verlauf-fuer-rueckfrage',
          type: 'ORDERING',
          title: 'Den Verlauf zusammenstellen',
          prompt:
            'Ein Kunde hat nach einem Termin gefragt, eine Antwort bekommen und fragt nun nach. In welcher Reihenfolge stehen die Nachrichten in der zweiten Anfrage?',
          payload: {
            kind: 'ordering',
            instruction: 'Bringe die Nachrichten in die richtige Reihenfolge.',
            items: [
              { id: 'antwort', text: 'assistant: „Ja, am Donnerstag um 10 Uhr.“' },
              { id: 'rueckfrage', text: 'user: „Geht das auch am Freitag?“' },
              { id: 'regeln', text: 'system: „Antworte kurz und nenne nur freie Termine.“' },
              { id: 'frage', text: 'user: „Habt ihr einen Termin für eine Heizungswartung?“' },
            ],
            correctOrder: ['regeln', 'frage', 'antwort', 'rueckfrage'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Lies die Nachrichten wie ein Gesprächsprotokoll. Was kam zuerst, was zuletzt?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Die Regeln stehen ganz vorn, dann wechseln sich user und assistant ab.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['gespraechsverlauf-mitschicken'],
        },
        {
          slug: 'nachricht-ergaenzen',
          type: 'FILL_IN',
          title: 'Rollen ergänzen',
          prompt:
            'Das Programm bereitet die zweite Anfrage vor. Ergänze die Rollen, damit das Modell erkennt, wer was gesagt hat.',
          payload: {
            kind: 'fillIn',
            template:
              '{ "role": "{{blank:modell}}", "content": "Der Filter kostet 24 Euro." }, { "role": "{{blank:mensch}}", "content": "Und mit Einbau?" }',
            blanks: [
              {
                id: 'modell',
                accepted: ['assistant'],
                description: 'Rolle der früheren Antwort',
                wrongHint:
                  'Diesen Satz hat das Modell in der ersten Antwort geschrieben. Seine Rolle heißt assistant.',
              },
              {
                id: 'mensch',
                accepted: ['user'],
                description: 'Rolle der neuen Frage',
                wrongHint: 'Die Rückfrage kommt von der Person am Chat. Ihre Rolle heißt user.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer hat den Preis genannt, und wer fragt nach dem Einbau?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['ki-api-anfrage', 'gespraechsverlauf-mitschicken'],
        },
        {
          slug: 'verlauf-beim-anbieter',
          type: 'TRANSFER',
          title: 'Der Anbieter merkt sich den Verlauf',
          prompt: 'Wie gehst du mit dem Vorschlag um?',
          transferContext:
            'Derselbe Grundsatz, jetzt bei einer API, die den Verlauf auf ihrer Seite speichern kann.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Euer Anbieter kann den Gesprächsverlauf speichern. Das Programm schickt dann nur noch die neue Nachricht und eine Kennung. Ein Kollege schlägt vor, sofort umzustellen: „Dann zahlen wir nur noch die neue Nachricht, und sonst ändert sich nichts.“',
            options: [
              {
                id: 'nachlesen',
                text: 'Erst in der Dokumentation nachsehen, wie der Verlauf berechnet und wie lange er gespeichert wird, und dann entscheiden.',
                quality: 'optimal',
                feedback:
                  'Richtig. Der Code wird einfacher, aber Kosten und Speicherdauer musst du kennen, bevor Kundengespräche dort liegen.',
              },
              {
                id: 'sofort',
                text: 'Sofort umstellen. Weniger zu schicken ist immer günstiger.',
                quality: 'problematic',
                feedback:
                  'Das Modell verarbeitet den ganzen Verlauf auch dann bei jeder Frage, und er zählt üblicherweise weiter als Eingabe. Außerdem liegen die Gespräche jetzt beim Anbieter.',
              },
              {
                id: 'selbst',
                text: 'Beim Alten bleiben und den Verlauf selbst mitschicken.',
                quality: 'acceptable',
                feedback:
                  'Das ist sicher und gut überschaubar. Du verzichtest nur auf eine Vereinfachung, ohne sie geprüft zu haben.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was muss das Modell lesen, damit es die Rückfrage versteht, egal wer den Verlauf aufbewahrt?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['gespraechsverlauf-mitschicken'],
        },
      ],
    },
    {
      slug: 'warum-die-antwort-endet',
      title: 'Warum die Antwort endet',
      learningObjectives: [
        'Du kannst am Stoppgrund erkennen, ob eine Antwort vollständig ist.',
        'Du weißt, was dein Programm bei einer abgeschnittenen oder abgelehnten Antwort tun soll.',
      ],
      everydayProblem:
        'Ein Programm fasst Besprechungen zusammen. Wochenlang läuft alles, dann fehlt in einer Zusammenfassung der letzte Beschluss. Das Programm hat keinen Fehler gemeldet, der Server antwortete jedes Mal mit 200. Der Text hörte einfach mitten im Satz auf, und niemand hat es gemerkt.',
      mentalModel:
        'Der Statuscode sagt, ob die Anfrage bearbeitet wurde. Der Stoppgrund sagt, warum das Modell aufgehört hat zu schreiben. Das ist wie bei einer Telefonnotiz: Dass sie angekommen ist, heißt noch nicht, dass sie zu Ende geschrieben wurde. Lies deshalb erst den Status, dann den Stoppgrund und erst danach den Text.',
      workedExample: {
        summary:
          'Vier Antworten der erfundenen API. Alle kommen mit 200 OK, aber nur eine lässt sich ohne Weiteres verwenden.',
        annotations: [
          {
            step: 1,
            text: '"stop_reason": "end". Das Modell war fertig. Das Programm prüft den Inhalt und verwendet ihn.',
          },
          {
            step: 2,
            text: '"stop_reason": "max_tokens". Die Obergrenze war erreicht, der Text ist abgeschnitten. Das Programm erhöht die Grenze oder teilt die Aufgabe.',
          },
          {
            step: 3,
            text: '"stop_reason": "tool_use". Das Modell bittet um einen Werkzeugaufruf. Das Programm entscheidet, ob es ihn ausführt, und schickt das Ergebnis zurück.',
          },
          {
            step: 4,
            text: '"stop_reason": "refusal". Das Modell hat abgelehnt. Das Programm sagt das der Person, statt einen leeren Text anzuzeigen.',
          },
        ],
        outcome:
          'Die Namen hier gehören zur erfundenen API. Echte Anbieter nennen das Feld zum Beispiel stop_reason oder finish_reason und haben eigene Werte. Die vier Fälle findest du überall wieder.',
      },
      reflectionPrompts: [
        'Wo in eurem Betrieb würde eine abgeschnittene Zusammenfassung erst spät auffallen?',
        'Was sollte eine Anwendung anzeigen, wenn das Modell eine Antwort ablehnt?',
      ],
      commonMistakes: [
        {
          mistake: 'Eine Antwort verwenden, sobald der Statuscode 200 lautet.',
          why: '200 bestätigt nur, dass die Anfrage bearbeitet wurde. Auch abgeschnittene und abgelehnte Antworten kommen so an.',
          fix: 'Den Stoppgrund bei jeder Antwort prüfen und jeden unbekannten Wert wie einen Fehler behandeln.',
        },
        {
          mistake: 'Die Obergrenze knapp setzen, um Geld zu sparen.',
          why: 'Berechnet wird, was das Modell tatsächlich schreibt. Eine zu kleine Grenze schneidet nur ab, und du bezahlst den unbrauchbaren Teil mit. Modelle, die vor der Antwort nachdenken, können die Grenze schon dabei aufbrauchen.',
          fix: 'Die Grenze großzügig wählen und kürzere Antworten im Prompt verlangen.',
        },
      ],
      estimatedMinutes: 9,
      primaryConceptSlugs: ['stoppgrund'],
      supportingConceptSlugs: ['ki-api-anfrage', 'http-statuscodes'],
      prerequisiteConceptSlugs: ['ki-api-anfrage', 'http-statuscodes', 'json-aufbau'],
      exercises: [
        {
          slug: 'stoppgrund-deuten',
          type: 'CLASSIFICATION',
          title: 'Was tut das Programm als Nächstes?',
          prompt:
            'Dein Programm bekommt diese Stoppgründe von der erfundenen API. Ordne jedem den nächsten Schritt zu.',
          payload: {
            kind: 'classification',
            instruction: 'Wähle für jeden Stoppgrund den passenden nächsten Schritt.',
            categories: [
              { id: 'weiter', label: 'Inhalt prüfen und verwenden' },
              { id: 'grenze', label: 'Grenze erhöhen oder Aufgabe teilen' },
              { id: 'werkzeug', label: 'Aufruf prüfen und Ergebnis zurückschicken' },
              { id: 'sagen', label: 'Der Person sagen, dass es keine Antwort gibt' },
            ],
            items: [
              {
                id: 'refusal',
                text: '"stop_reason": "refusal"',
                correctCategoryId: 'sagen',
                feedback:
                  'Das Modell hat abgelehnt. Dieselbe Anfrage noch einmal zu schicken, hilft in der Regel nicht.',
              },
              {
                id: 'end',
                text: '"stop_reason": "end"',
                correctCategoryId: 'weiter',
                feedback:
                  'Das Modell war fertig. Vollständig heißt aber noch nicht richtig, der Inhalt will weiter geprüft sein.',
              },
              {
                id: 'tool',
                text: '"stop_reason": "tool_use"',
                correctCategoryId: 'werkzeug',
                feedback:
                  'Das Modell schlägt einen Aufruf vor. Ob er ausgeführt wird, entscheidet dein Programm.',
              },
              {
                id: 'max',
                text: '"stop_reason": "max_tokens"',
                correctCategoryId: 'grenze',
                feedback: 'Die Antwort ist abgeschnitten. Mehr Platz oder weniger Aufgabe hilft.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Bei welchem der vier Werte hat das Modell wirklich zu Ende geschrieben?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'tool heißt Werkzeug, refusal heißt Ablehnung, max steht für die Obergrenze.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['stoppgrund'],
        },
        {
          slug: 'antwort-in-reihenfolge-pruefen',
          type: 'ORDERING',
          title: 'Erst prüfen, dann verwenden',
          prompt:
            'Dein Programm erwartet vom Modell eine Liste als JSON. In welcher Reihenfolge prüft es die Antwort?',
          payload: {
            kind: 'ordering',
            instruction: 'Bringe die Prüfschritte in eine sinnvolle Reihenfolge.',
            items: [
              { id: 'json', text: 'Den Text als JSON einlesen.' },
              { id: 'status', text: 'Den Statuscode prüfen: Ist überhaupt eine Antwort da?' },
              { id: 'felder', text: 'Prüfen, ob alle erwarteten Felder vorhanden sind.' },
              { id: 'grund', text: 'Den Stoppgrund prüfen: Ist die Antwort vollständig?' },
              { id: 'nutzen', text: 'Die Liste in der Anwendung speichern.' },
            ],
            correctOrder: ['status', 'grund', 'json', 'felder', 'nutzen'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Prüfung erspart dir die nächste, wenn sie fehlschlägt?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Von außen nach innen: erst HTTP, dann das Ende der Antwort, dann ihr Inhalt.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['stoppgrund'],
        },
        {
          slug: 'zweihundert-und-halber-satz',
          type: 'SINGLE_CHOICE',
          title: '200 OK und ein halber Satz',
          prompt:
            'Eine Zusammenfassung endet mit „Außerdem wurde beschlossen, dass“. Dein Programm hat dazu nur „200 OK“ vermerkt. Was siehst du dir als Erstes an?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'stoppgrund',
                text: 'Den Stoppgrund und die Obergrenze in der Anfrage.',
                feedback:
                  'Richtig. Vermutlich steht dort, dass die Obergrenze erreicht war. Dann braucht die Antwort mehr Platz.',
              },
              {
                id: 'verbindung',
                text: 'Die Internetverbindung. Vermutlich ging der Rest unterwegs verloren.',
                feedback:
                  'Bei einer vollständig empfangenen Antwort mit 200 fehlt unterwegs nichts. Das Modell hat selbst hier aufgehört.',
              },
              {
                id: 'prompt',
                text: 'Den Prompt. Das Modell hat die Aufgabe offenbar falsch verstanden.',
                feedback:
                  'Missverständnisse führen zu anderen Inhalten. Ein Abbruch mitten im Satz hat eine andere Ursache.',
              },
              {
                id: 'wiederholen',
                text: 'Nichts, ich schicke dieselbe Anfrage einfach noch einmal.',
                feedback:
                  'Mit derselben Grenze endet auch der nächste Versuch zu früh, und du bezahlst beide.',
              },
            ],
            correctOptionId: 'stoppgrund',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was sagt 200 aus, und was sagt es nicht aus?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['stoppgrund', 'ki-api-anfrage'],
        },
        {
          slug: 'json-ohne-ende',
          type: 'TRANSFER',
          title: 'Das JSON ohne Ende',
          prompt: 'Welche Änderung schlägst du vor?',
          transferContext:
            'Derselbe Stoppgrund, jetzt bei einer Ausgabe, die ein Programm weiterverarbeitet.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Programm lässt Rechnungen auslesen und erwartet die Positionen als JSON-Liste. Bei kurzen Rechnungen klappt alles. Bei Rechnungen mit mehr als 40 Positionen scheitert das Einlesen, weil am Ende Klammern fehlen. Der Stoppgrund lautet dort jedes Mal max_tokens.',
            options: [
              {
                id: 'klammern',
                text: 'Die fehlenden Klammern automatisch ergänzen, dann lässt sich das JSON einlesen.',
                quality: 'problematic',
                feedback:
                  'Das JSON wäre danach gültig, aber die letzten Positionen fehlen, ohne dass es jemand merkt. Genau das ist bei Rechnungen teuer.',
              },
              {
                id: 'grenze-und-pruefung',
                text: 'Die Obergrenze an die längsten Rechnungen anpassen und das JSON nur einlesen, wenn der Stoppgrund eine vollständige Antwort meldet.',
                quality: 'optimal',
                feedback:
                  'Richtig. Die Ursache ist behoben, und falls es doch einmal nicht reicht, fällt es sofort auf.',
              },
              {
                id: 'aufteilen',
                text: 'Jede Rechnung in zwei Hälften auslesen lassen und die Listen zusammenfügen.',
                quality: 'acceptable',
                feedback:
                  'Das schafft Platz und kann bei sehr langen Rechnungen nötig sein. Ohne Prüfung des Stoppgrunds fällt die nächste zu lange Hälfte aber wieder nicht auf.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Fehlen hier nur Klammern oder auch Positionen?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['stoppgrund'],
        },
      ],
    },
    {
      slug: 'token-kosten-grenzen',
      title: 'Token, Kosten und Grenzen',
      learningObjectives: [
        'Du kannst die Kosten einer Anfrage aus Eingabe, Ausgabe und Preisliste berechnen.',
        'Du erkennst, welche Teile einer Anfrage sie teuer machen und welche sich einsparen lassen.',
      ],
      everydayProblem:
        'Der Test mit zwanzig Anfragen kostete ein paar Cent. Nach dem Start kommt die erste Monatsrechnung, und sie ist fünfzehnmal so hoch wie geschätzt. Niemand hat mehr Fragen gestellt als geplant. Nur die Gespräche wurden länger, und zu jeder Frage ging ein ganzes Handbuch mit.',
      mentalModel:
        'Eine KI-API rechnet wie ein Taxameter mit zwei Zählern: einer für alles, was das Modell liest, und einer für alles, was es schreibt. Gezählt wird in Token. Der Lesezähler beginnt bei jeder Anfrage von vorn und liest alles Mitgeschickte neu: Regeln, Dokumente und den gesamten Verlauf. Lange Gespräche werden deshalb mit jeder Frage teurer.',
      workedExample: {
        summary:
          'Beispielpreise der erfundenen API: 2 € je Million Token Eingabe und 10 € je Million Token Ausgabe. Ein Chat beantwortet 1.000 Fragen im Monat.',
        annotations: [
          {
            step: 1,
            text: 'Jede Anfrage enthält das ganze Handbuch mit 24.000 Token und die Frage mit 100 Token. Jede Antwort ist 300 Token lang.',
          },
          {
            step: 2,
            text: 'Eingabe: 1.000 × 24.100 Token = 24,1 Millionen Token, mal 2 € ergibt 48,20 €.',
          },
          {
            step: 3,
            text: 'Ausgabe: 1.000 × 300 Token = 0,3 Millionen Token, mal 10 € ergibt 3,00 €.',
          },
          {
            step: 4,
            text: 'Schickt das Programm nur den passenden Abschnitt mit 600 Token mit, sinkt die Eingabe auf 0,7 Millionen Token, also 1,40 €.',
          },
        ],
        outcome:
          'Aus 51,20 € werden 4,40 €, bei gleichen Antworten. Die Antwort selbst nennt dir im Feld usage den tatsächlichen Verbrauch. Rechne mit diesen Zahlen und den aktuellen Preisen deines Anbieters.',
      },
      reflectionPrompts: [
        'Welche Texte würde euer Programm bei jeder Anfrage mitschicken, und wie viel davon braucht die einzelne Frage wirklich?',
        'Ab welchem Betrag im Monat möchtest du gewarnt werden, und wer bekommt diese Warnung?',
      ],
      commonMistakes: [
        {
          mistake: 'Nur die Länge der neuen Frage schätzen.',
          why: 'Verlauf, Regeln und Dokumente zählen bei jeder Anfrage mit. Sie machen oft den größten Teil aus.',
          fix: 'Den Verbrauch aus der Antwort ablesen und mit echten Gesprächen rechnen, nicht mit der ersten Frage.',
        },
        {
          mistake:
            'Das heutige Datum oder eine laufende Nummer ganz an den Anfang jeder Anfrage setzen.',
          why: 'Viele Anbieter berechnen weniger, wenn Anfragen mit demselben langen Text beginnen. Ändert sich das erste Wort, gilt der ganze Rest als neu.',
          fix: 'Gleichbleibendes nach vorn, Wechselndes ans Ende. In der Dokumentation nachlesen, ab welcher Länge und für wie lange der Zwischenspeicher greift.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['token-abrechnung', 'prompt-zwischenspeicher'],
      supportingConceptSlugs: ['token', 'ratenbegrenzung'],
      prerequisiteConceptSlugs: ['token', 'gespraechsverlauf-mitschicken', 'ratenbegrenzung'],
      exercises: [
        {
          slug: 'reihenfolge-fuer-zwischenspeicher',
          type: 'ORDERING',
          title: 'Gleiches nach vorn',
          prompt:
            'Ein Chat beantwortet Fragen zu einem Handbuch. Der Anbieter berechnet weniger, wenn Anfragen gleich beginnen. In welcher Reihenfolge stellst du die Teile zusammen?',
          payload: {
            kind: 'ordering',
            instruction: 'Ordne vom gleichbleibenden Anfang bis zum wechselnden Ende.',
            items: [
              { id: 'frage', text: 'Die neue Frage mit dem heutigen Datum' },
              { id: 'verlauf', text: 'Der bisherige Verlauf dieses Gesprächs' },
              { id: 'regeln', text: 'Regeln und Handbuch, für alle Gespräche gleich' },
              { id: 'kunde', text: 'Angaben zum Vertrag dieser Kundin' },
            ],
            correctOrder: ['regeln', 'kunde', 'verlauf', 'frage'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welcher Teil ist bei allen Gesprächen gleich, welcher nur innerhalb eines Gesprächs, welcher nie?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Vorn steht, was für alle gilt, dann die Kundin, dann ihr Gespräch, dann die neue Frage.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['prompt-zwischenspeicher'],
        },
        {
          slug: 'kosten-fuer-tausend-anfragen',
          type: 'FILL_IN',
          title: 'Was kosten tausend Anfragen?',
          prompt:
            'Beispielpreise: 2 € je Million Token Eingabe, 10 € je Million Token Ausgabe. Jede Anfrage hat 3.000 Token Eingabe und 500 Token Ausgabe. Rechne für 1.000 Anfragen.',
          payload: {
            kind: 'fillIn',
            template:
              'Eingabe: 3 Millionen Token kosten {{blank:eingabe}} €. Ausgabe: 0,5 Millionen Token kosten {{blank:ausgabe}} €.',
            blanks: [
              {
                id: 'eingabe',
                accepted: ['6', '6,00', '6.00', '6 €'],
                description: 'Kosten der Eingabe in Euro',
                wrongHint: 'Drei Millionen Token zu je 2 € pro Million: 3 × 2.',
              },
              {
                id: 'ausgabe',
                accepted: ['5', '5,00', '5.00', '5 €'],
                description: 'Kosten der Ausgabe in Euro',
                wrongHint: 'Eine halbe Million Token zu 10 € pro Million: 0,5 × 10.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Rechne beide Zähler getrennt: Menge in Millionen mal Preis je Million.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['token-abrechnung'],
        },
        {
          slug: 'kosten-wirksam-senken',
          type: 'MULTIPLE_CHOICE',
          title: 'Was senkt die Kosten wirklich?',
          prompt:
            'Ein Chat ist zu teuer. Die Antworten sind rund 300 Token lang, die Obergrenze liegt bei 4.000. Jede Anfrage enthält ein ganzes Handbuch und den vollen Verlauf. Welche Maßnahmen senken die Kosten?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'abschnitt',
                text: 'Statt des ganzen Handbuchs nur den passenden Abschnitt mitschicken',
                feedback: 'Richtig. Das Handbuch ist hier der größte Teil der Eingabe.',
              },
              {
                id: 'grenze',
                text: 'Die Obergrenze von 4.000 auf 2.000 Token senken',
                feedback:
                  'Berechnet werden die 300 Token, die das Modell schreibt. Die Obergrenze ändert daran nichts.',
              },
              {
                id: 'verlauf',
                text: 'Ältere Teile langer Gespräche zu einer kurzen Zusammenfassung verdichten',
                feedback:
                  'Richtig. Der Verlauf zählt bei jeder Frage neu. Prüfe nur, dass nichts Wichtiges verloren geht.',
              },
              {
                id: 'schluessel',
                text: 'Die Anfragen auf zwei API-Schlüssel verteilen',
                feedback:
                  'Die Token bleiben dieselben, und beide Schlüssel laufen auf dieselbe Rechnung.',
              },
              {
                id: 'kleiner',
                text: 'Mit eigenen Beispielen prüfen, ob ein kleineres Modell genügt',
                feedback:
                  'Richtig. Kleinere Modelle kosten je Token weniger. Ob die Qualität reicht, zeigt erst der Vergleich.',
              },
            ],
            correctOptionIds: ['abschnitt', 'verlauf', 'kleiner'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Frag dich bei jeder Maßnahme: Liest oder schreibt das Modell danach weniger, oder kostet ein Token weniger?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['token-abrechnung'],
        },
        {
          slug: 'grenze-trotz-weniger-anfragen',
          type: 'TRANSFER',
          title: '429 trotz weniger Anfragen',
          prompt:
            'Euer Konto erlaubt 60 Anfragen und 200.000 Token Eingabe je Minute. Ein Nachtlauf schickt 10 Anfragen je Minute mit jeweils 40.000 Token. Der Server antwortet mit 429. Woran liegt es?',
          transferContext:
            'Die Ratenbegrenzung aus dem HTTP-Modul, jetzt mit einer zweiten Grenze für Token.',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'anfragen',
                text: 'Es sind zu viele Anfragen je Minute.',
                feedback: 'Zehn von sechzig erlaubten Anfragen sind unkritisch. Rechne die Token.',
              },
              {
                id: 'schluessel',
                text: 'Der API-Schlüssel ist ungültig.',
                feedback: 'Dann käme 401. Bei 429 hat der Server den Schlüssel erkannt.',
              },
              {
                id: 'tokengrenze',
                text: 'Der Lauf schickt 400.000 Token je Minute und damit doppelt so viele wie erlaubt.',
                feedback:
                  'Richtig. Es greift, was zuerst erreicht ist. Weniger Text je Anfrage oder längere Abstände helfen.',
              },
              {
                id: 'modell',
                text: 'Das Modell ist mit langen Texten überfordert.',
                feedback:
                  'Ist ein Text zu lang für das Modell, meldet die API einen anderen Fehler. 429 steht für eine erreichte Grenze.',
              },
            ],
            correctOptionId: 'tokengrenze',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Multipliziere Anfragen je Minute mit Token je Anfrage.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['token-abrechnung'],
        },
      ],
    },
    {
      slug: 'antworten-im-strom',
      title: 'Antworten im Strom',
      learningObjectives: [
        'Du kannst entscheiden, wann sich Streaming lohnt und wann das Programm besser auf die ganze Antwort wartet.',
        'Du weißt, warum ein Programm erst nach dem Abschluss mit einer gestreamten Antwort weiterarbeiten darf.',
      ],
      everydayProblem:
        'Der neue Assistent schreibt gute Antworten, aber nach dem Absenden passiert zwanzig Sekunden lang nichts. Die ersten Testerinnen laden die Seite neu, weil sie glauben, sie sei abgestürzt. Im Chatfenster des Anbieters erscheint der Text dagegen sofort, Wort für Wort.',
      mentalModel:
        'Ohne Streaming bekommst du einen fertigen Brief. Mit Streaming schaust du beim Schreiben zu: Der erste Satz ist früher da, fertig ist der Brief dadurch aber nicht früher. Und solange geschrieben wird, kann der Stift noch abbrechen. Erst das Abschlusszeichen mit dem Stoppgrund sagt dir, dass der Text vollständig ist.',
      workedExample: {
        summary:
          'Das Programm schickt dieselbe Anfrage wie sonst und ergänzt "stream": true. Die Antwort kommt als Folge kleiner Ereignisse über eine offene Verbindung.',
        annotations: [
          {
            step: 1,
            text: 'Der Server antwortet mit 200 und kündigt Ereignisse an (Content-Type: text/event-stream). Vom Text ist noch nichts da.',
          },
          {
            step: 2,
            text: 'Ereignis „text“ mit „Guten Tag, “, dann „text“ mit „der Termin “. Das Programm hängt die Stücke aneinander und zeigt sie an.',
          },
          {
            step: 3,
            text: 'Ereignis „abschluss“ mit Stoppgrund und Verbrauch. Erst jetzt speichert das Programm die Antwort.',
          },
          {
            step: 4,
            text: 'Kommt stattdessen „fehler“ oder reißt die Verbindung ab, kennzeichnet das Programm den Text als unvollständig und bietet einen neuen Versuch an.',
          },
        ],
        outcome:
          'Die Wartezeit fühlt sich kürzer an, obwohl das Modell gleich lange schreibt. Dafür muss das Programm mit halben Antworten umgehen können. Die Namen der Ereignisse unterscheiden sich je Anbieter.',
      },
      reflectionPrompts: [
        'Wo in einer Anwendung, die du kennst, wartest du auf Text, und würde dir der Anfang schon helfen?',
        'Welche Antworten dürfte man bei euch erst nach einer Prüfung zeigen?',
      ],
      commonMistakes: [
        {
          mistake: 'Nach dem Statuscode 200 keinen Fehler mehr erwarten.',
          why: 'Der Statuscode wird gesendet, bevor der Text entsteht. Eine Überlastung oder ein Abbruch kann danach noch als Ereignis im Strom kommen.',
          fix: 'Auf Fehlerereignisse und abgerissene Verbindungen reagieren und Teilantworten sichtbar kennzeichnen.',
        },
        {
          mistake: 'JSON auswerten, während es noch eintrifft.',
          why: 'Ein halbes JSON ist kein gültiges JSON, und spätere Felder können die Bedeutung ändern.',
          fix: 'Die Stücke sammeln und erst nach dem Abschluss einlesen. Für Ausgaben, die nur ein Programm liest, oft ganz auf Streaming verzichten.',
        },
      ],
      estimatedMinutes: 9,
      primaryConceptSlugs: ['streaming-antworten'],
      supportingConceptSlugs: ['stoppgrund', 'json-aufbau'],
      prerequisiteConceptSlugs: ['stoppgrund', 'ki-api-anfrage', 'json-aufbau'],
      exercises: [
        {
          slug: 'streamen-oder-warten',
          type: 'CLASSIFICATION',
          title: 'Streamen oder warten?',
          prompt: 'Entscheide für jeden Fall, was besser passt.',
          payload: {
            kind: 'classification',
            instruction: 'Wähle für jeden Fall eine der beiden Möglichkeiten.',
            categories: [
              { id: 'strom', label: 'Streamen', description: 'ein Mensch liest mit' },
              { id: 'warten', label: 'Ganze Antwort abwarten', description: 'ein Programm liest' },
            ],
            items: [
              {
                id: 'nachtlauf',
                text: 'Nachts werden 500 Rechnungen ausgelesen und als JSON gespeichert.',
                correctCategoryId: 'warten',
                feedback: 'Niemand schaut zu, und das JSON ist erst vollständig brauchbar.',
              },
              {
                id: 'chat',
                text: 'Eine Mitarbeiterin fragt im Chat nach einer ausführlichen Erklärung.',
                correctCategoryId: 'strom',
                feedback: 'Sie kann schon lesen, während der Rest entsteht.',
              },
              {
                id: 'weiterleitung',
                text: 'Das Modell nennt eine Abteilung, an die eine E-Mail weitergeleitet wird.',
                correctCategoryId: 'warten',
                feedback: 'Die Antwort ist ein einziges Wort. Streaming bringt hier nichts.',
              },
              {
                id: 'entwurf',
                text: 'Ein Texteditor lässt einen langen Entwurf schreiben, den jemand dabei verfolgt.',
                correctCategoryId: 'strom',
                feedback:
                  'Wer früh sieht, dass der Entwurf in die falsche Richtung geht, kann abbrechen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer liest die Antwort zuerst, ein Mensch oder ein Programm?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Zwei Fälle gehören zu jeder Möglichkeit.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['streaming-antworten'],
        },
        {
          slug: 'ereignisse-im-strom',
          type: 'ORDERING',
          title: 'Was im Strom passiert',
          prompt:
            'Eine gestreamte Antwort trifft ein und wird gespeichert. Was passiert der Reihe nach?',
          payload: {
            kind: 'ordering',
            instruction: 'Bringe die Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'speichern', text: 'Das Programm speichert die vollständige Antwort.' },
              { id: 'stuecke', text: 'Textstücke treffen ein und werden angezeigt.' },
              { id: 'status', text: 'Der Server antwortet mit 200 und hält die Verbindung offen.' },
              { id: 'abschluss', text: 'Das Abschlussereignis nennt Stoppgrund und Verbrauch.' },
              { id: 'anfrage', text: 'Das Programm schickt die Anfrage mit "stream": true.' },
            ],
            correctOrder: ['anfrage', 'status', 'stuecke', 'abschluss', 'speichern'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Woran erkennt das Programm, dass kein Text mehr kommt?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Der Statuscode kommt vor dem ersten Text, gespeichert wird ganz zum Schluss.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['streaming-antworten'],
        },
        {
          slug: 'fehler-nach-zweihundert',
          type: 'SINGLE_CHOICE',
          title: 'Der Fehler nach dem 200',
          prompt:
            'Dein Programm hat 200 erhalten und zeigt schon drei Sätze an. Dann meldet ein Ereignis im Strom, dass der Dienst überlastet ist. Was ist richtig?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'ignorieren',
                text: 'Das Ereignis ignorieren. Der Statuscode war 200, also ist die Antwort gültig.',
                feedback:
                  'Der Statuscode kam vor dem Text. Über das Ende der Antwort sagt er nichts.',
              },
              {
                id: 'kennzeichnen',
                text: 'Den Text als unvollständig kennzeichnen und nach einer Pause einen neuen Versuch anbieten.',
                feedback:
                  'Richtig. Die Person sieht, dass etwas fehlt, und der neue Versuch bekommt etwas Abstand.',
              },
              {
                id: 'zusammensetzen',
                text: 'Dieselbe Anfrage sofort wiederholen und den neuen Text hinten anhängen.',
                feedback:
                  'Der neue Versuch beginnt wieder von vorn. Angehängt stünden die ersten Sätze doppelt da, vielleicht sogar mit anderem Inhalt.',
              },
              {
                id: 'speichern',
                text: 'Die drei Sätze speichern und die Anfrage als erledigt markieren.',
                feedback:
                  'Damit landet eine halbe Antwort in euren Daten, und später erkennt das niemand mehr.',
              },
            ],
            correctOptionId: 'kennzeichnen',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Ist das Abschlussereignis schon angekommen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['streaming-antworten', 'stoppgrund'],
        },
        {
          slug: 'pruefen-vor-dem-zeigen',
          type: 'TRANSFER',
          title: 'Prüfen, bevor es jemand liest',
          prompt: 'Wie soll die Antwort beim Kunden erscheinen?',
          transferContext:
            'Streaming in einer Anwendung, in der jede Antwort vor der Anzeige geprüft werden muss.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Versicherung beantwortet Kundenfragen mit einem Sprachmodell. Eine Prüfung muss verhindern, dass verbindliche Zusagen zu Leistungen erscheinen. Sie braucht dafür den ganzen Text. Das Team möchte die Antworten trotzdem streamen, weil sie sonst acht Sekunden brauchen.',
            options: [
              {
                id: 'direkt',
                text: 'Direkt streamen und die Antwort wieder ausblenden, falls die Prüfung anschlägt.',
                quality: 'problematic',
                feedback:
                  'Die Zusage war dann schon zu lesen und vielleicht auf einem Bildschirmfoto. Ausblenden macht sie nicht ungeschehen.',
              },
              {
                id: 'absatzweise',
                text: 'Absätze im Hintergrund sammeln und jeden einzeln prüfen und freigeben.',
                quality: 'acceptable',
                feedback:
                  'Das verkürzt die Wartezeit. Eine Zusage, die sich erst aus zwei Absätzen ergibt, rutscht dabei aber durch.',
              },
              {
                id: 'warten',
                text: 'Die ganze Antwort abwarten, prüfen und dann zeigen. So lange steht dort „Antwort wird geprüft“.',
                quality: 'optimal',
                feedback:
                  'Richtig. Die Prüfung braucht den ganzen Text, und ein ehrlicher Hinweis macht acht Sekunden erträglich.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was zählt hier mehr: ein früher erster Satz oder dass eine falsche Zusage nie erscheint?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['streaming-antworten'],
        },
      ],
    },
    {
      slug: 'sdk-und-modellversion',
      title: 'SDK und Modellversion',
      learningObjectives: [
        'Du kannst sagen, was dir ein SDK abnimmt und was dein Programm weiterhin selbst prüfen muss.',
        'Du kannst einen Modellwechsel so planen, dass er mit eigenen Beispielen abgesichert ist.',
      ],
      everydayProblem:
        'Im Beispielcode eures Anbieters steht kein POST und kein Header, nur ein kurzer Aufruf. Das ist bequem, bis bei einer Störung dieselbe Frage immer wieder hinausgeht und niemand weiß, warum. Und ein halbes Jahr später schlägt jede Anfrage fehl, weil es das eingetragene Modell nicht mehr gibt.',
      mentalModel:
        'Ein SDK ist wie ein erfahrener Bote. Er kennt den Weg, füllt das Formular richtig aus und klingelt noch einmal, wenn niemand öffnet. Was im Brief steht und ob die Antwort taugt, beurteilt er nicht. Die Modellkennung ist die Anschrift: Trägst du eine feste Version ein, weißt du, wer antwortet, musst aber umziehen, wenn der Anbieter sie schließt.',
      workedExample: {
        summary:
          'Ein Betrieb bekommt die Nachricht, dass modell-klein-2026-05 in vier Monaten abgeschaltet wird. Nachfolger ist modell-klein-2026-11.',
        annotations: [
          {
            step: 1,
            text: 'Das Team sucht alle Stellen mit der alten Kennung. Sie steht an einer einzigen Stelle in der Konfiguration, nicht verstreut im Code.',
          },
          {
            step: 2,
            text: 'Es schickt 40 echte Beispielfragen mit bekannten guten Antworten an beide Modelle.',
          },
          {
            step: 3,
            text: 'Es vergleicht richtige Antworten, Dauer und Verbrauch in Token. Der Nachfolger antwortet länger und kostet deshalb mehr.',
          },
          {
            step: 4,
            text: 'Es verlangt im Prompt kürzere Antworten, prüft noch einmal und stellt dann um, sechs Wochen vor dem Termin.',
          },
        ],
        outcome:
          'Der Wechsel war geplant statt erzwungen. Hätte das Team gewartet, wäre jede Anfrage an das abgeschaltete Modell gescheitert.',
      },
      reflectionPrompts: [
        'Wer würde bei euch die Nachricht bekommen, dass ein Modell abgeschaltet wird, und käme sie dort auch an?',
        'Welche zehn Beispielfragen würdest du nach jedem Modellwechsel noch einmal stellen?',
      ],
      commonMistakes: [
        {
          mistake: 'Um das SDK herum noch einmal selbst wiederholen.',
          why: 'Viele SDKs wiederholen vorübergehende Fehler von selbst. Zwei Schleifen ineinander vervielfachen die Versuche, gerade dann, wenn der Dienst überlastet ist.',
          fix: 'Nachlesen, was das SDK von selbst tut, und Wiederholungen nur an einer Stelle einstellen.',
        },
        {
          mistake: 'Das Modell tauschen und nur kurz ausprobieren, ob eine Antwort kommt.',
          why: 'Dieselbe Anweisung kann bei einem anderen Modell andere Ergebnisse liefern, auch innerhalb einer Modellreihe.',
          fix: 'Vor dem Wechsel dieselben Beispiele an beide Modelle schicken und die Ergebnisse vergleichen.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['sdk', 'modellversion-festlegen'],
      supportingConceptSlugs: ['api-schluessel', 'sicher-wiederholen'],
      prerequisiteConceptSlugs: [
        'ki-api-anfrage',
        'stoppgrund',
        'api-schluessel',
        'sicher-wiederholen',
      ],
      exercises: [
        {
          slug: 'sdk-oder-eigenes-programm',
          type: 'CLASSIFICATION',
          title: 'Wer kümmert sich darum?',
          prompt:
            'Ein übliches SDK nimmt dir einiges ab, aber nicht alles. Ordne zu, wer die Aufgabe übernimmt.',
          payload: {
            kind: 'classification',
            instruction: 'Wähle für jede Aufgabe, wer sie übernimmt.',
            categories: [
              { id: 'sdk', label: 'Das SDK', description: 'Technik der Übertragung' },
              {
                id: 'programm',
                label: 'Dein Programm',
                description: 'Bedeutung und Verantwortung',
              },
            ],
            items: [
              {
                id: 'header',
                text: 'Den API-Schlüssel in den richtigen Header setzen',
                correctCategoryId: 'sdk',
                feedback:
                  'Das SDK liest den Schlüssel meist aus einer Umgebungsvariable und setzt den Header.',
              },
              {
                id: 'daten',
                text: 'Entscheiden, welche Kundendaten in die Anfrage dürfen',
                correctCategoryId: 'programm',
                feedback: 'Das SDK verschickt, was du ihm gibst. Es kennt eure Regeln nicht.',
              },
              {
                id: 'kurzstoerung',
                text: 'Nach einer kurzen Störung noch einmal anfragen',
                correctCategoryId: 'sdk',
                feedback:
                  'Viele SDKs tun das von selbst, mit wachsenden Pausen. Wie oft, steht in der Dokumentation.',
              },
              {
                id: 'vollstaendig',
                text: 'Prüfen, ob die Antwort vollständig und brauchbar ist',
                correctCategoryId: 'programm',
                feedback:
                  'Eine abgeschnittene Antwort ist für das SDK eine erfolgreiche. Den Stoppgrund prüfst du.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was könnte ein Bote erledigen, der den Inhalt des Briefs nicht kennt?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Zwei Aufgaben gehören zum SDK, zwei zu deinem Programm.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['sdk'],
        },
        {
          slug: 'schluessel-im-browser',
          type: 'SINGLE_CHOICE',
          title: 'Das SDK im Browser',
          prompt:
            'Ein Team will die KI-API direkt aus der Webseite heraus aufrufen, die auf den Rechnern der Besucher läuft. Das SDK verweigert das in der Grundeinstellung. Was ist der richtige Weg?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'abschalten',
                text: 'Die Sperre in den Einstellungen abschalten, dafür ist der Schalter ja da.',
                feedback:
                  'Dann liegt euer Schlüssel bei jedem Besucher im Browser und kann auf eure Kosten benutzt werden.',
              },
              {
                id: 'verstecken',
                text: 'Den Schlüssel im Code der Webseite verschlüsseln.',
                feedback:
                  'Der Browser muss ihn zum Senden wieder entschlüsseln. Wer den Browser bedient, kann ihn dort auslesen.',
              },
              {
                id: 'http',
                text: 'Auf das SDK verzichten und die HTTP-Anfrage in der Webseite selbst bauen.',
                feedback:
                  'Der Schlüssel läge damit genauso offen. Das SDK war nicht das Problem, es hat darauf hingewiesen.',
              },
              {
                id: 'server',
                text: 'Die Webseite fragt den eigenen Server, und nur dieser spricht mit der KI-API.',
                feedback:
                  'Richtig. Der Schlüssel bleibt auf dem Server, und dort könnt ihr auch Grenzen je Person setzen.',
              },
            ],
            correctOptionId: 'server',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer kann sehen, was im Browser eines Besuchers läuft?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['sdk'],
        },
        {
          slug: 'versuche-vervielfachen',
          type: 'FILL_IN',
          title: 'Wie viele Anfragen werden daraus?',
          prompt:
            'Das SDK wiederholt eine gescheiterte Anfrage bis zu zweimal. Jemand hat darum herum eine eigene Schleife gebaut, die das SDK bis zu dreimal aufruft. Der Dienst ist ausgefallen. Rechne nach.',
          payload: {
            kind: 'fillIn',
            template:
              'Ein Aufruf des SDK führt zu höchstens {{blank:jeaufruf}} Anfragen. Mit der eigenen Schleife sind es höchstens {{blank:gesamt}}.',
            blanks: [
              {
                id: 'jeaufruf',
                accepted: ['3', 'drei'],
                description: 'Anfragen je Aufruf des SDK',
                wrongHint: 'Ein erster Versuch und bis zu zwei Wiederholungen: 1 + 2.',
              },
              {
                id: 'gesamt',
                accepted: ['9', 'neun'],
                description: 'Anfragen insgesamt',
                wrongHint:
                  'Die Schleife ruft das SDK dreimal auf, jedes Mal mit bis zu drei Anfragen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Zähle erst nur die Versuche eines einzigen Aufrufs, den ersten eingeschlossen.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['sdk'],
        },
        {
          slug: 'modell-wird-abgeschaltet',
          type: 'TRANSFER',
          title: 'Das Modell wird abgeschaltet',
          prompt: 'Was schlägst du dem Team vor?',
          transferContext: 'Ein angekündigter Modellwechsel in einer Anwendung, die täglich läuft.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Programm ordnet täglich 800 E-Mails den richtigen Abteilungen zu. Der Anbieter kündigt an, das eingetragene Modell in drei Monaten abzuschalten, und nennt einen Nachfolger. Im Team heißt es: „Die Kennung ist schnell getauscht.“',
            options: [
              {
                id: 'tauschen',
                text: 'Die Kennung jetzt tauschen und die Zuordnungen eine Woche lang stichprobenartig prüfen.',
                quality: 'acceptable',
                feedback:
                  'Ihr seid früh dran und schaut hin. Fehler treffen aber schon echte E-Mails, obwohl ein Vergleich vorher möglich wäre.',
              },
              {
                id: 'alias',
                text: 'Einen Namen eintragen, der immer auf das neueste Modell zeigt. Dann betrifft euch das nie wieder.',
                quality: 'problematic',
                feedback:
                  'Dann wechselt das Modell ohne euer Zutun, und eine schlechtere Zuordnung bemerkt ihr erst an falsch gelandeten E-Mails.',
              },
              {
                id: 'testen',
                text: 'Bereits zugeordnete E-Mails an beide Modelle schicken, Trefferquote und Kosten vergleichen und mit Abstand zum Termin umstellen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Ihr wisst vor dem Wechsel, was sich ändert, und habt Zeit, den Prompt anzupassen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Womit könntet ihr heute schon herausfinden, ob der Nachfolger genauso gut zuordnet?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['modellversion-festlegen'],
        },
      ],
    },
  ],
};
