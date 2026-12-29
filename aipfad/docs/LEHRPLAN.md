# Lehrplan

Vollständiges Zielbild von AIPfad (20 Stufen) und ehrlicher Stand dieser
ersten Implementierungsrunde. Qualität vor Quantität: diese Runde baut vier
Stufen zu voller Tiefe (echte Lektionen, Aufgaben, Labs, Tests), statt alle
20 oberflächlich anzureißen.

**Heutiger Umfang (23.12.2026):** 23 Module, 106 Lektionen, 424 Aufgaben. Jede
Lektion hat vier Aufgaben mit abnehmender Hilfe. Die Zahlen in den Abschnitten
unten gelten für den Zeitpunkt der jeweiligen Ausbaustufe. Zehn ältere Module
haben am 23.12.2026 zusammen 75 Aufgaben dazubekommen (siehe
`docs/LERNERLEBNIS.md` im Hauptordner, Etappe 2).

## Gebaut in dieser Ausbaustufe

| Stufe | Titel                              | Umfang                                                                                                                                                              |
| ----- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Orientierung                       | 3 Lektionen, Placement-Instrument (im Onboarding eingehängt)                                                                                                        |
| 1     | Technischer Arbeitsplatz (kompakt) | 3 Lektionen, Terminal-Simulator-Übung + eigenständiges Terminal-Lab                                                                                                 |
| 4     | LLM-Grundlagen                     | 4 Lektionen (Tokens/Tokenisierung, Embeddings/Aufmerksamkeit, Training/Inferenz/Kontextfenster, Nachrichtenrollen/Halluzination), Tokenizer-Lab, Kontextfenster-Lab |
| 5     | Prompting-Grundlagen               | 3 Lektionen (Ziel/Kontext, Constraints/Beispiele, Zerlegung/Iteration), Prompt-Reparatur-Lab                                                                        |

**Zusammen:** 13 Lektionen, 17 Aufgaben über 8 Aufgabentypen der Achse
`ExerciseType` (SINGLE_CHOICE, MULTIPLE_CHOICE, ORDERING, FILL_IN,
SCENARIO_DECISION, TERMINAL_SIMULATION, PROMPT_REPAIR, TRANSFER), 4 Labs,
17 Konzepte, 1 Kurs. Die Zahl nannte vorher sechs und zählte acht auf; die
Interaktionsform (`payload.kind`) ist zudem eine andere Achse als der
didaktische Aufgabentyp. Vollständige Infrastruktur: Auth, Mastery/Scheduling/Hints,
Content-Validator, Pfad, Bibliothek, Übungslauf, Wiederholung, Fortschritt,
Wissenslandkarte, Nachschlagen, Glossar, Setup-Center.

## Bewusst nicht gebaut (mit Begründung)

| Stufe/Bereich                         | Warum noch nicht                                                                                                                                                                                                                        |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2 — Git & GitHub                      | **In Ausbaustufe 2 umgesetzt.** Zwei Module (Git-Grundlagen, Zusammenarbeit) mit 13 Lektionen und drei Labs: Git-State, Branch, Merge-Konflikt. Siehe unten "Stand der Umsetzung".                                                      |
| 3 — AI/ML/Deep-Learning-Grundlagen    | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 3"), mit eigenem Modell-Labor. Baut auf Stufe 4 (LLM-Grundlagen) auf und steht in allen Pfaden außer dem für Entscheider:innen.                                                  |
| 6 — HTTP & APIs                       | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 6"). Grundlage für Stufe 7.                                                                                                                                                      |
| 7 — AI-APIs & SDKs                    | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 7"), anbieterneutral und mit Anbieterdokumentation belegt. Grundlage für den Praxisteil von Stufe 8.                                                                             |
| 8 — Structured Outputs & Tool Calling | **Umgesetzt**: Offline-Grundlagen (LP-11A) und Praxisteil (siehe unten "Stand der Umsetzung: Stufe 8, Praxisteil"). Grundlage für Stufe 11.                                                                                             |
| 9 — Embeddings (volle Tiefe)          | **In LP-10A umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 9"). RAG bleibt bewusst Stufe 10.                                                                                                                                      |
| 10 — RAG                              | **In LP-10B umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 10"). Didaktische Pipeline ohne Modell, Embedding-API oder Vektordatenbank.                                                                                            |
| 11 — Agents                           | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 11"). Grundlage für Stufe 12.                                                                                                                                                    |
| 12 — MCP                              | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 12").                                                                                                                                                                            |
| 13 — AI-Coding                        | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 13"), mit eigenem Code-Labor. Baut auf Git/GitHub (Stufe 2) auf und steht nur im Pfad für Entwickler:innen.                                                                      |
| 14 — CI/CD                            | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 14"), mit eigenem Pipeline-Labor. Baut auf Git/GitHub (Stufe 2) auf und steht nur im Pfad für Entwickler:innen.                                                                  |
| 15 — Evaluationen                     | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 15"), mit eigenem Mess-Labor.                                                                                                                                                    |
| 16 — AI-Sicherheit (eigene Stufe)     | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 16"), mit eigenem Sicherheits-Labor.                                                                                                                                             |
| 17 — DACH AI-Governance               | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 17"), mit eigenem Governance-Labor. Rechtsstand 17.12.2026, nächste Prüfung 17.03.2027.                                                                                          |
| 18 — Production AI/LLMOps             | Baut auf einem funktionierenden AI-Gateway auf (siehe unten).                                                                                                                                                                           |
| 19 — Advanced                         | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 19"), mit eigener Modell-Werkstatt. Ausdrücklich optional: steht am Ende des Kurses und nur im ganzen Kurs, in keinem zugeschnittenen Pfad.                                      |
| 20 — Enterprise AI                    | **Umgesetzt** (siehe unten "Stand der Umsetzung: Stufe 20"), mit eigenem Enterprise-Labor. Rechtsstand des Abschnitts zum Anbieter 17.12.2026, nächste Prüfung 17.03.2027.                                                              |
| Organisationen/Kohorten               | Bewusst gestaffelt: ohne Unternehmenseinsatz gibt es nichts zu verwalten. Siehe `docs/ENTERPRISE-ROADMAP.md` (E08, E08B, E11A–C).                                                                                                       |
| Live-AI-Gateway/Playground            | Bewusst kein Live-Aufruf in Runde 1 (siehe `docs/CONTENT-POLICY.md`) — vermeidet Kosten, Secrets und Datenübertragung, bis eine dedizierte Gateway-Architektur (Provider-Abstraktion, Rate-Limits, Kostenbudget, Einwilligung) ansteht. |
| Vollständiges Admin-Content-Studio    | Nur Lesebereich/Validator vorbereitet (`domain/content/schema.ts#validateCourseGraph`); Bearbeitungsformulare sind ein späterer Schritt.                                                                                                |
| Rollenbasierte Tracks                 | Setzt mehr Inhalt über mehrere Stufen voraus, um sinnvoll zu filtern.                                                                                                                                                                   |
| Projekte/Capstone                     | `Project`/`ProjectSubmission` sind bewusst nicht modelliert — ergeben erst ab mehreren Modulen Sinn.                                                                                                                                    |
| Nicht-macOS Setup-Center              | Diese Runde deckt macOS ab (Entwicklungsumgebung); Windows/Linux folgen.                                                                                                                                                                |
| PWA                                   | Nicht übernommen — noch keine Offline-relevante Funktion in dieser Ausbaustufe.                                                                                                                                                         |

