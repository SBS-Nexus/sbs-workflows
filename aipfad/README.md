# AIPfad

Interaktive Lernplattform für AI-Kompetenz — Deutsch, DACH-Zielgruppe.
Geschwisterprojekt von `pythonpfad/` und `sqlpfad/` in diesem Repository,
als eigenständige Next.js-Anwendung.

> **AI verstehen. Werkzeuge beherrschen. Systeme bauen.**

## Diese Ausbaustufe

Volles Zielbild in [`docs/LEHRPLAN.md`](docs/LEHRPLAN.md) — 20 Stufen, 35–50
Lektionen. Diese erste Ausbaustufe baut die Grundlagen zu voller Tiefe statt
den gesamten Umfang oberflächlich. In Ausbaustufe 2 kam Git & GitHub hinzu:

- **Stufe 0 — Orientierung**: was AIPfad ist, was AI kann/nicht kann, wie
  Fortschritt gemessen wird.
- **Stufe 1 — Technischer Arbeitsplatz** (kompakt): Pfade, Terminal,
  Umgebungsvariablen.
- **Stufe 2 — Git & GitHub**: Versionsverwaltung, Branches, Merge-Konflikte
  und Zusammenarbeit über Pull Requests.
- **Stufe 4 — LLM-Grundlagen**: Tokens, Embeddings, Aufmerksamkeit,
  Training/Inferenz, Kontextfenster, Nachrichtenrollen, Halluzination.
- **Stufe 5 — Prompting-Grundlagen**: Ziel, Kontext, Constraints, Zerlegung,
  Iteration.

Die Grundlagenblöcke 0, 1, 4 und 5 umfassen 13 Lektionen, 17 Aufgaben über
8 Aufgabentypen (`ExerciseType`), 4 Labs (Terminal, Tokenizer, Kontextfenster,
Prompt-Reparatur) und 17 Konzepte im Voraussetzungsgraphen. Stufe 2 ergänzt
weitere Git-/GitHub-Lektionen und Labs; der vollständige aktuelle Umfang steht
in `docs/LEHRPLAN.md`. Alles deterministisch — **kein Aufruf an einen
externen AI-Anbieter** in dieser Ausbaustufe (siehe
[`docs/CONTENT-POLICY.md`](docs/CONTENT-POLICY.md)).

## Schnellstart

```bash
cp .env.example .env        # DEPLOYMENT_ID lokal z. B. auf "lokal" lassen
docker compose up -d        # Postgres auf Port 5433
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Demo-Konto nach dem Seeding (nur lokale Entwicklung):
`demo@aipfad.de` / `demo-passwort-lokal`

Details: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Architektur

`domain/` (reine Fachlogik) ← `server/` (Persistenz, Server Actions) ←
`app/`+`components/` (Darstellung). Details und Begründung:
[`docs/ARCHITEKTUR.md`](docs/ARCHITEKTUR.md).

Design-Entscheidungen (Typografie, Farbsystem, Signatur-Element
Wissenslandkarte): [`DESIGN.md`](DESIGN.md).

## Lernmodell

Deterministisches, versioniertes Kompetenzmodell (kein maschinelles
Lernen) — Bänder statt Prozentzahlen, individuelle Wiederholungsplanung,
progressive Hinweisleiter. Details: [`docs/LERNMODELL.md`](docs/LERNMODELL.md).

## Tests

```bash
npm run test:unit          # Domainlogik, keine I/O
npm run test:integration   # Auth + Datenbank (braucht laufendes Postgres)
npm run test:e2e           # Playwright
npm run verify              # typecheck + lint + unit + build
```

Details und aktueller Stand: [`docs/TESTING.md`](docs/TESTING.md).

**Abhängigkeiten:** Die CI prüft nach `npm ci` die Abhängigkeiten zur Laufzeit
mit `npm audit --omit=dev --audit-level=high`. Ein Befund ab „hoch“ lässt sie
scheitern. Abhilfe zuerst mit `npm update <paket>` innerhalb der erlaubten
Bereiche, mit `--before=<Datum vor 14 Tagen>`: Neue Fassungen müssen auch
transitiv mindestens zwei Wochen alt sein. Erst wenn das nicht reicht, folgt
eine Festlegung per `overrides`, mit einem Hinweis an dieser Stelle. Die
bestehenden Festlegungen beschreiben
[`docs/E4-2-BAUPLAN.md`](../docs/E4-2-BAUPLAN.md) (`oauth4webapi`) und
[`lernpfade/README.md`](../lernpfade/README.md) (`effect`, `mysql2`).

## Was diese Ausbaustufe bewusst nicht enthält

ML/DL-Grundlagen, AI-Coding, Organisationen/Kohorten, Live-AI-Gateway,
vollständiges Admin-Content-Studio.
Vollständig aufgelistet mit Begründung in
[`docs/LEHRPLAN.md`](docs/LEHRPLAN.md).
