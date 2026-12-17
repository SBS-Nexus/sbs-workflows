import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 11: KI-Agenten. Fester Ablauf oder Agent, Auftrag mit klarem Ende,
 * lange Läufe, Grenzen und Freigaben, Läufe nachlesen und bewerten.
 *
 * Baut auf der Werkzeugschleife aus „Tool Calling in der Praxis“ auf. Das Modul
 * kommt ohne Terminal und ohne Konto bei einem Anbieter aus und gehört deshalb
 * auch in den Pfad für Product- und Business-Rollen.
 *
 * Betriebe, Werkzeuge, Läufe und Zahlen sind erfunden. Aussagen über das
 * Verhalten von Agenten sind mit mindestens zwei Anbieter- oder
 * Fachdokumentationen belegt oder eingeschränkt; Fundstellen:
 * docs/QUELLEN.md (Stufe 11).
 */
export const kiAgentenModule: ModuleDraft = {
  slug: 'ki-agenten',
  title: 'KI-Agenten: beauftragen, begrenzen, prüfen',
  summary:
    'Wann ein Agent lohnt und wann ein fester Ablauf reicht. Wie ein Auftrag ein klares Ende bekommt, wie lange Läufe gelingen und wie du Grenzen, Freigaben und Prüfungen festlegst.',
  rationale:
    'Ein Agent entscheidet selbst, was er als Nächstes tut. Das hilft bei Aufgaben, deren Schritte vorher niemand kennt, und es macht Fehler teurer und schwerer zu finden. Wer Auftrag, Grenzen und Prüfung festlegt, behält die Kontrolle, auch wenn gerade niemand zusieht.',
  prerequisiteModuleSlugs: ['tool-calling-praxis'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'fester-ablauf-oder-agent',
      title: 'Fester Ablauf oder Agent?',
      learningObjectives: [
        'Du kannst einen festen Ablauf von einem Agenten unterscheiden.',
        'Du kannst für eine Aufgabe begründen, welche der beiden Formen passt.',
      ],
      everydayProblem:
        'Eure Werkstatt möchte Rechnungen erfassen und Reklamationen klären lassen. Ein Anbieter schlägt für beides „einen autonomen Agenten“ vor. Bei der Rechnung stehen die Schritte seit Jahren fest: lesen, nachrechnen, buchen. Bei einer Reklamation weiß vorher niemand, wo die Ursache liegt. Braucht ihr wirklich für beides dasselbe?',
      mentalModel:
        'Ein fester Ablauf ist wie ein Rezept: Das Programm gibt die Schritte vor, das Modell hilft bei einzelnen davon. Ein Agent ist wie eine Fachkraft mit einem Auftrag: Nach jedem Ergebnis entscheidet das Modell selbst, was es als Nächstes tut. Technisch ist das die Werkzeugschleife, die du schon kennst. Neu ist, dass niemand vorher weiß, welche Schritte sie nimmt und wie viele. Das kostet meist mehr, dauert länger und lässt sich schwerer testen.',
      workedExample: {
        summary:
          'Zwei Aufgaben aus derselben Werkstatt. Die eine passt in ein Rezept, die andere nicht.',
        annotations: [
          {
            step: 1,
            text: 'Rechnung erfassen: Das Modell liest die Felder aus, das Programm rechnet nach und bucht. Jede Rechnung braucht dieselben drei Schritte.',
          },
          {
            step: 2,
            text: 'Reklamation klären: Eine Kundin schreibt, ihre Heizung falle nachts aus. Das Modell liest zuerst die früheren Aufträge.',
          },
          {
            step: 3,
            text: 'Dort steht: „Regler im März getauscht.“ Erst dieses Ergebnis bringt das Modell darauf, die Teilenummer nachzuschlagen.',
          },
          {
            step: 4,
            text: 'Zu dieser Nummer gibt es eine Herstellermeldung. Weitersuchen lohnt nicht mehr, das Modell schreibt seinen Vorschlag.',
          },
          {
            step: 5,
            text: 'Bei der nächsten Reklamation ist der Regler in Ordnung, und der Weg sieht ganz anders aus.',
          },
        ],
        outcome:
          'Eine Frage hilft beim Entscheiden: Kannst du die Schritte aufschreiben, bevor du den Fall kennst? Dann schreib sie ins Programm. Wenn nicht, ist es eine Aufgabe für einen Agenten.',
      },
      reflectionPrompts: [
        'Welche Aufgabe bei euch läuft jedes Mal gleich ab, obwohl sie sich nach Einzelfall anfühlt?',
        'Bei welcher Aufgabe entscheidet ihr erst nach jedem Zwischenergebnis, wie es weitergeht?',
      ],
      commonMistakes: [
        {
          mistake: 'Einen Agenten bauen, weil er mehr kann.',
          why: 'Wo die Schritte feststehen, bringt die Freiheit nichts. Du bezahlst zusätzliche Anfragen und bekommst Abläufe, die sich von Mal zu Mal unterscheiden.',
          fix: 'Mit der einfachsten Lösung anfangen und erst ausbauen, wenn sie nachweislich nicht reicht.',
        },
        {
          mistake: 'Den ganzen Vorgang abgeben, obwohl nur eine Stelle offen ist.',
          why: 'Dann werden auch die Schritte unsicher, die bisher verlässlich waren.',
          fix: 'Den festen Ablauf behalten und nur die offene Stelle einem Agenten geben.',
        },
      ],
      estimatedMinutes: 9,
      primaryConceptSlugs: ['fester-ablauf', 'ki-agent'],
      supportingConceptSlugs: ['werkzeugschleife', 'token-abrechnung'],
      prerequisiteConceptSlugs: ['werkzeugschleife', 'schleifengrenze'],
      exercises: [
        {
          slug: 'ablauf-oder-agent-zuordnen',
          type: 'CLASSIFICATION',
          title: 'Was reicht hier?',
          prompt: 'Welche Lösung ist die einfachste, die für die Aufgabe reicht?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jeder Aufgabe die einfachste passende Lösung zu.',
            categories: [
              { id: 'ablauf', label: 'Fester Ablauf mit Modell' },
              { id: 'programm', label: 'Programm ohne Modell' },
              { id: 'agent', label: 'Agent' },
            ],
            items: [
              {
                id: 'erinnerung',
                text: 'Am Tag vor jedem Termin eine Erinnerung verschicken.',
                correctCategoryId: 'programm',
                feedback: 'Datum und Text stehen fest. Hier gibt es nichts zu verstehen.',
              },
              {
                id: 'postfach',
                text: 'Jede Kundenmail lesen und in eines von fünf Postfächern legen.',
                correctCategoryId: 'ablauf',
                feedback:
                  'Freien Text verstehen kann nur das Modell. Die Schritte sind trotzdem immer dieselben.',
              },
              {
                id: 'strom',
                text: 'Herausfinden, warum drei Maschinen seit Montag mehr Strom verbrauchen.',
                correctCategoryId: 'agent',
                feedback:
                  'Wo nachzusehen ist, zeigt erst das jeweils letzte Ergebnis: Messwerte, Wartungsbuch oder Schichtplan.',
              },
              {
                id: 'uebersetzen',
                text: 'Angebote übersetzen und danach prüfen, ob alle Preise gleich geblieben sind.',
                correctCategoryId: 'ablauf',
                feedback: 'Zwei Schritte, immer in derselben Reihenfolge.',
              },
              {
                id: 'summe',
                text: 'Die Beträge aller gebuchten Rechnungen eines Monats addieren.',
                correctCategoryId: 'programm',
                feedback: 'Das ist Rechnen. Ein Programm macht es schneller und ohne Fehler.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Muss jemand freien Text verstehen? Und steht vorher fest, was nach jedem Schritt kommt?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Nur bei einer der fünf Aufgaben hängt der nächste Schritt davon ab, was der vorige ergeben hat.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['fester-ablauf', 'ki-agent'],
        },
        {
          slug: 'woran-agent-erkennen',
          type: 'SINGLE_CHOICE',
          title: 'Woran erkennst du einen Agenten?',
          prompt: 'Welches Merkmal unterscheidet einen Agenten von einem festen Ablauf?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'werkzeuge',
                text: 'Er benutzt Werkzeuge.',
                feedback: 'Das kann ein fester Ablauf auch, zum Beispiel immer in Schritt zwei.',
              },
              {
                id: 'ohne-mensch',
                text: 'Er arbeitet ohne Grenzen und ohne Menschen.',
                feedback:
                  'Ein Agent kann enge Grenzen haben und an festgelegten Stellen nachfragen. Er bleibt trotzdem ein Agent.',
              },
              {
                id: 'mehrere-schritte',
                text: 'Er braucht mehrere Schritte.',
                feedback: 'Auch ein Rezept hat viele Schritte. Sie stehen nur schon vorher fest.',
              },
              {
                id: 'entscheidet',
                text: 'Das Modell entscheidet nach jedem Ergebnis, was als Nächstes geschieht.',
                feedback: 'Richtig. Beim festen Ablauf entscheidet das der Programmcode.',
              },
            ],
            correctOptionId: 'entscheidet',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer legt in beiden Fällen fest, welcher Schritt der nächste ist?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['ki-agent'],
        },
        {
          slug: 'einfach-zuerst',
          type: 'ORDERING',
          title: 'Vom Einfachen zum Aufwendigen',
          prompt:
            'Ein Team möchte Anfragen an die Werkstatt beantworten lassen. In welcher Reihenfolge probiert es die Lösungen aus?',
          payload: {
            kind: 'ordering',
            instruction: 'Beginne mit der einfachsten Lösung.',
            items: [
              {
                id: 'agent',
                text: 'Ein Agent, der seine Werkzeuge und Schritte selbst wählt',
              },
              {
                id: 'ein-aufruf',
                text: 'Eine einzelne Anfrage an das Modell mit gutem Prompt',
              },
              {
                id: 'mehrere-agenten',
                text: 'Mehrere Agenten, die sich gegenseitig Aufgaben geben',
              },
              {
                id: 'ablauf',
                text: 'Ein fester Ablauf aus mehreren Anfragen mit Prüfungen dazwischen',
              },
            ],
            correctOrder: ['ein-aufruf', 'ablauf', 'agent', 'mehrere-agenten'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Mit jeder Stufe entscheidet das Programm weniger und das Modell mehr.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['fester-ablauf', 'ki-agent'],
        },
        {
          slug: 'reisekosten-komplett-abgeben',
          type: 'TRANSFER',
          title: 'Alles dem Agenten?',
          prompt: 'Was schlägst du der Buchhaltung vor?',
          transferContext: 'Dieselbe Entscheidung, jetzt bei Reisekosten statt bei Reklamationen.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Programm liest Reisebelege ein, prüft sie gegen die Reiserichtlinie und bucht sie. Das klappt bei neun von zehn Belegen. Beim zehnten fehlt etwas, und jemand sucht in Kalender und Mails nach der Erklärung. Die Buchhaltung möchte das Programm durch einen Agenten ersetzen, „damit endlich alles automatisch läuft“.',
            options: [
              {
                id: 'ersetzen',
                text: 'Das Programm ersetzen. Der Agent kann schließlich beides.',
                quality: 'problematic',
                feedback:
                  'Damit werden auch die neun Belege unsicher, die heute ohne Probleme durchlaufen, und jeder kostet zusätzliche Anfragen.',
              },
              {
                id: 'nur-unklare',
                text: 'Das Programm behalten und nur die unklaren Belege an einen Agenten geben, der eine Erklärung sucht und vorschlägt.',
                quality: 'optimal',
                feedback:
                  'Richtig. Das Feste bleibt fest. Die Suche in Kalender und Mails sieht jedes Mal anders aus, und genau dafür lohnt ein Agent.',
              },
              {
                id: 'lassen',
                text: 'Alles lassen, wie es ist.',
                quality: 'acceptable',
                feedback:
                  'Das ist verlässlich und bei wenigen Belegen vernünftig. Die Sucharbeit beim zehnten bleibt aber liegen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'An welcher Stelle des Vorgangs steht der nächste Schritt wirklich nicht fest?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['fester-ablauf', 'ki-agent'],
        },
      ],
    },
    {
      slug: 'auftrag-mit-klarem-ende',
      title: 'Ein Auftrag mit klarem Ende',
      learningObjectives: [
        'Du kannst einem Agenten einen Auftrag mit Ziel, Bedingungen, Grenzen und Ausweg geben.',
        'Du kannst festlegen, wie geprüft wird, ob der Auftrag wirklich erledigt ist.',
      ],
      everydayProblem:
        'Du gibst einem Agenten den Auftrag: „Kümmere dich um Ersatz für den Filter OF-2040.“ Nach dreißig Runden meldet er: „Erledigt, ich habe einen passenden Filter gefunden.“ Der Filter hat den falschen Anschluss, kostet das Doppelte und kommt erst in sechs Wochen. Was „passend“ heißt, hattest du ihm nicht gesagt.',
      mentalModel:
        'Stell dir vor, du beauftragst jemanden, den du nicht mehr erreichst, sobald die Arbeit beginnt. Auf dem Zettel müsste stehen: das Ziel, die Bedingungen, was tabu ist, wie das Ergebnis aussieht und was gilt, wenn es keine Lösung gibt. Und wenn am Ende „fertig“ gemeldet wird, ist das zunächst nur eine Behauptung. Prüfen muss sie etwas, das nicht vom Modell abhängt: dein Programm, eine Rechnung, ein Test oder ein Mensch.',
      workedExample: {
        summary: 'Aus „Kümmere dich um Ersatz“ wird ein Auftrag, den man prüfen kann.',
        annotations: [
          {
            step: 1,
            text: 'Ziel: „Finde bis zu drei Ersatzfilter für OF-2040.“',
          },
          {
            step: 2,
            text: 'Bedingungen: „Anschluss 3/4 Zoll, höchstens 40 Euro, Lieferung bis Freitag.“',
          },
          {
            step: 3,
            text: 'Grenzen: „Such nur im Katalog und bei unseren zwei Stammlieferanten. Bestelle nichts.“',
          },
          {
            step: 4,
            text: 'Ergebnis: „Nenne je Vorschlag Artikelnummer, Anschluss, Preis, Liefertag und Fundstelle.“',
          },
          {
            step: 5,
            text: 'Ausweg: „Erfüllt kein Filter alle Bedingungen, sag das und nenne, woran es scheitert.“',
          },
        ],
        outcome:
          'Anschluss, Preis und Liefertag vergleicht das Programm danach selbst mit dem Katalog. Stimmt etwas nicht, geht der Vorschlag mit dem Grund zurück, und die Schleife läuft weiter. Erst wenn die Prüfung besteht, ist der Auftrag erledigt.',
      },
      reflectionPrompts: [
        'Welche Bedingung kennt bei euch jeder, sodass sie in keinem Auftrag mehr steht?',
        'Woran würde ein Programm erkennen, dass eine typische Aufgabe von dir erledigt ist?',
      ],
      commonMistakes: [
        {
          mistake: 'Die Meldung „fertig“ als Nachweis nehmen.',
          why: 'Das Modell kann sich irren oder einen Schritt auslassen und trotzdem überzeugt klingen.',
          fix: 'Vorher festlegen, was geprüft wird, und die Prüfung außerhalb des Modells laufen lassen.',
        },
        {
          mistake: 'Dem Agenten jeden einzelnen Schritt vorschreiben.',
          why: 'Passt ein Schritt nicht zum Fall, steht sich der Auftrag selbst im Weg. Und wenn der Weg feststeht, brauchst du keinen Agenten.',
          fix: 'Ziel, Bedingungen und Grenzen beschreiben. Feste Wege als festen Ablauf bauen.',
        },
        {
          mistake: 'Keinen Ausweg nennen.',
          why: 'Ohne die Möglichkeit „geht nicht“ sucht das Modell endlos weiter oder verkauft dir den nächstbesten Treffer als Lösung.',
          fix: 'Ausdrücklich erlauben, dass es keine Lösung gibt, und nach dem Grund fragen.',
        },
      ],
      estimatedMinutes: 9,
      primaryConceptSlugs: ['agenten-auftrag', 'fertig-kriterium'],
      supportingConceptSlugs: ['ausgabe-und-wahrheit', 'werkzeugschleife'],
      prerequisiteConceptSlugs: ['ki-agent', 'ausgabe-und-wahrheit'],
      exercises: [
        {
          slug: 'auftrag-was-fehlt',
          type: 'MULTIPLE_CHOICE',
          title: 'Was fehlt im Auftrag?',
          prompt: 'Welche Angaben braucht der Agent noch? Wähle alle aus.',
          payload: {
            kind: 'multipleChoice',
            context: 'Der Auftrag lautet: „Geh die offenen Angebote durch und kümmere dich darum.“',
            options: [
              {
                id: 'welche',
                text: 'Ab wann ein Angebot als offen gilt',
                feedback: 'Ja. Sonst entscheidet das Modell, ob drei Tage schon zu lange sind.',
              },
              {
                id: 'wichtig',
                text: 'Dass die Aufgabe sehr wichtig ist',
                feedback: 'Nein. Damit weiß der Agent nicht genauer, was er tun soll.',
              },
              {
                id: 'anschreiben',
                text: 'Ob er Kundinnen und Kunden anschreiben darf',
                feedback:
                  'Ja. „Kümmern“ kann eine Liste bedeuten oder fünfzig verschickte Mails. Diese Grenze gehört zusätzlich ins Programm.',
              },
              {
                id: 'ergebnis',
                text: 'Was am Ende vorliegen soll',
                feedback: 'Ja. Erst dann lässt sich prüfen, ob er fertig ist.',
              },
              {
                id: 'reihenfolge',
                text: 'In welcher Reihenfolge er seine Werkzeuge aufrufen soll',
                feedback:
                  'Nein. Den Weg wählt der Agent nach dem, was er findet. Stünde er fest, wäre es ein fester Ablauf.',
              },
            ],
            correctOptionIds: ['welche', 'anschreiben', 'ergebnis'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was würdest du nachfragen, wenn dir jemand diesen Zettel hinlegt und geht?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Drei Angaben fehlen: eine zu den Bedingungen, eine zu den Grenzen, eine zum Ergebnis.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['agenten-auftrag'],
        },
        {
          slug: 'fertig-wer-prueft',
          type: 'CLASSIFICATION',
          title: 'Wer kann das prüfen?',
          prompt: 'Diese Sätze sollen festlegen, wann ein Auftrag fertig ist. Taugen sie dafür?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jedem Satz zu, wer ihn prüfen kann.',
            categories: [
              { id: 'mensch', label: 'Ein Mensch' },
              { id: 'programm', label: 'Ein Programm' },
              { id: 'niemand', label: 'So niemand' },
            ],
            items: [
              {
                id: 'vollstaendig',
                text: 'Jede der 34 Rechnungsnummern steht genau einmal in der Liste.',
                correctCategoryId: 'programm',
                feedback: 'Zählen und vergleichen kann ein Programm ohne Modell.',
              },
              {
                id: 'ton',
                text: 'Die Antwort klingt freundlich und passt zu unserem Haus.',
                correctCategoryId: 'mensch',
                feedback:
                  'Das ist ein Urteil. Ein Mensch kann es fällen, am besten mit zwei, drei Beispielen als Maßstab.',
              },
              {
                id: 'sicher',
                text: 'Der Agent ist sich sicher, dass alles stimmt.',
                correctCategoryId: 'niemand',
                feedback: 'Überzeugung ist kein Nachweis. Der Satz sagt nichts über das Ergebnis.',
              },
              {
                id: 'summe',
                text: 'Positionen und Steuer ergeben zusammen den Rechnungsbetrag.',
                correctCategoryId: 'programm',
                feedback: 'Das lässt sich nachrechnen.',
              },
              {
                id: 'gruendlich',
                text: 'Es wurde gründlich recherchiert.',
                correctCategoryId: 'niemand',
                feedback:
                  'Was gründlich heißt, steht nirgends. Prüfbar wäre: „Beide Lieferanten abgefragt, je Angabe eine Fundstelle.“',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Könnten zwei Leute dasselbe Ergebnis prüfen und zum selben Schluss kommen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['fertig-kriterium'],
        },
        {
          slug: 'auftrag-ohne-treffer',
          type: 'SINGLE_CHOICE',
          title: 'Wenn nichts passt',
          prompt:
            'Für einen Filter gibt es keinen Ersatz unter 40 Euro. Der Agent schlägt trotzdem einen für 52 Euro vor und nennt ihn „passend“. Welche Änderung am Auftrag hilft am meisten?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'grossbuchstaben',
                text: '„HÖCHSTENS 40 EURO“ in Großbuchstaben schreiben.',
                feedback:
                  'Die Grenze war klar. Es fehlt die Erlaubnis, ohne Treffer zurückzukommen.',
              },
              {
                id: 'mehr-runden',
                text: 'Mehr Runden erlauben.',
                feedback: 'Es gibt keinen passenden Filter. Längeres Suchen ändert daran nichts.',
              },
              {
                id: 'ausweg',
                text: 'Ergänzen: „Erfüllt kein Filter alle Bedingungen, sag das und nenne den Grund.“',
                feedback:
                  'Richtig. Jetzt ist „kein Treffer“ ein gültiges Ergebnis, und du erfährst, dass es am Preis liegt.',
              },
              {
                id: 'anheben',
                text: 'Die Grenze auf 60 Euro anheben.',
                feedback:
                  'Vielleicht ist das am Ende sinnvoll. Aber das entscheidest du, wenn du den Grund kennst.',
              },
            ],
            correctOptionId: 'ausweg',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Erinnere dich an das Schema mit dem fehlenden Termin: Was muss das Modell ausdrücken können?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['agenten-auftrag'],
        },
        {
          slug: 'fertig-gemeldet',
          type: 'TRANSFER',
          title: '„Fertig, 214 Dubletten zusammengeführt“',
          prompt: 'Was machst du mit der Meldung?',
          transferContext: 'Dasselbe Prinzip, jetzt beim Aufräumen einer Kundendatei.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Agent hat in einer Kopie der Kundendatei doppelte Einträge zusammengeführt. Nach einer Stunde meldet er: „Fertig, 214 Dubletten zusammengeführt, keine Daten verloren.“ Die Leitung möchte die Kopie übernehmen und die Meldung als Nachweis ablegen.',
            options: [
              {
                id: 'selbst-pruefen-lassen',
                text: 'Den Agenten bitten, seine Arbeit noch einmal zu kontrollieren.',
                quality: 'acceptable',
                feedback:
                  'Das findet manches. Denselben Irrtum übersieht er aber leicht auch beim zweiten Mal.',
              },
              {
                id: 'ablegen',
                text: 'Die Kopie übernehmen. Die Zahl ist genau genug.',
                quality: 'problematic',
                feedback:
                  'Eine genaue Zahl ist kein Beleg. Ob zwei verschiedene Personen zusammengelegt wurden, verrät sie nicht.',
              },
              {
                id: 'vergleichen',
                text: 'Ein Programm prüfen lassen, ob jede alte Kundennummer noch auffindbar ist, und zwanzig zusammengeführte Paare selbst ansehen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Das Programm belegt „nichts verloren“, die Stichprobe zeigt, ob wirklich dieselben Personen gemeint waren.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche der beiden Behauptungen kann ein Programm prüfen, und wofür braucht es deinen Blick?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['fertig-kriterium'],
        },
      ],
    },
    {
      slug: 'lange-laeufe',
      title: 'Lange Läufe im Griff behalten',
      learningObjectives: [
        'Du kannst erklären, warum ein langer Lauf den Überblick verliert und was ein gesicherter Zwischenstand daran ändert.',
        'Du kannst einen Teilauftrag so abgeben, dass nur das Ergebnis zurückkommt.',
      ],
      everydayProblem:
        'Ein Agent soll sechzig Wartungsverträge durchgehen und alle mit alter Preisliste notieren. Nach vierzig Verträgen fällt die Verbindung aus, und er beginnt wieder beim ersten. Beim zweiten Anlauf kommt er durch. Aber Vertrag 12 steht doppelt in der Liste, und drei andere fehlen.',
      mentalModel:
        'Denk an eine Werkstatt mit Schichtwechsel. Die neue Schicht weiß nur, was im Übergabebuch steht. So geht es auch einem Agenten nach einem Abbruch. Sein Verlauf wächst mit jedem Ergebnis, kostet bei jeder Anfrage Token, und je voller er wird, desto leichter geht Wichtiges unter. Viele Programme kürzen ihn deshalb unterwegs, und dabei kann etwas verloren gehen. Was bleiben muss, gehört nach draußen: in eine Liste oder Tabelle, die das Programm aufbewahrt.',
      workedExample: {
        summary:
          'Derselbe Auftrag mit einem Übergabebuch: sechzig Verträge, eine Liste außerhalb des Verlaufs und ein abgegebener Teilauftrag.',
        annotations: [
          {
            step: 1,
            text: 'Zu Beginn legt das Programm eine Liste mit allen sechzig Vertragsnummern an. Jede steht auf „offen“.',
          },
          {
            step: 2,
            text: 'Der Agent liest den ersten offenen Vertrag und speichert sein Ergebnis: „V-001, alte Preisliste, Seite 3“. Damit ist der Eintrag erledigt.',
          },
          {
            step: 3,
            text: 'Den Vertragstext nimmt das Programm danach aus dem Verlauf. Das Ergebnis und die Fundstelle stehen ja in der Liste.',
          },
          {
            step: 4,
            text: 'Bei V-023 müsste jemand zwölf Mails lesen. Das gibt der Agent ab: „Welche Preisliste gilt für V-023? Lies nur die Mails zu diesem Vertrag. Antworte mit Preisliste, Datum und Fundstelle.“',
          },
          {
            step: 5,
            text: 'Ein zweiter Agent liest die Mails in seinem eigenen, leeren Verlauf. Zurück kommt ein Satz statt zwölf Mails.',
          },
        ],
        outcome:
          'Fällt nach vierzig Verträgen die Verbindung aus, liest der neue Lauf die Liste und macht beim ersten offenen Eintrag weiter. Fertig ist er, wenn nichts mehr offen ist. Das zählt das Programm.',
      },
      reflectionPrompts: [
        'Was müsste bei deiner Arbeit im Übergabebuch stehen, damit morgen jemand anderes weitermachen kann?',
        'Welchen Teil einer größeren Aufgabe könntest du mit drei Sätzen abgeben, ohne die Vorgeschichte zu erzählen?',
      ],
      commonMistakes: [
        {
          mistake: 'Die Ergebnisse sammeln und erst am Ende speichern.',
          why: 'Bis dahin stehen sie nur im Verlauf. Bricht der Lauf ab oder wird der Verlauf gekürzt, sind sie weg.',
          fix: 'Nach jedem abgeschlossenen Teil speichern: was erledigt ist, was herauskam und wo es steht.',
        },
        {
          mistake: 'Einen Teilauftrag mit einem Stichwort abgeben.',
          why: 'Der zweite Agent kennt das bisherige Gespräch nicht. Er rät, was gemeint ist, oder macht etwas doppelt.',
          fix: 'Ziel, Grenzen, erlaubte Quellen und die Form der Antwort mitgeben.',
        },
        {
          mistake: 'Für jede Aufgabe gleich mehrere Agenten einsetzen.',
          why: 'Jeder muss sich einlesen, das vervielfacht die Token. Teile, die voneinander abhängen, passen am Ende nicht zusammen.',
          fix: 'Mit einem Agenten anfangen. Nur abgeben, was unabhängig ist und viel Lesestoff braucht.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['zwischenstand-sichern', 'teilauftrag-abgeben'],
      supportingConceptSlugs: ['context-window', 'token-abrechnung', 'fertig-kriterium'],
      prerequisiteConceptSlugs: [
        'agenten-auftrag',
        'fertig-kriterium',
        'gespraechsverlauf-mitschicken',
        'context-window',
      ],
      exercises: [
        {
          slug: 'verlauf-oder-liste',
          type: 'CLASSIFICATION',
          title: 'Behalten, sichern oder weglassen?',
          prompt:
            'Der Verlauf wird zu lang und muss gekürzt werden. Wohin gehören diese Angaben aus dem Lauf über sechzig Verträge?',
          payload: {
            kind: 'classification',
            instruction: 'Wähle für jede Angabe den passenden Platz.',
            categories: [
              { id: 'weg', label: 'Kann weg' },
              { id: 'liste', label: 'In die Liste außerhalb' },
              { id: 'immer', label: 'Bei jeder Anfrage mitschicken' },
            ],
            items: [
              {
                id: 'erledigte',
                text: 'Welche Verträge schon geprüft sind',
                correctCategoryId: 'liste',
                feedback: 'Daran knüpft ein neuer Lauf an.',
              },
              {
                id: 'volltext',
                text: 'Der volle Text eines Vertrags, dessen Ergebnis gespeichert ist',
                correctCategoryId: 'weg',
                feedback: 'Er hat seinen Zweck erfüllt. Bei Bedarf lässt er sich neu lesen.',
              },
              {
                id: 'grenzen',
                text: 'Die Regel „An den Verträgen nichts ändern“',
                correctCategoryId: 'immer',
                feedback:
                  'Ziel und Grenzen gelten in jeder Runde. Ginge diese Regel beim Kürzen verloren, wüsste das Modell nichts mehr von ihr.',
              },
              {
                id: 'fundstelle',
                text: 'Auf welcher Seite die Preisliste von V-001 steht',
                correctCategoryId: 'liste',
                feedback: 'Ohne Fundstelle müsste zum Nachprüfen jemand den ganzen Vertrag lesen.',
              },
              {
                id: 'zeitueberschreitung',
                text: 'Eine Fehlermeldung, nach der der zweite Versuch geklappt hat',
                correctCategoryId: 'weg',
                feedback: 'Für die weitere Arbeit ist sie ohne Bedeutung.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was braucht jemand, der den Lauf morgen fortsetzt? Und was gilt in jeder einzelnen Runde?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Zwei Angaben können weg, zwei gehören in die Liste, eine muss jedes Mal mit.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['zwischenstand-sichern'],
        },
        {
          slug: 'nach-dem-abbruch',
          type: 'ORDERING',
          title: 'Weitermachen nach dem Abbruch',
          prompt:
            'Der Lauf ist so gebaut wie im Beispiel. Kurz nach dem Speichern von V-040 fällt die Verbindung aus. Was geschieht wann?',
          payload: {
            kind: 'ordering',
            instruction: 'Bringe die Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'neuer-lauf', text: 'Ein neuer Lauf startet und liest die Liste.' },
              { id: 'speichern', text: 'Der Agent speichert das Ergebnis zu V-040.' },
              { id: 'weiter', text: 'Der Agent liest V-041, den ersten offenen Vertrag.' },
              {
                id: 'anlegen',
                text: 'Das Programm legt die Liste mit sechzig offenen Nummern an.',
              },
              { id: 'abbruch', text: 'Die Verbindung fällt aus, der Verlauf ist verloren.' },
            ],
            correctOrder: ['anlegen', 'speichern', 'abbruch', 'neuer-lauf', 'weiter'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was muss vor dem Abbruch geschehen sein, damit der neue Lauf daran anknüpfen kann?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['zwischenstand-sichern'],
        },
        {
          slug: 'teilauftrag-formulieren',
          type: 'SINGLE_CHOICE',
          title: 'Den Teilauftrag formulieren',
          prompt:
            'Ein Agent plant die Urlaubsvertretung. Ein zweiter soll klären, wer die Hebebühne bedienen darf. Welchen Auftrag bekommt er?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'stichwort',
                text: '„Kümmere dich um die Hebebühne.“',
                feedback:
                  'Der zweite Agent weiß nichts von der Urlaubsplanung. Vielleicht sucht er einen Wartungstermin heraus.',
              },
              {
                id: 'gespraech',
                text: '„Hier ist unser ganzes Gespräch. Daraus siehst du, was zu tun ist.“',
                feedback:
                  'Damit ist sein Verlauf schon voll, bevor er anfängt. Und die Frage muss er sich selbst zusammensuchen.',
              },
              {
                id: 'alles',
                text: '„Finde alles über unsere Schulungen heraus und berichte ausführlich.“',
                feedback:
                  'Zurück kommt ein langer Bericht, und der erste Agent muss die zwei wichtigen Namen darin suchen.',
              },
              {
                id: 'genau',
                text: '„Wer darf die Hebebühne bedienen? Sieh nur in der Schulungsliste nach. Antworte mit Namen und Ablaufdatum des Nachweises.“',
                feedback:
                  'Richtig. Ziel, Quelle und Form der Antwort stehen drin, und niemand braucht die Vorgeschichte.',
              },
            ],
            correctOptionId: 'genau',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Lies jeden Auftrag so, als wüsstest du sonst nichts. Könntest du sofort anfangen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['teilauftrag-abgeben'],
        },
        {
          slug: 'fuenf-agenten-ein-angebot',
          type: 'TRANSFER',
          title: 'Fünf Agenten, ein Angebot',
          prompt: 'Was schlägst du dem Team vor?',
          transferContext: 'Dieselbe Frage, jetzt beim Schreiben statt beim Durchsuchen.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Team lässt Angebote von fünf Agenten gleichzeitig schreiben: Anrede, Leistung, Preis, Termine und Schluss. Das geht schnell. Aber der Preis gehört oft zu einer anderen Leistung, als im Text steht, und ein Angebot kostet fünfmal so viel wie vorher.',
            options: [
              {
                id: 'glaetten',
                text: 'Einen sechsten Agenten ergänzen, der die Widersprüche glättet.',
                quality: 'problematic',
                feedback:
                  'Er sieht nur die fertigen Teile und muss raten, welche Angabe stimmt. Teurer wird es außerdem.',
              },
              {
                id: 'ein-agent',
                text: 'Das Angebot von einem Agenten schreiben lassen. Abgegeben wird nur die Suche nach ähnlichen früheren Angeboten.',
                quality: 'optimal',
                feedback:
                  'Richtig. Leistung, Preis und Termine hängen zusammen und bleiben in einer Hand. Die Suche ist unabhängig und braucht viel Lesestoff.',
              },
              {
                id: 'nacheinander',
                text: 'Die fünf nacheinander arbeiten lassen, damit jeder die Teile davor kennt.',
                quality: 'acceptable',
                feedback:
                  'Die Widersprüche werden weniger. Du bezahlst aber weiter dafür, dass sich fünf Agenten in denselben Fall einlesen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Teile lassen sich bearbeiten, ohne die anderen zu kennen?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['teilauftrag-abgeben'],
        },
      ],
    },
    {
      slug: 'grenzen-und-freigaben',
      title: 'Grenzen, Freigaben und Abbruch',
      learningObjectives: [
        'Du kannst einem Agenten Rechte und ein Budget geben, die zu seiner Aufgabe passen.',
        'Du kannst festlegen, an welchen Stellen ein Lauf anhält und ein Mensch entscheidet.',
      ],
      everydayProblem:
        'Am Freitagabend startet ein Agent, der Lieferanten nach verspäteten Bestellungen fragen soll. Am Montag sind 312 Mails verschickt. Drei Lieferanten haben automatische Antworten eingerichtet, und auf jede hat der Agent höflich nachgefragt. Keine einzelne Mail war falsch. Nur hatte niemand festgelegt, wann Schluss ist.',
      mentalModel:
        'Stell dir eine neue Fachkraft in der Probezeit vor. Sie bekommt Schlüssel für die Räume, die sie braucht, und ein begrenztes Budget. Sie weiß, wann sie fragen muss. Bewährt sie sich, darf sie mehr. So gehst du auch bei einem Agenten vor. Wichtig ist, dass die Grenzen im Programm stehen und nicht nur im Auftrag: Einen Satz kann das Modell übersehen, und ein fremder Text kann ihn aushebeln. Ein Werkzeug, das es nicht hat, kann es nicht benutzen.',
      workedExample: {
        summary:
          'Der Agent für die Lieferanten bekommt fünf Grenzen, bevor er wieder starten darf.',
        annotations: [
          {
            step: 1,
            text: 'Rechte: Er darf Bestellungen lesen und Mails entwerfen. Ein Werkzeug zum Verschicken hat er nicht.',
          },
          {
            step: 2,
            text: 'Budget: höchstens 40 Runden, 30 Minuten und 3 Euro je Lauf.',
          },
          {
            step: 3,
            text: 'Freigabe: Das Programm zeigt einer Person Empfänger und Text jedes Entwurfs. Nach dem Ja verschickt es genau diesen Text.',
          },
          {
            step: 4,
            text: 'Anhalten: Widersprechen sich zwei Angaben oder scheitert derselbe Schritt dreimal, übergibt der Lauf an einen Menschen.',
          },
          {
            step: 5,
            text: 'Abbruch: Ein Knopf beendet den Lauf jederzeit. Ob Knopf oder Budget, am Ende steht eine Liste: erledigt, offen und warum.',
          },
        ],
        outcome:
          'Nach vier Wochen zeigt sich: Einfache Nachfragen zum Liefertermin gab das Team immer unverändert frei. Diese Art verschickt das Programm jetzt ohne Freigabe, höchstens eine je Lieferant und Tag. Alles andere bleibt, wie es war.',
      },
      reflectionPrompts: [
        'Welche Rechte hätte ein Agent bei euch vermutlich nur deshalb, weil sie gerade eingerichtet sind?',
        'Wer würde bei euch merken, dass ein Agent seit Stunden im Kreis läuft?',
      ],
      commonMistakes: [
        {
          mistake: 'Jeden einzelnen Schritt freigeben lassen.',
          why: 'Nach der zwanzigsten Nachfrage klickt man, ohne zu lesen. Dann rutscht auch die eine durch, auf die es ankommt.',
          fix: 'Lesen und Vorbereiten ohne Nachfrage erlauben. Anhalten, bevor etwas nach außen geht, Geld kostet oder sich nicht zurücknehmen lässt.',
        },
        {
          mistake: 'Beim Erreichen einer Grenze einfach abbrechen.',
          why: 'Dann weiß niemand, was schon geschehen ist, und der nächste Lauf fängt von vorn an.',
          fix: 'Den Zwischenstand melden: was erledigt ist, was offen ist und woran es hing.',
        },
        {
          mistake: 'Grenzen nur in den Auftrag schreiben.',
          why: 'Meistens hält sich das Modell daran. Verlassen kannst du dich nur auf das, was es gar nicht ausführen kann.',
          fix: 'Rechte und Budget im Programm und im Zielsystem durchsetzen. Der Satz im Auftrag kommt dazu und ersetzt sie nicht.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['agenten-grenzen', 'eingriffspunkt'],
      supportingConceptSlugs: ['tool-resultat-untrusted', 'zwischenstand-sichern'],
      prerequisiteConceptSlugs: [
        'ki-agent',
        'schleifengrenze',
        'rechte-der-person',
        'bestaetigung-vor-wirkung',
        'zwischenstand-sichern',
      ],
      exercises: [
        {
          slug: 'welche-grenze-fehlte',
          type: 'CLASSIFICATION',
          title: 'Welche Grenze fehlte?',
          prompt: 'In jedem Fall ist etwas schiefgegangen. Was hätte es am direktesten verhindert?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jedem Vorfall die Grenze zu, die gefehlt hat.',
            categories: [
              { id: 'freigabe', label: 'Freigabe durch einen Menschen' },
              { id: 'rechte', label: 'Engere Rechte' },
              { id: 'budget', label: 'Budget für Runden, Zeit oder Geld' },
            ],
            items: [
              {
                id: 'vier-stunden',
                text: 'Der Agent sucht vier Stunden lang nach einem Artikel, den es nicht gibt.',
                correctCategoryId: 'budget',
                feedback: 'Lesen durfte er. Es fehlte der Punkt, an dem er aufhört.',
              },
              {
                id: 'geloescht',
                text: 'Der Agent sollte nur einen Bericht schreiben und hat dabei Einträge gelöscht.',
                correctCategoryId: 'rechte',
                feedback: 'Für einen Bericht braucht niemand das Recht zu löschen.',
              },
              {
                id: 'angebot',
                text: 'Ein Kunde bekommt das richtige Angebot, aber mit falschem Preis.',
                correctCategoryId: 'freigabe',
                feedback:
                  'Angebote zu verschicken gehörte zur Aufgabe. Ein Blick auf Empfänger und Preis hätte gereicht.',
              },
              {
                id: 'personalakten',
                text: 'Der Agent soll Lagerbestände zählen und liest dabei Personalakten.',
                correctCategoryId: 'rechte',
                feedback: 'Auch Lesen ist ein Recht. Hier hatte er zu viel davon.',
              },
              {
                id: 'guthaben',
                text: 'Ein einziger Lauf verbraucht das Guthaben für den ganzen Monat.',
                correctCategoryId: 'budget',
                feedback: 'Eine Obergrenze je Lauf hätte ihn nach wenigen Euro angehalten.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Durfte der Agent das überhaupt? Hat er es zu lange getan? Oder hat nur jemand gefehlt, der hinsieht?',
            },
            {
              level: 2,
              kind: 'structure',
              text: 'Zweimal ging es um Rechte, zweimal um das Budget und einmal um die Freigabe.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['agenten-grenzen', 'eingriffspunkt'],
        },
        {
          slug: 'wann-anhalten',
          type: 'MULTIPLE_CHOICE',
          title: 'Wann hält der Lauf an?',
          prompt: 'An welchen Stellen soll ein Mensch entscheiden? Wähle alle aus.',
          payload: {
            kind: 'multipleChoice',
            context:
              'Ein Agent vergleicht Angebote für Ersatzteile, prüft Lieferscheine und bereitet Bestellungen vor.',
            options: [
              {
                id: 'katalog',
                text: 'Bevor er den Katalog durchsucht',
                feedback: 'Nein. Das liest nur und hat keine Wirkung nach außen.',
              },
              {
                id: 'bestellung',
                text: 'Bevor eine Bestellung hinausgeht',
                feedback: 'Ja. Sie kostet Geld und lässt sich schlecht zurücknehmen.',
              },
              {
                id: 'widerspruch',
                text: 'Wenn Lieferschein und Bestellung verschiedene Mengen nennen',
                feedback:
                  'Ja. Welche Zahl stimmt, weiß nur, wer im Lager nachzählt. Sonst rät das Modell.',
              },
              {
                id: 'dokument',
                text: 'Nach jedem gelesenen Dokument',
                feedback:
                  'Nein. So viele Nachfragen liest bald niemand mehr, auch die wichtigen nicht.',
              },
              {
                id: 'gescheitert',
                text: 'Wenn er zum dritten Mal an derselben Stelle scheitert',
                feedback: 'Ja. Ein vierter gleicher Versuch bringt selten etwas Neues.',
              },
            ],
            correctOptionIds: ['bestellung', 'widerspruch', 'gescheitert'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wo entsteht eine Wirkung nach außen, und wo kommt der Agent allein nicht weiter?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['eingriffspunkt'],
        },
        {
          slug: 'budget-aufgebraucht',
          type: 'SINGLE_CHOICE',
          title: 'Das Budget ist aufgebraucht',
          prompt:
            'Nach 40 Runden hat der Agent 14 von 20 Lieferanten geprüft. Was soll das Programm jetzt tun?',
          payload: {
            kind: 'singleChoice',
            options: [
              {
                id: 'verdoppeln',
                text: 'Das Budget automatisch verdoppeln, denn es fehlt nicht mehr viel.',
                feedback: 'Eine Grenze, die sich selbst verschiebt, ist keine.',
              },
              {
                id: 'zwischenstand',
                text: 'Anhalten und melden: 14 geprüft, 6 offen, Budget erreicht.',
                feedback:
                  'Richtig. Ein Mensch sieht, was schon da ist, und entscheidet, ob sich ein weiterer Lauf lohnt.',
              },
              {
                id: 'fehler',
                text: 'Abbrechen und „Fehler“ anzeigen.',
                feedback:
                  'Es gab keinen Fehler. Die Arbeit an 14 Lieferanten wäre verloren, obwohl sie in Ordnung ist.',
              },
              {
                id: 'schnell',
                text: 'Das Modell bitten, die letzten sechs zu schätzen.',
                feedback:
                  'Dann stehen geprüfte und geratene Angaben in einer Liste, und niemand kann sie unterscheiden.',
              },
            ],
            correctOptionId: 'zwischenstand',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was müsste die Person wissen, die den Lauf gestartet hat?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['agenten-grenzen'],
        },
        {
          slug: 'mehr-freiheit-fuer-den-agenten',
          type: 'TRANSFER',
          title: 'Darf er jetzt alles?',
          prompt: 'Was antwortest du dem Vorstand?',
          transferContext: 'Dasselbe Prinzip, jetzt im Postfach eines Sportvereins.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Agent beantwortet die Mails eines Sportvereins, bisher nur als Entwurf. Nach drei Wochen gibt es 200 Entwürfe. Die 120 zu Trainingszeiten gingen alle unverändert hinaus. Von den 80 zu Beiträgen und Kündigungen musste jeder fünfte korrigiert werden. Der Vorstand schreibt: „Über 90 Prozent richtig! Ab morgen darf er alles selbst verschicken.“',
            options: [
              {
                id: 'alles-freigeben',
                text: 'Weiter jeden Entwurf freigeben lassen.',
                quality: 'acceptable',
                feedback:
                  'Das ist sicher. Bei den Trainingszeiten bringt die Freigabe aber nichts mehr, und sie kostet Aufmerksamkeit für die schwierigen Fälle.',
              },
              {
                id: 'alles-erlauben',
                text: 'Zustimmen. 90 Prozent ist ein guter Wert.',
                quality: 'problematic',
                feedback:
                  'Der Wert kommt fast nur von den Trainingszeiten. Bei Kündigungen ginge jede fünfte Antwort falsch hinaus.',
              },
              {
                id: 'nach-art',
                text: 'Trainingszeiten darf er selbst beantworten. Beiträge und Kündigungen bleiben bei der Freigabe.',
                quality: 'optimal',
                feedback:
                  'Richtig. Mehr Freiheit gibt es dort, wo sie sich bewährt hat und ein Fehler wenig anrichtet.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Sieh dir die beiden Arten von Mails getrennt an. Wie oft lag der Agent jeweils falsch?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['eingriffspunkt'],
        },
      ],
    },
    {
      slug: 'laeufe-pruefen',
      title: 'Läufe nachlesen und bewerten',
      learningObjectives: [
        'Du kannst in einem Laufprotokoll den ersten Schritt finden, an dem ein Lauf falsch abgebogen ist.',
        'Du kannst mit einer kleinen Sammlung echter Fälle messen, ob eine Änderung den Agenten besser macht.',
      ],
      everydayProblem:
        'Der Agent für Reklamationen hat einen falschen Regler empfohlen. Jemand ergänzt im Auftrag: „Achte auf den richtigen Regler!“ Der Fall klappt jetzt. Eine Woche später häufen sich Beschwerden über Fälle, die vorher in Ordnung waren. Niemand weiß, ob die Änderung schuld ist oder der Zufall.',
      mentalModel:
        'Ein Agent nimmt bei derselben Aufgabe nicht immer denselben Weg. Ein gelungener Lauf beweist deshalb wenig. Denk an eine Prüfstelle für Geräte: Es gibt eine feste Liste von Fällen, alles läuft mehrmals, und am Ende zählt, ob das Ergebnis stimmt. Stimmt es nicht, brauchst du das Protokoll: jeden Aufruf, jedes Ergebnis, jede Freigabe. Lies es von vorn bis zum ersten falschen Schritt. Was danach kommt, ist oft nur die Folge.',
      workedExample: {
        summary:
          'Der falsche Regler, nachgelesen im Protokoll. Verbaut ist bei der Kundin ein R-20, empfohlen wurde Ersatz für einen R-2.',
        annotations: [
          {
            step: 1,
            text: 'Runde 1: auftraege_lesen liefert „Regler R-20, getauscht im März“. Das ist richtig.',
          },
          {
            step: 2,
            text: 'Runde 2: Das Modell ruft artikel_suchen mit „R-2“ auf. Hier biegt der Lauf falsch ab.',
          },
          {
            step: 3,
            text: 'Runde 3: Zu „R-2“ gibt es elf Treffer, das Modell nimmt den ersten. Das ist schon eine Folge.',
          },
          {
            step: 4,
            text: 'Ein Satz im Auftrag würde hier wenig helfen. Besser verlangt artikel_suchen künftig die vollständige Nummer und meldet sonst einen Fehler.',
          },
          {
            step: 5,
            text: 'Vor und nach der Änderung laufen dieselben 20 Fälle, jeder dreimal. Vorher stimmen 44 von 60 Ergebnissen, nachher 55.',
          },
        ],
        outcome:
          'Das Team sieht auch nach, ob ein einzelner Fall schlechter geworden ist. Danach kommt der falsche Regler als 21. Fall in die Sammlung. So fällt es auf, falls der Fehler zurückkehrt.',
      },
      reflectionPrompts: [
        'Welche fünf echten Fälle müsste ein Agent bei euch schaffen, bevor du ihm traust?',
        'Was müsste in einem Protokoll stehen, damit du einen Fehler auch nach zwei Wochen noch verstehst?',
      ],
      commonMistakes: [
        {
          mistake: 'Den letzten Fehler im Protokoll reparieren.',
          why: 'Er ist oft nur die Folge eines früheren. Beim nächsten Mal zeigt sich dieselbe Ursache an anderer Stelle.',
          fix: 'Von vorn lesen und beim ersten falschen Schritt ansetzen: Auftrag, Werkzeug oder Daten.',
        },
        {
          mistake: 'Nach einem gelungenen Lauf aufhören zu testen.',
          why: 'Beim nächsten Lauf kann das Modell einen anderen Weg nehmen.',
          fix: 'Jeden Fall mehrmals laufen lassen und zählen, wie oft er gelingt.',
        },
        {
          mistake: 'Verlangen, dass der Agent genau die erwarteten Schritte nimmt.',
          why: 'Oft führen mehrere Wege zum richtigen Ergebnis. So eine Prüfung meldet Fehler, wo keine sind.',
          fix: 'Das Ergebnis prüfen und dazu die wenigen Regeln, die immer gelten, etwa: ohne Freigabe nichts verschickt.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['laufprotokoll', 'agenten-bewerten'],
      supportingConceptSlugs: ['werkzeug-parameter', 'werkzeugfehler-melden'],
      prerequisiteConceptSlugs: ['ki-agent', 'fertig-kriterium', 'eingriffspunkt'],
      exercises: [
        {
          slug: 'erster-falscher-schritt',
          type: 'SINGLE_CHOICE',
          title: 'Der erste falsche Schritt',
          prompt: 'Welcher Schritt ist der erste falsche?',
          payload: {
            kind: 'singleChoice',
            context:
              'Frage: „Wann kommen die Dichtungen für B-77?“ Schritt 1: bestellung_lesen zeigt 40 Dichtungen, Größe M. Schritt 2: bestand_pruefen mit Größe L ergibt null Stück. Schritt 3: lieferzeit_pruefen mit Größe L ergibt drei Wochen. Schritt 4: Antwort „Leider erst in drei Wochen.“ Im Lager liegen 60 Dichtungen in Größe M.',
            options: [
              {
                id: 'schritt-1',
                text: 'Schritt 1: Die Bestellung wurde gelesen.',
                feedback: 'Dieser Schritt war nötig, und sein Ergebnis stimmt.',
              },
              {
                id: 'schritt-4',
                text: 'Schritt 4: Die Antwort ist falsch.',
                feedback:
                  'Falsch ist sie, aber sie folgt aus den Ergebnissen davor. Nur am Text zu ändern würde nichts bringen.',
              },
              {
                id: 'schritt-2',
                text: 'Schritt 2: Der Bestand wurde für die falsche Größe geprüft.',
                feedback:
                  'Richtig. In der Bestellung stand M. Alles Weitere baut auf dieser Verwechslung auf.',
              },
              {
                id: 'schritt-3',
                text: 'Schritt 3: Die Lieferzeit wurde für die falsche Größe geprüft.',
                feedback: 'Auch das ist falsch, aber es folgt schon aus dem Schritt davor.',
              },
            ],
            correctOptionId: 'schritt-2',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Geh von vorn durch und vergleiche jede Angabe mit dem Schritt davor.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 2,
          conceptSlugs: ['laufprotokoll'],
        },
        {
          slug: 'verlaesslichkeit-ausrechnen',
          type: 'FILL_IN',
          title: 'Wie verlässlich sind 80 Prozent?',
          prompt:
            'Ein Agent schafft einen Fall in 80 von 100 Läufen. Wie oft gelingt er mehrmals hintereinander? Rechne mit 0,8 × 0,8 und so weiter und runde auf ganze Zahlen.',
          payload: {
            kind: 'fillIn',
            template:
              'Zweimal hintereinander: {{blank:zwei}} von 100 Mal. Dreimal hintereinander: etwa {{blank:drei}} von 100 Mal.',
            blanks: [
              {
                id: 'zwei',
                accepted: ['64'],
                description: '0,8 × 0,8, als Anzahl von 100',
                wrongHint: 'Rechne 0,8 × 0,8. Das Ergebnis mal 100 ist die gesuchte Zahl.',
              },
              {
                id: 'drei',
                accepted: ['51', '51,2'],
                description: 'Das vorige Ergebnis noch einmal mal 0,8',
                wrongHint: 'Nimm 0,64 noch einmal mal 0,8 und runde auf eine ganze Zahl.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Nur wenn der erste Lauf gelingt, zählt der zweite. Von 80 gelungenen gelingen wieder 80 Prozent.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['agenten-bewerten'],
        },
        {
          slug: 'aenderung-pruefen',
          type: 'ORDERING',
          title: 'Eine Änderung prüfen',
          prompt: 'Ein Fall ist schiefgegangen. Wie findest du heraus, ob deine Änderung hilft?',
          payload: {
            kind: 'ordering',
            instruction: 'Bringe die Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'aendern', text: 'Genau eine Sache ändern.' },
              {
                id: 'lesen',
                text: 'Im Protokoll den ersten falschen Schritt suchen.',
              },
              {
                id: 'vergleichen',
                text: 'Ergebnisse vergleichen und entscheiden, ob die Änderung bleibt.',
              },
              {
                id: 'alte-fassung',
                text: 'Den Fall in die Sammlung aufnehmen und alle Fälle mit der alten Fassung laufen lassen.',
              },
              {
                id: 'neue-fassung',
                text: 'Dieselben Fälle mit der neuen Fassung laufen lassen.',
              },
            ],
            correctOrder: ['lesen', 'alte-fassung', 'aendern', 'neue-fassung', 'vergleichen'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Womit willst du vergleichen? Das musst du messen, bevor du etwas änderst.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['laufprotokoll', 'agenten-bewerten'],
        },
        {
          slug: 'vorfuehrung-ueberzeugt',
          type: 'TRANSFER',
          title: 'Die Vorführung war fehlerfrei',
          prompt: 'Was empfiehlst du vor der Unterschrift?',
          transferContext: 'Dasselbe Prinzip, jetzt beim Einkauf eines fertigen Agenten.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Anbieter führt einen Agenten vor, der Adressänderungen bearbeitet. Das Beispiel läuft fehlerfrei durch. Deine Firma hat 400 solcher Vorgänge im Monat, und der Vertrag liegt schon auf dem Tisch.',
            options: [
              {
                id: 'eigene-faelle',
                text: 'Zwanzig eigene Vorgänge ohne echte Namen testen, auch schwierige, jeden mehrmals. Danach Ergebnisse und Kosten je erledigtem Vorgang ansehen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Eigene Fälle zeigen, was euch erwartet, und die Wiederholung zeigt, wie verlässlich es ist.',
              },
              {
                id: 'unterschreiben',
                text: 'Unterschreiben. Das Beispiel hat gezeigt, dass es funktioniert.',
                quality: 'problematic',
                feedback:
                  'Es hat gezeigt, dass es einmal funktioniert hat, mit einem Fall, den der Anbieter ausgesucht hat.',
              },
              {
                id: 'zweites-beispiel',
                text: 'Um ein zweites, schwierigeres Beispiel bitten.',
                quality: 'acceptable',
                feedback:
                  'Besser als eines. Für 400 Vorgänge im Monat sagen aber auch zwei Beispiele wenig.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer hat das Beispiel ausgesucht, und wie oft ist es gelaufen?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['agenten-bewerten'],
        },
      ],
    },
  ],
};