## Nächste sinnvolle Ausbauschritte (Reihenfolge nach Nutzen)

1. ~~**Placement ins Onboarding einhängen.**~~ **Erledigt.** Der Ablauf in
   `app/onboarding/` führt durch Einstellungen, die freiwillige Einstufung
   und speichert beides in einem Schritt. Offen bleibt daraus die feinere
   Markierung je Lektion: `evaluatePlacement()` berechnet
   `demonstratedConceptSlugs`, gespeichert wird das noch nicht — dafür
   bräuchte es eine eigene Spalte oder Tabelle.
2. ~~**Zwölf Quellenangaben brauchen das Präfix `pythonpfad/`.**~~
   **Erledigt in E01A.** Die übernommenen Kommentare verweisen jetzt
   ausdrücklich auf `pythonpfad/docs/…`; auch Fundstellen, deren
   Abschnittsnummer in AIPfad zufällig existiert, zeigen damit nicht mehr auf
   das falsche Thema.

3. ~~**Stufe 2 (Git & GitHub).**~~ **Erledigt in Ausbaustufe 2.** Größter fachlicher Hebel: Voraussetzung für
   AI-Coding, CI/CD und einen Großteil der praktischen Übungen.
4. ~~**Stufe 3**~~ **Erledigt** als Modul „Maschinelles Lernen: wie
   Modelle aus Daten lernen“ mit eigenem Modell-Labor.
5. ~~**AI-Sicherheit als eigene Stufe**~~ **Erledigt** als Stufe 16
   („KI-Sicherheit“).
6. ~~**Governance/EU-AI-Act**~~ **Grundlagen erledigt in LP-12** („KI
   verantwortungsvoll einsetzen“, Primärquellen geprüft am 02.12.2026).
   Die Vertiefung für Einsätze in Personal, Kredit und Bildung ist Stufe 17.
   Offen bleiben die Pflichten für Anbieter und die Einzelheiten ab 02.12.2027,
   sobald die Leitlinien der Kommission dazu beschlossen sind.
7. **Organisationen/Kohorten**, wenn ein Unternehmenseinsatz ansteht.

## Stand der Umsetzung: Ausbaustufe 2 (Git & GitHub)

Umgesetzt sind zwei Module mit dreizehn Lektionen:

**Git — die Grundlagen** (7 Lektionen): warum Versionsverwaltung, die drei
Orte einer Datei, Commits schreiben, Diff und Verlauf lesen, Branches als
Zeiger, Fast-Forward gegen Merge-Commit, Merge-Konflikte auflösen.

**Git & GitHub — zusammenarbeiten** (6 Lektionen): Repositories an zwei
Orten, `fetch` ist nicht `pull`, GitHub ist nicht Git, der Weg eines Pull
Requests, Durchsicht und automatische Prüfungen, sicher zurück zu einem
guten Stand.

Drei deterministische Labs ohne echte Shell und ohne echtes Git:
`git-state-lab` (die drei Orte im Zusammenspiel), `branch-lab` (Commit-Graph,
Verzweigen, beide Merge-Arten) und `merge-conflict-lab` (Marker lesen, Stelle
für Stelle entscheiden, auflösen → vormerken → committen).

Die Befehlsreferenz im Nachschlagebereich deckt Git und die GitHub CLI ab;
jeder Eintrag nennt Wirkbereich, Gefährdungsstufe, Reversibilität und
Netzwerkbedarf.

### Bewusst noch nicht enthalten

`git rebase`, `cherry-pick`, `bisect`, `stash` und `tag` sind in der
Befehlsreferenz erklärt, aber nicht als eigene Lektionen ausgearbeitet — sie
gehören didaktisch hinter einen sicheren Umgang mit den Grundlagen. Ebenso
GitHub-Themen wie Branch Protection, CODEOWNERS, Secrets, Environments,
Deployments und Dependabot: Sie sind im Lernstoff eingeordnet, aber nicht
vertieft. Das ist Stoff für eine spätere Stufe, nicht ein Versehen.

## Stand der Umsetzung: Stufe 9 (LP-10A, Embeddings & semantische Suche)

Ein Modul mit vier Lektionen und dreizehn bewertbaren Aufgaben, angehängt
an das Ende des Kurses (die Reihenfolge bestehender Module bleibt
unverändert). Es setzt die Grundidee aus Stufe 4 voraus und wiederholt sie
nicht:

1. **Vektoren und Embeddings** — Text als Zahlenvektor, Dimensionen,
   Token- gegen Text-Embedding, Grenzen und Fehlerquellen.
2. **Ähnlichkeit berechnen** — Skalarprodukt, Vektorlänge,
   Kosinusähnlichkeit von Hand; warum Ähnlichkeit keine Wahrheit ist.
3. **Semantisches Retrieval** — Ablauf, Top-k, Schwelle, Schlüsselwort-
   gegen semantische Suche, Umgang mit fehlenden Treffern.
4. **Retrieval richtig beurteilen** — Relevanz gegen Ähnlichkeit, False
   Positives/Negatives, Precision und Recall, Chunking, Wahl eines anderen
   Verfahrens.

Neun neue Konzepte hängen über `embedding` am bestehenden Graphen. Dazu das
Lab **„Semantische Suche verstehen"** (`SEMANTIC_RETRIEVAL`, additive
Migration `20261107120000_semantic_retrieval_lab`): Anfrage und Suchbestand
wählen, didaktische Beispielvektoren ansehen, Kosinusähnlichkeit samt
Rechenweg, Rangliste, Top-k von 1 bis 5, Schwelle, Treffer mit Quelltext,
ein bewusst irreführender Treffer und zwei inhaltliche Entscheidungen, ohne
die sich das Lab nicht abschließen lässt. Die Mathematik liegt rein in
`src/domain/retrieval/`.

### Bewusst noch nicht enthalten

Kein vollständiges RAG, keine echte Embedding-API, keine Vektordatenbank,
keine LLM-Generierung, keine Modellnamen, Preise oder API-Parameter.
Hybride Suche und Re-Ranking sind als Begriff angerissen (Lektion 4), nicht
als eigenes Verfahren ausgearbeitet.

## Stand der Umsetzung: Stufe 10 (LP-10B, RAG – Wissen mit Quellen nutzen)

Ein Modul mit vier Lektionen und dreizehn bewertbaren Aufgaben, angehängt
hinter Stufe 9. Es setzt Kosinusähnlichkeit, Ranking und Top-k voraus und
wiederholt sie nicht:

1. **Von Dokumenten zu Chunks** — Aufbereitung, Chunk-Größe, Overlap,
   Trennstellen, Metadaten und Quellen, Kontextverlust.
2. **Retrieval für RAG** — Pipeline, Top-k, Relevanz gegen Ranking-Score,
   Quellenidentifikation.
3. **Kontext und belegte Antworten** — Kontextbudget, Auswahl und
   Reihenfolge, Quellenbelege, „nicht genügend Informationen".
4. **RAG-Fehler erkennen** — erfundene Quellen, veraltete und
   widersprüchliche Dokumente, unvollständige Antworten, zerschnittene
   Belege, Retrieval- gegen Antwortqualität, Evaluation.

