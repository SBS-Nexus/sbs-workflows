# Content-Policy

## Quellenpolicy

Bei technischen, produktbezogenen und regulatorischen Aussagen werden
Primärquellen bevorzugt (Anbieterdokumentation, offizielle Spezifikationen,
Standards) statt SEO-Blogposts, wenn Primärquellen existieren. Siehe
`docs/QUELLEN.md` für die je Modul verwendeten Quellen dieser Ausbaustufe.

Keine dauerhaften Aussagen der Form "Modell X ist das beste Modell" –
Lerninhalt ist "Wie wähle ich ein Modell?" (Kriterien: Qualität, Latenz,
Kosten, Kontext, Werkzeugnutzung, strukturierte Ausgabe, Datenschutz,
Hosting, Verfügbarkeit, Anbieterrisiko), nicht eine feste Rangliste.

## Content-Freshness

Jede inhaltliche Einheit wird klassifiziert:

| Einstufung | Bedeutung                      | Beispiele in dieser Ausbaustufe                           |
| ---------- | ------------------------------ | --------------------------------------------------------- |
| `STABLE`   | ändert sich selten oder nie    | Terminal-Grundbefehle, HTTP-Grundlagen, was ein Token ist |
| `EVOLVING` | ändert sich über Monate/Jahre  | Transformer-Architekturdetails, Prompting-Praktiken       |
| `VOLATILE` | ändert sich über Wochen/Monate | konkrete Modellnamen, Preise, API-Parameter               |

Diese Ausbaustufe enthält bewusst **keine** `VOLATILE`-Inhalte (keine
konkreten Modellnamen, Preise oder API-Parameter werden als Lehrinhalt
behauptet) – das vermeidet das Freshness-Problem, bis ein
Content-Health-Adminbereich mit `verifiedAt`/`nextReviewAt`-Feldern gebaut
ist (siehe `docs/LEHRPLAN.md`, nächste Ausbauschritte). Wo ein Beispiel
unvermeidlich konkret wird (z. B. eine Beispiel-Tokenisierung), ist es als
illustratives Beispiel gekennzeichnet, nicht als aktuelle Tatsachenbehauptung
über ein bestimmtes Produkt.

## Keine Rechtsberatung

Seit LP-12 („KI verantwortungsvoll einsetzen“) enthält AIPfad erste
Governance- und Rechtsinhalte (KI-Verordnung, DSGVO). Dafür gilt
durchgehend: "Informations- und Lerninhalt, keine individuelle
Rechtsberatung." Jede solche Einheit nennt den Stand der Rechtslage, stützt
sich auf Primärquellen (EUR-Lex) und steht mit Abrufdatum und nächstem
Prüftermin in `docs/QUELLEN.md`. Die Einstufung ist `EVOLVING`; Fristen und
Fassungen werden mit Datum genannt, nicht als zeitlose Tatsache.

## Keine Platzhalter als "fertig"

Kein "Coming soon" an Kernfunktionen, die als implementiert dargestellt
werden. Kein Platzhaltertext, keine Fake-Zahlen, keine simulierten
KI-Antworten außer ausdrücklich als Simulator/Lab gekennzeichnet (Terminal-
Simulator, Tokenizer, Context-Window, Prompt-Repair, die drei Git-Labs und
das Retrieval-Lab und das RAG-Pipeline-Lab – alle sind deterministisch und
als Lab erkennbar beschriftet; die beiden Retrieval-Labs kennzeichnen ihre
Vektoren zusätzlich ausdrücklich als didaktische Beispielvektoren).

Das RAG-Pipeline-Lab enthält einen **Antwort-Simulator**, keine KI-Antwort:
Er zeigt vorgegebene Aussagen und prüft, ob ein Chunk im Kontext sie belegt.
Als Tatsache erscheint nur, was belegt ist; jeder Quellenverweis zeigt auf
einen Chunk, der tatsächlich im Kontext liegt. Unbelegte, veraltete,
widersprüchliche Aussagen und erfundene Quellen werden sichtbar
zurückgehalten. Dokumenttexte sind Daten: Sie werden nur als Text
dargestellt und nie ausgewertet oder ausgeführt.

