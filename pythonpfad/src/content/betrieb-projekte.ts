import type { ProjectDraft } from '@/domain/content/schema';
import type { BetriebsPerson } from '@/lib/betrieb';

/**
 * Projekte aus dem Betrieb (docs/LERNERLEBNIS.md, Etappe 4).
 *
 * Jedes gehört zu einem der Module 5 bis 8 und braucht nichts, was erst später
 * kommt. Der Zettel sagt, wer etwas braucht und wozu. Bewertet wird wie bei
 * jedem Projekt: Meilensteine über Tests, dazu die eigene Reflexion.
 *
 * Der Betrieb, seine Leute und die Zahlen sind dieselben wie in den
 * Übungsdaten von SQLPfad. Das Angebot unten ist dort Auftrag 1.
 */
export interface BetriebsAuftrag {
  slug: string;
  von: BetriebsPerson;
  /** Modul, nach dem das Projekt ohne Nachschlagen lösbar ist. */
  modul: string;
  /** Ein Satz für die Übersicht. */
  kurz: string;
  /** Was die Person sagt. */
  nachricht: string;
}

export const BETRIEBS_AUFTRAEGE: readonly BetriebsAuftrag[] = [
  {
    slug: 'materialliste',
    von: 'hoff',
    modul: 'listen-und-tupel',
    kurz: 'Aus Zurufen am Telefon wird eine Liste, nach der man den Wagen packt.',
    nachricht:
      'Morgen rüsten wir in der Praxis die Notbeleuchtung nach. Tagsüber rufen mir alle zu, was mit muss. Am Ende steht vieles doppelt da und etwas fehlt. Ich brauche eine Liste ohne Doppeltes, sortiert und mit Nummern. Dann hake ich beim Packen einfach ab.',
  },
  {
    slug: 'stundenzettel',
    von: 'chefin',
    modul: 'woerterbuecher-und-mengen',
    kurz: 'Viele kleine Zettel, eine Summe je Person. Und wer hat nichts abgegeben?',
    nachricht:
      'Jeden Freitag liegen hier zwanzig Stundenzettel, von manchen drei für denselben Tag. Ich zähle sie von Hand zusammen und verrechne mich dabei. Rechne mir die Stunden je Person aus. Und sag mir, von wem noch gar nichts da ist. Dann frage ich nach, bevor alle im Wochenende sind.',
  },
  {
    slug: 'angebotsrechner',
    von: 'storz',
    modul: 'funktionen',
    kurz: 'Material, Arbeitszeit, Anfahrt, Steuer: ein Angebot, das immer gleich rechnet.',
    nachricht:
      'Frau Brandt möchte neue Steckdosen im Wohnzimmer. Das Angebot tippe ich jedes Mal neu in den Taschenrechner. Mal vergesse ich die Anfahrt, mal die Steuer. Bau mir kleine Bausteine, die ich immer wieder nehmen kann. Dann stimmt das nächste Angebot auch.',
  },
  {
    slug: 'rechnungslauf',
    von: 'denk',
    modul: 'fehler-finden-und-behandeln',
    kurz: 'Ein falscher Eintrag, und nichts geht mehr. Finde die Fehler und fang sie ab.',
    nachricht:
      'Das Programm für die Rechnungen bricht ab, sobald jemand etwas Falsches einträgt. Bei mir stand „zwei“ statt 2, und die ganze Woche blieb liegen. Außerdem traue ich der Summe nicht. Bring es in Ordnung. Was nicht stimmt, soll es mir nennen und mit dem Rest weitermachen.',
  },
];

