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
(KI-APIs, siehe unten) oder Stufe 17 (Governance) unvermeidlich ist.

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

Für Stufe 7 (KI-APIs), Stufe 13 (AI-Coding) und Stufe 17 (Governance) wird
diese Datei um eine Tabelle mit Quelle, Abrufdatum und `nextReviewAt`
erweitert (siehe `CONTENT-POLICY.md#content-freshness`) — bevorzugt
Anbieterdokumentation und offizielle Rechtstexte, keine SEO-Blogposts, wo
Primärquellen existieren.

## LP-11A – JSON-Verträge und Tool Calling (Offline)

Die Beispiele lehren die allgemein überprüfbaren Prinzipien von JSON-Syntax, strikten Feldverträgen, serverseitiger Berechtigungsprüfung und der Trennung von Tool-Vorschlag und Tool-Ausführung. Sie stellen **keine** dokumentierte Anbieter-API, kein vollständiges JSON-Schema-Protokoll und keine Live-Modellantwort dar. Codequelle der didaktischen Regeln ist `src/domain/tool-calling/vertrag.ts`; die einzige erlaubte Beispiel-Funktion `suche_richtlinie` wird lediglich validiert, niemals ausgeführt. Die Primärquellen zu HTTP, KI-APIs und Werkzeugaufrufen stehen bei den Stufen 6, 7 und 8 (Praxisteil).

## LP-11B.2 – Zusätzliches Szenario und JSON-Duplikate

Das synthetische Quellenkürzel HR-URLAUB-SYNTHETISCH und der manipulierte
Suchauszug sind erfundene Lehrdaten.

Die Duplikatschlüssel-Prüfung ist eine bewusst strengere didaktische
Anwendungsregel als das Standardverhalten von JavaScript JSON.parse
(letzter Objektwert gewinnt). Sie behauptet nicht, dass jeder JSON-Parser
oder API-Anbieter doppelte Schlüssel zwingend ablehnen muss.

## Stufe 6 – HTTP & APIs

Einstufung `STABLE`: Die Normen ändern sich selten. Die Werkstatt-API, ihre
Felder, Regeln und Schlüssel sind erfunden; der Name `api.werkstatt.example`
liegt in der für Beispiele reservierten Zone `.example` (RFC 2606). Die
Prüfreihenfolge des Simulators (401 vor 405, 403, 404, 415, 400, 422) ist eine
didaktische Festlegung, keine Vorgabe der Norm.