## Validierung

Jede Content-Einheit durchläuft `parseContent()`
(`src/domain/content/schema.ts`) vor dem Seeding. Geprüft werden unter
anderem: existierende Konzeptreferenzen, Zyklenfreiheit im Konzeptgraphen,
aufsteigende Hinweisstufen, Platzhaltertext, Lernziel-Formulierung
("kannst"/"erkennst"/"weißt", nie "kennenlernen"), mindestens eine Aufgabe
je Lektion mit Gerüst-Stufe ≥ 4.

## Stufe 6 – HTTP-Labor ohne Netzwerk

Das HTTP-Labor rechnet ausschließlich im Browser. Die Werkstatt-API ist
erfunden, ihre Adresse liegt in der reservierten Zone `.example`, und die
angezeigten Schlüssel (`beispiel-lesen`, `beispiel-schreiben`) sind keine
Zugangsdaten. Echte Schlüssel werden nirgends abgefragt. Die Musterlösungen
bleiben am Server (`toHttpApiClientConfig`).

## Stufe 7 – KI-API-Labor ohne Sprachmodell

Im KI-API-Labor antwortet kein Modell. Antworten, Tokenzahlen, Modellkennungen
und Preise sind vorgegeben und als erfunden gekennzeichnet, die Adresse liegt in
der reservierten Zone `.example`. Die Lektionen nennen weder echte Modelle noch
echte Preise noch Ranglisten; ein Unit-Test prüft das
(`tests/unit/ki-apis-content.test.ts`). Verhalten echter Anbieter steht nur dort,
wo mindestens zwei Anbieterdokumentationen es tragen oder der Satz mit „je nach
Anbieter“, „viele“ oder „manche“ eingeschränkt ist. Einstufung `EVOLVING`,
Fundstellen und Prüftermin in [`QUELLEN.md`](QUELLEN.md).

## Stufe 8, Praxisteil – Werkzeug-Labor ohne Modell und ohne Werkzeuge

Im Werkzeug-Labor antwortet kein Modell, und kein Werkzeug läuft. Jede
Einstellung zeigt einen redaktionell vorgegebenen Ablauf mit einer typischen
Reaktion; das Labor sagt dazu, dass ein echtes Modell nicht jedes Mal gleich
antwortet. Werkstatt, Termine, Artikel und Bestände sind erfunden. Für Aussagen
über Anbieter gilt dieselbe Regel wie bei Stufe 7, ebenso Einstufung und
Prüftermin. Die eingeschleuste Anweisung in der Terminnotiz ist ein harmloses
Beispiel ohne übertragbare Angriffstechnik. Die Musterlösungen bleiben am Server
(`toWerkzeugLaborClientConfig`).

## Stufe 11 – Agenten-Labor ohne Modell und ohne Agent

Für das Agenten-Labor gilt dasselbe wie für das Werkzeug-Labor: vorgegebene
Läufe, kein Modell, kein Werkzeug, erfundene Betriebe, Artikel und Beträge. Die
eingeschleuste Anweisung in der Lieferantenmail ist ein harmloses Beispiel ohne
übertragbare Angriffstechnik. Lektionen und Labor nennen weder Anbieter noch
Modelle noch Frameworks; ein Unit-Test prüft die Namen
(`tests/unit/ki-agenten-content.test.ts`). Zahlen aus Anbieterdokumentationen,
etwa wie viele Token Agenten zusätzlich brauchen, stehen nicht in den Lektionen:
Sie stammen aus einzelnen Systemen und veralten schnell.

## Stufe 12 – MCP-Labor ohne Modell und ohne Server

Für das MCP-Labor gilt dasselbe wie für das Werkzeug- und das Agenten-Labor:
vorgegebene Läufe, kein Modell, kein Server, keine Verbindung. Betriebe, Namen,
Adressen, Server und Rückrufe sind erfunden. Beschreibungen, Notizen und
Webseiten mit eingeschleusten Anweisungen sind harmlose Beispiele in einfachen
Sätzen, ohne übertragbare Angriffstechnik. Lektionen und Labor nennen weder
Anbieter noch Modelle noch Produkte; ein Unit-Test prüft die Namen
(`tests/unit/mcp-content.test.ts`). Was der Standard nicht überall gleich löst,
steht mit „viele“ oder „nicht jede Anwendung“. Nummern von Fassungen stehen nur in
[`QUELLEN.md`](QUELLEN.md).

