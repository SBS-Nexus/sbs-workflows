import type { AuftragsEntwurf } from '@/domain/auftraege/auftrag';

export const anfragenAnlegen: AuftragsEntwurf = {
  slug: 'anfragen-anlegen',
  titel: 'Aus der Mail in die Auftragsliste',
  von: 'storz',
  kurz: 'Schluss mit dem Abtippen: Ein Programm bereitet vor, Katrin Storz gibt frei.',
  lage: 'Katrin Storz lässt ein Programm Anfragen aus Mails in die Auftragsliste übertragen.',
  nachricht:
    'Jeden Abend tippe ich Anfragen aus den Mails in die Auftragsliste. Ein Programm soll das vorbereiten: Anliegen, Dringlichkeit und Wunschtermin auslesen und den Auftrag über die API anlegen. Angelegt wird aber nichts, was ich nicht gesehen habe.',
  minuten: 20,
  ergebnis: {
    titel: 'Der Ablauf des Programms',
    text: 'Katrin Storz hat abends eine Liste zum Durchsehen statt einer Stunde Tipparbeit. So läuft es ab.',
  },
  ziele: [
    {
      slug: 'antworten-deuten',
      ziel: 'Auf jede Antwort des Servers richtig reagieren',
      lektion: 'fehler-grenzen-wiederholungen',
      aufgabe: {
        slug: 'auf-anlegen-antworten-deuten',
        title: 'Der Server antwortet',
        prompt:
          'Dein Programm schickt POST /v1/auftraege, um einen Auftrag anzulegen. Wie geht es nach jeder Antwort weiter?',
        payload: {
          kind: 'classification',
          instruction: 'Ordne jeder Antwort den nächsten Schritt zu.',
          categories: [
            { id: 'fertig', label: 'Weiter, es hat geklappt' },
            { id: 'korrigieren', label: 'Eigene Anfrage korrigieren' },
            { id: 'warten', label: 'Warten und später noch einmal' },
          ],
          items: [
            {
              id: 'angelegt',
              text: '201 Created, dazu die Adresse /v1/auftraege/13',
              correctCategoryId: 'fertig',
              feedback: 'Der Auftrag ist angelegt, und du kennst seine Adresse.',
            },
            {
              id: 'feld',
              text: '400 Bad Request, das Feld anliegen fehlt',
              correctCategoryId: 'korrigieren',
              feedback: 'Dieselbe Anfrage scheitert wieder. Erst muss das Feld hinein.',
            },
            {
              id: 'zuviele',
              text: '429 Too Many Requests',
              correctCategoryId: 'warten',
              feedback: 'Die Anfrage war in Ordnung, nur kamen zu viele auf einmal.',
            },
            {
              id: 'adresse',
              text: '404 Not Found, /v1/auftrag gibt es nicht',
              correctCategoryId: 'korrigieren',
              feedback: 'In der Adresse fehlt ein Teil. Warten ändert daran nichts.',
            },
            {
              id: 'ausfall',
              text: '503 Service Unavailable',
              correctCategoryId: 'warten',
              feedback:
                'Der Server ist gerade nicht bereit. Vor dem zweiten POST sieht das Programm nach, ob der Auftrag schon da ist.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Liegt es an deiner Anfrage, am Server oder an der Menge?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Codes mit 2 am Anfang heißen geklappt, mit 4 meist: Anfrage ansehen. Eine 429 und eine 503 gehen oft von selbst vorbei.',
          },
        ],
        conceptSlugs: ['http-statuscodes', 'sicher-wiederholen'],
      },
      stueck: {
        titel: 'Der Anschluss',
        text: 'Bei 201 geht es weiter, bei 400 und 404 meldet das Programm den Fehler, bei 429 und 503 wartet es.',
      },
    },
    {
      slug: 'kosten-rechnen',
      ziel: 'Ausrechnen, was das Auslesen im Monat kostet',
      lektion: 'token-kosten-grenzen',
      aufgabe: {
        slug: 'auf-anlegen-kosten-rechnen',
        title: 'Lohnt sich das Auslesen?',
        prompt:
          'Im Monat kommen 200 Anfragen. Jede hat 1.000 Token Eingabe und 100 Token Ausgabe. Beispielpreise: 2 Euro je Million Token Eingabe, 10 Euro je Million Token Ausgabe.',
        payload: {
          kind: 'fillIn',
          template:
            'Die Eingaben kosten {{blank:eingabe}} Euro im Monat, die Ausgaben {{blank:ausgabe}} Euro. Das Abtippen dauert heute 3 Minuten je Anfrage. Im Monat sind das {{blank:stunden}} Stunden.',
          blanks: [
            {
              id: 'eingabe',
              accepted: ['0,40', '0,4', '0.40', '0.4'],
              description: 'Kosten der Eingaben im Monat',
              wrongHint: '200 mal 1.000 sind 200.000 Token. Das ist ein Fünftel einer Million.',
            },
            {
              id: 'ausgabe',
              accepted: ['0,20', '0,2', '0.20', '0.2'],
              description: 'Kosten der Ausgaben im Monat',
              wrongHint: '200 mal 100 sind 20.000 Token. Eine Million würde 10 Euro kosten.',
            },
            {
              id: 'stunden',
              accepted: ['10', 'zehn'],
              description: 'Stunden, die das Abtippen im Monat dauert',
              wrongHint: '200 mal 3 Minuten sind 600 Minuten. Teile durch 60.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Wie viele Token sind es im ganzen Monat? Rechne Eingabe und Ausgabe getrennt.',
          },
          {
            level: 2,
            kind: 'structure',
            text: 'Token im Monat durch eine Million, dann mal den Preis.',
          },
        ],
        conceptSlugs: ['token-abrechnung'],
      },
      stueck: {
        titel: 'Die Rechnung',
        text: '60 Cent im Monat für das Auslesen gegen zehn Stunden Tippen. Teuer ist hier nicht das Modell, sondern ein falscher Auftrag.',
      },
    },
    {
      slug: 'vertrag-pruefen',
      ziel: 'Nur Ergebnisse annehmen, die stimmen können',
      lektion: 'json-und-vertraege',
      aufgabe: {
        slug: 'auf-anlegen-vertrag-pruefen',
        title: 'Vier Ergebnisse, eines taugt',
        prompt:
          'Die Nachricht lautet: „Seit heute früh ist in der Praxis die Hälfte der Steckdosen tot. Bitte kommen Sie schnell.“ Welches Ergebnis übernimmst du?',
        payload: {
          kind: 'singleChoice',
          context:
            'Vereinbart sind drei Felder: anliegen als Text, dringlichkeit mit „hoch“ oder „normal“, wunschtermin als Datum oder null.',
          options: [
            {
              id: 'wert',
              text: '{"anliegen": "Steckdosen ohne Strom", "dringlichkeit": "sehr eilig", "wunschtermin": null}',
              feedback: '„sehr eilig“ ist nicht vereinbart. Die Prüfung lehnt den Wert ab.',
            },
            {
              id: 'erfunden',
              text: '{"anliegen": "Steckdosen ohne Strom", "dringlichkeit": "hoch", "wunschtermin": "2026-03-12"}',
              feedback:
                'Die Form stimmt, aber in der Nachricht steht kein Datum. Das hat das Modell erfunden.',
            },
            {
              id: 'passt',
              text: '{"anliegen": "Steckdosen ohne Strom", "dringlichkeit": "hoch", "wunschtermin": null}',
              feedback:
                'Genau. Alle Felder sind da, die Werte sind erlaubt, und was nicht in der Nachricht steht, bleibt null.',
            },
            {
              id: 'fehlt',
              text: '{"anliegen": "Steckdosen ohne Strom", "dringlichkeit": "hoch"}',
              feedback:
                'Das Feld wunschtermin fehlt. „Unbekannt“ heißt hier null und nicht weglassen.',
            },
          ],
          correctOptionId: 'passt',
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Prüfe zuerst die Form: Sind alle drei Felder da, mit erlaubten Werten?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Danach kommt der Inhalt: Steht jede Angabe wirklich in der Nachricht?',
          },
        ],
        conceptSlugs: ['schema-validierung', 'ausgabe-und-wahrheit'],
      },
      stueck: {
        titel: 'Die Prüfung',
        text: 'Erst die Form, dann der Inhalt. Ein Termin, den niemand genannt hat, bleibt leer.',
      },
    },
    {
      slug: 'freigabe-bauen',
      ziel: 'Eine Freigabe bauen, bei der man wirklich hinsieht',
      lektion: 'aufrufe-mit-wirkung',
      aufgabe: {
        slug: 'auf-anlegen-freigabe-bauen',
        title: 'Zwölf Vorschläge am Abend',
        prompt: 'Wie legt das Programm die Vorschläge vor?',
        payload: {
          kind: 'scenarioDecision',
          scenario:
            'Abends liegen zwölf Vorschläge bereit. Elf legen einen neuen Auftrag an. Einer würde einen Termin verschieben, den Katrin Storz schon zugesagt hat.',
          options: [
            {
              id: 'fenster',
              text: 'Zwölfmal nacheinander fragen: „Wirklich ausführen? Ja oder Nein“',
              quality: 'acceptable',
              feedback:
                'Nichts passiert ohne Ja. Aber ohne die Angaben klickt man nach dem dritten Mal nur noch durch.',
            },
            {
              id: 'liste',
              text: 'Neue Aufträge mit Anliegen und Dringlichkeit zum Bestätigen zeigen. Die Verschiebung steht einzeln da, mit altem und neuem Termin.',
              quality: 'optimal',
              feedback:
                'Man sieht, was man bestätigt. Und das Heikle fällt auf, statt in der Liste unterzugehen.',
            },
            {
              id: 'sofort',
              text: 'Alles sofort ausführen und eine Zusammenfassung schicken. Falsches lässt sich ja löschen.',
              quality: 'problematic',
              feedback:
                'Der verschobene Termin ist dann schon weg. Bemerkt wird das vielleicht erst, wenn niemand kommt.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Welcher der zwölf Vorschläge lässt sich am schlechtesten zurücknehmen?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Eine Bestätigung nützt nur, wenn die genauen Angaben danebenstehen.',
          },
        ],
        conceptSlugs: ['bestaetigung-vor-wirkung'],
      },
      stueck: {
        titel: 'Die Freigabe',
        text: 'Neue Aufträge in einer Liste mit allen Angaben, Verschiebungen einzeln. Ohne Ja von Katrin Storz geschieht nichts.',
      },
    },
  ],
};
