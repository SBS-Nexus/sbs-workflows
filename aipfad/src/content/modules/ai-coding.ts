import type { ModuleDraft } from '@/domain/content/schema';

/**
 * Stufe 13: AI-Coding. Mit einem KI-Assistenten programmieren und dabei die
 * Kontrolle behalten: den Auftrag zuschneiden, Vorschläge prüfen, Tests als
 * Abnahme nutzen, in kleinen Schritten einreichen, Geheimnisse schützen und den
 * Nutzen messen.
 *
 * Setzt `git-zusammenarbeit` voraus, denn ohne Commits, Pull Requests und
 * Durchsicht ergibt das Modul keinen Sinn. Steht im Kurs am Ende und gehört
 * nur zum Pfad für Entwickler:innen.
 *
 * Keine Werkzeug-, Anbieter- oder Modellnamen. Paketnamen bleiben erfunden
 * oder ungenannt, damit niemand einen Namen aus dem Lernstoff installiert.
 * Zahlen zur Produktivität stammen aus einer Studie von 2025 und stehen mit
 * Jahr und Größe da. Quellen in docs/QUELLEN.md (Stufe 13), Einstufung
 * EVOLVING. Projekte, Personen und Messwerte sind erfunden.
 */
export const aiCodingModule: ModuleDraft = {
  slug: 'ai-coding',
  title: 'AI-Coding: mit KI programmieren und die Kontrolle behalten',
  summary:
    'Ein KI-Assistent schreibt in Minuten, wofür du sonst Stunden brauchst. Du lernst, ihm einen klaren Auftrag zu geben und seine Vorschläge zu prüfen, bevor du sie übernimmst. Danach geht es um Tests als Abnahme, kleine Pull Requests, geschützte Schlüssel und die Frage, ob der Assistent wirklich hilft.',
  rationale:
    'Code aus einem Assistenten sieht oft fertig aus und läuft auf Anhieb. Trotzdem kann er falsch rechnen, unsicher sein oder Pakete nennen, die es nicht gibt. Das Modul zeigt, wie du schnell bleibst und trotzdem jede Zeile verantworten kannst. Es baut auf Git und GitHub auf: Commits, Pull Requests und Durchsichten sind die Werkzeuge, mit denen ein Team KI-Code im Griff behält.',
  prerequisiteModuleSlugs: ['git-zusammenarbeit'],
  status: 'PUBLISHED',
  lessons: [
    {
      slug: 'den-auftrag-zuschneiden',
      title: 'Den Auftrag zuschneiden',
      learningObjectives: [
        'Du kannst einen Programmierauftrag an einen KI-Assistenten so formulieren, dass sich das Ergebnis prüfen lässt.',
        'Du kannst entscheiden, welche Dateien und Angaben ein Assistent für eine Änderung braucht.',
      ],
      everydayProblem:
        'Jonas soll in der App eines Fahrradverleihs einen Fehler beheben: Rabattcodes gelten nur in Kleinbuchstaben. Er schreibt dem Assistenten: „Mach die Rabatte besser.“ Zurück kommen 600 geänderte Zeilen in 14 Dateien. Den Fehler gibt es immer noch.',
      mentalModel:
        'Stell dir eine neue Kollegin am ersten Tag vor. Sie ist schnell und fleißig, kennt euer Projekt aber nicht. Sie braucht drei Dinge. Erstens das Ziel mit einem Beispiel, an dem sich der Erfolg prüfen lässt. Zweitens den Kontext: welche Datei, welche Fehlermeldung, welche Version. Drittens Grenzen: was sich ändern darf und was bleiben muss. Ein KI-Assistent braucht dasselbe. Je kleiner der Auftrag, desto kleiner das Ergebnis und desto leichter die Prüfung.',
      workedExample: {
        summary: 'Jonas schreibt den Auftrag neu.',
        annotations: [
          {
            step: 1,
            text: 'Ziel mit Beispiel: „Rabattcodes sollen unabhängig von Groß- und Kleinschreibung gelten. SOMMER10 und sommer10 geben beide 10 Prozent.“',
          },
          {
            step: 2,
            text: 'Kontext: Er gibt die Datei rabatt.ts mit, den Test, der fehlschlägt, und dessen Meldung. Das übrige Projekt lässt er weg.',
          },
          {
            step: 3,
            text: 'Grenzen: „Ändere nur rabatt.ts und den Test. Keine neuen Pakete. Die Preise bleiben, wie sie sind.“',
          },
          {
            step: 4,
            text: 'Ergebnis lesen: Zurück kommen vier geänderte Zeilen. Jonas liest sie und kann jede erklären.',
          },
          {
            step: 5,
            text: 'Nachschärfen: Ein Code mit Leerzeichen am Ende gilt noch nicht. Jonas ergänzt dieses Beispiel und bittet um eine zweite Fassung.',
          },
        ],
        outcome:
          'Nach 20 Minuten ist der Fehler behoben. Der Pull Request hat sechs geänderte Zeilen und zwei neue Tests. Die Durchsicht dauert fünf Minuten.',
      },
      reflectionPrompts: [
        'Welche Angabe fehlte in deinem letzten Auftrag an einen Assistenten oder an eine Kollegin?',
        'Woran würdest du bei deiner nächsten Änderung prüfen, ob sie gelungen ist?',
      ],
      commonMistakes: [
        {
          mistake: 'Ein Ziel ohne Beispiel vorgeben.',
          why: 'Wörter wie besser oder schneller kann der Assistent beliebig deuten. Ob das Ergebnis stimmt, lässt sich dann nicht prüfen.',
          fix: 'Ein konkretes Beispiel nennen: diese Eingabe, dieses Ergebnis.',
        },
        {
          mistake: 'Das ganze Projekt als Kontext mitgeben.',
          why: 'Mehr Kontext ist nicht automatisch besser. Der Assistent übersieht das Wichtige oder ändert an der falschen Stelle.',
          fix: 'Nur die betroffenen Dateien, die Fehlermeldung und die Versionen mitgeben.',
        },
        {
          mistake: 'Keine Grenzen setzen.',
          why: 'Dann formatiert der Assistent nebenbei Dateien um oder holt neue Pakete. Die Änderung wird groß und schwer zu prüfen.',
          fix: 'Sagen, welche Dateien sich ändern dürfen und was gleich bleiben muss.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['code-auftrag', 'projektkontext'],
      supportingConceptSlugs: ['prompt-iteration'],
      prerequisiteConceptSlugs: ['prompt-ziel-und-kontext', 'prompt-constraints-und-beispiele'],
      exercises: [
        {
          slug: 'aic-auftrag-reparieren',
          type: 'PROMPT_REPAIR',
          title: 'Einen vagen Auftrag reparieren',
          prompt: 'Welche Fassung macht aus dem Auftrag etwas, das sich prüfen lässt?',
          payload: {
            kind: 'promptRepair',
            flawedPrompt: 'Die Suche auf unserer Website ist kaputt. Mach sie besser.',
            flaws: [
              'Kein Beispiel, an dem sich der Fehler zeigt.',
              'Kein Kontext: welche Datei, welche Fehlermeldung.',
              'Keine Grenze, was sich ändern darf.',
            ],
            options: [
              {
                id: 'umlaute',
                text: 'Die Suche findet nichts, wenn man Umlaute eingibt. Bitte behebe das.',
                quality: 'acceptable',
                feedback:
                  'Besser, denn jetzt ist der Fehler benannt. Es fehlen aber die Datei, ein genaues Beispiel und eine Grenze.',
              },
              {
                id: 'neu',
                text: 'Die Suche ist kaputt. Schreib sie komplett neu, mit allen modernen Funktionen.',
                quality: 'problematic',
                feedback:
                  'Das vergrößert den Auftrag. Am Ende entsteht viel neuer Code, und niemand weiß, ob der Fehler weg ist.',
              },
              {
                id: 'genau',
                text: 'In suche.ts findet die Suche „Müller“ nicht, wenn man „Mueller“ eingibt. Ein Test dafür schlägt fehl, die Meldung hängt an. Ändere nur suche.ts und den Test, ohne neue Pakete.',
                quality: 'optimal',
                feedback:
                  'Richtig. Ziel mit Beispiel, die passende Datei mit Meldung und eine klare Grenze. Das Ergebnis lässt sich am Test prüfen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Woran würdest du merken, dass der Fehler behoben ist?',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Ein guter Auftrag hat ein Ziel mit Beispiel, den passenden Kontext und eine Grenze.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['code-auftrag'],
        },
        {
          slug: 'aic-was-mitgeben',
          type: 'MULTIPLE_CHOICE',
          title: 'Was gibst du mit?',
          prompt:
            'Ein Formular für Vereinsmitglieder lehnt jedes Geburtsdatum vor 1970 ab. Was gibst du dem Assistenten mit?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'datei',
                text: 'Die Datei mit dem Formular',
                feedback: 'Richtig. Dort steckt der Fehler vermutlich.',
              },
              {
                id: 'alles',
                text: 'Alle 1.800 Dateien des Projekts, damit nichts fehlt',
                feedback:
                  'Das lenkt ab. Der Assistent ändert dann leicht an einer Stelle, die gar nicht zuständig ist.',
              },
              {
                id: 'meldung',
                text: 'Die genaue Fehlermeldung und ein Datum, bei dem es passiert',
                feedback: 'Richtig. So lässt sich der Fehler nachstellen und später prüfen.',
              },
              {
                id: 'version',
                text: 'Die Version der Datumsbibliothek, die das Projekt nutzt',
                feedback:
                  'Richtig. Sonst schlägt der Assistent leicht eine Funktion vor, die es in eurer Version nicht gibt.',
              },
              {
                id: 'echt',
                text: 'Die echten Geburtsdaten von drei Mitgliedern als Beispiel',
                feedback:
                  'Ein erfundenes Datum zeigt den Fehler genauso gut. Echte Daten von Personen gehören nicht hinein.',
              },
            ],
            correctOptionIds: ['datei', 'meldung', 'version'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was bräuchte eine neue Kollegin, um den Fehler nachzustellen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['projektkontext'],
        },
        {
          slug: 'aic-auftrag-schritte',
          type: 'ORDERING',
          title: 'Vom Auftrag zum Ergebnis',
          prompt: 'In welcher Reihenfolge gehst du bei einem Auftrag an den Assistenten vor?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die fünf Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'pruefen', text: 'Das Ergebnis lesen und am Beispiel prüfen.' },
              { id: 'ziel', text: 'Das Ziel mit einem Beispiel aufschreiben.' },
              { id: 'nachschaerfen', text: 'Den Auftrag nachschärfen, wenn etwas fehlt.' },
              { id: 'kontext', text: 'Die betroffene Datei und die Fehlermeldung mitgeben.' },
              { id: 'grenzen', text: 'Sagen, was sich ändern darf und was bleibt.' },
            ],
            correctOrder: ['ziel', 'kontext', 'grenzen', 'pruefen', 'nachschaerfen'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was musst du wissen, bevor du den passenden Kontext auswählen kannst?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['code-auftrag', 'projektkontext'],
        },
        {
          slug: 'aic-der-ganze-ordner',
          type: 'TRANSFER',
          title: 'Der ganze Ordner',
          prompt: 'Was rätst du dem Kollegen?',
          transferContext: 'Derselbe Zuschnitt, jetzt bei einem großen Umbau unter Zeitdruck.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Kollege will mit dem Assistenten die alte Rechnungsfunktion einer Druckerei modernisieren. Sein Auftrag lautet: „Bring den ganzen Ordner auf den neuesten Stand.“ Der Ordner hat 40 Dateien, und am Freitag ist Monatsabschluss.',
            options: [
              {
                id: 'lassen',
                text: 'Den Auftrag so lassen. Der Assistent ist schnell, und Fehler finden die Tests.',
                quality: 'problematic',
                feedback:
                  'Bei 40 Dateien auf einmal wird die Durchsicht zur Formsache. Und ob die Tests das Wichtige prüfen, weiß noch niemand.',
              },
              {
                id: 'verbieten',
                text: 'Den Assistenten für alles verbieten, was mit Rechnungen zu tun hat.',
                quality: 'acceptable',
                feedback:
                  'Das schützt den Monatsabschluss. Aber die Modernisierung bleibt liegen, obwohl sie in kleinen Schritten gut ginge.',
              },
              {
                id: 'schritte',
                text: 'Nach dem Monatsabschluss mit einer Datei anfangen: Ziel mit Beispiel, Kontext, Grenze. Danach die nächste.',
                quality: 'optimal',
                feedback:
                  'Richtig. So bleibt der Abschluss sicher, und jeder Schritt ist klein genug, um ihn wirklich zu prüfen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wie viele Zeilen kann jemand vor Freitag gründlich lesen?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['code-auftrag'],
        },
      ],
    },
    {
      slug: 'vorschlaege-pruefen',
      title: 'Vorschläge prüfen, bevor du sie übernimmst',
      learningObjectives: [
        'Du kannst einen KI-Vorschlag so prüfen, dass du jede Zeile erklären kannst, bevor du ihn übernimmst.',
        'Du kannst ein unbekanntes Paket vor der Installation auf Plausibilität prüfen.',
      ],
      everydayProblem:
        'Lea baut für eine Bäckerei ein Bestellformular. Der Assistent liefert in einer Minute eine Funktion und schlägt ein Paket für Postleitzahlen vor. Die Erklärung klingt überzeugend, und alles läuft. Lea will es gleich übernehmen.',
      mentalModel:
        'Ein Vorschlag aus dem Assistenten ist wie eine Wegbeschreibung von jemandem, der sehr sicher klingt. Meistens stimmt sie. Manchmal führt sie in eine Straße, die es nicht gibt. Prüf deshalb drei Dinge. Kannst du jede Zeile erklären? Bestehen die Tests, und prüfen sie das Wichtige? Gibt es jede Funktion und jedes Paket wirklich, und zwar in eurer Version? Bei einem unbekannten Paket siehst du im offiziellen Register nach: seit wann, von wem, wie viele nutzen es.',
      workedExample: {
        summary: 'Lea prüft den Vorschlag, bevor sie ihn übernimmt.',
        annotations: [
          {
            step: 1,
            text: 'Lesen: Die Funktion sortiert Bestellungen nach der Abholzeit. Lea liest sie Zeile für Zeile.',
          },
          {
            step: 2,
            text: 'Erklären: Bei einer Zeile stockt sie. Dort werden Uhrzeiten als Text verglichen. Dann käme 10:00 vor 9:00, weil die 1 vor der 9 steht.',
          },
          {
            step: 3,
            text: 'Nachfragen: Sie fragt den Assistenten danach. Er korrigiert die Zeile und vergleicht jetzt echte Uhrzeiten.',
          },
          {
            step: 4,
            text: 'Testen: Sie ergänzt einen Test mit einer Bestellung um 9 Uhr und einer um 10 Uhr. Er besteht.',
          },
          {
            step: 5,
            text: 'Paket prüfen: Im Register steht, das Paket für Postleitzahlen ist drei Tage alt. Der Herausgeber ist unbekannt, und kaum jemand nutzt es. Lea installiert es nicht.',
          },
          {
            step: 6,
            text: 'Ohne neues Paket: Für fünfstellige Postleitzahlen genügt eine Prüfung in einer Zeile. Die schreibt sie mit dem Assistenten selbst.',
          },
        ],
        outcome:
          'Das Formular geht ohne fremdes Paket online, und die Sortierung stimmt auch am frühen Morgen. Die Prüfung hat eine Viertelstunde gedauert.',
      },
      reflectionPrompts: [
        'Wann hast du zuletzt Code übernommen, den du nicht ganz erklären konntest?',
        'Woran erkennst du in deinem Projekt, ob ein Paket vertrauenswürdig ist?',
      ],
      commonMistakes: [
        {
          mistake: 'Einen Vorschlag übernehmen, weil er läuft.',
          why: 'Laufen heißt nur, dass nichts abstürzt. Ob das Ergebnis stimmt oder sicher ist, zeigt das nicht.',
          fix: 'Jede Zeile erklären können und einen Test für den wichtigen Fall haben.',
        },
        {
          mistake: 'Der Erklärung glauben, weil sie sicher klingt.',
          why: 'Assistenten formulieren auch Falsches flüssig und überzeugt. Das verleitet dazu, weniger zu prüfen.',
          fix: 'Die Erklärung am Code und an den Tests nachprüfen, nicht am Tonfall.',
        },
        {
          mistake: 'Ein vorgeschlagenes Paket sofort installieren.',
          why: 'Manche Namen sind erfunden. Jemand anderes kann sie registrieren und eigenen Code hineinlegen.',
          fix: 'Vorher im offiziellen Register nachsehen: Alter, Herausgeber, Nutzung.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['vorschlag-pruefen', 'erfundene-pakete'],
      supportingConceptSlugs: ['halluzination'],
      prerequisiteConceptSlugs: ['halluzination', 'code-review', 'diff'],
      exercises: [
        {
          slug: 'aic-uhrzeiten-als-text',
          type: 'INTERPRETATION',
          title: 'Was sortiert der Vorschlag?',
          prompt: 'Der Assistent schlägt diese Änderung vor. Lies sie, bevor du sie übernimmst.',
          payload: {
            kind: 'interpretation',
            ansicht: {
              art: 'diff',
              pfad: 'abholzeit.ts',
              zeilen: [
                { marke: 'kontext', text: 'function sortiereNachAbholzeit(bestellungen) {' },
                {
                  marke: 'weg',
                  text: '  return bestellungen.sort((a, b) => a.minuten - b.minuten)',
                },
                {
                  marke: 'hinzu',
                  text: '  return bestellungen.sort((a, b) => a.uhrzeit.localeCompare(b.uhrzeit))',
                },
                { marke: 'kontext', text: '}' },
              ],
            },
            frage:
              'Die Uhrzeiten stehen als Text da, etwa „9:00“ und „10:00“. In welcher Reihenfolge stehen diese beiden Bestellungen nach der Änderung?',
            options: [
              {
                id: 'richtig',
                text: 'Erst 9:00, dann 10:00, wie es sein soll.',
                feedback:
                  'So wäre es gedacht. Text wird aber Zeichen für Zeichen verglichen, und die 1 steht vor der 9.',
              },
              {
                id: 'abbruch',
                text: 'Das Programm bricht ab, weil sich Text nicht sortieren lässt.',
                feedback: 'Text lässt sich sortieren, nur eben nach Zeichen und nicht nach Zeit.',
              },
              {
                id: 'falsch',
                text: 'Erst 10:00, dann 9:00, weil Text Zeichen für Zeichen verglichen wird.',
                feedback:
                  'Richtig. Der Vorschlag läuft ohne Fehler und sortiert trotzdem falsch. Ein Test mit 9 und 10 Uhr hätte es sofort gezeigt.',
              },
            ],
            correctOptionId: 'falsch',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Vergleich nur das erste Zeichen von „9:00“ und „10:00“.',
            },
            {
              level: 2,
              kind: 'concept',
              text: 'Laufen ist nicht dasselbe wie richtig rechnen. Prüf den Fall, an dem es kippen kann.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['vorschlag-pruefen'],
        },
        {
          slug: 'aic-paket-im-register',
          type: 'CLASSIFICATION',
          title: 'Was sagt das Register?',
          prompt:
            'Der Assistent schlägt ein Paket vor. Was spricht dafür, und was ist ein Warnsignal?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jede Angabe aus dem Register zu.',
            categories: [
              { id: 'dafuer', label: 'Spricht für das Paket' },
              { id: 'warnung', label: 'Warnsignal' },
            ],
            items: [
              {
                id: 'acht-jahre',
                text: 'Das Paket gibt es seit acht Jahren.',
                correctCategoryId: 'dafuer',
                feedback:
                  'Ein langes Leben im Register ist ein gutes Zeichen, aber noch kein Beweis.',
              },
              {
                id: 'fehlt',
                text: 'Im Register gibt es kein Paket mit diesem Namen.',
                correctCategoryId: 'warnung',
                feedback:
                  'Dann hat der Assistent den Namen vermutlich erfunden. Jemand anderes könnte ihn später besetzen.',
              },
              {
                id: 'aehnlich',
                text: 'Der Name ähnelt einem bekannten Paket, nur ein Buchstabe ist anders.',
                correctCategoryId: 'warnung',
                feedback: 'Solche Namen sollen oft Tippfehler ausnutzen. Genau hinsehen.',
              },
              {
                id: 'gepflegt',
                text: 'Viele Projekte nutzen es, und Fehler werden regelmäßig behoben.',
                correctCategoryId: 'dafuer',
                feedback: 'Viele Augen und regelmäßige Pflege sprechen für das Paket.',
              },
              {
                id: 'frisch',
                text: 'Veröffentlicht vor zwei Tagen, Herausgeber unbekannt.',
                correctCategoryId: 'warnung',
                feedback: 'Niemand hat es bisher geprüft. Für ein Projekt ist das zu früh.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Würdest du einem Handwerker die Schlüssel geben, den niemand kennt?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 3,
          conceptSlugs: ['erfundene-pakete'],
        },
        {
          slug: 'aic-eine-zeile-unklar',
          type: 'SINGLE_CHOICE',
          title: 'Eine Zeile ist unklar',
          prompt: 'Was tust du?',
          payload: {
            kind: 'singleChoice',
            context:
              'Der Assistent liefert eine Funktion, die Rechnungsbeträge auf Cent rundet. Sie läuft ohne Fehler. Eine Zeile darin verstehst du nicht.',
            options: [
              {
                id: 'uebernehmen',
                text: 'Übernehmen. Wenn sie läuft, wird sie stimmen.',
                feedback:
                  'Gerade beim Runden steckt der Fehler oft in einer unscheinbaren Zeile. Laufen beweist das Gegenteil nicht.',
              },
              {
                id: 'streichen',
                text: 'Die Zeile streichen und schauen, ob es trotzdem läuft.',
                feedback: 'Dann weißt du noch weniger, was der Code tut.',
              },
              {
                id: 'klaeren',
                text: 'Nachfragen oder nachlesen, bis du die Zeile erklären kannst, und einen Test für das Runden ergänzen.',
                feedback:
                  'Richtig. Danach kannst du die Funktion vertreten, und der Test hält sie auch bei späteren Änderungen fest.',
              },
              {
                id: 'verwerfen',
                text: 'Die ganze Funktion verwerfen und alles selbst schreiben.',
                feedback:
                  'Das geht, kostet aber viel Zeit. Meist reicht es, die eine Zeile zu verstehen.',
              },
            ],
            correctOptionId: 'klaeren',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer erklärt die Zeile, wenn in der Durchsicht jemand danach fragt?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 4,
          conceptSlugs: ['vorschlag-pruefen'],
        },
        {
          slug: 'aic-fast-der-richtige-name',
          type: 'TRANSFER',
          title: 'Fast der richtige Name',
          prompt: 'Was tust du?',
          transferContext:
            'Dieselbe Prüfung, jetzt unter Zeitdruck und mit einem Namen, der fast passt.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein junges Unternehmen baut eine App für Lerngruppen. Kurz vor einer Vorführung schlägt der Assistent ein Paket für Kalender vor. Im Register gibt es diesen Namen nicht. Ein sehr ähnlicher Name ist seit vorgestern registriert.',
            options: [
              {
                id: 'aehnlich',
                text: 'Den ähnlichen Namen installieren. Vermutlich hat sich der Assistent nur vertippt.',
                quality: 'problematic',
                feedback:
                  'Ein frisch registrierter Name, der einem erfundenen ähnelt, ist ein Warnsignal. Was darin steckt, hat niemand geprüft.',
              },
              {
                id: 'pruefen',
                text: 'Nichts installieren. Nach einem verbreiteten Paket fragen und es im Register prüfen oder die Funktion ohne Paket bauen.',
                quality: 'optimal',
                feedback:
                  'Richtig. Ein bewährtes Paket ist schnell geprüft. Und für einen einfachen Kalender reicht vielleicht schon, was das Projekt hat.',
              },
              {
                id: 'verschieben',
                text: 'Die Vorführung ohne Kalender zeigen und die Frage auf nächste Woche verschieben.',
                quality: 'acceptable',
                feedback:
                  'Sicher ist das. Aber ein geprüftes, verbreitetes Paket hätte sich vielleicht in zehn Minuten finden lassen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer hat den ähnlichen Namen registriert, und warum gerade vorgestern?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['erfundene-pakete'],
        },
      ],
    },
    {
      slug: 'tests-als-abnahme',
      title: 'Tests als Abnahme',
      learningObjectives: [
        'Du kannst Testfälle aus einer Anforderung ableiten, bevor der Assistent Code schreibt.',
        'Du kannst erkennen, wann ein grüner Test wenig beweist, und richtig handeln, wenn ein Test rot wird.',
      ],
      everydayProblem:
        'Ein Kino gibt Kindern unter 12 Jahren Rabatt. Der Assistent schreibt die Funktion und gleich zwölf Tests dazu. Alle sind grün. Am Wochenende zahlen Kinder, die genau 12 sind, trotzdem den Kinderpreis.',
      mentalModel:
        'Ein Test ist wie die Abnahme beim Hausbau. Was geprüft wird, steht im Vertrag, bevor gebaut wird. Würde die Bauleitung die Prüfliste erst nach dem Bau schreiben, fände sie kaum Mängel. Bei KI-Code ist es genauso. Lege die Fälle vorher aus der Anforderung fest, vor allem die Grenzen. Schreibt der Assistent Code und Tests zugleich, prüfen die Tests oft nur, was der Code ohnehin tut. Wird ein Test rot, reparierst du den Code und nicht den Test.',
      workedExample: {
        summary: 'Das Kino legt die Tests vorher fest.',
        annotations: [
          {
            step: 1,
            text: 'Anforderung lesen: Rabatt gibt es für Kinder unter 12 Jahren. Die Grenze liegt also zwischen 11 und 12.',
          },
          {
            step: 2,
            text: 'Grenzfälle aufschreiben: Mit 11 Jahren gibt es Rabatt, mit 12 Jahren nicht. Dazu kommt ein Fall weit weg von der Grenze, etwa 6 Jahre.',
          },
          {
            step: 3,
            text: 'Tests zuerst: Das Team schreibt diese drei Tests, bevor der Assistent den Code liefert. Eine Kollegin liest sie gegen die Preisliste.',
          },
          {
            step: 4,
            text: 'Code holen: Der Assistent liefert die Funktion. Der Test für 12 Jahre wird rot.',
          },
          {
            step: 5,
            text: 'Richtig reagieren: Der Assistent schlägt vor, im Test 12 Jahre als Kind zu zählen. Das Team lehnt ab und lässt die Bedingung im Code korrigieren.',
          },
          {
            step: 6,
            text: 'Gegenprobe: Jetzt sind alle drei Tests grün. Diesmal beweisen sie etwas, denn sie stammen aus der Preisliste.',
          },
        ],
        outcome:
          'Am Wochenende stimmt jeder Preis. Als das Kino die Grenze später auf 14 Jahre hebt, ändert das Team Test und Code zusammen. Im Commit steht der Verweis auf die neue Preisliste.',
      },
      reflectionPrompts: [
        'Welcher Test in deinem Projekt bliebe auch dann grün, wenn der Code falsch rechnet?',
        'Wer entscheidet bei euch, ob ein Test geändert werden darf?',
      ],
      commonMistakes: [
        {
          mistake:
            'Die Tests vom Assistenten zusammen mit dem Code schreiben lassen und nicht lesen.',
          why: 'Dann prüfen die Tests, was der Code tut. Ein Fehler im Code steckt dann auch in den erwarteten Werten.',
          fix: 'Die Fälle vorher aus der Anforderung festlegen oder die Tests gegen die Anforderung lesen.',
        },
        {
          mistake: 'Einen roten Test anpassen, bis er grün ist.',
          why: 'Der Test hat seine Arbeit getan und einen Fehler gefunden. Passt man ihn an, geht der Fehler mit hinaus.',
          fix: 'Den Code reparieren. Den Test nur ändern, wenn sich die Anforderung belegbar geändert hat.',
        },
        {
          mistake: 'Viele gewöhnliche Fälle testen und die Grenzen vergessen.',
          why: 'Fehler sitzen oft genau an der Grenze, etwa bei kleiner oder kleiner gleich.',
          fix: 'Für jede Grenze einen Fall direkt davor und einen direkt darauf testen.',
        },
      ],
      estimatedMinutes: 11,
      primaryConceptSlugs: ['test-als-abnahme', 'gruener-test-taeuscht'],
      supportingConceptSlugs: ['continuous-integration'],
      prerequisiteConceptSlugs: ['continuous-integration', 'vorschlag-pruefen'],
      exercises: [
        {
          slug: 'aic-grenzfaelle-festlegen',
          type: 'FILL_IN',
          title: 'Grenzfälle festlegen',
          prompt:
            'Ein Paketdienst verlangt ab 5 Kilogramm einen Zuschlag. Gewogen wird in ganzen Kilogramm. Du legst die Grenzfälle fest, bevor der Assistent den Code schreibt.',
          payload: {
            kind: 'fillIn',
            template:
              'Der schwerste Fall ohne Zuschlag sind {{blank:ohne}} Kilogramm. Der leichteste Fall mit Zuschlag sind {{blank:mit}} Kilogramm.',
            blanks: [
              {
                id: 'ohne',
                accepted: ['4', 'vier'],
                description:
                  'das höchste Gewicht in ganzen Kilogramm, das noch keinen Zuschlag kostet',
                wrongHint: 'Ab 5 Kilogramm kostet es extra. Was liegt direkt darunter?',
              },
              {
                id: 'mit',
                accepted: ['5', 'fünf', 'fuenf'],
                description:
                  'das niedrigste Gewicht in ganzen Kilogramm, das einen Zuschlag kostet',
                wrongHint: 'Ab heißt: Die Zahl selbst zählt schon dazu.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Eine Grenze testest du mit dem Fall direkt davor und dem direkt darauf.',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['test-als-abnahme'],
        },
        {
          slug: 'aic-was-beweist-der-test',
          type: 'CLASSIFICATION',
          title: 'Was beweist der Test?',
          prompt: 'Alle diese Tests sind grün. Welche beweisen etwas?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne jeden Test zu.',
            categories: [
              { id: 'belastbar', label: 'Beweist etwas' },
              { id: 'wenig', label: 'Beweist wenig' },
            ],
            items: [
              {
                id: 'abgeschrieben',
                text: 'Der erwartete Wert stammt aus der Ausgabe des Codes, den der Test prüfen soll.',
                correctCategoryId: 'wenig',
                feedback: 'Ein Fehler im Code steckt dann auch im erwarteten Wert.',
              },
              {
                id: 'preisliste',
                text: 'Die erwarteten Werte stammen aus der Preisliste, und eine Kollegin hat sie gegengelesen.',
                correctCategoryId: 'belastbar',
                feedback: 'Der Test prüft, was der Code tun soll, und nicht, was er gerade tut.',
              },
              {
                id: 'ohne-pruefung',
                text: 'Der Test ruft die Funktion auf, prüft aber kein Ergebnis.',
                correctCategoryId: 'wenig',
                feedback: 'Er zeigt nur, dass nichts abstürzt.',
              },
              {
                id: 'grenze',
                text: 'Der Test prüft die Fälle direkt vor und direkt nach einer Grenze.',
                correctCategoryId: 'belastbar',
                feedback: 'Genau dort sitzen die meisten Fehler.',
              },
              {
                id: 'angepasst',
                text: 'Ein roter Test wurde so geändert, dass er zum neuen Ergebnis passt.',
                correctCategoryId: 'wenig',
                feedback:
                  'Grün ist er jetzt. Den Fehler, den er gefunden hatte, gibt es aber noch.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Woher stammt der erwartete Wert, und hat ihn jemand unabhängig festgelegt?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['gruener-test-taeuscht', 'test-als-abnahme'],
        },
        {
          slug: 'aic-test-wird-rot',
          type: 'SINGLE_CHOICE',
          title: 'Der Test wird rot',
          prompt: 'Was tust du?',
          payload: {
            kind: 'singleChoice',
            context:
              'Ein Test erwartet, dass eine Bestellung ab 50 Euro ohne Versandkosten verschickt wird. Nach einer Änderung des Assistenten wird er rot. Der Assistent schlägt vor, im Test 60 Euro einzutragen. Die Preisliste nennt weiter 50 Euro.',
            options: [
              {
                id: 'vorschlag',
                text: 'Den Vorschlag übernehmen. Der Assistent kennt den Code am besten.',
                feedback:
                  'Dann passt der Test zum Fehler. Kunden zahlen zwischen 50 und 60 Euro Versand, obwohl sie es nicht müssten.',
              },
              {
                id: 'reparieren',
                text: 'Den Code reparieren, sodass ab 50 Euro wieder keine Versandkosten anfallen.',
                feedback:
                  'Richtig. Der Test hat seine Arbeit getan. Die Preisliste gilt, also muss der Code zu ihr passen.',
              },
              {
                id: 'loeschen',
                text: 'Den Test löschen, weil er stört.',
                feedback: 'Dann fällt der nächste Fehler an dieser Stelle niemandem mehr auf.',
              },
              {
                id: 'ausschalten',
                text: 'Den Test ausschalten, bis jemand Zeit hat.',
                feedback:
                  'Ausgeschaltete Tests bleiben oft für immer aus. Und der Fehler geht hinaus.',
              },
            ],
            correctOptionId: 'reparieren',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was hat sich geändert: die Preisliste oder der Code?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['gruener-test-taeuscht'],
        },
        {
          slug: 'aic-roter-test-am-freitag',
          type: 'SCENARIO_DECISION',
          title: 'Ein roter Test am Freitag',
          prompt: 'Was schlägst du vor?',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Freitagnachmittag in einem Softwarebüro für Onlineshops. Ein Test für die Mehrwertsteuer ist rot, und der Kunde wartet auf das Release. Der Assistent bietet an, den Test so zu ändern, dass er besteht. Niemand weiß, ob sich die Steuerregel geändert hat.',
            options: [
              {
                id: 'klaeren',
                text: 'Nachsehen, ob sich die Regel geändert hat. Wenn nicht, den Code reparieren oder das Release verschieben.',
                quality: 'optimal',
                feedback:
                  'Richtig. Hat sich die Regel geändert, ändert ihr Test und Code zusammen und nennt die Quelle. Sonst ist der Code falsch.',
              },
              {
                id: 'anpassen',
                text: 'Den Test anpassen und ausliefern. Am Montag sieht man weiter.',
                quality: 'problematic',
                feedback:
                  'Vielleicht rechnet der Shop jetzt falsche Steuern ab. Das fällt dann erst bei Kunden oder in der Buchhaltung auf.',
              },
              {
                id: 'verschieben',
                text: 'Das Release verschieben, ohne nach der Ursache zu sehen.',
                quality: 'acceptable',
                feedback:
                  'So geht nichts Falsches hinaus. Aber am Montag fehlt die Antwort auf die eigentliche Frage, und der Kunde wartet länger als nötig.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Frage entscheidet, ob der Test oder der Code falsch ist?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['gruener-test-taeuscht', 'test-als-abnahme'],
        },
      ],
    },
    {
      slug: 'kleine-schritte-im-repository',
      title: 'Kleine Schritte im Repository',
      learningObjectives: [
        'Du kannst die Arbeit mit einem Assistenten in Commits und Pull Requests schneiden, die sich gründlich durchsehen lassen.',
        'Du kannst begründen, warum du für eingereichten KI-Code genauso verantwortlich bist wie für eigenen.',
      ],
      everydayProblem:
        'Sami hat einen Tag lang mit dem Assistenten an einem Ticketshop gearbeitet. Am Abend reicht er einen Pull Request mit 3.000 Zeilen ein. Die Kollegin genehmigt ihn nach 20 Minuten. Zwei Tage später rechnet der Shop Rabatte doppelt, und niemand weiß, welche Zeile schuld ist.',
      mentalModel:
        'Ein Assistent schreibt in einer Stunde mehr Code, als jemand an einem Tag gründlich lesen kann. Deshalb bestimmt die Durchsicht das Tempo und nicht das Schreiben. Schneide die Arbeit in Schritte, die jeweils eine Sache tun und für sich geprüft sind. Jeder Schritt wird ein Commit, wenige davon ein kleiner Pull Request. So lässt sich jede Zeile lesen und jeder Schritt zurücknehmen. Und wer einreicht, verantwortet den Code, egal wer ihn geschrieben hat.',
      workedExample: {
        summary: 'Sami teilt die Arbeit am nächsten Tag anders auf.',
        annotations: [
          {
            step: 1,
            text: 'Planen: Er schreibt drei Schritte auf. Gutscheine speichern, Gutscheine einlösen, Gutscheine in der Übersicht zeigen.',
          },
          {
            step: 2,
            text: 'Erster Schritt: Der Assistent baut nur das Speichern. Sami liest jede Zeile, ergänzt zwei Tests und committet.',
          },
          {
            step: 3,
            text: 'Commit-Nachricht: „Gutscheine speichern, mit Tests für leere und doppelte Codes.“ Wer den Verlauf liest, versteht den Schritt.',
          },
          {
            step: 4,
            text: 'Pull Request: Nach zwei Schritten öffnet er einen Pull Request mit 180 Zeilen. In der Beschreibung steht, wobei der Assistent geholfen hat.',
          },
          {
            step: 5,
            text: 'Durchsicht: Die Kollegin findet eine Stelle, an der sich ein Gutschein zweimal einlösen lässt. Sami behebt sie im selben Pull Request.',
          },
        ],
        outcome:
          'Drei kleine Pull Requests statt eines großen. Jede Durchsicht dauert eine halbe Stunde. Als später doch ein Fehler auftaucht, nimmt das Team genau einen Commit zurück.',
      },
      reflectionPrompts: [
        'Wie groß war dein letzter Pull Request, und hätte ihn jemand in einer Sitzung gründlich lesen können?',
        'Was würdest du antworten, wenn dich jemand nach einer Zeile fragt, die der Assistent geschrieben hat?',
      ],
      commonMistakes: [
        {
          mistake: 'Alles, was an einem Tag entstanden ist, in einen Pull Request packen.',
          why: 'Bei Tausenden Zeilen liest niemand mehr jede Stelle. Die Durchsicht wird zur Formsache.',
          fix: 'Nach jedem geprüften Schritt committen und kleine Pull Requests öffnen.',
        },
        {
          mistake: 'Bei Fragen sagen: Das hat die KI geschrieben.',
          why: 'Die Verantwortung bleibt bei der Person, die einreicht. Der Assistent beantwortet in der Durchsicht keine Fragen.',
          fix: 'Nur einreichen, was du erklären kannst, und Fragen selbst beantworten.',
        },
        {
          mistake: 'Verschweigen, wobei KI geholfen hat.',
          why: 'Dann weiß die Durchsicht nicht, wo sie genauer hinsehen sollte, etwa bei Funktionen, die es vielleicht nicht gibt.',
          fix: 'In der Beschreibung kurz vermerken, wobei der Assistent geholfen hat, wenn euer Team das so regelt.',
        },
      ],
      estimatedMinutes: 10,
      primaryConceptSlugs: ['kleine-ki-schritte', 'verantwortung-fuer-ki-code'],
      supportingConceptSlugs: ['aenderungen-zuruecknehmen'],
      prerequisiteConceptSlugs: ['commit', 'pull-request', 'code-review'],
      exercises: [
        {
          slug: 'aic-schritt-fuer-schritt',
          type: 'ORDERING',
          title: 'Ein Schritt mit dem Assistenten',
          prompt: 'In welcher Reihenfolge kommt ein Schritt vom Plan bis in den Pull Request?',
          payload: {
            kind: 'ordering',
            instruction: 'Bring die fünf Schritte in die richtige Reihenfolge.',
            items: [
              { id: 'committen', text: 'Den Schritt mit einer klaren Nachricht committen.' },
              { id: 'planen', text: 'Einen kleinen Schritt planen, der eine Sache tut.' },
              {
                id: 'pr',
                text: 'Einen kleinen Pull Request öffnen und vermerken, wobei KI geholfen hat.',
              },
              { id: 'bauen', text: 'Den Assistenten genau diesen Schritt bauen lassen.' },
              { id: 'lesen', text: 'Jede Zeile lesen und die Tests laufen lassen.' },
            ],
            correctOrder: ['planen', 'bauen', 'lesen', 'committen', 'pr'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was muss passiert sein, bevor etwas in einen Commit darf?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['kleine-ki-schritte'],
        },
        {
          slug: 'aic-pr-beschreibung',
          type: 'MULTIPLE_CHOICE',
          title: 'Was steht in der Beschreibung?',
          prompt:
            'Was gehört in die Beschreibung eines Pull Requests, bei dem der Assistent geholfen hat?',
          payload: {
            kind: 'multipleChoice',
            options: [
              {
                id: 'gespraech',
                text: 'Der vollständige Verlauf des Gesprächs mit dem Assistenten',
                feedback:
                  'Das liest niemand. Wichtig ist, was sich geändert hat und wo die Durchsicht genau hinsehen soll.',
              },
              {
                id: 'was',
                text: 'Was der Schritt ändert und warum',
                feedback: 'Richtig. Damit beginnt jede gute Durchsicht.',
              },
              {
                id: 'abgeben',
                text: 'Der Hinweis, dass für KI-Code niemand verantwortlich ist',
                feedback: 'Doch: die Person, die einreicht. Daran ändert der Hinweis nichts.',
              },
              {
                id: 'ki',
                text: 'Wobei der Assistent geholfen hat, wenn euer Team das so regelt',
                feedback: 'Richtig. So weiß die Durchsicht, worauf sie besonders achten soll.',
              },
              {
                id: 'getestet',
                text: 'Wie die Änderung getestet wurde',
                feedback: 'Richtig. Dann muss niemand raten, welche Fälle schon geprüft sind.',
              },
            ],
            correctOptionIds: ['was', 'ki', 'getestet'],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Was hilft der Person, die den Pull Request durchsieht?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['verantwortung-fuer-ki-code', 'kleine-ki-schritte'],
        },
        {
          slug: 'aic-frage-in-der-durchsicht',
          type: 'SINGLE_CHOICE',
          title: 'Eine Frage in der Durchsicht',
          prompt: 'Was antwortest du?',
          payload: {
            kind: 'singleChoice',
            context:
              'In der Durchsicht fragt eine Kollegin, warum eine Schleife bei 1 statt bei 0 beginnt. Die Zeile stammt vom Assistenten, und du hast sie nicht genau angesehen.',
            options: [
              {
                id: 'klaeren',
                text: 'Ich sehe nach und erkläre es. Ist es ein Fehler, korrigiere ich ihn und ergänze einen Test.',
                feedback:
                  'Richtig. Du hast eingereicht, also antwortest du. Und die Frage hat vielleicht gerade einen Fehler gefunden.',
              },
              {
                id: 'assistent',
                text: 'Das hat der Assistent so gemacht. Frag am besten ihn.',
                feedback:
                  'Der Assistent steht nicht für den Code ein. Die Verantwortung liegt bei dir.',
              },
              {
                id: 'entfernen',
                text: 'Ich nehme die Zeile raus und schaue, ob es trotzdem läuft.',
                feedback: 'Dann weiß niemand, ob die Zeile richtig war oder ob jetzt etwas fehlt.',
              },
            ],
            correctOptionId: 'klaeren',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer hat den Pull Request eingereicht?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 4,
          conceptSlugs: ['verantwortung-fuer-ki-code'],
        },
        {
          slug: 'aic-2200-zeilen-am-freitag',
          type: 'TRANSFER',
          title: '2.200 Zeilen am Freitag',
          prompt: 'Was tust du?',
          transferContext:
            'Dieselbe Frage nach Größe und Verantwortung, jetzt aus Sicht der Person, die durchsieht.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Ein Team von fünf Leuten baut eine App für Tierarztpraxen. Ein Kollege reicht freitags um 17 Uhr einen Pull Request mit 2.200 Zeilen ein. Er schreibt dazu: „Hat der Assistent gemacht, die Tests sind grün.“ Am Montag soll ausgeliefert werden.',
            options: [
              {
                id: 'genehmigen',
                text: 'Genehmigen. Die Tests sind grün, und der Assistent arbeitet zuverlässig.',
                quality: 'problematic',
                feedback:
                  'Ob die Tests das Wichtige prüfen, weiß niemand. Und gelesen hat die Zeilen bisher auch niemand.',
              },
              {
                id: 'teilen',
                text: 'Ihn bitten, den Pull Request in kleine Schritte zu teilen, die er selbst erklären kann.',
                quality: 'optimal',
                feedback:
                  'Richtig. Dann lässt sich jeder Schritt gründlich lesen, und der Kollege kann für seinen Code einstehen.',
              },
              {
                id: 'wochenende',
                text: 'Am Wochenende alle 2.200 Zeilen allein durchsehen.',
                quality: 'acceptable',
                feedback:
                  'Gründlich wäre das, aber kaum zu schaffen. Und die Verantwortung für den Code bleibt beim Kollegen.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Wer muss die Zeilen erklären können, bevor du sie liest?',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 5,
          conceptSlugs: ['kleine-ki-schritte', 'verantwortung-fuer-ki-code'],
        },
      ],
    },
    {
      slug: 'geheimnisse-und-nutzen',
      title: 'Geheimnisse schützen und den Nutzen messen',
      learningObjectives: [
        'Du kannst deine Arbeit so einrichten, dass Zugangsschlüssel und Kundendaten nicht beim Assistenten landen.',
        'Du kannst mit Kennzahlen prüfen, ob ein Assistent eurem Team wirklich hilft.',
      ],
      everydayProblem:
        'Ein Softwarebüro nutzt seit drei Monaten einen Assistenten. In der Teamrunde sagen alle: viel schneller. Am selben Tag findet ein Prüfprogramm einen echten Zugangsschlüssel in einem Commit. Der Assistent hatte ihn aus einer Datei im Projekt übernommen.',
      mentalModel:
        'Ein Assistent liest, was in seinem Kontext liegt, und kann es in Vorschläge übernehmen. Leg Zugangsschlüssel und Kundendaten deshalb außerhalb dessen, was er sieht, etwa in Umgebungsvariablen. Ein Programm sucht vor jedem Commit nach Schlüsseln. Firmencode gehört nur in freigegebene Werkzeuge. Beim Nutzen gilt: Das Gefühl, schneller zu sein, ist kein Messwert. Miss vorher und nachher, zum Beispiel die Dauer bis zur Freigabe, Fehler nach dem Release und die Zeit für Durchsichten.',
      workedExample: {
        summary: 'Das Softwarebüro räumt auf und misst nach.',
        annotations: [
          {
            step: 1,
            text: 'Schlüssel sperren: Der gefundene Schlüssel wird beim Dienst sofort gesperrt und durch einen neuen ersetzt. Nur aus dem Verlauf löschen reicht nicht, denn es kann schon Kopien geben.',
          },
          {
            step: 2,
            text: 'Trennen: Schlüssel liegen jetzt in Umgebungsvariablen. Den Ordner mit der Konfiguration schließt das Team für den Assistenten aus.',
          },
          {
            step: 3,
            text: 'Prüfen: Vor jedem Commit sucht ein Programm nach Schlüsseln. In der ersten Woche findet es zwei weitere.',
          },
          {
            step: 4,
            text: 'Ausgangswert suchen: Für die Zeit vor dem Assistenten gibt es Zahlen aus dem Ticketsystem. Bis zur Freigabe dauerte ein Ticket im Schnitt sechs Tage.',
          },
          {
            step: 5,
            text: 'Nachher messen: Jetzt sind es fünf Tage. Nach dem Release tauchen aber elf statt sieben Fehler im Monat auf, und Durchsichten dauern länger.',
          },
          {
            step: 6,
            text: 'Nachsteuern: Das Team beschließt kleinere Pull Requests und Tests vor dem Code. Nach zwei Monaten misst es erneut.',
          },
        ],
        outcome:
          'Nach zwei Monaten dauert ein Ticket fünf Tage, und es sind wieder sieben Fehler im Monat. Jetzt kann das Softwarebüro zeigen, was der Assistent bringt, statt es nur zu glauben.',
      },
      reflectionPrompts: [
        'Wo liegen in deinem Projekt Schlüssel oder Passwörter, die ein Assistent lesen könnte?',
        'Welche Zahl würde dir zeigen, ob ein Assistent deinem Team wirklich hilft?',
      ],
      commonMistakes: [
        {
          mistake: 'Schlüssel in Dateien im Projekt aufbewahren.',
          why: 'Ein Assistent liest sie mit und kann sie in Vorschläge oder Beispiele übernehmen.',
          fix: 'Schlüssel in Umgebungsvariablen außerhalb des Projekts halten und vor jedem Commit danach suchen lassen.',
        },
        {
          mistake: 'Einen veröffentlichten Schlüssel nur aus dem Verlauf löschen.',
          why: 'Wer ihn schon kopiert hat, kann ihn weiter nutzen.',
          fix: 'Den Schlüssel sofort sperren und durch einen neuen ersetzen.',
        },
        {
          mistake: 'Den Nutzen an geschriebenen Zeilen oder an der Stimmung messen.',
          why: 'Mehr Zeilen bedeuten nicht mehr Nutzen, und das Gefühl täuscht oft.',
          fix: 'Vorher und nachher dieselben Kennzahlen messen: Dauer, Fehler, Zeit für Durchsichten.',
        },
      ],
      estimatedMinutes: 12,
      primaryConceptSlugs: ['geheimnisse-draussen', 'nutzen-messen'],
      supportingConceptSlugs: ['ausgangswert'],
      prerequisiteConceptSlugs: ['umgebungsvariablen', 'vertrauliche-eingaben', 'ausgangswert'],
      exercises: [
        {
          slug: 'aic-was-darf-hinein',
          type: 'CLASSIFICATION',
          title: 'Was darf hinein?',
          prompt:
            'Dein Team nutzt einen freigegebenen Assistenten. Was darf er sehen, und was bleibt draußen?',
          payload: {
            kind: 'classification',
            instruction: 'Ordne alles zu.',
            categories: [
              { id: 'darf', label: 'Darf der Assistent sehen' },
              { id: 'draussen', label: 'Bleibt draußen' },
            ],
            items: [
              {
                id: 'datei',
                text: 'Die Datei, in der der Fehler steckt',
                correctCategoryId: 'darf',
                feedback: 'Ohne sie kann der Assistent nicht helfen.',
              },
              {
                id: 'schluessel',
                text: 'Der Zugangsschlüssel für den Zahlungsdienst',
                correctCategoryId: 'draussen',
                feedback: 'Schlüssel gehören in Umgebungsvariablen außerhalb dessen, was er liest.',
              },
              {
                id: 'beispiel',
                text: 'Eine Fehlermeldung mit erfundenen Beispieldaten',
                correctCategoryId: 'darf',
                feedback: 'Erfundene Daten zeigen den Fehler genauso gut.',
              },
              {
                id: 'export',
                text: 'Eine Exportdatei mit echten Adressen von Kunden',
                correctCategoryId: 'draussen',
                feedback: 'Echte Kundendaten braucht der Assistent für eine Code-Änderung nicht.',
              },
              {
                id: 'versionen',
                text: 'Die Liste der Pakete mit ihren Versionen',
                correctCategoryId: 'darf',
                feedback: 'Damit schlägt der Assistent nur vor, was es in eurer Version gibt.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Braucht der Assistent das für die Änderung, oder würde es nur Schaden anrichten, wenn es herauskommt?',
            },
          ],
          difficulty: 1,
          scaffoldLevel: 2,
          conceptSlugs: ['geheimnisse-draussen'],
        },
        {
          slug: 'aic-vorher-nachher',
          type: 'FILL_IN',
          title: 'Vorher und nachher',
          prompt:
            'Ein Team misst vor dem Start eines Assistenten und drei Monate danach. Bis zur Freigabe dauerte eine Änderung vorher 6 Tage, jetzt 5. Fehler nach dem Release gab es vorher 8 im Monat, jetzt 12.',
          payload: {
            kind: 'fillIn',
            template:
              'Die Dauer bis zur Freigabe ist um {{blank:dauer}} Tag gesunken. Die Fehler nach dem Release sind um {{blank:fehler}} Prozent gestiegen.',
            blanks: [
              {
                id: 'dauer',
                accepted: ['1', 'einen', 'ein', 'eins'],
                description: 'der Unterschied zwischen 6 und 5 Tagen',
                wrongHint: 'Zieh die neue Dauer von der alten ab.',
              },
              {
                id: 'fehler',
                accepted: ['50', 'fünfzig', 'fuenfzig'],
                description: 'der Anstieg von 8 auf 12 Fehler, in Prozent von 8',
                wrongHint: 'Es sind 4 Fehler mehr. Wie viel Prozent von 8 sind 4?',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Rechne erst den Unterschied aus und teile ihn dann durch den Wert von vorher.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 3,
          conceptSlugs: ['nutzen-messen'],
        },
        {
          slug: 'aic-gefuehlt-schneller',
          type: 'SINGLE_CHOICE',
          title: 'Gefühlt schneller',
          prompt: 'Was folgt daraus für euer Team?',
          payload: {
            kind: 'singleChoice',
            context:
              'In einer Studie von 2025 lösten 16 erfahrene Entwickler:innen echte Aufgaben in großen Projekten, die sie gut kannten, mal mit KI und mal ohne. Vorher erwarteten sie, mit KI 24 Prozent weniger Zeit zu brauchen. Hinterher schätzten sie 20 Prozent weniger. Gemessen brauchten sie mit KI 19 Prozent länger.',
            options: [
              {
                id: 'verzichten',
                text: 'KI macht beim Programmieren langsamer. Wir verzichten darauf.',
                feedback:
                  'Das gibt die Studie nicht her. Sie ist klein, betrifft bestimmte Werkzeuge und Aufgaben, und neuere Werkzeuge können anders abschneiden.',
              },
              {
                id: 'erfahren',
                text: 'Die Studie zählt nicht, weil die Leute sehr erfahren waren.',
                feedback:
                  'Gerade erfahrene Leute haben sich deutlich verschätzt. Das spricht dafür, auch bei euch zu messen.',
              },
              {
                id: 'fragen',
                text: 'Wir fragen das Team einfach öfter, wie schnell es sich anfühlt.',
                feedback: 'Genau dieses Gefühl lag in der Studie weit neben der Messung.',
              },
              {
                id: 'messen',
                text: 'Das eigene Gefühl reicht nicht. Wir messen vorher und nachher, statt zu schätzen.',
                feedback:
                  'Richtig. Die Studie sagt wenig über euer Team, aber viel darüber, wie sehr ein Gefühl täuschen kann.',
              },
            ],
            correctOptionId: 'messen',
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Vergleiche, was die Leute geschätzt haben, mit dem, was gemessen wurde.',
            },
          ],
          difficulty: 2,
          scaffoldLevel: 4,
          conceptSlugs: ['nutzen-messen'],
        },
        {
          slug: 'aic-assistent-fuer-alle',
          type: 'TRANSFER',
          title: 'Ein Assistent für alle',
          prompt: 'Was schlägst du vor?',
          transferContext: 'Dieselbe Messung, jetzt für eine ganze Firma.',
          payload: {
            kind: 'scenarioDecision',
            scenario:
              'Eine Versicherung will allen 300 Entwickler:innen einen Assistenten geben. Die IT-Leitung fragt dich, wie ihr in sechs Monaten zeigt, ob es sich gelohnt hat. Gleichzeitig will sie wissen, wie Kundendaten geschützt bleiben.',
            options: [
              {
                id: 'zeilen',
                text: 'Zählen, wie viele Zeilen der Assistent schreibt. Den Rest regelt jedes Team selbst.',
                quality: 'problematic',
                feedback:
                  'Mehr Zeilen heißen nicht mehr Nutzen. Und ohne gemeinsame Regel landen Kundendaten früher oder später im Kontext.',
              },
              {
                id: 'zufrieden',
                text: 'Nach sechs Monaten alle fragen, ob sie zufrieden sind, und Kundendaten per Rundmail verbieten.',
                quality: 'acceptable',
                feedback:
                  'Die Meinung des Teams gehört dazu, und eine Regel ist ein Anfang. Allein reicht beides nicht, denn Gefühl und Messung können weit auseinanderliegen.',
              },
              {
                id: 'messen',
                text: 'Jetzt Dauer, Fehler und Zeit für Durchsichten messen und in sechs Monaten wieder. Schlüssel und Kundendaten technisch aus dem Kontext halten.',
                quality: 'optimal',
                feedback:
                  'Richtig. So gibt es einen Ausgangswert für den Vergleich, und der Schutz hängt nicht davon ab, dass sich alle an eine Mail erinnern.',
              },
            ],
          },
          hints: [
            {
              level: 1,
              kind: 'impulse',
              text: 'Welche Zahlen brauchst du heute, damit du in sechs Monaten vergleichen kannst?',
            },
          ],
          difficulty: 3,
          scaffoldLevel: 5,
          conceptSlugs: ['nutzen-messen', 'geheimnisse-draussen'],
        },
      ],
    },
  ],
};