## Stufe 16 – KI-Sicherheit ohne Angriffsanleitung

Wer Angriffe erklärt, darf keine Anleitung liefern. Deshalb gilt hier strenger als
in den anderen Stufen:

- Angriffe stehen nur als harmlose Beispielsätze da, in einfacher Sprache und ohne
  Verschleierung. Techniken zum Umgehen eines Schutzes werden nicht beschrieben.
- Jeder Angriff steht neben der Maßnahme, die seinen Schaden begrenzt.
- Getestet wird in Lektion und Labor nur der eigene Assistent, in einer Testumgebung
  und mit erfundenen Daten.
- Kein Satz verspricht vollständigen Schutz. Wo eine Maßnahme nur meistens wirkt,
  steht das dabei.

Für das Sicherheits-Labor gilt dasselbe wie für die anderen Labore dieser Technik:
vorgegebene Läufe, kein Modell, keine Verbindung, erfundene Betriebe, Namen und
Adressen. Lektionen und Labor nennen weder Anbieter noch Modelle noch Produkte; ein
Unit-Test prüft die Namen (`tests/unit/ki-sicherheit-content.test.ts`).

## Stufe 15 – Evaluationen ohne falsche Genauigkeit

Wer lehrt, wie man Zahlen liest, muss die eigenen sauber halten:

- Alle Messwerte sind erfunden und gehen auf. Unit-Tests rechnen sie nach, samt der
  Entscheidungen im Labor.
- Keine Zahl erscheint als allgemeingültig. Was 20 oder 200 Fälle leisten, gilt für das
  jeweilige Beispiel. Die Faustregel für null Fehler heißt auch so.
- Schwächen eines Modells als Prüfer stehen nur so da, wie die Quellen sie belegen:
  „manche Modelle“, nicht „alle“.
- Beispiele mit echten Anfragen sagen immer dazu, dass Namen und andere Hinweise auf
  Personen ersetzt werden.

Für das Mess-Labor gilt dasselbe wie für die anderen Labore dieser Technik:
vorgegebene Läufe, kein Modell, keine Verbindung, erfundene Betriebe. Lektionen und
Labor nennen weder Anbieter noch Modelle noch Produkte; ein Unit-Test prüft die Namen
(`tests/unit/evaluationen-content.test.ts`).

## Stufe 17 – Recht lehren, ohne zu beraten

Zusätzlich zu „Keine Rechtsberatung“ gilt für das Modul KI-Governance:

- Jeder Schritt eines ausgearbeiteten Beispiels, der eine Regel nennt, beginnt mit
  „Fakt“ (steht so im Gesetz), „Auslegung“ (so lesen es Gerichte oder Behörden, oder so
  liest es das Team im Beispiel) oder „Empfehlung“ (klug, aber keine Pflicht).
- Ein Fakt nennt seine Fundstelle. Gesetzestexte werden in eigenen Worten
  wiedergegeben, nicht abgeschrieben.
- Entwürfe und Ankündigungen heißen auch so. Was noch nicht gilt, steht mit dem Datum
  da, ab dem es gelten soll.
- Jede Lektion und das Labor nennen den Rechtsstand.
- Alle Betriebe und Fälle sind erfunden. Keine Aufgabe verlangt ein Urteil über einen
  Fall, den auch Fachleute verschieden sehen würden.

Für das Governance-Labor gilt dasselbe wie für die anderen Labore dieser Technik:
vorgegebene Abläufe, kein Modell, keine Verbindung. Weder Anbieter noch Modelle noch
Produkte kommen vor; ein Unit-Test prüft die Namen, den Rechtsstand und die drei
Kennzeichnungen (`tests/unit/ki-governance-content.test.ts`).

