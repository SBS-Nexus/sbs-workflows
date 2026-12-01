# Quellen

Quellenpolicy: siehe [`CONTENT-POLICY.md`](CONTENT-POLICY.md). Diese Datei
listet, worauf sich die Lerninhalte dieser Ausbaustufe stützen.

## Grundsatz dieser Ausbaustufe

Alle Inhalte in Stufe 0, 1, 4 und 5 sind **etabliertes, stabiles bis
langsam wandelndes Fachwissen** (Tokenisierung, Transformer-Architektur auf
konzeptioneller Ebene, Terminal-Grundlagen, Prompting-Prinzipien) — keine
`VOLATILE`-Behauptungen über konkrete Modelle, Preise oder API-Parameter
(siehe `CONTENT-POLICY.md`). Deshalb sind hier bewusst **keine
Primärquellen-Zitate mit Versionsstand** nötig, wie es bei Stufe 7
(AI-APIs) oder Stufe 17 (Governance) unvermeidlich wäre.

## Fachliche Grundlage je Modul

| Modul                           | Fachliche Basis                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Orientierung                    | Produktentscheidungen dieser Anwendung selbst (Lernprinzip, Kompetenzmodell) — keine externe Quelle nötig.                                                                                                                                                                                                                                                                                                                                               |
| Technischer Arbeitsplatz        | POSIX-Terminalgrundlagen (`pwd`, `ls`, `cd`, `mkdir`, `cat`, `rm` — seit Jahrzehnten stabile Semantik), Umgebungsvariablen-Konvention (`.env`), Git-`.gitignore`-Mechanismus. Allgemein etabliertes Entwickler-Grundwissen, nicht anbieterspezifisch.                                                                                                                                                                                                    |
| LLM-Grundlagen                  | Konzeptionelle Beschreibung von Tokenisierung, Embeddings, Transformer-Aufmerksamkeit, Training/Inferenz, Kontextfenstern und Halluzination auf dem Niveau, wie es in der breiten Fachliteratur zu Transformer-Modellen (seit "Attention Is All You Need", Vaswani et al. 2017, als Grundlagenarbeit) und in gängigen Einführungen beschrieben wird — bewusst ohne Bezug auf ein konkretes, aktuelles Modell oder dessen genaue Parameterzahl.           |
| Prompting-Grundlagen            | Allgemein anerkannte Prompting-Prinzipien (Ziel/Kontext/Constraints/Beispiele/Zerlegung/Iteration), wie sie in Prompting-Leitfäden verschiedener AI-Anbieter übereinstimmend beschrieben werden — als Prinzip dargestellt, nicht als Zitat eines einzelnen Anbieters.                                                                                                                                                                                    |
| Embeddings & semantische Suche  | Lineare Algebra auf Schulniveau (Skalarprodukt, euklidische Norm, Kosinus des Winkels) und die Standardbegriffe des Information Retrieval (Ranking, Top-k, Precision, Recall), wie sie in jeder Einführung in Information Retrieval stehen. Chunking und die Grenzen von Embeddings (Verneinung, seltene Fachbegriffe, Modellwechsel) als allgemein beschriebene Eigenschaften, ohne Bezug auf ein bestimmtes Modell.                                    |
| RAG – Wissen mit Quellen nutzen | Das Grundprinzip von Retrieval-Augmented Generation (Lewis et al. 2020, „Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks") als allgemein beschriebener Ablauf: Abschnitte suchen, in den Kontext geben, nur daraus antworten. Chunking, Kontextbudget, Quellenbelege und die Trennung von Retrieval- und Antwortqualität als verbreitete, anbieterneutrale Praxis — ohne Bezug auf ein Modell, ein Framework oder eine Vektordatenbank. |

## Illustrative Beispiele (kein Faktenanspruch)

Die Tokenizer-Beispiele (Landing-Page-Hero, Tokenizer-Lab) sind
**redaktionell festgelegt, nicht von einem echten Tokenizer berechnet**.
Sie sind als "Beispielhafte Zerlegung" gekennzeichnet und zeigen das
Prinzip der Subwort-Tokenisierung, nicht die exakte Ausgabe eines
bestimmten Anbieters oder Modells zu einem bestimmten Zeitpunkt.

Die Vektoren des Labs „Semantische Suche verstehen" und die daraus
berechneten Scores in den Lektionen von Stufe 9 sind ebenfalls
**redaktionell festgelegte, didaktische Beispielvektoren** mit benannten
Dimensionen. Sie stammen nicht von einem Embedding-Modell; der
Konfigurationsvertrag verlangt dafür die Angabe `vektorHerkunft:
'didaktisch'`, und ein Unit-Test prüft, dass die in den Lektionen
zitierten Werte mit dem übereinstimmen, was das Lab berechnet.

Der Wissensbestand des RAG-Pipeline-Labs (HR-URLAUB, HR-KRANK, FIN-REISE,
IT-ZUGANG) ist **vollständig synthetisch**; die Regeln sind erfunden und
gelten für kein reales Unternehmen. Satzvektoren sind redaktionell
festgelegt, das Budget zählt Wörter, und die „Antworten" sind vorgegebene
Aussagen mit verknüpften Belegen — keine Modellausgabe. Die Konfiguration
verlangt dafür ausdrücklich `simulation: { vektoren: 'didaktisch',
einheiten: 'woerter', antwort: 'vorgegebene-bausteine' }`. Ein Unit-Test
prüft, dass die in den Lektionen zitierten Scores, Einheiten und Kennzahlen
mit dem übereinstimmen, was das Lab berechnet.

## Wenn spätere Ausbaustufen Primärquellen brauchen

Ab Stufe 7 (AI-APIs), Stufe 13 (AI-Coding) und Stufe 17 (Governance) wird
diese Datei um eine Tabelle mit Quelle, Abrufdatum und `nextReviewAt`
erweitert (siehe `CONTENT-POLICY.md#content-freshness`) — bevorzugt
Anbieterdokumentation und offizielle Rechtstexte, keine SEO-Blogposts, wo
Primärquellen existieren.

## LP-11A – JSON-Verträge und Tool Calling (Offline)

Die Beispiele lehren die allgemein überprüfbaren Prinzipien von JSON-Syntax, strikten Feldverträgen, serverseitiger Berechtigungsprüfung und der Trennung von Tool-Vorschlag und Tool-Ausführung. Sie stellen **keine** dokumentierte Anbieter-API, kein vollständiges JSON-Schema-Protokoll und keine Live-Modellantwort dar. Codequelle der didaktischen Regeln ist `src/domain/tool-calling/vertrag.ts`; die einzige erlaubte Beispiel-Funktion `suche_richtlinie` wird lediglich validiert, niemals ausgeführt. Für eine spätere echte API-Lehre sind aktuelle Primärquellen und Stufen 6/7 separat nachzutragen.

## LP-11B.2 – Zusätzliches Szenario und JSON-Duplikate

Das synthetische Quellenkürzel HR-URLAUB-SYNTHETISCH und der manipulierte
Suchauszug sind erfundene Lehrdaten.

Die Duplikatschlüssel-Prüfung ist eine bewusst strengere didaktische
Anwendungsregel als das Standardverhalten von JavaScript JSON.parse
(letzter Objektwert gewinnt). Sie behauptet nicht, dass jeder JSON-Parser
oder API-Anbieter doppelte Schlüssel zwingend ablehnen muss.

## LP-12 – KI verantwortungsvoll einsetzen

Erste Governance-Inhalte. Einstufung `EVOLVING`: Bei jeder Änderung der
KI-Verordnung, spätestens zum Prüftermin, gegen die Primärquellen prüfen.
Informations- und Lerninhalt, keine individuelle Rechtsberatung.

| Quelle                                                                                                                                   | Verwendet für                                                                                                                                                                                                         | Abgerufen  | Nächste Prüfung |
| ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------- |
| [Verordnung (EU) 2024/1689 (KI-Verordnung), EUR-Lex](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/deu)                                 | Art. 3 Nr. 3, 4, 56 (Anbieter, Betreiber, KI-Kompetenz), Art. 5 Abs. 1 Buchst. f (Emotionserkennung am Arbeitsplatz), Art. 26 (Betreiber von Hochrisiko-Systemen), Art. 50 Abs. 4 (Deepfakes), Anhang III Nr. 4 und 5 | 02.12.2026 | 02.06.2027      |
| [Verordnung (EU) 2026/1744 (Digital-Omnibus zur KI), EUR-Lex](https://eur-lex.europa.eu/legal-content/DE/TXT/HTML/?uri=CELEX:32026R1744) | Neufassung von Art. 4 („ergreifen Maßnahmen … zu fördern“, kein bestimmtes Niveau), Erwägungsgrund 8, Art. 113 Abs. 3 (Hochrisiko nach Anhang III ab 02.12.2027), Inkrafttreten 27.07.2026                            | 02.12.2026 | 02.06.2027      |
| [Verordnung (EU) 2016/679 (DSGVO), EUR-Lex](https://eur-lex.europa.eu/eli/reg/2016/679/oj/deu)                                           | Art. 4 Nr. 1 (personenbezogene Daten), Art. 9 (besondere Kategorien), Erwägungsgrund 26 (pseudonymisierte Daten bleiben personenbezogen), Art. 28 (Auftragsverarbeitung)                                              | 02.12.2026 | 02.12.2027      |

Prüfpunkte beim nächsten Termin: Leitlinien und Praxisbeispiele der
Kommission zu Art. 4 (Art. 4 Abs. 2 n. F.), Empfehlungen des KI-Gremiums
(Art. 4 Abs. 3 n. F.), weitere Änderungen an Art. 5, Art. 50 und den
Fristen in Art. 113.
