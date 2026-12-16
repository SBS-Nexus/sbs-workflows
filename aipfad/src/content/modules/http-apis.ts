import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 6: HTTP & APIs. Anfrage und Antwort, Methoden, Statuscodes, JSON,
 * API-Schlüssel, Grenzen und sichere Wiederholungen.
 *
 * Steht vor dem Tool Calling: Wer weiß, wie ein Programm ein anderes fragt,
 * versteht danach, was ein Werkzeugaufruf eines KI-Systems auslöst. Das Modul
 * kommt ohne Terminal aus und gehört deshalb auch in den Pfad für Product-
 * und Business-Rollen (src/domain/path/lernziel.ts).
 *
 * Alle Beispiele nutzen eine erfundene Auftrags-API unter dem reservierten
 * Namen api.werkstatt.example. Fachliche Aussagen folgen RFC 9110, RFC 8259,
 * RFC 6585, RFC 6750 und RFC 3986; Fundstellen: docs/QUELLEN.md (Stufe 6).
 */
export const httpApisModule: ModuleDraft = {
  slug: 'http-und-apis',
  title: 'HTTP & APIs',
  summary:
    'Wie Programme miteinander sprechen: Anfragen, Statuscodes, JSON, API-Schlüssel und der richtige Umgang mit Fehlern.',
  rationale:
    'Jede KI-Anwendung fragt über eine API bei einem Modell oder einem anderen System an. Wer Anfrage und Antwort lesen kann, findet Fehler selbst, schützt seine Schlüssel und versteht danach, was ein Werkzeugaufruf auslöst.',
  prerequisiteModuleSlugs: ['orientierung'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'anfrage-und-antwort',
      title: 'Anfrage und Antwort',
      learningObjectives: [
        'Du kannst beschreiben, wie Client und Server über Anfrage und Antwort zusammenarbeiten.',
        'Du erkennst Schema, Host, Pfad und Query in einer URL.',
      ],
      everydayProblem:
        'Eine Kollegin sagt: „Das Programm holt die Aufträge über die API.“ Du nickst, aber wer holt da was, von wo, und woran merkt man, ob es geklappt hat? Ohne ein Bild davon bleibt jede Fehlermeldung zwischen zwei Programmen ein Rätsel.',
      mentalModel:
        'Eine API ist wie ein Schalter mit festen Formularen. Dein Programm, der Client, gibt ein Formular ab: die Anfrage. Hinter dem Schalter arbeitet ein anderes Programm, der Server, und gibt eine Antwort zurück. HTTP legt fest, wie beides aufgebaut ist. Jede Anfrage steht für sich: Was der Server wissen muss, steht im Formular.',
      workedExample: {
        summary:
          'Ein Programm fragt die erfundene Werkstatt-API nach offenen Aufträgen. Die Adresse lautet https://api.werkstatt.example/v1/auftraege?status=offen.',
        annotations: [
          {
            step: 1,
            text: '„https“ ist das Schema: Client und Server sprechen HTTP über eine verschlüsselte Verbindung.',
          },
          {
            step: 2,
            text: '„api.werkstatt.example“ ist der Host: der Server, an den die Anfrage geht.',
          },
          {
            step: 3,
            text: '„/v1/auftraege“ ist der Pfad: die Ressource, um die es geht, hier die Aufträge in Version 1 der API.',
          },
          {
            step: 4,
            text: '„?status=offen“ ist die Query: Sie schränkt ein, welche Aufträge zurückkommen.',
          },
          {
            step: 5,
            text: 'Der Server antwortet mit dem Statuscode 200 und einer Liste der offenen Aufträge.',
          },
        ],
        outcome:
          'Änderst du nur die Query zu status=erledigt, fragst du dieselbe Ressource und bekommst eine anders gefilterte Liste.',
      },
      reflectionPrompts: [
        'Welches Programm, das du täglich nutzt, holt seine Daten vermutlich von einem Server, und welche Anfrage könnte es dabei stellen?',
        'Sieh dir die Adresse einer Suchergebnisseite an: Was davon ist Pfad, was ist Query?',
      ],
      commonMistakes: [
        {
          mistake: 'Erwarten, dass der Server sich an die vorige Anfrage erinnert.',
          why: 'HTTP behandelt jede Anfrage für sich. Merkt sich eine API trotzdem etwas, etwa eine Sitzung, muss die Anfrage sagen, zu welcher Sitzung sie gehört.',
          fix: 'In jede Anfrage alles aufnehmen, was der Server für die Antwort braucht.',
        },
        {
          mistake: 'Vertrauliche Angaben in die Query schreiben, zum Beispiel eine E-Mail-Adresse.',
          why: 'Adressen stehen in Protokollen, Browserverläufen und auf Bildschirmfotos. Dort lesen auch Unbeteiligte mit.',
          fix: 'Vertrauliches gehört in den Body oder in einen Header, nie in die Adresse.',
        },
      ],
      estimatedMinutes: 9,
      primaryConceptSlugs: ['http-anfrage-und-antwort', 'url-aufbau'],
      supportingConceptSlugs: [],
      prerequisiteConceptSlugs: [],
      exercises: [
        {
          slug: 'url-teile-zuordnen',
          type: 'CLASSIFICATION',
          title: 'Eine URL zerlegen',
          prompt:
            'Zerlege die Adresse https://api.werkstatt.example/v1/auftraege/17?felder=titel in ihre Teile.',
          payload: {
            kind: 'classification',
            instruction: 'Wähle für jeden Teil der Adresse die passende Bezeichnung.',
            categories: [
              { id: 'schema', label: 'Schema', description: 'wie gesprochen wird' },
              { id: 'host', label: 'Host', description: 'welcher Server' },
              { id: 'pfad', label: 'Pfad', description: 'welche Ressource' },
              { id: 'query', label: 'Query', description: 'zusätzliche Angaben' },
            ],
            items: [
              {
                id: 'pfadteil',
                text: '/v1/auftraege/17',
                correctCategoryId: 'pfad',
                feedback: 'Der Pfad zeigt auf genau einen Auftrag, den mit der Nummer 17.',
              },
              {
                id: 'schemateil',
                text: 'https',
                correctCategoryId: 'schema',
                feedback: 'Das Schema steht ganz vorn, vor dem Doppelpunkt.',
              },
              {
                id: 'queryteil',
                text: 'felder=titel',
                correctCategoryId: 'query',
                feedback: 'Alles hinter dem Fragezeichen ist die Query, hier ein Name mit Wert.',
              },
              {
                id: 'hostteil',
                text: 'api.werkstatt.example',
                correctCategoryId: 'host',
                feedback: 'Der Host steht zwischen den beiden Schrägstrichen und dem Pfad.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Lies die Adresse von links nach rechts. Welche Zeichen trennen die Teile voneinander?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Schema, dann „://“, dann der Host, dann ab dem ersten Schrägstrich der Pfad, ab dem Fragezeichen die Query.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['url-aufbau'],
        },
        {
          slug: 'weg-einer-anfrage',
          type: 'ORDERING',
          title: 'Der Weg einer Anfrage',
          prompt: 'Ein Programm holt einen Auftrag über eine API. Was passiert der Reihe nach?',
          payload: {
            kind: 'ordering',
            instruction: 'Bringe die Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'antworten', text: 'Der Server schickt eine Antwort mit Statuscode zurück.' },
              { id: 'bauen', text: 'Der Client stellt Methode, Adresse und Header zusammen.' },
              { id: 'lesen', text: 'Der Client prüft den Statuscode und liest den Inhalt.' },
              { id: 'bearbeiten', text: 'Der Server prüft die Anfrage und sucht den Auftrag.' },
              { id: 'senden', text: 'Der Client schickt die Anfrage an den Host.' },
            ],
            correctOrder: ['bauen', 'senden', 'bearbeiten', 'antworten', 'lesen'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer macht den Anfang, der Client oder der Server?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Zwei Schritte beim Client, zwei beim Server, zum Schluss wieder der Client.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['http-anfrage-und-antwort'],
        },
        {
          slug: 'adresse-ergaenzen',
          type: 'FILL_IN',
          title: 'Die Adresse ergänzen',
          prompt:
            'Du willst von der Werkstatt-API alle erledigten Aufträge. Pfad und Filter heißen wie im Beispiel der Lektion. Ergänze die Adresse.',
          payload: {
            kind: 'fillIn',
            template:
              'https://api.werkstatt.example/v1/{{blank:ressource}}?{{blank:filter}}=erledigt',
            blanks: [
              {
                id: 'ressource',
                accepted: ['auftraege'],
                description: 'Ressource im Pfad',
                wrongHint: 'Im Pfad steht die Ressource, um die es geht: auftraege.',
              },
              {
                id: 'filter',
                accepted: ['status'],
                description: 'Name des Filters in der Query',
                wrongHint: 'Gefiltert wird nach dem Zustand des Auftrags. Das Feld heißt status.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Vergleiche mit der Adresse aus dem Beispiel. Was ändert sich, was bleibt gleich?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['url-aufbau'],
        },
        {
          slug: 'chat-ohne-gedaechtnis',
          type: 'TRANSFER',
          title: 'Der vergessliche Chat',
          prompt:
            'Ein Team baut einen Chat über die API eines KI-Anbieters. In der Dokumentation steht: „Die API speichert keinen Gesprächsverlauf.“ Die zweite Frage eines Nutzers lautet: „Und wie viel kostet das?“ Die Antwort passt überhaupt nicht. Woran liegt es?',
          transferContext:
            'Derselbe Grundsatz wie bei der Werkstatt-API, jetzt bei einem Chat mit einem Sprachmodell.',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'server-fehler',
                text: 'Der Server hat die erste Anfrage nicht richtig beantwortet.',
                feedback:
                  'Die erste Antwort kann völlig in Ordnung gewesen sein. Der zweiten Anfrage fehlt etwas anderes.',
              },
              {
                id: 'verlauf-fehlt',
                text: 'Das Programm hat nur die zweite Frage geschickt, ohne den bisherigen Verlauf.',
                feedback:
                  'Richtig. Für den Server steht jede Anfrage für sich. Das Programm muss den nötigen Verlauf jedes Mal mitschicken.',
              },
              {
                id: 'falscher-host',
                text: 'Die zweite Anfrage ging an einen anderen Host.',
                feedback: 'Dafür gibt es keinen Hinweis: Es kam ja eine Antwort derselben API.',
              },
              {
                id: 'zu-schnell',
                text: 'Die zweite Frage kam zu schnell nach der ersten.',
                feedback:
                  'Das Tempo ändert nichts daran, dass der Server nicht weiß, worauf sich „das“ bezieht.',
              },
            ],
            correctOptionId: 'verlauf-fehlt',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was genau weiß der Server, wenn nur dieser eine Satz bei ihm ankommt?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['http-anfrage-und-antwort'],
        },
      ],
    },
    {
      slug: 'methoden-und-statuscodes',
      title: 'Methoden und Statuscodes',
      learningObjectives: [
        'Du kannst für eine Aufgabe die passende Methode wählen: GET, POST, PUT oder DELETE.',
        'Du erkennst an der ersten Ziffer eines Statuscodes, ob die Anfrage geklappt hat und wo du weitersuchst.',
      ],
      everydayProblem:
        'Ein Programm meldet „Fehler 404“, ein anderes „Fehler 500“. Beide Male fehlt das Ergebnis. Im ersten Fall prüfst du deine Adresse, im zweiten liegt das Problem beim Server. Wer die Codes nicht unterscheidet, sucht an der falschen Stelle.',
      mentalModel:
        'Die Methode ist das Verb der Anfrage: lesen (GET), anlegen (POST), ersetzen (PUT), löschen (DELETE). Der Statuscode ist die Kurzfassung der Antwort, und seine erste Ziffer zählt zuerst: 2 heißt geklappt, 3 heißt woanders weiter, 4 heißt, an der Anfrage stimmt etwas nicht, 5 heißt, beim Server ging etwas schief.',
      workedExample: {
        summary: 'Vier Anfragen an die Werkstatt-API und was ihre Statuscodes bedeuten.',
        annotations: [
          {
            step: 1,
            text: 'GET /v1/auftraege/17 → 200 OK. Der Auftrag steht im Body.',
          },
          {
            step: 2,
            text: 'POST /v1/auftraege → 201 Created. Der Auftrag ist angelegt, der Location-Header nennt seine neue Adresse.',
          },
          {
            step: 3,
            text: 'GET /v1/auftraege/99 → 404 Not Found. Die Verbindung klappt, aber unter dieser Adresse gibt es nichts.',
          },
          {
            step: 4,
            text: 'DELETE /v1/auftraege/17 → 204 No Content. Gelöscht; die Antwort hat absichtlich keinen Inhalt.',
          },
        ],
        outcome:
          'Drei Erfolge (200, 201, 204) und ein Hinweis auf deine Anfrage (404). Ein 5xx war nicht dabei: Der Server selbst arbeitet einwandfrei.',
      },
      reflectionPrompts: [
        'Welchen Statuscode hast du auf einer Website schon einmal gesehen, und was sagt dir seine erste Ziffer?',
        'Warum wäre es gefährlich, wenn schon das Öffnen eines Links etwas löschen könnte?',
      ],
      commonMistakes: [
        {
          mistake: 'Eine leere Antwort mit 204 für einen Fehler halten.',
          why: '204 gehört zu den Erfolgscodes. Der Server sagt damit, dass alles erledigt ist und es nichts weiter mitzuteilen gibt.',
          fix: 'Erst den Statuscode lesen, dann den Body. Beginnt der Code mit 2, hat es geklappt.',
        },
        {
          mistake: 'Mit GET etwas verändern, etwa über eine Adresse wie /auftraege/17/loeschen.',
          why: 'GET gilt als nur lesend. Suchmaschinen und Linkvorschauen rufen solche Adressen deshalb von selbst auf und würden dabei löschen.',
          fix: 'Für Änderungen POST, PUT oder DELETE verwenden.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['http-methoden', 'http-statuscodes'],
      supportingConceptSlugs: ['url-aufbau'],
      prerequisiteConceptSlugs: ['http-anfrage-und-antwort', 'url-aufbau'],
      exercises: [
        {
          slug: 'methode-waehlen',
          type: 'CLASSIFICATION',
          title: 'Welche Methode passt?',
          prompt: 'Ordne jedem Vorhaben die passende HTTP-Methode zu.',
          payload: {
            kind: 'classification',
            instruction: 'Wähle für jedes Vorhaben eine Methode.',
            categories: [
              { id: 'get', label: 'GET', description: 'lesen' },
              { id: 'post', label: 'POST', description: 'neu anlegen' },
              { id: 'put', label: 'PUT', description: 'vollständig ersetzen' },
              { id: 'delete', label: 'DELETE', description: 'löschen' },
            ],
            items: [
              {
                id: 'liste',
                text: 'Alle offenen Aufträge anzeigen',
                correctCategoryId: 'get',
                feedback: 'Anzeigen heißt lesen, der Bestand bleibt unverändert.',
              },
              {
                id: 'neu',
                text: 'Einen neuen Auftrag erfassen, die Nummer vergibt der Server',
                correctCategoryId: 'post',
                feedback:
                  'Die Adresse des neuen Auftrags steht vorher noch nicht fest. Dafür ist POST da.',
              },
              {
                id: 'ersetzen',
                text: 'Auftrag 17 durch eine vollständige neue Fassung ersetzen',
                correctCategoryId: 'put',
                feedback: 'Die Adresse ist bekannt, und der ganze Inhalt wird ersetzt: PUT.',
              },
              {
                id: 'weg',
                text: 'Auftrag 17 entfernen',
                correctCategoryId: 'delete',
                feedback: 'Entfernen heißt DELETE auf die Adresse des Auftrags.',
              },
              {
                id: 'nachlesen',
                text: 'Nachsehen, welche Priorität Auftrag 17 hat',
                correctCategoryId: 'get',
                feedback: 'Auch ein einzelner Auftrag wird mit GET gelesen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Ist der Bestand danach derselbe wie vorher? Dann ist es Lesen.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Beim Anlegen kennt erst der Server die neue Adresse. Beim Ersetzen kennst du sie schon.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['http-methoden'],
        },
        {
          slug: 'eigene-anfrage-pruefen',
          type: 'MULTIPLE_CHOICE',
          title: 'Wo suchst du zuerst?',
          prompt: 'Bei welchen Antworten prüfst du zuerst deine eigene Anfrage? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'c404',
                text: '404 Not Found',
                feedback: 'Richtig. Stimmt der Pfad, und gibt es die Nummer wirklich?',
              },
              {
                id: 'c503',
                text: '503 Service Unavailable',
                feedback:
                  'Der Server ist gerade überlastet oder wird gewartet. An deiner Anfrage liegt es in der Regel nicht.',
              },
              {
                id: 'c400',
                text: '400 Bad Request',
                feedback:
                  'Richtig. Der Server kann mit der Anfrage, so wie sie ist, nichts anfangen.',
              },
              {
                id: 'c201',
                text: '201 Created',
                feedback: 'Das ist ein Erfolg, es gibt nichts zu suchen.',
              },
              {
                id: 'c405',
                text: '405 Method Not Allowed',
                feedback:
                  'Richtig. Die Adresse gibt es, aber nicht für diese Methode. Der Allow-Header nennt die möglichen.',
              },
            ],
            correctOptionIds: ['c404', 'c400', 'c405'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Sieh dir nur die erste Ziffer an. Welche steht für die Seite der Anfrage?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['http-statuscodes'],
        },
        {
          slug: 'leere-antwort-nach-loeschen',
          type: 'SINGLE_CHOICE',
          title: 'Eine leere Antwort',
          prompt:
            'Nach DELETE /v1/auftraege/17 meldet ein Programm: „Fehler: Antwort ist leer“. Im Protokoll steht der Statuscode 204. Was ist passiert?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'abgebrochen',
                text: 'Die Verbindung ist abgebrochen, bevor der Inhalt ankam.',
                feedback:
                  'Dann gäbe es keinen vollständigen Statuscode. 204 kündigt an, dass kein Inhalt kommt.',
              },
              {
                id: 'geloescht',
                text: 'Der Auftrag ist gelöscht. Das Programm wertet eine normale Antwort falsch aus.',
                feedback:
                  'Richtig. 204 ist ein Erfolg ohne Inhalt. Das Programm sollte auf den Code achten statt auf den Body.',
              },
              {
                id: 'gibt-es-nicht',
                text: 'Auftrag 17 gab es nicht.',
                feedback: 'Das hätte der Server mit 404 gemeldet.',
              },
            ],
            correctOptionId: 'geloescht',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was sagt die erste Ziffer von 204?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['http-statuscodes'],
        },
        {
          slug: 'loeschen-per-link',
          type: 'SCENARIO_DECISION',
          title: 'Löschen mit einem Klick',
          prompt: 'Aufträge sollen sich direkt aus dem Chat löschen lassen. Wie setzt ihr das um?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Team will erledigte Aufträge direkt aus dem Firmenchat löschen können. Der Vorschlag: Der Bot postet zu jedem Auftrag einen Link, dessen Aufruf den Auftrag löscht. Euer Chat ruft Links von selbst auf, um eine Vorschau anzuzeigen.',
            options: [
              {
                id: 'get-link',
                text: 'Den Link so bauen. Es klicken ja nur Leute, die löschen wollen.',
                quality: 'problematic',
                feedback:
                  'Den Link ruft auch der Chat auf, sobald er die Vorschau lädt. Der Auftrag wäre gelöscht, bevor jemand klickt.',
              },
              {
                id: 'seite-mit-knopf',
                text: 'Der Link öffnet nur die Seite des Auftrags. Erst ein Knopf dort schickt DELETE, und der Server prüft das Recht dazu.',
                quality: 'optimal',
                feedback:
                  'Richtig. Der Aufruf des Links liest nur, die Änderung braucht eine bewusste Handlung und eine passende Methode.',
              },
              {
                id: 'zwischenseite',
                text: 'Der Link führt auf eine Rückfrage, und deren „Ja“ ist wieder ein Link, der löscht.',
                quality: 'acceptable',
                feedback:
                  'Die Vorschau löscht jetzt nichts mehr. Der zweite Link verändert aber weiterhin etwas per GET und bleibt ein Risiko, sobald ihn jemand weitergibt.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer ruft einen Link in eurem Chat als Erstes auf, ein Mensch oder ein Programm?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['http-methoden'],
        },
      ],
    },
    {
      slug: 'header-und-json',
      title: 'Header und JSON lesen',
      learningObjectives: [
        'Du weißt, welche Aufgabe Header und Body in Anfrage und Antwort haben.',
        'Du kannst einfaches JSON lesen und die häufigsten Schreibfehler darin finden.',
      ],
      everydayProblem:
        'Du schickst einer API einen neuen Auftrag. Alle Angaben stimmen, trotzdem kommt „400 Bad Request“ zurück. Nach einer halben Stunde findest du die Ursache: ein Komma zu viel hinter dem letzten Eintrag.',
      mentalModel:
        'Eine Anfrage ist wie ein Paket. Auf dem Aufkleber, den Headern, steht, was drin ist und wer es schickt. Im Karton, dem Body, liegt der Inhalt, oft als JSON. JSON kennt nur wenige Bausteine: Objekte in geschweiften und Listen in eckigen Klammern, Texte in doppelten Anführungszeichen, Zahlen, true, false und null.',
      workedExample: {
        summary:
          'Ein neuer Auftrag geht als JSON an die Werkstatt-API: { "titel": "Heizung prüfen", "prioritaet": "hoch" }',
        annotations: [
          {
            step: 1,
            text: 'Der Header „Content-Type: application/json“ sagt dem Server, dass er den Body als JSON lesen soll.',
          },
          {
            step: 2,
            text: 'Die geschweiften Klammern umschließen ein Objekt: eine Sammlung von Namen mit Werten.',
          },
          {
            step: 3,
            text: 'Name und Text stehen beide in doppelten Anführungszeichen, dazwischen ein Doppelpunkt: "titel": "Heizung prüfen".',
          },
          {
            step: 4,
            text: 'Zwischen zwei Einträgen steht ein Komma, hinter dem letzten nicht.',
          },
        ],
        outcome:
          'Der Server kann den Body lesen, die Werte passen zu seinen Regeln, und er antwortet mit 201 Created.',
      },
      reflectionPrompts: [
        'Wo hast du schon einmal Daten in einer Form gesehen, die JSON ähnelt, etwa in einem Export oder einer Einstellungsdatei?',
        'Warum hilft es beim Suchen, zwischen „nicht lesbar“ und „lesbar, aber unpassend“ zu unterscheiden?',
      ],
      commonMistakes: [
        {
          mistake:
            'Einfache Anführungszeichen verwenden oder ein Komma hinter den letzten Eintrag setzen.',
          why: 'Manche Programmiersprachen erlauben beides, JSON nicht. Der Server kann den Body dann nicht lesen und antwortet meist mit 400.',
          fix: 'Immer doppelte Anführungszeichen, kein Komma am Ende. Ein JSON-Prüfer im Editor zeigt die Stelle.',
        },
        {
          mistake: 'Den Content-Type weglassen, weil der Inhalt ja erkennbar JSON ist.',
          why: 'Der Server verlässt sich auf die Angabe. Fehlt sie, kann er die Anfrage mit 415 Unsupported Media Type ablehnen.',
          fix: 'Zu jedem Body mit JSON den Header „Content-Type: application/json“ mitschicken.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['http-header-und-body', 'json-aufbau'],
      supportingConceptSlugs: ['http-statuscodes'],
      prerequisiteConceptSlugs: ['http-anfrage-und-antwort', 'http-statuscodes'],
      exercises: [
        {
          slug: 'header-oder-body',
          type: 'CLASSIFICATION',
          title: 'Aufkleber oder Karton?',
          prompt: 'Was steht bei der Werkstatt-API in einem Header, was im Body?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Angabe dem passenden Teil der Nachricht zu.',
            categories: [
              { id: 'header', label: 'Header', description: 'Angaben über die Nachricht' },
              { id: 'body', label: 'Body', description: 'der eigentliche Inhalt' },
            ],
            items: [
              {
                id: 'format',
                text: 'Der Inhalt ist JSON',
                correctCategoryId: 'header',
                feedback: 'Das Format nennt der Header Content-Type.',
              },
              {
                id: 'titel',
                text: 'Der Titel des neuen Auftrags',
                correctCategoryId: 'body',
                feedback: 'Der Titel gehört zum Auftrag selbst, also in den Inhalt.',
              },
              {
                id: 'schluessel',
                text: 'Der API-Schlüssel',
                correctCategoryId: 'header',
                feedback: 'Wer fragt, steht im Header Authorization.',
              },
              {
                id: 'fehlertext',
                text: 'Die Beschreibung, welches Feld falsch ausgefüllt ist',
                correctCategoryId: 'body',
                feedback:
                  'Einzelheiten zum Fehler stehen im Body der Antwort. Deshalb lohnt es sich, ihn auch bei Fehlern zu lesen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Beschreibt die Angabe das Paket, oder liegt sie darin?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['http-header-und-body'],
        },
        {
          slug: 'gueltiges-json-erkennen',
          type: 'SINGLE_CHOICE',
          title: 'Welches JSON ist gültig?',
          prompt: 'Nur eine der vier Fassungen kann ein Server als JSON lesen. Welche?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'einfache',
                text: "{ 'titel': 'Lampe tauschen', 'prioritaet': 'hoch' }",
                feedback: 'JSON verlangt doppelte Anführungszeichen, hier stehen einfache.',
              },
              {
                id: 'komma',
                text: '{ "titel": "Lampe tauschen", "prioritaet": "hoch", }',
                feedback: 'Hinter dem letzten Eintrag steht ein Komma zu viel.',
              },
              {
                id: 'ohne',
                text: '{ titel: "Lampe tauschen", prioritaet: "hoch" }',
                feedback: 'Auch die Namen der Felder brauchen doppelte Anführungszeichen.',
              },
              {
                id: 'richtig',
                text: '{ "titel": "Lampe tauschen", "prioritaet": "hoch" }',
                feedback:
                  'Richtig. Namen und Texte stehen in doppelten Anführungszeichen, und am Ende fehlt das Komma zu Recht.',
              },
            ],
            correctOptionId: 'richtig',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Prüfe nacheinander: Anführungszeichen um die Namen, um die Texte, dann das letzte Zeichen vor der Klammer.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'In JSON stehen Namen und Texte immer in doppelten Anführungszeichen. Ein Komma trennt zwei Einträge und steht deshalb nie am Ende.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['json-aufbau'],
        },
        {
          slug: 'format-ankuendigen',
          type: 'FILL_IN',
          title: 'Den Inhalt ankündigen',
          prompt:
            'Eine Anfrage mit JSON im Body scheitert mit 415 Unsupported Media Type. Ergänze den fehlenden Header.',
          payload: {
            kind: 'fillIn',
            template: '{{blank:name}}: application/{{blank:format}}',
            blanks: [
              {
                id: 'name',
                accepted: ['Content-Type'],
                description: 'Name des Headers',
                wrongHint:
                  'Gesucht ist der Header, der die Art des Inhalts nennt: Content-Type, mit Bindestrich.',
              },
              {
                id: 'format',
                accepted: ['json'],
                description: 'Format des Inhalts',
                wrongHint: 'Hinter dem Schrägstrich steht das Format des Bodys, hier json.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was muss der Server wissen, bevor er den Body lesen kann?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['http-header-und-body'],
        },
        {
          slug: 'lesbar-aber-abgelehnt',
          type: 'SCENARIO_DECISION',
          title: 'Lesbar, aber abgelehnt',
          prompt: 'Der Server lehnt deinen neuen Auftrag ab. Was änderst du?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Du legst einen Auftrag mit der Priorität „dringend“ an. Der Server antwortet mit 422 Unprocessable Content. Im Body steht: { "fehler": [ { "feld": "prioritaet", "grund": "muss normal oder hoch sein" } ] }',
            options: [
              {
                id: 'syntax',
                text: 'Die Anführungszeichen und Kommas im JSON noch einmal durchgehen.',
                quality: 'problematic',
                feedback:
                  'Das JSON war lesbar, sonst wäre 400 gekommen. 422 heißt, dass der Inhalt nicht passt, und der Body nennt sogar das Feld.',
              },
              {
                id: 'wert',
                text: 'Den Wert von prioritaet auf „hoch“ ändern und die Anfrage erneut senden.',
                quality: 'optimal',
                feedback:
                  'Richtig. Der Body der Antwort nennt Feld und erlaubte Werte, und „hoch“ kommt dem Gemeinten am nächsten.',
              },
              {
                id: 'weglassen',
                text: 'Das Feld prioritaet weglassen.',
                quality: 'acceptable',
                feedback:
                  'Das kann durchgehen, wenn das Feld freiwillig ist. Der Auftrag verliert aber die Angabe, dass er eilt.',
              },
              {
                id: 'nochmal',
                text: 'Dieselbe Anfrage noch einmal senden, vielleicht war der Server überlastet.',
                quality: 'problematic',
                feedback:
                  'Solange sich an der Anfrage nichts ändert, kommt dieselbe Antwort zurück. Überlastung meldet ein Server mit 503.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Konnte der Server deinen Body lesen? Woran erkennst du das?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['json-aufbau', 'http-statuscodes'],
        },
      ],
    },
    {
      slug: 'api-schluessel-verwenden',
      title: 'API-Schlüssel sicher verwenden',
      learningObjectives: [
        'Du kannst erklären, worin sich 401 und 403 unterscheiden und was du jeweils tust.',
        'Du weißt, wo ein API-Schlüssel hingehört und wo er nie stehen darf.',
      ],
      everydayProblem:
        'Der Schlüssel für eine KI-API landet aus Versehen in einem öffentlichen Code-Archiv. Wer ihn findet, kann auf eure Rechnung Anfragen stellen, bis ihn jemand sperrt. Die Zeile zu löschen hilft nicht: In älteren Fassungen steht der Schlüssel weiter.',
      mentalModel:
        'Ein API-Schlüssel ist wie ein Hausschlüssel ohne Namensschild: Wer ihn hat, kommt hinein. Der Server stellt zwei Fragen nacheinander. Wer bist du? Ohne gültigen Schlüssel antwortet er mit 401. Darfst du das? Fehlt das Recht, antwortet er mit 403. Der Schlüssel reist im Header mit und liegt sonst in einem geschützten Speicher.',
      workedExample: {
        summary: 'Dieselbe Anfrage, DELETE /v1/auftraege/17, mit drei verschiedenen Schlüsseln.',
        annotations: [
          {
            step: 1,
            text: 'Ohne Schlüssel → 401 Unauthorized. Der Server weiß nicht, wer fragt.',
          },
          {
            step: 2,
            text: 'Mit dem Leseschlüssel → 403 Forbidden. Der Server kennt den Schlüssel, aber er darf nur lesen.',
          },
          {
            step: 3,
            text: 'Mit dem Schreibschlüssel → 204 No Content. Schlüssel gültig, Recht vorhanden, Auftrag gelöscht.',
          },
          {
            step: 4,
            text: 'Im Alltag bekommt ein Programm, das nur Berichte erstellt, trotzdem nur den Leseschlüssel. Geht er verloren, kann damit niemand löschen.',
          },
        ],
        outcome:
          'Bei 401 prüfst du den Schlüssel, bei 403 die Rechte. Beide Male ändert es nichts, dieselbe Anfrage zu wiederholen.',
      },
      reflectionPrompts: [
        'Wo liegen in deiner Organisation Zugangsschlüssel für Programme, und wer könnte sie dort lesen?',
        'Wen würdest du anrufen, wenn dir auffällt, dass ein Schlüssel in einem Chat steht?',
      ],
      commonMistakes: [
        {
          mistake: 'Den Schlüssel in die Adresse schreiben, etwa als ?key=…',
          why: 'Adressen landen in Protokollen und Verläufen, oft auch bei Dritten. Damit liegt der Schlüssel offen herum.',
          fix: 'Den Schlüssel in dem Header schicken, den die Dokumentation nennt, meist Authorization.',
        },
        {
          mistake: 'Den Schlüssel direkt in den Programmcode oder in einen Prompt kopieren.',
          why: 'Code und Prompts werden geteilt, gespeichert und kopiert. Der Schlüssel wandert jedes Mal mit.',
          fix: 'Den Schlüssel in einem Geheimnisspeicher ablegen und dem Programm erst beim Start übergeben, zum Beispiel als Umgebungsvariable.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['api-schluessel'],
      supportingConceptSlugs: ['http-statuscodes', 'http-header-und-body'],
      prerequisiteConceptSlugs: ['http-header-und-body', 'http-statuscodes'],
      exercises: [
        {
          slug: 'wer-bist-du-darfst-du-das',
          type: 'CLASSIFICATION',
          title: '401 oder 403?',
          prompt: 'Welchen Statuscode erwartest du von der Werkstatt-API?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jeder Situation den passenden Code zu.',
            categories: [
              { id: 'c401', label: '401', description: 'Wer bist du?' },
              { id: 'c403', label: '403', description: 'Das darfst du nicht.' },
            ],
            items: [
              {
                id: 'ohne',
                text: 'Die Anfrage enthält keinen Schlüssel.',
                correctCategoryId: 'c401',
                feedback: 'Ohne Schlüssel weiß der Server nicht, wer fragt.',
              },
              {
                id: 'lesen-loeschen',
                text: 'Ein gültiger Leseschlüssel soll einen Auftrag löschen.',
                correctCategoryId: 'c403',
                feedback: 'Der Schlüssel ist bekannt, ihm fehlt das Recht.',
              },
              {
                id: 'tippfehler',
                text: 'Beim Kopieren ist das letzte Zeichen des Schlüssels verloren gegangen.',
                correctCategoryId: 'c401',
                feedback: 'Diesen Schlüssel kennt der Server nicht, also erkennt er dich nicht.',
              },
              {
                id: 'gesperrt',
                text: 'Der Schlüssel wurde gestern gesperrt.',
                correctCategoryId: 'c401',
                feedback: 'Ein gesperrter Schlüssel weist niemanden mehr aus.',
              },
              {
                id: 'fremd',
                text: 'Ein gültiger Schlüssel soll Einstellungen ändern, für die er laut Dokumentation kein Recht hat.',
                correctCategoryId: 'c403',
                feedback:
                  'Ausgewiesen, aber nicht berechtigt. Manche APIs antworten hier mit 404, um nicht zu verraten, dass es die Ressource gibt.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Erkennt der Server den Schlüssel als gültig? Wenn nein, kommt er gar nicht bis zur Frage nach den Rechten.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['api-schluessel', 'http-statuscodes'],
        },
        {
          slug: 'guter-platz-fuer-schluessel',
          type: 'MULTIPLE_CHOICE',
          title: 'Wohin mit dem Schlüssel?',
          prompt:
            'Ein Programm auf eurem Server nutzt eine KI-API. Wo darf der Schlüssel liegen? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'code',
                text: 'Im Programmcode, aber nur bis zum nächsten Termin',
                feedback:
                  'Vorübergehend reicht schon: Jede gespeicherte Fassung des Codes behält den Schlüssel.',
              },
              {
                id: 'speicher',
                text: 'Im Geheimnisspeicher der Plattform, auf der das Programm läuft',
                feedback: 'Richtig. Dafür ist er da: geschützt, mit eigenen Zugriffsrechten.',
              },
              {
                id: 'browser',
                text: 'Im Code der Webseite, damit der Browser die API direkt fragen kann',
                feedback:
                  'Alles, was der Browser bekommt, kann jeder Besucher lesen. Die Anfrage gehört auf den Server.',
              },
              {
                id: 'umgebung',
                text: 'In einer Umgebungsvariable, die der Server dem Programm beim Start übergibt',
                feedback: 'Richtig. Der Schlüssel steht dann nicht im Code.',
              },
              {
                id: 'wiki',
                text: 'Auf einer Wiki-Seite, die alle im Haus lesen können',
                feedback:
                  'Damit kann ihn jeder benutzen, und niemand kann nachvollziehen, wer es war.',
              },
            ],
            correctOptionIds: ['speicher', 'umgebung'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer kann an der jeweiligen Stelle mitlesen, heute und in einem Jahr?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['api-schluessel'],
        },
        {
          slug: 'schluessel-veroeffentlicht',
          type: 'SCENARIO_DECISION',
          title: 'Der Schlüssel ist draußen',
          prompt: 'Ein gültiger Schlüssel steht öffentlich im Netz. Was tust du als Erstes?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Dir fällt auf, dass seit zwei Stunden ein gültiger Schreibschlüssel in einem öffentlichen Code-Archiv steht. Ungewöhnliche Anfragen hat noch niemand bemerkt.',
            options: [
              {
                id: 'zeile-loeschen',
                text: 'Die Zeile löschen und die Änderung speichern. Damit ist der Schlüssel weg.',
                quality: 'problematic',
                feedback:
                  'In der Versionsgeschichte steht er weiter, und Programme durchsuchen öffentliche Archive laufend. Der Schlüssel gilt als bekannt.',
              },
              {
                id: 'sperren',
                text: 'Den Schlüssel sofort sperren, einen neuen ausstellen und danach prüfen, ob ihn jemand benutzt hat.',
                quality: 'optimal',
                feedback:
                  'Richtig. Erst das Sperren beendet das Risiko. Aufräumen und Nachsehen kommen danach.',
              },
              {
                id: 'privat-stellen',
                text: 'Das Archiv auf privat stellen und den Schlüssel anschließend sperren.',
                quality: 'acceptable',
                feedback:
                  'Beides ist sinnvoll, aber in der falschen Reihenfolge. Solange der Schlüssel gilt, kann ihn jeder benutzen, der ihn schon kopiert hat.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welcher Schritt wirkt auch gegen jemanden, der den Schlüssel längst kopiert hat?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['api-schluessel'],
        },
        {
          slug: 'schluessel-fuer-den-assistenten',
          type: 'TRANSFER',
          title: 'Ein Schlüssel für den Assistenten',
          prompt:
            'Ein KI-Assistent soll Fragen wie „Welche Aufträge sind noch offen?“ beantworten und dafür die Werkstatt-API abfragen. Welchen Schlüssel bekommt er?',
          transferContext:
            'Jetzt fragt kein selbst geschriebenes Skript, sondern ein KI-Assistent, dessen Verhalten sich nicht vollständig vorhersagen lässt.',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'schreib',
                text: 'Den Schreibschlüssel, falls später jemand etwas ändern möchte',
                feedback:
                  'Rechte auf Vorrat sind ein Risiko. Versteht der Assistent etwas falsch, kann er damit Aufträge löschen.',
              },
              {
                id: 'lese',
                text: 'Einen eigenen Leseschlüssel',
                feedback:
                  'Richtig. Er kann damit nur, was er braucht. Und weil der Schlüssel nur ihm gehört, lässt er sich einzeln sperren.',
              },
              {
                id: 'team',
                text: 'Den Schlüssel, den das Team ohnehin überall benutzt',
                feedback:
                  'Dann lässt sich nicht mehr unterscheiden, wer angefragt hat, und eine Sperre träfe alle.',
              },
            ],
            correctOptionId: 'lese',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was muss der Assistent für diese Frage tun können, und was nicht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['api-schluessel'],
        },
      ],
    },
    {
      slug: 'fehler-grenzen-wiederholungen',
      title: 'Fehler, Grenzen, Wiederholungen',
      learningObjectives: [
        'Du kannst entscheiden, ob und wann sich eine fehlgeschlagene Anfrage zu wiederholen lohnt.',
        'Du weißt, warum ein zweites POST einen doppelten Eintrag erzeugen kann und wie du das vermeidest.',
      ],
      everydayProblem:
        'Ein Skript legt nachts Aufträge an. Einmal bleibt die Antwort aus, also schickt es die Anfrage noch einmal. Am Morgen steht derselbe Auftrag zweimal in der Liste: Schon der erste Versuch hatte geklappt, nur seine Antwort kam nicht an.',
      mentalModel:
        'Keine Antwort heißt nicht, dass nichts passiert ist. Stell dir vor jeder Wiederholung zwei Fragen. Kann Warten etwas ändern? Und schadet es, wenn die Anfrage doppelt ankommt? Lesen, Ersetzen und Löschen haben zweimal dieselbe Wirkung wie einmal; das nennt man idempotent. Ein POST hat diese Zusage nicht.',
      workedExample: {
        summary:
          'Die Werkstatt-API erlaubt 60 Anfragen pro Minute. Ein Programm fragt häufiger an.',
        annotations: [
          {
            step: 1,
            text: 'Auf die 61. Anfrage antwortet der Server mit 429 Too Many Requests und dem Header „Retry-After: 20“.',
          },
          {
            step: 2,
            text: 'Das Programm wartet mindestens 20 Sekunden, statt sofort erneut zu fragen.',
          },
          {
            step: 3,
            text: 'Nennt ein Server keine Wartezeit, verdoppelt das Programm seine Pause nach jedem Fehlversuch: 1, 2, 4, 8 Sekunden. Etwas Zufall dabei verhindert, dass viele Programme gleichzeitig wiederkommen.',
          },
          {
            step: 4,
            text: 'Nach einer festen Zahl von Versuchen gibt es auf und meldet den Fehler, statt endlos weiterzufragen.',
          },
        ],
        outcome:
          'Das Programm bleibt innerhalb der Grenze, und der Server bekommt Luft, statt unter lauter Wiederholungen zusammenzubrechen.',
      },
      reflectionPrompts: [
        'Wo hast du schon einmal zweimal auf „Absenden“ geklickt, weil nichts passierte, und was war die Folge?',
        'Welche Anfrage aus deinem Arbeitsalltag dürfte auf keinen Fall doppelt ankommen?',
      ],
      commonMistakes: [
        {
          mistake: 'Eine Anfrage nach 400, 401 oder 422 unverändert noch einmal senden.',
          why: 'Der Fehler steckt in der Anfrage selbst. Ohne Änderung kommt dieselbe Antwort zurück.',
          fix: 'Nur wiederholen, wenn Warten etwas ändern kann: bei 429, bei 503 oder wenn die Verbindung abbrach.',
        },
        {
          mistake: 'Ein POST nach einer Zeitüberschreitung blind wiederholen.',
          why: 'Vielleicht kam die erste Anfrage an und nur die Antwort ging verloren. Dann entsteht ein Doppel.',
          fix: 'Erst nachsehen, ob der Eintrag schon da ist. Manche APIs nehmen auch eine selbst gewählte Kennung an und erkennen die Wiederholung daran.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['ratenbegrenzung', 'sicher-wiederholen'],
      supportingConceptSlugs: ['http-statuscodes', 'http-methoden'],
      prerequisiteConceptSlugs: ['http-methoden', 'http-statuscodes'],
      exercises: [
        {
          slug: 'warten-aendern-nachsehen',
          type: 'CLASSIFICATION',
          title: 'Warten, ändern oder nachsehen?',
          prompt: 'Was ist nach jeder dieser Antworten der richtige nächste Schritt?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jeder Situation einen Schritt zu.',
            categories: [
              { id: 'warten', label: 'Warten, dann wiederholen' },
              { id: 'aendern', label: 'Anfrage ändern' },
              { id: 'nachsehen', label: 'Erst nachsehen' },
            ],
            items: [
              {
                id: 'r429',
                text: 'GET → 429 mit „Retry-After: 20“',
                correctCategoryId: 'warten',
                feedback: 'Der Server sagt selbst, wie lange: mindestens 20 Sekunden.',
              },
              {
                id: 'r400',
                text: 'POST → 400, der Body ist kein gültiges JSON',
                correctCategoryId: 'aendern',
                feedback: 'Solange der Body derselbe ist, bleibt auch die Antwort dieselbe.',
              },
              {
                id: 'timeout',
                text: 'POST eines neuen Auftrags → keine Antwort, Zeitüberschreitung',
                correctCategoryId: 'nachsehen',
                feedback:
                  'Der Auftrag könnte schon angelegt sein. Ein Blick in die Liste klärt es.',
              },
              {
                id: 'r503',
                text: 'GET → 503 Service Unavailable',
                correctCategoryId: 'warten',
                feedback:
                  'Der Server ist vorübergehend nicht bereit. Lesen darfst du gefahrlos erneut.',
              },
              {
                id: 'r401',
                text: 'GET → 401 Unauthorized',
                correctCategoryId: 'aendern',
                feedback: 'Es fehlt ein gültiger Schlüssel. Daran ändert Warten nichts.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Beantworte die beiden Fragen aus der Lektion: Kann Warten etwas ändern? Schadet ein Doppel?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Fast alle 4xx verlangen eine andere Anfrage. 429 ist die Ausnahme: Die Anfrage war in Ordnung, nur zu früh.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['ratenbegrenzung', 'sicher-wiederholen'],
        },
        {
          slug: 'pausen-verlaengern',
          type: 'ORDERING',
          title: 'Immer längere Pausen',
          prompt:
            'Eine API antwortet mehrmals mit 503 und nennt keine Wartezeit. Dein Programm darf es höchstens dreimal versuchen. Ordne den Ablauf.',
          payload: {
            kind: 'ordering',
            instruction: 'Bringe die Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'pause2', text: 'Etwa 2 Sekunden warten, dann der dritte Versuch: wieder 503' },
              { id: 'versuch1', text: 'Erster Versuch: 503' },
              { id: 'melden', text: 'Aufgeben und den Fehler melden' },
              { id: 'pause1', text: 'Etwa 1 Sekunde warten, dann der zweite Versuch: wieder 503' },
            ],
            correctOrder: ['versuch1', 'pause1', 'pause2', 'melden'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Werden die Pausen von Versuch zu Versuch kürzer oder länger?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['ratenbegrenzung'],
        },
        {
          slug: 'gefahrlos-zweimal',
          type: 'MULTIPLE_CHOICE',
          title: 'Gefahrlos zweimal',
          prompt:
            'Die Verbindung bricht ab, bevor eine Antwort kommt. Welche Anfragen darf ein Programm ohne Nachsehen noch einmal senden? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'get',
                text: 'GET /v1/auftraege?status=offen',
                feedback: 'Richtig. Lesen verändert nichts, egal wie oft.',
              },
              {
                id: 'post',
                text: 'POST /v1/auftraege mit einem neuen Auftrag',
                feedback: 'Kam die erste Anfrage an, entsteht jetzt ein zweiter Auftrag.',
              },
              {
                id: 'put',
                text: 'PUT /v1/auftraege/17 mit der vollständigen neuen Fassung',
                feedback:
                  'Richtig. Zweimal durch dasselbe ersetzt ergibt denselben Stand wie einmal.',
              },
              {
                id: 'delete',
                text: 'DELETE /v1/auftraege/17',
                feedback:
                  'Richtig. Der Auftrag ist danach weg, ob einmal oder zweimal gesendet. Beim zweiten Mal kann 404 kommen, die Wirkung bleibt dieselbe.',
              },
              {
                id: 'rechnung',
                text: 'POST /v1/rechnungen/8/versand',
                feedback: 'Die Kundin könnte dieselbe Rechnung zweimal bekommen.',
              },
            ],
            correctOptionIds: ['get', 'put', 'delete'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Stell dir vor, beide Anfragen kommen an. Ist der Stand danach ein anderer als nach einer?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['sicher-wiederholen'],
        },
        {
          slug: 'versand-ohne-antwort',
          type: 'TRANSFER',
          title: 'Versand ohne Antwort',
          prompt: 'Auf eine Versandanfrage kam keine Antwort. Wie geht der Ablauf weiter?',
          transferContext:
            'Eine Kette aus zwei APIs: Ein Sprachmodell schreibt den Text, eine zweite API verschickt ihn an echte Menschen.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Ablauf lässt jeden Morgen von einer KI-API einen Text entwerfen und schickt ihn nach der Freigabe per POST an eine Versand-API, die 400 Kundinnen und Kunden anschreibt. Heute gab es auf das POST keine Antwort, nur eine Zeitüberschreitung.',
            options: [
              {
                id: 'sofort',
                text: 'Das POST sofort wiederholen. Besser zweimal als gar nicht.',
                quality: 'problematic',
                feedback:
                  'Kam der erste Versuch an, bekommen 400 Menschen dieselbe Nachricht doppelt, und das lässt sich nicht zurückholen.',
              },
              {
                id: 'nachsehen',
                text: 'Über die Versand-API nachsehen, ob der Versand von heute schon angelegt ist, und nur sonst erneut senden.',
                quality: 'optimal',
                feedback:
                  'Richtig. Das Nachsehen ist ein GET und damit gefahrlos. Danach weißt du, ob ein zweiter Versuch nötig ist.',
              },
              {
                id: 'melden',
                text: 'Den Ablauf anhalten und eine Person benachrichtigen, die das klärt.',
                quality: 'acceptable',
                feedback:
                  'Sicher ist das, und ohne Möglichkeit zum Nachsehen auch richtig. Hier kann der Ablauf die Frage aber selbst beantworten.',
              },
              {
                id: 'naechster-tag',
                text: 'Nichts tun. Morgen läuft der Versand ja wieder.',
                quality: 'problematic',
                feedback:
                  'Dann bleibt offen, ob heute überhaupt etwas hinausging, und niemand erfährt davon.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Anfrage verrät dir gefahrlos, was beim ersten Versuch passiert ist?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 6,
          conceptSlugs: ['sicher-wiederholen'],
        },
      ],
    },
  ],
};
