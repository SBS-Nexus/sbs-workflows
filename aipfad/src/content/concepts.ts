import type { ConceptDraft } from '@/domain/content/schema';

/**
 * Konzeptgraph für den Kurs "AI-Grundlagen".
 *
 * Die Reihenfolge folgt bewusst der didaktischen Abfolge der vier Module
 * (Orientierung -> Technischer Arbeitsplatz -> LLM-Grundlagen ->
 * Prompting-Grundlagen). `difficulty` beschreibt die fachliche Einstiegshürde
 * (1 = ohne Vorwissen zugänglich, 5 = braucht mehrere gefestigte Vorläufer).
 */
export const concepts: ConceptDraft[] = [
  // --- Modul 1: Orientierung ------------------------------------------------
  {
    slug: 'aipfad-lernprinzip',
    name: 'AIPfad-Lernprinzip',
    description:
      'Das Grundprinzip von AIPfad: weniger Inhalt gleichzeitig, dafür tatsächliches Verständnis. Ein geführter Pfad schlägt jeweils einen nächsten Schritt vor, eine Bibliothek bleibt zum gezielten Nachschlagen verfügbar. Es gibt keine Streaks oder künstlichen Druckmittel.',
    difficulty: 1,
    prerequisiteSlugs: [],
  },
  {
    slug: 'ki-faehigkeiten-und-grenzen',
    name: 'Fähigkeiten und Grenzen heutiger KI',
    description:
      'Aktuelle KI-Sprachmodelle sind bei Textentwürfen, Übersetzung und Zusammenfassung stark, aber unzuverlässig bei exaktem Zählen, aktuellen Fakten und der Einschätzung der eigenen Unsicherheit. Sie erzeugen Sprache statistisch, ohne echtes Verständnis im menschlichen Sinn.',
    difficulty: 1,
    prerequisiteSlugs: [],
  },
  {
    slug: 'kompetenzstufen',
    name: 'Kompetenzstufen statt Prozentzahlen',
    description:
      'AIPfad zeigt Fortschritt als wenige, grobe Kompetenzbanden statt als genaue Prozentzahl, und verzichtet auf Streak-Verlust bei Pausen. Das verhindert falsche Präzision und unnötigen Druck, ohne den tatsächlichen Lernstand zu verschleiern.',
    difficulty: 1,
    prerequisiteSlugs: ['aipfad-lernprinzip'],
  },

  // --- Modul 2: Technischer Arbeitsplatz ------------------------------------
  {
    slug: 'pfad-und-pfadtrennzeichen',
    name: 'Pfad, Ordner und Dateiendung',
    description:
      'Ein Pfad beschreibt den Weg zu einer Datei durch verschachtelte Ordner. Absolute Pfade beginnen an der Wurzel des Dateisystems, relative Pfade gelten nur ausgehend vom aktuellen Arbeitsverzeichnis. Die Dateiendung benennt das erwartete Format.',
    difficulty: 1,
    prerequisiteSlugs: [],
  },
  {
    slug: 'terminal-grundbegriffe',
    name: 'Terminal-Grundbegriffe',
    description:
      'Im Terminal besteht eine Eingabe aus einem Befehl und optionalen Argumenten. Das Arbeitsverzeichnis legt fest, wo relative Pfade und Befehle wie ls oder cd greifen. Jeder Befehl wirkt zuerst genau dort, wo du gerade "stehst".',
    difficulty: 2,
    prerequisiteSlugs: ['pfad-und-pfadtrennzeichen'],
  },
  {
    slug: 'umgebungsvariablen',
    name: 'Umgebungsvariablen und .gitignore',
    description:
      'Eine .env-Datei speichert geheime Werte wie Zugangsschlüssel lokal außerhalb des Quellcodes. Die .gitignore-Datei listet Dateien, die Git niemals in die Versionsgeschichte aufnehmen soll – so bleiben Geheimnisse aus dem Repository heraus.',
    difficulty: 2,
    prerequisiteSlugs: ['terminal-grundbegriffe'],
  },

  // --- Modul 3: LLM-Grundlagen -----------------------------------------------
  {
    slug: 'token',
    name: 'Token',
    description:
      'Die kleinste Texteinheit, mit der ein Sprachmodell rechnet – oft ein Wortteil, kein ganzer Buchstabe und kein ganzes Wort. Modelle "sehen" Text als Folge von Tokens, nicht als Folge einzelner Zeichen.',
    difficulty: 1,
    prerequisiteSlugs: [],
  },
  {
    slug: 'tokenisierung',
    name: 'Tokenisierung',
    description:
      'Der Vorgang, der Text in Tokens zerlegt, bevor ein Sprachmodell ihn verarbeitet. Häufige Wörter werden oft zu einem Token, seltene oder lange Wörter in mehrere Teilstücke zerlegt.',
    difficulty: 2,
    prerequisiteSlugs: ['token'],
  },
  {
    slug: 'embedding',
    name: 'Embedding',
    description:
      'Die Abbildung eines Tokens auf eine lange Liste von Zahlen (einen Vektor), die seine Position in einem Bedeutungsraum beschreibt. Bedeutungsähnliche Tokens liegen dort nah beieinander, unabhängig von ihrer Schreibweise.',
    difficulty: 2,
    prerequisiteSlugs: ['tokenisierung'],
  },
  {
    slug: 'transformer-aufmerksamkeit',
    name: 'Transformer-Aufmerksamkeit (Attention)',
    description:
      'Der Mechanismus, mit dem ein Transformer-Modell für jedes Token berechnet, wie relevant jedes andere Token im Kontext für seine Interpretation ist. Diese gelernte Gewichtung entscheidet, welche früheren Wörter bei der nächsten Vorhersage stärker einfließen.',
    difficulty: 3,
    prerequisiteSlugs: ['embedding'],
  },
  {
    slug: 'training-vs-inferenz',
    name: 'Training vs. Inferenz',
    description:
      'Training passt die Modellgewichte einmalig anhand riesiger Textmengen an und ist extrem rechenintensiv. Inferenz nutzt die danach eingefrorenen Gewichte, um bei jeder einzelnen Nachricht schnell eine Antwort zu berechnen, ohne dabei dauerhaft etwas Neues zu lernen.',
    difficulty: 2,
    prerequisiteSlugs: ['transformer-aufmerksamkeit'],
  },
  {
    slug: 'context-window',
    name: 'Context Window',
    description:
      'Das Kontextfenster (Context Window) ist die begrenzte Menge an Tokens, die ein Modell in einem Gespräch gleichzeitig "sehen" kann. Wird das Limit erreicht, fallen ältere Inhalte heraus oder werden gekürzt und sind für das Modell nicht mehr sichtbar.',
    difficulty: 2,
    prerequisiteSlugs: ['training-vs-inferenz'],
  },
  {
    slug: 'nachrichtenrollen',
    name: 'Nachrichtenrollen (System, User, Assistant)',
    description:
      'Nachrichten in einem Chat-Verlauf tragen eine Rolle: System (Regeln des Betreibers), User (Eingaben der Nutzerin oder des Nutzers) und Assistant (bisherige Antworten des Modells). Alle Rollen zusammen füllen dasselbe Context Window.',
    difficulty: 1,
    prerequisiteSlugs: ['context-window'],
  },
  {
    slug: 'halluzination',
    name: 'Halluzination',
    description:
      'Sicher klingende, aber erfundene oder falsche Aussagen eines Sprachmodells. Sie entstehen strukturell, weil das Modell das plausibelste nächste Token vorhersagt, ohne eingebauten Abgleich mit einer verlässlichen Wissensquelle.',
    difficulty: 3,
    prerequisiteSlugs: ['training-vs-inferenz', 'ki-faehigkeiten-und-grenzen'],
  },

  // --- Modul 4: Prompting-Grundlagen ------------------------------------------
  {
    slug: 'prompt-ziel-und-kontext',
    name: 'Prompt-Ziel und Kontext',
    description:
      'Ein wirksamer Prompt benennt explizit das gewünschte Ziel (wofür wird die Antwort gebraucht) und liefert den nötigen Hintergrund (Kontext), damit das Modell nicht raten muss, was gemeint ist.',
    difficulty: 1,
    prerequisiteSlugs: ['nachrichtenrollen'],
  },
  {
    slug: 'prompt-constraints-und-beispiele',
    name: 'Prompt-Constraints und Beispiele',
    description:
      'Einschränkungen (Länge, Tonfall, Ausschlüsse, Format) und Beispiele engen den Ergebnisraum eines Prompts gezielt ein und erhöhen die Trefferwahrscheinlichkeit der Antwort deutlich.',
    difficulty: 2,
    prerequisiteSlugs: ['prompt-ziel-und-kontext'],
  },
  {
    slug: 'prompt-iteration',
    name: 'Zerlegung und Iteration',
    description:
      'Große, vage Aufträge lassen sich in kleinere, prüfbare Teilschritte zerlegen. Ein unbefriedigendes Zwischenergebnis wird gezielt nachgebessert statt komplett neu formuliert.',
    difficulty: 2,
    prerequisiteSlugs: ['prompt-constraints-und-beispiele'],
  },

  // --- Modul 5/6: Git & GitHub (Ausbaustufe 2) ------------------------------
  {
    slug: 'versionsverwaltung',
    name: 'Versionsverwaltung',
    description:
      'Ein System, das jeden Bearbeitungsstand festhält und jederzeit wieder abrufbar macht. Es beantwortet drei Fragen, die Dateikopien mit Namen wie "final_v3_wirklich_final" nie zuverlässig beantworten: Was hat sich geändert, wann, und warum. Erst dadurch wird gemeinsames Arbeiten am selben Stand möglich.',
    difficulty: 1,
    prerequisiteSlugs: ['terminal-grundbegriffe'],
  },
  {
    slug: 'git-repository',
    name: 'Repository',
    description:
      'Ein Ordner, in dem Git den vollständigen Verlauf mitführt — technisch im versteckten Unterordner .git. Erst dadurch wird ein gewöhnlicher Ordner zu einem Projekt mit Gedächtnis. Jede Kopie eines Repositories enthält den ganzen Verlauf, nicht nur den aktuellen Stand.',
    difficulty: 1,
    prerequisiteSlugs: ['versionsverwaltung', 'pfad-und-pfadtrennzeichen'],
  },
  {
    slug: 'arbeitsverzeichnis',
    name: 'Arbeitsverzeichnis',
    description:
      'Die Dateien, die du gerade siehst und bearbeitest. Was hier steht, ist zunächst nur auf deiner Festplatte — Git weiß erst davon, wenn du es ausdrücklich weitergibst. Änderungen hier sind nicht durch Git gesichert.',
    difficulty: 1,
    prerequisiteSlugs: ['git-repository'],
  },
  {
    slug: 'staging-area',
    name: 'Staging Area',
    description:
      'Der Zwischenbereich zwischen Arbeitsverzeichnis und Repository. Hier stellst du zusammen, was in den nächsten Commit soll — und nur das kommt mit. Die Staging Area ist der Grund, warum sich aus vielen gemischten Änderungen mehrere saubere Commits bauen lassen.',
    difficulty: 2,
    prerequisiteSlugs: ['arbeitsverzeichnis'],
  },
  {
    slug: 'commit',
    name: 'Commit',
    description:
      'Ein festgehaltener Stand mit Zeitpunkt, Urheberin und Begründung. Ein Commit ist keine Datei-Version, sondern eine Momentaufnahme des gesamten vorgemerkten Standes. Er ist unveränderlich: Spätere Korrekturen entstehen als neue Commits.',
    difficulty: 2,
    prerequisiteSlugs: ['staging-area'],
  },
  {
    slug: 'commit-verlauf',
    name: 'Commit-Verlauf',
    description:
      'Die Kette der Commits, jeder mit Verweis auf seinen Vorgänger. Aus dieser Kette ergibt sich, wie ein Stand entstanden ist. Weil jeder Commit auf seine Eltern zeigt, ist der Verlauf ein Graph — keine bloße Liste.',
    difficulty: 2,
    prerequisiteSlugs: ['commit'],
  },
  {
    slug: 'diff',
    name: 'Diff',
    description:
      'Die zeilenweise Gegenüberstellung zweier Stände: Was kam hinzu, was fiel weg. Ein Diff beantwortet die Frage "was genau ändert sich hier" — die zentrale Frage jeder Durchsicht. Welche zwei Stände verglichen werden, hängt vom Befehl ab.',
    difficulty: 2,
    prerequisiteSlugs: ['commit-verlauf'],
  },
  {
    slug: 'branch',
    name: 'Branch',
    description:
      'Ein beweglicher Zeiger auf einen Commit — keine Kopie und kein Ordner. Deshalb kostet das Anlegen praktisch nichts. Ein neuer Commit verschiebt den Zeiger des aktuellen Branches; alle anderen bleiben, wo sie sind.',
    difficulty: 3,
    prerequisiteSlugs: ['commit-verlauf'],
  },
  {
    slug: 'merge',
    name: 'Merge',
    description:
      'Das Zusammenführen zweier Entwicklungslinien. Liegt der eigene Stand vollständig in der Vorgeschichte des anderen, wandert nur der Zeiger weiter. Sind beide Linien auseinandergelaufen, entsteht ein Commit mit zwei Eltern, der beide Wege zusammenhält.',
    difficulty: 3,
    prerequisiteSlugs: ['branch'],
  },
  {
    slug: 'merge-konflikt',
    name: 'Merge-Konflikt',
    description:
      'Entsteht, wenn beide Seiten dieselbe Stelle unterschiedlich geändert haben. Kein Fehler und kein Schaden: Git markiert die Stelle und überlässt die Entscheidung dem Menschen, weil nur er weiß, was gemeint war. Die Marker müssen vor dem Abschluss entfernt werden.',
    difficulty: 3,
    prerequisiteSlugs: ['merge'],
  },
  {
    slug: 'remote-repository',
    name: 'Remote-Repository',
    description:
      'Ein Repository, das woanders liegt — meist auf einem Server, damit mehrere darauf zugreifen können. "origin" ist dabei nur der übliche Name für das Remote, aus dem geklont wurde, kein feststehender Begriff. Dein lokales Repository bleibt vollständig eigenständig.',
    difficulty: 3,
    prerequisiteSlugs: ['git-repository'],
  },
  {
    slug: 'fetch-und-pull',
    name: 'Fetch und Pull',
    description:
      'Fetch holt den entfernten Stand herunter und lässt deine Arbeit unangetastet — du kannst danach in Ruhe ansehen, was sich getan hat. Pull holt UND baut sofort in deinen aktuellen Branch ein. Der Unterschied entscheidet, ob du überrascht wirst oder nicht.',
    difficulty: 3,
    prerequisiteSlugs: ['remote-repository', 'merge'],
  },
  {
    slug: 'github-plattform',
    name: 'GitHub als Plattform',
    description:
      'GitHub ist nicht Git. Git ist das Versionsverwaltungssystem auf deinem Rechner; GitHub ist ein Dienst, der Repositories hostet und darum herum Zusammenarbeit organisiert: Issues, Pull Requests, Durchsichten, automatische Prüfungen, Rechte. Git funktioniert vollständig ohne GitHub.',
    difficulty: 2,
    prerequisiteSlugs: ['remote-repository'],
  },
  {
    slug: 'pull-request',
    name: 'Pull Request',
    description:
      'Der Vorschlag, einen Branch in einen anderen zu übernehmen — samt Ort für Diskussion, Durchsicht und automatische Prüfungen. Ein Pull Request ist ein Konzept der Plattform, nicht von Git selbst. Er macht aus einem Merge eine nachvollziehbare, gemeinsame Entscheidung.',
    difficulty: 3,
    prerequisiteSlugs: ['github-plattform', 'branch'],
  },
  {
    slug: 'code-review',
    name: 'Code Review',
    description:
      'Die Durchsicht vorgeschlagener Änderungen durch andere, bevor sie übernommen werden. Ziel ist nicht Kontrolle, sondern geteiltes Wissen und frühes Entdecken von Problemen. Anmerkungen beziehen sich auf konkrete Zeilen des Diffs.',
    difficulty: 3,
    prerequisiteSlugs: ['pull-request', 'diff'],
  },
  {
    slug: 'continuous-integration',
    name: 'Automatische Prüfungen (CI)',
    description:
      'Prüfläufe, die bei jeder vorgeschlagenen Änderung automatisch starten: übersetzen, testen, Regeln prüfen. Sie beantworten die Frage "funktioniert das überhaupt", bevor ein Mensch Zeit investiert. Eine rote Prüfung ist eine Information, kein Urteil.',
    difficulty: 3,
    prerequisiteSlugs: ['pull-request'],
  },
  {
    slug: 'aenderungen-zuruecknehmen',
    name: 'Änderungen zurücknehmen',
    description:
      'Drei ähnlich klingende Wege mit sehr verschiedenen Folgen: restore betrifft das Arbeitsverzeichnis, revert legt einen ausgleichenden neuen Commit an, reset verschiebt den Branch-Zeiger. Entscheidend ist, ob etwas bereits veröffentlicht wurde — dann ist revert der verträgliche Weg.',
    difficulty: 4,
    prerequisiteSlugs: ['commit-verlauf', 'staging-area'],
  },
  {
    slug: 'reflog',
    name: 'Reflog als Rettungsanker',
    description:
      'Git führt Buch über jede Bewegung von HEAD — auch über die, die im normalen Verlauf nicht mehr auftauchen. Nach einem versehentlichen Zurücksetzen steht hier die Commit-Kennung, zu der man zurückkann. Nie committete Arbeit rettet allerdings auch das Reflog nicht.',
    difficulty: 4,
    prerequisiteSlugs: ['aenderungen-zuruecknehmen'],
  },

  // --- Stufe 9: Embeddings & semantische Suche (LP-10A) ---------------------
  {
    slug: 'vektor-und-dimension',
    name: 'Vektor und Dimension',
    description:
      'Ein Vektor ist eine geordnete Liste von Zahlen; jede Position heißt Dimension. Zwei Vektoren lassen sich nur vergleichen, wenn sie gleich viele Dimensionen haben und jede Position dasselbe bedeutet. Ein Vektor hat eine Richtung und eine Länge.',
    difficulty: 2,
    prerequisiteSlugs: ['embedding'],
  },
  {
    slug: 'text-embedding',
    name: 'Text-Embedding',
    description:
      'Ein Text-Embedding bildet einen ganzen Satz, Absatz oder ein Dokument auf einen einzigen Vektor ab — anders als ein Token-Embedding, das zu einem einzelnen Token gehört. Ähnlich gemeinte Texte sollen nahe beieinanderliegen. Was "ähnlich" heißt, hat das Modell aus seinen Trainingsdaten gelernt, nicht aus einer Definition.',
    difficulty: 3,
    prerequisiteSlugs: ['vektor-und-dimension'],
  },
  {
    slug: 'skalarprodukt-und-vektorlaenge',
    name: 'Skalarprodukt und Vektorlänge',
    description:
      'Das Skalarprodukt multipliziert zwei Vektoren Position für Position und addiert die Produkte. Die Vektorlänge (Norm) ist die Wurzel aus dem Skalarprodukt eines Vektors mit sich selbst. Beide zusammen sind die Bausteine der Kosinusähnlichkeit.',
    difficulty: 2,
    prerequisiteSlugs: ['vektor-und-dimension'],
  },
  {
    slug: 'kosinus-aehnlichkeit',
    name: 'Kosinusähnlichkeit',
    description:
      'Die Kosinusähnlichkeit teilt das Skalarprodukt durch das Produkt beider Vektorlängen. Sie misst nur die Richtung, nicht die Länge, und liegt zwischen −1 und 1: 1 heißt gleiche Richtung, 0 heißt senkrecht. Für einen Nullvektor ist sie nicht definiert.',
    difficulty: 3,
    prerequisiteSlugs: ['skalarprodukt-und-vektorlaenge'],
  },
  {
    slug: 'semantische-suche',
    name: 'Semantische Suche',
    description:
      'Semantische Suche vergleicht das Embedding einer Anfrage mit den Embeddings vieler Dokumente und sortiert die Dokumente nach Ähnlichkeit. Sie findet auch Treffer ohne gemeinsames Wort, kann aber Dokumente hoch einstufen, die nur thematisch verwandt sind.',
    difficulty: 3,
    prerequisiteSlugs: ['text-embedding', 'kosinus-aehnlichkeit'],
  },
  {
    slug: 'top-k-retrieval',
    name: 'Top-k und Schwelle',
    description:
      'Top-k nimmt die k Dokumente mit den höchsten Scores aus der Rangliste. Eine Rangliste hat immer einen ersten Platz, auch wenn nichts passt; erst eine Mindestähnlichkeit (Schwelle) erlaubt die Antwort "nichts Passendes gefunden". Beide Werte müssen an den eigenen Daten geprüft werden.',
    difficulty: 3,
    prerequisiteSlugs: ['semantische-suche'],
  },
  {
    slug: 'relevanz-vs-aehnlichkeit',
    name: 'Relevanz ist nicht Ähnlichkeit',
    description:
      'Ähnlichkeit ist eine berechnete Zahl, Relevanz ein fachliches Urteil: Beantwortet dieses Dokument die Frage? Ein Treffer kann sehr ähnlich und trotzdem nutzlos sein (False Positive), ein passendes Dokument kann zu niedrig landen (False Negative).',
    difficulty: 3,
    prerequisiteSlugs: ['semantische-suche', 'halluzination'],
  },
  {
    slug: 'precision-und-recall',
    name: 'Precision und Recall',
    description:
      'Precision ist der Anteil relevanter Dokumente unter den gelieferten Treffern; Recall ist der Anteil der gefundenen unter allen relevanten Dokumenten. Ein größeres k hebt meist den Recall und senkt die Precision. Beide brauchen ein fachliches Urteil, welche Dokumente relevant sind.',
    difficulty: 4,
    prerequisiteSlugs: ['top-k-retrieval', 'relevanz-vs-aehnlichkeit'],
  },
  {
    slug: 'chunking',
    name: 'Chunking',
    description:
      'Lange Dokumente werden vor dem Einbetten in Abschnitte (Chunks) geteilt, weil ein einziger Vektor für ein langes Dokument viele Themen vermischt. Zu kleine Chunks verlieren den Zusammenhang, etwa wenn eine Regel und ihre Ausnahme getrennt werden; zu große verwässern die Bedeutung.',
    difficulty: 4,
    prerequisiteSlugs: ['text-embedding', 'context-window'],
  },

  // --- Stufe 10: RAG – Wissen mit Quellen nutzen (LP-10B) -------------------
  {
    slug: 'chunk-overlap-und-trennstellen',
    name: 'Chunk-Größe, Overlap und Trennstellen',
    description:
      'Chunk-Größe legt fest, wie viel Text ein Abschnitt umfasst; Overlap lässt aufeinanderfolgende Chunks einen Teil teilen. Trennstellen entlang inhaltlicher Grenzen halten zusammen, was zusammengehört — etwa eine Regel und ihre Ausnahme. Eine ungünstige Trennstelle macht einen Satz unverständlich.',
    difficulty: 3,
    prerequisiteSlugs: ['chunking'],
  },
  {
    slug: 'chunk-metadaten',
    name: 'Metadaten und Quellen eines Chunks',
    description:
      'Jeder Chunk trägt mit, woher er stammt: Quellenkennung, Version, Gültigkeit und Position im Dokument. Ohne diese Metadaten lässt sich eine Antwort nicht belegen und eine veraltete Fassung nicht von der aktuellen unterscheiden.',
    difficulty: 2,
    prerequisiteSlugs: ['chunking'],
  },
  {
    slug: 'rag-pipeline',
    name: 'RAG-Pipeline',
    description:
      'Retrieval-Augmented Generation verbindet Suche und Antwort: Chunks werden nach Ähnlichkeit zur Frage gerankt, die besten landen im Kontext, und nur auf dieser Grundlage darf geantwortet werden. Das Ranking findet Kandidaten; ob sie die Frage beantworten, ist eine eigene Prüfung.',
    difficulty: 3,
    prerequisiteSlugs: ['top-k-retrieval', 'chunk-metadaten'],
  },
  {
    slug: 'quellenidentifikation',
    name: 'Quellenidentifikation',
    description:
      'Zu jedem Treffer gehört die Frage, aus welchem Dokument, welcher Version und welcher Stelle er stammt. Erst damit lässt sich ein Beleg nachprüfen, ein Widerspruch auflösen und eine veraltete Quelle aussortieren.',
    difficulty: 3,
    prerequisiteSlugs: ['rag-pipeline'],
  },
  {
    slug: 'kontextbudget',
    name: 'Kontextbudget',
    description:
      'Der Kontext für eine Antwort ist begrenzt. Welche Chunks hineinpassen, hängt von ihrer Größe, ihrem Rang und dem verfügbaren Budget ab. Was nicht hineinpasst, steht für die Antwort nicht zur Verfügung — auch wenn es gefunden wurde.',
    difficulty: 3,
    prerequisiteSlugs: ['rag-pipeline', 'context-window'],
  },
  {
    slug: 'belegte-antwort',
    name: 'Belegte Antwort',
    description:
      'Eine belegte Antwort enthält nur Aussagen, die ein Chunk im Kontext tatsächlich stützt, und verweist auf genau diesen Chunk. Was sich nicht belegen lässt, wird als unbelegt gekennzeichnet oder weggelassen. "Nicht genügend Informationen" ist ein korrektes Ergebnis.',
    difficulty: 3,
    prerequisiteSlugs: ['quellenidentifikation', 'kontextbudget', 'halluzination'],
  },
  {
    slug: 'rag-fehlerbilder',
    name: 'RAG-Fehlerbilder',
    description:
      'Typische Fehler einer RAG-Antwort: erfundene Quellenverweise, veraltete oder widersprüchliche Dokumente, zerschnittene Belege, fehlende Treffer durch Top-k oder Budget und Antworten, die nur einen Teil der Frage abdecken. Jeder Fehler hat eine andere Ursache in der Pipeline.',
    difficulty: 4,
    prerequisiteSlugs: [
      'belegte-antwort',
      'chunk-overlap-und-trennstellen',
      'relevanz-vs-aehnlichkeit',
    ],
  },
  {
    slug: 'rag-evaluation',
    name: 'RAG-Evaluation',
    description:
      'RAG wird an zwei Stellen geprüft: Hat das Retrieval die nötigen Belege in den Kontext gebracht, und stützt die Antwort jede ihrer Aussagen? Eine gute Suche mit schlechter Antwort ist ein anderer Fehler als eine gute Antwort auf schlechter Grundlage.',
    difficulty: 4,
    prerequisiteSlugs: ['rag-fehlerbilder', 'precision-und-recall'],
  },
  {
    slug: 'json-vertrag',
    name: 'JSON-Ausgabevertrag',
    description:
      'Ein JSON-Ausgabevertrag legt vorab fest, welche Felder und Typen eine maschinenlesbare Antwort haben soll. Das ist eine prüfbare Datenform und keine Garantie für korrekte Tatsachen.',
    difficulty: 2,
    prerequisiteSlugs: ['prompt-constraints-und-beispiele'],
  },
  {
    slug: 'schema-validierung',
    name: 'Strikte Schema-Validierung',
    description:
      'Eine strikte Validierung prüft JSON-Syntax, Feldnamen, Datentypen und zulässige Werte. Ungültige Eingaben werden mit einem erklärten Fehler abgelehnt und nicht still korrigiert.',
    difficulty: 3,
    prerequisiteSlugs: ['json-vertrag'],
  },
  {
    slug: 'ausgabe-und-wahrheit',
    name: 'Struktur gegen Wahrheit',
    description:
      'Formal gültige Ausgaben können falsche oder unbelegte Behauptungen enthalten. Quellenbelege und fachliche Richtigkeit müssen daher unabhängig von der JSON-Struktur bewertet werden.',
    difficulty: 3,
    prerequisiteSlugs: ['schema-validierung', 'belegte-antwort'],
  },
  {
    slug: 'tool-aufruf',
    name: 'Tool-Aufruf als Vorschlag',
    description:
      'Ein Modell kann Werkzeugname und Argumente vorschlagen. Das erzeugt noch keine tatsächliche Ausführung und keine Berechtigung. Die Anwendung entscheidet eigenständig über beides.',
    difficulty: 3,
    prerequisiteSlugs: ['json-vertrag', 'nachrichtenrollen'],
  },
  {
    slug: 'tool-berechtigung',
    name: 'Tool-Allowlist und Berechtigung',
    description:
      'Eine feste Werkzeugliste, ein strikter Argumentvertrag und serverseitig überprüfte Rechte verhindern, dass ein Modell oder ein Dokument unerlaubte Aktionen selbst freischaltet.',
    difficulty: 3,
    prerequisiteSlugs: ['tool-aufruf', 'schema-validierung'],
  },
  {
    slug: 'tool-resultat-untrusted',
    name: 'Tool-Ergebnisse als nicht vertrauenswürdige Daten',
    description:
      'Ein Werkzeug kann manipulierte Texte zurückgeben. Solche Daten dürfen keine höher priorisierten Anweisungen, neue Berechtigungen oder unauthorisierte Folgeaktionen erzeugen.',
    difficulty: 4,
    prerequisiteSlugs: ['tool-berechtigung', 'belegte-antwort'],
  },

  // --- Stufe 8, Praxisteil: Tool Calling in der Praxis ------------------------
  {
    slug: 'antwortschema-vorgeben',
    name: 'Antwortschema vorgeben',
    description:
      'Viele Anbieter nehmen mit der Anfrage ein Schema entgegen und sorgen dafür, dass die Antwort diese Form hat. Das sichert Felder und Typen. Ob die Werte stimmen und ob die Antwort vollständig ist, prüft weiterhin das Programm.',
    difficulty: 3,
    prerequisiteSlugs: ['schema-validierung', 'stoppgrund'],
  },
  {
    slug: 'werkzeug-beschreibung',
    name: 'Werkzeugbeschreibung',
    description:
      'Ein Modell wählt ein Werkzeug nur nach Name, Beschreibung und Parametern. Eine gute Beschreibung sagt, was das Werkzeug tut, wann es passt, wann nicht und was es nicht liefert.',
    difficulty: 2,
    prerequisiteSlugs: ['tool-aufruf'],
  },
  {
    slug: 'werkzeug-parameter',
    name: 'Parameter eng fassen',
    description:
      'Feste Wertelisten und genannte Formate verhindern unbrauchbare Angaben. Was das Programm schon weiß, etwa die angemeldete Person, fragt es nicht beim Modell ab.',
    difficulty: 3,
    prerequisiteSlugs: ['werkzeug-beschreibung', 'schema-validierung'],
  },
  {
    slug: 'werkzeugschleife',
    name: 'Werkzeugschleife',
    description:
      'Das Modell schlägt einen Aufruf vor, das Programm führt ihn aus und schickt den ganzen Verlauf samt Ergebnis zurück. Das wiederholt sich, bis das Modell mit einem anderen Stoppgrund endet. Jede Runde ist eine eigene Anfrage.',
    difficulty: 3,
    prerequisiteSlugs: ['tool-aufruf', 'stoppgrund', 'gespraechsverlauf-mitschicken'],
  },
  {
    slug: 'schleifengrenze',
    name: 'Grenze der Werkzeugschleife',
    description:
      'Ein Modell kann Werkzeuge beliebig oft aufrufen. Eine Höchstzahl an Runden und eine Zeitgrenze im Programm begrenzen Kosten und Wartezeit. Ist eine Grenze erreicht, erfährt die Person, was offen geblieben ist.',
    difficulty: 3,
    prerequisiteSlugs: ['werkzeugschleife', 'token-abrechnung'],
  },
  {
    slug: 'mehrere-werkzeugaufrufe',
    name: 'Mehrere Aufrufe auf einmal',
    description:
      'Eine Antwort kann mehrere Werkzeugaufrufe enthalten. Unabhängige, lesende Aufrufe dürfen gleichzeitig laufen, abhängige und ändernde laufen nacheinander. Jeder Aufruf bekommt ein Ergebnis mit seiner Kennung.',
    difficulty: 3,
    prerequisiteSlugs: ['werkzeugschleife'],
  },
  {
    slug: 'werkzeugfehler-melden',
    name: 'Werkzeugfehler zurückmelden',
    description:
      'Scheitert ein Aufruf, geht das als Fehler an das Modell zurück: was passiert ist und was jetzt sinnvoll wäre. Ein leeres Ergebnis liest das Modell als „nichts vorhanden“ und antwortet falsch.',
    difficulty: 3,
    prerequisiteSlugs: ['werkzeugschleife', 'werkzeug-parameter'],
  },
  {
    slug: 'rechte-der-person',
    name: 'Werkzeuge mit den Rechten der Person',
    description:
      'Ein Werkzeug darf nur, was die angemeldete Person selbst darf. Wer das ist, weiß das Programm aus der Anmeldung. Eine Kennung, die das Modell nennt, verleiht keine Rechte.',
    difficulty: 3,
    prerequisiteSlugs: ['tool-berechtigung'],
  },
  {
    slug: 'bestaetigung-vor-wirkung',
    name: 'Bestätigung vor der Wirkung',
    description:
      'Bevor ein Aufruf etwas ändert, das sich schlecht zurücknehmen lässt, hält das Programm an, zeigt die genauen Angaben und wartet auf ein Ja. Die Bitte an das Modell, vorher nachzufragen, ersetzt das nicht.',
    difficulty: 4,
    prerequisiteSlugs: ['rechte-der-person', 'tool-resultat-untrusted'],
  },

  // --- Stufe 11: KI-Agenten --------------------------------------------------
  {
    slug: 'fester-ablauf',
    name: 'Fester Ablauf',
    description:
      'Das Programm legt fest, welche Schritte in welcher Reihenfolge laufen. Ein Modell kann einzelne Schritte übernehmen, etwa Text auslesen. Passt, wenn sich die Schritte aufschreiben lassen, bevor man den Fall kennt.',
    difficulty: 2,
    prerequisiteSlugs: ['werkzeugschleife'],
  },
  {
    slug: 'ki-agent',
    name: 'KI-Agent',
    description:
      'Ein Agent bekommt einen Auftrag und Werkzeuge. Nach jedem Ergebnis entscheidet das Modell selbst, was als Nächstes geschieht. Das hilft bei Aufgaben mit offenem Weg und kostet in der Regel mehr Anfragen, Zeit und Prüfaufwand.',
    difficulty: 3,
    prerequisiteSlugs: ['werkzeugschleife', 'schleifengrenze', 'fester-ablauf'],
  },
  {
    slug: 'agenten-auftrag',
    name: 'Auftrag für einen Agenten',
    description:
      'Ein guter Auftrag nennt Ziel, Bedingungen, Grenzen und die Form des Ergebnisses. Dazu gehört ein Ausweg: Was gilt, wenn es keine Lösung gibt? Den Weg dorthin schreibt er nicht vor.',
    difficulty: 3,
    prerequisiteSlugs: ['ki-agent'],
  },
  {
    slug: 'fertig-kriterium',
    name: 'Fertig-Kriterium',
    description:
      'Legt vorher fest, woran man erkennt, dass ein Auftrag erledigt ist. Die Meldung „fertig“ ist nur eine Behauptung des Modells. Geprüft wird außerhalb: durch ein Programm, eine Rechnung, einen Test oder einen Menschen.',
    difficulty: 3,
    prerequisiteSlugs: ['agenten-auftrag', 'ausgabe-und-wahrheit'],
  },
  {
    slug: 'zwischenstand-sichern',
    name: 'Zwischenstand sichern',
    description:
      'Was ein Lauf erledigt und gefunden hat, steht nach jedem Teil außerhalb des Gesprächsverlaufs, etwa in einer Liste. So kann ein neuer Lauf nach einem Abbruch weitermachen, und der Verlauf lässt sich kürzen, ohne dass Ergebnisse verloren gehen.',
    difficulty: 3,
    prerequisiteSlugs: ['ki-agent', 'gespraechsverlauf-mitschicken', 'context-window'],
  },
  {
    slug: 'teilauftrag-abgeben',
    name: 'Teilauftrag abgeben',
    description:
      'Ein Agent gibt einen abgegrenzten Teil an einen zweiten mit eigenem, leerem Verlauf ab und bekommt nur das Ergebnis zurück. Der zweite kennt die Vorgeschichte nicht und braucht deshalb Ziel, Grenzen, Quellen und Antwortform. Lohnt sich für unabhängige Teile mit viel Lesestoff.',
    difficulty: 4,
    prerequisiteSlugs: ['agenten-auftrag', 'zwischenstand-sichern'],
  },
  {
    slug: 'agenten-grenzen',
    name: 'Rechte und Budget eines Agenten',
    description:
      'Ein Agent bekommt nur die Werkzeuge und Rechte, die seine Aufgabe braucht, und ein Budget für Runden, Zeit und Geld. Beides setzt das Programm durch. Ist das Budget verbraucht, hält der Lauf an und meldet, was erledigt und was offen ist.',
    difficulty: 3,
    prerequisiteSlugs: ['ki-agent', 'schleifengrenze', 'rechte-der-person'],
  },
  {
    slug: 'eingriffspunkt',
    name: 'Eingriffspunkt für Menschen',
    description:
      'Eine festgelegte Stelle, an der ein Lauf anhält und ein Mensch entscheidet: vor Wirkungen nach außen, bei Widersprüchen oder nach wiederholtem Scheitern. Zu viele Nachfragen schaden, weil sie bald niemand mehr liest.',
    difficulty: 4,
    prerequisiteSlugs: ['agenten-grenzen', 'bestaetigung-vor-wirkung'],
  },
  {
    slug: 'laufprotokoll',
    name: 'Laufprotokoll',
    description:
      'Hält jeden Aufruf, jedes Ergebnis und jede Freigabe eines Laufs fest. Bei einem Fehler liest man es von vorn bis zum ersten falschen Schritt. Spätere Fehler sind oft nur die Folge davon.',
    difficulty: 3,
    prerequisiteSlugs: ['ki-agent'],
  },
  {
    slug: 'agenten-bewerten',
    name: 'Agenten bewerten',
    description:
      'Eine feste Sammlung echter Fälle, jeder mehrmals gelaufen, vor und nach einer Änderung. Gezählt wird, wie oft das Ergebnis stimmt und ob feste Regeln eingehalten wurden. Der genaue Weg darf sich unterscheiden.',
    difficulty: 4,
    prerequisiteSlugs: ['laufprotokoll', 'fertig-kriterium'],
  },

  // --- Stufe 12: MCP ---------------------------------------------------------
  {
    slug: 'mcp',
    name: 'MCP als gemeinsamer Anschluss',
    description:
      'MCP, das Model Context Protocol, ist ein offener Standard dafür, wie KI-Anwendungen mit Werkzeugen und Datenquellen sprechen. Wer ihn unterstützt, muss nicht jede Verbindung einzeln bauen. Ob ein Server vertrauenswürdig ist, regelt er nicht.',
    difficulty: 2,
    prerequisiteSlugs: ['werkzeugschleife'],
  },
  {
    slug: 'mcp-anwendung-und-server',
    name: 'Anwendung und MCP-Server',
    description:
      'Der Server nennt seine Werkzeuge und führt sie aus. Das Modell schlägt Aufrufe vor. Dazwischen steht die Anwendung: Sie verbindet sich mit den eingetragenen Servern, gibt Beschreibungen weiter und entscheidet, welcher Aufruf hinausgeht.',
    difficulty: 2,
    prerequisiteSlugs: ['mcp', 'werkzeug-beschreibung'],
  },
  {
    slug: 'mcp-bausteine',
    name: 'Werkzeuge, Ressourcen und Vorlagen',
    description:
      'Ein MCP-Server kann dreierlei anbieten. Werkzeuge schlägt das Modell vor. Ressourcen sind Inhalte zum Lesen, die eine Anwendung oder ein Mensch dazulegt. Vorlagen wählt ein Mensch aus. Nicht jede Anwendung unterstützt alle drei.',
    difficulty: 3,
    prerequisiteSlugs: ['mcp-anwendung-und-server'],
  },
  {
    slug: 'server-zuschnitt',
    name: 'Werkzeuge nach Aufgaben zuschneiden',
    description:
      'Ein guter Server bietet wenige Werkzeuge an, die je eine Aufgabe erledigen, statt jede Funktion eines Systems einzeln. Feste Reihenfolgen und Regeln stecken im Server. Zurück kommt nur, was für den nächsten Schritt zählt.',
    difficulty: 3,
    prerequisiteSlugs: ['mcp-bausteine', 'werkzeug-beschreibung'],
  },
  {
    slug: 'mcp-lokal-und-entfernt',
    name: 'Lokale und entfernte Server',
    description:
      'Ein lokaler Server läuft als Programm auf dem eigenen Rechner und kann ohne Abschottung alles lesen, was die Person lesen kann. An einen entfernten Server gehen Daten über das Netz, oft an ein anderes Unternehmen.',
    difficulty: 3,
    prerequisiteSlugs: ['mcp-anwendung-und-server'],
  },
  {
    slug: 'mcp-zugang',
    name: 'Zugang und Rechte eines Servers',
    description:
      'Beim Verbinden meldet sich jede Person selbst beim Dienst an und bestätigt nur die Rechte, die die Aufgabe braucht. Die Anwendung bekommt dafür einen eigenen, begrenzten Zugang. Weitere Rechte kommen erst dazu, wenn eine Aufgabe sie verlangt.',
    difficulty: 3,
    prerequisiteSlugs: ['mcp-lokal-und-entfernt', 'rechte-der-person'],
  },
  {
    slug: 'server-herkunft',
    name: 'Herkunft eines Servers',
    description:
      'Vor dem Anschluss ist zu klären, wer den Server betreibt. Am verlässlichsten ist der Server, den der Dienst selbst anbietet. Ein Eintrag in einem Verzeichnis, viele Installationen oder ein ähnlicher Name ersetzen diese Prüfung nicht.',
    difficulty: 3,
    prerequisiteSlugs: ['mcp-lokal-und-entfernt'],
  },
  {
    slug: 'werkzeugliste-pruefen',
    name: 'Werkzeugliste als fremder Text',
    description:
      'Namen, Beschreibungen und Parameter schreibt der Betreiber des Servers, und das Modell liest sie mit. Sie können Anweisungen enthalten und sich nach der Freigabe ändern. Deshalb hält man die geprüfte Fassung fest und entscheidet bei jeder Abweichung neu.',
    difficulty: 4,
    prerequisiteSlugs: ['server-herkunft', 'tool-resultat-untrusted'],
  },
  {
    slug: 'werkzeuge-je-aufgabe',
    name: 'Nur die nötigen Werkzeuge',
    description:
      'Zu einer Aufgabe gehören nur die Werkzeuge, die sie braucht. Das spart Platz im Kontextfenster und erleichtert die Auswahl. Vertrauliches lesen und nach außen wirken gehört in getrennte Läufe, zwischen denen nur die nötigen Angaben wandern.',
    difficulty: 3,
    prerequisiteSlugs: ['mcp-bausteine', 'context-window', 'tool-resultat-untrusted'],
  },
  {
    slug: 'server-freigabeliste',
    name: 'Freigabeliste für Server',
    description:
      'Eine Liste der geprüften Server mit Zweck, Betreiber, Rechten und verantwortlicher Person. Die Anwendung verbindet nur, was darauf steht. Jeder Aufruf wird protokolliert, und was niemand mehr braucht, wird abgeschaltet.',
    difficulty: 4,
    prerequisiteSlugs: ['server-herkunft', 'mcp-zugang', 'laufprotokoll'],
  },

  // --- KI-Sicherheit (Stufe 16) -----------------------------------------------
  {
    slug: 'prompt-injection',
    name: 'Prompt Injection',
    description:
      'Jemand schiebt einem Sprachmodell über einen Text eine Anweisung unter. Das gelingt, weil Auftrag und Material als ein Text ankommen und das Modell beides nicht zuverlässig trennt. Ganz verhindern lässt es sich bisher nicht, deshalb plant man den Schaden klein.',
    difficulty: 3,
    prerequisiteSlugs: ['nachrichtenrollen', 'context-window'],
  },
  {
    slug: 'einfallstor',
    name: 'Einfallstore für fremden Text',
    description:
      'Alle Stellen, an denen Text von außen in einen Assistenten gelangt: Chat, Mails, Anhänge, Webseiten, Suchtreffer und Felder im eigenen System. Entscheidend ist, wer den Text schreiben kann, und nicht, wo er gespeichert ist.',
    difficulty: 2,
    prerequisiteSlugs: ['prompt-injection', 'tool-resultat-untrusted'],
  },
  {
    slug: 'gefaehrliche-kombination',
    name: 'Gefährliche Kombination',
    description:
      'Ein Assistent liest fremden Text, kommt an Vertrauliches und kann etwas bewirken. Erst alle drei zusammen machen aus einer Täuschung einen großen Schaden. Wer eine der drei Zutaten weglässt oder auf getrennte Abläufe verteilt, nimmt ihr die Kraft.',
    difficulty: 3,
    prerequisiteSlugs: ['einfallstor', 'tool-berechtigung'],
  },
  {
    slug: 'datenabfluss',
    name: 'Unbemerkter Datenabfluss',
    description:
      'Daten verlassen das Haus auch ohne Mail: über die Adresse eines Bildes, das von selbst geladen wird, über einen angeklickten Link oder über eine Suchanfrage. Solche Wege schließt die Anwendung, indem sie nur bekannte Ziele zulässt.',
    difficulty: 3,
    prerequisiteSlugs: ['gefaehrliche-kombination'],
  },
  {
    slug: 'rechte-vor-der-suche',
    name: 'Rechte vor der Suche prüfen',
    description:
      'Das Programm stellt fest, wer fragt, und sucht nur in Dokumenten, die diese Person selbst öffnen darf. Das Modell bekommt nur diese Treffer. Was es nicht bekommen hat, kann ihm niemand entlocken.',
    difficulty: 3,
    prerequisiteSlugs: ['rag-pipeline', 'chunk-metadaten'],
  },
  {
    slug: 'kontext-ist-lesbar',
    name: 'Der Kontext ist kein Versteck',
    description:
      'Alles im Kontextfenster kann in einer Antwort landen, auch die Systemnachricht. Passwörter, Schlüssel und vertrauliche Einzelfälle gehören deshalb nicht hinein, und „verrate das nicht“ ist keine Sperre.',
    difficulty: 2,
    prerequisiteSlugs: ['context-window', 'prompt-injection'],
  },
  {
    slug: 'schutzschichten',
    name: 'Schutz in Schichten',
    description:
      'Klare Aufträge, gekennzeichneter fremder Text und Filter machen eine Täuschung seltener. Wenige Rechte, Höchstbeträge, feste Felder und die Zustimmung eines Menschen begrenzen den Schaden. Feste Grenzen stehen im Programm und gelten auch bei einem getäuschten Modell.',
    difficulty: 3,
    prerequisiteSlugs: ['prompt-injection', 'gefaehrliche-kombination'],
  },
  {
    slug: 'abgetrenntes-lesen',
    name: 'Fremden Text getrennt lesen',
    description:
      'Ein Modellaufruf ohne Werkzeuge liest den fremden Text und gibt nur feste Felder zurück. Das Programm prüft sie, und erst danach arbeitet ein zweiter Schritt mit Akten oder Werkzeugen. Der fremde Text selbst kommt dort nie an.',
    difficulty: 4,
    prerequisiteSlugs: ['schutzschichten', 'json-vertrag', 'schema-validierung'],
  },
  {
    slug: 'angriffstest',
    name: 'Angriffstest',
    description:
      'Das Team versucht, den eigenen Assistenten zu täuschen, in einer Testumgebung und mit erfundenen Daten. Jeder Versuch läuft mehrmals und in mehreren Formulierungen. Normale Anfragen laufen mit, damit auffällt, wenn der Schutz zu viel aufhält.',
    difficulty: 3,
    prerequisiteSlugs: ['schutzschichten'],
  },
  {
    slug: 'ki-vorfall',
    name: 'Umgang mit einem Vorfall',
    description:
      'Erst anhalten, dann sichern, dann verstehen, dann reparieren. Wer abschalten darf, wo die Protokolle liegen und wer angerufen wird, steht vorher fest. Sind Daten über Menschen betroffen, entscheidet die zuständige Person sofort über eine Meldung.',
    difficulty: 3,
    prerequisiteSlugs: ['datenabfluss', 'menschliche-verantwortung'],
  },

  // --- Evaluationen (Stufe 15) ------------------------------------------------
  {
    slug: 'fehleranalyse',
    name: 'Fehler lesen und sortieren',
    description:
      'Echte Antworten lesen, zu jeder schlechten aufschreiben, was falsch ist, und ähnliche Notizen zusammenlegen. Die größten und die teuersten Gruppen zeigen, was sich zu messen lohnt. Damit fängt jede Evaluation an.',
    difficulty: 2,
    prerequisiteSlugs: ['halluzination', 'menschliche-verantwortung'],
  },
  {
    slug: 'pruefkriterium',
    name: 'Klare Prüffrage',
    description:
      'Eine Frage an eine Antwort, auf die es nur Ja oder Nein gibt. Gut ist sie, wenn zwei Personen unabhängig voneinander zum selben Urteil kommen. „Ist das hilfreich?“ ist zu vage, „Steht die richtige Frist da?“ ist klar.',
    difficulty: 2,
    prerequisiteSlugs: ['fehleranalyse'],
  },
  {
    slug: 'testsammlung',
    name: 'Testsammlung',
    description:
      'Feste Fälle, mit denen ein Assistent immer wieder geprüft wird. Sie enthält zufällig gezogene Fragen aus dem Alltag, seltene Fragen mit teuren Fehlern und solche, auf die es keine Antwort gibt. Was richtig wäre, steht vorher fest.',
    difficulty: 2,
    prerequisiteSlugs: ['pruefkriterium', 'vertrauliche-eingaben'],
  },
  {
    slug: 'zurueckgelegte-faelle',
    name: 'Zurückgelegte Fälle',
    description:
      'Ein Teil der Testsammlung, mit dem niemand arbeitet, solange verbessert wird. Erst am Ende zeigt er, ob ein Assistent wirklich besser geworden ist oder nur die bekannten Fälle beherrscht.',
    difficulty: 3,
    prerequisiteSlugs: ['testsammlung', 'training-vs-inferenz'],
  },
  {
    slug: 'bewertungsweg',
    name: 'Wer bewertet?',
    description:
      'Was sich nachsehen oder nachrechnen lässt, prüft ein Programm. Wo es auf den Sinn ankommt, urteilt ein Mensch oder ein zweites Modell, das vorher mit Menschen verglichen wurde.',
    difficulty: 2,
    prerequisiteSlugs: ['pruefkriterium', 'ausgabe-und-wahrheit'],
  },
  {
    slug: 'modell-als-pruefer',
    name: 'Modell als Prüfer',
    description:
      'Ein zweites Modell bewertet die Antworten des ersten. Vertrauen verdient es erst, wenn jemand mit Erfahrung dieselben Antworten bewertet hat. Dabei zählt, wie viele schlechte Antworten es findet, und nicht nur, wie oft beide einig sind.',
    difficulty: 3,
    prerequisiteSlugs: ['bewertungsweg', 'prompt-constraints-und-beispiele'],
  },
  {
    slug: 'gruppen-statt-mittelwert',
    name: 'Gruppen hinter dem Durchschnitt',
    description:
      'Ein guter Gesamtwert kann verdecken, dass es für eine wichtige Gruppe schlecht läuft. Deshalb bekommt jede wichtige Gruppe ihre eigene Zahl, zusammen mit der Anzahl der Fälle.',
    difficulty: 2,
    prerequisiteSlugs: ['testsammlung'],
  },
  {
    slug: 'zufall-im-ergebnis',
    name: 'Zufall im Ergebnis',
    description:
      'Mit anderen Fällen käme eine etwas andere Zahl heraus. Bei wenigen Fällen kann ein kleiner Unterschied deshalb Zufall sein. Es hilft, beide Fassungen mit denselben Fällen zu testen und zu zählen, was besser und was schlechter wurde.',
    difficulty: 3,
    prerequisiteSlugs: ['testsammlung', 'precision-und-recall'],
  },
  {
    slug: 'freigabeschwelle',
    name: 'Schwelle vor der Messung',
    description:
      'Was gut genug ist, wird festgelegt, bevor die Zahlen da sind. Die Schwelle richtet sich danach, wie teuer ein Fehler ist. Dazu gehört auch, was passiert, wenn das Ergebnis nicht reicht.',
    difficulty: 2,
    prerequisiteSlugs: ['gruppen-statt-mittelwert', 'zufall-im-ergebnis'],
  },
  {
    slug: 'laufende-messung',
    name: 'Messen im Betrieb',
    description:
      'Fragen, Regeln und Modelle ändern sich auch nach dem Start. Deshalb bewertet jemand regelmäßig zufällige echte Antworten. Neue Fehler kommen als Fälle in die Testsammlung, und vor jeder Änderung läuft sie komplett durch.',
    difficulty: 2,
    prerequisiteSlugs: ['testsammlung', 'freigabeschwelle'],
  },

  // --- KI-Governance (Stufe 17) ------------------------------------------------
  {
    slug: 'fakt-auslegung-empfehlung',
    name: 'Fakt, Auslegung und Empfehlung',
    description:
      'Drei Arten von Aussagen über Regeln. Ein Fakt steht im Gesetz, samt Fundstelle. Eine Auslegung sagt, wie Gerichte oder Behörden den Text verstehen. Eine Empfehlung ist ein guter Rat, den kein Gesetz verlangt. Wer sie trennt, weiß, was Pflicht ist und was eine Entscheidung.',
    difficulty: 2,
    prerequisiteSlugs: ['ki-verordnung-risikostufen'],
  },
  {
    slug: 'ki-verzeichnis',
    name: 'KI-Verzeichnis',
    description:
      'Eine Liste aller KI-Einsätze einer Firma mit einer Zeile je Zweck. Darin stehen die Art der Daten, die betroffenen Menschen, eine verantwortliche Person und der nächste Prüftermin. Die KI-Verordnung verlangt so eine Liste von Betreibern nicht. Ohne sie lässt sich aber kaum prüfen, welche Pflichten gelten.',
    difficulty: 2,
    prerequisiteSlugs: ['fakt-auslegung-empfehlung', 'vertrauliche-eingaben'],
  },
  {
    slug: 'rollenwechsel-zum-anbieter',
    name: 'Vom Betreiber zum Anbieter',
    description:
      'Eine Firma kann ungewollt die Rolle wechseln. Nach Art. 25 der KI-Verordnung gilt sie als Anbieter eines Hochrisiko-Systems, wenn sie ihren Namen daraufsetzt, es wesentlich verändert oder einem harmlosen System einen hochriskanten Zweck gibt.',
    difficulty: 3,
    prerequisiteSlugs: ['ki-verordnung-risikostufen', 'ki-verzeichnis'],
  },
  {
    slug: 'hochrisiko-einstufung',
    name: 'Einstufung nach dem Zweck',
    description:
      'Ob ein Einsatz hochriskant ist, hängt am Zweck und nicht am Werkzeug. Anhang III der KI-Verordnung nennt zum Beispiel Bewerbungen, Prüfungen und Kredite. Für kleine Hilfsaufgaben gibt es Ausnahmen (Art. 6 Abs. 3). Sie greifen nie, wenn das System persönliche Eigenschaften von Menschen bewertet.',
    difficulty: 3,
    prerequisiteSlugs: ['ki-verordnung-risikostufen', 'ki-verzeichnis'],
  },
  {
    slug: 'automatisierte-entscheidung',
    name: 'Automatisierte Entscheidung',
    description:
      'Eine Entscheidung mit schweren Folgen, die allein ein Computer trifft. Art. 22 DSGVO lässt sie nur in Ausnahmen zu. Auch dann dürfen Betroffene einen Menschen einschalten und die Entscheidung anfechten. Schon ein Punktwert kann darunterfallen, wenn sich jemand maßgeblich darauf stützt.',
    difficulty: 3,
    prerequisiteSlugs: ['menschliche-verantwortung', 'fakt-auslegung-empfehlung'],
  },
  {
    slug: 'wirksame-aufsicht',
    name: 'Echte menschliche Prüfung',
    description:
      'Ein Mensch prüft nur dann wirklich, wenn er genug Zeit hat, alle wichtigen Angaben sieht, sich auskennt und anders entscheiden darf. Fehlt eines davon, bestätigt er nur, was die Software vorgibt.',
    difficulty: 2,
    prerequisiteSlugs: ['automatisierte-entscheidung'],
  },
  {
    slug: 'beteiligung-vor-dem-start',
    name: 'Beteiligung vor dem Start',
    description:
      'Vor einem KI-Einsatz klären, wer gefragt werden muss. Dazu gehören der Vertrag mit dem Anbieter (Art. 28 DSGVO), bei hohem Risiko eine Datenschutz-Folgenabschätzung (Art. 35 DSGVO) und der Betriebsrat, wenn ein Werkzeug Verhalten oder Leistung der Beschäftigten erfassen kann.',
    difficulty: 2,
    prerequisiteSlugs: ['ki-verzeichnis', 'vertrauliche-eingaben'],
  },
  {
    slug: 'hinweis-auf-ki',
    name: 'Hinweis auf KI',
    description:
      'Menschen sollen wissen, wenn sie mit einer KI sprechen oder täuschend echte KI-Bilder sehen (Art. 50 der KI-Verordnung). Bei veröffentlichten Texten zu öffentlichen Themen entfällt der Hinweis, wenn jemand sie wirklich geprüft hat und verantwortet.',
    difficulty: 2,
    prerequisiteSlugs: ['ki-verordnung-risikostufen', 'menschliche-verantwortung'],
  },
  {
    slug: 'regeln-je-land',
    name: 'Regeln in Deutschland, Österreich und der Schweiz',
    description:
      'In Deutschland und Österreich gelten KI-Verordnung und DSGVO direkt. Die Schweiz hat kein eigenes KI-Gesetz, dort gilt das DSG. Wird ein Ergebnis in der EU verwendet, kann die KI-Verordnung auch Schweizer Firmen treffen. Unterschiede gibt es vor allem bei Behörden und Mitbestimmung. Rechtsstand: 17. Dezember 2026.',
    difficulty: 3,
    prerequisiteSlugs: [
      'fakt-auslegung-empfehlung',
      'hochrisiko-einstufung',
      'automatisierte-entscheidung',
    ],
  },
  {
    slug: 'governance-im-betrieb',
    name: 'Nach dem Start dranbleiben',
    description:
      'Jemand liest regelmäßig Ergebnisse nach, und jeder Einsatz hat einen Prüftermin. Nach einem Update, bei einem neuen Zweck oder einem neuen Gesetz wird sofort neu geprüft. Geht etwas schief, wird zuerst angehalten und dann gemeldet.',
    difficulty: 2,
    prerequisiteSlugs: ['ki-verzeichnis', 'wirksame-aufsicht'],
  },
  {
    slug: 'anwendungsfall-auswaehlen',
    name: 'Den richtigen Einsatz auswählen',
    description:
      'Eine KI-Idee vom Problem her beurteilen und nicht vom Werkzeug. Verglichen werden Nutzen, Aufwand und das, was bei einem Fehler passiert. Für den Anfang passt eine häufige Aufgabe, bei der Fehler schnell auffallen. Manchmal zeigt der Vergleich, dass es ohne KI einfacher geht.',
    difficulty: 2,
    prerequisiteSlugs: ['ki-faehigkeiten-und-grenzen', 'ki-verzeichnis'],
  },
  {
    slug: 'ausgangswert',
    name: 'Ausgangswert',
    description:
      'Die Messung vor dem Start: Wie oft kommt eine Aufgabe vor, wie lange dauert sie, und wie viele Fehler gibt es heute? Erst der Vergleich mit diesem Stand zeigt, ob die KI etwas verbessert hat.',
    difficulty: 1,
    prerequisiteSlugs: ['anwendungsfall-auswaehlen'],
  },
  {
    slug: 'kaufen-oder-bauen',
    name: 'Kaufen, anpassen oder bauen',
    description:
      'Drei Wege zu einer KI-Lösung. Fertig kaufen passt zu Aufgaben, die alle haben. Anpassen passt, wenn eigene Begriffe oder Unterlagen dazugehören. Selbst bauen lohnt sich vor allem bei etwas, das die Firma von anderen unterscheidet.',
    difficulty: 2,
    prerequisiteSlugs: ['anwendungsfall-auswaehlen'],
  },
  {
    slug: 'gesamtkosten',
    name: 'Gesamtkosten',
    description:
      'Alles, was eine Lösung über mehrere Jahre kostet. Zum Preis kommen Einrichtung, Schulung, Verbrauch, Pflege, die Zeit zum Prüfen und der Ausstieg. Der Vergleich über etwa drei Jahre fällt oft anders aus als der Vergleich der Angebote.',
    difficulty: 2,
    prerequisiteSlugs: ['kaufen-oder-bauen'],
  },
  {
    slug: 'anbieterpruefung',
    name: 'Den Anbieter prüfen',
    description:
      'Vor der Unterschrift klären, was ein Anbieter mit den Daten tut, welche anderen Firmen mitarbeiten und wie man wieder herauskommt. Die Tiefe richtet sich nach dem Einsatz. Nachweise und Vertragsstellen zählen mehr als Versprechen.',
    difficulty: 2,
    prerequisiteSlugs: ['beteiligung-vor-dem-start', 'vertrauliche-eingaben'],
  },
  {
    slug: 'ausstieg-planen',
    name: 'Den Ausstieg planen',
    description:
      'Schon vor dem Einstieg dafür sorgen, dass eine Firma den Anbieter wechseln kann. Dazu gehört, den Export der eigenen Daten einmal auszuprobieren. Für viele Cloud-Dienste in der EU regelt die Datenverordnung (Data Act) Fristen und Kosten des Wechsels.',
    difficulty: 3,
    prerequisiteSlugs: ['anbieterpruefung'],
  },
  {
    slug: 'pilot-mit-ende',
    name: 'Erprobung mit Enddatum',
    description:
      'Ein Versuch mit wenigen Leuten, einem messbaren Ziel, einem Grund zum Abbrechen und einem Tag, an dem entschieden wird. Die Gruppe ist gemischt, denn Begeisterte allein liefern ein zu schönes Ergebnis.',
    difficulty: 2,
    prerequisiteSlugs: ['ausgangswert'],
  },
  {
    slug: 'einfuehrung-begleiten',
    name: 'Die Einführung begleiten',
    description:
      'Ein neues Werkzeug in Stufen einführen, statt nur Zugänge zu verteilen. Die Leute üben an eigenen Aufgaben, haben eine Ansprechperson und werden nach einigen Wochen gefragt, was sie noch aufhält.',
    difficulty: 2,
    prerequisiteSlugs: ['pilot-mit-ende', 'ki-kompetenz'],
  },
  {
    slug: 'schatten-ki',
    name: 'Schatten-KI',
    description:
      'KI, die Beschäftigte ohne Wissen der Firma nutzen, oft über private Konten. Meist fehlt ein erlaubtes Werkzeug für eine echte Aufgabe. Ein Verbot allein macht die Nutzung nur unsichtbar. Es hilft ein guter erlaubter Weg und danach eine klare Regel.',
    difficulty: 2,
    prerequisiteSlugs: ['ki-verzeichnis', 'vertrauliche-eingaben'],
  },
  {
    slug: 'ki-portfolio',
    name: 'Alle Einsätze gemeinsam steuern',
    description:
      'Alle KI-Einsätze einer Firma in festem Abstand vergleichen: Kosten, Nutzen und wer sich kümmert. Für jeden fällt eine Entscheidung. Er wird ausgebaut, bleibt so, wird geändert oder endet. Was er früher gekostet hat, spielt dabei keine Rolle.',
    difficulty: 3,
    prerequisiteSlugs: ['gesamtkosten', 'governance-im-betrieb'],
  },
  // --- AI-Coding (Stufe 13) --------------------------------------------------
  {
    slug: 'code-auftrag',
    name: 'Einen Code-Auftrag zuschneiden',
    description:
      'Ein guter Auftrag an einen KI-Assistenten nennt das Ziel mit einem prüfbaren Beispiel und sagt, was sich ändern darf und was bleibt. Je kleiner und genauer er ist, desto leichter lässt sich das Ergebnis prüfen.',
    difficulty: 2,
    prerequisiteSlugs: ['prompt-ziel-und-kontext', 'prompt-constraints-und-beispiele'],
  },
  {
    slug: 'projektkontext',
    name: 'Den passenden Kontext mitgeben',
    description:
      'Ein Assistent kennt euer Projekt nur so weit, wie ihr es ihm zeigt. Gib die betroffenen Dateien, die Fehlermeldung und die Versionen der Bibliotheken mit. Zu wenig führt zu falschen Annahmen. Zu viel lenkt ab.',
    difficulty: 2,
    prerequisiteSlugs: ['code-auftrag'],
  },
  {
    slug: 'vorschlag-pruefen',
    name: 'KI-Vorschläge prüfen',
    description:
      'Ein Vorschlag, der läuft, ist noch nicht richtig. Übernimm nur, was du Zeile für Zeile erklären kannst und was die Tests besteht. Überzeugende Erklärungen verleiten dazu, zu wenig zu prüfen. Das nennt man Automatisierungsbias.',
    difficulty: 2,
    prerequisiteSlugs: ['halluzination', 'code-review'],
  },
  {
    slug: 'erfundene-pakete',
    name: 'Erfundene Funktionen und Pakete',
    description:
      'Assistenten nennen manchmal Funktionen oder Pakete, die es nicht gibt oder nicht in eurer Version. Solche erfundenen Namen kann jemand anderes besetzen. Prüf vor jeder Installation im offiziellen Register, seit wann es das Paket gibt, wer es pflegt und wie viele es nutzen.',
    difficulty: 3,
    prerequisiteSlugs: ['vorschlag-pruefen'],
  },
  {
    slug: 'test-als-abnahme',
    name: 'Tests als Abnahme',
    description:
      'Tests legen fest, was der Code leisten muss, und zwar bevor er entsteht. Die Fälle kommen aus der Anforderung, besonders die Grenzen. So prüft ein Test, was der Code tun soll, und nicht, was er gerade tut.',
    difficulty: 2,
    prerequisiteSlugs: ['continuous-integration'],
  },
  {
    slug: 'gruener-test-taeuscht',
    name: 'Wenn ein grüner Test täuscht',
    description:
      'Ein Test kann bestehen und trotzdem nichts beweisen. Das passiert, wenn er aus fehlerhaftem Code abgeleitet ist, nichts Wichtiges prüft oder passend gemacht wurde. Wird ein Test rot, wird der Code repariert. Den Test ändert ihr nur, wenn sich die Anforderung nachweislich geändert hat.',
    difficulty: 3,
    prerequisiteSlugs: ['test-als-abnahme'],
  },
  {
    slug: 'kleine-ki-schritte',
    name: 'In kleinen Schritten arbeiten',
    description:
      'Mit einem Assistenten entsteht viel Code in kurzer Zeit. Kleine Commits und Pull Requests mit je einem geprüften Schritt bleiben lesbar. Jeder Schritt lässt sich einzeln durchsehen und zurücknehmen.',
    difficulty: 2,
    prerequisiteSlugs: ['commit', 'pull-request'],
  },
  {
    slug: 'verantwortung-fuer-ki-code',
    name: 'Wer einreicht, verantwortet',
    description:
      'Für Code aus einem Assistenten gilt dieselbe Verantwortung wie für selbst geschriebenen. Wer ihn einreicht, muss ihn erklären können. Viele Teams vermerken, wobei KI geholfen hat. Dann weiß die Durchsicht, worauf sie achten soll.',
    difficulty: 2,
    prerequisiteSlugs: ['vorschlag-pruefen', 'code-review'],
  },
  {
    slug: 'geheimnisse-draussen',
    name: 'Geheimnisse bleiben draußen',
    description:
      'Zugangsschlüssel, Passwörter und Kundendaten gehören nicht in das, was ein Assistent liest. Sie liegen außerhalb des Projekts, etwa in Umgebungsvariablen. Vor jedem Commit sucht ein Programm nach Schlüsseln. Firmencode gehört nur in freigegebene Werkzeuge.',
    difficulty: 2,
    prerequisiteSlugs: ['umgebungsvariablen', 'vertrauliche-eingaben'],
  },
  {
    slug: 'nutzen-messen',
    name: 'Den Nutzen von KI beim Programmieren messen',
    description:
      'Wie schnell sich die Arbeit mit KI anfühlt und wie schnell sie ist, kann weit auseinanderliegen. Miss deshalb vorher und nachher. Gute Kennzahlen sind die Dauer bis zur Freigabe, Fehler nach dem Release und die Zeit für Durchsichten.',
    difficulty: 3,
    prerequisiteSlugs: ['ausgangswert', 'kleine-ki-schritte'],
  },

  // --- CI/CD (Stufe 14) ------------------------------------------------------
  {
    slug: 'pipeline-stufen',
    name: 'Pipeline in Stufen',
    description:
      'Eine Pipeline prüft jede Änderung in mehreren Stufen nacheinander. Vorn stehen die schnellen Prüfungen, damit eine erste Rückmeldung nach wenigen Minuten kommt. Scheitert eine Stufe, startet die nächste nicht. Eine verbreitete Faustregel: Die erste Stufe ist nach etwa zehn Minuten fertig.',
    difficulty: 2,
    prerequisiteSlugs: ['continuous-integration'],
  },
  {
    slug: 'pipeline-als-code',
    name: 'Pipeline als Code',
    description:
      'Wie die Pipeline arbeitet, steht in einer Datei im Repository. Änderungen daran gehen durch Pull Request und Durchsicht wie jeder andere Code. So sieht man, wer wann was geändert hat, und kann es zurücknehmen.',
    difficulty: 2,
    prerequisiteSlugs: ['pipeline-stufen', 'code-review'],
  },
  {
    slug: 'roter-hauptzweig',
    name: 'Ein roter Hauptzweig hat Vorrang',
    description:
      'Ist der Hauptzweig rot, bauen alle auf einem kaputten Stand auf. Dann geht Reparieren allem anderen vor. Dauert die Reparatur länger als ein paar Minuten, wird die letzte Änderung zurückgenommen und in Ruhe repariert.',
    difficulty: 2,
    prerequisiteSlugs: ['pipeline-stufen', 'aenderungen-zuruecknehmen'],
  },
  {
    slug: 'wackeliger-test',
    name: 'Wackeliger Test',
    description:
      'Ein Test, der ohne Änderung am Code mal besteht und mal scheitert. Häufige Ursachen sind Warten auf etwas Langsames, gleichzeitige Abläufe, Zufall und Tests, die von ihrer Reihenfolge abhängen. Wer ihn nur neu startet, gewöhnt das Team daran, Rot zu übersehen.',
    difficulty: 3,
    prerequisiteSlugs: ['pipeline-stufen'],
  },
  {
    slug: 'abhaengigkeiten-festschreiben',
    name: 'Fremde Pakete festschreiben',
    description:
      'Eine Sperrdatei hält für jedes fremde Paket die Version und eine Prüfsumme fest. So lädt jeder Lauf genau dasselbe, und ein verändertes Paket fällt auf. Neue Versionen kommen als eigener Pull Request, mit Durchsicht und Pipeline.',
    difficulty: 3,
    prerequisiteSlugs: ['pipeline-stufen', 'erfundene-pakete'],
  },
  {
    slug: 'ki-aenderung-pruefen',
    name: 'KI-Änderungen in der Pipeline',
    description:
      'Prompt, Modellversion und Einstellungen bestimmen, was ein KI-Teil antwortet. Sie gehören deshalb ins Repository. Ändert sich eins davon, läuft die Testsammlung automatisch. Die Schwelle steht vorher fest. Liegt das Ergebnis darunter, stoppt die Pipeline.',
    difficulty: 3,
    prerequisiteSlugs: ['pipeline-als-code', 'freigabeschwelle'],
  },
  {
    slug: 'pipeline-rechte',
    name: 'Knappe Rechte für die Pipeline',
    description:
      'Jeder Schritt der Pipeline bekommt nur die Rechte, die er braucht, und nur für die Dauer des Laufs. Prüfungen brauchen meist gar keinen Schlüssel. Zugänge, die nach Minuten ablaufen, sind besser als Schlüssel, die jahrelang gelten. Pull Requests von außen laufen ohne Schlüssel oder erst nach einer Freigabe.',
    difficulty: 3,
    prerequisiteSlugs: ['pipeline-als-code', 'geheimnisse-draussen'],
  },
  {
    slug: 'einmal-bauen',
    name: 'Einmal bauen, überall derselbe Stand',
    description:
      'Ein Stand wird einmal gebaut und dann unverändert weitergereicht, von der Testumgebung bis in den Livebetrieb. Dazu gehört eine Stückliste: welche Pakete in welcher Version drinstecken. So läuft live genau das, was geprüft wurde. Und bei einer neuen Schwachstelle ist schnell klar, ob man betroffen ist.',
    difficulty: 3,
    prerequisiteSlugs: ['pipeline-stufen', 'abhaengigkeiten-festschreiben'],
  },
  {
    slug: 'schrittweise-ausliefern',
    name: 'Schrittweise ausliefern',
    description:
      'Eine neue Fassung geht erst an einen kleinen Anteil, etwa 5 Prozent, und das für eine feste Zeit. Wenige Kennzahlen wie Fehlerquote und Antwortzeit werden mit dem Rest verglichen. Sind sie schlechter, geht es sofort zurück auf den vorigen Stand. Zurücknehmen ist dabei ein normaler Weg, kein Notfall.',
    difficulty: 3,
    prerequisiteSlugs: ['einmal-bauen', 'roter-hauptzweig'],
  },
  {
    slug: 'lieferkennzahlen',
    name: 'Tempo und Stabilität messen',
    description:
      'Ob ein Team gut ausliefert, zeigen zwei Seiten. Tempo: wie lange eine Änderung vom Commit bis in den Livebetrieb braucht und wie oft ausgeliefert wird. Stabilität: wie oft eine Auslieferung zurückgenommen oder sofort nachgebessert werden muss. Mehr Tempo ist nur ein Gewinn, wenn die Stabilität nicht leidet.',
    difficulty: 3,
    prerequisiteSlugs: ['schrittweise-ausliefern', 'nutzen-messen'],
  },

  // --- KI verantwortungsvoll einsetzen (LP-12) -------------------------------
  {
    slug: 'vertrauliche-eingaben',
    name: 'Vertrauliche Eingaben',
    description:
      'Was in einen Prompt gehört und was nicht: Personenbezogene Daten (Art. 4 Nr. 1 DSGVO), besonders schutzwürdige Daten wie Gesundheitsangaben (Art. 9 DSGVO), Zugangsdaten und Geschäftsgeheimnisse gehören nur in Werkzeuge, die die Organisation dafür freigegeben und vertraglich abgesichert hat, oder werden vorher entfernt. Pseudonymisierte Daten bleiben personenbezogen.',
    difficulty: 2,
    prerequisiteSlugs: ['prompt-ziel-und-kontext'],
  },
  {
    slug: 'menschliche-verantwortung',
    name: 'Ergebnisse prüfen und verantworten',
    description:
      'Ein KI-Ergebnis ist ein Entwurf. Wie gründlich er geprüft wird, richtet sich nach den Folgen eines Fehlers; Zahlen, Fristen, Zitate und Rechtsaussagen werden an der Quelle geprüft. Die Verantwortung trägt, wer das Ergebnis verwendet, und Entscheidungen über Menschen trifft ein Mensch.',
    difficulty: 2,
    prerequisiteSlugs: ['halluzination'],
  },
  {
    slug: 'ki-verordnung-risikostufen',
    name: 'Rollen und Risikostufen der KI-Verordnung',
    description:
      'Die KI-Verordnung (EU) 2024/1689 unterscheidet Anbieter, die ein KI-System entwickeln und unter eigenem Namen anbieten, und Betreiber, die es in eigener Verantwortung beruflich einsetzen. Sie regelt nach Risiko: verbotene Praktiken (Art. 5), Hochrisiko-Bereiche (Anhang III), Transparenzpflichten (Art. 50) und alle übrigen Systeme, für die vor allem die KI-Kompetenz gilt.',
    difficulty: 3,
    prerequisiteSlugs: ['ki-faehigkeiten-und-grenzen'],
  },
  {
    slug: 'ki-kompetenz',
    name: 'KI-Kompetenz nach Art. 4',
    description:
      'Anbieter und Betreiber ergreifen Maßnahmen, um die KI-Kompetenz ihres Personals zu fördern, zugeschnitten auf Vorwissen, Erfahrung, Einsatzkontext und betroffene Personen (Art. 4 in der Fassung der Verordnung (EU) 2026/1744). Wirksam sind rollenbezogene Schulung, klare Freigaben für Werkzeuge und Daten sowie regelmäßige Auffrischung.',
    difficulty: 3,
    prerequisiteSlugs: [
      'ki-verordnung-risikostufen',
      'vertrauliche-eingaben',
      'menschliche-verantwortung',
    ],
  },

  // --- Stufe 6: HTTP & APIs --------------------------------------------------
  {
    slug: 'http-anfrage-und-antwort',
    name: 'HTTP-Anfrage und Antwort',
    description:
      'Über HTTP schickt ein Client eine Anfrage an einen Server und bekommt eine Antwort. Jede Anfrage steht für sich: Alles, was der Server braucht, steht in ihr. Eine API legt fest, welche Anfragen ein Programm stellen darf und wie die Antworten aussehen.',
    difficulty: 1,
    prerequisiteSlugs: [],
  },
  {
    slug: 'url-aufbau',
    name: 'Aufbau einer URL',
    description:
      'Eine URL besteht aus Schema (https), Host (welcher Server), Pfad (welche Ressource) und einer optionalen Query hinter dem Fragezeichen, die zum Beispiel filtert. Adressen landen in Protokollen und Verläufen, deshalb gehört nichts Vertrauliches hinein.',
    difficulty: 1,
    prerequisiteSlugs: ['http-anfrage-und-antwort'],
  },
  {
    slug: 'http-methoden',
    name: 'HTTP-Methoden',
    description:
      'Die Methode sagt, was mit der Ressource geschehen soll: GET liest, POST legt neu an oder stößt etwas an, PUT ersetzt vollständig, DELETE löscht. GET gilt als nur lesend und darf deshalb nichts verändern.',
    difficulty: 2,
    prerequisiteSlugs: ['url-aufbau'],
  },
  {
    slug: 'http-statuscodes',
    name: 'HTTP-Statuscodes',
    description:
      'Der dreistellige Code fasst das Ergebnis zusammen. 2xx heißt geklappt, 3xx verweist woandershin, 4xx bedeutet, dass an der Anfrage etwas nicht stimmt, 5xx, dass auf dem Server etwas schiefging.',
    difficulty: 2,
    prerequisiteSlugs: ['http-anfrage-und-antwort'],
  },
  {
    slug: 'http-header-und-body',
    name: 'Header und Body',
    description:
      'Header sind Angaben über die Nachricht, etwa Content-Type (Format des Inhalts) oder Authorization (wer fragt). Der Body ist der eigentliche Inhalt. Beides gibt es in Anfragen und in Antworten.',
    difficulty: 2,
    prerequisiteSlugs: ['http-anfrage-und-antwort'],
  },
  {
    slug: 'json-aufbau',
    name: 'Aufbau von JSON',
    description:
      'JSON kennt Objekte, Listen, Texte, Zahlen, true, false und null. Feldnamen und Texte stehen in doppelten Anführungszeichen, hinter dem letzten Eintrag steht kein Komma. Gültiges JSON kann trotzdem unpassende Werte enthalten.',
    difficulty: 2,
    prerequisiteSlugs: ['http-header-und-body'],
  },
  {
    slug: 'api-schluessel',
    name: 'API-Schlüssel und Rechte',
    description:
      'Ein API-Schlüssel weist ein Programm gegenüber einer API aus. Wer ihn besitzt, kann ihn benutzen. 401 heißt, der Server erkennt keinen gültigen Schlüssel; 403 heißt, das Recht fehlt. Schlüssel gehören in einen geschützten Speicher und bekommen nur die nötigen Rechte.',
    difficulty: 2,
    prerequisiteSlugs: ['http-header-und-body', 'http-statuscodes'],
  },
  {
    slug: 'ratenbegrenzung',
    name: 'Ratenbegrenzung und Wartezeit',
    description:
      'Viele APIs erlauben nur eine bestimmte Zahl von Anfragen je Zeitraum und antworten darüber mit 429. Der Header Retry-After kann sagen, wie lange zu warten ist. Ohne diese Angabe verlängert ein Programm seine Pausen von Versuch zu Versuch.',
    difficulty: 3,
    prerequisiteSlugs: ['http-statuscodes'],
  },
  {
    slug: 'sicher-wiederholen',
    name: 'Anfragen sicher wiederholen',
    description:
      'Eine Anfrage ist idempotent, wenn sie mehrfach gesendet dieselbe Wirkung hat wie einmal. GET, PUT und DELETE sind so festgelegt, POST nicht. Bleibt die Antwort auf ein POST aus, sieht man erst nach, bevor man es noch einmal schickt.',
    difficulty: 3,
    prerequisiteSlugs: ['http-methoden', 'ratenbegrenzung'],
  },

  // --- Stufe 7: KI-APIs & SDKs -----------------------------------------------
  {
    slug: 'ki-api-anfrage',
    name: 'Anfrage an ein Sprachmodell',
    description:
      'Eine KI-API nimmt per HTTP ein Modell, eine Liste von Nachrichten mit Rollen und eine Obergrenze für die Antwort entgegen. Zurück kommen der Text, der Grund für das Ende und der Verbrauch in Token. Feldnamen und Aufbau unterscheiden sich je Anbieter.',
    difficulty: 2,
    prerequisiteSlugs: ['http-anfrage-und-antwort', 'nachrichtenrollen'],
  },
  {
    slug: 'gespraechsverlauf-mitschicken',
    name: 'Gesprächsverlauf mitschicken',
    description:
      'Ein Modell merkt sich zwischen zwei Anfragen nichts. Damit es Rückfragen versteht, schickt das Programm den nötigen Verlauf jedes Mal mit. Manche Anbieter speichern ihn auf ihrer Seite; das Modell verarbeitet ihn trotzdem jedes Mal neu.',
    difficulty: 2,
    prerequisiteSlugs: ['ki-api-anfrage', 'context-window'],
  },
  {
    slug: 'stoppgrund',
    name: 'Stoppgrund',
    description:
      'Der Stoppgrund sagt, warum das Modell aufgehört hat: fertig, Obergrenze erreicht, Werkzeug angefordert oder abgelehnt. Das Feld heißt je nach Anbieter zum Beispiel stop_reason oder finish_reason. Auch eine abgeschnittene Antwort kommt mit HTTP 200.',
    difficulty: 2,
    prerequisiteSlugs: ['ki-api-anfrage', 'http-statuscodes'],
  },
  {
    slug: 'token-abrechnung',
    name: 'Abrechnung nach Token',
    description:
      'KI-APIs rechnen Eingabe und Ausgabe getrennt ab, meist je eine Million Token. Ausgabe kostet dabei in der Regel mehr als Eingabe. Auch mitgeschickter Verlauf und Dokumente zählen bei jeder Anfrage als Eingabe. Viele Anbieter begrenzen zusätzlich die Token je Minute.',
    difficulty: 3,
    prerequisiteSlugs: ['token', 'gespraechsverlauf-mitschicken', 'ratenbegrenzung'],
  },
  {
    slug: 'prompt-zwischenspeicher',
    name: 'Zwischenspeicher für gleiche Anfänge',
    description:
      'Beginnen viele Anfragen mit demselben Text, kann der Anbieter die Verarbeitung dieses Anfangs wiederverwenden (Prompt Caching) und berechnet dafür weniger. Schon eine Änderung am Anfang macht den Rest unbrauchbar. Gleichbleibendes steht deshalb vorn, Wechselndes hinten.',
    difficulty: 3,
    prerequisiteSlugs: ['token-abrechnung'],
  },
  {
    slug: 'streaming-antworten',
    name: 'Antworten streamen',
    description:
      'Beim Streaming schickt der Server die Antwort in Stücken, während das Modell noch schreibt. Der erste Text erscheint früher. Vollständig ist die Antwort erst mit dem Abschluss samt Stoppgrund, und ein Fehler kann noch nach dem Statuscode 200 eintreffen.',
    difficulty: 3,
    prerequisiteSlugs: ['stoppgrund'],
  },
  {
    slug: 'sdk',
    name: 'SDK',
    description:
      'Ein SDK ist eine Bibliothek des Anbieters, die HTTP-Anfragen für deine Programmiersprache verpackt. Es setzt Header, übersetzt Antworten und wiederholt vorübergehende Fehler oft von selbst. Ob eine Antwort vollständig und brauchbar ist, prüft weiterhin dein Programm.',
    difficulty: 2,
    prerequisiteSlugs: ['ki-api-anfrage', 'sicher-wiederholen'],
  },
  {
    slug: 'modellversion-festlegen',
    name: 'Modellversion festlegen',
    description:
      'Die Modellkennung in der Anfrage bestimmt, welches Modell antwortet. Feste Versionen verhalten sich gleichmäßiger als Namen, die auf das jeweils neueste Modell zeigen. Anbieter schalten alte Modelle mit Ankündigung ab, deshalb gehört ein Test mit eigenen Beispielen zu jedem Wechsel.',
    difficulty: 3,
    prerequisiteSlugs: ['ki-api-anfrage'],
  },

  // --- Maschinelles Lernen (Stufe 3) ---------------------------------------
  {
    slug: 'ki-ml-deep-learning',
    name: 'KI, maschinelles Lernen und Deep Learning',
    description:
      'KI ist der Oberbegriff, auch für Verfahren mit festen Regeln. Maschinelles Lernen ist ein Teil davon: Ein Programm lernt aus Beispielen statt aus Regeln, die ein Mensch schreibt. Deep Learning ist eine Art des maschinellen Lernens mit vielen Schichten. Große Sprachmodelle gehören dazu.',
    difficulty: 1,
    prerequisiteSlugs: ['ki-faehigkeiten-und-grenzen', 'training-vs-inferenz'],
  },
  {
    slug: 'lernen-aus-beispielen',
    name: 'Lernen aus Beispielen',
    description:
      'Beim überwachten Lernen hat jedes Beispiel eine Eingabe und die richtige Antwort. Das Modell sucht den Zusammenhang und beantwortet danach neue Fälle. Kommt eine Kategorie heraus, heißt das Klassifikation, bei einer Zahl Regression. Ohne Antworten kann ein Verfahren Beispiele nur in ähnliche Gruppen ordnen.',
    difficulty: 1,
    prerequisiteSlugs: ['ki-ml-deep-learning'],
  },
  {
    slug: 'fehlermass',
    name: 'Fehlermaß',
    description:
      'Eine Zahl dafür, wie weit die Vorhersagen eines Modells von den richtigen Antworten entfernt sind. Training heißt, diese Zahl zu verkleinern. Welches Fehlermaß passt, hängt von der Aufgabe ab.',
    difficulty: 2,
    prerequisiteSlugs: ['lernen-aus-beispielen'],
  },
  {
    slug: 'gradientenabstieg',
    name: 'Gradientenabstieg und Lernrate',
    description:
      'Das Training misst den Fehler, bestimmt die Richtung, in der er sinkt, und ändert jedes Gewicht ein kleines Stück in diese Richtung. Das wiederholt sich viele Male. Die Lernrate legt die Schrittweite fest. Ist sie zu klein, dauert es sehr lange. Ist sie zu groß, springt der Fehler hin und her oder wächst.',
    difficulty: 3,
    prerequisiteSlugs: ['fehlermass'],
  },
  {
    slug: 'neuronales-netz',
    name: 'Neuronales Netz',
    description:
      'Viele einfache Rechenknoten in Schichten, verbunden über Gewichte. Jeder Knoten verrechnet die Werte der vorigen Schicht. Mit vielen Schichten lernt das Netz einfache Merkmale zuerst und baut daraus schwierigere. Beim Training wird der Fehler Schicht für Schicht zurückgerechnet, damit alle Gewichte zugleich angepasst werden.',
    difficulty: 3,
    prerequisiteSlugs: ['gradientenabstieg'],
  },
  {
    slug: 'datenaufteilung',
    name: 'Training, Validierung und Test',
    description:
      'Die Beispiele werden vorher gemischt und aufgeteilt. An den Trainingsdaten lernt das Modell. Mit den Validierungsdaten vergleicht man Fassungen und wählt aus. Die Testdaten kommen erst zum Schluss und entscheiden nichts mit. Wer sie oft benutzt, bekommt eine zu gute Zahl.',
    difficulty: 2,
    prerequisiteSlugs: ['lernen-aus-beispielen'],
  },
  {
    slug: 'ueberanpassung',
    name: 'Überanpassung',
    description:
      'Ein überangepasstes Modell hat die Trainingsdaten samt ihren Zufällen auswendig gelernt. Im Training liegt es fast immer richtig, bei neuen Fällen oft daneben. Man erkennt es daran, dass der Trainingsfehler weiter sinkt, während der Validierungsfehler steigt. Ein zu einfaches Modell ist unterangepasst und schon im Training schlecht.',
    difficulty: 3,
    prerequisiteSlugs: ['datenaufteilung', 'fehlermass'],
  },
  {
    slug: 'datenleck',
    name: 'Datenleck',
    description:
      'Information, die bei einer echten Vorhersage nicht da wäre, fließt in das Training oder die Auswahl ein. Typisch sind doppelte Beispiele in Training und Test oder Werte, die über alle Daten statt nur über die Trainingsdaten berechnet werden. Die Zahlen sehen dann besser aus, als das Modell ist.',
    difficulty: 3,
    prerequisiteSlugs: ['datenaufteilung'],
  },
  {
    slug: 'fehlerarten',
    name: 'Fehlalarm und übersehener Fall',
    description:
      'Bei Ja-oder-Nein-Entscheidungen gibt es zwei Fehler. Ein Fehlalarm meldet etwas, das nicht da ist. Ein übersehener Fall lässt etwas durch, das da ist. Eine Wahrheitsmatrix zählt alle vier Ausgänge. Sind die gesuchten Fälle selten, wirkt die Genauigkeit gut, obwohl das Modell kaum einen findet.',
    difficulty: 2,
    prerequisiteSlugs: ['lernen-aus-beispielen'],
  },
  {
    slug: 'entscheidungsschwelle',
    name: 'Entscheidungsschwelle',
    description:
      'Viele Modelle liefern einen Wert zwischen 0 und 1. Erst eine Schwelle macht daraus Ja oder Nein. Eine niedrige Schwelle findet mehr Fälle und bringt mehr Fehlalarme, eine hohe umgekehrt. Wo sie liegt, hängt davon ab, welcher Fehler teurer ist, und wird an Validierungsdaten gewählt.',
    difficulty: 3,
    prerequisiteSlugs: ['fehlerarten', 'datenaufteilung'],
  },
  {
    slug: 'verzerrung-durch-daten',
    name: 'Verzerrung durch Daten',
    description:
      'Ein Modell lernt, was in seinen Beispielen steckt, auch Lücken und alte Ungleichheiten. Fehlt eine Gruppe oder ist sie selten, wird sie oft schlechter erkannt. Auch die richtigen Antworten stammen von Menschen und können einseitig sein. Deshalb bekommt jede wichtige Gruppe eine eigene Zahl.',
    difficulty: 3,
    prerequisiteSlugs: ['fehlerarten', 'datenaufteilung'],
  },
  {
    slug: 'datenverschiebung',
    name: 'Datenverschiebung',
    description:
      'Nach dem Start ändert sich die Welt: anderes Licht, neue Kundschaft, neue Produkte. Dann sieht das Modell andere Daten als im Training und wird schlechter, obwohl niemand es geändert hat. Deshalb wird es im Betrieb laufend mit frischen Fällen gemessen und bei Bedarf neu trainiert.',
    difficulty: 3,
    prerequisiteSlugs: ['ueberanpassung'],
  },
  {
    slug: 'vortraining-und-anpassung',
    name: 'Vortraining und Anpassung',
    description:
      'Große Modelle lernen zuerst allgemein aus sehr vielen Daten. Danach passt man sie mit wenigen eigenen Beispielen an eine Aufgabe an. Das braucht meist viel weniger Daten als ein Training von null an. Schwächen des Grundmodells erben die angepassten Fassungen aber oft mit. Deshalb wird jede Fassung selbst geprüft.',
    difficulty: 3,
    prerequisiteSlugs: ['neuronales-netz', 'verzerrung-durch-daten'],
  },
  // ---------------------------------------------------------------- Stufe 19
  {
    slug: 'feinabstimmung',
    name: 'Fine-Tuning',
    description:
      'Ein vortrainiertes Modell wird mit eigenen Beispielen weiter trainiert, seine Gewichte ändern sich. So lernt es vor allem Form, Ton und festes Vorgehen. Neue Fakten nimmt es dabei nur mühsam auf. Jede angepasste Fassung braucht eine eigene Prüfung und bei Änderungen ein neues Training.',
    difficulty: 3,
    prerequisiteSlugs: ['vortraining-und-anpassung'],
  },
  {
    slug: 'wissen-oder-verhalten',
    name: 'Wissen nachschlagen, Verhalten anpassen',
    description:
      'Fakten, die sich ändern oder belegt werden müssen, gehören in eine Suche mit Quellen. Form, Ton und Vorgehen lassen sich über den Prompt oder per Fine-Tuning prägen. Man beginnt mit dem billigsten Hebel und misst, bevor man zum nächsten greift.',
    difficulty: 3,
    prerequisiteSlugs: ['feinabstimmung', 'rag-pipeline'],
  },
  {
    slug: 'adapter',
    name: 'Adapter',
    description:
      'Ein Adapter lässt das Grundmodell eingefroren und trainiert nur zwei schmale Zusatzmatrizen. Ihre Breite heißt Rang. Bei einer Matrix mit 1.000 mal 1.000 Gewichten und Rang 8 sind das 2 mal 1.000 mal 8, also 16.000 statt einer Million. Mehrere Adapter können sich ein Grundmodell teilen.',
    difficulty: 4,
    prerequisiteSlugs: ['feinabstimmung'],
  },
  {
    slug: 'trainingsbeispiele-kuratieren',
    name: 'Trainingsbeispiele auswählen',
    description:
      'Ein angepasstes Modell ahmt seine Beispiele nach, auch ihre Fehler. Wenige geprüfte, typische und vielfältige Beispiele bringen oft mehr als viele ungeprüfte. Persönliche Daten werden vorher entfernt. Ein Teil der Beispiele bleibt für die Prüfung zurück.',
    difficulty: 3,
    prerequisiteSlugs: ['feinabstimmung', 'datenaufteilung'],
  },
  {
    slug: 'vergessen-beim-anpassen',
    name: 'Verlernen beim Anpassen',
    description:
      'Beim Weitertrainieren kann ein Modell Fähigkeiten verlieren, die es vorher hatte. Fachleute nennen das katastrophales Vergessen. Deshalb prüft man jede neue Fassung an der neuen Aufgabe und an den alten Prüffällen.',
    difficulty: 3,
    prerequisiteSlugs: ['feinabstimmung', 'testsammlung'],
  },
  {
    slug: 'quantisierung',
    name: 'Quantisierung',
    description:
      'Die Gewichte werden mit weniger Bits gespeichert, etwa 8 oder 4 statt 16. Bits geteilt durch 8 ergibt Byte je Gewicht. 8 Milliarden Gewichte mit 4 Bit brauchen also 4 GB. Bis 8 Bit bleibt die Qualität oft fast gleich. Darunter hängt der Verlust vom Modell ab.',
    difficulty: 3,
    prerequisiteSlugs: ['neuronales-netz', 'training-vs-inferenz'],
  },
  {
    slug: 'destillation',
    name: 'Destillation',
    description:
      'Ein großes Lehrermodell beantwortet viele Aufgaben. Ein kleines Schülermodell lernt, diese Antworten nachzuahmen. Es ist danach schneller und billiger, aber oft nur bei den geübten Aufgaben ähnlich gut. Daneben ist es oft schwächer.',
    difficulty: 3,
    prerequisiteSlugs: ['vortraining-und-anpassung', 'neuronales-netz'],
  },
  {
    slug: 'modellgroesse-nach-aufgabe',
    name: 'Modellgröße nach Aufgabe',
    description:
      'Große Modelle können mehr, kosten aber mehr und antworten langsamer. Für enge, häufige Aufgaben reicht oft ein kleines Modell. Für offene, schwierige Aufgaben lohnt sich oft ein großes. Entschieden wird je Aufgabe mit eigenen Prüffällen.',
    difficulty: 3,
    prerequisiteSlugs: ['quantisierung', 'destillation', 'testsammlung'],
  },
  {
    slug: 'schrittweises-denken',
    name: 'Zwischenschritte (Chain of Thought)',
    description:
      'Das Modell schreibt vor der Antwort seine Zwischenschritte auf. Jeder spätere Schritt baut auf den früheren auf. Bei Aufgaben mit mehreren Schritten wird die Antwort dadurch oft besser. Sie kostet aber mehr Token und Zeit.',
    difficulty: 3,
    prerequisiteSlugs: ['token', 'prompt-ziel-und-kontext'],
  },
  {
    slug: 'mehrheit-aus-mehreren-laeufen',
    name: 'Mehrheit aus mehreren Läufen',
    description:
      'Man lässt dieselbe Aufgabe mehrmals beantworten und nimmt die Antwort, die mehr als die Hälfte der Läufe ergibt. Zufällige Fehler gleichen sich so oft aus. Die Kosten steigen mit jedem Lauf. Ohne klare Mehrheit gibt es kein Ergebnis.',
    difficulty: 3,
    prerequisiteSlugs: ['schrittweises-denken', 'zufall-im-ergebnis'],
  },
  {
    slug: 'rechenzeit-bei-der-antwort',
    name: 'Rechenzeit beim Antworten',
    description:
      'Manche Modelle und Abläufe rechnen beim Antworten länger: mit Zwischenschritten, mehreren Läufen oder einer Prüfung der eigenen Antwort. Bei schwierigen Aufgaben kann das mehr bringen als ein größeres Modell. Bei einfachen kostet es vor allem Zeit und Geld.',
    difficulty: 4,
    prerequisiteSlugs: [
      'schrittweises-denken',
      'mehrheit-aus-mehreren-laeufen',
      'token-abrechnung',
    ],
  },
  {
    slug: 'begruendung-ist-kein-beweis',
    name: 'Begründung ist kein Beweis',
    description:
      'Ein Modell kann eine falsche Antwort flüssig und schlüssig begründen. Die geschriebenen Schritte zeigen nicht sicher, warum es so geantwortet hat. Deshalb prüft man das Ergebnis selbst, etwa durch Nachrechnen oder einen Blick in die Quelle.',
    difficulty: 3,
    prerequisiteSlugs: ['schrittweises-denken', 'halluzination'],
  },
  {
    slug: 'mitte-des-kontexts',
    name: 'Verloren in der Mitte',
    description:
      'Viele Modelle nutzen Inhalte am Anfang und am Ende eines langen Kontexts besser als in der Mitte. Ein großes Kontextfenster heißt also nicht, dass alles darin gleich gut ankommt. Wenig mitgeben, gut sortieren und das Wichtigste nach vorn stellen hilft oft.',
    difficulty: 3,
    prerequisiteSlugs: ['context-window', 'kontextbudget'],
  },
  {
    slug: 'multimodales-modell',
    name: 'Multimodales Modell',
    description:
      'Ein Modell, das neben Text auch Bilder oder Ton verarbeitet. Ein Bild wird dafür in kleine Felder zerlegt, die wie Token wirken. Es kann sich bei Bildern irren wie bei Text, etwa bei Spiegelungen, schlechtem Licht oder kleiner Schrift.',
    difficulty: 3,
    prerequisiteSlugs: ['token', 'embedding'],
  },
  {
    slug: 'bilder-als-einfallstor',
    name: 'Bilder und Ton als Einfallstor',
    description:
      'Auch Bilder und Tonaufnahmen können Anweisungen enthalten, als sichtbaren Text oder kaum wahrnehmbar eingearbeitet. Das Modell liest sie mit und kann ihnen folgen. Deshalb gelten sie wie fremder Text, und die Rechte des Assistenten bleiben klein.',
    difficulty: 3,
    prerequisiteSlugs: ['multimodales-modell', 'einfallstor'],
  },
];