Acht neue Konzepte hängen über `chunking` an Stufe 9 und über
`halluzination` an Stufe 4. Dazu das **RAG-Pipeline-Lab** (`RAG_PIPELINE`,
additive Migration `20261108120000_rag_pipeline_lab`).

### Was echt und was simuliert ist

| Baustein                                   | Stand                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Chunking nach Sätzen mit Größe und Overlap | echte, deterministische Rechnung (`domain/rag/chunking.ts`)                                 |
| Ranking und Top-k                          | echte Rechnung, unverändert aus LP-10A (`domain/retrieval/`)                                |
| Kontextauswahl unter Budget                | echte Rechnung (`domain/rag/kontext.ts`)                                                    |
| Belegprüfung und Evaluation                | echte Rechnung gegen redaktionelle Belegverweise (`domain/rag/antwort.ts`, `evaluation.ts`) |
| Satzvektoren                               | **simuliert**: didaktische Beispielvektoren, kein Embedding-Modell                          |
| Chunk-Vektor                               | **vereinfacht**: Summe der Satzvektoren                                                     |
| Kontextbudget                              | **simuliert**: Wort-Einheiten, keine Tokens eines Modells                                   |
| Antwort                                    | **simuliert**: vorgegebene Aussagen mit verknüpften Belegen, keine generierte Antwort       |

### Bewusste didaktische Vereinfachungen

Chunks bestehen aus ganzen Sätzen. Ein Beleg zählt nur, wenn alle Sätze
seiner Belegsgruppe im selben Chunk stehen — zwei getrennte Chunks werden
nicht zusammengelesen. Das Budget überspringt einen zu großen Chunk und lässt
kleinere nachrücken. Widerspruch und Veraltung sind redaktionell markiert,
nicht erkannt.

### Offen für einen produktiven Einsatz

Echte Embeddings und ein Vektorindex, ein Modellaufruf mit Belegpflicht,
Zugriffsrechte je Dokument, automatische Versionierung des Bestands, eine
Evaluationsmenge aus echten Fragen und ein Schutz gegen Anweisungen in
Dokumenttexten (Prompt Injection) gehören nicht zu diesem Lernmodul.

## Stand der Umsetzung: Stufe 6 (HTTP & APIs)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben, eingeschoben
zwischen Stufe 10 (RAG) und den Offline-Grundlagen des Tool Callings: Wer weiß,
wie ein Programm ein anderes fragt, versteht danach, was ein Werkzeugaufruf
auslöst. Es kommt ohne Terminal aus und gehört deshalb auch in den Pfad für
Product- und Business-Rollen.

1. **Anfrage und Antwort** — Client, Server, Aufbau einer URL, jede Anfrage
   steht für sich.
2. **Methoden und Statuscodes** — GET, POST, PUT, DELETE; Erfolg, Fehler der
   Anfrage, Fehler des Servers.
3. **Header und JSON lesen** — Content-Type, Aufbau von JSON, typische
   Schreibfehler, 400 gegen 415 gegen 422.
4. **API-Schlüssel sicher verwenden** — 401 gegen 403, Ablage, geringste
   Rechte, Vorgehen nach einer Veröffentlichung.
5. **Fehler, Grenzen, Wiederholungen** — 429 und Retry-After, längere Pausen,
   Idempotenz, verlorene Antworten.

Neun neue Konzepte, von `http-anfrage-und-antwort` bis `sicher-wiederholen`.
Dazu das **HTTP-Labor** (`HTTP_API`, additive Migration
`20261216190000_http_api_lab`): Anfragen an eine erfundene Auftrags-API
zusammensetzen, die Antwort als HTTP-Text lesen und vier fehlerhafte Anfragen
zum Erfolg bringen. In der vierten Aufgabe geht die Antwort auf ein POST
verloren; wer blind wiederholt, legt den Auftrag doppelt an und räumt ihn
wieder auf. Der Simulator (`src/domain/http-api/simulator.ts`) ist eine reine
Rechnung ohne Netzwerk.

### Bewusst noch nicht enthalten

Keine echten Anfragen, kein Terminal-Werkzeug wie `curl`, kein OAuth, keine
Webhooks. Streaming und KI-APIs behandelt Stufe 7.

## Stand der Umsetzung: Stufe 7 (KI-APIs & SDKs)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben, zwischen Stufe 6
und den Offline-Grundlagen des Tool Callings. Es braucht weder Terminal noch
Programmierkenntnisse noch ein Konto bei einem Anbieter und gehört deshalb auch
in den Pfad für Product- und Business-Rollen.

1. **Eine Anfrage an ein Sprachmodell** — Modell, Nachrichten mit Rollen,
   Obergrenze; der Verlauf geht jedes Mal mit.
2. **Warum die Antwort endet** — Stoppgrund, abgeschnittene und abgelehnte
   Antworten, 200 heißt nicht vollständig.
3. **Token, Kosten und Grenzen** — Eingabe und Ausgabe getrennt rechnen,
   gleichbleibender Anfang für den Zwischenspeicher, Token je Minute.
4. **Antworten im Strom** — wann Streaming hilft, Fehler nach dem 200, erst
   nach dem Abschluss weiterarbeiten.
5. **SDK und Modellversion** — was ein SDK abnimmt, vervielfachte
   Wiederholungen, Schlüssel nie im Browser, Modellwechsel mit eigenen
   Beispielen.

Acht neue Konzepte, von `ki-api-anfrage` bis `modellversion-festlegen`. Dazu das
**KI-API-Labor** (`AI_API`, additive Migration `20261216230000_ki_api_lab`):
vier Anfragen an ein erfundenes Sprachmodell in Ordnung bringen. Die Lernenden
wählen Modell, Obergrenze und mitgeschickte Nachrichten und lesen Stoppgrund,
Verbrauch und Kosten. Der Simulator (`src/domain/ki-api/simulator.ts`) ist eine
reine Rechnung; es antwortet kein Modell.

### Bewusst noch nicht enthalten

Keine echten Aufrufe, kein Beispielcode für ein bestimmtes SDK, keine Bilder oder
Audio, keine Stapelverarbeitung, keine Preisliste und kein Modellvergleich. Echte
Modellnamen und Preise veralten in Wochen; die Lektionen sagen stattdessen, wo
man sie nachliest. Aufrufe mit Werkzeugen behandelt der Praxisteil von Stufe 8.

## Stand der Umsetzung: Stufe 8, Praxisteil (Tool Calling in der Praxis)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben direkt hinter den
Offline-Grundlagen. Es setzt „KI-APIs & SDKs“ und die Offline-Grundlagen voraus,
braucht aber weder Terminal noch Programmierkenntnisse noch ein Konto bei einem
Anbieter. Es gehört deshalb auch in den Pfad für Product- und Business-Rollen.

1. **Die Antwortform vorgeben** — Schema in der Anfrage statt Bitte im Prompt;
   Form, Vollständigkeit und Inhalt sind drei verschiedene Prüfungen.
2. **Ein Werkzeug gut beschreiben** — wann es passt und wann nicht, feste Werte,
   genannte Formate, nichts abfragen, was das Programm schon weiß.
