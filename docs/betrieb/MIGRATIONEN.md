# Rücknahmegrenzen der Datenbank-Migrationen

Stand: 10. Dezember 2026 · Teil von E10 (`ENT-B12`) · geprüft durch
`scripts/check-migrationsgrenzen.mjs` in CI

## Worum es geht

Prisma hat keine Rückwärts-Migrationen, und wir schreiben keine. Eine
Bereitstellung nehmen wir zurück, indem wir **den vorigen Commit erneut
ausrollen** (Runbook R2 in [`RUNBOOKS.md`](RUNBOOKS.md)). Die Datenbank bleibt
dabei, wie sie ist: Eingespielte Migrationen bleiben eingespielt.

Ob das trägt, hängt davon ab, ob der vorige Code auf dem neueren Schema läuft.
Diese Seite sagt das für jede Migration der vier Datenbanken. Lies sie so:
„Wenn ich Code ausrolle, der **älter als diese Migration** ist – was passiert?"

Die Schema-Rücknahme per Hand (`DROP …`) ist kein vorgesehener Weg. Muss ein
Schema wirklich zurück, geschieht das als **neue Vorwärts-Migration** mit
eigener Zeile hier – und nur mit einer frischen Sicherung davor.

## Die Klassen

Die Klassen leitet der Check aus dem SQL ab. Eine Zeile mit anderen Klassen
lässt CI scheitern, ebenso eine Migration ohne Zeile.

| Klasse         | Woran der Check sie erkennt                                                                   | Was sie für die Rücknahme heißt                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `FUNDAMENT`    | erste Migration einer Datenbank                                                               | Davor gibt es keine App. Zurück heißt: Dienst und Datenbank neu aufbauen.                                             |
| `ADDITIV`      | neue Tabellen, Spalten (leer oder mit Vorgabe), Indizes, Regeln auf neuen Tabellen            | Voriger Code läuft; er sieht die neuen Teile nur nicht.                                                               |
| `VERSCHÄRFUNG` | neue Regel (CHECK, Fremdschlüssel, eindeutiger Index, `SET NOT NULL`) auf bestehender Tabelle | Voriger Code läuft, solange er die neue Regel nicht verletzt. Steht je Zeile, ob er das tut.                          |
| `LOCKERUNG`    | `DROP NOT NULL`, entfernte Regel oder entfernter Index                                        | Neuer Code legt Zeilen an, die der vorige nicht erwartet. Bricht für genau diese Zeilen.                              |
| `ENUM`         | `ALTER TYPE … ADD VALUE`                                                                      | In Postgres nicht umkehrbar. Der vorige Prisma-Client scheitert an jeder Zeile mit dem neuen Wert.                    |
| `DATEN`        | `UPDATE`, `INSERT`                                                                            | Werte wurden umgeschrieben. Der alte Stand kommt nur aus einer Sicherung zurück.                                      |
| `ZERSTÖREND`   | `DROP TABLE/COLUMN/TYPE`, `RENAME`, Typänderung, `DELETE`, `TRUNCATE`                         | Weg ist weg. Nur mit Sicherung davor, und nur in zwei Schritten (siehe unten). Bisher gibt es keine solche Migration. |

„Code zurück" beginnt immer mit **ja**, **bedingt** oder **nein**. Bei `ENUM`,
`LOCKERUNG`, `DATEN` und `ZERSTÖREND` lässt der Check kein schlichtes „ja" zu.

## Hub (`lernpfade-db`)

Seit 25.11.2026 auf Railway. Jede Migration lief einzeln beim Ausrollen
(`npm run db:deploy` im Pre-Deploy).

