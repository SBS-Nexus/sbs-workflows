import type { AuftragsEntwurf } from '@/domain/auftraege/auftrag';

export const terminhelfer: AuftragsEntwurf = {
  slug: 'terminhelfer',
  titel: 'Ein Helfer für die Terminplanung',
  von: 'chefin',
  kurz: 'Ein Agent plant den nächsten Tag vor. Du legst fest, was er darf und wo er anhält.',
  lage: 'Im Betrieb soll ein Agent jeden Abend den Plan für den nächsten Tag vorbereiten.',
  nachricht:
    'Die Planung kostet mich jeden Morgen eine Stunde: offene Aufträge ansehen, freie Zeiten suchen, einen Vorschlag schreiben. Das soll ein Agent vorbereiten. Ich will vorher wissen, was er darf. Und im Team soll sich niemand überwacht fühlen.',
  minuten: 20,
  ergebnis: {
    titel: 'Der Steckbrief des Helfers',
    text: 'Die Chefin kann ihn abends starten. Auf einer Seite steht, was er tut und was er lässt.',
  },
  ziele: [
    {
      slug: 'auftrag-schreiben',
      ziel: 'Dem Agenten sagen, wann er fertig ist',
      lektion: 'auftrag-mit-klarem-ende',
      aufgabe: {
        slug: 'auf-termine-auftrag-schreiben',
        title: 'Ein Auftrag mit Ende',
        prompt: 'Bei welcher Fassung kann ein Programm hinterher prüfen, ob der Agent fertig ist?',
        payload: {
          kind: 'promptRepair',
          flawedPrompt: 'Kümmere dich um die Termine für morgen.',
          flaws: [
            'Es bleibt offen, was am Ende vorliegen soll.',
            'Niemand sagt, was mit Aufträgen passiert, die nicht passen.',
          ],
          options: [
            {
              id: 'pruefbar',
              text: 'Plane die offenen Aufträge für morgen. Fertig bist du, wenn jeder eine Zeit und eine Person hat oder mit Grund als nicht planbar in der Liste steht. Trag nichts in den Kalender ein.',
              quality: 'optimal',
              feedback:
                'Das lässt sich nachzählen: Jeder offene Auftrag kommt genau einmal vor, geplant oder mit Grund.',
            },
            {
              id: 'gruendlich',
              text: 'Plane die Termine für morgen so gut wie möglich. Arbeite sehr gründlich, denk Schritt für Schritt nach und hör erst auf, wenn du ganz sicher bist, dass alles perfekt ist.',
              quality: 'problematic',
              feedback:
                '„Perfekt“ kann niemand nachzählen. Der Agent hört auf, wenn er es behauptet, oder gar nicht.',
            },
            {
              id: 'halb',
              text: 'Plane die offenen Aufträge für morgen. Achte darauf, dass jede Person nur an einem Ort zugleich ist. Trag nichts in den Kalender ein und melde dich, wenn du fertig bist.',
              quality: 'acceptable',
              feedback:
                'Aufgabe und Grenze sind klar. Es fehlt, woran man „fertig“ erkennt, etwa bei Aufträgen, die nicht passen.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Stell dir vor, du bekommst nur die fertige Liste. Was würdest du nachzählen?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Ein gutes Ende beschreibt einen Zustand, den jemand anderes prüfen kann, auch für Fälle, die nicht aufgehen.',
          },
        ],
        conceptSlugs: ['fertig-kriterium', 'agenten-auftrag'],
      },
      stueck: {
        titel: 'Sein Auftrag',
        text: 'Jeder offene Auftrag bekommt Zeit und Person oder einen Grund, warum es nicht geht.',
      },
    },
    {
      slug: 'werkzeuge-waehlen',
      ziel: 'Nur die Werkzeuge einschalten, die er braucht',
      lektion: 'viele-server-im-betrieb',
      aufgabe: {
        slug: 'auf-termine-werkzeuge-waehlen',
        title: 'Was kommt in die Werkzeugkiste?',
        prompt:
          'Drei Server bieten zusammen sechs Werkzeuge an. Welche schaltest du für die Planung ein? Mehrere Antworten sind richtig.',
        payload: {
          kind: 'multipleChoice',
          options: [
            {
              id: 'auftraege',
              text: 'auftraege_lesen: zeigt alle offenen Aufträge',
              feedback: 'Richtig. Ohne die offenen Aufträge gibt es nichts zu planen.',
            },
            {
              id: 'loeschen',
              text: 'termin_loeschen: entfernt einen Termin aus dem Kalender',
              feedback:
                'Er soll nur vorschlagen. Was er nicht hat, kann er auch nicht versehentlich benutzen.',
            },
            {
              id: 'kalender',
              text: 'kalender_lesen: zeigt belegte und freie Zeiten',
              feedback: 'Richtig. Freie Zeiten sind die zweite Hälfte der Planung.',
            },
            {
              id: 'rechnungen',
              text: 'rechnungen_lesen: zeigt offene Rechnungen mit Kontodaten',
              feedback:
                'Für den Plan von morgen spielt das keine Rolle, und die Daten sind heikel.',
            },
            {
              id: 'vorschlag',
              text: 'vorschlag_speichern: legt einen Planentwurf ab',
              feedback: 'Richtig. So kommt das Ergebnis zur Chefin, ohne den Kalender zu ändern.',
            },
            {
              id: 'mail',
              text: 'mail_senden: verschickt Nachrichten an Kundinnen und Kunden',
              feedback: 'Zusagen macht erst ein Mensch. Der Agent bereitet nur vor.',
            },
          ],
          correctOptionIds: ['auftraege', 'kalender', 'vorschlag'],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Geh den Auftrag durch: Was muss er lesen, und wo legt er sein Ergebnis ab?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Zu einer Aufgabe gehören nur die Werkzeuge, die sie braucht. Lesen und einen Entwurf ablegen reicht hier.',
          },
        ],
        conceptSlugs: ['werkzeuge-je-aufgabe'],
      },
      stueck: {
        titel: 'Seine Werkzeuge',
        text: 'Aufträge lesen, Kalender lesen, Vorschlag speichern. Löschen, Rechnungen und Mails sind nicht dabei.',
      },
    },
    {
      slug: 'grenzen-setzen',
      ziel: 'Festlegen, wann er fragt und wann er aufhört',
      lektion: 'grenzen-und-freigaben',
      aufgabe: {
        slug: 'auf-termine-grenzen-setzen',
        title: 'Weiter, fragen oder aufhören?',
        prompt: 'Der Agent läuft zur Probe. Fünf Dinge passieren. Was soll er jeweils tun?',
        payload: {
          kind: 'classification',
          instruction: 'Ordne jeder Lage zu, wie es weitergeht.',
          categories: [
            { id: 'weiter', label: 'Weiterarbeiten' },
            { id: 'fragen', label: 'Anhalten und fragen' },
            { id: 'ende', label: 'Aufhören und Stand melden' },
          ],
          items: [
            {
              id: 'niemand',
              text: 'Für den Auftrag in Speyer hat morgen niemand Zeit.',
              correctCategoryId: 'weiter',
              feedback:
                'Dafür gibt es eine Regel: mit Grund in die Liste, dann der nächste Auftrag.',
            },
            {
              id: 'verschieben',
              text: 'Ein guter Plan ginge nur, wenn ein zugesagter Termin verschoben wird.',
              correctCategoryId: 'fragen',
              feedback: 'Eine Zusage an Kundschaft ändert ein Mensch, nicht der Agent.',
            },
            {
              id: 'budget',
              text: 'Alle 30 erlaubten Runden sind verbraucht, zwei Aufträge sind offen.',
              correctCategoryId: 'ende',
              feedback: 'Das Budget ist die Grenze. Gemeldet wird, was fertig ist und was fehlt.',
            },
            {
              id: 'reihenfolge',
              text: 'Zwei Aufträge liegen in derselben Straße und passen hintereinander.',
              correctCategoryId: 'weiter',
              feedback: 'Genau solche Entscheidungen soll er selbst treffen.',
            },
            {
              id: 'kaputt',
              text: 'Der Kalender antwortet zum fünften Mal mit einem Fehler.',
              correctCategoryId: 'ende',
              feedback: 'Ohne Kalender rät er nur noch. Besser aufhören und den Fehler nennen.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Kann der Agent hier selbst noch etwas Sinnvolles tun? Und darf er es?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Fragen gehört vor Entscheidungen, die einem Menschen zustehen. Aufhören gehört ans Ende des Budgets und zu Fehlern, die nicht weggehen.',
          },
        ],
        conceptSlugs: ['agenten-grenzen', 'eingriffspunkt'],
      },
      stueck: {
        titel: 'Seine Grenzen',
        text: 'Zugesagte Termine fasst er nicht an. Nach 30 Runden oder bei einem Dauerfehler hört er auf und meldet den Stand.',
      },
    },
    {
      slug: 'team-beteiligen',
      ziel: 'Mit dem Team klären, was der Helfer speichert',
      lektion: 'vor-dem-start-beteiligen',
      aufgabe: {
        slug: 'auf-termine-team-beteiligen',
        title: 'Paul Denk hat eine Frage',
        prompt: 'Was schlägst du der Chefin vor?',
        payload: {
          kind: 'scenarioDecision',
          scenario:
            'Der Helfer speichert nebenbei, wer wie lange für einen Auftrag gebraucht hat. Paul Denk fragt: „Vergleicht ihr damit, wer von uns am schnellsten ist?“ Die Chefin hatte daran nie gedacht.',
          options: [
            {
              id: 'versprechen',
              text: 'Die Daten behalten und versprechen, dass nie jemand hineinsieht.',
              quality: 'acceptable',
              feedback:
                'Gut gemeint. Aber die Daten sind da, und jedes Versprechen lässt sich brechen. Was nicht gespeichert wird, wertet niemand aus.',
            },
            {
              id: 'abwinken',
              text: 'Einfach starten. Das sind interne Zahlen, und der Kalender verrät sowieso alles.',
              quality: 'problematic',
              feedback:
                'Damit ist das Vertrauen weg, bevor der Helfer den ersten Plan geschrieben hat. Die Frage war berechtigt.',
            },
            {
              id: 'gemeinsam',
              text: 'Vor dem Start mit dem Team durchgehen, welche Daten die Planung braucht. Die Dauer je Person fällt weg, und das Ergebnis wird aufgeschrieben.',
              quality: 'optimal',
              feedback:
                'Für den Plan braucht der Helfer die Dauer je Person nicht. Und alle wissen, woran sie sind.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Braucht der Helfer diese Angabe, um den nächsten Tag zu planen?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Wer betroffen ist, redet vor dem Start mit. Am sichersten sind Daten, die gar nicht erst entstehen.',
          },
        ],
        conceptSlugs: ['beteiligung-vor-dem-start'],
      },
      stueck: {
        titel: 'Was er sich merkt',
        text: 'Aufträge, Zeiten und Orte. Wer wie lange braucht, speichert er nicht. Das hat das Team gemeinsam festgelegt.',
      },
    },
  ],
};