3. **Die Werkzeugschleife** — Aufruf, Ausführung, Ergebnis mit Kennung, nächste
   Anfrage; Grenze für Runden und Zeit.
4. **Mehrere Aufrufe und Fehler** — gleichzeitig oder nacheinander, zu jedem
   Aufruf ein Ergebnis, Fehler mit einem Satz, der weiterhilft.
5. **Aufrufe mit Wirkung absichern** — Rechte der angemeldeten Person,
   Bestätigung im Programm, Kennung gegen doppelte Ausführung.

Neun neue Konzepte, von `antwortschema-vorgeben` bis `bestaetigung-vor-wirkung`.
Dazu das **Werkzeug-Labor** (`werkzeug-labor`): vier Aufgaben, in denen die
Lernenden das Programm zwischen Modell und Werkzeugen einstellen und an
Testfällen ablesen, was noch schiefgeht. Die Abläufe sind redaktionell
vorgegeben (`src/domain/tool-calling/schleife.ts`); kein Modell antwortet und
kein Werkzeug läuft. Das Labor nutzt die vorhandene Lab-Art `TOOL_CALLING` und
unterscheidet sich über `betriebsart`. Es braucht keine Migration.

### Bewusst noch nicht enthalten

Keine echten Aufrufe und kein Beispielcode für ein bestimmtes SDK. Werkzeuge, die
der Anbieter selbst ausführt (etwa Websuche), kommen nur in einem Satz vor.
Längere eigenständige Abläufe behandelt Stufe 11, angebundene Werkzeugserver
behandelt Stufe 12 (MCP).

## Stand der Umsetzung: Stufe 11 (KI-Agenten)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben direkt hinter „Tool
Calling in der Praxis“, auf dem es aufbaut. Auch hier braucht es weder Terminal
noch Programmierkenntnisse noch ein Konto bei einem Anbieter. Das Modul gehört
deshalb auch in den Pfad für Product- und Business-Rollen.

1. **Fester Ablauf oder Agent?** — wer den nächsten Schritt bestimmt, die
   einfachste Lösung zuerst, nur die offene Stelle abgeben.
2. **Ein Auftrag mit klarem Ende** — Ziel, Bedingungen, Grenzen, Ergebnis und
   Ausweg; „fertig“ ist eine Behauptung, die etwas anderes prüft.
3. **Lange Läufe im Griff behalten** — Zwischenstand außerhalb des Verlaufs,
   Weitermachen nach einem Abbruch, Teilaufträge mit vollständigem Auftrag.
4. **Grenzen, Freigaben und Abbruch** — Rechte und Budget im Programm, wenige
   Freigaben an den richtigen Stellen, Zwischenstand statt Abbruch.
5. **Läufe nachlesen und bewerten** — der erste falsche Schritt im Protokoll,
   eine feste Sammlung echter Fälle, jeder mehrmals.

Zehn neue Konzepte, von `fester-ablauf` bis `agenten-bewerten`. Dazu das
**Agenten-Labor** (`agenten-labor`): vier Aufgaben zu Auftrag, langen Läufen,
Rechten samt Budget und Freigaben. Es nutzt Technik, Lab-Art und Konfiguration
des Werkzeug-Labors und besteht nur aus neuen Daten. Es braucht keine Migration,
und die Fassung davor kann die Datenbank weiter lesen.

### Bewusst noch nicht enthalten

Kein Framework, kein Beispielcode und kein echter Agent. Mehrere Agenten kommen
nur als abgegebener Teilauftrag vor; weitere Formen ihrer Zusammenarbeit sind
bisher keiner Stufe zugeordnet. Angebundene Werkzeugserver behandelt Stufe 12 (MCP),
Angriffe auf Assistenten Stufe 16. Messreihen mit Kennzahlen gehören zu Stufe 15.

## Stand der Umsetzung: Stufe 12 (MCP)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben direkt hinter
„KI-Agenten“, auf dem es aufbaut. Es erklärt das Model Context Protocol aus der
Sicht von Menschen, die Server auswählen, zuschneiden und verantworten. Terminal,
Programmierkenntnisse und ein Konto bei einem Anbieter braucht es nicht. Das Modul
gehört deshalb auch in den Pfad für Product- und Business-Rollen.

1. **Ein Anschluss für viele** — wozu der Standard dient, wer Anwendung, Modell und
   Server ist, und dass MCP nichts über die Vertrauenswürdigkeit eines Servers sagt.
2. **Was ein Server anbietet** — Werkzeuge, Ressourcen und Vorlagen; Werkzeuge nach
   Aufgaben statt nach Schnittstellen; Regeln setzt der Server durch.
3. **Auf deinem Rechner oder im Netz?** — wo der Server läuft, wohin die Daten
   gehen, Anmeldung je Person und Rechte, die erst bei Bedarf wachsen.
4. **Einen fremden Server prüfen** — Herkunft, was ein Verzeichniseintrag belegt,
   Beschreibungen als fremder Text, Anhalten bei einer geänderten Werkzeugliste.
5. **Viele Server, klare Regeln** — wenige Werkzeuge je Aufgabe, Vertrauliches und
   Fremdes trennen, eine Liste freigegebener Server mit Verantwortlichen.

Zehn neue Konzepte, von `mcp` bis `server-freigabeliste`. Dazu das **MCP-Labor**
(`mcp-labor`): vier Aufgaben zu Zuschnitt, Anmeldung samt Rechten, geänderter
Werkzeugliste und Trennung zweier Server. Es nutzt Technik, Lab-Art und
Konfiguration des Werkzeug-Labors und besteht nur aus neuen Daten. Es braucht
keine Migration, und die Fassung davor kann die Datenbank weiter lesen.

### Bewusst noch nicht enthalten

Kein echter Server, kein Beispielcode und keine Anleitung für ein bestimmtes
Produkt. Nachrichtenformat, Transportwege und Einzelheiten der Anmeldung kommen
nicht vor: Sie ändern sich mit den Fassungen des Standards und betreffen nur, wer
selbst einen Server programmiert. Angriffe und ihre Abwehr vertieft Stufe 16.

## Stand der Umsetzung: Stufe 15 (Evaluationen)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben. Es steht im Kurs
hinter „KI-Sicherheit“, setzt aber nur RAG und die Grundlagen des Tool Calling
voraus. Wie dort kommen die Begriffe Agent und MCP in Lektionen und Labor nicht vor,
damit das Modul auch in den Pfad für Governance und Compliance gehört.

1. **Was heißt hier gut?** — echte Antworten lesen, Fehler sortieren, daraus
   Prüffragen machen, auf die es nur Ja oder Nein gibt.
2. **Die richtigen Fälle** — Alltag, seltene teure Fälle und unlösbare Fragen; ein
   Teil bleibt bis zum Schluss zurückgelegt; was eine Bestenliste aussagt.
3. **Wer bewertet?** — Programm, Mensch oder zweites Modell; ein Modell als Prüfer
   zuerst mit Menschen vergleichen und schlechte Antworten getrennt zählen.
4. **Zahlen richtig lesen** — Gruppen hinter dem Durchschnitt, Zufall bei wenigen
   Fällen, gekippte Fälle in beide Richtungen, was null Fehler bedeuten.
