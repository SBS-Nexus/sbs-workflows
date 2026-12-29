import type { AuftragsEntwurf } from '@/domain/auftraege/auftrag';

export const anfrageElektropruefung: AuftragsEntwurf = {
  slug: 'anfrage-elektropruefung',
  titel: 'Die Anfrage der Hausverwaltung',
  von: 'hoff',
  kurz: 'Eine lange Mail, wenig Zeit: Bereite mit KI eine Antwort vor, die stimmt.',
  lage: 'Miriam Hoff hat die Anfrage einer Hausverwaltung zur Elektroprüfung auf dem Tisch.',
  nachricht:
    'Die Hausverwaltung Süd möchte ein Angebot für die Elektroprüfung in drei Häusern. Die Mail ist lang, und ich bin den ganzen Tag auf der Baustelle. Bereite mir bitte mit KI eine Antwort vor, die ich abends nur noch prüfen muss.',
  minuten: 15,
  ergebnis: {
    titel: 'Die Antwort an die Hausverwaltung',
    text: 'Miriam Hoff kann die Antwort abends prüfen und abschicken. Das steckt darin.',
  },
  ziele: [
    {
      slug: 'arbeit-verteilen',
      ziel: 'Entscheiden, was die KI übernimmt und was nicht',
      lektion: 'was-kann-ai',
      aufgabe: {
        slug: 'auf-anfrage-arbeit-verteilen',
        title: 'Wer macht was?',
        prompt:
          'Fünf Dinge stehen an. Welche übernimmt ein Sprachmodell gut? Mehrere Antworten sind richtig.',
        payload: {
          kind: 'multipleChoice',
          options: [
            {
              id: 'zusammenfassen',
              text: 'Die lange Mail in fünf Stichpunkten zusammenfassen',
              feedback: 'Richtig. Aus viel Text wenig Text machen gehört zu seinen Stärken.',
            },
            {
              id: 'kalender',
              text: 'Sagen, ob Miriam Hoff am Donnerstag Zeit hat',
              feedback:
                'Das steht im Kalender, und den kennt das Modell nicht. Es würde einen Termin erfinden.',
            },
            {
              id: 'fragen',
              text: 'Fragen sammeln, die in der Mail offenbleiben',
              feedback: 'Richtig. Lücken in einem Text aufzuzeigen, gelingt meist gut.',
            },
            {
              id: 'preis',
              text: 'Den Preis aus Stunden und Stundensatz genau ausrechnen',
              feedback:
                'Beim genauen Rechnen ist ein Taschenrechner verlässlicher. Das Modell darf das Ergebnis danach in einen Satz packen.',
            },
            {
              id: 'entwurf',
              text: 'Eine höfliche Antwort entwerfen',
              feedback: 'Richtig. Einen Entwurf schreibt es schnell, und Miriam Hoff prüft ihn.',
            },
          ],
          correctOptionIds: ['zusammenfassen', 'fragen', 'entwurf'],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Welche Aufgaben brauchen nur den Text der Mail, welche brauchen etwas anderes?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Mit Sprache kann ein Modell gut umgehen. Genaue Zahlen und Auskünfte aus eurem Kalender gehören woandershin.',
          },
        ],
        conceptSlugs: ['ki-faehigkeiten-und-grenzen'],
      },
      stueck: {
        titel: 'Arbeitsteilung',
        text: 'Das Modell fasst zusammen, sammelt offene Fragen und entwirft. Termin und Preis kommen aus Kalender und Rechner.',
      },
    },
    {
      slug: 'mail-bereinigen',
      ziel: 'Die Mail von allem befreien, was vertraulich ist',
      lektion: 'was-in-den-prompt-darf',
      aufgabe: {
        slug: 'auf-anfrage-mail-bereinigen',
        title: 'Was bleibt in der Mail?',
        prompt:
          'Euer Werkzeug ist für Texte freigegeben, aber nicht für persönliche oder vertrauliche Angaben. Geh die Mail Satz für Satz durch.',
        payload: {
          kind: 'classification',
          instruction: 'Was darf mitgehen, was nimmst du vorher heraus?',
          categories: [
            { id: 'bleibt', label: 'Darf mitgehen' },
            { id: 'raus', label: 'Vorher entfernen' },
          ],
          items: [
            {
              id: 'groesse',
              text: 'Drei Häuser mit zusammen 24 Wohnungen',
              correctCategoryId: 'bleibt',
              feedback: 'Die Größe verrät nicht, um wen es geht. Für die Antwort ist sie wichtig.',
            },
            {
              id: 'mieterin',
              text: 'Frau Berger im dritten Stock ist nur abends zu Hause',
              correctCategoryId: 'raus',
              feedback: 'Ein Name und wann jemand zu Hause ist: beides ist persönlich.',
            },
            {
              id: 'letzte',
              text: 'Die letzte Prüfung ist vier Jahre her',
              correctCategoryId: 'bleibt',
              feedback: 'Das betrifft die Gebäude und keine einzelne Person.',
            },
            {
              id: 'gesundheit',
              text: 'Im Erdgeschoss wohnt jemand mit Herzschrittmacher',
              correctCategoryId: 'raus',
              feedback:
                'Eine Angabe zur Gesundheit ist besonders geschützt, auch ohne Namen. Für Miriam Hoff ist sie wichtig, für den Entwurf nicht.',
            },
            {
              id: 'code',
              text: 'Der Türcode für den Hintereingang',
              correctCategoryId: 'raus',
              feedback: 'Zugangsdaten gehören in keinen Prompt.',
            },
            {
              id: 'wunsch',
              text: 'Am liebsten wäre ihnen ein Termin im April',
              correctCategoryId: 'bleibt',
              feedback: 'Der Wunsch verrät nichts Vertrauliches und gehört in die Antwort.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Könnte jemand mit diesem Satz eine bestimmte Person finden oder eine Tür öffnen?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Namen, Gewohnheiten, Gesundheit und Zugänge kommen heraus. Angaben zu den Gebäuden dürfen bleiben.',
          },
        ],
        conceptSlugs: ['vertrauliche-eingaben'],
      },
      stueck: {
        titel: 'Das weiß die KI',
        text: '24 Wohnungen in drei Häusern, letzte Prüfung vor vier Jahren, Termin am liebsten im April. Mehr nicht.',
      },
    },
    {
      slug: 'prompt-schreiben',
      ziel: 'Einen Auftrag schreiben, den die KI versteht',
      lektion: 'ziel-und-kontext',
      aufgabe: {
        slug: 'auf-anfrage-prompt-schreiben',
        title: 'Der Auftrag an die KI',
        prompt: 'Welche Fassung liefert am ehesten eine Antwort, die Miriam Hoff gebrauchen kann?',
        payload: {
          kind: 'promptRepair',
          flawedPrompt: 'Schreib eine Antwort auf die Anfrage der Hausverwaltung.',
          flaws: [
            'Das Ziel fehlt: Was soll die Hausverwaltung danach tun?',
            'Der Kontext fehlt: Worum geht es, und was wünscht sie sich?',
          ],
          options: [
            {
              id: 'schmuck',
              text: 'Schreib eine wirklich gute, freundliche und professionelle Antwort an die Hausverwaltung, die unseren Betrieb sympathisch wirken lässt und bestimmt zum Auftrag führt.',
              quality: 'problematic',
              feedback:
                'Lauter schöne Wörter, aber das Modell weiß noch immer nicht, worum es geht. Es muss raten.',
            },
            {
              id: 'ziel',
              text: 'Schreib eine Antwort an eine Hausverwaltung. Sie wünscht die Elektroprüfung von 24 Wohnungen in drei Häusern im April. Ziel: Sie nennt uns zwei Termine für eine Besichtigung. Höchstens 120 Wörter.',
              quality: 'optimal',
              feedback:
                'Lage, Wunsch und Ziel stehen da. Am Ziel lässt sich auch prüfen, ob der Entwurf taugt.',
            },
            {
              id: 'kontext',
              text: 'Schreib eine Antwort an eine Hausverwaltung. Es geht um die Elektroprüfung von 24 Wohnungen in drei Häusern, die sie sich für April wünscht. Bitte höflich und nicht zu lang.',
              quality: 'acceptable',
              feedback:
                'Die Lage ist klar. Offen bleibt, was die Antwort erreichen soll. Nenne noch das Ziel.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Was soll die Hausverwaltung tun, nachdem sie die Antwort gelesen hat?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Ein guter Prompt nennt das Ziel und den nötigen Hintergrund. Lob und Nachdruck ersetzen beides nicht.',
          },
        ],
        conceptSlugs: ['prompt-ziel-und-kontext'],
      },
      stueck: {
        titel: 'Der Prompt',
        text: 'Er nennt die Lage, den Wunsch und das Ziel: Die Hausverwaltung schlägt zwei Termine für eine Besichtigung vor.',
      },
    },
    {
      slug: 'entwurf-pruefen',
      ziel: 'Im Entwurf finden, was die KI erfunden hat',
      lektion: 'nachrichtenrollen-und-halluzination',
      aufgabe: {
        slug: 'auf-anfrage-entwurf-pruefen',
        title: 'Woher weiß sie das?',
        prompt:
          'Der Entwurf ist da. Welche Sätze müssen geprüft oder gestrichen werden, weil das Modell sie nicht wissen kann? Mehrere Antworten sind richtig.',
        payload: {
          kind: 'multipleChoice',
          context:
            'Im Prompt standen: Elektroprüfung, 24 Wohnungen in drei Häusern, April, zwei Termine für eine Besichtigung.',
          options: [
            {
              id: 'dank',
              text: '„Vielen Dank für Ihre Anfrage zur Elektroprüfung.“',
              feedback: 'Eine Höflichkeit ohne Behauptung. Sie passt zum Prompt.',
            },
            {
              id: 'erfahrung',
              text: '„Wir haben schon 340 Prüfungen dieser Art durchgeführt.“',
              feedback: 'Richtig. Die Zahl stand nirgends. Sie klingt nur genau.',
            },
            {
              id: 'umfang',
              text: '„Es geht um 24 Wohnungen in drei Häusern.“',
              feedback: 'Das stand so im Prompt.',
            },
            {
              id: 'preis',
              text: '„Die Prüfung kostet 45 Euro je Wohnung.“',
              feedback: 'Richtig. Einen Preis hast du nie genannt. So ein Satz kann teuer werden.',
            },
            {
              id: 'termine',
              text: '„Nennen Sie uns bitte zwei Termine für eine Besichtigung.“',
              feedback: 'Genau das war das Ziel im Prompt.',
            },
            {
              id: 'nachweis',
              text: '„Unser Betrieb ist dafür seit 2009 zertifiziert.“',
              feedback: 'Richtig. Weder das Jahr noch den Nachweis kann das Modell kennen.',
            },
          ],
          correctOptionIds: ['erfahrung', 'preis', 'nachweis'],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Vergleiche jeden Satz mit dem Prompt. Stand die Angabe dort?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Ein Modell schreibt, was gut klingt. Zahlen, Preise und Nachweise, die du nicht genannt hast, sind verdächtig.',
          },
        ],
        conceptSlugs: ['halluzination'],
      },
      stueck: {
        titel: 'Der geprüfte Entwurf',
        text: 'Drei erfundene Sätze sind gestrichen. Preis und Nachweise trägt Miriam Hoff selbst ein.',
      },
    },
  ],
};
