import type { ModuleDraft } from '@/domain/content/schema';

/**
 * LP-12: KI verantwortungsvoll einsetzen. Vertrauliche Eingaben, geprüfte
 * Ergebnisse, die KI-Verordnung und KI-Kompetenz im Team.
 *
 * Steht bewusst direkt hinter dem Prompting: Wer prompten kann, setzt KI im
 * Arbeitsalltag ein, und genau dann braucht es diese Regeln. Das Modul kommt
 * ohne Programmierkenntnisse aus und ist der AI-Schritt von Weg B auf der
 * Lernpfade-Startseite.
 *
 * Rechtsstand und Quellen: docs/QUELLEN.md (LP-12), geprüft am 2. Dezember
 * 2026 an den Primärquellen auf EUR-Lex. Einstufung EVOLVING: Bei jeder
 * Änderung der KI-Verordnung oder spätestens zum nächsten Prüftermin neu
 * prüfen. Informations- und Lerninhalt, keine individuelle Rechtsberatung.
 */
export const kiVerantwortungModule: ModuleDraft = {
  slug: 'ki-verantwortung',
  title: 'KI verantwortungsvoll einsetzen',
  summary:
    'Vertrauliche Eingaben, geprüfte Ergebnisse, die KI-Verordnung und KI-Kompetenz im Team, ohne Programmierkenntnisse.',
  rationale:
    'Wer prompten kann, setzt KI bald im Arbeitsalltag ein. Bevor dabei Kundendaten oder ungeprüfte Zahlen das Haus verlassen, braucht es Regeln für den verantwortungsvollen Einsatz. Das Modul folgt deshalb direkt auf das Prompting. Es ist Informations- und Lerninhalt, keine individuelle Rechtsberatung; Stand der Rechtslage: 2. Dezember 2026.',
  prerequisiteModuleSlugs: ['prompting-grundlagen'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'was-in-den-prompt-darf',
      title: 'Was in den Prompt darf',
      learningObjectives: [
        'Du erkennst personenbezogene Daten, Zugangsdaten und Geschäftsgeheimnisse in einer geplanten Eingabe.',
        'Du kannst eine Eingabe so umformulieren, dass sie ohne vertrauliche Angaben auskommt.',
        'Du weißt, warum für Arbeitsaufgaben nur freigegebene KI-Werkzeuge in Frage kommen.',
      ],
      everydayProblem:
        'Eine Kundin beschwert sich per E-Mail. Die ganze Mail samt Name, Anschrift und Kundennummer in einen kostenlosen KI-Chat zu kopieren und um eine Antwort zu bitten, spart fünf Minuten und kann trotzdem ein Datenschutzverstoß sein.',
      mentalModel:
        'Behandle jede Eingabe in ein KI-Werkzeug wie eine E-Mail an einen externen Dienstleister: Was du dort nicht hineinschreiben dürftest, gehört auch nicht in den Prompt, es sei denn, deine Organisation hat das Werkzeug genau dafür freigegeben und mit dem Anbieter vertraglich abgesichert.',
      workedExample: {
        summary:
          'Dieselbe Hilfe bei einer Beschwerde, einmal mit und einmal ohne personenbezogene Daten.',
        annotations: [
          {
            step: 1,
            text: 'Ursprünglich geplant: die vollständige Beschwerde-Mail mit Name, Anschrift, E-Mail-Adresse und Kundennummer.',
          },
          {
            step: 2,
            text: 'Personenbezug entfernt: „Eine Kundin beschwert sich, dass ihre Lieferung zum zweiten Mal verspätet ist und sie die Ware für eine Feier gebraucht hätte.“',
          },
          {
            step: 3,
            text: 'Ziel und Ton ergänzt: „Formuliere eine Antwort, die sich entschuldigt, einen Gutschein über 10 Prozent anbietet und ohne Floskeln auskommt.“',
          },
          {
            step: 4,
            text: 'Name, Bestellnummer und Anrede setzt du erst im eigenen E-Mail-Programm ein.',
          },
        ],
        outcome:
          'Die Antwort ist genauso brauchbar, aber keine Angabe, die auf die Kundin schließen lässt, hat die Organisation verlassen.',
      },
      reflectionPrompts: [
        'Welche Angaben aus deinem Arbeitsalltag würdest du nie in eine E-Mail an Fremde schreiben, und landen sie trotzdem manchmal in einem Prompt?',
        'Weißt du, welche KI-Werkzeuge deine Organisation freigegeben hat und wen du fragen kannst?',
      ],
      commonMistakes: [
        {
          mistake: 'Den Namen durch „Kundin A“ ersetzen und die Daten damit für anonym halten.',
          why: 'Bleiben Kundennummer, Anschrift oder Bestelldetails stehen, lässt sich die Person weiterhin bestimmen. Pseudonymisierte Daten bleiben personenbezogene Daten im Sinne der DSGVO.',
          fix: 'Alle Angaben entfernen, die auf eine Person schließen lassen, oder ein Werkzeug nutzen, das für personenbezogene Daten freigegeben ist.',
        },
        {
          mistake: 'Ein privates KI-Konto für Arbeitsaufgaben verwenden.',
          why: 'Zwischen deiner Organisation und dem Anbieter besteht dann kein Vertrag, der regelt, was mit den Eingaben geschieht, etwa ob sie gespeichert oder zum Training genutzt werden.',
          fix: 'Für Arbeitsaufgaben nur die Werkzeuge nutzen, die deine Organisation freigegeben hat, und bei Unklarheit nachfragen.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['vertrauliche-eingaben'],
      supportingConceptSlugs: [],
      prerequisiteConceptSlugs: ['prompt-ziel-und-kontext'],
      exercises: [
        {
          slug: 'eingaben-einordnen',
          type: 'CLASSIFICATION',
          title: 'Was darf in den Prompt?',
          prompt:
            'Deine Organisation hat ein KI-Werkzeug für allgemeine Textarbeit freigegeben, aber nicht für personenbezogene oder besonders vertrauliche Daten. Ordne die geplanten Eingaben ein.',
          payload: {
            kind: 'classification',
            instruction: 'Wähle für jede Eingabe eine Kategorie.',
            categories: [
              {
                id: 'frei',
                label: 'Kann hinein',
                description: 'nichts Vertrauliches enthalten',
              },
              {
                id: 'bereinigen',
                label: 'Erst bereinigen',
                description: 'Personenbezug oder Vertrauliches vorher entfernen',
              },
              {
                id: 'nicht',
                label: 'Gehört nicht hinein',
                description: 'auch bereinigt nicht für dieses Werkzeug geeignet',
              },
            ],
            items: [
              {
                id: 'pressetext',
                text: 'Eine bereits veröffentlichte Pressemitteilung, die für die Website gekürzt werden soll',
                correctCategoryId: 'frei',
                feedback: 'Öffentlich zugänglich und ohne Personenbezug: unbedenklich.',
              },
              {
                id: 'beschwerde',
                text: 'Die Beschwerde-Mail einer Kundin mit Name, Anschrift und Kundennummer',
                correctCategoryId: 'bereinigen',
                feedback:
                  'Den Sachverhalt kannst du ohne die Angaben zur Person schildern, wie im Beispiel der Lektion.',
              },
              {
                id: 'krankmeldung',
                text: 'Die Krankmeldung eines Kollegen mit Diagnose, um eine Vertretung zu planen',
                correctCategoryId: 'nicht',
                feedback:
                  'Gesundheitsdaten sind besonders geschützt (Art. 9 DSGVO). Für die Vertretungsplanung braucht es die Diagnose ohnehin nicht.',
              },
              {
                id: 'passwort',
                text: 'Die Zugangsdaten zum Kundenportal, damit die KI einen Anmeldefehler nachstellt',
                correctCategoryId: 'nicht',
                feedback: 'Passwörter und Zugangsdaten gehören in kein KI-Werkzeug.',
              },
              {
                id: 'formulierung',
                text: 'Die Frage, wie man eine Preiserhöhung freundlich und klar ankündigt, ohne Kunde und Zahlen',
                correctCategoryId: 'frei',
                feedback: 'Eine allgemeine Formulierungsfrage enthält nichts Vertrauliches.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Würdest du die jeweilige Angabe einem fremden Dienstleister per E-Mail schicken?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Manche Angaben lassen sich entfernen, ohne dass die Aufgabe leidet. Bei anderen ist genau die vertrauliche Angabe der Kern der Aufgabe.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['vertrauliche-eingaben'],
        },
        {
          slug: 'privates-konto',
          type: 'SCENARIO_DECISION',
          title: 'Kein freigegebenes Werkzeug',
          prompt: 'Dein Team hat noch kein freigegebenes KI-Werkzeug. Wie gehst du vor?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein englischsprachiger Kundenvertrag soll bis morgen grob übersetzt werden. Eine Kollegin schlägt vor, ihn in ihr privates, kostenloses KI-Konto zu kopieren. Eine Freigabe für KI-Werkzeuge gibt es in eurer Abteilung noch nicht.',
            options: [
              {
                id: 'privat',
                text: 'Den Vertrag in das private Konto kopieren, das geht am schnellsten.',
                quality: 'problematic',
                feedback:
                  'Vertragsinhalte und Kundendaten verlassen die Organisation ohne vertragliche Absicherung. Was der Anbieter damit tut, regeln dann allein seine Nutzungsbedingungen.',
              },
              {
                id: 'nachfragen',
                text: 'Bei der Leitung oder der IT nach einem freigegebenen Weg fragen und den Vertrag bis dahin in kein KI-Werkzeug geben.',
                quality: 'optimal',
                feedback:
                  'Richtig. Vielleicht gibt es ein freigegebenes Übersetzungswerkzeug oder einen anderen Weg. Die Frage hilft zudem, die fehlende Freigabe insgesamt zu klären.',
              },
              {
                id: 'fachbegriff',
                text: 'Im privaten Konto nur einzelne Fachbegriffe ohne Vertragsinhalt nachschlagen.',
                quality: 'acceptable',
                feedback:
                  'Es verlässt nichts Vertrauliches das Haus. Ob private Konten für Arbeitsaufgaben überhaupt genutzt werden dürfen, solltest du trotzdem klären.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer regelt, was mit den Eingaben in einem privaten Konto geschieht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['vertrauliche-eingaben'],
        },
        {
          slug: 'wirklich-ohne-personenbezug',
          type: 'SINGLE_CHOICE',
          title: 'Wirklich ohne Personenbezug?',
          prompt: 'Welche Fassung enthält keine Angaben mehr, die auf die Kundin schließen lassen?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'kundennummer',
                text: '„Kundin K-48213 beschwert sich, dass ihre Lieferung zum zweiten Mal verspätet ist.“',
                feedback:
                  'Über die Kundennummer lässt sich die Person weiterhin bestimmen. Das ist Pseudonymisierung, keine Anonymisierung.',
              },
              {
                id: 'anschrift',
                text: '„Frau M. aus der Hauptstraße 3 beschwert sich, dass ihre Lieferung zum zweiten Mal verspätet ist.“',
                feedback: 'Initial und Anschrift reichen, um die Person zu bestimmen.',
              },
              {
                id: 'sachverhalt',
                text: '„Eine Kundin beschwert sich, dass ihre Lieferung zum zweiten Mal verspätet ist.“',
                feedback: 'Richtig. Der Sachverhalt bleibt, die Person ist nicht mehr bestimmbar.',
              },
            ],
            correctOptionId: 'sachverhalt',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Könnte jemand in deiner Organisation mit der Angabe herausfinden, um wen es geht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['vertrauliche-eingaben'],
        },
        {
          slug: 'prompt-ohne-personenbezug-reparieren',
          type: 'PROMPT_REPAIR',
          title: 'Eine Antwort ohne Namen',
          prompt:
            'Euer Werkzeug ist nicht für personenbezogene Daten freigegeben. Verbessere den Prompt.',
          payload: {
            kind: 'promptRepair',
            flawedPrompt:
              'Schreibe eine Antwort an Jonas Berg, Kundennummer 77120, Lindenweg 4. Seine Waschmaschine ist nach sechs Wochen ausgefallen.',
            flaws: [
              'Name, Kundennummer und Anschrift bestimmen eine Person.',
              'Das Ziel der Antwort fehlt.',
            ],
            options: [
              {
                id: 'kuerzel',
                text: 'Schreibe eine Antwort an J. B., Kundennummer 77120. Seine Waschmaschine ist nach sechs Wochen ausgefallen. Biete einen Reparaturtermin an.',
                quality: 'problematic',
                feedback:
                  'Das Kürzel hilft nicht. Über die Kundennummer lässt sich die Person weiter bestimmen.',
              },
              {
                id: 'allgemein',
                text: 'Schreibe eine freundliche Antwort auf eine Beschwerde.',
                quality: 'acceptable',
                feedback:
                  'Hier steht nichts Vertrauliches mehr. Ohne Anlass und Ziel wird die Antwort aber beliebig.',
              },
              {
                id: 'bereinigt',
                text: 'Schreibe eine freundliche Antwort an einen Kunden, dessen Waschmaschine nach sechs Wochen ausgefallen ist. Biete einen Reparaturtermin an.',
                quality: 'optimal',
                feedback:
                  'Richtig. Der Anlass bleibt, jede Angabe zur Person ist weg. Name und Nummer setzt du später selbst ein.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Angaben braucht das Werkzeug wirklich, um den Text zu schreiben?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Kürzel und Nummern bestimmen eine Person weiterhin. Der Anlass allein tut das nicht.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['vertrauliche-eingaben'],
        },
      ],
    },
    {
      slug: 'ergebnisse-pruefen-und-verantworten',
      title: 'Ergebnisse prüfen und verantworten',
      learningObjectives: [
        'Du kannst einschätzen, wie gründlich ein KI-Ergebnis je nach den Folgen eines Fehlers geprüft werden muss.',
        'Du weißt, dass die Verantwortung für ein Ergebnis bei dem Menschen bleibt, der es verwendet.',
      ],
      everydayProblem:
        'Eine KI fasst eine dreißigseitige Ausschreibung zusammen und nennt eine Abgabefrist. Die Zusammenfassung klingt präzise, die Frist stimmt aber nicht, und niemand hat in der Ausschreibung nachgesehen.',
      mentalModel:
        'Ein KI-Ergebnis ist der Entwurf einer sehr schnellen, aber unzuverlässigen Hilfskraft. Je größer die Folgen eines Fehlers, desto gründlicher prüfst du, und für das, was du weitergibst, stehst am Ende du selbst ein.',
      workedExample: {
        summary: 'Vier Aufgaben, vier Prüfstufen: Der Aufwand folgt den Folgen eines Fehlers.',
        annotations: [
          {
            step: 1,
            text: 'Ideen für den Namen eines internen Projekts: ein kurzer Blick genügt, ein Fehler kostet nichts.',
          },
          {
            step: 2,
            text: 'Antwort-E-Mail an einen Kunden: Inhalt, Ton und jede Zusage prüfen, denn was du schickst, gilt als Aussage der Organisation.',
          },
          {
            step: 3,
            text: 'Zahlen, Fristen, Zitate und Rechtsaussagen: an der Quelle nachprüfen, weil Sprachmodelle auch Falsches flüssig formulieren.',
          },
          {
            step: 4,
            text: 'Entscheidungen über Menschen, etwa über eine Bewerbung: Die KI darf höchstens zuarbeiten, entscheiden und begründen muss ein Mensch.',
          },
        ],
        outcome:
          'Nicht jedes Ergebnis braucht dieselbe Prüfung, aber jedes Ergebnis hat jemanden, der dafür einsteht.',
      },
      reflectionPrompts: [
        'Bei welcher deiner Aufgaben hätte ein unbemerkter KI-Fehler die größten Folgen?',
        'Woran erkennst du, dass du ein Ergebnis an der Quelle prüfen solltest, statt ihm zu vertrauen?',
      ],
      commonMistakes: [
        {
          mistake: 'Eine flüssige, selbstsichere Formulierung als Zeichen für Richtigkeit nehmen.',
          why: 'Sprachmodelle erzeugen wahrscheinliche Sprache und formulieren deshalb auch erfundene Fakten überzeugend (Halluzination).',
          fix: 'Zahlen, Fristen, Zitate und Rechtsaussagen immer an der Quelle prüfen, egal wie sicher die Antwort klingt.',
        },
        {
          mistake: '„Das hat die KI so geschrieben“ als Erklärung für einen Fehler anführen.',
          why: 'Wer ein Ergebnis übernimmt und weitergibt, macht es sich zu eigen. Die KI trägt keine Verantwortung.',
          fix: 'Nur weitergeben, was du selbst verstanden und im nötigen Umfang geprüft hast.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['menschliche-verantwortung'],
      supportingConceptSlugs: [],
      prerequisiteConceptSlugs: ['halluzination'],
      exercises: [
        {
          slug: 'pruefaufwand-ordnen',
          type: 'ORDERING',
          title: 'Wie gründlich prüfen?',
          prompt:
            'Ordne die KI-Ergebnisse nach dem Prüfaufwand, den sie brauchen: vom geringsten zum größten.',
          payload: {
            kind: 'ordering',
            instruction:
              'Ziehe die Ergebnisse in die richtige Reihenfolge, oben der geringste Aufwand.',
            items: [
              { id: 'protokoll', text: 'Entwurf einer internen Besprechungsnotiz' },
              { id: 'namen', text: 'Ideen für den Namen eines Teamausflugs' },
              {
                id: 'klausel',
                text: 'Zusammenfassung einer Haftungsklausel für die Geschäftsführung',
              },
              {
                id: 'liefertermin',
                text: 'Antwort an einen Kunden mit einem zugesagten Liefertermin',
              },
            ],
            correctOrder: ['namen', 'protokoll', 'liefertermin', 'klausel'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was passiert jeweils, wenn das Ergebnis einen Fehler enthält, und wen trifft er?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Intern und folgenlos zuerst, dann intern mit Folgen, dann extern mit Zusage, zuletzt Rechtsaussagen für eine Entscheidung.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['menschliche-verantwortung'],
        },
        {
          slug: 'frist-aus-zusammenfassung',
          type: 'SCENARIO_DECISION',
          title: 'Eine Frist aus der Zusammenfassung',
          prompt: 'Eine KI-Zusammenfassung nennt eine Abgabefrist. Was tust du?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Die KI fasst eine Ausschreibung zusammen: „Angebote sind bis zum 15. März einzureichen.“ Du willst die Frist in den Teamkalender eintragen und das Team informieren. Die Ausschreibung selbst hast du noch nicht geöffnet.',
            options: [
              {
                id: 'uebernehmen',
                text: 'Die Frist eintragen und das Team informieren, die Zusammenfassung klingt eindeutig.',
                quality: 'problematic',
                feedback:
                  'Eine eindeutig klingende Zahl kann trotzdem falsch sein. Eine verpasste Frist lässt sich nicht nachholen.',
              },
              {
                id: 'nachsehen',
                text: 'Die Frist in der Ausschreibung nachsehen und erst dann eintragen und weitergeben.',
                quality: 'optimal',
                feedback:
                  'Richtig. Fristen gehören zu den Angaben, die du immer an der Quelle prüfst.',
              },
              {
                id: 'mit-hinweis',
                text: 'Die Frist mit dem Zusatz „laut KI, bitte prüfen“ eintragen.',
                quality: 'acceptable',
                feedback:
                  'Ehrlich, aber die Prüfung wandert nur weiter, und oft fühlt sich danach niemand zuständig. Ein Blick in die Quelle kostet dich eine Minute.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was kostet die Prüfung, und was kostet ein Fehler?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['menschliche-verantwortung'],
        },
        {
          slug: 'immer-an-der-quelle',
          type: 'MULTIPLE_CHOICE',
          title: 'Was prüfst du immer an der Quelle?',
          prompt:
            'Welche Angaben aus einer KI-Antwort prüfst du immer an der Quelle, bevor du sie verwendest? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'frist',
                text: 'Eine Abgabefrist',
                feedback:
                  'Richtig. Eine falsche Frist hat oft Folgen, die sich nicht mehr korrigieren lassen.',
              },
              {
                id: 'zitat',
                text: 'Ein wörtliches Zitat aus einem Gesetz',
                feedback: 'Richtig. Sprachmodelle erfinden auch Zitate und Paragrafen.',
              },
              {
                id: 'umsatz',
                text: 'Die Umsatzzahl eines Wettbewerbers',
                feedback: 'Richtig. Zahlen sind ein typischer Ort für Halluzinationen.',
              },
              {
                id: 'formulierung',
                text: 'Ein Vorschlag für eine freundlichere Formulierung',
                feedback:
                  'Hier beurteilst du selbst, ob er passt. Eine Quelle gibt es dafür nicht.',
              },
              {
                id: 'gliederung',
                text: 'Ein Gliederungsvorschlag für eine Präsentation',
                feedback: 'Eine Gliederung prüfst du auf Brauchbarkeit, nicht an einer Quelle.',
              },
            ],
            correctOptionIds: ['frist', 'zitat', 'umsatz'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Bei welchen Angaben gibt es eine richtige Antwort, die irgendwo nachzulesen ist?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['menschliche-verantwortung'],
        },
        {
          slug: 'verantwortung-falscher-rabatt',
          type: 'TRANSFER',
          title: 'Der Fehler ist schon beim Kunden',
          prompt: 'Wie reagierst du?',
          transferContext: 'Die Verantwortung für ein Ergebnis, jetzt nachdem es verschickt ist.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Du hast ein Angebot mit KI-Hilfe geschrieben und verschickt. Der Rabatt ist falsch: 25 statt 15 Prozent. Der Kunde freut sich und möchte bestellen.',
            options: [
              {
                id: 'ki-schuld',
                text: 'Dem Kunden schreiben, dass die KI den Fehler gemacht hat und das Angebot deshalb nicht zählt.',
                quality: 'problematic',
                feedback:
                  'Verschickt hast du es. Der Hinweis auf die KI erklärt nichts und kostet Vertrauen.',
              },
              {
                id: 'einstehen',
                text: 'Den Fehler als eigenen benennen, mit der Leitung klären, was nun gilt, und Rabatte künftig vor dem Versand prüfen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Du stehst für das Ergebnis ein, und der nächste Fehler wird vorher bemerkt.',
              },
              {
                id: 'nur-korrigieren',
                text: 'Ein neues Angebot mit 15 Prozent schicken und nichts weiter dazu sagen.',
                quality: 'acceptable',
                feedback:
                  'Die Zahl stimmt jetzt. Der Kunde bleibt aber mit Fragen zurück, und dein Ablauf ist unverändert.',
              },
            ],
          },
          hints: [
            { level: 1, kind: 'impulse', text: 'Wer hat das Angebot verschickt?' },
            {
              level: 2,
              kind: 'concept',
              text: 'Was du weitergibst, machst du dir zu eigen. Dazu gehört auch, aus dem Fehler etwas zu ändern.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['menschliche-verantwortung'],
        },
      ],
    },
    {
      slug: 'ki-verordnung-ueberblick',
      title: 'Die KI-Verordnung im Überblick',
      learningObjectives: [
        'Du kannst die Rollen Anbieter und Betreiber nach der KI-Verordnung unterscheiden.',
        'Du kannst Einsatzbeispiele den Risikostufen der KI-Verordnung zuordnen.',
        'Du weißt, wann KI-erzeugte Inhalte nach Art. 50 offengelegt werden müssen.',
      ],
      everydayProblem:
        'In der Kaffeeküche heißt es mal „KI ist jetzt verboten“, mal „das betrifft nur die großen Tech-Konzerne“. Beides stimmt nicht, und wer im Team KI einsetzt, sollte wissen, was wirklich gilt.',
      mentalModel:
        'Die KI-Verordnung (Verordnung (EU) 2024/1689) regelt nach Risiko, nicht nach Technik: Wenige Praktiken sind verboten, bestimmte Einsatzbereiche gelten als hochriskant, für manche Inhalte gilt eine Pflicht zur Offenlegung, und für den Großteil alltäglicher Büroanwendungen verlangt sie vor allem KI-Kompetenz. Andere Gesetze wie die DSGVO gelten daneben weiter. Informations- und Lerninhalt, keine individuelle Rechtsberatung; Stand der Rechtslage: 2. Dezember 2026.',
      workedExample: {
        summary:
          'Ein KI-Werkzeug, vier Situationen: Rolle und Einsatzzweck entscheiden über die Pflichten.',
        annotations: [
          {
            step: 1,
            text: 'Ein Softwarehaus entwickelt ein KI-Werkzeug und bietet es unter eigenem Namen an: Es ist Anbieter (Art. 3 Nr. 3).',
          },
          {
            step: 2,
            text: 'Deine Organisation setzt das Werkzeug in eigener Verantwortung beruflich ein: Sie ist Betreiber (Art. 3 Nr. 4). Wer KI nur privat nutzt, ist kein Betreiber.',
          },
          {
            step: 3,
            text: 'Die Personalabteilung lässt damit Bewerbungen vorsortieren: Das ist ein Hochrisiko-Bereich (Anhang III Nr. 4). Die Pflichten dafür gelten nach der Änderung durch die Verordnung (EU) 2026/1744 ab dem 2. Dezember 2027.',
          },
          {
            step: 4,
            text: 'Das Marketing veröffentlicht ein täuschend echtes, KI-erzeugtes Video mit einer realen Person: Als Betreiber muss deine Organisation offenlegen, dass es künstlich erzeugt ist (Art. 50 Abs. 4, gilt seit 2. August 2026).',
          },
        ],
        outcome:
          'Dasselbe Werkzeug kann ohne besondere Pflichten, mit Offenlegungspflicht oder als Hochrisiko-System eingesetzt werden. Entscheidend ist der Zweck.',
      },
      reflectionPrompts: [
        'In welcher Rolle ist deine Organisation bei den KI-Werkzeugen, die ihr nutzt: Anbieter, Betreiber oder beides?',
        'Gibt es bei euch einen Einsatz, der in einen Hochrisiko-Bereich wie Personal oder Kreditvergabe fallen könnte?',
      ],
      commonMistakes: [
        {
          mistake: 'Annehmen, die KI-Verordnung betreffe nur Firmen, die KI entwickeln.',
          why: 'Auch Betreiber haben Pflichten, etwa zur KI-Kompetenz (Art. 4), zur Offenlegung von Deepfakes (Art. 50 Abs. 4) und beim Einsatz von Hochrisiko-Systemen (Art. 26).',
          fix: 'Für jeden Einsatz klären: Welche Rolle haben wir, und fällt der Zweck in einen geregelten Bereich?',
        },
        {
          mistake: 'Die Verbote für ein Thema halten, das den eigenen Arbeitsplatz nicht berührt.',
          why: 'Seit dem 2. Februar 2025 ist es zum Beispiel verboten, mit KI die Emotionen von Beschäftigten am Arbeitsplatz zu erkennen, außer aus medizinischen oder Sicherheitsgründen (Art. 5 Abs. 1 Buchst. f).',
          fix: 'Werkzeuge, die Stimmung, Mimik oder Stimme von Beschäftigten auswerten, vor jedem Einsatz rechtlich prüfen lassen.',
        },
      ],
      estimatedMinutes: 14,
      primaryConceptSlugs: ['ki-verordnung-risikostufen'],
      supportingConceptSlugs: ['menschliche-verantwortung'],
      prerequisiteConceptSlugs: ['ki-faehigkeiten-und-grenzen'],
      exercises: [
        {
          slug: 'risikostufen-zuordnen',
          type: 'CLASSIFICATION',
          title: 'Welche Stufe gilt?',
          prompt: 'Ordne jeden Einsatz der Stufe der KI-Verordnung zu, die für ihn maßgeblich ist.',
          payload: {
            kind: 'classification',
            instruction: 'Wähle für jeden Einsatz eine Stufe.',
            categories: [
              { id: 'verboten', label: 'Verboten', description: 'Art. 5' },
              { id: 'hochrisiko', label: 'Hochrisiko', description: 'Anhang III' },
              { id: 'offenlegen', label: 'Offenlegungspflicht', description: 'Art. 50' },
              {
                id: 'ohne',
                label: 'Keine besonderen Pflichten',
                description: 'außer KI-Kompetenz nach Art. 4',
              },
            ],
            items: [
              {
                id: 'mimik',
                text: 'Eine Software wertet per Kamera die Mimik der Beschäftigten im Callcenter aus, um ihre Stimmung zu messen.',
                correctCategoryId: 'verboten',
                feedback:
                  'Emotionserkennung am Arbeitsplatz ist verboten (Art. 5 Abs. 1 Buchst. f).',
              },
              {
                id: 'bewerbungen',
                text: 'Ein System sortiert eingehende Bewerbungen vor und schlägt vor, wer eingeladen wird.',
                correctCategoryId: 'hochrisiko',
                feedback:
                  'Einstellung und Auswahl von Bewerbenden ist ein Hochrisiko-Bereich (Anhang III Nr. 4).',
              },
              {
                id: 'kredit',
                text: 'Ein System bewertet die Kreditwürdigkeit von Privatpersonen.',
                correctCategoryId: 'hochrisiko',
                feedback:
                  'Kreditwürdigkeitsprüfung natürlicher Personen steht in Anhang III Nr. 5.',
              },
              {
                id: 'video',
                text: 'Ein täuschend echtes, KI-erzeugtes Video zeigt die Geschäftsführerin bei einer Rede, die sie nie gehalten hat, und wird veröffentlicht.',
                correctCategoryId: 'offenlegen',
                feedback:
                  'Ein Deepfake muss als künstlich erzeugt offengelegt werden (Art. 50 Abs. 4). Ohne Einverständnis der gezeigten Person können zudem andere Gesetze verletzt sein.',
              },
              {
                id: 'protokoll',
                text: 'Ein KI-Werkzeug schlägt Formulierungen für interne Besprechungsnotizen vor.',
                correctCategoryId: 'ohne',
                feedback:
                  'Die KI-Verordnung stellt hier keine besonderen Anforderungen, die KI-Kompetenz nach Art. 4 gilt trotzdem. Datenschutz und Vertraulichkeit bleiben ohnehin zu beachten.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Frag bei jedem Einsatz: Worum geht es, und wen betrifft das Ergebnis?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Hochrisiko-Bereiche sind Lebensbereiche mit großen Folgen für Menschen, etwa Arbeit, Bildung oder Kredit. Offenlegen heißt: Menschen sollen nicht über künstliche Inhalte getäuscht werden.',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 3,
          conceptSlugs: ['ki-verordnung-risikostufen'],
        },
        {
          slug: 'rolle-betreiber',
          type: 'SINGLE_CHOICE',
          title: 'Welche Rolle hat deine Organisation?',
          prompt:
            'Deine Organisation lizenziert ein fertiges KI-Übersetzungswerkzeug eines Softwarehauses und setzt es im Kundenservice ein. Welche Rolle hat sie nach der KI-Verordnung?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'anbieter',
                text: 'Anbieter, weil sie das Werkzeug ihrer Kundschaft gegenüber einsetzt.',
                feedback:
                  'Anbieter ist, wer ein KI-System entwickelt oder entwickeln lässt und unter eigenem Namen in Verkehr bringt. Das tut hier das Softwarehaus.',
              },
              {
                id: 'betreiber',
                text: 'Betreiber, weil sie das System in eigener Verantwortung beruflich einsetzt.',
                feedback: 'Richtig (Art. 3 Nr. 4).',
              },
              {
                id: 'keine',
                text: 'Keine, weil das Werkzeug gekauft ist und die Pflichten beim Softwarehaus liegen.',
                feedback:
                  'Auch Betreiber haben Pflichten, zum Beispiel Maßnahmen zur KI-Kompetenz ihres Personals (Art. 4).',
              },
            ],
            correctOptionId: 'betreiber',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer hat das Werkzeug entwickelt, und wer nutzt es?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['ki-verordnung-risikostufen'],
        },
        {
          slug: 'offenlegung-was-gilt',
          type: 'MULTIPLE_CHOICE',
          title: 'Was musst du offenlegen?',
          prompt:
            'Deine Organisation veröffentlicht oder nutzt diese Inhalte. Wo muss sie nach Art. 50 Abs. 4 offenlegen, dass der Inhalt künstlich erzeugt ist? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'video',
                text: 'Ein täuschend echtes, KI-erzeugtes Video, in dem eine bekannte Sportlerin euer Produkt lobt',
                feedback:
                  'Richtig. Es zeigt eine reale Person täuschend echt. Ob ihr sie überhaupt so zeigen dürft, ist eine weitere Frage.',
              },
              {
                id: 'notiz',
                text: 'Eine interne Notiz, die ein KI-Werkzeug sprachlich geglättet hat',
                feedback:
                  'Die Vorschrift zielt auf täuschend echte Inhalte und auf bestimmte veröffentlichte Texte. Eine interne Notiz ist beides nicht.',
              },
              {
                id: 'foto',
                text: 'Ein echtes Foto vom Sommerfest, bei dem ihr nur die Helligkeit angehoben habt',
                feedback:
                  'Das Foto zeigt weiter, was wirklich war. Täuschend echt erzeugt ist daran nichts.',
              },
              {
                id: 'ton',
                text: 'Eine KI-erzeugte Tonaufnahme, in der eure Geschäftsführerin etwas sagt, das sie nie gesagt hat',
                feedback:
                  'Richtig. Auch eine Stimme kann täuschend echt sein. Die Pflicht gilt nicht nur für Bilder.',
              },
            ],
            correctOptionIds: ['video', 'ton'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wo könnte jemand glauben, eine reale Person habe das wirklich gesagt oder getan?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 4,
          conceptSlugs: ['ki-verordnung-risikostufen'],
        },
        {
          slug: 'stimmung-der-beschaeftigten',
          type: 'SCENARIO_DECISION',
          title: 'Ein Angebot zur Stimmungsanalyse',
          prompt: 'Ein Softwarehaus bietet deiner Teamleitung ein Werkzeug an. Wie reagiert ihr?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Das Werkzeug wertet in Kundengesprächen die Stimme der Beschäftigten im Kundenservice aus und zeigt der Teamleitung, wie gestresst oder gereizt jemand wirkt. Es soll „nur dem Coaching dienen“.',
            options: [
              {
                id: 'coaching',
                text: 'Einsetzen, weil es nur dem Coaching dient und niemandem schadet.',
                quality: 'problematic',
                feedback:
                  'Emotionen von Beschäftigten am Arbeitsplatz mit KI zu erkennen ist seit dem 2. Februar 2025 verboten, außer aus medizinischen oder Sicherheitsgründen (Art. 5 Abs. 1 Buchst. f). Der gute Zweck ändert daran nichts.',
              },
              {
                id: 'einwilligung',
                text: 'Nur bei Beschäftigten einsetzen, die schriftlich einwilligen.',
                quality: 'problematic',
                feedback:
                  'Das Verbot kennt keine Ausnahme für Einwilligung, nur für medizinische oder Sicherheitsgründe.',
              },
              {
                id: 'ablehnen',
                text: 'Das Angebot ablehnen und bei Zweifeln an ähnlichen Werkzeugen die Rechtsabteilung oder den Datenschutz fragen.',
                quality: 'optimal',
                feedback: 'Richtig. Das Werkzeug fällt unter eine verbotene Praktik.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was wertet das Werkzeug aus, und bei wem?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['ki-verordnung-risikostufen'],
        },
      ],
    },
    {
      slug: 'ki-kompetenz-im-unternehmen',
      title: 'KI-Kompetenz im Unternehmen',
      learningObjectives: [
        'Du kannst wiedergeben, was Art. 4 der KI-Verordnung in der geltenden Fassung von Organisationen verlangt.',
        'Du kannst wirksame Maßnahmen zur KI-Kompetenz von bloßen Formalien unterscheiden.',
      ],
      everydayProblem:
        'Eine Firma verschickt eine Rundmail „Bitte KI verantwortungsvoll nutzen“ und hält das Thema damit für erledigt. Danach weiß niemand, welche Werkzeuge erlaubt sind und was nicht hineingehört.',
      mentalModel:
        'Art. 4 der KI-Verordnung gilt seit dem 2. Februar 2025, seit dem 27. Juli 2026 in der Fassung der Verordnung (EU) 2026/1744: Anbieter und Betreiber ergreifen Maßnahmen, um die KI-Kompetenz ihres Personals zu fördern, passend zu Vorwissen, Erfahrung, Einsatzkontext und den Personen, die von der KI betroffen sind. Ein bestimmtes Niveau müssen sie nicht garantieren. KI-Kompetenz heißt dabei mehr als Bedienwissen: auch Chancen, Risiken und mögliche Schäden zu kennen (Art. 3 Nr. 56).',
      workedExample: {
        summary: 'Ein Maßnahmenpaket für die KI-Kompetenz eines Vertriebsteams.',
        annotations: [
          {
            step: 1,
            text: 'Bestandsaufnahme: Welche KI-Werkzeuge nutzt wer wofür, auch innerhalb von Programmen, die das Team schon kennt?',
          },
          {
            step: 2,
            text: 'Freigaben festlegen: welche Werkzeuge, welche Daten, wer bei Fragen hilft (siehe Lektion „Was in den Prompt darf“).',
          },
          {
            step: 3,
            text: 'Schulung passend zur Rolle: im Vertrieb Prompting, Prüfen von Ergebnissen und Vertraulichkeit; in der Personalabteilung zusätzlich die Hochrisiko-Themen.',
          },
          {
            step: 4,
            text: 'Festhalten, wer wann was gelernt hat, und bei neuen Werkzeugen oder geänderter Rechtslage auffrischen. Das hilft auch, die Maßnahmen später nachzuweisen.',
          },
        ],
        outcome:
          'Rollenbezogen, nachvollziehbar und wiederkehrend: So wird aus einer Pflicht eine echte Fähigkeit des Teams.',
      },
      reflectionPrompts: [
        'Welche Maßnahme zur KI-Kompetenz fehlt in deinem Team am meisten?',
        'Woran würdest du merken, dass eine Schulung tatsächlich etwas verändert hat?',
      ],
      commonMistakes: [
        {
          mistake:
            'Eine einmalige Pflichtschulung, die für alle gleich ist, für ausreichend halten.',
          why: 'Art. 4 verlangt Maßnahmen, die Vorwissen, Einsatzkontext und betroffene Personen berücksichtigen. Eine Personalabteilung braucht anderes Wissen als ein Grafikteam.',
          fix: 'Inhalte nach Rolle und Einsatz zuschneiden und bei neuen Werkzeugen auffrischen.',
        },
        {
          mistake: 'Aus der geänderten Fassung von Art. 4 schließen, dass nichts mehr zu tun ist.',
          why: 'Die Pflicht, Maßnahmen zu ergreifen, besteht weiter. Fehler durch ungeschultes Personal bleiben zudem ein Risiko für Datenschutz, Vertraulichkeit und Haftung.',
          fix: 'Maßnahmen planen, umsetzen und festhalten, wie im Beispiel der Lektion.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['ki-kompetenz'],
      supportingConceptSlugs: ['vertrauliche-eingaben', 'ki-verordnung-risikostufen'],
      prerequisiteConceptSlugs: ['ki-verordnung-risikostufen'],
      exercises: [
        {
          slug: 'wirksame-massnahmen',
          type: 'MULTIPLE_CHOICE',
          title: 'Was fördert KI-Kompetenz wirklich?',
          prompt: 'Welche Maßnahmen fördern die KI-Kompetenz eines Teams wirksam? Mehrfachauswahl.',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'rollenschulung',
                text: 'Eine Schulung passend zur Rolle, mit Übungen an typischen, bereinigten Aufgaben aus dem Arbeitsalltag',
                feedback:
                  'Richtig. Sie berücksichtigt Einsatzkontext und Vorwissen, wie Art. 4 es vorsieht.',
              },
              {
                id: 'freigabeliste',
                text: 'Eine Übersicht der freigegebenen Werkzeuge und Daten mit einer Ansprechperson für Fragen',
                feedback:
                  'Richtig. Klare Freigaben machen verantwortungsvollen Einsatz im Alltag erst möglich.',
              },
              {
                id: 'rundmail',
                text: 'Eine einmalige Rundmail mit der Bitte, KI verantwortungsvoll zu nutzen',
                feedback: 'Ein Appell ohne Inhalt vermittelt weder Wissen noch Regeln.',
              },
              {
                id: 'auffrischung',
                text: 'Eine Auffrischung, sobald neue Werkzeuge eingeführt werden oder sich die Rechtslage ändert',
                feedback: 'Richtig. KI-Kompetenz veraltet mit den Werkzeugen und Regeln.',
              },
              {
                id: 'verbot',
                text: 'KI-Nutzung grundsätzlich verbieten und das Thema nicht weiter behandeln',
                feedback:
                  'Ein Verbot ersetzt keine Kompetenz. KI steckt zunehmend auch in Software, die ihr schon nutzt, und das Team braucht trotzdem Wissen über Chancen und Risiken.',
              },
            ],
            correctOptionIds: ['rollenschulung', 'freigabeliste', 'auffrischung'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was weiß ein Teammitglied nach der jeweiligen Maßnahme mehr als vorher?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['ki-kompetenz'],
        },
        {
          slug: 'kompetenz-massnahmen-ordnen',
          type: 'ORDERING',
          title: 'Erst wissen, dann schulen',
          prompt: 'In welcher Reihenfolge gehst du vor?',
          payload: {
            kind: 'ordering',
            instruction: 'Jeder Schritt braucht das Ergebnis des vorigen.',
            items: [
              {
                id: 'freigabe',
                text: 'Für diese Werkzeuge festlegen, was erlaubt ist und welche Daten hineindürfen',
              },
              {
                id: 'festhalten',
                text: 'Festhalten, wer was gelernt hat, und bei Änderungen auffrischen',
              },
              { id: 'bestand', text: 'Erfassen, welche KI-Werkzeuge wer wofür nutzt' },
              {
                id: 'schulung',
                text: 'Jedes Team passend zu seinen Aufgaben und den Freigaben schulen',
              },
            ],
            correctOrder: ['bestand', 'freigabe', 'schulung', 'festhalten'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was musst du wissen, bevor du über Freigaben entscheiden kannst?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['ki-kompetenz'],
        },
        {
          slug: 'art4-heute',
          type: 'SINGLE_CHOICE',
          title: 'Was Art. 4 heute verlangt',
          prompt:
            'Was verlangt Art. 4 der KI-Verordnung in der seit dem 27. Juli 2026 geltenden Fassung?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'zertifikat',
                text: 'Wer KI beruflich nutzt, muss ein Zertifikat über ein bestimmtes Kompetenzniveau vorweisen.',
                feedback: 'Ein bestimmtes Niveau oder ein Zertifikat schreibt Art. 4 nicht vor.',
              },
              {
                id: 'massnahmen',
                text: 'Anbieter und Betreiber ergreifen Maßnahmen, um die KI-Kompetenz ihres Personals zu fördern, passend zu Vorwissen und Einsatzkontext.',
                feedback:
                  'Richtig. So steht es in Art. 4 Abs. 1 in der Fassung der Verordnung (EU) 2026/1744.',
              },
              {
                id: 'gestrichen',
                text: 'Nichts mehr, Art. 4 wurde gestrichen.',
                feedback:
                  'Art. 4 wurde neu gefasst, nicht gestrichen. Die Pflicht, Maßnahmen zu ergreifen, besteht weiter.',
              },
            ],
            correctOptionId: 'massnahmen',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wurde die Pflicht abgeschafft oder nur anders gefasst?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['ki-kompetenz'],
        },
        {
          slug: 'rundmail-genuegt',
          type: 'SCENARIO_DECISION',
          title: 'Genügt die Rundmail?',
          prompt:
            'Die Geschäftsführung fragt dich, ob nach der Änderung von Art. 4 eine Rundmail genügt.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Die Geschäftsführung hat gelesen, dass Art. 4 der KI-Verordnung abgeschwächt wurde. Ihr Vorschlag: eine Rundmail mit der Bitte um verantwortungsvolle KI-Nutzung, sonst nichts. Im Vertrieb und in der Personalabteilung werden KI-Werkzeuge bereits täglich genutzt.',
            options: [
              {
                id: 'genuegt',
                text: 'Zustimmen: Seit der Änderung muss kein bestimmtes Niveau erreicht werden, also genügt jede Form.',
                quality: 'problematic',
                feedback:
                  'Kein bestimmtes Niveau garantieren zu müssen heißt nicht, dass keine Maßnahmen nötig sind. Eine Rundmail fördert keine Kompetenz.',
              },
              {
                id: 'massnahmen',
                text: 'Rollenbezogene Maßnahmen vorschlagen: Freigaben für Werkzeuge und Daten, Schulung je Team, Auffrischung und eine kurze Dokumentation.',
                quality: 'optimal',
                feedback:
                  'Richtig. Das erfüllt Art. 4 nachvollziehbar und senkt zugleich die Risiken für Datenschutz und Vertraulichkeit, besonders in der Personalabteilung.',
              },
              {
                id: 'test',
                text: 'Die Rundmail ergänzen um einen jährlichen Wissenstest ohne Schulung.',
                quality: 'acceptable',
                feedback:
                  'Ein Test zeigt Lücken, schließt sie aber nicht. Ohne Schulung und Freigaben bleibt das Team mit den Fragen allein.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was genau wurde an Art. 4 geändert, und was ist geblieben?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['ki-kompetenz'],
        },
      ],
    },
  ],
};