| Quelle                                                                                | Verwendet für                                                                                                                                                                                                                                                                | Abgerufen  | Nächste Prüfung |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------- |
| [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html)               | Zustandslosigkeit (3.3), sichere und idempotente Methoden (9.2.1, 9.2.2), GET, POST, PUT, DELETE (9.3), Retry-After (10.2.3), Authorization (11.6.2), Statuscodes 200, 201, 204, 400, 401, 403, 404, 405, 415, 422, 503 (15), keine vertraulichen Angaben in Adressen (17.9) | 16.12.2026 | 16.12.2027      |
| [RFC 6585, Additional HTTP Status Codes](https://www.rfc-editor.org/rfc/rfc6585.html) | 429 Too Many Requests (4)                                                                                                                                                                                                                                                    | 16.12.2026 | 16.12.2027      |
| [RFC 8259, JSON](https://www.rfc-editor.org/rfc/rfc8259.html)                         | Bausteine und Schreibweise von JSON                                                                                                                                                                                                                                          | 16.12.2026 | 16.12.2027      |
| [RFC 3986, URI Generic Syntax](https://www.rfc-editor.org/rfc/rfc3986.html)           | Schema, Host, Pfad, Query (3)                                                                                                                                                                                                                                                | 16.12.2026 | 16.12.2027      |
| [RFC 6750, Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750.html)           | Schlüssel im Authorization-Header statt in der Adresse (2.1, 2.3)                                                                                                                                                                                                            | 16.12.2026 | 16.12.2027      |

Länger werdende Pausen mit Zufallsanteil, selbst gewählte Kennungen gegen
Doppel (Idempotenz-Schlüssel) und der Umgang mit veröffentlichten Schlüsseln
sind verbreitete, anbieterneutrale Praxis und keine Vorgabe dieser Normen.

## Stufe 7 – KI-APIs & SDKs

Einstufung `EVOLVING`: Anbieterdokumentation ändert sich laufend. Die Lektionen
lehren deshalb nur, was mehrere Anbieter übereinstimmend beschreiben, und nennen
Feldnamen als Beispiel einer erfundenen API. Adresse (`api.sprachmodell.example`),
Modelle, Preise und Antworten sind erfunden.

| Aussage in den Lektionen                                                                              | Quellen                                                                                                                                                                                                                                                                                                                        | Abgerufen  | Nächste Prüfung |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | --------------- |
| Anfragen sind von Haus aus zustandslos, der Verlauf geht mit                                          | [Anthropic, Messages API](https://platform.claude.com/docs/en/build-with-claude/working-with-messages); [OpenAI, Conversation state](https://developers.openai.com/api/docs/guides/conversation-state); [Google, Textgenerierung, Abschnitt „Stateless conversations“](https://aistudio.google.com/docs/text-generation)       | 16.12.2026 | 16.06.2027      |
| Vom Anbieter gespeicherter Verlauf zählt weiter als Eingabe und hat eine Speicherdauer                | OpenAI, Conversation state (Abrechnung bei `previous_response_id`, 30 Tage Vorgabe); [Google, Token zählen](https://aistudio.google.com/docs/tokens)                                                                                                                                                                           | 16.12.2026 | 16.06.2027      |
| Stoppgrund bei HTTP 200, Obergrenze, Werkzeug, Ablehnung; Nachdenken kann die Grenze aufbrauchen      | [Anthropic, Handling stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons); [OpenAI, Reasoning („Handling incomplete responses“)](https://developers.openai.com/api/docs/guides/reasoning); [Mistral, Chat completion](https://docs.mistral.ai/capabilities/completion) (`finish_reason`) | 16.12.2026 | 16.06.2027      |
| Eingabe und Ausgabe getrennt je Million Token, Ausgabe teurer                                         | [Anthropic, Pricing](https://platform.claude.com/docs/en/about-claude/pricing); [OpenAI, Pricing](https://developers.openai.com/api/docs/pricing)                                                                                                                                                                              | 16.12.2026 | 16.06.2027      |
| Grenzen je Minute für Anfragen und Token, 429, was zuerst erreicht ist                                | [Anthropic, Rate limits](https://platform.claude.com/docs/en/api/rate-limits); [OpenAI, Rate limits](https://developers.openai.com/api/docs/guides/rate-limits); [Google, Rate limits](https://aistudio.google.com/docs/rate-limits)                                                                                           | 16.12.2026 | 16.06.2027      |
| Gleicher Anfang wird günstiger wiederverwendet, ab einer Mindestlänge und befristet                   | [Anthropic, Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching); [OpenAI, Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)                                                                                                                                      | 16.12.2026 | 16.06.2027      |
| Streaming als Folge von Ereignissen, Fehler nach dem Statuscode 200, Teilantworten schwerer zu prüfen | [Anthropic, Streaming](https://platform.claude.com/docs/en/build-with-claude/streaming) und [Errors](https://platform.claude.com/docs/en/api/errors); [OpenAI, Streaming („Moderation risk“)](https://developers.openai.com/api/docs/guides/streaming-responses)                                                               | 16.12.2026 | 16.06.2027      |
| SDKs wiederholen vorübergehende Fehler von selbst, meist zweimal; im Browser gesperrt                 | Anthropic, Errors („Retries“) und [TypeScript SDK](https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript); OpenAI, Rate limits („Retrying with exponential backoff“)                                                                                                                                          | 16.12.2026 | 16.06.2027      |
| Feste Modellversionen, angekündigte Abschaltung, vor dem Wechsel mit eigenen Aufgaben vergleichen     | [Anthropic, Model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations); [OpenAI, Deprecations](https://developers.openai.com/api/docs/deprecations) und [Text generation](https://developers.openai.com/api/docs/guides/text)                                                                    | 16.12.2026 | 16.06.2027      |

Prüfpunkte beim nächsten Termin: ob Anbieter den Verlauf inzwischen überall von
Haus aus speichern (bei Google ist das in der neuen Schnittstelle schon so), ob
sich die Voreinstellung der Wiederholungen geändert hat und ob Ausgabe weiterhin
teurer ist als Eingabe.

## Stufe 8, Praxisteil – Tool Calling in der Praxis

Einstufung `EVOLVING`, aus denselben Gründen wie bei Stufe 7. Werkzeuge,
Kennungen, Feldnamen und Abläufe sind erfunden.

| Aussage in den Lektionen                                                                                                                                          | Quellen                                                                                                                                                                                                                                                                                                                                                                                     | Abgerufen  | Nächste Prüfung |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------- |
| Schema in der Anfrage sichert die Form; abgelehnte oder abgeschnittene Antworten können abweichen; nicht jede Schemaregel wird unterstützt                        | [Anthropic, Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs); [OpenAI, Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs); [Google, Structured output](https://aistudio.google.com/docs/structured-output); [Mistral, Structured output](https://docs.mistral.ai/inference/conversations/structured-output) | 16.12.2026 | 16.06.2027      |
| Beschreibung sagt, was das Werkzeug tut, wann es passt, wann nicht und was es nicht liefert; feste Werte statt freiem Text                                        | [Anthropic, Define tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools); [OpenAI, Function calling](https://developers.openai.com/api/docs/guides/function-calling); [Google, Function calling](https://aistudio.google.com/docs/function-calling)                                                                                                            | 16.12.2026 | 16.06.2027      |
| Bekannte Angaben nicht vom Modell ausfüllen lassen; Richtwert 10 bis 20 Werkzeuge; Beschreibungen zählen als Eingabe                                              | OpenAI, Function calling (Best practices, Token usage); Google, Function calling (Best practices); [Anthropic, Tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview) (Pricing)                                                                                                                                                                                  | 16.12.2026 | 16.06.2027      |
| Das Modell führt nichts aus; Aufruf, Ausführung, zweite Anfrage mit Verlauf und Ergebnis, bis ein anderer Stoppgrund kommt                                        | [Anthropic, How tool use works](https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works) und [Handle tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls); OpenAI und Google, Function calling; [Mistral, Function calling](https://docs.mistral.ai/inference/conversations/function-calling)                              | 16.12.2026 | 16.06.2027      |
| Höchstzahl an Runden, Zeitgrenze und ein genannter Grund für den Abbruch                                                                                          | OpenAI, Function calling; Anthropic, Handle tool calls (Wiederholungen begrenzen)                                                                                                                                                                                                                                                                                                           | 16.12.2026 | 16.06.2027      |
| Mehrere Aufrufe in einer Antwort; Lesendes gleichzeitig, Abhängiges und Änderndes nacheinander; zu jedem Aufruf ein Ergebnis, auch wenn er nicht ausgeführt wurde | [Anthropic, Parallel tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use); OpenAI, Function calling; Google, Function calling (Compositional); Mistral, Function calling                                                                                                                                                                              | 16.12.2026 | 16.06.2027      |
| Fehler als Ergebnis mit einem Satz, der weiterhilft                                                                                                               | Anthropic, Handle tool calls (`is_error`); OpenAI, Function calling                                                                                                                                                                                                                                                                                                                         | 16.12.2026 | 16.06.2027      |
| Strenger Modus sichert die Form der Argumente, Werte trotzdem prüfen                                                                                              | [Anthropic, Strict tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use); OpenAI, Function calling (Strict mode); Google, Function calling                                                                                                                                                                                                               | 16.12.2026 | 16.06.2027      |
| Werkzeugergebnisse sind nicht vertrauenswürdig; Freigabe vor Wirkungen mit sichtbaren Angaben; Rechte im Namen der Person und im Zielsystem prüfen                | [OWASP, LLM06:2025 Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/); [OpenAI, Guardrails and approvals](https://developers.openai.com/api/docs/guides/agents/guardrails-approvals); [Anthropic, Mitigate jailbreaks and prompt injections](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks)                   | 16.12.2026 | 16.06.2027      |
| Kennung je Auftrag gegen doppelte Ausführung                                                                                                                      | [Stripe, Idempotent requests](https://docs.stripe.com/api/idempotent_requests) (als Beispiel einer verbreiteten Praxis)                                                                                                                                                                                                                                                                     | 16.12.2026 | 16.06.2027      |

Prüfpunkte beim nächsten Termin: ob der strenge Modus inzwischen überall
voreingestellt ist, ob sich der Richtwert für die Zahl der Werkzeuge geändert hat
und ob Anbieter die Schleife häufiger selbst übernehmen.

## Stufe 11 – KI-Agenten

Einstufung `EVOLVING`, aus denselben Gründen wie bei Stufe 7. Betriebe,
Werkzeuge, Läufe und Zahlen in Lektionen und Labor sind erfunden. Die Rechnung
„0,8 × 0,8 × 0,8“ ist Schulmathematik; sie setzt voraus, dass die Läufe
voneinander unabhängig sind.

| Aussage in den Lektionen                                                                                                                                                                                             | Quellen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Abgerufen  | Nächste Prüfung |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------- |
| Fester Ablauf folgt vorgegebenen Schritten, ein Agent bestimmt sie selbst; mit der einfachsten Lösung anfangen; Agenten für Aufgaben, deren Schritte vorher nicht feststehen; mehr Kosten, Wartezeit und Testaufwand | [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents); [OpenAI, A practical guide to building agents (PDF)](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf); [Microsoft, AI agent orchestration patterns](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/ai-agent-design-patterns); [Google Cloud, Choose a design pattern](https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system) | 16.12.2026 | 16.06.2027      |
| Auftrag mit Ziel, Grenzen und Ergebnisform; Agenten melden sich zu früh fertig; Ergebnis außerhalb des Modells prüfen                                                                                                | [Anthropic, Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) und [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents); OpenAI, A practical guide (Instructions); Microsoft (Ausgaben vor der Weitergabe prüfen)                                                                                                                                                                               | 16.12.2026 | 16.06.2027      |
| Je voller der Verlauf, desto leichter geht Wichtiges unter; Kürzen kann Wichtiges verlieren; Notizen außerhalb des Verlaufs; nach einem Abbruch vom Zwischenstand weitermachen                                       | [Anthropic, Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) und Effective harnesses; [OpenAI, Compaction](https://developers.openai.com/api/docs/guides/compaction); Microsoft (Reliability, Zustand dauerhaft speichern)                                                                                                                                                                                                                                        | 16.12.2026 | 16.06.2027      |
| Teilauftrag mit Ziel, Grenzen, Quellen und Antwortform, zurück kommt nur das Ergebnis; erst einen Agenten ausreizen; schlecht für Teile, die voneinander abhängen                                                    | [Anthropic, Multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system); [OpenAI, Orchestration and handoffs](https://developers.openai.com/api/docs/guides/agents/orchestration) und A practical guide; Google Cloud und Microsoft, wie oben                                                                                                                                                                                                                                                  | 16.12.2026 | 16.06.2027      |
| Nur nötige Werkzeuge und Rechte; Grenzen für Runden, Zeit und Kosten; festlegen, was beim Erreichen geschieht                                                                                                        | [OWASP, LLM06:2025 Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/) und [LLM10:2025 Unbounded Consumption](https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/); OpenAI, A practical guide (Guardrails); Microsoft und Google Cloud (Schleifen begrenzen)                                                                                                                                                                                                                               | 16.12.2026 | 16.06.2027      |
| Mensch entscheidet vor riskanten oder unumkehrbaren Schritten und nach wiederholtem Scheitern; Freigabe gilt für die gezeigten Angaben; Freiheit schrittweise erweitern                                              | [OpenAI, Guardrails and approvals](https://developers.openai.com/api/docs/guides/agents/guardrails-approvals) und A practical guide (Plan for human intervention); OWASP, LLM06; [OWASP, Top 10 for Agentic Applications](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/)                                                                                                                                                                                                                        | 16.12.2026 | 16.06.2027      |
| Protokoll von vorn lesen, um die Ursache zu finden; Ergebnis bewerten, den Weg nur bei festen Regeln; jeden Fall mehrmals; mit 20 bis 50 echten Fällen beginnen; Fehlerfälle in die Sammlung aufnehmen               | Anthropic, Demystifying evals; [OpenAI, Agent evals](https://developers.openai.com/api/docs/guides/agent-evals); [Google, Evaluate agents](https://adk.dev/evaluate/) (bewertet zusätzlich den Weg)                                                                                                                                                                                                                                                                                                                                | 16.12.2026 | 16.06.2027      |

Prüfpunkte beim nächsten Termin: ob Anbieter Zwischenstände, Freigaben und
Budgets inzwischen selbst übernehmen, ob sich die Empfehlung „erst ein Agent“
geändert hat und ob die Bewertung des Weges wichtiger geworden ist.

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