5. **Entscheiden und dranbleiben** — Schwelle vor der Messung, Stichprobe im
   Betrieb, neue Fehler kommen in die Sammlung.

Zehn neue Konzepte, von `fehleranalyse` bis `laufende-messung`. Dazu das
**Mess-Labor** (`mess-labor`): vier Aufgaben zu Testsammlung, Bewertung, Vergleich
zweier Fassungen und Freigabe. In jeder scheitert auch eine zu strenge, zu teure oder
einseitige Wahl. Es besteht nur aus neuen Daten für die Technik des Werkzeug-Labors.
Es braucht keine Migration, und die Fassung davor kann die Datenbank weiter lesen.

### Abgrenzung

Das Modul vertieft, was andere Stufen nur anreißen: Precision und Recall stehen in
Stufe 10, wiederholte Läufe eigenständiger Abläufe in Stufe 11, der Angriffstest in
Stufe 16.

### Bewusst noch nicht enthalten

Keine Formeln für Konfidenzintervalle und keine Rechnung zur nötigen Fallzahl, nur die
Faustregel „drei geteilt durch die Zahl der Fälle“. Keine Werkzeuge oder Plattformen
für Evaluationen und kein Code dafür. Automatische Läufe bei jeder Änderung gehören zu
Stufe 14, Überwachung und Alarme im Betrieb zu Stufe 18.

## Stand der Umsetzung: Stufe 16 (KI-Sicherheit)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben. Es steht im Kurs
hinter „MCP“, setzt aber nur RAG und die Grundlagen des Tool Calling voraus. Die
Begriffe Agent und MCP kommen in Lektionen und Labor nicht vor. So gehört das Modul
in den Pfad für Product- und Business-Rollen und auch in den für Governance und
Compliance. Terminal und Programmierkenntnisse braucht es nicht.

1. **Anweisung oder Inhalt?** — warum ein Modell Anweisungen aus fremdem Text
   befolgt, warum sich das nicht ganz verhindern lässt, wo fremder Text hereinkommt.
2. **Drei Zutaten, ein Schaden** — fremder Text, Vertrauliches und eine Wirkung
   zusammen sind gefährlich; Daten gehen auch über Bilder, Links und Suchanfragen
   hinaus.
3. **Was das Modell weiß, kann es verraten** — Rechte vor der Suche prüfen, keine
   Geheimnisse in der Systemnachricht.
4. **Schutz in Schichten** — was eine Täuschung seltener macht und was ihren Schaden
   begrenzt; fremden Text getrennt lesen und nur feste Felder weitergeben.
5. **Testen und vorbereitet sein** — Angriffstest mit Wiederholungen und normalen
   Anfragen, danach der Ablauf bei einem Vorfall: anhalten, sichern, verstehen,
   reparieren.

Zehn neue Konzepte, von `prompt-injection` bis `ki-vorfall`. Dazu das
**Sicherheits-Labor** (`sicherheits-labor`): vier Aufgaben zu versteckten Ausgängen,
Rechten bei der Suche, Schutzschichten und Angriffstest. In jeder scheitert auch ein
zu strenger oder einseitiger Schutz. Es nutzt Technik, Lab-Art und Konfiguration des
Werkzeug-Labors und besteht nur aus neuen Daten. Es braucht keine Migration, und die
Fassung davor kann die Datenbank weiter lesen.

### Bewusst noch nicht enthalten

Keine echten Angriffstexte und keine Anleitung zum Umgehen von Schutzmaßnahmen.
Angriffe auf das Training, vergiftete Trainingsdaten und die Lieferkette von
Modellen kommen nicht vor: Sie betreffen vor allem, wer selbst Modelle trainiert
oder betreibt. Welche Meldepflicht im Einzelfall gilt, sagt die Lektion nicht,
sondern wer darüber entscheidet. Kennzahlen und Messreihen gehören zu Stufe 15.

## Stand der Umsetzung: Stufe 17 (DACH AI-Governance)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben. Es steht am Ende des
Kurses, setzt aber nur „KI verantwortungsvoll einsetzen“ voraus. Begriffe aus späteren
Modulen kommen nicht vor. Deshalb gehört es auch in den kurzen Pfad für
Entscheider:innen, der damit von vier auf fünf Module wächst.

1. **Was gilt, und was ist nur ein Rat?** — Fakt, Auslegung und Empfehlung trennen,
   ein KI-Verzeichnis anlegen, Behauptungen an der Fundstelle prüfen.
2. **Rolle und Risiko bestimmen** — der Zweck entscheidet, nicht das Werkzeug; die
   Ausnahmen für Hilfsaufgaben; wann aus einem Betreiber ein Anbieter wird.
3. **Wer entscheidet wirklich?** — automatisierte Entscheidungen nach Art. 22 DSGVO,
   Prüfung oder bloßer Stempel, verständliche Gründe.
4. **Vor dem Start die Richtigen fragen** — Vertrag mit dem Anbieter,
   Folgenabschätzung, Betriebsrat, Hinweis auf KI.
5. **Drei Länder und der Alltag danach** — Deutschland, Österreich und Schweiz im
   Vergleich, Zuständige, Stichproben, Vorgehen bei Fehlern.

Jedes ausgearbeitete Beispiel kennzeichnet seine Schritte mit „Fakt“, „Auslegung“ oder
„Empfehlung“. Jede Lektion und das Labor nennen den Rechtsstand. Zehn neue Konzepte, von
`fakt-auslegung-empfehlung` bis `governance-im-betrieb`.

Dazu das **Governance-Labor** (`governance-labor`): vier Aufgaben zu Einstufung, Prüfung
durch Menschen, Beteiligung vor dem Start und drei Ländern. In jeder scheitert auch eine
zu strenge oder zu teure Regel. Es besteht nur aus neuen Daten für die Technik des
Werkzeug-Labors. Es braucht keine Migration, und die Fassung davor kann die Datenbank
weiter lesen.

### Bewusst noch nicht enthalten

Keine Pflichten für Anbieter im Einzelnen, keine Vorlagen für Verträge oder
Folgenabschätzungen, keine Branchenregeln (Banken, Medizin, öffentlicher Dienst) und kein
Landesrecht. Das österreichische Durchführungsgesetz und die Schweizer Vorlage sind erst
angekündigt; die Lektionen nennen sie nur mit diesem Stand.

## Stand der Umsetzung: Stufe 20 (Enterprise AI)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben. Es steht hinter
„KI-Governance“ und setzt nur dieses Modul voraus. Begriffe aus den technischen Modulen
kommen nicht vor. Deshalb steht es in denselben Pfaden wie „KI-Governance“, auch im
kurzen Pfad für Entscheider:innen, der damit von fünf auf sechs Module wächst.

1. **Den richtigen Anfang wählen** — vom Problem her denken, Nutzen, Aufwand und Risiko
   zusammen vergleichen, prüfen, ob es ohne KI einfacher geht, vorher messen.
2. **Kaufen, anpassen oder selbst bauen?** — drei Wege, Gesamtkosten über drei Jahre
   samt Arbeitszeit, Verbrauch und Ausstieg.
3. **Den Anbieter prüfen, bevor du unterschreibst** — Nutzung der Daten, beteiligte
   Firmen, Nachweise statt Versprechen, den Ausstieg vor dem Einstieg ausprobieren.