## Stufe 20 – Einkauf und Einführung ohne Werbung und ohne erfundene Erfolge

Für das Modul Enterprise AI gilt zusätzlich:

- Rechtliche Aussagen stehen nur in der Lektion zur Anbieterprüfung. Dort gelten die
  Regeln von Stufe 17: Kennzeichnung als Fakt, Auslegung oder Empfehlung, Fundstelle,
  Rechtsstand. Ein Unit-Test prüft, dass keine andere Lektion und nicht das Labor
  Artikel oder Gesetze nennt.
- Keine Zahlen über Erfolg oder Scheitern von KI-Projekten im Allgemeinen. Jede Zahl
  gehört zu einem erfundenen Betrieb und geht rechnerisch auf; Unit-Tests rechnen sie
  nach.
- Keine Empfehlung für einen bestimmten Anbieter, keine echten Preise. Ob Kaufen oder
  Bauen besser ist, entscheidet in jeder Aufgabe der Fall, nicht eine Grundhaltung.
- Wer heimlich KI nutzt, wird nicht als Täter dargestellt. Die Aufgaben zeigen, dass
  das Risiko sofort endet und die Firma den Bedarf ernst nimmt.

Für das Enterprise-Labor gilt dasselbe wie für die anderen Labore dieser Technik:
vorgegebene Abläufe, kein Modell, keine Verbindung. Weder Anbieter noch Modelle noch
Produkte kommen vor; ein Unit-Test prüft die Namen
(`tests/unit/enterprise-ai-content.test.ts`).

## Stufe 13 – Programmieren mit KI ohne Werbung und ohne Werkzeugnamen

Für das Modul AI-Coding gilt zusätzlich:

- Keine Namen von Werkzeugen, Anbietern oder Modellen und keine echten Paketnamen.
  Erfundene Pakete heißen „ein Paket für Postleitzahlen“, nie mit einem Namen, den
  jemand registrieren oder installieren könnte. Kein Installationsbefehl.
- Zahlen zur Produktivität nur mit Quelle, Jahr und Größe der Studie. Keine Aussage,
  KI mache allgemein schneller oder langsamer; die Lektion zeigt, wie ein Team selbst
  misst.
- Keine Rechtsaussagen, auch nicht zu Lizenzen oder Urheberrecht.
- Fehler im Beispielcode sind harmlos und alltäglich (falsche Grenze, falsche
  Sortierung, falsche Zeitzone). Kein Beispiel zeigt, wie man eine
  Schwachstelle ausnutzt.

Für das Code-Labor gilt dasselbe wie für die anderen Labore dieser Technik:
vorgegebene Abläufe, kein Modell, keine Verbindung, erfundene Projekte. Ein Unit-Test
prüft Namen, Paketbefehle und Rechtsbegriffe (`tests/unit/ai-coding-content.test.ts`).

## Stufe 14 – CI/CD ohne Plattformnamen

Für das Modul CI/CD gilt zusätzlich:

- Keine Namen von Plattformen für Pipelines, von Werkzeugen, Anbietern oder Modellen und
  keine echten Paketnamen. Pakete heißen etwa „ein Paket für Datumsangaben“. Kein
  Installationsbefehl und keine Pipeline-Datei einer bestimmten Plattform.
- Angaben zu KI und Auslieferung nur mit Quelle, Jahr und Größe der Befragung und nur als
  Zusammenhang. Keine Aussage, KI mache Auslieferungen allgemein schneller oder
  unsicherer.
- Keine Rechtsaussagen.
- Angriffe bleiben harmlos und abstrakt: ein fremder Pull Request, der die Pipeline
  ändert, ein Zugang in einem Protokoll, eine bekannt gewordene Schwachstelle. Kein
  Beispiel zeigt, wie man eine Pipeline angreift oder eine Schwachstelle ausnutzt.

Für das Pipeline-Labor gilt dasselbe wie für die anderen Labore dieser Technik:
vorgegebene Abläufe, kein Modell, keine Verbindung, erfundene Projekte. Ein Unit-Test
prüft Namen, Paketbefehle und Rechtsbegriffe (`tests/unit/ci-cd-content.test.ts`).

