import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 20: Enterprise AI. Vom ersten Einsatz über Kaufen oder Bauen, die
 * Prüfung des Anbieters und die Erprobung bis zu vielen Einsätzen, die jemand im
 * Blick behält.
 *
 * Steht im Kurs am Ende, setzt aber nur `ki-governance` voraus. So passt das
 * Modul auch in die Pfade für Governance und für Entscheider:innen.
 *
 * Rechtliche Aussagen stehen nur in „Den Anbieter prüfen, bevor du
 * unterschreibst“ und sind dort als Fakt, Auslegung oder Empfehlung
 * gekennzeichnet. Rechtsstand 17. Dezember 2026, Fundstellen in docs/QUELLEN.md
 * (Stufe 20). Einstufung EVOLVING. Betriebe, Personen, Preise und Messwerte sind
 * erfunden. Informations- und Lerninhalt, keine Rechtsberatung.
 */
export const enterpriseAiModule: ModuleDraft = {
  slug: 'enterprise-ai',
  title: 'Enterprise AI: auswählen, einkaufen, einführen, steuern',
  summary:
    'Wie aus einzelnen KI-Versuchen etwas wird, das einer ganzen Firma hilft. Du lernst, den richtigen Anfang zu wählen, Kosten ehrlich zu rechnen und Anbieter zu prüfen, bevor du unterschreibst. Danach geht es darum, klein zu erproben, alle mitzunehmen und viele Einsätze im Blick zu behalten.',
  rationale:
    'Einen KI-Versuch startet man an einem Nachmittag. Schwer wird es danach: Lohnt er sich, wer bezahlt ihn, und wer kümmert sich in einem Jahr noch darum? Das Modul zeigt, wie eine Firma solche Fragen früh klärt. Es ist Informations- und Lerninhalt, keine individuelle Rechtsberatung. Stand der Rechtslage: 17. Dezember 2026.',
  prerequisiteModuleSlugs: ['ki-governance'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'den-richtigen-anfang-waehlen',
      title: 'Den richtigen Anfang wählen',
      learningObjectives: [
        'Du kannst KI-Ideen nach Nutzen, Aufwand und Risiko vergleichen und eine für den Anfang auswählen.',
        'Du kannst vor dem Start messen, wie es heute läuft, damit du den Nutzen später zeigen kannst.',
      ],
      everydayProblem:
        'Eine Gärtnerei mit 80 Beschäftigten will „etwas mit KI machen“. Nach einer Woche hängen 14 Zettel an der Wand. Der Chef mag den Roboter, der Kunden begrüßt. Das Büro wünscht sich Hilfe bei den vielen Mails. Anfangen lässt sich nur mit einer Idee.',
      mentalModel:
        'Wer zuerst den neuen Bohrer kauft, sucht danach überall etwas zum Bohren. Fang deshalb mit dem Problem an: Was kostet heute Zeit, Geld oder Nerven? Vergleiche dann jede Idee mit drei Fragen. Was bringt sie, und wie oft? Wie viel Arbeit macht die Einführung? Und was passiert, wenn die KI falsch liegt? Für den Anfang passt eine häufige Aufgabe, bei der ein Fehler schnell auffällt. Miss vorher, wie es heute läuft. Diesen Stand nennt man Ausgangswert. Ohne ihn kannst du später nur behaupten, dass etwas besser geworden ist.',
      workedExample: {
        summary: 'Die Gärtnerei wählt aus 14 Ideen eine aus.',
        annotations: [
          {
            step: 1,
            text: 'Problem beschreiben: Zu jeder Idee schreibt das Team auf, was sie besser macht. Beim Begrüßungsroboter fällt niemandem etwas ein. Er kommt auf die Liste für später.',
          },
          {
            step: 2,
            text: 'Nutzen schätzen: Im Büro kommen jede Woche 200 Anfragen an. Eine Antwort dauert im Schnitt sechs Minuten. Das sind 20 Stunden.',
          },
          {
            step: 3,
            text: 'Einfachen Weg prüfen: In 60 dieser Mails geht es nur um die Öffnungszeiten. Dafür reicht ein Satz ganz oben auf der Website. Es bleiben 140 Anfragen und 14 Stunden.',
          },
          {
            step: 4,
            text: 'Risiko vergleichen: Eine andere Idee verspricht mehr Geld. Die KI soll Kunden Pflanzenschutzmittel empfehlen. Ein Fehler kann dort eine Ernte kosten, und er fällt erst nach Wochen auf. Für den Anfang passt das nicht.',
          },
          {
            step: 5,
            text: 'Entscheiden: Bei den Anfragen entwirft die KI eine Antwort. Eine Person liest sie, bevor sie hinausgeht. Fehler fallen sofort auf. Damit fängt die Gärtnerei an.',
          },
          {
            step: 6,
            text: 'Ausgangswert messen: Eine normale Woche lang zählt das Büro mit. Es bleibt bei sechs Minuten je Anfrage, und sieben von 140 Antworten enthalten einen Fehler.',
          },
        ],
        outcome:
          'Drei Monate später dauert eine Antwort noch vier Minuten, und Fehler gibt es nicht mehr als vorher. Bei 140 Anfragen spart das gut viereinhalb Stunden in der Woche. Der Chef glaubt es, weil die Zahl von vorher auf dem Tisch liegt.',
      },
      reflectionPrompts: [
        'Welche Aufgabe kommt bei euch jeden Tag vor und ärgert alle ein bisschen?',
        'Wo würdest du einen Fehler der KI erst nach Wochen bemerken?',
      ],
      commonMistakes: [
        {
          mistake: 'Mit dem Werkzeug anfangen statt mit dem Problem.',
          why: 'Dann wird eine Aufgabe gesucht, die zum Werkzeug passt. Ob sie wichtig ist, fragt niemand mehr.',
          fix: 'Zuerst einen Satz schreiben: Heute kostet uns das so viel, weil.',
        },
        {
          mistake: 'Mit der Idee anfangen, die am meisten verspricht.',
          why: 'Oft ist sie auch die schwierigste. Geht sie schief, traut sich so schnell niemand an die nächste.',
          fix: 'Klein beginnen und die große Idee aufheben, bis das Team geübt ist.',
        },
        {
          mistake: 'Den Ausgangswert erst nach dem Start schätzen.',
          why: 'Erinnerungen sind ungenau. Wer das Projekt wollte, erinnert sich leicht an zu lange Wartezeiten.',
          fix: 'Vor dem Start eine normale Woche lang mitzählen: Menge, Dauer und Fehler.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['anwendungsfall-auswaehlen', 'ausgangswert'],
      supportingConceptSlugs: ['ki-verzeichnis'],
      prerequisiteConceptSlugs: ['ki-faehigkeiten-und-grenzen', 'ki-verzeichnis'],
      exercises: [
        {
          slug: 'ent-womit-anfangen',
          type: 'CLASSIFICATION',
          title: 'Guter Anfang?',
          prompt: 'Welche Idee passt für den ersten KI-Einsatz einer Firma?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Idee zu.',
            categories: [
              { id: 'anfang', label: 'Guter Anfang' },
              { id: 'spaeter', label: 'Lieber später' },
              { id: 'ohne', label: 'Geht ohne KI' },
            ],
            items: [
              {
                id: 'notaufnahme',
                text: 'In der Notaufnahme vorschlagen, wer zuerst behandelt wird.',
                correctCategoryId: 'spaeter',
                feedback:
                  'Ein Fehler kann hier ein Leben kosten. So etwas ist kein Übungsstück für den Anfang.',
              },
              {
                id: 'artikeltexte',
                text: 'Texte für 300 Artikel im Onlineshop entwerfen, die jemand vor dem Veröffentlichen liest.',
                correctCategoryId: 'anfang',
                feedback: 'Viele gleiche Aufgaben, und ein Fehler fällt beim Lesen auf.',
              },
              {
                id: 'rechnungen',
                text: 'Am Monatsende denselben zwölf Stammkunden ihre Rechnung schicken.',
                correctCategoryId: 'ohne',
                feedback:
                  'Immer dasselbe an dieselben Leute: Das erledigt eine feste Regel, und zwar ohne Überraschungen.',
              },
              {
                id: 'protokolle',
                text: 'Interne Besprechungen zusammenfassen. Wer dabei war, liest gegen.',
                correctCategoryId: 'anfang',
                feedback:
                  'Das kommt oft vor, und die Runde merkt schnell, wenn etwas nicht stimmt.',
              },
              {
                id: 'anfahrt',
                text: 'Kunden sollen auf der Website finden, wie sie zum Laden kommen.',
                correctCategoryId: 'ohne',
                feedback: 'Eine Karte und die Adresse genügen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Stell dir vor, die KI liegt falsch. Wer merkt es, und wann?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['anwendungsfall-auswaehlen'],
        },
        {
          slug: 'ent-was-bringt-die-idee',
          type: 'FILL_IN',
          title: 'Was bringt die Idee?',
          prompt:
            'Ein Malerbetrieb schreibt jede Woche 40 Angebote. Eines dauert 15 Minuten. Mit KI wären es neun Minuten, das Gegenlesen mitgerechnet.',
          payload: {
            kind: 'fillIn',
            template:
              'Heute kosten die Angebote {{blank:heute}} Stunden in der Woche. Mit der KI spart der Betrieb davon {{blank:ersparnis}} Stunden.',
            blanks: [
              {
                id: 'heute',
                accepted: ['10', 'zehn'],
                description: '40 Angebote mal 15 Minuten, in Stunden',
                wrongHint: 'Vier Angebote brauchen zusammen eine Stunde.',
              },
              {
                id: 'ersparnis',
                accepted: ['4', 'vier'],
                description: '40 Angebote mal die gesparten Minuten, in Stunden',
                wrongHint: 'Je Angebot fallen sechs Minuten weg.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Rechne erst alles in Minuten aus und teile am Ende durch 60.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['anwendungsfall-auswaehlen', 'ausgangswert'],
        },
        {
          slug: 'ent-vor-dem-start-messen',
          type: 'MULTIPLE_CHOICE',
          title: 'Was messt ihr vorher?',
          prompt:
            'Eine Hausverwaltung will Schadensmeldungen mit KI sortieren. Was misst sie vor dem Start?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'menge',
                text: 'Wie viele Meldungen in einer normalen Woche kommen',
                feedback:
                  'Richtig. Ohne die Menge lässt sich nicht sagen, was eine Minute weniger wert ist.',
              },
              {
                id: 'funktionen',
                text: 'Wie viele Funktionen das neue Werkzeug hat',
                feedback: 'Das beschreibt das Werkzeug. Wie es heute läuft, zeigt es nicht.',
              },
              {
                id: 'irrlaeufer',
                text: 'Wie viele Meldungen beim falschen Handwerker landen',
                feedback:
                  'Richtig. Sonst wird am Ende alles schneller, und keiner merkt, dass mehr schiefgeht.',
              },
              {
                id: 'modern',
                text: 'Wie modern die Firma auf andere wirkt',
                feedback: 'Das lässt sich schwer messen und hilft keinem Mieter.',
              },
              {
                id: 'wartezeit',
                text: 'Wie lange es dauert, bis jemand die Meldung bearbeitet',
                feedback: 'Richtig. Genau das soll ja besser werden.',
              },
            ],
            correctOptionIds: ['menge', 'irrlaeufer', 'wartezeit'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Zahlen möchtest du in drei Monaten neben die neuen legen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['ausgangswert'],
        },
        {
          slug: 'ent-idee-von-der-messe',
          type: 'TRANSFER',
          title: 'Die Idee von der Messe',
          prompt: 'Was schlägst du der Chefin vor?',
          transferContext: 'Dieselbe Auswahl, jetzt mit einer Idee, die schon eine Freundin hat.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Die Chefin einer Spedition kommt begeistert von der Messe zurück. Ein sprechender Assistent soll alle 60 Fahrer durch den Tag begleiten. Der Messepreis gilt bis Freitag. Im Büro liegt seit Monaten eine andere Liste: Jeden Tag tippt jemand 90 Lieferscheine ab.',
            options: [
              {
                id: 'zugreifen',
                text: 'Bis Freitag bestellen. Eine Aufgabe für den Assistenten findet sich danach.',
                quality: 'problematic',
                feedback:
                  'So fängt die Suche nach dem Problem erst nach dem Kauf an. Und während der Fahrt stört ein Werkzeug schnell, das niemand gebraucht hat.',
              },
              {
                id: 'ablehnen',
                text: 'Den Assistenten ablehnen und bei den Lieferscheinen anfangen.',
                quality: 'acceptable',
                feedback:
                  'Die Lieferscheine sind ein guter Anfang. Aber vielleicht haben die Fahrer wirklich ein Problem, das hier niemand kennt. Ein paar Gespräche kosten wenig.',
              },
              {
                id: 'vergleichen',
                text: 'Fahrer und Büro fragen, was sie am meisten aufhält. Beide Ideen mit denselben drei Fragen vergleichen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Vielleicht gewinnen die Lieferscheine, vielleicht nicht. Entschieden wird dann nach Nutzen, Aufwand und Risiko und nicht nach dem Messepreis.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welches Problem löst der Assistent, und wer hat danach gefragt?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['anwendungsfall-auswaehlen'],
        },
      ],
    },
    {
      slug: 'kaufen-anpassen-oder-bauen',
      title: 'Kaufen, anpassen oder selbst bauen?',
      learningObjectives: [
        'Du kannst begründen, ob ihr eine KI-Lösung fertig kauft, anpasst oder selbst baut.',
        'Du kannst ausrechnen, was eine Lösung über mehrere Jahre kostet, statt nur den Kaufpreis zu vergleichen.',
      ],
      everydayProblem:
        'Ein Küchenhersteller will Reklamationen mit KI sortieren. Eine fertige Lösung kostet 900 Euro im Monat. Ein IT-Büro würde eine eigene für 30.000 Euro bauen. „Nach drei Jahren ist die eigene billiger“, sagt der Einkauf. Das stimmt nur, wenn sie danach nichts mehr kostet.',
      mentalModel:
        'Du kannst eine Wohnung mieten, eine Wohnung umbauen oder ein Haus bauen. Bei KI ist es ähnlich. Fertig kaufen geht schnell, und der Anbieter hält die Lösung aktuell. Anpassen lohnt sich, wenn eure Daten oder Abläufe besonders sind. Selbst bauen lohnt sich vor allem bei etwas, das euch von anderen unterscheidet. Denn ein Haus kostet auch nach dem Einzug Geld, etwa für Reparaturen und eine neue Heizung. Vergleiche deshalb die Gesamtkosten über etwa drei Jahre. Dazu gehören Einrichtung, Schulung, Nutzung, Pflege, Prüfung und der Ausstieg.',
      workedExample: {
        summary: 'Der Küchenhersteller rechnet beide Wege für drei Jahre durch.',
        annotations: [
          {
            step: 1,
            text: 'Fertig kaufen: 900 Euro im Monat sind in drei Jahren 32.400 Euro. Einrichtung und Schulung kosten 6.000 Euro. Zusammen sind das 38.400 Euro.',
          },
          {
            step: 2,
            text: 'Selbst bauen: Der Bau kostet 30.000 Euro. Betrieb, Fehler und Änderungen kosten 1.000 Euro im Monat, also 36.000 Euro. Dazu kommen dieselben 6.000 Euro für Einrichtung und Schulung. Zusammen sind das 72.000 Euro.',
          },
          {
            step: 3,
            text: 'Arbeitszeit mitzählen: Auf beiden Wegen prüft jemand jede Woche zwei Stunden lang Stichproben. In drei Jahren sind das gut 300 Stunden. Sie stehen in keinem Angebot.',
          },
          {
            step: 4,
            text: 'Nach dem Unterschied fragen: Kauft jemand eine Küche, weil die Firma Reklamationen selbst sortiert? Nein. Kunden merken nur, ob sie schnell eine gute Antwort bekommen.',
          },
          {
            step: 5,
            text: 'Anpassen: Die fertige Lösung kennt die Namen der Küchenfronten nicht. Das Team hinterlegt eine Liste mit 80 Begriffen. Das ist an einem Vormittag erledigt.',
          },
          {
            step: 6,
            text: 'Entscheiden: Die Firma kauft und bindet sich für ein Jahr. Auf den Rabatt für drei Jahre verzichtet sie. So kann sie wechseln, wenn etwas Besseres kommt.',
          },
        ],
        outcome:
          'Nach acht Monaten erkennt die Lösung auch Fotos von Schäden. Das hat der Anbieter ergänzt, und der Küchenhersteller musste dafür nichts tun. Bei einem eigenen Bau hätte er es selbst bezahlt.',
      },
      reflectionPrompts: [
        'Was macht eure Firma wirklich anders als andere?',
        'Welche Software bei euch hat nach dem Kauf mehr gekostet als gedacht?',
      ],
      commonMistakes: [
        {
          mistake: 'Nur den Preis im Angebot vergleichen.',
          why: 'Schulung, Pflege und die Zeit zum Prüfen stehen dort selten. Das billigste Angebot kann deshalb das teuerste werden.',
          fix: 'Für jedes Angebot dieselbe Liste mit Kosten über drei Jahre ausfüllen.',
        },
        {
          mistake: 'Selbst bauen, weil die eigenen Abläufe angeblich einzigartig sind.',
          why: 'Manchmal stimmt das. Oft ist aber nur die Gewohnheit besonders, und eine fertige Lösung hätte gereicht.',
          fix: 'Zuerst eine fertige Lösung mit typischen Fällen testen, in denen Namen und Kundendaten ersetzt sind. Dann aufschreiben, was wirklich fehlt.',
        },
        {
          mistake: 'Mit der Menge aus dem Test rechnen.',
          why: 'Viele KI-Dienste rechnen nach Verbrauch ab. Nutzen zehnmal so viele Leute die KI, kann auch die Rechnung zehnmal so hoch werden.',
          fix: 'Mit der Menge rechnen, die ihr in einem normalen Jahr erwartet.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['kaufen-oder-bauen', 'gesamtkosten'],
      supportingConceptSlugs: ['anwendungsfall-auswaehlen'],
      prerequisiteConceptSlugs: ['anwendungsfall-auswaehlen'],
      exercises: [
        {
          slug: 'ent-drei-wege',
          type: 'CLASSIFICATION',
          title: 'Drei Wege',
          prompt: 'Welcher Weg passt am besten?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jeden Fall zu.',
            categories: [
              { id: 'kaufen', label: 'Fertig kaufen' },
              { id: 'anpassen', label: 'Kaufen und anpassen' },
              { id: 'bauen', label: 'Selbst bauen' },
            ],
            items: [
              {
                id: 'fachwoerter',
                text: 'Ein Übersetzer soll eure 200 Fachwörter immer gleich übersetzen.',
                correctCategoryId: 'anpassen',
                feedback: 'Übersetzen können viele. Besonders sind nur eure Wörter.',
              },
              {
                id: 'rechtschreibung',
                text: 'Mails sollen weniger Tippfehler haben.',
                correctCategoryId: 'kaufen',
                feedback: 'Das brauchen fast alle Firmen. Dafür gibt es fertige Lösungen.',
              },
              {
                id: 'lager',
                text: 'Ein Maschinenbauer will am Klang seiner Maschinen hören, wann ein Teil verschleißt. Den Dienst will er mit den Maschinen verkaufen.',
                correctCategoryId: 'bauen',
                feedback:
                  'Damit unterscheidet er sich von anderen, und die nötigen Aufnahmen hat nur er.',
              },
              {
                id: 'anleitungen',
                text: 'Ein Chat soll Fragen nur mit euren eigenen Anleitungen beantworten.',
                correctCategoryId: 'anpassen',
                feedback: 'Den Chat gibt es fertig. Eure Anleitungen kommen dazu.',
              },
              {
                id: 'besprechungen',
                text: 'Besprechungen sollen zusammengefasst werden.',
                correctCategoryId: 'kaufen',
                feedback:
                  'Eine Aufgabe wie überall. Ein eigener Bau brächte euch keinen Vorsprung.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Frag jedes Mal: Haben das alle, oder haben nur wir das?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['kaufen-oder-bauen'],
        },
        {
          slug: 'ent-drei-jahre-rechnen',
          type: 'FILL_IN',
          title: 'Drei Jahre rechnen',
          prompt:
            'Ein Pflegedienst zahlt für eine KI 400 Euro im Monat. Einrichtung und Schulung kosten einmal 3.600 Euro. Rechne für drei Jahre.',
          payload: {
            kind: 'fillIn',
            template:
              'Die Monatsgebühren kosten {{blank:gebuehren}} Euro. Mit Einrichtung und Schulung sind es {{blank:gesamt}} Euro.',
            blanks: [
              {
                id: 'gebuehren',
                accepted: ['14400', '14.400', '14 400'],
                description: '36 Monate mal 400 Euro',
                wrongHint: 'Ein Jahr kostet 4.800 Euro.',
              },
              {
                id: 'gesamt',
                accepted: ['18000', '18.000', '18 000'],
                description: 'Monatsgebühren plus einmalige Kosten',
                wrongHint: 'Die 3.600 Euro fallen nur einmal an.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie viele Monate haben drei Jahre?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['gesamtkosten'],
        },
        {
          slug: 'ent-was-fehlt-im-angebot',
          type: 'MULTIPLE_CHOICE',
          title: 'Was fehlt im Angebot?',
          prompt:
            'Im Angebot stehen 500 Euro Gebühr im Monat und 2.000 Euro für die Einrichtung. Welche Kosten kommen für eure Firma noch dazu?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'miete',
                text: 'Die Büromiete, weil die KI im Büro benutzt wird',
                feedback:
                  'Die zahlt ihr auch ohne KI. Zum Vergleich gehört nur, was neu dazukommt.',
              },
              {
                id: 'stichproben',
                text: 'Die Arbeitszeit, um Ergebnisse zu prüfen',
                feedback: 'Richtig. Sie fällt jede Woche an, solange die KI läuft.',
              },
              {
                id: 'schulung',
                text: 'Die Stunden, in denen alle das Werkzeug lernen',
                feedback: 'Richtig. Bei 50 Leuten und zwei Stunden sind das schon 100 Stunden.',
              },
              {
                id: 'ausstieg',
                text: 'Der Aufwand, eure Daten eines Tages in ein anderes System zu bringen',
                feedback: 'Richtig. Er kommt spät, aber er kommt fast immer.',
              },
              {
                id: 'werbung',
                text: 'Die Werbung, die der Anbieter für sein Werkzeug macht',
                feedback: 'Die bezahlt der Anbieter. In euren Vergleich gehört sie nicht.',
              },
            ],
            correctOptionIds: ['stichproben', 'schulung', 'ausstieg'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Geh in Gedanken vom ersten Tag bis zum letzten. Wer tut wann etwas?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['gesamtkosten'],
        },
        {
          slug: 'ent-stadtwerke-bauen-selbst',
          type: 'TRANSFER',
          title: '„Das bauen wir selbst“',
          prompt: 'Was rätst du der Geschäftsführung?',
          transferContext: 'Dieselbe Frage, jetzt mit Leuten im Haus, die es bauen könnten.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Bei den Stadtwerken arbeiten zwei Leute in der Softwareentwicklung. Sie möchten einen eigenen Schreibassistenten für alle 400 Beschäftigten bauen. In vier Monaten wäre er fertig. Beide betreuen auch das Kundenportal, über das jeden Tag Zählerstände kommen.',
            options: [
              {
                id: 'testen',
                text: 'Einen fertigen Assistenten mit 20 Leuten testen und aufschreiben, was ihm fehlt. Dann entscheiden, ob es etwas Eigenes braucht.',
                quality: 'optimal',
                feedback:
                  'Richtig. Schreiben müssen alle Firmen. Fehlt wirklich etwas, reicht vielleicht eine Anpassung, und das Kundenportal behält seine beiden Betreuer.',
              },
              {
                id: 'bauen',
                text: 'Bauen lassen. Die beiden sind ja schon angestellt, also kostet es nichts.',
                quality: 'problematic',
                feedback:
                  'Vier Monate Arbeit von zwei Leuten sind teuer, auch wenn keine Rechnung kommt. Und danach müssen sie den Assistenten pflegen, jahrelang.',
              },
              {
                id: 'warten',
                text: 'Ein Jahr warten, bis klarer ist, welche Lösung sich durchsetzt.',
                quality: 'acceptable',
                feedback:
                  'Damit macht ihr keinen teuren Fehler. In dieser Zeit suchen sich die Leute aber vielleicht selbst etwas, von dem ihr nichts wisst.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was bleibt liegen, während die beiden bauen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['kaufen-oder-bauen', 'gesamtkosten'],
        },
      ],
    },
    {
      slug: 'den-anbieter-pruefen',
      title: 'Den Anbieter prüfen, bevor du unterschreibst',
      learningObjectives: [
        'Du kannst einem KI-Anbieter vor dem Kauf die wichtigen Fragen stellen und seine Antworten bewerten.',
        'Du kannst den Ausstieg planen, bevor ihr einsteigt.',
      ],
      everydayProblem:
        'Ein Umzugsunternehmen testet eine KI, die Schadensmeldungen liest. Das klappt wunderbar. Dann liest jemand das Kleingedruckte: Der Anbieter darf alles, was man hochlädt, für seine eigenen Produkte nutzen. Zwanzig Meldungen mit Namen, Adressen und Fotos aus Wohnungen sind schon dort.',
      mentalModel:
        'Bevor du jemandem deinen Wohnungsschlüssel gibst, willst du drei Dinge wissen. Was macht die Person damit? Wem gibt sie ihn weiter? Und wie bekommst du ihn zurück? Das fragst du auch einen KI-Anbieter. Nutzt er eure Daten nur für euch? Welche anderen Firmen arbeiten mit, und in welchem Land? Wie kommt ihr mit euren Daten wieder heraus? Je mehr auf dem Spiel steht, desto genauer fragst du nach. Und lass dir die Antworten zeigen, nicht nur versprechen. Rechtsstand: 17. Dezember 2026, keine Rechtsberatung.',
      workedExample: {
        summary:
          'Das Umzugsunternehmen aus Kassel stellt die Fragen, die es vor dem Test hätte stellen sollen.',
        annotations: [
          {
            step: 1,
            text: 'Fakt: Wer Personendaten in eurem Auftrag verarbeitet, darf das nur nach eurer Weisung tun (Art. 28 Abs. 3 DSGVO).',
          },
          {
            step: 2,
            text: 'Auslegung: Verbessert der Anbieter damit eigene Produkte, arbeitet er für sich und nicht mehr für euch. Dafür bräuchte es eine eigene rechtliche Grundlage. Das Team lässt diese Nutzung deshalb im Vertrag ausschließen.',
          },
          {
            step: 3,
            text: 'Fakt: Andere Firmen darf der Anbieter nur mit eurer Genehmigung einschalten (Art. 28 Abs. 2 DSGVO). Er nennt zwei. Eine sitzt außerhalb der EU, und dafür gelten zusätzliche Regeln (Art. 44 ff.). Ob sie eingehalten sind, prüft die Datenschutzbeauftragte.',
          },
          {
            step: 4,
            text: 'Empfehlung: Das Team verlangt Nachweise. Ein Siegel auf der Website genügt ihm nicht. Es bekommt einen Prüfbericht zur Sicherheit aus diesem Jahr und liest, was darin bemängelt wird.',
          },
          {
            step: 5,
            text: 'Fakt: Für viele Cloud-Dienste regelt die EU den Wechsel. Wer wechseln will, muss das mit höchstens zwei Monaten Frist ankündigen können (Art. 25 der Datenverordnung, auch Data Act genannt). Ab dem 12. Januar 2027 darf der Anbieter für den Wechsel selbst nichts mehr berechnen (Art. 29).',
          },
          {
            step: 6,
            text: 'Empfehlung: Den Ausstieg probiert das Team sofort aus. Es lädt erfundene Testmeldungen hoch, holt alles wieder heraus und öffnet es in einem anderen Programm. Die Fotos fehlen. Das klärt der Anbieter, bevor jemand unterschreibt.',
          },
        ],
        outcome:
          'Drei Wochen später steht der Vertrag. Eigene Zwecke des Anbieters sind ausgeschlossen, die beteiligten Firmen stehen in einer Liste, und der Export enthält auch die Fotos. Die zwanzig echten Meldungen hat der Anbieter gelöscht und das schriftlich bestätigt.',
      },
      reflectionPrompts: [
        'Von welchem Anbieter kämt ihr heute am schwersten weg?',
        'Welche Zusage eines Anbieters habt ihr geglaubt, ohne sie im Vertrag zu suchen?',
      ],
      commonMistakes: [
        {
          mistake: 'Jedem Anbieter denselben Fragebogen mit 200 Fragen schicken.',
          why: 'Bei harmlosen Einsätzen hält er nur auf. Bei heiklen geht die wichtigste Frage darin unter.',
          fix: 'Die drei Grundfragen immer stellen. Mehr kommen dazu, wenn es um Personendaten, Entscheidungen über Menschen oder unverzichtbare Abläufe geht.',
        },
        {
          mistake: 'Erst beim Kündigen an den Ausstieg denken.',
          why: 'Das Recht auf einen Wechsel hilft wenig, wenn niemand die Datei öffnen kann. Auch eine Strafe für vorzeitiges Kündigen kann im Vertrag stehen.',
          fix: 'Vor der Unterschrift einmal alles herausholen und in einem anderen Programm öffnen.',
        },
        {
          mistake: 'Eine kostenlose Fassung mit echten Daten testen.',
          why: 'Dort gelten oft andere Bedingungen, und manche Anbieter nutzen die Eingaben für sich. Auch die EU-Regeln zum Wechsel gelten für reine Testversionen nicht.',
          fix: 'Mit erfundenen Daten testen, bis der Vertrag steht.',
        },
      ],
      estimatedMinutes: 13,
      primaryConceptSlugs: ['anbieterpruefung', 'ausstieg-planen'],
      supportingConceptSlugs: ['beteiligung-vor-dem-start'],
      prerequisiteConceptSlugs: ['beteiligung-vor-dem-start', 'vertrauliche-eingaben'],
      exercises: [
        {
          slug: 'ent-reicht-die-antwort',
          type: 'CLASSIFICATION',
          title: 'Reicht diese Antwort?',
          prompt:
            'Ihr habt einem Anbieter Fragen geschickt. Mit welchen Antworten könnt ihr arbeiten?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Antwort zu.',
            categories: [
              { id: 'reicht', label: 'Damit könnt ihr arbeiten' },
              { id: 'nachfragen', label: 'Da müsst ihr nachfragen' },
            ],
            items: [
              {
                id: 'ernst',
                text: '„Datenschutz nehmen wir sehr ernst.“',
                correctCategoryId: 'nachfragen',
                feedback: 'Das sagt jeder. Was der Anbieter mit euren Daten tut, steht hier nicht.',
              },
              {
                id: 'abschnitt',
                text: '„Eure Eingaben nutzen wir nicht zum Training. Das steht in Abschnitt 4 des Vertrags.“',
                correctCategoryId: 'reicht',
                feedback: 'Eine klare Aussage mit Fundstelle. Lies den Abschnitt trotzdem nach.',
              },
              {
                id: 'partner',
                text: '„Unsere Partnerfirmen sind alle sorgfältig ausgewählt.“',
                correctCategoryId: 'nachfragen',
                feedback: 'Ihr müsst wissen, welche Firmen das sind und wo sie sitzen.',
              },
              {
                id: 'bericht',
                text: '„Unser Prüfbericht ist von 2022. Seitdem haben wir fast alles neu gebaut.“',
                correctCategoryId: 'nachfragen',
                feedback: 'Dann beschreibt der Bericht ein System, das es so nicht mehr gibt.',
              },
              {
                id: 'export',
                text: '„Ihr könnt jederzeit alles als Tabelle herunterladen. Hier ist ein Testzugang, probiert es aus.“',
                correctCategoryId: 'reicht',
                feedback: 'Besser als jedes Versprechen: Ihr könnt es selbst nachsehen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Könntest du nach dieser Antwort etwas nachlesen, zählen oder ausprobieren?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['anbieterpruefung'],
        },
        {
          slug: 'ent-bis-zur-unterschrift',
          type: 'ORDERING',
          title: 'Der Weg zur Unterschrift',
          prompt: 'Wie geht ihr vor, bis echte Daten in das neue Werkzeug dürfen?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die fünf Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'echte-daten', text: 'Die ersten echten Daten hochladen.' },
              { id: 'fragen', text: 'Dem Anbieter die passenden Fragen stellen.' },
              { id: 'unterschreiben', text: 'Unterschreiben.' },
              {
                id: 'zweck',
                text: 'Aufschreiben, wofür ihr die KI braucht und welche Daten hineinkommen.',
              },
              { id: 'luecken', text: 'Lücken in den Antworten im Vertrag schließen.' },
            ],
            correctOrder: ['zweck', 'fragen', 'luecken', 'unterschreiben', 'echte-daten'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Woher weißt du, welche Fragen passen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['anbieterpruefung', 'ausstieg-planen'],
        },
        {
          slug: 'ent-wechsel-in-graz',
          type: 'SINGLE_CHOICE',
          title: 'Wechsel im März',
          prompt: 'Welche Aussage stimmt?',
          payload: {
            kind: 'singleChoice',
            context:
              'Eine Firma in Graz nutzt einen gewöhnlichen Cloud-Dienst mit KI. Im März 2027 will sie zu einem anderen Anbieter wechseln. Im Vertrag steht eine Gebühr von 5.000 Euro für das Übertragen der Daten.',
            options: [
              {
                id: 'zahlen',
                text: 'Die Firma muss zahlen, weil sie unterschrieben hat.',
                feedback:
                  'Für den Wechsel selbst darf der Anbieter dann nichts mehr berechnen. Daran ändert auch der Vertrag nichts.',
              },
              {
                id: 'alles-frei',
                text: 'Die Firma kann jederzeit gehen und zahlt auf keinen Fall noch etwas.',
                feedback:
                  'So weit geht die Regel nicht. Eine vereinbarte Strafe für vorzeitiges Kündigen ist etwas anderes und kann bleiben.',
              },
              {
                id: 'keine-gebuehr',
                text: 'Für den Wechsel selbst darf der Anbieter seit Januar 2027 nichts mehr berechnen.',
                feedback:
                  'Richtig. So steht es in Art. 29 der Datenverordnung. Ob eine Strafe für vorzeitiges Kündigen vereinbart ist, sollte die Firma trotzdem nachlesen.',
              },
              {
                id: 'neuer-zahlt',
                text: 'Die Gebühr muss der neue Anbieter übernehmen.',
                feedback: 'Das steht nirgends. Die Gebühr fällt einfach weg.',
              },
            ],
            correctOptionId: 'keine-gebuehr',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was änderte sich am 12. Januar 2027, und wofür genau gilt es?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['ausstieg-planen'],
        },
        {
          slug: 'ent-speisekarte',
          type: 'TRANSFER',
          title: 'Die englische Speisekarte',
          prompt: 'Was schlägst du vor?',
          transferContext: 'Dieselben Fragen, jetzt bei einem sehr kleinen Einsatz.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Café will seine Speisekarte mit KI ins Englische übersetzen. Die Inhaberin hat gehört, dass man Anbieter gründlich prüfen muss. Sie hat einen Fragebogen mit 200 Fragen gefunden und ist nun unsicher.',
            options: [
              {
                id: 'kurz-pruefen',
                text: 'Kurz prüfen, dass keine Personendaten hineinkommen, übersetzen lassen und die Angaben zu Allergenen selbst kontrollieren.',
                quality: 'optimal',
                feedback:
                  'Richtig. Die Prüfung passt zum Einsatz. Genau hingesehen wird dort, wo ein Fehler einem Gast schaden könnte.',
              },
              {
                id: 'fragebogen',
                text: 'Den Fragebogen verschicken und mit der Karte warten, bis alles beantwortet ist.',
                quality: 'acceptable',
                feedback:
                  'Falsch ist das nicht, aber es steht in keinem Verhältnis. Die Karte hängt ohnehin im Fenster, und geheim ist daran nichts.',
              },
              {
                id: 'gleich-alles',
                text: 'Einfach anfangen und im selben Werkzeug auch die Reservierungen mit Namen und Telefonnummern ordnen lassen.',
                quality: 'problematic',
                feedback:
                  'Mit den Reservierungen kommen Personendaten ins Spiel. Dafür braucht das Café die drei Grundfragen und einen Vertrag.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was könnte hier schlimmstenfalls passieren, und wem?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['anbieterpruefung'],
        },
      ],
    },
    {
      slug: 'klein-erproben-dann-fuer-alle',
      title: 'Klein erproben, dann für alle',
      learningObjectives: [
        'Du kannst eine Erprobung so planen, dass am Ende eine klare Entscheidung steht.',
        'Du kannst eine Einführung so begleiten, dass die Leute das Werkzeug wirklich nutzen.',
      ],
      everydayProblem:
        'Eine Wohnungsgenossenschaft erprobt seit elf Monaten eine KI, die Briefe entwirft. Ist sie gut? „Kommt darauf an, wen man fragt“, sagt der Projektleiter. Beenden will sie niemand, für alle bezahlen auch nicht. Wann die Erprobung vorbei ist, hat beim Start keiner aufgeschrieben.',
      mentalModel:
        'Eine Probefahrt hat ein Ende. Danach kaufst du das Auto, oder du gibst den Schlüssel zurück. So erprobst du auch KI: mit wenigen Leuten, für ein paar Wochen und mit einem Tag, an dem ihr entscheidet. Schreib vor dem Start auf, was erreicht sein muss und wann ihr abbrecht. Nimm nicht nur Begeisterte in die Gruppe, sonst täuscht das Ergebnis. Klappt es, beginnt der zweite Teil. Ein neues Werkzeug ändert Gewohnheiten. Dafür brauchen die Leute Zeit, Übung an eigenen Aufgaben und jemanden, den sie fragen können.',
      workedExample: {
        summary: 'Die Genossenschaft fängt noch einmal an, diesmal mit Plan.',
        annotations: [
          {
            step: 1,
            text: 'Ziel festlegen: Ein Brief dauert heute 20 Minuten. Nach sechs Wochen sollen es höchstens 14 sein. Dabei dürfen nicht mehr Briefe Fehler enthalten als heute, und das sind fünf von 100.',
          },
          {
            step: 2,
            text: 'Abbruch festlegen: Gelangen Angaben über eine Mieterin in den Brief an jemand anderen, stoppt das Team sofort und sucht den Grund.',
          },
          {
            step: 3,
            text: 'Gruppe wählen: Zwölf Leute machen mit. Vier freuen sich darauf, vier sind neugierig, und vier halten wenig davon.',
          },
          {
            step: 4,
            text: 'Am Stichtag nachsehen: Ein Brief dauert im Schnitt noch 13 Minuten, und vier von 100 enthalten Fehler. Beide Ziele sind erreicht.',
          },
          {
            step: 5,
            text: 'Genauer hinsehen: Die Begeisterten brauchen neun Minuten, die Neugierigen zwölf, die Zweifelnden 18. Im Gespräch zeigt sich der Grund. Sie wussten nicht, wie man der KI einen guten Auftrag gibt.',
          },
          {
            step: 6,
            text: 'In Stufen einführen: Jeden Monat kommt eine Abteilung dazu. Alle üben zwei Stunden an eigenen Briefen. In jeder Abteilung gibt es eine Person, die man fragen kann.',
          },
        ],
        outcome:
          'Nach fünf Monaten nutzen 70 von 85 Beschäftigten die KI jede Woche. Die übrigen 15 schreiben kaum Briefe, und das ist in Ordnung. Zwei der früheren Zweifler zeigen inzwischen anderen, wie es geht.',
      },
      reflectionPrompts: [
        'Welcher Versuch läuft bei euch schon so lange, dass niemand mehr vom Ende spricht?',
        'Wer bei euch würde ein neues Werkzeug ehrlich kritisieren?',
      ],
      commonMistakes: [
        {
          mistake: 'Eine Erprobung ohne Enddatum starten.',
          why: 'Dann bleibt sie ein Dauerversuch. Sie kostet Geld, und niemand muss sich entscheiden.',
          fix: 'Den Tag der Entscheidung schon vor dem Start in den Kalender eintragen.',
        },
        {
          mistake: 'Nur Freiwillige nehmen, die KI mögen.',
          why: 'Sie probieren mehr aus und verzeihen mehr. Für alle anderen sagt ihr Ergebnis wenig.',
          fix: 'Auch Leute dazuholen, die zweifeln. Ihre Einwände zeigen, was bei der Einführung fehlt.',
        },
        {
          mistake: 'Zugänge verteilen und das Einführung nennen.',
          why: 'Wer nach zwei schlechten Antworten aufgibt, kommt selten von allein zurück.',
          fix: 'An eigenen Aufgaben üben lassen. Nach vier Wochen nachfragen, wer das Werkzeug nicht nutzt und warum.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['pilot-mit-ende', 'einfuehrung-begleiten'],
      supportingConceptSlugs: ['ausgangswert', 'ki-kompetenz'],
      prerequisiteConceptSlugs: ['ausgangswert', 'ki-kompetenz'],
      exercises: [
        {
          slug: 'ent-plan-fuer-die-erprobung',
          type: 'MULTIPLE_CHOICE',
          title: 'Der Plan auf einer Seite',
          prompt: 'Was steht im Plan, bevor die Erprobung beginnt?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'kaufzusage',
                text: 'Die Zusage, das Werkzeug danach zu kaufen',
                feedback: 'Dann ist es keine Erprobung mehr, sondern ein Kauf mit Vorlauf.',
              },
              {
                id: 'ziel',
                text: 'Ein Ziel, das man nachmessen kann',
                feedback: 'Richtig. „Höchstens 14 Minuten“ lässt sich prüfen, „schneller“ nicht.',
              },
              {
                id: 'stichtag',
                text: 'Der Tag, an dem ihr entscheidet',
                feedback: 'Richtig. Ohne ihn läuft die Erprobung einfach weiter.',
              },
              {
                id: 'alle-funktionen',
                text: 'Eine Liste aller Funktionen, die das Werkzeug hat',
                feedback:
                  'Die findet ihr beim Anbieter. Im Plan steht, was ihr herausfinden wollt.',
              },
              {
                id: 'abbruch',
                text: 'Ein Grund, aus dem ihr sofort aufhört',
                feedback:
                  'Richtig. Mitten im Versuch fällt es schwer, so eine Grenze noch zu ziehen.',
              },
            ],
            correctOptionIds: ['ziel', 'stichtag', 'abbruch'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was musst du wissen, damit am letzten Tag niemand mehr streitet?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['pilot-mit-ende'],
        },
        {
          slug: 'ent-schnitt-und-gruppen',
          type: 'FILL_IN',
          title: 'Was der Schnitt verschweigt',
          prompt:
            'Acht Leute erproben eine KI für Berichte. Vorher brauchten alle 24 Minuten. Jetzt brauchen die vier Geübten zehn Minuten und die vier Ungeübten 30.',
          payload: {
            kind: 'fillIn',
            template:
              'Im Schnitt dauert ein Bericht jetzt {{blank:schnitt}} Minuten. Die Ungeübten sind aber {{blank:langsamer}} Minuten langsamer als vorher.',
            blanks: [
              {
                id: 'schnitt',
                accepted: ['20', 'zwanzig'],
                description: 'Durchschnitt aller acht Leute',
                wrongHint:
                  'Beide Gruppen sind gleich groß. Gesucht ist die Mitte zwischen 10 und 30.',
              },
              {
                id: 'langsamer',
                accepted: ['6', 'sechs'],
                description: 'Unterschied zwischen jetzt und vorher bei den Ungeübten',
                wrongHint: 'Vergleiche 30 Minuten mit den 24 von vorher.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Rechne erst für alle zusammen und dann für jede Gruppe allein.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['pilot-mit-ende', 'einfuehrung-begleiten'],
        },
        {
          slug: 'ent-vom-versuch-in-den-alltag',
          type: 'ORDERING',
          title: 'Vom Versuch in den Alltag',
          prompt: 'Wie kommt ein neues Werkzeug gut in der ganzen Firma an?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die fünf Schritte in die richtige Reihenfolge.',
            items: [
              {
                id: 'abteilungen',
                text: 'Eine Abteilung nach der anderen einführen und üben lassen.',
              },
              { id: 'erproben', text: 'Sechs Wochen lang mit einer gemischten Gruppe erproben.' },
              { id: 'ausgangswert', text: 'Messen, wie es heute läuft.' },
              { id: 'entscheiden', text: 'Am Stichtag entscheiden, ob es weitergeht.' },
              { id: 'ziel', text: 'Daraus ein Ziel ableiten und den Stichtag festlegen.' },
            ],
            correctOrder: ['ausgangswert', 'ziel', 'erproben', 'entscheiden', 'abteilungen'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Ein Ziel wie „ein Drittel schneller“ braucht eine Zahl, von der aus du rechnest.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['pilot-mit-ende', 'einfuehrung-begleiten'],
        },
        {
          slug: 'ent-ziel-knapp-verfehlt',
          type: 'TRANSFER',
          title: 'Knapp daneben',
          prompt: 'Was tust du am Stichtag?',
          transferContext: 'Derselbe Plan, aber das Ergebnis passt nicht ganz dazu.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Stadtbibliothek hat eine KI erprobt, die Bücher beschreibt. Das Ziel war, halb so lange zu brauchen. Geschafft ist ein Drittel weniger, und die Fehler sind nicht mehr geworden. Heute ist Stichtag. Der Anbieter lockt: Wer heute für alle zwölf Filialen bestellt, bekommt 40 Prozent Rabatt.',
            options: [
              {
                id: 'rabatt',
                text: 'Den Rabatt nehmen und in allen Filialen auf einmal starten.',
                quality: 'problematic',
                feedback:
                  'Der Rabatt ändert nichts daran, dass das Ziel verfehlt ist. Und zwölf Filialen auf einmal kann niemand gut begleiten.',
              },
              {
                id: 'nachrechnen',
                text: 'Nachrechnen, ob sich auch ein Drittel lohnt, und nach dem Grund fragen. Dann entscheiden und höchstens eine kurze zweite Runde mit neuem Stichtag anhängen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Ein Drittel weniger kann viel wert sein. Entschieden wird mit Zahlen, und die Erprobung hat weiter ein Ende.',
              },
              {
                id: 'beenden',
                text: 'Beenden, weil das Ziel verfehlt ist.',
                quality: 'acceptable',
                feedback:
                  'Das ist konsequent. Vielleicht verschenkt die Bibliothek damit aber etwas Gutes, denn auch ein Drittel weniger kann sich lohnen.',
              },
              {
                id: 'weiterlaufen',
                text: 'Die Erprobung weiterlaufen lassen, bis das Ergebnis eindeutig ist.',
                quality: 'problematic',
                feedback:
                  'So entsteht der Dauerversuch, den niemand mehr beendet. Wer mehr wissen will, braucht eine genaue Frage und ein neues Datum.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was wusstet ihr beim Start noch nicht, als ihr „halb so lange“ aufgeschrieben habt?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['pilot-mit-ende'],
        },
      ],
    },
    {
      slug: 'viele-einsaetze-im-blick',
      title: 'Viele Einsätze im Blick behalten',
      learningObjectives: [
        'Du kannst erklären, warum Beschäftigte heimlich KI nutzen, und ihnen einen besseren Weg anbieten.',
        'Du kannst mehrere KI-Einsätze regelmäßig vergleichen und entscheiden, welche weiterlaufen.',
      ],
      everydayProblem:
        'Ein Autohaus mit fünf Standorten bezahlt drei KI-Werkzeuge, die alle Texte schreiben. Im Verkauf nutzen sie trotzdem ein viertes, über private Konten. Davon weiß die Geschäftsführung nichts. Und bei einem der bezahlten Werkzeuge erinnert sich niemand mehr, wer es wollte.',
      mentalModel:
        'Denk an einen großen Garten. Durch das Beet trampeln Leute, wenn der Weg außen herum zu lang ist. Nutzen Beschäftigte KI ohne Wissen der Firma, nennt man das Schatten-KI. Oft fehlt ihnen nur ein erlaubtes Werkzeug, das genauso gut hilft. Leg also zuerst einen guten Weg an. Das zweite ist ein fester Rundgang. Geht alle drei Monate jeden Einsatz durch. Was kostet er, was bringt er, und wer kümmert sich? Dann entscheidet ihr: ausbauen, so lassen, ändern oder beenden. Auch Beenden ist ein gutes Ergebnis. Es macht Zeit und Geld frei.',
      workedExample: {
        summary: 'Das Autohaus verschafft sich einen Überblick.',
        annotations: [
          {
            step: 1,
            text: 'Fragen ohne Strafe: Die Geschäftsführung fragt, wer welche KI nutzt, und sagt zu, dass niemand Ärger bekommt. Es kommen elf Einsätze zusammen. Bekannt waren sieben.',
          },
          {
            step: 2,
            text: 'Grund suchen: Warum private Konten? Keines der drei bezahlten Werkzeuge kann ein Angebot aus der Preisliste schreiben. Das vierte kann es.',
          },
          {
            step: 3,
            text: 'Guten Weg anlegen: Das Autohaus prüft das vierte Werkzeug und richtet Firmenkonten ein. Eingaben werden dort nicht zum Training genutzt. Erst danach gilt die Regel, dass private Konten für die Arbeit tabu sind. Kundendaten darf dort schon ab dem ersten Tag niemand mehr eingeben.',
          },
          {
            step: 4,
            text: 'Doppeltes beenden: Das neue Werkzeug kann auch, was die drei alten können. Sie kosteten zusammen 640 Euro im Monat und laufen aus.',
          },
          {
            step: 5,
            text: 'Kosten zuordnen: Jeder Einsatz bekommt eine Obergrenze im Monat und eine verantwortliche Person. Sind 80 Prozent verbraucht, bekommt sie eine Nachricht.',
          },
          {
            step: 6,
            text: 'Rundgang festlegen: Alle drei Monate gehen drei Leute die Liste durch. Für jeden Einsatz sagen sie, ob er ausgebaut wird, so bleibt, geändert wird oder endet.',
          },
        ],
        outcome:
          'Beim zweiten Rundgang endet ein Einsatz, den seit zehn Wochen niemand geöffnet hat. Von dem Geld bekommt die Werkstatt ein Werkzeug, auf das sie seit einem Jahr wartet.',
      },
      reflectionPrompts: [
        'Welches Werkzeug fehlt bei euch so sehr, dass sich Leute selbst helfen?',
        'Welchen KI-Einsatz würde in deiner Firma niemand vermissen?',
      ],
      commonMistakes: [
        {
          mistake: 'Private Konten verbieten und sonst nichts tun.',
          why: 'Die Arbeit ist ja noch da. Dann nutzen viele die KI weiter und erzählen es nur nicht mehr.',
          fix: 'Kundendaten in privaten Konten sofort stoppen. Dann ein erlaubtes Werkzeug anbieten, das die Aufgabe wirklich kann.',
        },
        {
          mistake: 'Erfolg an der Zahl der Einsätze messen.',
          why: 'Zwanzig Einsätze klingen nach Fortschritt. Ob sie jemandem helfen, sagt die Zahl nicht.',
          fix: 'Zu jedem Einsatz Nutzen, Kosten und eine verantwortliche Person aufschreiben.',
        },
        {
          mistake: 'Einen Einsatz behalten, weil er schon so viel gekostet hat.',
          why: 'Das Geld ist ausgegeben, egal wie ihr entscheidet. Zurück kommt es auch nicht, wenn ihr weitermacht.',
          fix: 'Nur fragen, was der Einsatz ab heute kostet und was er ab heute bringt.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['schatten-ki', 'ki-portfolio'],
      supportingConceptSlugs: ['ki-verzeichnis', 'gesamtkosten'],
      prerequisiteConceptSlugs: ['ki-verzeichnis', 'governance-im-betrieb', 'gesamtkosten'],
      exercises: [
        {
          slug: 'ent-beim-rundgang',
          type: 'CLASSIFICATION',
          title: 'Beim Rundgang',
          prompt: 'Was beschließt ihr für jeden Einsatz?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jeden Einsatz zu.',
            categories: [
              { id: 'ausbauen', label: 'Ausbauen' },
              { id: 'aendern', label: 'Ändern' },
              { id: 'beenden', label: 'Beenden' },
            ],
            items: [
              {
                id: 'alte-preise',
                text: 'Hilft beim Schreiben von Angeboten, aber in jedem fünften stehen alte Preise.',
                correctCategoryId: 'aendern',
                feedback: 'Der Nutzen ist da. Es fehlt eine aktuelle Preisliste.',
              },
              {
                id: 'ungenutzt',
                text: 'Kostet 200 Euro im Monat. Seit einem Vierteljahr hat ihn niemand geöffnet.',
                correctCategoryId: 'beenden',
                feedback: 'Niemand nutzt ihn, also vermisst ihn auch niemand.',
              },
              {
                id: 'lager',
                text: 'Spart einem Lager neun Stunden in der Woche. Zwei weitere Standorte fragen danach.',
                correctCategoryId: 'ausbauen',
                feedback: 'Gemessener Nutzen und echte Nachfrage. Besser geht es kaum.',
              },
              {
                id: 'verwaist',
                text: 'Die Ergebnisse sind gut, aber die verantwortliche Person hat die Firma verlassen.',
                correctCategoryId: 'aendern',
                feedback: 'Der Einsatz bleibt, aber er braucht sofort jemanden, der sich kümmert.',
              },
              {
                id: 'doppelt',
                text: 'Macht genau dasselbe wie ein anderes Werkzeug im Haus, kostet aber das Doppelte.',
                correctCategoryId: 'beenden',
                feedback: 'Eines von beiden reicht, und zwar das günstigere.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Frag zuerst, ob der Einsatz jemandem hilft. Dann, ob etwas im Weg steht.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['ki-portfolio'],
        },
        {
          slug: 'ent-vertraege-im-privaten-konto',
          type: 'SINGLE_CHOICE',
          title: 'Verträge im privaten Konto',
          prompt: 'Was ist der beste erste Schritt?',
          payload: {
            kind: 'singleChoice',
            context:
              'In einem Maschinenbaubetrieb übersetzt der Einkauf Lieferverträge mit einer KI, über private Konten. Das kommt zufällig heraus. Ein erlaubtes Werkzeug zum Übersetzen gibt es im Betrieb nicht.',
            options: [
              {
                id: 'abmahnen',
                text: 'Alle Beteiligten abmahnen, damit es sich herumspricht.',
                feedback:
                  'Herumsprechen wird sich vor allem, dass man so etwas besser nicht zugibt. Beim nächsten Mal erfährst du es nicht.',
              },
              {
                id: 'stoppen-und-anbieten',
                text: 'Bitten, keine Verträge mehr hochzuladen, nach dem Bedarf fragen und schnell ein geprüftes Werkzeug bereitstellen.',
                feedback:
                  'Richtig. Das Risiko endet sofort, und die Arbeit geht weiter. Der Einkauf hat ja gezeigt, dass er das Werkzeug braucht.',
              },
              {
                id: 'dulden',
                text: 'Nichts unternehmen, denn die Übersetzungen sind gut und sparen Geld.',
                feedback:
                  'In den Verträgen stehen Preise und Namen. Was mit ihnen in einem privaten Konto geschieht, weiß niemand.',
              },
              {
                id: 'rundmail',
                text: 'Eine Rundmail schreiben, dass KI im Betrieb verboten ist.',
                feedback:
                  'Verträge kommen weiter auf Englisch an. Ohne Ersatz sucht sich der Einkauf den nächsten heimlichen Weg.',
              },
            ],
            correctOptionId: 'stoppen-und-anbieten',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Antwort beendet das Risiko und löst trotzdem das Problem des Einkaufs?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['schatten-ki'],
        },
        {
          slug: 'ent-kosten-je-stunde',
          type: 'FILL_IN',
          title: 'Billig oder günstig?',
          prompt:
            'Einsatz A kostet 600 Euro im Monat und spart 30 Stunden. Einsatz B kostet 200 Euro im Monat und spart vier Stunden.',
          payload: {
            kind: 'fillIn',
            template:
              'Bei Einsatz A kostet eine gesparte Stunde {{blank:a}} Euro. Bei Einsatz B sind es {{blank:b}} Euro.',
            blanks: [
              {
                id: 'a',
                accepted: ['20', 'zwanzig'],
                description: 'Kosten von A geteilt durch gesparte Stunden',
                wrongHint: 'Teile 600 durch 30.',
              },
              {
                id: 'b',
                accepted: ['50', 'fünfzig', 'fuenfzig'],
                description: 'Kosten von B geteilt durch gesparte Stunden',
                wrongHint: 'Teile 200 durch vier.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Verteile die Kosten eines Monats auf die Stunden, die er spart.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['ki-portfolio'],
        },
        {
          slug: 'ent-schon-so-viel-bezahlt',
          type: 'TRANSFER',
          title: '„Wir haben schon so viel bezahlt“',
          prompt: 'Was empfiehlst du der Geschäftsführung?',
          transferContext: 'Derselbe Rundgang, jetzt bei einem Einsatz, an dem viele hängen.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Verlag hat 80.000 Euro in einen eigenen KI-Assistenten gesteckt. Er kostet weiter 1.500 Euro im Monat und spart dem ganzen Haus fünf Stunden. Eine fertige Lösung für 90 Euro im Monat könnte fast dasselbe. „Nach so viel Geld hören wir doch jetzt nicht auf“, sagt der Geschäftsführer.',
            options: [
              {
                id: 'frist',
                text: 'Dem Assistenten noch drei Monate geben, mit einem messbaren Ziel und einem festen Enddatum.',
                quality: 'acceptable',
                feedback:
                  'Immerhin gibt es dann ein Ende. Wahrscheinlich bezahlt der Verlag aber 4.500 Euro für eine Antwort, die er schon kennt.',
              },
              {
                id: 'weiter',
                text: 'Weitermachen, sonst waren die 80.000 Euro umsonst.',
                quality: 'problematic',
                feedback:
                  'Das Geld ist weg, so oder so. Wer weitermacht, zahlt nur jeden Monat 1.500 Euro dazu.',
              },
              {
                id: 'beenden',
                text: 'Beenden, wichtige Inhalte sichern, auf die fertige Lösung wechseln und aufschreiben, was ihr daraus gelernt habt.',
                quality: 'optimal',
                feedback:
                  'Richtig. Es zählt, was er ab heute kostet und bringt. Und was ihr gelernt habt, hilft beim nächsten Einsatz.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Würdet ihr den Assistenten heute noch einmal kaufen, für 1.500 Euro im Monat?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['ki-portfolio', 'kaufen-oder-bauen'],
        },
      ],
    },
  ],
};