4. **Klein erproben, dann für alle** — Ziel, Abbruchgrund und Stichtag vor dem Start,
   eine gemischte Gruppe, Einführung in Stufen mit Übung.
5. **Viele Einsätze im Blick behalten** — Schatten-KI mit einem besseren erlaubten Weg
   beantworten, Kosten je Einsatz, ein fester Rundgang, auch Beenden als Ergebnis.

Rechtliche Aussagen stehen nur in Lektion 3. Dort trägt jeder Schritt des
ausgearbeiteten Beispiels „Fakt“, „Auslegung“ oder „Empfehlung“, und die Lektion nennt
den Rechtsstand. Lektion 3 setzt auf „Vor dem Start die Richtigen fragen“ aus Stufe 17
auf und wiederholt den Vertrag nach Art. 28 DSGVO nicht. Zehn neue Konzepte, von
`anwendungsfall-auswaehlen` bis `ki-portfolio`. Alle Betriebe und Zahlen sind erfunden;
Unit-Tests rechnen jede Zahl nach.

Dazu das **Enterprise-Labor** (`enterprise-labor`): vier Aufgaben zu Auswahl,
Anbieterprüfung, Erprobung und Steuerung vieler Einsätze. In jeder scheitert neben der
zu lockeren auch eine zu strenge oder zu teure Wahl. Es besteht nur aus neuen Daten für
die Technik des Werkzeug-Labors. Es braucht keine Migration, und die Fassung davor kann
die Datenbank weiter lesen.

### Bewusst noch nicht enthalten

Keine Vorlagen für Ausschreibungen, Verträge oder Business Cases, keine Vergabe im
öffentlichen Dienst, keine Bilanzierung von Software und keine Preise echter Anbieter.
Wie viel KI-Projekte im Durchschnitt bringen oder wie oft sie scheitern, steht bewusst
nicht in den Lektionen: Dafür gibt es keine belastbaren Zahlen, die für jeden Betrieb
gelten. Die Aufsicht über KI im laufenden Betrieb (Kosten je Anfrage, Ausfälle,
Modellwechsel) gehört zu Stufe 18.

## Stand der Umsetzung: Stufe 13 (AI-Coding)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben. Es steht am Ende des
Kurses und setzt „Git & GitHub — zusammenarbeiten“ voraus: Commits, Pull Requests und
Durchsicht sind die Werkzeuge, mit denen ein Team Code aus einem KI-Assistenten im
Griff behält. Deshalb gehört es nur zum Pfad für Entwickler:innen.

1. **Den Auftrag zuschneiden** — Ziel mit prüfbarem Beispiel, der passende Kontext
   (Datei, Fehlermeldung, Version) und Grenzen für die Änderung.
2. **Vorschläge prüfen, bevor du sie übernimmst** — jede Zeile erklären können, dem
   Tonfall nicht trauen, erfundene Funktionen und Pakete, Blick ins offizielle Register.
3. **Tests als Abnahme** — Grenzfälle aus der Anforderung vor dem Code, grüne Tests, die
   wenig beweisen, und bei Rot den Code reparieren statt den Test.
4. **Kleine Schritte im Repository** — geprüfte Schritte als Commits, kleine Pull
   Requests, die Verantwortung bleibt bei der Person, die einreicht.
5. **Geheimnisse schützen und den Nutzen messen** — Schlüssel und Kundendaten außerhalb
   des Kontexts, Suche vor jedem Commit, Sperren statt nur Löschen, gemessene statt
   gefühlte Wirkung.

Keine Werkzeug-, Anbieter- oder Modellnamen und keine Paketnamen, die sich installieren
ließen; ein Unit-Test prüft beides. Die Zahlen zur Produktivität stammen aus einer
randomisierten Studie von 2025 mit 16 erfahrenen Entwickler:innen und stehen mit Jahr
und Größe da. Die Aufgabe dazu weist die Folgerung „KI macht langsamer“ ausdrücklich
zurück. Zehn neue Konzepte, von `code-auftrag` bis `nutzen-messen`. Quellen in
`docs/QUELLEN.md` (Stufe 13), Einstufung `EVOLVING`, nächste Prüfung 18.06.2027.

Dazu das **Code-Labor** (`code-labor`): vier Aufgaben zu Auftrag, Prüfung von
Vorschlägen, Tests und Auslieferung im Team. In jeder scheitert neben der zu lockeren
auch eine zu strenge Wahl, etwa ein Verbot aller fremden Pakete oder des Assistenten
selbst. Es besteht nur aus neuen Daten für die Technik des Werkzeug-Labors. Es braucht
keine Migration, und die Fassung davor kann die Datenbank weiter lesen.

### Bewusst noch nicht enthalten

Keine Anleitung für ein bestimmtes Werkzeug und keine Einrichtung einer
Entwicklungsumgebung. Lizenz- und Urheberrechtsfragen zu KI-Code behandelt das Modul
nicht; die Quelle von BSI und ANSSI klammert sie ebenfalls aus. Automatische Prüfungen
in der Pipeline (Scanner, Stückliste der Software) gehören zu Stufe 14. Assistenten, die
selbstständig viele Schritte im Repository ausführen, behandelt das Modul nicht eigens;
die Grundlagen dafür stehen in Stufe 11.

## Stand der Umsetzung: Stufe 14 (CI/CD)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben. Es steht am Ende des
Kurses hinter AI-Coding und setzt „Git & GitHub — zusammenarbeiten“ voraus: Commits,
Pull Requests und die automatischen Prüfungen daran sind der Anfang jeder Pipeline.
Deshalb gehört es nur zum Pfad für Entwickler:innen.

1. **Vom Commit zur Pipeline** — Stufen mit den schnellen Prüfungen vorn, langsame
   Tests verteilt statt nur nachts, die Beschreibung der Pipeline als Datei im
   Repository mit Durchsicht.
2. **Wenn die Pipeline rot ist** — ein roter Hauptzweig hat Vorrang: sofort reparieren
   oder die letzte Änderung zurücknehmen. Wackelige Tests untersuchen, statt sie neu zu
   starten oder zu löschen.
3. **Prüfungen, die mitlaufen** — fremde Pakete in fester Version mit Prüfsumme,
   Updates als eigener Pull Request. Änderungen an Prompt, Modellversion oder
   Einstellungen starten die Testsammlung gegen eine vorher festgelegte Schwelle.
4. **Die Pipeline selbst schützen** — Rechte je Schritt und nur für die Dauer des Laufs,
   Pull Requests von außen erst nach Freigabe, einmal bauen mit Stückliste und genau
   diesen Stand weiterreichen.
5. **Schrittweise ausliefern und messen** — erst ein kleiner Anteil, Vergleich an wenigen
   Kennzahlen, automatisch zurück. Tempo und Stabilität immer zusammen messen.

Keine Namen von Plattformen, Werkzeugen, Anbietern oder Modellen und keine echten
Paketnamen; ein Unit-Test prüft das. Die Angaben zu KI und Auslieferung stammen aus
einer großen Befragung von 2025 mit fast 5.000 Fachleuten und stehen mit Jahr und Größe
da. Die Lektion spricht von einem Zusammenhang, nicht von einer Ursache. Zehn neue
Konzepte, von `pipeline-stufen` bis `lieferkennzahlen`. Quellen in `docs/QUELLEN.md`
(Stufe 14), Einstufung `EVOLVING`, nächste Prüfung 21.06.2027.