export const BETRIEBS_PROJEKTE: ProjectDraft[] = [
  // -------------------------------------------------------------------------
  {
    slug: 'materialliste',
    title: 'Die Liste zum Packen',
    description:
      'Ein Programm sammelt Zurufe, wirft Doppeltes hinaus und gibt eine sortierte, nummerierte Liste aus. Du brauchst dafür alles aus dem Modul über Listen.',
    difficulty: 3,
    requirements: [
      'Das Programm liest Material Zeile für Zeile ein, bis jemand "fertig" eingibt.',
      'Wird etwas zweimal genannt, steht es trotzdem nur einmal auf der Liste.',
      'Die erste Ausgabezeile nennt die Anzahl, zum Beispiel "Einpacken: 3 Posten".',
      'Danach folgt das Material alphabetisch sortiert und ab 1 nummeriert, zum Beispiel "1. Kabel".',
      'Wurde nichts genannt, lautet die einzige Zeile "Nichts einzupacken".',
    ],
    milestones: [
      {
        id: 'm1',
        title: 'Zurufe sammeln',
        description:
          'Alle Eingaben bis "fertig" landen in einer Liste und werden mit Anzahl und Nummer ausgegeben. Das Wort "fertig" selbst gehört nicht dazu.',
        testIds: ['p5-t1'],
        hint: 'Eine while-Schleife fragt, prüft auf "fertig" und hängt erst danach mit append() an.',
      },
      {
        id: 'm2',
        title: 'Doppeltes weglassen',
        description:
          'Was schon auf der Liste steht, kommt nicht noch einmal dazu. Die Anzahl in der ersten Zeile zählt nur, was wirklich eingepackt wird.',
        testIds: ['p5-t2'],
        hint: 'Mit "in" fragst du eine Liste, ob sie etwas schon enthält.',
      },
      {
        id: 'm3',
        title: 'Sortieren und nummerieren',
        description:
          'Die Ausgabe ist alphabetisch sortiert, egal in welcher Reihenfolge zugerufen wurde. Die Nummern beginnen bei 1.',
        testIds: ['p5-t3'],
        hint: 'sorted() liefert die sortierte Liste, enumerate() mit start=1 die Nummern dazu.',
      },
      {
        id: 'm4',
        title: 'Der leere Fall',
        description:
          'Ruft niemand etwas zu, erscheint genau eine Zeile und keine Liste mit null Posten.',
        testIds: ['p5-t4'],
        hint: 'Prüfe nach der Schleife zuerst, ob die Liste leer ist.',
      },
    ],
    starterFiles: [
      {
        path: 'main.py',
        content: `# Die Liste zum Packen
#
#  1. Material einlesen, bis jemand "fertig" eingibt
#  2. Doppeltes weglassen
#  3. Anzahl ausgeben, dann sortiert und nummeriert
#  4. Wurde nichts genannt: "Nichts einzupacken"

material = []

eingabe = input("Was muss mit? ")
`,
        readOnly: false,
      },
    ],
    rubric: [
      {
        criterion: 'Abbruch',
        description:
          'Die Schleife endet zuverlässig bei "fertig", auch wenn das gleich die erste Eingabe ist.',
      },
      {
        criterion: 'Doppeltes',
        description:
          'Doppeltes wird beim Einlesen erkannt. Die Liste muss danach nicht aufgeräumt werden.',
      },
      {
        criterion: 'Nummern',
        description:
          'Die Nummer kommt aus enumerate() oder einem Zähler. Sie steht nicht fest im Text.',
      },
      {
        criterion: 'Lesbarkeit',
        description:
          'Einlesen und Ausgeben sind zwei getrennte Abschnitte. Die Namen sagen, was in der Liste steht.',
      },
    ],
    tests: [
      {
        id: 'p5-t1',
        name: 'Drei Zurufe',
        stdin: ['Kabel', 'Klemmen', 'Notleuchte', 'fertig'],
        expectedStdout: 'Einpacken: 3 Posten\n1. Kabel\n2. Klemmen\n3. Notleuchte',
        failureHint: 'Das Wort "fertig" beendet die Eingabe und gehört nicht auf die Liste.',
      },
      {
        id: 'p5-t2',
        name: 'Kabel wird dreimal genannt',
        stdin: ['Kabel', 'Kabel', 'Leiter', 'Kabel', 'fertig'],
        expectedStdout: 'Einpacken: 2 Posten\n1. Kabel\n2. Leiter',
        failureHint: 'Prüfe vor dem Anhängen, ob der Posten schon auf der Liste steht.',
      },
      {
        id: 'p5-t3',
        name: 'Zurufe in wilder Reihenfolge',
        stdin: ['Schrauben', 'Bohrer', 'Notleuchte', 'Dose', 'fertig'],
        expectedStdout: 'Einpacken: 4 Posten\n1. Bohrer\n2. Dose\n3. Notleuchte\n4. Schrauben',
        failureHint: 'Sortiere vor der Ausgabe. Die Nummern beginnen bei 1.',
      },
      {
        id: 'p5-t4',
        name: 'Niemand ruft etwas zu',
        stdin: ['fertig'],
        expectedStdout: 'Nichts einzupacken',
        failureHint: 'Bei einer leeren Liste erscheint nur dieser eine Satz.',
      },
    ],
    estimatedMinutes: 40,
    conceptSlugs: ['liste', 'listen-veraendern', 'sortieren', 'listen-auswerten', 'while-schleife'],
  },

  // -------------------------------------------------------------------------
  {
    slug: 'stundenzettel',
    title: 'Stundenzettel zusammenzählen',
    description:
      'Ein Programm zählt einzelne Stundenzettel je Person zusammen und nennt, wer nichts abgegeben hat. Es verbindet ein Wörterbuch für die Summen mit einer Menge für das Team.',
    difficulty: 3,
    requirements: [
      'Das Programm fragt abwechselnd nach Name und Stunden, bis als Name "fertig" kommt.',
      'Stunden dürfen Nachkommastellen haben, zum Beispiel 7.5.',
      'Für jede Person mit Zetteln erscheint eine Zeile im Format "Denk: 7.50 Stunden", alphabetisch sortiert.',
      'Danach folgt die Summe aller Stunden im Format "Zusammen: 15.50 Stunden".',
      'Zum Schluss steht für jede Person aus dem Team ohne Zettel eine Zeile "Fehlt: Hoff", ebenfalls sortiert.',
    ],
    milestones: [
      {
        id: 'm1',
        title: 'Zettel lesen',
        description:
          'Name und Stunden werden paarweise gelesen und im Wörterbuch abgelegt. Die Stunden sind Zahlen und kein Text.',
        testIds: ['p6-t1'],
        hint: 'Frage in der Schleife zuerst nach dem Namen. Nach den Stunden fragst du nur, wenn es nicht "fertig" war.',
      },
      {
        id: 'm2',
        title: 'Je Person zusammenzählen',
        description:
          'Mehrere Zettel derselben Person ergeben eine Summe. Der zweite Zettel überschreibt den ersten nicht.',
        testIds: ['p6-t2'],
        hint: 'get(name, 0) liefert den bisherigen Stand oder 0. Dazu kommen die neuen Stunden.',
      },
      {
        id: 'm3',
        title: 'Sagen, wer fehlt',
        description:
          'Wer zum Team gehört und keinen Zettel abgegeben hat, wird genannt. Haben alle abgegeben, erscheint keine solche Zeile.',
        testIds: ['p6-t1', 'p6-t3', 'p6-t4'],
        hint: 'Eine Menge minus eine andere Menge ergibt, was nur in der ersten steht. set() macht aus den Schlüsseln eine Menge.',
      },
    ],
    starterFiles: [
      {
        path: 'main.py',
        content: `# Stundenzettel zusammenzaehlen
#
#  1. Abwechselnd Name und Stunden einlesen, bis "fertig" kommt
#  2. Stunden je Person zusammenzaehlen
#  3. Summe je Person, Summe von allen, dann wer fehlt

TEAM = {"Storz", "Renner", "Hoff", "Denk"}

stunden = {}

name = input("Name: ")
`,
        readOnly: false,
      },
    ],
    rubric: [
      {
        criterion: 'Wörterbuch',
        description:
          'Die Namen sind Schlüssel, die Summen Werte. Es gibt keine eigene Variable für jede Person.',
      },
      {
        criterion: 'Zusammenzählen',
        description:
          'Der erste und jeder weitere Zettel einer Person laufen durch dieselbe Zeile Code.',
      },
      {
        criterion: 'Mengen',
        description:
          'Wer fehlt, ergibt sich aus Team minus Abgabe. Kommt jemand ins Team, ändert sich nur eine Zeile.',
      },
      {
        criterion: 'Ausgabeformat',
        description:
          'Alle Stunden haben genau zwei Nachkommastellen, auch wenn jemand glatte Stunden aufschreibt.',
      },
    ],
    tests: [
      {
        id: 'p6-t1',
        name: 'Zwei Zettel, zwei fehlen',
        stdin: ['Storz', '8', 'Denk', '7.5', 'fertig'],
        expectedStdout:
          'Denk: 7.50 Stunden\nStorz: 8.00 Stunden\nZusammen: 15.50 Stunden\nFehlt: Hoff\nFehlt: Renner',
        failureHint:
          'Achte auf die Reihenfolge: erst die Personen, dann die Summe, dann wer fehlt.',
      },
      {
        id: 'p6-t2',
        name: 'Drei Zettel von einer Person',
        stdin: [
          'Renner',
          '4',
          'Hoff',
          '8',
          'Renner',
          '3.5',
          'Storz',
          '6',
          'Denk',
          '8',
          'Renner',
          '0.75',
          'fertig',
        ],
        expectedStdout:
          'Denk: 8.00 Stunden\nHoff: 8.00 Stunden\nRenner: 8.25 Stunden\nStorz: 6.00 Stunden\nZusammen: 30.25 Stunden',
        failureHint: 'Steht bei Renner 0.75, überschreibt der letzte Zettel die ersten beiden.',
      },
      {
        id: 'p6-t3',
        name: 'Alle haben abgegeben',
        stdin: ['Denk', '8', 'Hoff', '8', 'Renner', '8', 'Storz', '8', 'fertig'],
        expectedStdout:
          'Denk: 8.00 Stunden\nHoff: 8.00 Stunden\nRenner: 8.00 Stunden\nStorz: 8.00 Stunden\nZusammen: 32.00 Stunden',
        failureHint: 'Wenn niemand fehlt, ist nach der Summe Schluss.',
      },
      {
        id: 'p6-t4',
        name: 'Noch kein einziger Zettel',
        stdin: ['fertig'],
        expectedStdout:
          'Zusammen: 0.00 Stunden\nFehlt: Denk\nFehlt: Hoff\nFehlt: Renner\nFehlt: Storz',
        failureHint: 'Auch ohne Zettel gibt es eine Summe, nämlich 0.00.',
      },
    ],
    estimatedMinutes: 50,
    conceptSlugs: [
      'woerterbuch',
      'woerterbuch-durchlaufen',
      'menge',
      'akkumulator',
      'typumwandlung',
    ],
  },

  // -------------------------------------------------------------------------
  {
    slug: 'angebotsrechner',
    title: 'Der Angebotsrechner',
    description:
      'Drei kleine Funktionen rechnen zusammen ein ganzes Angebot aus. Jede hat eine Aufgabe, gibt ihr Ergebnis zurück und lässt sich einzeln prüfen.',
    difficulty: 4,
    requirements: [
      'netto(positionen) liefert die Summe aus Menge mal Einzelpreis über alle Positionen.',
      'mit_steuer(betrag, satz=19) liefert den Betrag samt Steuer. Ohne Angabe gelten 19 Prozent.',
      'angebot(positionen, anfahrt=35) zählt die Anfahrt zum Netto dazu und liefert den Betrag samt Steuer.',
      'Alle drei Funktionen runden ihr Ergebnis auf zwei Nachkommastellen und geben es mit return zurück.',
      'Das Programm gibt zwei Zeilen aus: "Netto: 339.90 Euro" und "Angebot: 446.13 Euro".',
    ],
    milestones: [
      {
        id: 'm1',
        title: 'Netto rechnen',
        description:
          'netto() geht jede Position durch und liefert die Summe. Für eine leere Liste kommt 0 zurück.',
        testIds: ['p7-t1'],
        hint: 'Jede Position ist ein Tupel aus drei Teilen. In der for-Schleife kannst du sie direkt entpacken.',
      },
      {
        id: 'm2',
        title: 'Steuer mit Standardwert',
        description:
          'mit_steuer() rechnet ohne zweite Angabe mit 19 Prozent und sonst mit dem Satz, den du übergibst.',
        testIds: ['p7-t2'],
        hint: 'Der Standardwert steht im Kopf der Funktion. Die Steuer ist betrag * satz / 100.',
      },
      {
        id: 'm3',
        title: 'Bausteine verbinden',
        description:
          'angebot() benutzt die beiden anderen Funktionen und rechnet nichts doppelt. Die Anfahrt lässt sich ändern oder weglassen.',
        testIds: ['p7-t3'],
        hint: 'Erst netto() aufrufen, dann die Anfahrt dazu, dann das Ganze an mit_steuer() geben.',
      },
      {
        id: 'm4',
        title: 'Das Angebot ausgeben',
        description:
          'Für Frau Brandt erscheinen genau zwei Zeilen mit zwei Nachkommastellen. Die Funktionen selbst geben nichts aus.',
        testIds: ['p7-t4'],
        hint: 'print() steht nur am Ende des Programms und nicht in den Funktionen.',
      },
    ],
    starterFiles: [
      {
        path: 'main.py',
        content: `# Der Angebotsrechner
#
# Jede Position: (Bezeichnung, Menge, Einzelpreis)

steckdosen = [
    ("Arbeitszeit", 4, 68.00),
    ("Steckdose Unterputz", 6, 8.90),
    ("Kleinmaterial", 1, 14.50),
]


def netto(positionen):
    """Summe aus Menge mal Einzelpreis."""


`,
        readOnly: false,
      },
    ],
    rubric: [
      {
        criterion: 'Eine Aufgabe je Funktion',
        description:
          'Jede Funktion rechnet genau das, was ihr Name sagt. Keine der drei gibt etwas aus.',
      },
      {
        criterion: 'Rückgabe',
        description:
          'Ergebnisse kommen mit return zurück. Sie landen nicht in Variablen außerhalb der Funktion.',
      },
      {
        criterion: 'Wiederverwendung',
        description:
          'angebot() ruft netto() und mit_steuer() auf, statt deren Rechnung zu wiederholen.',
      },
      {
        criterion: 'Standardwerte',
        description:
          'Steuersatz und Anfahrt stehen je einmal im Kopf der Funktion und sonst nirgends im Code.',
      },
    ],
    tests: [
      {
        id: 'p7-t1',
        name: 'netto() mit mehreren, einer und keiner Position',
        assertion: `assert netto([("Arbeitszeit", 1.5, 64.5), ("Dichtungssatz", 1, 6.2)]) == 102.95, "netto() soll 1.5 mal 64.50 plus 6.20 ergeben, also 102.95"
assert netto([("Anfahrt", 1, 35)]) == 35, "netto() mit einer Position zu 35 Euro soll 35 ergeben"
assert netto([]) == 0, "netto() ohne Positionen soll 0 ergeben"`,
        failureHint:
          'Fehlt das return, kommt None zurück. Steht es in der Schleife, zählt nur die erste Position.',
      },
      {
        id: 'p7-t2',
        name: 'mit_steuer() mit und ohne eigenen Satz',
        assertion: `assert mit_steuer(100) == 119, "mit_steuer(100) soll 119 ergeben"
assert mit_steuer(100, 7) == 107, "mit_steuer(100, 7) soll 107 ergeben"
assert mit_steuer(80, satz=0) == 80, "mit_steuer(80, satz=0) soll 80 ergeben"`,
        failureHint: 'Der Parameter heißt satz und hat den Standardwert 19.',
      },
      {
        id: 'p7-t3',
        name: 'angebot() mit üblicher, eigener und ohne Anfahrt',
        assertion: `assert angebot([("Arbeitszeit", 2, 71)]) == 210.63, "2 mal 71 plus 35 Anfahrt, dazu 19 Prozent: 210.63"
assert angebot([("Arbeitszeit", 2, 71)], anfahrt=50) == 228.48, "Mit 50 Euro Anfahrt sind es 228.48"
assert angebot([("Arbeitszeit", 2, 71)], 0) == 168.98, "Ohne Anfahrt sind es 168.98"`,
        failureHint: 'Die Anfahrt kommt vor der Steuer dazu, nicht danach.',
      },
      {
        id: 'p7-t4',
        name: 'Das Angebot für die Steckdosen',
        expectedStdout: 'Netto: 339.90 Euro\nAngebot: 446.13 Euro',
        failureHint: 'Genau zwei Zeilen, beide mit :.2f im f-String.',
      },
    ],
    estimatedMinutes: 50,
    conceptSlugs: [
      'funktion-definieren',
      'parameter-rueckgabe',
      'standardwerte',
      'gueltigkeitsbereich',
      'tupel',
    ],
  },

  // -------------------------------------------------------------------------
  {
    slug: 'rechnungslauf',
    title: 'Der Rechnungslauf bricht ab',
    description:
      'Ein vorhandenes Programm rechnet falsch und stürzt bei fehlerhaften Einträgen ab. Du findest drei Fehler, baust Prüfungen ein und sorgst dafür, dass der Lauf immer bis zum Ende kommt.',
    difficulty: 4,
    requirements: [
      'betrag(auftrag) liefert Stunden mal Satz. Beide dürfen Nachkommastellen haben.',
      'betrag(auftrag) löst einen ValueError aus, wenn Stunden oder Satz null oder negativ sind.',
      'rechnungslauf(auftraege) liefert zwei Werte: die Summe und eine Liste der Nummern, die nicht berechnet werden konnten.',
      'Ein fehlerhafter Eintrag beendet den Lauf nicht. Alle anderen werden trotzdem berechnet.',
      'Die Ausgabe besteht aus zwei Zeilen: "Summe: 546.25 Euro" und "Zu klären: [9, 3]".',
    ],
    milestones: [
      {
        id: 'm1',
        title: 'Der Betrag stimmt',
        description:
          'Zwei Fehler in betrag() sind behoben: Halbe Stunden brechen nicht mehr ab, und gerechnet wird mit Mal statt Plus.',
        testIds: ['p8-t1'],
        hint: 'Lies die letzte Zeile der Fehlermeldung. Sie nennt den Text, den int() nicht umwandeln kann.',
      },
      {
        id: 'm2',
        title: 'Unsinnige Angaben ablehnen',
        description:
          'Null oder negative Stunden und Sätze ergeben keinen Betrag. betrag() meldet sie mit einem ValueError.',
        testIds: ['p8-t2'],
        hint: 'raise ValueError("…") gehört hinter die Umwandlung und vor die Rechnung.',
      },
      {
        id: 'm3',
        title: 'Weitermachen statt abbrechen',
        description:
          'Fehlerhafte Einträge landen mit ihrer Nummer in der Liste. Der Lauf geht mit dem nächsten Auftrag weiter.',
        testIds: ['p8-t3'],
        hint: 'try und except gehören in die Schleife. Stehen sie darum herum, endet der Lauf beim ersten Fehler.',
      },
      {
        id: 'm4',
        title: 'Die Summe stimmt',
        description:
          'Der dritte Fehler ist behoben: Die Summe wächst mit jedem Auftrag, statt überschrieben zu werden.',
        testIds: ['p8-t3', 'p8-t4'],
        hint: 'Gib in der Schleife einmal den Betrag und die Summe aus. Dann siehst du, was passiert.',
      },
    ],
    starterFiles: [
      {
        path: 'main.py',
        content: `# Der Rechnungslauf - bricht ab und rechnet falsch
#
# Drei Fehler stecken im Code. Danach fehlen noch
# die Pruefung in betrag() und das Abfangen im Lauf.

auftraege = [
    {"nummer": 5, "stunden": "2.5", "satz": "71"},
    {"nummer": 2, "stunden": "1.5", "satz": "64.50"},
    {"nummer": 9, "stunden": "zwei", "satz": "71"},
    {"nummer": 3, "stunden": "-3", "satz": "68"},
    {"nummer": 1, "stunden": "4", "satz": "68"},
]


def betrag(auftrag):
    stunden = int(auftrag["stunden"])
    satz = float(auftrag["satz"])
    return stunden + satz


def rechnungslauf(auftraege):
    summe = 0
    zu_klaeren = []
    for auftrag in auftraege:
        summe = betrag(auftrag)
    return summe, zu_klaeren


summe, zu_klaeren = rechnungslauf(auftraege)
print(f"Summe: {summe:.2f} Euro")
print(f"Zu klären: {zu_klaeren}")
`,
        readOnly: false,
      },
    ],
    rubric: [
      {
        criterion: 'Gezielt repariert',
        description:
          'Das Programm behält seine beiden Funktionen. Geändert ist nur, was falsch war oder fehlte.',
      },
      {
        criterion: 'Genau abgefangen',
        description:
          'except nennt ValueError. Ein nacktes except würde auch Fehler verstecken, die du finden willst.',
      },
      {
        criterion: 'Prüfung an einer Stelle',
        description:
          'Ob Angaben sinnvoll sind, entscheidet betrag(). Der Lauf reagiert nur auf die Meldung.',
      },
      {
        criterion: 'Fehlerdiagnose',
        description:
          'In der Reflexion steht, welche drei Fehler im Code steckten und woran du jeden erkannt hast.',
      },
    ],
    tests: [
      {
        id: 'p8-t1',
        name: 'betrag() mit ganzen und halben Stunden',
        assertion: `assert betrag({"nummer": 1, "stunden": "4", "satz": "68"}) == 272, "4 Stunden zu 68 Euro sind 272 Euro"
assert betrag({"nummer": 5, "stunden": "2.5", "satz": "71"}) == 177.5, "2.5 Stunden zu 71 Euro sind 177.50 Euro"`,
        failureHint:
          'Bricht schon das Programm darunter ab, behebe zuerst den Fehler in der Meldung.',
      },
      {
        id: 'p8-t2',
        name: 'betrag() lehnt null und negative Angaben ab',
        assertion: `for stunden, satz in [("-3", "68"), ("0", "68"), ("2", "0"), ("2", "-5")]:
    try:
        betrag({"nummer": 3, "stunden": stunden, "satz": satz})
    except ValueError:
        pass
    else:
        raise AssertionError(f"Bei {stunden} Stunden und Satz {satz} soll ein ValueError kommen")`,
        failureHint: 'Prüfe beide Angaben mit <= 0, nicht nur die Stunden.',
      },
      {
        id: 'p8-t3',
        name: 'rechnungslauf() läuft bis zum Ende',
        assertion: `ergebnis = rechnungslauf([
    {"nummer": 7, "stunden": "drei", "satz": "64.50"},
    {"nummer": 8, "stunden": "2", "satz": "68"},
    {"nummer": 4, "stunden": "0", "satz": "71"},
    {"nummer": 6, "stunden": "1", "satz": "68"},
])
assert ergebnis == (204, [7, 4]), f"Erwartet: Summe 204 und zu klären [7, 4], erhalten: {ergebnis}"
assert rechnungslauf([]) == (0, []), "Ohne Aufträge ist die Summe 0 und nichts zu klären"`,
        failureHint: 'Die Nummern stehen in der Reihenfolge, in der die Aufträge kommen.',
      },
      {
        id: 'p8-t4',
        name: 'Die Ausgabe für diese Woche',
        expectedStdout: 'Summe: 546.25 Euro\nZu klären: [9, 3]',
        failureHint: 'Die Aufträge oben im Programm bleiben, wie sie sind.',
      },
    ],
    estimatedMinutes: 55,
    conceptSlugs: [
      'traceback-lesen',
      'systematisch-debuggen',
      'ausnahmen-behandeln',
      'eigene-pruefungen',
      'datensaetze',
    ],
  },
];
