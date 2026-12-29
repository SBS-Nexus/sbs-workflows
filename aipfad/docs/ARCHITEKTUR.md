# Architektur

Entscheidungsprotokoll nach dem Muster von PythonPfad/SQLPfad: was wurde
gewählt, was war die Alternative, warum diese Wahl.

## 1. Schichtung

```
app/  components/        Darstellung und Interaktion – keine Geschäftslogik
        │
server/                  Persistenz, Berechtigungen, Server Actions, Dienste
        │
domain/                  Reine Fachlogik – kein Framework, keine Datenbank
```

**Regel:** `domain/` importiert nichts aus `server/`, `app/` oder
`components/`. Jede Funktion dort ist rein und ohne Infrastruktur testbar —
deshalb laufen 456 Unit-Tests in unter einer Sekunde. `server/services/`
lädt Zustand über Prisma, ruft die reinen Funktionen aus `domain/` auf und
speichert das Ergebnis (siehe z. B. `server/services/exercise-service.ts`:
lädt Exercise + ConceptMastery, ruft `gradeSubmission()` und
`updateMastery()` auf, schreibt `Attempt`/`ConceptMastery`/`ReviewQueueItem`).

## 2. Entscheidungen im Einzelnen — direkt aus PythonPfad/SQLPfad übernommen

Diese Muster sind wörtlich oder nahezu wörtlich übernommen, mit
dokumentierter Begründung in den Ursprungsprojekten
(`pythonpfad/docs/ARCHITEKTUR.md`):

- **Sitzungsverwaltung ohne Auth.js** (`server/auth/session.ts`): scrypt-Hashing,
  opake Sitzungstoken, nur SHA-256-Hash in der Datenbank. Schutz gegen
  seitenfremde Anfragen über Origin-Prüfung und `SameSite=Lax`; das
  Double-Submit-Verfahren ist vorbereitet, aber noch nicht aktiv (siehe
  docs/SECURITY.md).
- **Inhalte als typisierte TypeScript-Module** (`domain/content/schema.ts`,
  `content/`): Draft/Content-Zod-Schemata, `validateCourseGraph()` prüft
  Beziehungen, die ein Schema allein nicht abdeckt.
- **Bewertung ausschließlich serverseitig** (`domain/grading/grade.ts`):
  `toPublicPayload()` entfernt jede Lösungsangabe, bevor eine Aufgabe den
  Server verlässt.
- **Kompetenzmodell: deterministisch statt gelernt** (`domain/mastery/mastery.ts`):
  jede Regel im Klartext, versioniert, mit Begründungstext je Änderung.
- **Keine Komponentenbibliothek** (`components/ui/primitives.tsx`): rund ein
  Dutzend Bausteine, semantisches HTML, sichtbarer Fokus.

## 3. Bewusste Abweichungen von PythonPfad/SQLPfad

| Bereich                 | PythonPfad/SQLPfad                                                        | AIPfad                                                                                                                        | Warum                                                                                                              |
| ----------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Design-Sprache          | Indigo-getönte Neutraltöne, Modulfarben-Palette, "lebendig und zugewandt" | Warme Papier-/Tinten-Neutraltöne, ein Markenakzent (Bernstein) + ein zweckgebundener Akzent (Stahlblau, nur Wissenslandkarte) | Eigene, ruhigere Stimme in derselben Produktfamilie — siehe [`../DESIGN.md`](../DESIGN.md)                         |
| Auszeichnungsschrift    | IBM Plex Sans für Überschriften, Plex Mono nur für Code                   | IBM Plex Mono auch für Überschriften/Navigation                                                                               | Der Lerninhalt selbst ist monospace-nativ (Tokens, Terminal, JSON)                                                 |
| Ausführungs-Engine      | Pyodide (Python im Browser) bzw. SQL-Server-Sandbox                       | Keine — die aktuellen Interaktionsformen werden deterministisch ohne Code-Ausführung bewertet                                 | Diese Ausbaustufe braucht keine Code-Ausführung; spart ~13 MB Laufzeit-Payload                                     |
| `ErrorCategory`         | SYNTAX/INDENTATION/NAME/… (laufzeitbezogen)                               | SURFACE/INCOMPLETE/MISCONCEPTION                                                                                              | Ohne Code-Ausführung gibt es keine Laufzeitfehler — die Kategorien beschreiben stattdessen die Art des Denkfehlers |
| KI-Tutor                | Optionaler externer Anbieter, mit Einwilligung                            | Keiner in dieser Ausbaustufe                                                                                                  | Vermeidet jede Datenübertragung/Kosten in der ersten Ausbaustufe — siehe [`SECURITY.md`](SECURITY.md)              |
| Organisationen/Kohorten | Vollständig modelliert                                                    | Nicht modelliert                                                                                                              | Bewusst gestaffelt: ohne Unternehmenseinsatz gibt es nichts zu verwalten — siehe [`LEHRPLAN.md`](LEHRPLAN.md)      |