Dazu das **Pipeline-Labor** (`pipeline-labor`): vier Aufgaben zu Aufbau, Rot und
wackeligen Tests, mitlaufenden Prüfungen und sicherem Ausliefern. In jeder scheitert
neben der zu lockeren auch eine zu strenge Wahl, etwa ein Lasttest vor jedem Merge, ein
Merge-Stopp für alle, wortgleiche Antworten oder zwanzig Kennzahlen. Es besteht nur aus
neuen Daten für die Technik des Werkzeug-Labors. Es braucht keine Migration, und die
Fassung davor kann die Datenbank weiter lesen.

### Bewusst noch nicht enthalten

Keine Anleitung für eine bestimmte Plattform und keine Pipeline-Datei zum Kopieren.
Signierte Herkunftsnachweise für gebaute Stände und Feature Flags kommen nicht vor. Der
Betrieb von KI in Produktion (Kosten je Anfrage, Ausfälle, Modellwechsel im laufenden
Betrieb) gehört zu Stufe 18. Keine Rechtsaussagen, auch nicht zu Pflichten rund um
Schwachstellen.

## Stand der Umsetzung: Stufe 3 (Maschinelles Lernen)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben. Es steht hinter „KI
verantwortungsvoll einsetzen“ und vor Git und setzt die LLM-Grundlagen voraus: Training
und Inferenz sind dort eingeführt, hier geht es eine Ebene tiefer. Ohne Code und ohne
Terminal. Es gehört zu allen Pfaden außer dem kompakten für Entscheider:innen.

1. **Regeln schreiben oder aus Beispielen lernen** — KI, maschinelles Lernen, Deep
   Learning und Sprachmodelle ineinander geordnet. Wann feste Regeln genügen, wann ein
   Modell aus Beispielen lernt, ob eine Kategorie oder eine Zahl herauskommt und ob es
   Beispiele mit richtiger Antwort braucht.
2. **Wie ein Modell lernt** — Fehlermaß, Gewichte und Gradientenabstieg, ein Schritt von
   Hand gerechnet. Die Lernrate an ihrem Verlauf erkennen: zu klein, passend, zu groß. Ein
   neuronales Netz als viele solche Gewichte in Schichten.
3. **Auswendig gelernt oder verallgemeinert?** — Trainings-, Validierungs- und Testdaten
   mit getrennten Aufgaben. Überanpassung und Datenlecks an ihren Zahlen erkennen.
4. **Fehlalarm oder übersehen** — die Wahrheitsmatrix, Trefferquote und Präzision, warum
   die Genauigkeit bei seltenen Fällen täuscht. Die Schwelle nach den Kosten der Fehler
   wählen.
5. **Daten prägen das Modell** — Lücken und alte Muster in den Daten treffen einzelne
   Gruppen. Werte je Gruppe statt nur gesamt, Messen nach dem Start, und was beim
   Anpassen eines großen Grundmodells mitkommt.

Keine Werkzeug-, Bibliotheks-, Anbieter- oder Modellnamen und keine Rechts- oder
Personalfragen; ein Unit-Test prüft das. Betriebe, Personen und Messwerte sind erfunden,
und jede Zahl in Beispielen, Rechenaufgaben und Labor ist nachgerechnet. Dreizehn neue
Konzepte, von `ki-ml-deep-learning` bis `vortraining-und-anpassung`. Quellen in
`docs/QUELLEN.md` (Stufe 3), Einstufung `STABLE`, nächste Prüfung 21.06.2027.

Dazu das **Modell-Labor** (`modell-labor`) mit eigener Lab-Art `ML_MODEL`. Die
Rechnungen laufen wirklich im Browser, an kleinen erfundenen Beispielen:

1. **Die passende Lernrate** — zehn Schritte Gradientenabstieg. Zu klein kommt nicht an,
   zu groß schaukelt sich auf.
2. **Auswendig oder verallgemeinert** — eine Kurve nach der Methode der kleinsten
   Quadrate, Grad 1 bis 8. Gewählt wird mit den Validierungsdaten. Die Testdaten zeigt
   das Labor erst nach der richtigen Wahl.
3. **Die Schwelle nach Kosten** — 40 Fälle, Wahrheitsmatrix und Kennzahlen je Schwelle.
   Die genaueste Schwelle ist nicht die günstigste.
4. **Daten für die Nachtschicht** — Fehler je Gruppe und gesamt. Ein guter Gesamtwert
   kann eine Gruppe verdecken.

Die Musterlösung bleibt auf dem Server, der Browser erhält nur Aufgaben und Daten. Die
Lab-Art braucht einen neuen Enum-Wert (rein additive Migration
`20261221180000_ml_model_lab`). Vor einer Rücknahme auf einen Stand ohne `ML_MODEL`
muss die Zeile `modell-labor` aus `labs` gelöscht werden, siehe
`docs/betrieb/MIGRATIONEN.md`.

### Bewusst noch nicht enthalten

Keine Formeln über eine Zeile hinaus, keine Ableitungen und kein Programmieren. Weitere
Verfahren (Entscheidungsbäume, Gruppenbildung im Detail, Verstärkungslernen) und eigene
Trainingsläufe gehören in eine Vertiefung. Fairnessmaße und ihre rechtliche Bewertung
behandelt das Modul nicht; die Grundlagen für den verantwortungsvollen Einsatz stehen in
LP-12 und Stufe 17. Der Betrieb von Modellen in Produktion gehört zu Stufe 18.

## Stand der Umsetzung: Stufe 19 (Fortgeschritten)

Ein Modul mit fünf Lektionen und zwanzig bewertbaren Aufgaben. Es ist ausdrücklich
optional und kein Anfänger-Kern. Es setzt maschinelles Lernen (Stufe 3), RAG (Stufe 10)
und Evaluationen (Stufe 15) voraus und steht deshalb am Ende des Kurses. In den
zugeschnittenen Pfaden fehlt es, im ganzen Kurs ist es dabei. Ohne Code und ohne
Terminal.

1. **Anpassen, nachschlagen oder besser fragen**: Prompt, Suche mit Quellen und
   Fine-Tuning nach Aufwand geordnet. Fine-Tuning prägt Form, Ton und Vorgehen. Fakten,
   die sich ändern oder belegt werden müssen, gehören in die Suche.
2. **Schlank anpassen mit Adaptern**: Ein Adapter trainiert zwei schmale Zusatzmatrizen
   und lässt das Grundmodell eingefroren. Gewichte von Hand gerechnet, den kleinsten Rang
   wählen, der reicht. Trainingsbeispiele sichten und alte Prüffälle wiederholen, weil
   Anpassen Gelerntes verdrängen kann.
3. **Kleiner, schneller, billiger: Modelle verkleinern**: Speicher aus Gewichten und Bits
   je Gewicht, mit Zuschlag für den Kontext. Quantisierung, Destillation und ein
   kleineres Modell je Aufgabe unterschieden.
4. **Länger nachdenken lassen**: Zwischenschritte und die Mehrheit aus mehreren Läufen,
   ihr Preis in Token und wann er sich lohnt. Eine schlüssige Begründung ist kein Beweis
   für eine richtige Antwort.