| Migration                                       | Klassen                   | Code zurück                                         | Folgen der Rücknahme                                                                                                                                                                                   |
| ----------------------------------------------- | ------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `lernpfade/20261125120000_organisationen`       | `FUNDAMENT`               | nein                                                | Davor kannte der Hub keine Organisationen. Kein Rückweg außer Neuaufbau.                                                                                                                               |
| `lernpfade/20261126090000_teams`                | `ADDITIV`, `VERSCHÄRFUNG` | ja                                                  | Der Fremdschlüssel liegt auf der neuen Spalte `invitations.teamId`, die voriger Code nie schreibt. Teams und Team-Einladungen bleiben gespeichert, wirken aber nicht: Eingeladene landen ohne Team.    |
| `lernpfade/20261126150000_lernplaene`           | `ADDITIV`                 | ja                                                  | Lernpläne bleiben gespeichert und sind unsichtbar.                                                                                                                                                     |
| `lernpfade/20261130120000_domains`              | `ADDITIV`                 | ja                                                  | Bestätigte Domains bleiben gespeichert; Beitritt per Domain ist aus.                                                                                                                                   |
| `lernpfade/20261201090000_abrechnung`           | `ADDITIV`, `VERSCHÄRFUNG` | bedingt: nur nach Rücksprache mit der Abrechnung    | Der eindeutige Index liegt auf der neuen Spalte `stripeCustomerId`. Voriger Code kennt keine Abos: Stripe-Webhooks laufen ins Leere, Stripe wiederholt sie bis zu drei Tage. Danach fehlen Ereignisse. |
| `lernpfade/20261202090000_testphase`            | `ADDITIV`, `DATEN`        | bedingt: Testphasen enden dann nicht mehr           | Das `UPDATE` setzte das Ende laufender Testphasen auf Anlage + 30 Tage. Der Wert bleibt und wird von vorigem Code nicht gelesen; Erinnerungen und Ablauf ruhen.                                        |
| `lernpfade/20261202100000_admin_adresse`        | `ADDITIV`                 | ja                                                  | Die Adressen der Admins bleiben gespeichert; voriger Code liest sie nicht.                                                                                                                             |
| `lernpfade/20261202110000_testphase_erinnerung` | `ADDITIV`                 | ja                                                  | Versandvermerke bleiben; vorwärts wieder ausgerollt, wird keine Erinnerung doppelt verschickt.                                                                                                         |
| `lernpfade/20261202130000_lernplan_module`      | `ADDITIV`, `VERSCHÄRFUNG` | bedingt: Moduleinträge zeigt voriger Code falsch an | Die neue Regel betrifft nur die neuen Spalten, voriger Code verletzt sie nicht. Einträge mit Modulziel haben aber keine Lektionszahl; voriger Code kennt das Modul nicht und zeigt nur den Pfad.       |
| `lernpfade/20261203090000_ust_pruefung`         | `ADDITIV`                 | ja                                                  | USt-Prüfungen bleiben als Nachweis gespeichert; neue finden nicht statt.                                                                                                                               |
| `lernpfade/20261203100000_angebot`              | `ADDITIV`, `VERSCHÄRFUNG` | ja                                                  | `collectionMethod` hat eine Vorgabe, voriger Code schreibt sie nie falsch. Angebote auf Rechnung bleiben gespeichert, neue kann niemand anfragen.                                                      |
| `lernpfade/20261208120000_sitzungssperre`       | `ADDITIV`                 | bedingt: sicherheitsrelevant                        | Sperrvermerke („überall abmelden", gesperrte Konten) bleiben gespeichert, voriger Code prüft sie nicht. Gesperrte Sitzungen gelten im Hub wieder bis zu ihrem Ablauf.                                  |
| `lernpfade/20261210120000_protokollfrist`       | `ADDITIV`                 | ja                                                  | Nur ein Index. Der stündliche Aufräumlauf fehlt im vorigen Code; über 365 Tage alte Einträge bleiben, bis wieder vorwärts ausgerollt ist.                                                              |

## AIPfad (`aipfad-db`)

Auf Railway seit 18.11.2026. Die Migrationen bis `tool_calling_lab` liefen dort
in einem Zug beim ersten Ausrollen; ein Railway-Stand davor existiert nicht.

| Migration                                      | Klassen                                | Code zurück                                                        | Folgen der Rücknahme                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aipfad/20260827142813_init`                   | `FUNDAMENT`                            | nein                                                               | Davor gibt es keine App.                                                                                                                                                                                                                                                                                             |
| `aipfad/20260828202745_hint_reveal`            | `ADDITIV`                              | ja                                                                 | Aufgedeckte Hinweise bleiben gespeichert und zählen nicht.                                                                                                                                                                                                                                                           |
| `aipfad/20260902101500_stage2_git_github`      | `ENUM`                                 | nein                                                               | Der Seed (`src/content/labs.ts`, läuft bei jedem Ausrollen) legt Labs und Aufgaben mit den neuen Arten an. Voriger Prisma-Client scheitert beim Lesen dieser Zeilen, die Lab-Übersicht bricht. Die Werte bleiben für immer im Typ.                                                                                   |
| `aipfad/20260924233907_rate_limit_buckets`     | `ADDITIV`                              | ja                                                                 | Ratengrenzen gelten nur noch im Speicher je Instanz.                                                                                                                                                                                                                                                                 |
| `aipfad/20261107120000_semantic_retrieval_lab` | `ENUM`                                 | nein                                                               | Das Lab „Semantische Suche verstehen“ liegt im Seed; voriger Code scheitert an ihm wie oben.                                                                                                                                                                                                                         |
| `aipfad/20261108120000_rag_pipeline_lab`       | `ENUM`                                 | nein                                                               | Das „RAG-Pipeline-Lab“ liegt im Seed; voriger Code scheitert an ihm wie oben.                                                                                                                                                                                                                                        |
| `aipfad/20261109190000_tool_calling_lab`       | `ENUM`                                 | nein                                                               | Das Lab „JSON & Tool-Calling“ liegt im Seed; voriger Code scheitert an ihm wie oben.                                                                                                                                                                                                                                 |
| `aipfad/20261123120000_zentrale_anmeldung`     | `LOCKERUNG`, `ADDITIV`, `VERSCHÄRFUNG` | nein, seit Konten über das gemeinsame Konto entstehen (23.11.2026) | Diese Konten haben kein eigenes Passwort (`passwordHash` ist leer). Im vorigen Schema ist das Passwort Pflicht; Prisma scheitert beim Laden solcher Konten (Fehler P2032). Rückweg ist der Schalter `FEATURE_ZENTRALE_ANMELDUNG=aus`, nicht alter Code.                                                              |
| `aipfad/20261203190000_audit_events`           | `ADDITIV`                              | bedingt: Lücke im Prüfpfad                                         | Bestehende Prüfereignisse bleiben. Für die Zeit der Rücknahme schreibt niemand welche; die Lücke ist im Betriebsprotokoll zu vermerken.                                                                                                                                                                              |
| `aipfad/20261214120000_konto_entfernt`         | `ADDITIV`                              | bedingt: Vormerkungen werden nicht zurückgenommen                  | Voriger Code beendet nach einer Kontolöschung wieder nur Sitzungen und lässt Name und Adresse stehen. Wer sich mit vorgemerkter Kennung anmeldet, bleibt vorgemerkt. Solange der Lauf nur zählt, bleibt das ohne Folgen.                                                                                             |
| `aipfad/20261216190000_http_api_lab`           | `ENUM`                                 | nein                                                               | Das „HTTP-Labor“ liegt im Seed; voriger Code scheitert an ihm: Die Lab-Übersicht bricht. Behelf vor der Rücknahme: die Zeile `http-api-lab` in `labs` löschen, der nächste Seed des neuen Codes legt sie wieder an. Gespeicherte Abschlüsse dieses Labs gehen dabei verloren, der übrige Lernstand bleibt.           |
| `aipfad/20261216230000_ki_api_lab`             | `ENUM`                                 | nein                                                               | Das „KI-API-Labor“ liegt im Seed; voriger Code scheitert an ihm: Die Lab-Übersicht bricht. Behelf vor der Rücknahme: die Zeile `ki-api-lab` in `labs` löschen, der nächste Seed des neuen Codes legt sie wieder an. Gespeicherte Abschlüsse dieses Labs gehen dabei verloren, der übrige Lernstand bleibt.           |
| `aipfad/20261221180000_ml_model_lab`           | `ENUM`                                 | nein                                                               | Das „Modell-Labor“ liegt im Seed; voriger Code scheitert an ihm: Die Lab-Übersicht bricht. Behelf vor der Rücknahme: die Zeile `modell-labor` in `labs` löschen, der nächste Seed des neuen Codes legt sie wieder an. Gespeicherte Abschlüsse dieses Labs gehen dabei verloren, der übrige Lernstand bleibt.         |
| `aipfad/20261222090000_model_workshop_lab`     | `ENUM`                                 | nein                                                               | Die „Modell-Werkstatt“ liegt im Seed; voriger Code scheitert an ihm: Die Lab-Übersicht bricht. Behelf vor der Rücknahme: die Zeile `modell-werkstatt` in `labs` löschen, der nächste Seed des neuen Codes legt sie wieder an. Gespeicherte Abschlüsse dieses Labs gehen dabei verloren, der übrige Lernstand bleibt. |

## PythonPfad (`pythonpfad-db`)

Auf Railway seit 18.11.2026, alle Migrationen bis `organisationen` in einem Zug.

| Migration                                                 | Klassen                                | Code zurück                                                        | Folgen der Rücknahme                                                                                                                                                             |
| --------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pythonpfad/20260801124109_init`                          | `FUNDAMENT`                            | nein                                                               | Davor gibt es keine App.                                                                                                                                                         |
| `pythonpfad/20260801151326_lernsitzung_letzte_aktivitaet` | `ADDITIV`, `DATEN`                     | bedingt: Sitzungen werden wieder falsch geteilt                    | Das `UPDATE` füllte die neue Spalte aus Ende oder Beginn der Sitzung. Voriger Code liest sie nicht, misst Untätigkeit wieder ab Sitzungsbeginn und teilt lange aktive Sitzungen. |
| `pythonpfad/20260804190934_meilensteine`                  | `ADDITIV`                              | ja                                                                 | Vergebene Meilensteine bleiben gespeichert und sind unsichtbar.                                                                                                                  |
| `pythonpfad/20260804193437_organisationen`                | `ADDITIV`                              | ja                                                                 | Die app-eigenen Organisationstabellen liest kein Code mehr; Organisationen liegen seit E5 im Hub.                                                                                |
| `pythonpfad/20261124090000_zentrale_anmeldung`            | `LOCKERUNG`, `ADDITIV`, `VERSCHÄRFUNG` | nein, seit Konten über das gemeinsame Konto entstehen (24.11.2026) | Wie bei AIPfad: Konten ohne eigenes Passwort brechen vorigen Code. Rückweg ist `FEATURE_ZENTRALE_ANMELDUNG=aus`.                                                                 |
| `pythonpfad/20261214120000_konto_entfernt`                | `ADDITIV`                              | bedingt: Vormerkungen werden nicht zurückgenommen                  | Wie bei AIPfad.                                                                                                                                                                  |

## SQLPfad (`sqlpfad-db`)

Auf Railway seit 18.11.2026. Die Übungsdatenbanken im SQL Server
(`sqlpfad-mssql`) sind nicht Teil dieser Migrationen; sie werden aus dem
Lehrplan neu aufgebaut.

| Migration                                         | Klassen                                | Code zurück                                                        | Folgen der Rücknahme                                                                                                  |
| ------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `sqlpfad/20260814223107_fundament`                | `FUNDAMENT`                            | nein                                                               | Davor gibt es keine App.                                                                                              |
| `sqlpfad/20260817185213_wiederholungsplanung_sm2` | `ADDITIV`                              | ja                                                                 | Die Spalte hat die Vorgabe 0. Voriger Code plant Wiederholungen ohne sie; der Zählerstand bleibt für später erhalten. |
| `sqlpfad/20261124090000_zentrale_anmeldung`       | `LOCKERUNG`, `ADDITIV`, `VERSCHÄRFUNG` | nein, seit Konten über das gemeinsame Konto entstehen (24.11.2026) | Wie bei AIPfad. Rückweg ist `FEATURE_ZENTRALE_ANMELDUNG=aus`.                                                         |
| `sqlpfad/20261214120000_konto_entfernt`           | `ADDITIV`                              | bedingt: Vormerkungen werden nicht zurückgenommen                  | Wie bei AIPfad.                                                                                                       |

## Was daraus heute folgt

- **Zurückrollen geht überall bis zum Stand nach `zentrale_anmeldung`.** In den
  drei Apps ist das die harte Grenze; älterer Code bricht an Konten ohne
  Passwort. Im Hub ist jeder Rücksprung innerhalb der Railway-Zeit möglich,
  bei Abrechnung und Sitzungssperre mit den genannten Folgen.
- **Vor jedem Zurückrollen** die Migrationen zwischen Ziel und aktuellem Stand
  ansehen:

  ```bash
  git diff --name-only <ziel-sha> <aktueller-sha> -- '*/prisma/migrations/*/migration.sql'
  ```

  Steht bei einer davon „nein", wird nicht zurückgerollt, sondern vorwärts
  behoben. Bei „bedingt" entscheidet, wer ausrollt, und vermerkt die Folge im
  Betriebsprotokoll.

## Regeln für neue Migrationen

1. **Jede Migration bekommt hier ihre Zeile im selben PR.** CI prüft das.
2. **Erweitern, dann umstellen, dann aufräumen.** Eine Spalte, die weg soll,
   verschwindet in einem eigenen, späteren PR – erst wenn kein ausgerollter
   Code sie mehr liest. Dieser zweite Schritt ist `ZERSTÖREND` und braucht
   ausdrückliche Freigabe (wie E05E für `csrfSecret`).
3. **Enum-Werte nur, wenn der Rücksprung davor nicht mehr gebraucht wird.**
   Sonst lieber eine Textspalte mit CHECK-Regel: Die lässt sich ändern.
4. **Datenänderungen sind wiederholbar geschrieben** (ein zweiter Lauf ändert
   nichts) und stehen in derselben Migration wie die Spalte, die sie füllen.
5. **Vor dem Ausrollen jeder Migration, die nicht nur `ADDITIV` ist,** eine
   Sicherung von Hand anlegen (ab Railway Pro, siehe
   [`SICHERUNG.md`](SICHERUNG.md)).
