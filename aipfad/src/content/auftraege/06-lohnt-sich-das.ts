import type { AuftragsEntwurf } from '@/domain/auftraege/auftrag';

export const lohntSichDas: AuftragsEntwurf = {
  slug: 'lohnt-sich-das',
  titel: 'Lohnt sich das für uns?',
  von: 'chefin',
  kurz: 'Drei Angebote, große Versprechen: Rechne nach und bereite die Entscheidung vor.',
  lage: 'Die Chefin muss bis Freitag entscheiden, welche KI-Angebote der Betrieb annimmt.',
  nachricht:
    'Drei Anbieter waren hier, und alle versprechen, dass sich die Arbeit künftig von selbst erledigt. Bis Freitag muss ich entscheiden: Was kaufen wir, was lassen wir, und wie fangen wir an? Rechne bitte mit mir nach, bevor ich etwas unterschreibe.',
  minuten: 20,
  ergebnis: {
    titel: 'Die Vorlage für Freitag',
    text: 'Die Chefin kann entscheiden, und zu jedem Punkt steht ein Grund dabei.',
  },
  ziele: [
    {
      slug: 'zahl-pruefen',
      ziel: 'Eine beeindruckende Zahl nachrechnen',
      lektion: 'fehlalarm-oder-uebersehen',
      aufgabe: {
        slug: 'auf-lohnt-zahl-pruefen',
        title: 'Was sind 95 Prozent wert?',
        prompt:
          'Der erste Anbieter wirbt: „Unser Filter erkennt dringende Anfragen mit 95 Prozent Genauigkeit.“ Von 200 Anfragen im Monat sind 10 dringend. Vergleiche mit einem Filter, der nie Alarm schlägt.',
        payload: {
          kind: 'fillIn',
          template:
            'Ein Filter, der nie Alarm schlägt, liegt bei {{blank:richtig}} von 200 Anfragen richtig. Das sind {{blank:prozent}} Prozent. Von den 10 dringenden Anfragen findet er {{blank:gefunden}}.',
          blanks: [
            {
              id: 'richtig',
              accepted: ['190'],
              description: 'Anfragen, bei denen der stumme Filter richtig liegt',
              wrongHint: 'Richtig liegt er bei allen Anfragen, die nicht dringend sind.',
            },
            {
              id: 'prozent',
              accepted: ['95'],
              description: 'Genauigkeit des stummen Filters in Prozent',
              wrongHint: 'Teile 190 durch 200.',
            },
            {
              id: 'gefunden',
              accepted: ['0', 'null', 'keine'],
              description: 'Dringende Anfragen, die der stumme Filter findet',
              wrongHint: 'Er schlägt nie Alarm. Wie viele kann er dann finden?',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Wie viele der 200 Anfragen sind nicht dringend?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Ist das Gesuchte selten, wirkt die Genauigkeit gut, auch wenn nichts gefunden wird.',
          },
        ],
        conceptSlugs: ['fehlerarten'],
      },
      stueck: {
        titel: 'Angebot 1, der Filter',
        text: 'Die 95 Prozent schafft auch ein Filter, der nichts tut. Zu fragen ist: Wie viele der dringenden Anfragen findet er?',
      },
    },
    {
      slug: 'versprechen-pruefen',
      ziel: 'Die Frage finden, an der ein Versprechen scheitert',
      lektion: 'anpassen-oder-nachschlagen',
      aufgabe: {
        slug: 'auf-lohnt-versprechen-pruefen',
        title: 'Das Modell kennt alle Preise',
        prompt:
          'Der zweite Anbieter sagt: „Wir trainieren ein Modell mit Ihrer Preisliste. Danach kennt es jeden Preis.“ Welche Frage zeigt am schnellsten, ob das trägt?',
        payload: {
          kind: 'singleChoice',
          context: 'Die Preise der Lieferanten ändern sich an jedem Monatsanfang.',
          options: [
            {
              id: 'groesse',
              text: 'Wie viele Parameter hat das Modell?',
              feedback:
                'Die Zahl klingt wichtig. Ob die Preise im April stimmen, verrät sie nicht.',
            },
            {
              id: 'monat',
              text: 'Was passiert am nächsten Monatsanfang, wenn sich die Preise ändern?',
              feedback:
                'Genau. Das Modell müsste neu trainiert werden, und selbst dann sitzt nicht jeder Preis. Preise gehören in eine Suche mit Quelle.',
            },
            {
              id: 'ton',
              text: 'Kann es die Preise auch freundlich formulieren?',
              feedback: 'Ein falscher Preis bleibt falsch, auch wenn er freundlich klingt.',
            },
            {
              id: 'dauer',
              text: 'Wie viele Tage dauert das Training?',
              feedback:
                'Gut zu wissen, aber der Kern ist ein anderer: Das Ergebnis veraltet nach wenigen Wochen.',
            },
          ],
          correctOptionId: 'monat',
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Was ist an einer Preisliste anders als an einem Schreibstil?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Was sich ändert oder belegt werden muss, schlägt man nach. Trainieren prägt vor allem Form und Ton.',
          },
        ],
        conceptSlugs: ['wissen-oder-verhalten', 'feinabstimmung'],
      },
      stueck: {
        titel: 'Angebot 2, das eigene Modell',
        text: 'Abgelehnt. Preise ändern sich jeden Monat und gehören in eine Suche, die in der aktuellen Liste nachsieht.',
      },
    },
    {
      slug: 'kosten-vergleichen',
      ziel: 'Drei Angebote über drei Jahre vergleichen',
      lektion: 'kaufen-anpassen-oder-bauen',
      aufgabe: {
        slug: 'auf-lohnt-kosten-vergleichen',
        title: 'Welche Schreibhilfe ist günstig?',
        prompt:
          'Der dritte Anbieter hat eine Schreibhilfe für Angebote in drei Paketen. Welches kostet über drei Jahre am wenigsten?',
        payload: {
          kind: 'singleChoice',
          context: 'Eine Stunde im Betrieb rechnet ihr mit 68 Euro. Drei Jahre sind 36 Monate.',
          options: [
            {
              id: 'a',
              text: 'Paket A: 90 Euro im Monat, sofort startklar',
              feedback: '36 mal 90 Euro sind 3.240 Euro. Ein anderes Paket liegt darunter.',
            },
            {
              id: 'c',
              text: 'Paket C: 30 Euro im Monat, 600 Euro Einrichtung, jeden Monat eine Stunde Pflege durch euch',
              feedback:
                '1.080 und 600 Euro sehen günstig aus. Mit 36 Stunden zu 68 Euro sind es aber 4.128 Euro.',
            },
            {
              id: 'b',
              text: 'Paket B: 50 Euro im Monat, 900 Euro Einrichtung',
              feedback: 'Genau. 1.800 plus 900 Euro sind 2.700 Euro, weniger als bei A und C.',
            },
            {
              id: 'gleich',
              text: 'Alle drei kosten ungefähr gleich viel',
              feedback:
                'Rechne für jedes Paket die 36 Monate, die Einrichtung und eure eigene Zeit zusammen.',
            },
          ],
          correctOptionId: 'b',
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Welche Kosten entstehen einmal, welche jeden Monat, und welche bei euch selbst?',
          },
          {
            level: 2,
            kind: 'structure',
            text: 'Rechne je Paket: 36 mal Monatspreis, plus Einrichtung, plus eigene Stunden mal 68 Euro.',
          },
        ],
        conceptSlugs: ['gesamtkosten'],
      },
      stueck: {
        titel: 'Angebot 3, die Schreibhilfe',
        text: 'Paket B kostet über drei Jahre 2.700 Euro. Das Paket mit dem kleinsten Monatspreis wäre mit 4.128 Euro das teuerste.',
      },
    },
    {
      slug: 'klein-anfangen',
      ziel: 'Einen Anfang planen, den man auch beenden kann',
      lektion: 'klein-erproben-dann-fuer-alle',
      aufgabe: {
        slug: 'auf-lohnt-klein-anfangen',
        title: 'Wie fangen wir an?',
        prompt: 'Welchen Vorschlag legst du der Chefin hin?',
        payload: {
          kind: 'scenarioDecision',
          scenario:
            'Die Schreibhilfe soll es werden. Die Chefin möchte am liebsten am Montag mit allen starten. Der Anbieter gibt einen Monat zum Testen und danach Rabatt auf ein Jahr.',
          options: [
            {
              id: 'jahr',
              text: 'Gleich das Jahr nehmen und den Rabatt mitnehmen. Ob es hilft, zeigt sich unterwegs.',
              quality: 'problematic',
              feedback:
                'Der Rabatt beantwortet nicht, ob die Schreibhilfe Zeit spart. Und wer schon bezahlt hat, sieht ungern genau hin.',
            },
            {
              id: 'plan',
              text: 'Diese Woche messen, wie lange ein Angebot dauert. Dann testen Miriam Hoff und Paul Denk vier Wochen. Ziel: ein Drittel schneller. Danach wird entschieden.',
              quality: 'optimal',
              feedback:
                'Ausgangswert, kleine Gruppe, Ziel und Tag der Entscheidung stehen fest. So ist auch ein Nein ein gutes Ergebnis.',
            },
            {
              id: 'alle',
              text: 'Alle testen vier Wochen lang. Am Ende fragt die Chefin in die Runde, wie es war.',
              quality: 'acceptable',
              feedback:
                'Ein Test mit Ende ist gut. Ohne Messung vorher und ohne Ziel bleibt am Schluss nur ein Gefühl.',
            },
          ],
        },
        hints: [
          {
            level: 1,
            kind: 'impulse',
            text: 'Woran würdest du nach vier Wochen erkennen, dass es sich nicht lohnt?',
          },
          {
            level: 2,
            kind: 'concept',
            text: 'Ein guter Versuch hat einen gemessenen Anfang, ein Ziel und einen Tag, an dem entschieden wird.',
          },
        ],
        conceptSlugs: ['pilot-mit-ende', 'ausgangswert'],
      },
      stueck: {
        titel: 'Der Anfang',
        text: 'Erst messen, dann vier Wochen mit zwei Leuten testen. Wird ein Angebot ein Drittel schneller fertig, geht es weiter. Sonst nicht.',
      },
    },
  ],
};