## 4. Datenmodell

Vollständig in `prisma/schema.prisma`. Leitgedanken (identisch zu
PythonPfad/SQLPfad): Inhalt (`Course`/`CourseModule`/`Lesson`/`Exercise`/
`Concept`/`Lab`) und Lernverlauf (`Attempt`/`ConceptMastery`/
`LessonProgress`/`ReviewQueueItem`/`LabAttempt`) sind strikt getrennt.
`AnalyticsEvent` hat keinen Fremdschlüssel auf `User`. Jeder
nutzerbezogene Fremdschlüssel hat `onDelete: Cascade`.

**Neu gegenüber PythonPfad:** `Lab`/`LabAttempt` — interaktive,
deterministische Visualisierungen und Simulationen, die kein Übungsformat im
klassischen Sinn sind und deshalb ein eigenes Modell brauchen.

`RateLimitBucket` (Tabelle `rate_limit_buckets`) gehört zu keiner der beiden
Gruppen: Es ist Betriebszustand, kein Inhalt und kein Lernverlauf. Die Tabelle
hat deshalb bewusst **keinen** Fremdschlüssel auf `User` und speichert den
Grenzenschlüssel nur als SHA-256-Digest — weder IP- noch E-Mail-Adresse liegen
dort im Klartext. Sie ersetzt seit E03 den Zähler im Prozessspeicher, der bei
mehreren Instanzen wirkungslos war (Einzelheiten in `docs/SECURITY.md`).

`AuditEvent` (Tabelle `audit_events`, seit E07) gehört ebenfalls zu keiner
der beiden Gruppen: Es ist die Prüfspur der Plattform. Auch sie hat **keinen**
Fremdschlüssel auf `User` — aber aus dem entgegengesetzten Grund wie
`AnalyticsEvent`. Dort fehlt er, damit gar kein Personenbezug entsteht; hier
fehlt er, damit der Bezug eine Kontolöschung **überlebt**. Gespeichert wird
nur die Akteurskennung, kein Name und keine Adresse. Der einzige Löschweg ist
die Aufbewahrung nach Alter (`AUDIT_RETENTION_DAYS`), die im Rahmen aus E04A
mitläuft. Der Satz „jeder nutzerbezogene Fremdschlüssel hat `onDelete:
Cascade`" gilt weiterhin — er sagt nur nichts mehr darüber, ob nach einer
Kontolöschung noch personenbezogene Zeilen existieren; siehe
`docs/SECURITY.md`.

## 5. Wissenslandkarte / Context Graph

`/wissenslandkarte` zeigt alle Begriffe nach Themenfeld und Modul
(`components/landkarte/landkarte.tsx`). `domain/content/landkarte.ts` leitet
Ort und Verbindungen aus Kurs und Konzepten ab. Verbindungen erscheinen immer
nur für einen Begriff, den im Blick; er steht als `?begriff=<slug>` in der
Adresse. Jeder Begriff ist ein echter Verweis. Mit JavaScript wechselt der
Blick ohne neue Anfrage (`history.pushState`), ohne liefert der Server ihn.

Die Startseite zeigt weiter einen Ausschnitt als Graph:
`components/context-graph.tsx`. Ebenenzerlegung des gerichteten,
kreisfreien Konzeptgraphen (Ebene 0 = keine Voraussetzung, jede weitere
Ebene = eine über der spätesten Voraussetzung), identischer Algorithmus wie
PythonPfads Wissenslandkarte. Bewusst kein kräftebasiertes Layout — das
ordnet bei jedem Aufruf leicht anders an. Kanten liegen als SVG-Linien
unter echten `<a>`-Knoten (Tastatur-/AT-Zugriff nativ, Namen als Text im
Dokument statt als SVG-Beschriftung).

## 6. Nächste sinnvolle Ausbauschritte

Siehe [`LEHRPLAN.md`](LEHRPLAN.md) für den vollständigen Umfang. Fachlich
naheliegend als Nächstes: Organisationen/Kohorten, Live-AI-Gateway. Stufe 2
(Git & GitHub) und das Einhängen des Placement-Instruments in
`app/onboarding/` sind erledigt; offen bleibt daraus die feinere Markierung
je Lektion (siehe [`LEHRPLAN.md`](LEHRPLAN.md), „Nächste sinnvolle
Ausbauschritte" Nr. 1).