5. **Lange Kontexte, Bilder und Ton**: Inhalte in der Mitte eines langen Kontexts werden
   oft schlechter genutzt, deshalb wenig und sortiert mitgeben. Modelle für Bilder und
   Ton, ihre Fehler und Bilder als Einfallstor für untergeschobene Anweisungen.

Keine Werkzeug-, Bibliotheks-, Anbieter- oder Modellnamen, keine Namen einzelner
Verfahren aus Fachartikeln und keine Rechtsaussagen. Ein Unit-Test prüft das. Betriebe,
Personen und Messwerte sind erfunden, und jede Zahl in Beispielen, Rechenaufgaben und
Werkstatt ist nachgerechnet. Fünfzehn neue Konzepte, von `feinabstimmung` bis
`bilder-als-einfallstor`. Quellen in `docs/QUELLEN.md` (Stufe 19), Einstufung
`EVOLVING`, nächste Prüfung 22.06.2027.

Dazu die **Modell-Werkstatt** (`modell-werkstatt`) mit eigener Lab-Art
`MODEL_WORKSHOP`. Gerechnet wird im Browser, die Messwerte der Prüfungen sind erfunden:

1. **Der kleinste Rang, der reicht**: Gewichte und Anteil je Rang. Größere Ränge kosten
   ein Vielfaches für höchstens einen Treffer mehr.
2. **Passt es auf die Karte?**: Speicher je Stufe von 16 bis 3 Bit. Gelöst ist die
   Aufgabe nur, wenn das Modell passt und die Prüfung reicht.
3. **Eine klare Mehrheit**: neun erfundene Läufe derselben Frage. Gesucht sind die
   wenigsten Läufe mit klarer und richtiger Mehrheit.
4. **Wo steht der Beleg?**: Treffer je Stelle in einem Kontext aus neun Seiten. Anfang
   und Ende wirken stärker als die Mitte.

Die Musterlösung bleibt auf dem Server, der Browser erhält nur Aufgaben und Daten. Die
Lab-Art braucht einen neuen Enum-Wert (rein additive Migration
`20261222090000_model_workshop_lab`). Vor einer Rücknahme auf einen Stand ohne
`MODEL_WORKSHOP` muss die Zeile `modell-werkstatt` aus `labs` gelöscht werden, siehe
`docs/betrieb/MIGRATIONEN.md`.

### Bewusst noch nicht enthalten

Kein eigenes Training, keine echten Modelle und keine Rechenzeit auf fremden Rechnern.
Keine Formeln über eine Zeile hinaus. Lernen aus Bewertungen durch Menschen, das
Zusammenführen mehrerer Modelle und Fachmodelle für einzelne Branchen gehören in eine
spätere Vertiefung. Der Betrieb verkleinerter Modelle in Produktion gehört zu Stufe 18.

## LP-11A – Structured Outputs und Tool Calling (Offline-Grundlagen)

**Stand:** LP-11A ist im Integrationsbranch umgesetzt; die drei Lektionen und das Offline-Lab haben den redaktionellen Status `PUBLISHED`. Das bedeutet **nicht**, dass der Integrationsbranch produktiv ausgerollt oder die Enum-Migration in einer Produktionsdatenbank angewendet wurde. Die Stufen 6 (HTTP & APIs) und 7 (KI-APIs & SDKs) sowie der Praxisteil von Stufe 8 sind seit 16.12.2026 umgesetzt. Dieses Modul ist die Offline-Grundlage von Stufe 8, keine Anbieter-/SDK-Integration.

Das Modul enthält drei einführende Lektionen zu JSON-Ausgabeverträgen, Tool-Aufruf-Vorschlägen sowie der Vertrauensgrenze von Tool-Ergebnissen. Das interaktive Vertragslabor validiert Beispiel-JSON und erlaubte, ausschließlich lesende Werkzeugaufrufe; es führt **keine** echte Funktion aus. Es nutzt die bestehende Lab-Persistenz und ein zusätzliches Prisma-Enum `TOOL_CALLING`, dessen additive Migration vor einer späteren produktiven Bereitstellung notwendig wäre. Alle Ergebnisse sind deterministisch. Berechtigung, Fehler, Kosten und Bestätigung in der Werkzeugschleife behandelt der Praxisteil; eine reale Provider-Integration bleibt außerhalb des Lehrplans.

## LP-11B.2 – Nacharbeit am Offline-Vertragslabor

Die zusätzliche Offline-Lab-Station behandelt eine manipulierte
Tool-Rückgabe mit eingeschleuster Aufforderung. Die Lernenden entscheiden,
ob der Fundtext nur als untrusted Dateninhalt zu behandeln ist.
Eine KI- oder Werkzeugausführung findet nicht statt.

Doppelte JSON-Objektschlüssel werden in dieser didaktischen Variante
nicht still überschrieben, sondern abgelehnt. Die Redaktion behält
die Gültigkeitskennzeichen für Seed und Inhaltstest, der Browser
erhält jedoch nur die Projektionsfassung ohne erwartetGueltig.
Die erklärenden Beispieltexte sind bewusst öffentlich, nicht geheim.

Echte Aufrufe an Provider-APIs bleiben außerhalb des Scopes. Den Ablauf dazu
lehrt der Praxisteil von Stufe 8, ebenfalls ohne echtes Modell.

## LP-12 – KI verantwortungsvoll einsetzen

**Stand:** umgesetzt, Status `PUBLISHED`. Ein Modul mit vier Lektionen und
zwölf bewertbaren Aufgaben, eingeschoben **direkt hinter das Prompting**
(Position 5). Es kommt ohne Programmierkenntnisse aus und ist der
AI-Schritt von Weg B („Fachbereich & Team“) auf der Lernpfade-Startseite.
Gespeicherte Lernpfade sind Momentaufnahmen und bleiben unverändert; neue
Lernpfade enthalten das Modul an dieser Stelle.

1. **Was in den Prompt darf**: personenbezogene und besonders schutzwürdige
   Daten, Zugangsdaten, Geschäftsgeheimnisse, Pseudonymisierung ist keine
   Anonymisierung, nur freigegebene Werkzeuge.
2. **Ergebnisse prüfen und verantworten**: Prüfaufwand nach Folgen, Zahlen,
   Fristen und Zitate an der Quelle prüfen, Verantwortung bleibt beim
   Menschen.
3. **Die KI-Verordnung im Überblick**: Anbieter und Betreiber, verbotene
   Praktiken (Emotionserkennung am Arbeitsplatz), Hochrisiko-Bereiche
   (Anhang III, Pflichten ab 02.12.2027), Offenlegung von Deepfakes
   (Art. 50 Abs. 4).
4. **KI-Kompetenz im Unternehmen**: Art. 4 in der Fassung der Verordnung
   (EU) 2026/1744, wirksame Maßnahmen statt Rundmail.

Neue Konzepte: `vertrauliche-eingaben`, `menschliche-verantwortung`,
`ki-verordnung-risikostufen`, `ki-kompetenz`. Quellen und Prüftermine:
`docs/QUELLEN.md` (LP-12). Kein Lab: Die Inhalte sind Entscheidungen im
Arbeitsalltag, keine Technik zum Ausprobieren.