## Stufe 3 – Maschinelles Lernen ohne Produktnamen und ohne Formelwand

Für das Modul „Maschinelles Lernen: wie Modelle aus Daten lernen“ gilt zusätzlich:

- Keine Namen von Werkzeugen, Bibliotheken, Anbietern, Modellen oder Firmen. Ein Modell
  heißt etwa „die Kamera an der Linie“ oder „ein großes Grundmodell“.
- Rechnen nur mit kleinen Zahlen und höchstens einer Zeile Formel. Jede Zahl in Beispiel,
  Aufgabe und Labor muss sich nachrechnen lassen; ein Unit-Test tut das.
- Verzerrung durch Daten nur an erfundenen Betrieben und an Dingen wie Teilen, Schichten
  und Besuchen. Keine Beispiele zu Bewerbungen, Krediten, Noten oder anderen Entscheidungen
  über Menschen und keine Rechtsaussagen. Dafür sind LP-12 und Stufe 17 da.
- Aussagen, die nicht immer gelten, mit „viele“, „oft“ oder „nicht jede“.

Für das Modell-Labor gilt: Es rechnet im Browser an erfundenen Daten, ruft kein Modell
auf und sendet nichts nach außen. Die Musterlösung bleibt auf dem Server. Ein Unit-Test
prüft Namen und Rechtsbegriffe (`tests/unit/ml-grundlagen-content.test.ts`).

## Stufe 19 – Fortgeschritten ohne Verfahrensnamen und ohne Rechenzeit

Für das Modul „Fortgeschritten: Modelle anpassen, verkleinern, nachdenken lassen“ gilt
zusätzlich:

- Keine Namen von Werkzeugen, Bibliotheken, Anbietern, Modellen oder Firmen und keine
  Namen oder Abkürzungen einzelner Verfahren aus Fachartikeln. Das Modul sagt „Adapter“,
  „Quantisierung“ und „Zwischenschritte“. Die Namen der Verfahren stehen nur in
  `docs/QUELLEN.md`.
- Messwerte sind erfunden und als erfunden gekennzeichnet. Aussagen aus Fachartikeln mit
  „viele“, „oft“ oder „nicht jede“, weil sie für die gemessenen Modelle gelten und nicht
  für jedes.
- Beispiele für untergeschobene Anweisungen in Bildern und Ton bleiben harmlos und nennen
  keine Technik, wie man sie versteckt.
- Keine Rechtsaussagen. Fragen zu Daten in Trainingsbeispielen werden nur als „persönliche
  Daten gehören nicht hinein“ behandelt.

Für die Modell-Werkstatt gilt: Sie rechnet im Browser an erfundenen Messwerten, trainiert
nichts, ruft kein Modell auf und sendet nichts nach außen. Die Musterlösung bleibt auf dem
Server. Ein Unit-Test prüft Namen und Rechtsbegriffe
(`tests/unit/fortgeschrittene-techniken-content.test.ts`).

## LP-11A – strikt offline

JSON und Werkzeugaufträge sind hier ausschließlich synthetische, redaktionell festgelegte Beispiele. `suche_richtlinie` ist ein fiktiver Lesename, keine integrierte Funktion. Es erfolgen keine Modell- oder Netzwerkaufrufe. Eine formal gültige strukturierte Ausgabe beweist keine faktische Richtigkeit. Alle Tool-Rückgabewerte gelten als untrusted Daten. Die Schutzprüfung des Labs ist eine Lernübung, keine Autorisierungsschicht für produktive Systeme.

## LP-11B.2 – Offenlegung und synthetische Tool-Rückgaben

Die Projektion toToolCallingClientConfig entfernt redaktionelle
Gültigkeitskennzeichen aus dem im Browser sichtbaren Datensatz.
Das ist keine Geheimhaltung didaktischer Musterlösungen: Das Lab
prüft weiterhin deterministisch im Client. Die zusätzliche
Tool-Rückgabe enthält nur synthetische Textdaten. Eingeschleuste
Befehle bleiben Daten und werden nicht ausgeführt.
