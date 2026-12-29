# Enterprise-Roadmap

Grundlage: `docs/ENTERPRISE-READINESS.md`, Stand
`b3454762a9c316a3aa4d78e9ed6216eb4da730fd`.

Eine Änderung je Zweck. Jede Änderung ist für sich prüfbar, für sich
auslieferbar und für sich zurücknehmbar — außer dort, wo das ausdrücklich
nicht geht; dann steht es da.

## Zwei Freigabeziele

`AIPFAD_ENTERPRISE_FOUNDATION_V1` deckt die 15 Fundamentblocker
(`ENT-B01`–`ENT-B15`). `AIPFAD_PAID_ENTERPRISE_GA` deckt zusätzlich die
sechs GA-Blocker (`ENT-G01`–`ENT-G06`). Kein Punkt steht in beiden.

### Tore für das Fundament

| Tor               | Kriterium                                                                                                                                                        | Beleg                                   | Blocker            |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------ |
| PRODUKT           | Organisation, Mitgliedschaft und Rollen nutzbar                                                                                                                  | E2E je Rolle                            | B01, B02           |
| SICHERHEIT        | `UNABHÄNGIGE_SICHERHEITSPRÜFUNG = BESTANDEN`; Ratenzähler nachweislich über zwei unabhängige Verbindungen geteilt                                                | Prüfbericht + Nebenläufigkeitsprotokoll | B07, B08           |
| DATEN             | Aufbewahrung läuft; Auskunft und Löschung bedienbar; jeder zu diesem Zeitpunkt als prüfpflichtig eingestufte Vorgang schreibt sein Ereignis (Verzeichnis in E07) | Laufprotokoll + Integration             | B03, B04, B05, B06 |
| MANDANTEN         | Fremde Organisationsdaten auf keinem Weg lesbar                                                                                                                  | Isolationssuite                         | B01, B02           |
| AUTHENTIFIZIERUNG | Leerlauf-Ablauf, Sitzungsentzug, Passwort-Wiederherstellung                                                                                                      | Integration + E2E                       | B09, B10           |
| AUTORISIERUNG     | Vollständige Matrix, Standard verweigert                                                                                                                         | tabellengetriebene Prüfung              | B02                |
| BETRIEB           | Wiederherstellung belegt; Runbooks; Konfiguration bricht früh ab                                                                                                 | Wiederherstellungsprotokoll             | B11, B12, B13      |
| BEOBACHTBARKEIT   | Anfrage-Kennung auf allen Serverpfaden                                                                                                                           | Prüfung                                 | B14                |
| INHALTE           | Alle sieben Lab-Arten unter kanonischem Vertrag                                                                                                                  | `content:validate`                      | B15                |
| BARRIEREFREIHEIT  | axe ohne serious/critical                                                                                                                                        | CI                                      | —                  |
| TESTS             | Alle acht Prüfschritte aus `.github/workflows/aipfad-ci.yml` grün; Isolations- und Migrationssuite vorhanden                                                     | CI                                      | —                  |
| DOKUMENTATION     | Kein Dokument behauptet eine unwirksame Maßnahme                                                                                                                 | Prüfliste                               | —                  |

**Das Produkttor verlangt bewusst keine Zuweisung und keine Kohorten.** Die
gehören zu GA. Die vorige Fassung forderte beides im V1-Tor und stufte es
zugleich als nicht-V1 ein — dieser Widerspruch ist damit aufgelöst.

### Zusätzliche Tore für GA

| Tor          | Kriterium                                           | Blocker |
| ------------ | --------------------------------------------------- | ------- |
| PRODUKT      | Kohorten, Zuweisung, Berichte nutzbar               | G01–G03 |
| IDENTITÄT    | OIDC gegen mindestens einen echten Anbieter erprobt | G04     |
| MANDANTEN    | Organisation samt Daten vollständig löschbar        | G05     |
| KAUFMÄNNISCH | SLO, Supportweg, Eskalation beschrieben und besetzt | G06     |

## Reihenfolge

Wahrheit in den Dokumenten zuerst, dann der Konfigurationsvertrag, dann die
unwirksamen Maßnahmen, dann Mandanten. Ein Mandantenmodell auf einer
Ratenbegrenzung zu bauen, die bei zwei Instanzen nicht hält, verschiebt nur
das Problem.

`E02` steht **vor** `E03`, und das ist eine Korrektur: Die vorige
Zusammenfassung empfahl E01 → E03 → E04 und ließ E02 stillschweigend aus.
E03 legt eine Tabelle an, E04A einen geplanten Lauf, E06 eine
Bereitstellungskennung — alle drei brauchen einen Konfigurationsvertrag, der
beim Start abbricht statt beim ersten Zugriff.

---

# Fundament

### E01A — Wahrheit in Dokumenten und Kommentaren

**WARUM** Mehrere Dokumente **und vier Quellkommentare** beschreiben
Maßnahmen, die es so nicht gibt.

**UMFANG — Dokumente**

- Zwölf Quellenangaben ohne `pythonpfad/`-Präfix (`LEHRPLAN.md:61`).
- Vier Verweise auf Dokumente, die es im Baum überhaupt nicht gibt:
  `setup-commands.ts:7` (`spec §44/§45`), `orientierung.ts:6` (`Plan §11`),
  `app-header.tsx:28` (`plan §9`), `LEHRPLAN.md:45` (`Spec §55`).
- `DEPLOYMENT.md` Punkt 5 („sofern vorhanden" — der CI-Workflow existiert).
- `SECURITY.md:145` nennt „aller **sieben** Interaktionsformen"; es sind
  zehn. Dieselbe veraltete Zahl war über `docs/` bereits in die erste Fassung
  dieser Bestandsaufnahme gewandert.
- `LEHRPLAN.md:17` nennt „17 Aufgaben über **6** Interaktionsformen" und
  zählt danach acht Namen auf.

**UMFANG — Kommentare im Quelltext.** Vier Kommentare behaupten das Gegenteil
dessen, was der Code tut:

| Stelle                          | Behauptung                                             | Wirklichkeit                         |
| ------------------------------- | ------------------------------------------------------ | ------------------------------------ |
| `src/proxy.ts:7`                | Prüfung „über `requireUser()`/`requireAdmin()`"        | `requireAdmin()` hat keinen Aufrufer |
| `src/proxy.ts:10`               | „zweite Verteidigungslinie neben dem CSRF-Token"       | es gibt keine Token-Prüfung          |
| `src/server/auth/session.ts:21` | „für Formulare wird ein Double-Submit-Token verwendet" | wird es nicht                        |
| `src/server/env.ts:6`           | „schlägt der Start fehl"                               | erst beim ersten Zugriff (siehe E02) |

**NICHT-UMFANG** Kein ausführbarer Code. Kommentare sind kein Verhalten — sie
ändern nichts, was eine Prüfung sehen könnte, und gehören deshalb hierher und
nicht in E01B.
**SCHEMA** keins. **RÜCKNAHME** trivial.
**FERTIG** Kein Verweis im Baum löst ins Leere, **und** kein Kommentar
behauptet eine Maßnahme, die es nicht gibt. Das Tor DOKUMENTATION wird
entsprechend auf „Dokument oder Kommentar" gelesen.

### E01B — Kanonische Inhaltsverträge · `ENT-B15`

**WARUM** `validateCourseGraph()` prüft Lab-Konfigurationen nur für
`MERGE_CONFLICT`, `BRANCH` und `GIT_STATE`. Vier von sieben Arten sind **nicht durch die Inhaltsprüfung beim Bauen
gedeckt** — sie haben heute nur ein Schema in der Maske, das erst beim
Anzeigen greift. „Ungeprüft" wäre falsch; die Bestandsaufnahme sagt das
unter L bereits richtig.
**UMFANG** Verträge für `TERMINAL`, `TOKENIZER`, `CONTEXT_WINDOW`,
`PROMPT_REPAIR`; Einbindung in `validateCourseGraph()`.
**VERHALTEN** **Dies ändert Verhalten.** Inhalte, die bisher durch die
Prüfung kamen, fallen künftig durch. Das ist der Zweck, und es ist der
Grund, warum diese Änderung von E01A getrennt ist.
**RÜCKNAHME** Verträge entfernen; bereits abgelehnte Inhalte gelten dann
wieder als gültig.
**TESTS** Je Art eine absichtlich fehlerhafte Konfiguration, die rot wird.
**ABLAGE** Die vier neuen Verträge gehören als gemeinsame Module nach
`src/domain/labs/`, wie `git-state-config.ts` es vormacht: eine Quelle, zwei
Aufrufer (Maske und Validator). Die heutigen Schemata in den Masken
(`terminal-lab.tsx:9` und drei weitere) werden dadurch **ersetzt**, nicht
verdoppelt.
**NICHT-UMFANG** Der `CommandReference`-Beispielvertrag gehört nicht hierher
— anderer Inhaltstyp, eigener Validator (`schema.ts:408`). Er steht als E01D.
**FERTIG** Sieben von sieben Lab-Arten unter einem kanonischen Vertrag.

### E01C — Pfaddienst absichern

**WARUM** `path-service` hat keine eigenen Integrationsprüfungen;
`getOrCreatePath` sucht und legt dann an, ohne Transaktion und ohne
eindeutigen Index.
**UMFANG** Integrationsabdeckung; Nebenläufigkeit und Idempotenz, soweit
erreichbar.
**NICHT-UMFANG** **keine** Umbauten am Produktionscode, solange keine
Prüfung einen echten Fehler zeigt. Heute ist der Zweig statisch
unerreichbar (siehe Bestandsaufnahme I).
**FERTIG** Entweder ist die Unerreichbarkeit durch eine Prüfung belegt, oder
ein echter Fehler ist gezeigt — und dann erst behoben.

### E01D — CommandReference-Beispiele

**WARUM** Eigener Inhaltstyp mit eigenem Validator; in E01B wäre er ein
Fremdkörper, den dessen Fertigkriterium nicht abdeckt.
**UMFANG** Vertrag, der Beispiele gegen die beschriebenen Befehle hält.
**VERHALTEN** Ändert Verhalten wie E01B: Bisher durchgelassene Inhalte fallen
künftig durch.
**TESTS** Ein absichtlich widersprüchliches Beispiel wird rot.

### E02 — Konfigurationsvertrag · `ENT-B13`

**WARUM** `getEnv()` läuft verzögert; ein fehlendes `AUTH_SECRET` fällt erst
beim ersten Zugriff auf. `AUTH_SECRET` wird zudem von keiner Zeile
verbraucht.
**UMFANG** `instrumentation.ts`, die `getEnv()` beim Start erzwingt;
Entscheidung über `AUTH_SECRET` — verbrauchen oder aus dem Vertrag entfernen,
kein drittes Ergebnis; Bereitstellungskennung als Variable.
**SICHERHEIT** Eine erzwungene Variable zu entfernen ist eine
Betriebsänderung und gehört zusammen mit `DEPLOYMENT.md` ausgeliefert.
**TESTS** Start ohne Variable schlägt fehl, mit verständlicher Meldung.

### E03 — Gemeinsame Ratenbegrenzung · `ENT-B07`

**WARUM** `new Map()` je Prozess auf einer waagerecht skalierenden Plattform.
**UMFANG** PostgreSQL-gestützter Zähler hinter der **unveränderten**
Schnittstelle `checkRateLimit()`/`enforceRateLimit()`.
**NICHT-UMFANG** kein Redis, keine neue Infrastruktur.
**SCHEMA** eine Tabelle. **MIGRATION** additiv.
**RÜCKNAHME** Umschalter zurück auf den Speicherzähler; Tabelle bleibt liegen.

**Abnahmekriterien** — ohne diese gilt die Änderung als unfertig:

- Zählen und Prüfen in **einer** atomaren Anweisung oder Transaktion.
- Nachweis über **zwei unabhängige Datenbankverbindungen**, nicht in einem Prozess.
- Beschränkte Schlüsselmenge; kein unbegrenztes Tabellenwachstum.
- Ablauf und Aufräumen festgelegt und ausgeführt.
- Index, der zur Abfrage passt.
- Verhalten bei nicht erreichbarer Datenbank **ausdrücklich entschieden**
  (sperren oder durchlassen) und geprüft.
- Gemessener Zusatzaufwand je Anfrage, dokumentiert.
- Keine E-Mail-Adresse und keine IP länger gespeichert, als der Zähler sie
  braucht.

### E04A — Aufbewahrung ausführen · `ENT-B03`

**WARUM (Ausgangslage vor E04A)** `applyRetentionPolicy()` hatte keinen
Aufrufer; `vercel.json` enthielt `crons: []`.
**UMFANG** Geschützte Route und Cron-Eintrag; **Trockenlauf zuerst**;
Laufprotokoll; Idempotenz; festgelegtes Verhalten bei Teilfehlern.

Der Lauf trägt eine **Menge von Aufbewahrungsregeln**, je Datenart mit eigener
Frist und eigener Variable; `ATTEMPT_RETENTION_DAYS` ist die erste. Spätere
Änderungen melden ihre Frist hier an, statt einen zweiten Lauf zu bauen — E07
tut genau das für die Auditzeilen. Vor E04A löschte `applyRetentionPolicy()` nur
`Attempt` nach einer einzigen Variablen. E04A ersetzt diesen Einzelfall durch
den gemeinsamen Regelrahmen; genau deshalb gehört der Rahmen in diesen Umfang
und nicht erst in die Beschreibung von E07.
**SICHERHEIT** Route nur mit geheimem Kopfzeilenwert.
**RÜCKNAHME** Cron leeren. Bereits gelöschte Daten kommen nicht zurück —
deshalb der Trockenlauf.
**TESTS** Zu alter Datensatz verschwindet, jüngerer bleibt; zweiter Lauf
ändert nichts; eine zweite angemeldete Regel läuft, ohne die erste zu
berühren.

### E04B — Datenauskunft · `ENT-B04`

**STAND** Geliefert: Profil `/profil`, Verzeichnis in
`src/server/konto/datenverzeichnis.ts`, Prüfungen in
`tests/integration/konto-daten.test.ts` und `e2e/profil.spec.ts`. Die
Vollständigkeit ist zusätzlich je Spalte über die Prisma-Typen erzwungen.
Live seit 07.12.2026 (Merge `a89b603`, Railway-Bereitstellung `211ea84f`).

**VORAUSSETZUNG E07.** Dieser Punkt setzt die Auditgrundlage voraus, nicht
nur E04C tut das: Der Export enthält `AuditEvent`-Zeilen, und ein gelungener
Export schreibt `PERSONAL_DATA_EXPORTED`. Beides braucht das Modell aus E07.
E04B legt `AuditEvent` deshalb **nicht selbst** an — es bringt nur seinen
eigenen Erzeuger mit. Seit E07 steht das Modell bereit; der Erzeuger fehlt
noch und gehört hierher.

**UMFANG** Selbstexport für die angemeldete Person; vollständiges
Verzeichnis der personenbezogenen Daten; festes Ausgabeschema.
**PERSONENBEZUG IST EINE ZWEITE ACHSE.** Der Lebenszyklus sagt, wann etwas
verschwindet; er sagt **nicht**, ob Personenbezug darin steckt. Beides sind
verschiedene Fragen, und der Export hängt an der zweiten:

| Klassifizierung                  | Bedeutung                                   | Heute darin                                                                           |
| -------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------- |
| `PERSONENBEZOGEN`                | gehört in den Selbstexport                  | die nutzereigenen Modelle; `AuditEvent`, soweit ein Akteursabdruck die Person benennt |
| `ANONYM`                         | kein Bezug herstellbar, gehört nicht hinein | `AnalyticsEvent`                                                                      |
| `BETRIEBLICH_OHNE_PERSONENBEZUG` | Technik, kein Bezug                         | Inhalte, betrieblicher Zustand                                                        |

`AuditEvent` zeigt, warum eine Achse nicht reicht: Es ist **plattformeigen**
(überdauert Konto und Organisation) und zugleich **personenbezogen**, sobald
der Abdruck eine Person benennt. Ein Export, der nur den Fremdschlüsseln auf
`User` folgt, übersieht es — genau dort hat `AuditEvent` keinen.

**UMFANG (Ergänzung)** Der Export enthält deshalb auch die `AuditEvent`-Zeilen,
deren Akteursabdruck die anfragende Person benennt.

**NICHT-UMFANG** **Keine** `AnalyticsEvent`-Zeilen. Sie sind ohne
Personenbezug erhoben; sie einer Person zuzuordnen — etwa über zeitliche
Nähe — wäre genau die Verknüpfung, die das Modell vermeidet.
**SICHERHEIT** Nur die eigene Sitzung, niemals eine Kennung aus der Eingabe.
**AUDIT** Ein gelungener Export schreibt `PERSONAL_DATA_EXPORTED` (Modell aus
E07). Wer die Daten einer Person herausgibt, hinterlässt eine Spur — das ist
der Sinn des Verzeichnisses.
**RÜCKNAHME** Die Fähigkeit ja, die geschriebenen Auditzeilen nicht.
**TESTS** Der Export enthält jedes als `PERSONENBEZOGEN` geführte Modell,
`AuditEvent` eingeschlossen. Die Gegenprüfung läuft gegen das
**Klassifizierungsverzeichnis**, nicht gegen die Fremdschlüssel: Ein neues
dauerhaftes Modell muss entweder erklären, wie es im Selbstexport vorkommt,
oder warum es nicht hineingehört — sonst schlägt die Vollständigkeitsprüfung
fehl. Der Vorgang schreibt sein Ereignis.

### E04C — Kontolöschung · `ENT-B05`

**STAND** Gebaut und geprüft, aber hinter `FEATURE_KONTO_LOESCHEN` (Vorgabe
`aus`), bis E10 Sicherung und Wiederherstellung belegt. Einschalten:
`docs/DEPLOYMENT.md`. Seit 07.12.2026 mit ausgeliefert (`a89b603`); in der
Produktion steht `FEATURE_KONTO_LOESCHEN=aus` ausdrücklich gesetzt, das Profil
verweist bis dahin auf die Datenschutzhinweise.

**UMFANG** Bestätigter, destruktiver Ablauf mit erneuter Anmeldung als
Grenze; Kaskadenprüfung.
**AUDIT** Schreibt `ACCOUNT_DELETED` (Modell aus E07). Der Eintrag überdauert das Konto ausdrücklich; dafür steht der
Akteursbezug ohne Kaskade.
**RÜCKNAHME** **Keine.** Diese Änderung ist im Betrieb nicht rücknehmbar;
zurücknehmen lässt sich nur der Zugang zur Funktion, nicht ihre Wirkung.
Wiederherstellung ist ausschließlich über eine Sicherung möglich — was E10
zur Voraussetzung für den produktiven Einsatz dieser Funktion macht.
**WAS GELÖSCHT WIRD — UND WAS NICHT.** Die vorige Fassung sagte in einem
Satz, es bleibe „in keiner Tabelle eine Zeile der Person" und „der
Auditeintrag überlebt sie". Beides zugleich geht nicht: Der Eintrag trägt eine
Akteurskennung, ist also eine Zeile über die Person.

Gelöscht werden das Konto und jedes **nutzereigene** Modell.
**Organisationseigene** Zeilen richten sich nach ihrer eigenen Beziehung —
eine Mitgliedschaft endet mit dem Konto, die Organisation selbst nicht.
**Plattformeigene** Zeilen bleiben: `AuditEvent` behält den minimalen
Akteursabdruck, den die Prüfregel verlangt, und verfällt allein über seine
eigene Frist aus E07.

Deshalb steht hier **nicht** „alle personenbezogenen Daten sind gelöscht".
Das wäre eine stärkere Aussage, als der Ablauf einlöst, und dieses Dokument
trifft keine rechtliche Einordnung — es beschreibt das technische Verhalten.

**TESTS** Die Nutzerzeile ist fort; jedes nutzereigene Modell hat keine Zeile
dieser Person mehr; organisationseigene Zeilen sind nach ihrer eigenen
Beziehung behandelt; die Auditzeilen, die überdauern sollen, sind da; ihre
Felder entsprechen der Sparsamkeitsregel aus E07.

### E05A — Sitzungslebenszyklus · `ENT-B09`

**UMFANG** Leerlauf-Ablauf über das vorhandene `lastSeenAt`;
`destroyAllSessions()` an eine Oberfläche binden.
**TESTS** Sitzung nach Leerlauf ungültig; „überall abmelden" beendet
nachweislich alle Sitzungen, nicht nur die aktuelle.

**STAND** Geliefert: Leerlauf-Ablauf nach sieben Tagen
(`SESSION_IDLE_DAYS` in `src/server/auth/session.ts`), im Profil die
angemeldeten Geräte und „Überall abmelden“. Mit dem gemeinsamen Konto geht
es danach wie beim Abmelden über dessen Abmeldung. Prüfungen:
`tests/integration/sitzungen.test.ts`, `e2e/profil.spec.ts` (zwei Browser).
Live seit 07.12.2026 (Merge `1555a9b`, Railway-Bereitstellung `a7a79c47`).

### E05B — Kontowiederherstellung · `ENT-B10`

**WARUM** Das Fundamenttor verlangt Passwort-Wiederherstellung; bisher gab
es dafür keine Änderung im Programm.
**UMFANG** Anforderung; kurzlebiges, einmal verwendbares Merkzeichen; **nur
als Hash gespeichert**; Ablauf; Schutz gegen Wiedereinspielen; **neutrale
Antwort**, damit die Anforderung nicht verrät, welche Adressen existieren;
Passworttausch; **alle Sitzungen beenden** nach erfolgreichem Tausch.
**ZUSTELLUNG** Wenn noch kein Anbieter gewählt ist, wird **nur die
Schnittstelle** festgelegt (`sendeMail(empfaenger, vorlage, daten)`), mit
einer Umsetzung fürs Protokoll in der Entwicklung. Kein Anbieter wird in
diesem Programm erfunden.
**ABHÄNGIGKEIT** Die offene Entscheidung zur E-Mail-Bestätigung (siehe
Bestandsaufnahme O) ist **vorher** zu treffen — beide teilen sich diese
Grenze.
**TESTS** Merkzeichen wirkt genau einmal; abgelaufenes wird abgewiesen;
Antwort ist für bekannte und unbekannte Adressen gleich; nach dem Tausch ist
jede alte Sitzung ungültig.

**STAND** Neu zugeschnitten. Seit E4.2 liegt die Anmeldung beim gemeinsamen
Konto (Schalter `an` seit 23.11.2026), die eigenen Formulare nehmen nichts
mehr an. Anforderung, Merkzeichen, neutrale Antwort und Passworttausch
übernimmt ZITADEL: „Passwort vergessen?“ in der Anmelde-App, Mail über
konto-mail. Offen war nur der letzte Punkt. ZITADEL v4.20.5 schickt die
Rückkanal-Abmeldung nur beim Abmelden (`session.terminated`,
`user.human.signed.out`). Nach Passworttausch, Sperre, Deaktivierung oder
Löschung liefen die Sitzungen der Apps bis zu 30 Tage weiter.

Gebaut im Anmeldevertrag für alle drei Apps:

- Eine Ausführung in ZITADEL (Actions v2) schickt diese vier Ereignisse
  signiert an `POST /auth/konto-ereignis`. Eingerichtet wird sie mit
  `konto/einrichtung/einrichten.mjs --ereignisse`.
- Die Route prüft die Signatur mit `AUTH_EREIGNIS_SCHLUESSEL` und beendet
  alle Sitzungen der Person, die vor dem Ereignis entstanden sind.
- Ohne Schlüssel antwortet die Route mit 404.

Prüfungen:

- `tests/unit/zentral-ereignis.test.ts`
- `tests/integration/zentrale-anmeldung.test.ts`
- die Strecke `e2e-konto/zentrale-anmeldung.spec.ts` gegen einen echten
  ZITADEL: Passworttausch und Sperre beenden die App-Sitzung, die Sitzung
  beim Konto bleibt bestehen

Live seit 08.12.2026 in allen drei Apps (Merge `0c040da`). Die Ziele
`lernpfade-ereignisse-<app>` und die vier Ausführungen in
konto.lernpfade.net hat ein befristeter System-Nutzer angelegt, der danach
wieder entfernt wurde. Den Schlüssel bekam jede App als Datei an Railway.
Railway-Bereitstellungen: AIPfad `be0dac2c`, PythonPfad `b74e80a7`,
SQLPfad `9db9cb24`. Live-Probe je App: ohne und mit falscher Signatur 401,
signiertes `user.locked` für eine unbekannte Person 200 mit null beendeten
Sitzungen. Echte Konten wurden dabei nicht berührt.

**Lernstand nach einer Kontolöschung in den Apps (14.12.2026): Befund und
Entscheidung, Schritt 1 live seit 14.12.2026.** Davor endeten nach
`user.removed` in AIPfad, PythonPfad und SQLPfad nur die Sitzungen. Name,
Adresse und Lernstand blieben, und kein anderer Weg entfernte sie. Die
Datenschutzerklärung (Abschnitt 5) verspricht dagegen, dass der Lernstand
zusammen mit dem Konto gelöscht wird. Entschieden ist: vormerken und nach
14 Tagen löschen, scharf geschaltet erst nach E10b. Der Befund beschreibt den
Stand vor Schritt 1.

_Befund 1: Was bleibt._ `destroyKontoSitzungen` löscht nur Zeilen aus
`auth_sessions`. Nachgestellt am 14.12.2026 mit den Migrationen jeder App in
einer Wegwerfdatenbank. Es bleiben die Nutzerzeile (`users` mit Name, Adresse,
`authSubject`, Lernziel, Einstufung) und je App neun Tabellen mit Lernstand:

| In allen drei Apps                                                                                                                                                | Nur hier                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `attempts` (mit Antworten, Code, Abfragen), `lesson_progress`, `concept_mastery`, `review_queue_items`, `learning_paths`, `learning_sessions`, `milestone_awards` | AIPfad: `lab_attempts`, `hint_reveals`; PythonPfad: `project_submissions`, `tutor_interactions`; SQLPfad: `project_submissions`, `sandboxes` |

- **Neuanmeldung blockiert:** Die alte Zeile hält die Adresse belegt. Wer sich
  mit derselben Adresse neu registriert, bekommt beim Konto eine neue Kennung,
  und jede App, die er genutzt hatte, weist ihn mit `adresse-vergeben` ab
  (`kontoFuerIdentitaet`). Der Hinweis rät, sich mit dem bisherigen Konto
  anzumelden. Das gibt es nicht mehr.
- **Bisher kein Fall seit der Anbindung:** In den Live-Logs der drei Apps steht
  seit dem 08.12.2026 kein `user.removed`, nur die Proben. Ob vorher Konten
  gelöscht wurden, ist nicht geprüft.

_Befund 2: Kein anderer Weg._

- **Runbook:** Keines beschreibt die Löschung eines Kontos auf Wunsch. Die
  Datenschutzerklärung (Abschnitt 4) und das Profil in AIPfad verweisen aber
  auf eine Mail an den Betrieb. Wer dort nur das Konto in ZITADEL löscht, lässt
  drei Lernstände zurück.
- **Aufbewahrungslauf:** Er läuft nur in AIPfad, im Trockenlauf, und erfasst
  Versuche und Auditzeilen nach Alter. In PythonPfad und SQLPfad ruft niemand
  `applyRetentionPolicy()` auf.
- **Selbst löschen beim Konto:** ZITADEL v4.20.5 verlangt dafür
  `user.self.delete`. `einrichten.mjs` vergibt keine Rolle mit diesem Recht.
  Löschen kann heute also nur der Betrieb (an der echten Instanz nicht
  geprüft).
- **Geplant war es anders:** Nach `docs/E4-KONTO-PLAN.md`, Abschnitt 6, sollte
  das Ereignis die Löschung in jeder App auslösen. E05B hat davon nur das Ende
  der Sitzungen gebaut.

_Befund 3: Die Selbstlöschung lässt sich im Kern wiederverwenden._ Ein
`DELETE` der Nutzerzeile nimmt in jeder App alle neun Tabellen und die
Sitzungen mit (`ON DELETE CASCADE`, gegen `pg_constraint` geprüft).

| App        | Löschkern                                                                                          | Für das Ereignis nutzbar                                                                           | Schalter                             |
| ---------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------ |
| AIPfad     | `loescheKonto(userId)` in `kontoloeschung.ts`, schreibt `ACCOUNT_DELETED` in derselben Transaktion | Ja. Der Eintrag nennt aber die Person als handelnd; der Auslöser muss ein Parameter werden         | `FEATURE_KONTO_LOESCHEN`, live `aus` |
| PythonPfad | eine Zeile in `deleteAccountAction`                                                                | Erst als eigene Funktion. Die Action selbst verlangt Sitzung, getipptes Wort und frische Anmeldung | keiner, Löschen ist live             |
| SQLPfad    | eine Zeile in `loescheKonto` (`konto-actions.ts`)                                                  | wie PythonPfad                                                                                     | keiner, Löschen ist live             |

Den Schalter gibt es nur in AIPfad, auch wenn R2 in `RUNBOOKS.md` „Apps“ sagt.
PythonPfad und SQLPfad löschen auf Wunsch schon heute endgültig, ohne Sicherung
und ohne Prüfereignis.

_Befund 4: Ein verlorenes Ereignis fällt nicht auf._ ZITADEL stellt einmal zu
und verwirft, was älter als fünf Minuten ist (`MaxTtl`). Scheitert die App,
antwortet sie 503 und schreibt eine Logzeile. Der Fehler ist abgefangen und
geht deshalb nicht an Sentry. „Sperren und wieder entsperren“ aus
`SECURITY.md` hilft hier nicht, weil es das Konto nicht mehr gibt. Jede
Variante, die ihr Versprechen hält, braucht darum einen Abgleich mit dem Konto.

_Varianten._

|                         | A: sofort löschen                                          | B: vormerken, nach Frist löschen (gewählt)     | C: von Hand                     |
| ----------------------- | ---------------------------------------------------------- | ---------------------------------------------- | ------------------------------- |
| Nach dem Ereignis       | alles weg                                                  | Name und Adresse weg, Lernstand nach 14 Tagen  | nichts, bis der Betrieb handelt |
| Falsches Konto gelöscht | Lernstand in drei Apps verloren, Rettung nur per Sicherung | 14 Tage lang umkehrbar                         | Lernstand bleibt erhalten       |
| Verlorenes Ereignis     | Abgleich löscht selbst endgültig                           | Abgleich merkt nur vor                         | bleibt liegen                   |
| Aufwand                 | Löschkern und Abgleich                                     | dazu eine Spalte je App und ein täglicher Lauf | nur ein Runbook                 |

Für B spricht vor allem der Abgleich. „Dieses Konto gibt es nicht“ kann falsch
sein: Wird `konto-db` auf einen älteren Stand zurückgesetzt, fehlen dort alle
seither angelegten Konten. In A löschte der nächste Abgleich deren Lernstand
endgültig.

_Vorschlag B im Einzelnen._

1. **Ereignis `user.removed`**, in einer Transaktion: alle Sitzungen der Person
   beenden (ohne Zeitvergleich, die Kennung kommt nie wieder), `name` und
   `email` durch Platzhalter ersetzen, `kontoEntferntAm` setzen. Damit ist die
   Adresse sofort wieder frei. Ein zweites Ereignis ändert nichts. Sperre,
   Deaktivierung und Passworttausch beenden weiterhin nur Sitzungen.
2. **Täglicher Lauf:** Er löscht Zeilen, deren `kontoEntferntAm` älter als
   14 Tage ist, je Person in einer eigenen Transaktion. Die Frist steht auch in
   der Löschbedingung, damit eine gleichzeitig zurückgenommene Vormerkung gilt.
   Mehr als zehn Konten auf einmal löscht er nicht, sondern meldet sie. Wer
   eine laufende Sitzung hat, wird nie gelöscht. Der Lauf ist eine gemeinsame
   Funktion im Anmeldevertrag. In AIPfad hängt er am nächtlichen
   Aufbewahrungslauf, aber nicht als dritte Regel: Sonst schaltete
   `RETENTION_MODE=execute` die Löschung ganzer Konten nebenbei mit ein. In
   PythonPfad und SQLPfad startet ihn vorerst ein Zeitplan im Server.
3. **Abgleich, einmal am Tag:** Er merkt Kennungen vor, die das Konto eindeutig
   nicht mehr kennt. Fehler, Zeitüberschreitung, fehlendes Recht oder
   auffällig viele Treffer merken nichts vor und werden gemeldet. Vorschlag:
   Er läuft beim Hub, damit das Leserecht auf alle Konten nur an einer Stelle
   liegt, und nutzt zu den Apps das vorhandene Diensttoken. Gebaut ist er so
   (Schritt 2 unten), aber alle sechs Stunden: Fällt ein Lauf aus, ist die
   Löschung trotzdem binnen eines Tages nachgeholt.
4. **Rücknahme:** Meldet sich jemand mit einer vorgemerkten Kennung an, gibt es
   das Konto noch; die Vormerkung fällt weg, Name und Adresse kommen aus der
   Anmeldung. Wurde das Konto versehentlich gelöscht, registriert sich die
   Person neu, und der Betrieb hängt den alten Lernstand an die neue Kennung
   (neues Runbook).
5. **Prüfereignis:** AIPfad schreibt `ACCOUNT_DELETED` beim endgültigen Löschen,
   ohne handelnde Person (`actorUserId` leer), mit der internen Kennung als Ziel
   und dem Auslöser in `metadata`. Das Vormerken steht nur im Log. PythonPfad
   und SQLPfad haben kein eigenes Prüfprotokoll und schreiben nur eine Logzeile
   ohne Kennung.
6. **Fehler:** Scheitert das Vormerken, bleibt es bei 503. Neu ist ein
   Fehlerbericht an Sentry. Der Abgleich holt den Fall spätestens am nächsten
   Tag nach.

_Abhängigkeit von Sicherungen (E6.4, E10b)._

- Vormerken und Trockenlauf können vorher live gehen. Endgültig gelöscht wird
  erst nach der belegten Wiederherstellung und mit Freigabe, zusammen mit
  `FEATURE_KONTO_LOESCHEN` in AIPfad.
- Eine zurückgespielte App-Datenbank bringt gelöschte Personen zurück. Der
  Abgleich merkt sie wieder vor (R4). Vor einer Wiederherstellung von
  `konto-db` muss er nicht aus sein: Er verlangt einen Beleg, und für Konten,
  die mit dem Zurücksetzen verschwinden, hat das Konto keinen.
- Für Schritt 3: Vor der Wiederherstellung einer App-Datenbank muss der
  Löschlauf aus sein. Eine alte, längst zurückgenommene Vormerkung gälte dort
  sonst wieder und wäre gleich fällig.
- Monatliche Sicherungen enthalten Gelöschtes bis zu 89 Tage weiter. Das gehört
  in die Datenschutzerklärung, sobald es Sicherungen gibt.

_Nicht abgedeckt._

- App-Konten ohne `authSubject`: Sie waren nie mit dem gemeinsamen Konto
  verbunden, weder Ereignis noch Abgleich finden sie. `docs/E4-KONTO-PLAN.md`
  (Abschnitt 5) schlägt für nie bestätigte Konten eine Löschung nach 12 Monaten
  vor; gebaut ist sie nicht.
- SQLPfad: Die Übungsdatenbank auf dem Übungsserver bleibt bis zu dessen
  nächstem Neustart. Sie enthält Übungsdaten, ihr Name die interne Kennung. Das
  gilt heute auch für die Selbstlöschung.

_Schritte, je ein PR._

1. Live seit 14.12.2026 in allen drei Apps (#195, ausgerollt `729e661`):
   Spalte `kontoEntferntAm` (Migration `ADDITIV`), Vormerken, Freigabe der
   Adresse und Rücknahme im Anmeldevertrag, Fehlerbericht bei verlorenem
   Ereignis und der Lauf, der nur zählt. Code zum Löschen des Lernstands gibt
   es noch nicht. Der erste Lauf in PythonPfad und SQLPfad fand keine
   Vormerkung; in AIPfad zählt der nächtliche Aufbewahrungslauf.
2. Live seit 16.12.2026 in Hub und Apps (#197, ausgerollt `2d361b4`): Abgleich
   nach dem Muster des Hubs, Runbook R7 und R4. Der erste Lauf prüfte drei
   Kennungen und merkte niemanden vor.
   - **Ablauf:** Jede App nennt dem Hub unter `/auth/konto-abgleich` die
     Kennungen ihrer verbundenen, noch nicht vorgemerkten Personen. Der Hub
     schlägt jede einmal beim Konto nach und meldet der App die belegt
     gelöschten; sie merkt sie mit `kontoVormerken` vor.
   - **Grenzen wie beim Hub (unten):** zwei Belege, eine unklare Antwort oder
     auffällig viele fehlende Konten über alle Apps zusammen brechen ab. Eine
     App nimmt höchstens fünf auf einmal an. Antwortet eine App nicht, fällt nur
     sie aus.
   - **Frist:** Die 14 Tage beginnen mit dem Vormerken, nicht mit der Löschung.
     Sonst wäre ein spät gefundenes Konto sofort fällig, ohne Zeit für einen
     Irrtum.
   - **Berechtigung:** `lernpfade-plattform` hat die Rolle `ORG_OWNER_VIEWER`
     seit 16.12.2026. Fehlt sie, meldet der Lauf „Berechtigung“ und merkt
     niemanden vor.
   - **Prüfungen:** `zentral-abgleich.test.ts` und
     `zentrale-anmeldung.integration.test.ts` je App, `app-abgleich.test.ts` im
     Hub, Hub mit AIPfad und echtem ZITADEL in
     `e2e-konto/hub-konto-abgleich.spec.ts`.
3. Nach E10b und Freigabe: Löschen bauen und scharf schalten, im selben
   Ausrollen die Datenschutzerklärung anpassen (Frist, Sicherungen,
   Prüfprotokoll). Vorher brauchen PythonPfad und SQLPfad einen Anstoß von
   außen wie `aipfad-retention`: Bei beiden ist der Schlafmodus an, und der
   Zeitplan im Server läuft nur, solange Better Stack sie mit seinen Anfragen
   wach hält.

Bis dahin gilt für jede Löschung auf Wunsch: Kennung vor dem Löschen des Kontos
notieren und die drei App-Datenbanken mit Freigabe von Hand bereinigen.

_Entschieden am 14.12.2026:_ Variante B mit 14 Tagen Frist. Mit der Bearbeitung
einer Mail bleibt das unter dem Monat aus Abschnitt 11 der
Datenschutzerklärung. Rechtlich ist die Frist ungeprüft.

_Bestätigt am 14.12.2026 mit dem Go zum Ausrollen von Schritt 1:_ Name und
Adresse verschwinden sofort und endgültig, auch vor der ersten Sicherung. Sonst
bliebe die Neuanmeldung 14 Tage blockiert. Für Schritt 2 steht das Go noch aus.

**Hub (www.lernpfade.net), Entscheidung vom 08.12.2026.** Der Hub hat
seit E5.1 eine Postgres-Datenbank für Organisationen und Abrechnung. Seine
Sitzung liegt aber nur als verschlüsseltes Cookie (JWE) im Browser. Es gibt
also keine Sitzungszeile, die sich löschen ließe. Geprüft wurden drei Wege:

1. **Kurze Cookie-Lebensdauer, danach neu beim Konto prüfen.** Verworfen.
   Die Seiten der Organisationen lesen nur das Cookie und fragen das Konto
   nie. Dort bliebe die Lücke offen, bis das Cookie abläuft. Eine Prüfung
   beim Konto bei jedem Aufruf (Introspection oder Userinfo) macht jede
   Seite langsamer und vom Konto abhängig. Beim Passworttausch bleibt die
   Sitzung beim Konto ohnehin bestehen (das prüft die Strecke der Apps).
2. **Sitzungen in die Datenbank verlegen wie in den Apps.** Verworfen. Das
   wäre ein großer Umbau der Hub-Anmeldung für dasselbe Ergebnis.
3. **Sperrvermerk je Person in der vorhandenen Datenbank.** Gewählt. Kein
   neuer Anbieter und keine neue Datenbank.

So funktioniert der Sperrvermerk:

- Die Route `POST /auth/konto-ereignis` des Hubs prüft die Signatur wie
  die Apps, mit einer bytegleichen Kopie von `zentral-ereignis.ts`.
- Sie trägt `sub` und den Zeitpunkt des Ereignisses in die Tabelle
  `session_revocations` ein. Mehrere Ereignisse behalten den spätesten
  Zeitpunkt.
- Jedes Lesen der Sitzung (`sitzungLesen`) vergleicht den Anmeldezeitpunkt
  im Cookie mit diesem Vermerk. Begann die Sitzung vorher, gilt sie nicht
  mehr, und das Cookie wird gelöscht. Wer sich danach neu anmeldet, behält
  die neue Sitzung, auch wenn das Ereignis erst später ankommt.

Was dazu festgelegt ist:

- **Kosten:** eine Abfrage über den Primärschlüssel je Aufruf mit Sitzung.
- **Ausfall der Datenbank:** Die Sitzung gilt für diese Anfrage nicht
  (fail closed). Das Cookie bleibt, mit der Datenbank kehrt die Sitzung
  zurück. Jeder Fall erscheint als Fehler im Protokoll.
- **Feste Höchstdauer:** Die Sitzung trägt jetzt ihren Anmeldezeitpunkt und
  endet 30 Tage danach. Bisher verlängerte jedes Aktualisieren des
  Zugriffstokens das Cookie um weitere 30 Tage. Ältere Cookies ohne
  Anmeldezeitpunkt zählen ab ihrem letzten Schreiben (`iat`). Ein Ereignis
  danach beendet sie, bevor sie wieder geschrieben werden.
- **Datensparsamkeit:** Der Vermerk enthält nur `sub` und den Zeitpunkt,
  weder Name noch Adresse noch die Art des Ereignisses. Der Hub löscht ihn
  31 Tage nach dem letzten Ereignis, denn länger lebt keine Hub-Sitzung. Er
  räumt stündlich selbst auf (`src/server/konto/vermerk-zeitplan.ts`,
  gestartet aus `register()` in `src/instrumentation.ts`) und zusätzlich bei
  jedem Eintragen. Mehrere Instanzen stören nicht, Löschen ist idempotent.
  Die Datenschutzerklärung des Hubs nennt den Vermerk und die Frist.
- **Ohne Einrichtung:** Ohne `AUTH_EREIGNIS_SCHLUESSEL` antwortet die Route
  mit 404, ohne Datenbank mit 503. Das Protokoll nennt nie die Person.
- **Zeitbudget:** ZITADEL ruft die Ziele nacheinander auf, eine Ausführung
  darf höchstens 10 s dauern. Mit vier Zielen hat jedes jetzt 2 s statt 3 s.

Prüfungen im Hub:

- `src/server/konto/konto-ereignis.test.ts`, `sitzung.test.ts` und
  `vermerk-zeitplan.test.ts`
- `src/server/konto/sperrliste.integration.test.ts` gegen Postgres, auch:
  Ein 32 Tage alter Vermerk verschwindet ohne neues Ereignis
- die Strecke `e2e-konto/hub-konto-ereignis.spec.ts` gegen einen echten
  ZITADEL: Passworttausch und Sperre beenden die Hub-Sitzung, eine neue
  Anmeldung danach gilt

Live seit 09.12.2026 im Hub (Merge `f968935`, #182). Die Migration
`20261208120000_sitzungssperre` lief beim ersten Ausrollen (Railway
`783737be`). Danach hat ein befristeter System-Nutzer in
konto.lernpfade.net das Ziel `lernpfade-ereignisse-hub` angelegt und die
Zeitlimits der drei App-Ziele auf 2 s gesenkt. Jede der vier Ausführungen
geht jetzt an AIPfad, PythonPfad, SQLPfad und zuletzt an den Hub. Der
System-Nutzer wurde danach wieder entfernt. Den Schlüssel bekam der Hub als
Datei mit `skipDeploys`, ausgerollt wurde wieder `f968935` (Railway
`d42f61cc`). Live-Probe: ohne und mit falscher Signatur 401, signiertes
`user.locked` für eine unbekannte Person 200. Das Protokoll nennt nur die
Art, nicht die Person. Der Vermerk dieser Probe verschwindet nach 31 Tagen
von selbst. Der stündliche Aufräumlauf lief eine Minute nach dem Start
(„Abgelaufene Sperrvermerke gelöscht“, Anzahl 0). Echte Konten wurden nicht
berührt.

**Mitgliedschaften gelöschter Konten (gebaut 14.12.2026, live seit 16.12.2026
mit `2d361b4`).** Bisher beendete `user.removed` im Hub nur die Sitzungen. Die
Mitgliedschaften blieben stehen, mit `sub`, Anzeigename, Teams und bei Admins
der Adresse. Jetzt enden sie mit dem Konto (`beendeMitgliedschaften` in
`lernpfade/src/server/organisation/dienst.ts`):

- **Je Organisation eine Transaktion:** Mitgliedschaft löschen (Teams und
  Einwilligungen folgen über den Fremdschlüssel) und Eintrag
  `membership.account-deleted` schreiben. Scheitert eine Organisation, enden
  die übrigen trotzdem; der Hub antwortet 503 und protokolliert den Schritt.
- **Handelnde Person ist das „Lernpfade-Konto“**, nicht die gelöschte Person:
  Wer gelöscht hat, wertet der Hub nicht aus.
- **Ohne Namen:** Der Eintrag nennt Rolle und Kennung der Mitgliedschaft. Mit
  Namen stünde dieser nach der Löschung noch einmal 365 Tage neu da. Frühere
  Einträge bleiben bis zum Ende ihrer Frist.
- **Letzter Admin:** Die Organisation bleibt bestehen, ohne Admin. Lehrkräfte
  und Lernende arbeiten weiter. Niemand rückt von selbst nach, weil Admins das
  Prüfprotokoll sehen und über Abo und Mitglieder entscheiden. Der Hub warnt im
  Protokoll („Organisation ohne Admin“), der Betrieb bestimmt auf Anfrage einen
  neuen (`docs/betrieb/RUNBOOKS.md`, R6).
- **Angebotsanfragen (live seit 16.12.2026, #204, ausgerollt `779f716`):** Aus
  den Anfragen der Person entfernt der Hub Kennung, Namen und Nachricht, auch
  wenn sie die Organisation schon vorher verlassen hat (`entferneAusAnfragen`).
  Plätze, Bestellnummer und Status bleiben. Ohne Mitgliedschaft schreibt er
  dafür den Eintrag `billing.offer_person_removed`. Der Abgleich schlägt auch
  diese Personen nach. Keine Migration.

Prüfungen: `konto-geloescht.integration.test.ts` und
`pruefpflicht.integration.test.ts` gegen Postgres, `konto-ereignis.test.ts`,
dazu ein echtes gelöschtes Konto in `e2e-konto/hub-konto-ereignis.spec.ts`.

**Konto-Abgleich (gebaut 14.12.2026, live seit 16.12.2026 mit `2d361b4`).**
ZITADEL stellt jedes Ereignis nur einmal zu. Deshalb schlägt der Hub alle sechs
Stunden jede Person mit Mitgliedschaft beim Konto nach und holt verpasste
Löschungen nach (`lernpfade/src/server/konto/konto-abgleich.ts`):

- **Zwei Belege:** Das Konto antwortet mit der Kennung `QUERY-Dfbg2`, und das
  jüngste Ereignis der Person ist `user.removed`. Ein 404 allein reicht nicht.
  ZITADEL v4.20.5 schickt ihn auch, wenn dem Dienstkonto die Rolle fehlt oder
  seine Datenbank bei der Abfrage scheitert.
- **Alles oder nichts:** Der Hub fragt erst alle Personen ab und löscht dann.
  Eine unklare Antwort beendet den Lauf ohne Änderung, ebenso mehr als fünf
  fehlende Konten oder, ab zweien, mehr als die Hälfte. Beides geht ans Log
  und an Sentry, ohne `sub`; was dann zu tun ist, steht in R6.
- **Berechtigung:** `lernpfade-plattform` braucht `ORG_OWNER_VIEWER` in der
  Standard-Organisation. `konto/einrichtung/einrichten.mjs --anwendungen` setzt
  die Rolle. In der echten Instanz ist sie seit 16.12.2026 vergeben, von Hand
  in der Konsole. Fehlt sie, löscht der Abgleich nichts und meldet
  „Berechtigung“.
- **Erster Lauf (16.12.2026, 12:44 UTC):** eine Person geprüft, nichts gelöscht.

Prüfungen: `konto-auskunft.test.ts`, `konto-abgleich.test.ts`,
`konto-abgleich.integration.test.ts` (acht Störungen, keine kostet eine
Mitgliedschaft) und `e2e-konto/hub-konto-abgleich.spec.ts` gegen echten ZITADEL.

**Nicht abgedeckt:** Die Apps merken die Person bei `user.removed` zum Löschen
vor; was sie verpassen, holt ein eigener Abgleich nach (siehe oben, Schritt 2).
Eine noch offene Einladung an die Adresse eines gelöschten Kontos behält sie,
bis sie abläuft (höchstens 14 Tage); danach greift die Frist der Einladungen.

### E05C — CSRF-Entscheidung · `ENT-B08` (Teil 1)

**UMFANG** Das vorbereitete Double-Submit-Verfahren anbinden **oder**
ersatzlos entfernen. Kein drittes Ergebnis.

Das Entfernen ist der wahrscheinlichere richtige Weg: `SameSite=Lax` und die
Server-Actions-Prüfung von Next.js sind der beabsichtigte Entwurf, und
ungenutzter Sicherheitscode täuscht Schutz vor. Die Herkunftsprüfung in
`proxy.ts` zählt dabei **eingeschränkt** mit — sie greift nur, wenn die
Anfrage eine Herkunft mitschickt (siehe Bestandsaufnahme F). Kein
zusätzliches Verfahren ohne Bedrohungsmodell-Begründung.

**SCHEMA** keins in diesem Schritt. `AuthSession.csrfSecret` ist
`String NOT NULL` (`schema.prisma:217`) und wird bei jeder Anmeldung
geschrieben; die Spalte **bleibt** hier stehen und wird nur nicht mehr
gelesen.
**RÜCKNAHME** vollständig.
**NICHT-UMFANG** Das Entfernen der Spalte. Das ist eine
expand/migrate/contract-Wanderung und damit dieselbe Form wie beim
Rollenwert — sie steht als E05E. Sie hier mitzuführen hieße, die Regel, die
E09A–C begründet, für dieselbe Sache zu brechen.
**TESTS** Die getroffene Entscheidung ist belegt — bei „anbinden" durch eine
abgewiesene Anfrage ohne gültiges Doppel-Token, bei „entfernen" dadurch, dass
kein Pfad das Feld mehr liest.

**STAND** Entschieden: entfernt. `assertCsrf`, `getCsrfToken`, `CsrfError`
und das Cookie `aipfad_csrf` sind weg; `csrfSecret` wird bei der Anmeldung
nur noch mit einem Zufallswert geschrieben, weil die Spalte `NOT NULL` ist.
Belegt in `tests/unit/csrf-entscheidung.test.ts` (kein Baustein, kein Leser)
und `tests/integration/sitzungen.test.ts` (die Anmeldung setzt nur das
Sitzungscookie). Damit ist E05E frei, sobald dieser Stand live ist.
Live seit 07.12.2026 in AIPfad, PythonPfad und SQLPfad (Merge `8ffd7d4`,
Railway-Bereitstellungen `e097e5a0`, `0f73025c`, `9bfe91ca`).

### E05D — CSP ohne `unsafe-inline` · `ENT-B08` (Teil 2)

**UMFANG** Nonce statt `unsafe-inline` in `script-src`.
**NICHT-UMFANG** Nichts an Sitzungen oder CSRF.
**RISIKO** Das Themen-Skript in `layout.tsx` läuft inline; ein falscher Nonce
macht die Seite weiß. Anderes Teilsystem, andere Sprengweite als E05C —
deshalb getrennt.
**SCHEMA** keins. **RÜCKNAHME** Kopfzeile zurücksetzen, sofort wirksam.
**TESTS** Seite funktioniert ohne `unsafe-inline`; keine Konsolenfehler.

**STAND** Umgesetzt. `src/proxy.ts` erzeugt für jede Anfrage einen Nonce
(128 Bit) und setzt die Richtlinie aus `src/server/security/csp.ts` auf
Anfrage und Antwort, auch auf Umleitung und Abweisung; `next.config.ts`
setzt keine CSP mehr. `script-src` ist `'self' 'nonce-…' 'strict-dynamic'`,
ohne `unsafe-inline` und in Produktion ohne `unsafe-eval`. Next.js versieht
seine Skripte selbst mit dem Nonce, das Themen-Skript im Layout liest ihn
aus `x-nonce`. Dynamisches Rendern kostet nichts zusätzlich, das
Wurzel-Layout liest ohnehin die Sitzung. `style-src` behält `unsafe-inline`
(`AKZEPTIERT`): React setzt `style`-Attribute, und die lassen sich nicht per
Nonce freigeben. Belegt in `tests/unit/csp.test.ts` (Aufbau, Weitergabe,
kein übernommener Client-Wert) und `e2e/csp.spec.ts` (öffentliche und
angemeldete Seiten, Client-Navigation: kein CSP-Verstoß, jedes Skript im
ausgelieferten HTML trägt den Nonce, das Themen-Skript läuft). Was die
Laufzeit danach nachlädt, trägt keinen Nonce; das lässt `strict-dynamic` zu,
ältere Browser `'self'`. Zuerst nur AIPfad; PythonPfad und SQLPfad folgen,
wenn dieser Stand live ist.
Live seit 07.12.2026 in AIPfad (Merge `43eb422`, Railway-Bereitstellung
`825f34be`).
SQLPfad live seit 07.12.2026 (#173, Merge `78aa364`, Railway-Bereitstellung
`45b19776`); dort rendern Startseite und 404-Seite seitdem pro Anfrage.
PythonPfad live seit 08.12.2026 (#175, Merge `c1c9dae`, Railway-Bereitstellung
`caf4a49f`). Dort setzt `next.config.ts` für die Pfade ohne Proxy
(`/_next/static`, `/pyodide`, `/sw.js` u. a.) eine feste Richtlinie ohne
Nonce, denn ein Worker gehorcht der CSP seiner eigenen Skriptantwort. Sie
hält Python-Code im Browser bei `connect-src 'self'`, und ohne sie startet
Python nicht: Pyodide erkennt den klassisch gestarteten Worker per
`importScripts("data:…")` und bricht ab, wenn das gelingt. Den Service
Worker auf die feste Richtlinie zu setzen, beendete außerdem einen
Browserabsturz im CI-Anmeldetest. Ausführlich in `pythonpfad/docs/SICHERHEIT.md`
§2.6. Damit gilt E05D in allen drei Apps.

### E05E — `csrfSecret`-Spalte entfernen · `ENT-B08` (Teil 3)

**WARUM** Erst nachdem E05C in Produktion nachweislich nichts mehr liest.
**UMFANG** Spalte nullbar machen, dann entfernen.
**RÜCKNAHME** **Keine** ohne Datenverlust — wie E09C. Deshalb eigener
Schritt statt Anhängsel.
**TESTS** Kein Pfad liest das Feld mehr; Migration gegen eine befüllte Kopie.

### E06 — Beobachtbarkeit · `ENT-B14`

**UMFANG** Anfrage-Kennung durchgängig; Logs in allen Server Actions und
Diensten; Fehlerpfade mit Fehlerart statt Fehlertext; Bereitstellungskennung.
**SICHERHEIT** Keine Geheimnisse, keine Antworten von Lernenden, keine
vollständigen Kennungen.
**TESTS** Eine Prüfung, die rot wird, wenn ein Serverpfad ohne Kennung
protokolliert.

**STAND** Live seit 08.12.2026 (#178, Merge `f2e2706`). Der Proxy vergibt jeder
Anfrage eine Kennung (16 Hexadezimalzeichen, `x-request-id` an den Server,
`X-Request-Id` in jeder Antwort, auch bei Umleitung und Abweisung) und
überschreibt, was der Client unter diesem Namen schickt. `LogFields`
verlangt `requestId`; eine Zeile ohne Kennung kompiliert nicht. Jede
exportierte Server Action läuft durch `protokolliereAktion`
(`src/server/observability/aktion.ts`) und schreibt genau eine Zeile:
`action_completed` mit `outcome` `ok`, `rejected` oder `redirect`, oder
`action_failed` mit `errorType`. Routen und Dienste (Bereitschaft,
Plattformquellen, Aufbewahrungslauf, Ratenbegrenzung) tragen dieselbe
Kennung. Fehlerpfade nennen nur die Fehlerart (`fehlerArt()`: Name, bei
Datenbank- und Systemfehlern dazu der Code), nie den Text. Jede Zeile trägt
`deployment` und `version` (Railway-Bereitstellung und Commit, gekürzt). Der
Anmeldevertrag (`docs/learning-auth/`) übernimmt die Kennung des Proxys in
seine Zeilen; deshalb setzen auch PythonPfad und SQLPfad sie im Proxy. Die
Prüfung aus TESTS ist `tests/unit/beobachtbarkeit.test.ts`. Sie liest den
Quelltext: Jeder Aufruf von `logger.*` und `protokoll.*` nennt `requestId`,
jede Server Action ist eingehüllt, und kein Serverpfad schreibt mit
`console.*` am Logger vorbei. Gegenprobe: Eine entfernte Kennung oder Hülle
macht Typprüfung und Test rot. Dazu `e2e/beobachtbarkeit.spec.ts` (Seiten
und Server Actions tragen die Kennung). Offen: Der Fehlerbericht
(`docs/learning-fehlerbericht/`) trägt die Kennung noch nicht als Merkmal,
und die Logger von PythonPfad und SQLPfad verlangen sie noch nicht.
Railway-Bereitstellungen: AIPfad `62cea1c0`, PythonPfad `779874a5`, SQLPfad
`84fb20d0`; Rücknahme auf `3915a107`, `caf4a49f` und `0a767faa` (AIPfad
dazu `DEPLOYMENT_ID` auf `bcc7821…` zurück). Live geprüft: Jede Antwort trägt
`X-Request-Id`, bei jedem Aufruf neu, auch die Umleitung von `/profil`; eine
mitgeschickte Kennung wird überschrieben. Die Kennung einer Antwort steht in
der zugehörigen Zeile im Railway-Protokoll, in AIPfad für den abgewiesenen
Aufbewahrungslauf mit `deployment` `62cea1c0` und `version` `f2e2706`, in
allen drei Apps für die Rückkehr ohne Anmeldezustand. Die Zeilen des
Anmeldevertrags tragen noch keine Bereitstellung.

### E07 — Auditgrundlage · `ENT-B06`

**UMFANG** Die Grundlage, nicht die Ereignisse: `AuditEvent` als Modell, eine
Anwendungsschnittstelle mit ausschließlich Anlegen und Lesen, die feste
Gestalt der Vorgangsbezeichnungen und Metadaten, die Schwärzungsregel, die
Abbildsemantik für Akteur und Organisation, der Aufbewahrungsvertrag und die
Prüfungen des Dienstes selbst.

**KEINE ERZEUGER BEI AUSLIEFERUNG.** Zum Zeitpunkt von E07 gibt es **null**
fachliche Ereigniserzeuger, und das ist richtig so. Die vorige Fassung sagte,
E07 bringe „alle Schreibpunkte, die es zu seiner Auslieferung gibt — heute
genau einer: die Kontolöschung aus E04C" und ordnete E07 zugleich **vor**
E04C ein. Zu diesem Zeitpunkt ist die Menge leer; das genannte Mitglied kann
ihr nicht angehören. Der Ring war kleiner als der davor, aber es war einer.

**REGEL FÜR ALLE SPÄTEREN ÄNDERUNGEN.** Wer einen prüfpflichtigen Vorgang
einführt, bringt dessen Ereigniserzeuger **in derselben Änderung** mit. Nicht
E07 liefert sie nach, und keine Änderung verweist sie an eine andere:

**Verzeichnis der prüfpflichtigen Vorgänge.** Diese Liste ist maßgeblich und
sagt zugleich, was das Tor DATEN meint. Die Namen sind Planungsbezeichnungen;
die Umsetzung darf sie schärfen, ohne die Zusage zu ändern.

Fundament:

| Vorgang                            | Eigentümer | Geschrieben (seit E07b)                                                    |
| ---------------------------------- | ---------- | -------------------------------------------------------------------------- |
| `PERSONAL_DATA_EXPORTED`           | E04B       | AIPfad, `audit_events`                                                     |
| `ACCOUNT_DELETED`                  | E04C       | AIPfad, `audit_events`                                                     |
| `ORGANIZATION_CREATED`             | E08B       | Hub, `organization.created`                                                |
| `ORGANIZATION_UPDATED`             | E08B       | Hub, `organization.renamed`                                                |
| `ORGANIZATION_MEMBER_ADDED`        | E08B       | Hub, `invitation.accepted`, `member.joined_by_domain`                      |
| `ORGANIZATION_MEMBER_REMOVED`      | E08B       | Hub, `membership.removed`, `membership.left`, `membership.account-deleted` |
| `ORGANIZATION_MEMBER_ROLE_CHANGED` | E08B       | Hub, `membership.role-changed`                                             |
| ~~`PLATFORM_ROLE_MIGRATED`~~       | ~~E09B~~   | entfallen mit E09B: Die Rollen leben im Hub, nichts wandert                |

Bezahlter Einsatz:

| Vorgang                      | Eigentümer |
| ---------------------------- | ---------- |
| `COHORT_CREATED`             | E11A       |
| `COHORT_UPDATED`             | E11A       |
| `COHORT_DELETED`             | E11A       |
| `COURSE_ASSIGNMENT_CREATED`  | E11B       |
| `COURSE_ASSIGNMENT_REMOVED`  | E11B       |
| `OIDC_CONFIGURATION_CHANGED` | E12        |
| `ORGANIZATION_SUSPENDED`     | E13A       |
| `ORGANIZATION_REACTIVATED`   | E13A       |
| `ORGANIZATION_DELETED`       | E13B       |

Hier steht **kein** Vorgang, den kein Punkt liefert. Die vorige Fassung
führte E04B, E11A und E12 gar nicht auf, obwohl die Bestandsaufnahme Export
und SSO-Konfiguration ausdrücklich als prüfpflichtig nennt.

**SCHEMA** eine Tabelle, additiv. **RÜCKNAHME** Tabelle bleibt ungenutzt
liegen; geschriebene Zeilen gehen nicht verloren.

**AUFBEWAHRUNG — Reihenfolge ausdrücklich.** E04A baut den geplanten Lauf als
**Rahmen** mit je Datenart eigener Frist. E07 **meldet die Auditfrist in
diesen Rahmen an**; vorher gibt es die Tabelle nicht, auf der ein Durchgang
arbeiten könnte. E04A kann also nicht behaupten, Auditzeilen zu löschen,
solange E07 nicht da ist — und E07 hat trotzdem einen Ausführenden, statt
einer Frist ohne Lauf, wie `ENT-B03` sie festhält.

**REIHENFOLGE — E07 vor E04B UND vor E04C.** Die vorige Fassung nannte nur
E04C. Das war zu wenig: E04B braucht `AuditEvent` gleich zweifach — der
Export enthält die Auditzeilen, deren Akteursabdruck die anfragende Person
benennt, und ein gelungener Export schreibt `PERSONAL_DATA_EXPORTED`. Beides
setzt das Modell aus E07 voraus. Die Reihenfolge lautet also:

**E07 → E04B → E04C**

Die Eigentümerschaft ändert sich dadurch nicht: E07 liefert die
**Grundlage** (Modell, Dienst, Verzeichnis, Schwärzung, Frist), E04B den
Erzeuger `PERSONAL_DATA_EXPORTED`, E04C den Erzeuger `ACCOUNT_DELETED`. E07
löst diese Abhängigkeit ausdrücklich **nicht**, indem es die Erzeuger
vorwegnimmt, und E04B löst sie nicht, indem es `AuditEvent` selbst anlegt —
dann stünde das Modell im Punkt der Auskunft statt im Punkt der Prüfspur.

E04C kann keine Zeile schreiben, deren Tabelle
es noch nicht gibt; E07 kann dafür bei seiner Auslieferung leer bleiben.
**NICHT-UMFANG** `AnalyticsEvent` wird **nicht** umgewidmet.

**Was „nur anfügbar" in V1 heißt — und was nicht:**

- Die Anwendungsschnittstelle bietet **nur Anlegen und Lesen**.
- Es gibt **keinen** Änderungs- oder Löschpfad in der Anwendung.
- Der Akteursbezug ist **absichtlich** so gehalten, dass er eine
  Kontolöschung überdauert: gespeichert wird eine Kennung, kein
  Fremdschlüssel mit Kaskade. Sonst löschte E04C die Spur ihrer selbst.
- Metadaten unterliegen einer festen Schwärzungsregel; keine
  Lernendenantworten, keine Geheimnisse.
- Für Auditzeilen gilt eine **eigene** Aufbewahrungsfrist, getrennt von
  `ATTEMPT_RETENTION_DAYS`. Das ist der **einzige** Löschweg, und er ist
  keine Ausnahme vom Satz darüber, sondern dessen Grenze: „kein Änderungs-
  oder Löschpfad" meint den **fachlichen** Betrieb — keine Aktion, kein
  Formular, keine Route räumt einzelne Zeilen weg. Der Aufbewahrungslauf
  löscht ausschließlich nach Alter, nie nach Inhalt, und er kann keine
  einzelne Spur entfernen. Ohne diese Grenze stünden zwei Sätze
  nebeneinander, die sich widersprächen.

**Ausdrücklich nicht behauptet:** Dies ist **keine** Manipulationssicherheit
auf Datenbankebene. Wer Schreibrechte auf der Datenbank hat, kann Zeilen
ändern. Unveränderlichkeit im Datenbankrecht (eigene Rolle, `REVOKE`,
Anfügeauslöser) ist eine **spätere** Entwurfsentscheidung und in V1 nicht
enthalten.

**STAND E07b (10.12.2026): Verzeichnis für das Fundament geschlossen,
`ENT-B06` `VERIFIZIERT`.** Geschrieben wird dort, wo der Vorgang entsteht:
Auskunft und Löschung betreffen die eigene Person und landen in AIPfads
`audit_events`; die Organisationsvorgänge entstehen seit dem Neuschnitt (E08)
im Hub und landen im Prüfprotokoll der Organisation (`audit_entries`), mit
dem Namen, unter dem der Hub sie führt (Tabelle oben).

- `lernpfade/src/server/organisation/pruefpflicht.ts` ordnet jedem der fünf
  Organisationsvorgänge seine Aktionen im Hub zu.
  `pruefpflicht.integration.test.ts` daneben führt jeden Weg
  gegen echtes Postgres aus und verlangt genau einen neuen Eintrag mit
  Organisation, handelnder Person (Kennung und Name) und Ziel. Abgewiesene
  Vorgänge (letzte Admin-Person herabsetzen, leerer Name) und solche ohne
  Änderung schreiben nichts. Ein Weg ohne Prüfung oder eine Prüfung ohne Weg
  lässt den Test scheitern.
- `aipfad/src/server/audit/actions.ts` führt das Verzeichnis der Plattform
  weiter und nennt in `IM_HUB_GESCHRIEBEN`, was der Hub schreibt.
  `tests/unit/audit-actions.test.ts` verlangt einen Ort für jeden
  Fundamentvorgang und vergleicht die Liste mit den Schlüsseln im Hub; die
  AIPfad-Prüfkette läuft deshalb auch bei Änderungen an dieser Datei des Hubs.
- Umbenennen schreibt Namen und Eintrag jetzt in einer Transaktion; vorher
  waren es zwei Schritte nacheinander.
- Gegenprobe: Austritt ohne Eintrag, Rollenwechsel mit falschem Ziel, eine
  neue Aktion im Verzeichnis ohne Weg und ein umbenannter Schlüssel im Hub
  machen je einen Test rot.

Nicht abgedeckt: PythonPfad und SQLPfad bieten Auskunft und Löschung
ebenfalls an, schreiben dafür aber kein Prüfereignis. Das Verzeichnis umfasst
AIPfad und den Hub.

### E08 — Organisationen · `ENT-B01`

**UMFANG** `Organization`, `OrganizationMembership` samt der **eigenen**
Aufzählung `OrganizationRole` (zunächst nur `ORG_ADMIN`). Bestandsnutzende
bleiben **ohne** Organisation gültig.

Die Mitgliedsrolle ist bewusst eine andere Aufzählung als `Role` am `User`:
Die eine sagt, was jemand auf der Plattform ist, die andere, was jemand in
einer bestimmten Organisation ist. Sie hier anzulegen hält E08B unabhängig
von der Rollenwanderung in E09B — sonst müsste E08B eine Rolle setzen, die
es zu seinem Zeitpunkt noch nicht gibt.
**NICHT-UMFANG** kein `tenantId` an Lerntabellen.
**MIGRATION** rein additiv, keine Rückfüllung.
**TESTS** Migration auf einer Kopie mit Bestandsdaten; niemand verliert
Zugang.

**STAND** Neu zugeschnitten und erfüllt, im Hub statt in AIPfad. Am
25.11.2026 fiel die Entscheidung, Organisationen zentral auf der Plattform zu
führen (`docs/E5-PLAN.md`). Eine Person lernt privat und ist zugleich in
einer oder mehreren Firmen Mitglied, über alle drei Pfade hinweg. Eigene
Tabellen je App hätten das in drei Kopien zerlegt, und ZITADEL erlaubt nur
eine Organisation je Person. Seit E5.1 (#110, live seit 25.11.2026) hat der
Hub `Organization` und `Membership` mit der eigenen Aufzählung `OrgRole`
(`ADMIN`, `TEACHER`, `LEARNER`) statt nur `ORG_ADMIN`. Die Mitgliedschaft
hängt am `sub` des gemeinsamen Kontos, nicht an einer Zeile in AIPfad. Wer
keiner Organisation angehört, lernt wie bisher. Die Lerntabellen der Apps
tragen keine Organisation, der NICHT-UMFANG gilt weiter. PythonPfad und SQLPfad
hatten eigene Organisationstabellen; sie sind seit E5.6 stillgelegt (#154).
AIPfad bekommt keine.

### E08B — Organisation und Mitglieder verwalten · `ENT-B01` (Teil 2)

**WARUM** E08 legt zwei Tabellen an und sonst nichts. Ohne eine Stelle, an
der eine Organisation entsteht und Mitglieder hinzukommen, ist das Modell
unbenutzbar — und die beiden Fundamenttore PRODUKT („nutzbar", „E2E je
Rolle") und MANDANTEN („Isolationssuite") wären nicht erfüllbar: Es gäbe
keinen organisationsbezogenen Lesepfad, den eine Isolationsprüfung angreifen
könnte. Die vorige Fassung führte „Adminbetrieb" und „Unternehmensabläufe"
in der Bestandsaufnahme als `FEHLT`, gab ihnen aber weder Kennung noch
Änderung; damit verlangte kein Blocker, was das Tor voraussetzt.

**UMFANG** Organisation anlegen; Organisation bearbeiten (Name,
Einstellungen); Mitglied hinzufügen und entfernen; Mitgliederliste; Rolle
innerhalb der Organisation setzen.

Das Bearbeiten fehlte hier, während E07 und dieser Punkt bereits einen
Erzeuger für die geänderte Organisation führten — ein Ereignis ohne Vorgang,
das nach dem eigenen Fertigkriterium (je Vorgang gelingt der Vorgang und das
Ereignis liegt vor) gar nicht prüfbar wäre. Der Name des Punktes sagt
verwalten; Bearbeiten gehört dazu. Hier entstehen zugleich die ersten
wirklichen Aufrufer der Prüfstelle aus E09A.
**NICHT-UMFANG** Kohorten, Zuweisung, Berichte — alles GA (E11A–C).
**SICHERHEIT** Jede Ansicht ist organisationsbezogen; die Zugehörigkeit
kommt aus der Mitgliedschaft, nie aus der Eingabe.
**ABHÄNGIGKEIT** Nach E08 (Modell samt `OrganizationRole`) und E09A
(Prüfstelle); steht deshalb im Ablauf hinter beiden, obwohl die Nummer es
anders nahelegt. **Nicht** nach E09B: Die Rollenwanderung betrifft `Role` am
`User`, nicht die Mitgliedsrolle.
**AUDIT** Jeder verändernde Vorgang hier bringt seinen eigenen
Ereigniserzeuger mit (Modell aus E07): Organisation angelegt, Organisation
geändert, Mitglied hinzugefügt, Mitglied entfernt, Rolle gesetzt. E08 kann das
nicht tragen — dort gibt es nur Tabellen und keine Vorgänge.

**RÜCKNAHME** Die Fähigkeit lässt sich zurücknehmen; die **Geschichte nicht**.
Es entstehen Zeilen in den beiden neuen Tabellen **und** anfügende
Auditzeilen, und die bleiben nach der Rücknahme stehen — sie unterliegen
allein der Aufbewahrungsfrist aus E07. Die vorige Fassung sagte „es entstehen
nur Zeilen in den beiden neuen Tabellen"; das schloss gerade die Zeilen aus,
die das Fundamenttor DATEN verlangt.

**TESTS** Je Vorgang: Der Vorgang gelingt, das erwartete Ereignis liegt vor,
es trägt die vorgesehenen Abbildfelder, und es enthält weder eine
Lernendenantwort noch ein Geheimnis.
**TESTS (Zugang)** E2E je Rolle; Isolationssuite, die aus einer Organisation
heraus jede Ressource einer fremden zu lesen versucht.

**STAND** Erfüllt im Hub: E5.1 (#110), E5.2 (#111, #112) und E5.4 (#121),
alle live. Organisation anlegen (nur mit zweitem Faktor), umbenennen,
Mitglieder per Einladung oder über eine bestätigte Domain aufnehmen,
entfernen, Rolle setzen, Mitgliederliste; dazu Teams und Lernpläne. Jeder
verändernde Vorgang schreibt seinen Eintrag ins Prüfprotokoll der
Organisation (`audit_entries` im Hub): `organization.created`,
`organization.renamed`, `invitation.accepted` und `member.joined_by_domain`
(Mitglied hinzugefügt), `membership.removed`, `membership.left` und
`membership.role-changed`, dazu Einladungen, Teams, Lernpläne, Domains und
Abrechnung. Die Zugehörigkeit kommt immer aus der Mitgliedschaft der
angemeldeten Person (`kontext(db, sub, kuerzel)`), nie aus dem Formular. Jede
Kennung aus einem Formular wird zusammen mit der Organisation gesucht. Die
Apps beantworten Teamfragen über die Team-Quelle nur mit dem Diensttoken der
Plattform. Welche Personen gefragt werden, entscheidet der Hub.

Prüfungen:

- Isolationssuite `lernpfade/src/server/organisation/mandanten.integration.test.ts`
  (10.12.2026): zwei Organisationen mit allem, was sich angreifen lässt. Die
  Admin-Person von A, mit zweitem Faktor und allen Rechten, greift mit den
  Kennungen von B 18 schreibende Wege an: Einladung, Rolle, Mitglied, Team,
  Teamzugehörigkeit, Lernplan, Eintrag, Domain, Einwilligung. Jeder wird
  abgewiesen, B ist danach Zeile für Zeile unverändert, A ebenso. Teamseite,
  Lernplan und Teamstand eines fremden Teams finden nichts, und für ein
  fremdes Team wird keine App gefragt. 13 lesende Wege von A enthalten keine
  Kennung und keinen Namen aus B, auch nicht die Anfragen an die Apps. Ohne
  Mitgliedschaft gibt es keinen Kontext. Wer in B Admin ist und in A lernt,
  hat in A nur die Rechte einer Lernenden.
- Gegenprobe: Drei eingebaute Lücken machen je einen Test rot (Einladung,
  Teamliste und Teamstand ohne Organisationsfilter).
- Vorgang und Protokolleintrag prüfen die Integrationstests von `dienst`,
  `teams`, `lernplan` und `domains`. Einladungslinks liegen nur als Hash in
  der Datenbank.
- E2E gegen echten ZITADEL (`lernpfade/e2e-konto/hub-organisation.spec.ts`,
  `hub-domain.spec.ts`): Admin und Lernende im Browser; Nichtmitglieder sehen
  eine fremde Organisation nicht.
- Rolle Lehrkraft im Browser (`hub-lehrkraft.spec.ts`, 10.12.2026), mit einem
  eigenen Testkonto mit Authenticator-App. Eine Lehrkraft tritt über einen
  Link als Lehrkraft bei, mit zweitem Faktor. Sie lädt nur als Lernend ein,
  legt ein Team und einen Lernplan an und sieht die Person im Team ohne
  Einwilligung nur in Summen. Prüfprotokoll, Einstellungen, Domains, Abo und
  die Verwaltung der Mitglieder bekommt sie nicht zu sehen; der Admin sieht
  diese Bereiche in derselben Strecke. Ein manipuliertes Formular, das eine
  Einladung als Admin verlangt, weist der Server ab, und im Protokoll steht
  davon nichts.

Frist des Prüfprotokolls (10.12.2026): Ein Eintrag in `audit_entries` bleibt
365 Tage und fällt dann weg, auch wenn die Organisation weiterbesteht. Wie in
E07 wird allein nach Alter gelöscht, nie nach Inhalt und nie einzeln. Die Frist
steht fest im Code (`lernpfade/src/server/organisation/protokollfrist.ts`),
nicht in einer Variablen, und gleich lautend in Datenschutzhinweisen, AVV und
auf der Organisationsseite. Der Hub löscht stündlich im Server wie bei den
Sperrvermerken aus E05B; ein Index auf `createdAt` trägt das Löschen über alle
Organisationen. Belege: `protokollfrist.integration.test.ts` (Grenze auf die
Millisekunde, zwei Organisationen, nichts sonst gelöscht, Lauf wiederholbar)
und `protokollfrist.test.ts` (Fehler nur als Zeile ohne Inhalt; die drei Texte
nennen dieselbe Frist). Gegenprobe: `lte` statt `lt`, Stunden statt Tage und
Löschen ohne Bedingung machen je einen Test rot. Die ersten Einträge stammen
aus E5.1 (25.11.2026); gelöscht wird also frühestens Ende November 2027, lange
nach dem Beginn der Sicherungen.

Frist der Einladungen (gebaut 14.12.2026, live seit 16.12.2026 mit `2d361b4`;
der erste Lauf fand nichts zu löschen): Bisher blieb jede Einladung so lange
wie ihre Organisation, mit der gebundenen E-Mail-Adresse. Jetzt fällt die
Adresse weg, sobald die Einladung eingelöst, zurückgezogen oder abgelaufen ist,
und die ganze Einladung 30 Tage nach ihrem Ablauf, also spätestens 44 Tage nach
dem Erstellen. Bis dahin erklärt die Einladungsseite, warum der Link nicht mehr
gilt. Offene Einladungen rührt der Lauf nicht an: Ohne Adresse könnte sie jeder
einlösen, der den Link kennt. Darum gilt „abgelaufen“ für das Löschen der
Adresse erst eine Stunde nach dem Ablauf. Der Lauf ist stündlich wie beim
Prüfprotokoll (`lernpfade/src/server/organisation/einladungsfrist.ts`), ohne
Migration. Belege: `einladungsfrist.integration.test.ts` und
`einladungsfrist.test.ts`; zwölf eingebaute Fehler machen je mindestens einen
Test rot. Der Eintrag `invitation.created` im Prüfprotokoll nennt die Adresse
weiterhin, bis er nach 365 Tagen wegfällt.

Einladungen enden mit ihrem Ersteller (gebaut 15.12.2026, live seit 16.12.2026
mit `2d361b4`): Eine offene Einladung gilt nur, solange die Person, die sie
erstellt hat, Mitglied ist und mit ihrer heutigen Rolle so einladen dürfte
(`erstellerDarfNoch` in `lernpfade/src/domain/organisation/regeln.ts`).

- **Zurückziehen:** Austritt, Entfernen, gelöschtes Konto und Rollenwechsel
  setzen `revokedAt` in derselben Transaktion. Wird ein Admin zur Lehrkraft,
  enden nur die Einladungen als Admin und Lehrkraft. Damit fällt auch die
  gebundene Adresse weg. Ein beendeter Link lebt nicht wieder auf.
- **Prüfen:** Einlösen, Vorschau und Übersicht sehen zusätzlich auf die heutige
  Rolle des Erstellers. Einladen prüft sie unter der Sperre der Organisation
  neu, damit keine Einladung neben einem gleichzeitigen Entfernen entsteht.
- **Prüfprotokoll:** kein eigener Eintrag. Der Eintrag über Austritt, Entfernen,
  Löschung oder Rollenwechsel nennt die Anzahl der beendeten Einladungen.

Ohne Migration. Belege: `einladung-ersteller.integration.test.ts` und
`regeln.test.ts`; 15 eingebaute Fehler machen je mindestens einen Test rot.

### E09A — Prüfstelle und Standardverweigerung · `ENT-B02` (Teil 1)

**UMFANG** **Eine** zentrale Autorisierungsprüfung; Standard verweigert;
`requireAdmin()` bekommt Aufrufer.

**Zwei Achsen, nicht eine.** „Rollen bleiben vorerst `LEARNER`/`ADMIN`" wäre
missverständlich und stand so in der vorigen Fassung: Gemeint ist allein
`User.role` — der bleibt bis E09B bei `LEARNER`/`ADMIN`. Die Prüfstelle muss
aber von Anfang an **beides** auswerten:

1. die Plattformrolle am `User` (`LEARNER`/`ADMIN`, ab E09B `PLATFORM_ADMIN`),
2. die Organisationsrolle an der `OrganizationMembership`
   (`OrganizationRole.ORG_ADMIN`, angelegt in E08).

E08 landet vor E09A; die zweite Achse existiert also bereits, wenn die
Prüfstelle gebaut wird. Eine Prüfstelle, die nur `User.role` kennt, könnte
E08B gar nicht tragen — dort wird eine Organisationsrolle gesetzt und
ausgewertet.

**Standard verweigert**, und die Organisation wird aus der maßgeblichen
Mitgliedschaft beziehungsweise der Ressource aufgelöst — **nie** aus einer
Angabe der aufrufenden Seite. `ORG_MANAGER` kommt hier nicht vor; die Rolle
entsteht mit E11C, wo sie Verhalten bekommt.
**SICHERHEIT** Organisationszugehörigkeit nie aus der Eingabe.
**SCHEMA** keins. **RÜCKNAHME** vollständig.
**TESTS** Tabellengetriebene Matrix über alle heutigen Rollen und Ressourcen.

**STAND** Erfüllt im Hub, mit dem Neuschnitt aus E08. Die eine Prüfstelle ist
`verlange(kontext, person, recht)` in
`lernpfade/src/server/organisation/dienst.ts` mit der Rechtetabelle `darf()`
in `src/domain/organisation/regeln.ts`. Organisation und Rolle kommen aus der
Mitgliedschaft (`kontext`), nie aus der Eingabe. Rechte über Lernende hinaus
verlangen den zweiten Faktor. Standard verweigert: Lernende haben in der
Tabelle kein Recht. Seit 10.12.2026 hat auch eine Rolle, die nicht in der
Tabelle steht, keins; vorher brach `darf()` dann mit einem Laufzeitfehler ab
(Unit-Test in `regeln.test.ts`). Die Plattformrolle am `User` trägt in AIPfad
nichts: `ADMIN` verlangt dort nur den zweiten Faktor bei der Anmeldung
(`src/app/auth/rueckkehr/route.ts`) und öffnet keinen Bereich.
`requireAdmin()` hat weiter keinen Aufrufer, weil es keinen Adminbereich gibt.

Prüfung: `lernpfade/src/server/organisation/rechte.integration.test.ts`, die
tabellengetriebene Matrix. 33 Zeilen, also jede Funktion mit
Organisationskontext aus Mitgliedern, Teams, Lernplänen, Teamstand, Domains
und Abrechnung, laufen gegen Admin, Lehrkraft und Lernende, je mit und ohne
zweiten Faktor: 198 Fälle gegen echtes Postgres. Die erlaubten Rollen stehen
ausdrücklich in der Prüfung und werden nicht aus der Rechtetabelle
abgeleitet. Zwei weitere Tests lesen Module und Ordner. Jede Funktion steht in
der Matrix oder mit Grund in einer Liste ohne Rollenprüfung (eigene Daten,
Einlösen eines Tokens, Systemläufe, Stripe-Ereignis). Jede Datei unter
`organisation/` und `abrechnung/` ist eingeordnet. Gegenprobe: Eine entfernte
Prüfung, ein zusätzliches Recht für Lehrkräfte, eine neue Funktion ohne
Einordnung und eine neue Datei machen je einen Test rot.

### E09B — Rollen erweitern und Daten wandern · `ENT-B02` (Teil 2)

**UMFANG** `Role` um `PLATFORM_ADMIN` erweitern; vorhandene `ADMIN`-Zeilen
darauf wandern. `ORG_ADMIN` gehört nicht hierher — es steht an der
Mitgliedschaft und kommt mit E08. `ADMIN`
**bleibt** bestehen.

| Heute     | Künftig          | Behandlung                           |
| --------- | ---------------- | ------------------------------------ |
| `LEARNER` | `LEARNER`        | unverändert                          |
| `ADMIN`   | `PLATFORM_ADMIN` | Datenwanderung in diesem Schritt     |
| —         | `ORG_ADMIN`      | nicht hier — `OrganizationRole`, E08 |

`ORG_MANAGER` kommt bewusst **nicht** hier, sondern mit E11C: Die Rolle
steuert allein Berichte, und die sind GA. Sie im Fundament einzuführen hieße,
eine Rolle ohne jedes Verhalten auszuliefern — genau der Zustand, den die
Bestandsaufnahme an `ADMIN` bemängelt.

`PLATFORM_ADMIN` steht am `User`, `ORG_ADMIN` an der
`OrganizationMembership` — eine Person kann in einer Organisation leiten und
in einer anderen lernen.
**AUDIT** Bringt seinen Erzeuger mit (Modell aus E07): Rollenwanderung je
Datensatz.
**RÜCKNAHME** Die Fähigkeit vollständig, solange `ADMIN` noch existiert —
genau dafür bleibt der Wert stehen. Die **Geschichte nicht**: Geschriebene
Auditzeilen bleiben stehen und verfallen allein über die Frist aus E07.
**TESTS** Migration gegen eine **befüllte** Kopie; jede bisherige
`ADMIN`-Zeile ist danach `PLATFORM_ADMIN`.

**STAND** Entfällt mit dem Neuschnitt aus E08. Die Rollen einer Organisation
stehen seit E5.1 an der Mitgliedschaft im Hub. `User.role` gibt in AIPfad
keine Rechte (siehe E09A). `PLATFORM_ADMIN` einzuführen hieße, eine Rolle
ohne Verhalten auszuliefern, genau den Zustand, den dieser Punkt selbst
ablehnt. Kommt eine Plattformverwaltung, entsteht ihre Rolle dort, wo sie
Verhalten bekommt, mit eigener Änderung.

### E09C — Alten Rollenwert entfernen · `ENT-B02` (Teil 3)

**UMFANG** `ADMIN` aus der Aufzählung entfernen, nachdem E09B in Produktion
nachweislich gewandert ist.
**RÜCKNAHME** **Keine** ohne Datenverlust. Dies ist der Grund, warum die
Wanderung überhaupt in drei Schritte zerfällt: Eine
expand/migrate/contract-Wanderung ist ihrer Natur nach nicht ein
auslieferbares, rücknehmbares Stück. Die vorige Fassung führte sie als eine
Änderung und widersprach damit der eigenen Regel im Vorspann.
**TESTS** Kein Datensatz trägt mehr den alten Wert; Isolationssuite, die
fremden Zugriff in jeder Rollenkombination versucht.

**STAND** Entfällt mit E09B. `ADMIN` bleibt in der Aufzählung von AIPfad, denn
sein einziger Zweck, der zweite Faktor bei der Anmeldung, ist eine
Verschärfung. Den Wert zu entfernen wäre unumkehrbar und brächte nichts. Die
Isolationssuite, die dieser Punkt verlangt, steht in E08B, die Rollenmatrix in
E09A.

### E10 — Sicherung, Wiederherstellung, Runbooks · `ENT-B11`, `ENT-B12`

**WARUM** Weder Verfahren noch Nachweis. Voraussetzung für den produktiven
Einsatz von E04C.
**UMFANG** Sicherungsplan; **belegte** Wiederherstellung in eine
Wegwerfdatenbank; Rücknahmegrenzen für Migrationen; Runbooks.
**FERTIG** Ein Wiederherstellungsprotokoll mit Datum liegt vor. Ohne Nachweis
bleibt das Tor offen.

**Stand 10.12.2026 (E10a).** Alles, was ohne Sicherungen geht, liegt unter
`docs/betrieb/` im Wurzelverzeichnis:

- **Runbooks** R1 Ausrollen, R2 Zurücknehmen, R3 Störung (mit Meldepflichten
  nach AVV und Art. 33 DSGVO), R4 Datenbank wiederherstellen (Folgen je
  Datenbank), R5 Geheimnis tauschen (`RUNBOOKS.md`), dazu ein
  Betriebsprotokoll (`PROTOKOLL.md`).
- **Rücknahmegrenzen** aller 30 Migrationen der vier Datenbanken
  (`MIGRATIONEN.md`). Die Klassen leitet `scripts/check-migrationsgrenzen.mjs`
  aus dem SQL ab; eine Migration ohne Zeile oder mit falscher Klasse lässt CI
  scheitern (Job „Migrationen (Rücknahmegrenzen)", Gegenproben in
  `scripts/check-migrationsgrenzen.test.mjs`). Ergebnis: In den drei Apps ist
  `zentrale_anmeldung` die harte Grenze für ein Zurückrollen; dahinter bricht
  älterer Code an Konten ohne Passwort.
- **Sicherungsplan und Probe** (`SICHERUNG.md`): Ist-Zustand über die
  Railway-API geprüft – fünf Datenbanken, keine Sicherung, kein Zeitplan,
  kein Point-in-Time Recovery (Hobby-Tarif). Ziele, die Einstellungen für den
  17.12.2026 und eine Probe an einer Wegwerfkopie mit genauer Zählung und
  Prüfsumme je Tabelle (`zaehlung.sql`).

`ENT-B12` steht damit auf `DOKUMENTIERT`, `ENT-B11` auf `GEPLANT`.

**Rücknahme geübt (10.12.2026):** Der Hub ging per Railway-Rollback von
`eef9e32` auf `f968935` zurück und 49 Sekunden später wieder vorwärts. Je rund
20 Sekunden bis zur anderen Version, keine gescheiterte Anfrage, Variablen
unverändert (`PROTOKOLL.md`, Erfahrungen in R2). `ENT-B12` steht damit auf
`VERIFIZIERT`.

**Offen (E10b, ab 17.12.2026):** Zeitpläne und Point-in-Time Recovery
einschalten, Probe ausführen und protokollieren (schließt `ENT-B11`), danach
die Probe für `konto-db` mit Wegwerf-ZITADEL. Zu entscheiden: eine
verschlüsselte Kopie außerhalb von Railway.

### ERC-F — Abschluss des Fundaments

**WARUM** Mehrere Fundamenttore verlangen **erzeugte Belege**, nicht nur
grüne Prüfungen: Wiederherstellungsprotokoll, Prüfbericht,
Nebenläufigkeitsprotokoll, Laufprotokoll der Aufbewahrung, Isolationssuite.
Ohne einen eigenen Punkt hätte das Fundament niemanden, der sie einsammelt
und das Ziel für erreicht erklärt. Die vorige Fassung hatte nur einen
Freigabekandidaten, und der stand unter „Bezahlter Einsatz".
**UMFANG** Kein neuer Inhalt. Alle zwölf Fundamenttore nachweisen, Dokumente
gegen die Wirklichkeit prüfen, Abnahmesuite grün.
**FERTIG** `AIPFAD_ENTERPRISE_FOUNDATION_V1` ist erreicht oder es steht da,
welches Tor offen ist und warum.

---

# Bezahlter Einsatz

### E11A — Kohorten · `ENT-G01`

**UMFANG** `Cohort`, `CohortMembership`; Verwaltung innerhalb einer
Organisation.
**SCHEMA** zwei Tabellen, additiv.
**AUDIT** Jede Veränderung an einer Kohorte schreibt ihr Ereignis (Modell aus
E07): `COHORT_CREATED`, `COHORT_UPDATED`, `COHORT_DELETED`.
**RÜCKNAHME** Die Fähigkeit vollständig, solange keine Zuweisung daran hängt —
die **Geschichte nicht**: Geschriebene Auditzeilen bleiben stehen und
verfallen allein über die Frist aus E07.
**TESTS** Eine Kohorte einer fremden Organisation ist nicht sichtbar; je
Vorgang liegt das erwartete Ereignis vor.

### E11B — Kurszuweisung · `ENT-G02`

**UMFANG** `CourseAssignment` je Organisation oder Kohorte, mit Frist.
**NICHT-UMFANG** verändert **nicht**, welche Lektionen im Pfad stehen — eine
Zuweisung ordnet ein, sie kürzt nicht. Das ist dieselbe Regel, die für die
Einstufung gilt.
**AUDIT** Bringt seinen Erzeuger mit (Modell aus E07): Zuweisung erteilt,
Zuweisung entzogen.
**RÜCKNAHME** Die Fähigkeit ja, die geschriebenen Auditzeilen nicht.
**TESTS** Eine Zuweisung ändert die Menge der Lektionen nachweislich nicht;
je Vorgang liegt das erwartete Ereignis vor.

### E11C — Berichte für Führungskräfte · `ENT-G03`

**UMFANG** Fortschrittssicht je Kohorte; führt zugleich die Rolle
`ORG_MANAGER` ein — hier bekommt sie ihr erstes Verhalten.
**SICHERHEIT** Führungskräfte sehen **Fortschritt**, nicht einzelne
Antworten. Diese Grenze gehört in eine Prüfung, nicht nur in die Oberfläche.
**TESTS** Eine Prüfung, die rot wird, wenn eine Antwort in der
Führungskraft-Sicht auftaucht.

### E12 — OIDC · `ENT-G04`

**UMFANG** Anbieterabstraktion, dann OIDC. SAML und SCIM bleiben `NACH_GA`.
**AUDIT** Jede Änderung an der Anmeldekonfiguration schreibt
`OIDC_CONFIGURATION_CHANGED` (Modell aus E07). Wer bestimmt, wodurch sich
jemand ausweist, verändert die Sicherheitsgrenze der ganzen Organisation.
**RÜCKNAHME** Die Konfiguration lässt sich zurücknehmen; die Auditzeilen
darüber nicht.

### E13A — Organisation stilllegen und wiederaufnehmen · `ENT-G05` (Teil 1)

**UMFANG** Stilllegen, Wiederaufnehmen. Das **Anlegen** liefert bereits E08B
im Fundament; es hier zu wiederholen verstieße gegen „kein Punkt steht in
beiden Spalten“. Eine stillgelegte
Organisation verliert den Zugang, behält die Daten.
**AUDIT** Bringt seinen Erzeuger mit (Modell aus E07): Organisation
stillgelegt, Organisation wiederaufgenommen.
**RÜCKNAHME** Die Stilllegung ist vollständig umkehrbar — das ist ihr Zweck.
Die Auditzeilen darüber sind es nicht; sie bleiben und verfallen allein über
die Frist aus E07.

### E13B — Organisation löschen · `ENT-G05` (Teil 2)

**WARUM** Der destruktivste Vorgang des Programms; er verdient mehr als einen
Satz.
**UMFANG** Bestätigter Ablauf mit erneuter Anmeldung als Grenze;
**Trockenlauf zuerst**, der auflistet, was fallen würde.
**AUDIT** Schreibt `ORGANIZATION_DELETED` (Modell aus E07). Der Eintrag
überdauert die Organisation; dafür steht der Organisationsbezug ohne Kaskade,
mit `organizationLabel` als lesbarem Rest.

**Was „samt Daten" heißt — und was nicht.** Maßgeblich ist die
**Eigentumsklasse**, nicht das Vorhandensein eines Fremdschlüssels.

Gelöscht werden die **organisationseigenen** Modelle: `Organization`,
`OrganizationMembership`, `Cohort`, `CohortMembership`, `CourseAssignment`.
Dass `OrganizationMembership` und `CohortMembership` auf `User` verweisen,
ändert daran nichts — sie beschreiben eine Zugehörigkeit zur Organisation und
enden mit ihr.

Nicht gelöscht werden die **nutzereigenen** Modelle und das Konto selbst —
sie gehören den Personen, die nach dem Ende der Organisation weiterlernen.

Ebenfalls nicht gelöscht werden die **plattformeigenen** Modelle. Sie folgen
weder dem Konto noch der Organisation, sondern je eigener Regel: `AuditEvent`
seiner Aufbewahrungsfrist aus E07 — gerade der Eintrag über diese Löschung
soll sie ja überdauern —, `AnalyticsEvent` seiner eigenen, die Inhalte gar
keiner.

**Warum nicht am Fremdschlüssel entlang.** Die vorige Fassung wollte die
Prüfung künftigssicher machen und schrieb: Sie liest die nutzerbezogenen
Modelle aus dem Schema. Das wäre falsch geworden, sobald E08 und E11A
`OrganizationMembership` und `CohortMembership` anlegen — beide verweisen auf
`User` und müssten nach dieser Regel überleben, obwohl sie mit der
Organisation fallen sollen. Ein Merkmal, das beide Klassen tragen, kann sie
nicht trennen.

Wer sein Konto löschen will, nimmt E04C; dort fällt die nutzereigene Menge
**absichtlich**.

**RÜCKNAHME** **Keine**, mit denselben Auflagen wie E04C: E10 ist
betriebliche Voraussetzung, Wiederherstellung geht allein über eine Sicherung.
**TESTS** Trockenlauf listet genau die organisationseigenen Modelle. Nach der
Löschung stehen Konto, jedes nutzereigene und jedes plattformeigene Modell
unverändert — letztere, sofern nicht ihre eigene Regel etwas anderes sagt.

Die Prüfung stützt sich dabei **nicht** auf eine von Hand gepflegte Liste,
sondern auf das **Lebenszyklusverzeichnis**: die ausdrückliche Zuordnung jedes
Modells zu `NUTZEREIGEN`, `ORGANISATIONSEIGEN` oder `PLATTFORMEIGEN`. Die
Prüfung liest das Verzeichnis und verlangt, dass jedes dauerhafte Modell
**genau eine** Klasse trägt — ein neues ohne Zuordnung lässt sie scheitern.

Das schließt beide Fehler aus: Lerndaten verschwinden nicht nebenbei, und eine
Mitgliedschaft überlebt nicht bloß deshalb, weil sie auf `User` verweist.

Nicht zu verwechseln mit E04C: Dort kaskadiert dieselbe Menge **absichtlich**
weg, weil die Person es verlangt.

### E14 — Kaufmännische Betriebsbereitschaft · `ENT-G06`

SLO, Supportweg, Eskalation, Ansprechbarkeit.

### ERC-GA — Abschluss des bezahlten Einsatzes

Kein neuer Inhalt. Die vier GA-Tore nachweisen, dazu die Fundamenttore
erneut, weil sie nicht verfallen dürfen.

---

# Lehrplan — eigener Arbeitsstrang

Getrennt vom Plattformstrang und nicht auf dessen kritischem Pfad.

| Gruppe | Inhalt                                | Didaktisch abhängig von  |
| ------ | ------------------------------------- | ------------------------ |
| C1     | 6 HTTP & APIs (fertig)                | —                        |
| C2     | 7 AI-APIs & SDKs (fertig)             | C1                       |
| C3     | 8 Structured Outputs/Tools (fertig)   | C2                       |
| C4     | 9 Embeddings, 10 RAG (beide fertig)   | Stufe 4 (fertig)         |
| C5     | 11 Agents, 12 MCP (beide fertig)      | C3                       |
| C6     | 13 AI-Coding, 14 CI/CD (beide fertig) | Stufe 2 (fertig)         |
| C7     | 15 Evaluationen (fertig)              | C4, C5                   |
| C8     | 16 AI-Sicherheit (fertig)             | C5                       |
| C9     | 17 DACH-Governance (fertig)           | —                        |
| C10    | 18 Production AI/LLMOps               | — (Umsetzung: Gateway)   |
| C11    | 3 AI/ML-Vertiefung (fertig)           | Stufe 4 (fertig)         |
| C12    | 20 Enterprise AI (fertig)             | C9                       |
| C13    | 19 Advanced (fertig)                  | — (LEHRPLAN nennt keine) |

**Offen bleibt nur C10.** Es braucht zuerst ein funktionierendes AI-Gateway (C1 bis C3
sind seit 16.12.2026 gebaut, C5 und C7 bis C9 seit 17.12.2026, C12 seit 18.12.2026, C6 und
C11 seit 21.12.2026, C13 seit 22.12.2026; C4 ist seit LP-10A und LP-10B gebaut und stand
hier versehentlich noch als offen). Eine frühere Fassung führte C4 unter C3; das war falsch, siehe
Bestandsaufnahme M.

Für Stufe 17 und den rechtlichen Teil von Stufe 20 gilt, auch bei jeder Änderung, die Quellenpflicht aus `docs/CONTENT-POLICY.md`: aktuelle
Primärquellen zum Umsetzungszeitpunkt, kein Abschreiben von Rechtstexten,
keine erfundenen Fundstellen, und **FAKT**, **AUSLEGUNG** und
**HANDLUNGSEMPFEHLUNG** getrennt ausgewiesen.

---

# Plattformweites

## Vorgeschlagenes Datenmodell (nicht migriert)

```
Organization(id, slug, name, createdAt, settings Json)
OrganizationMembership(id, organizationId, userId, role, createdAt)
  @@unique([organizationId, userId])
Cohort(id, organizationId, name, createdAt)
CohortMembership(id, cohortId, userId)  @@unique([cohortId, userId])
CourseAssignment(id, organizationId, cohortId?, courseId, dueAt?)
AuditEvent(id, organizationId?, organizationLabel, actorUserId?, actorLabel,
           action, targetType, targetId?, metadata Json, occurredAt)
```

**Sparsamkeit des Abdrucks — von der Umsetzung festzulegen.** Weil diese
Zeilen Konto- und Organisationslöschung überdauern, legt E07 bei der Umsetzung
fest: welche Akteurskennung bleibt, ob ein lesbarer Name überhaupt nötig ist,
dass eine E-Mail-Adresse ohne ausdrückliche Begründung **nicht** hineingehört,
welche Organisationsfelder bleiben, dass weder Lernendenantworten noch
Geheimnisse hineinkommen, und welche Frist gilt. Die unten genannten Felder
sind **Entwurfsbegriffe**; die Umsetzung wählt die kleinste Menge, die die
Prüfregel trägt. Dieses Dokument trifft dazu keine rechtliche Einordnung und
behauptet keine Anonymisierung, die es nicht gibt.

`actorUserId` **und** `organizationId` stehen bewusst **ohne** Kaskade;
`actorLabel` und `organizationLabel` halten den Bezug fest, wenn Konto oder
Organisation später gelöscht werden. Jede andere Beziehung auf `User` im
heutigen Schema kaskadiert — ohne diesen ausdrücklichen Satz entstünde die
Spur nach dem Hausmuster und verschwände mit dem, was sie belegen soll.
E13B verlangt genau das in seiner Prüfung.

**Lebenszyklus — drei Klassen, ausdrücklich geführt.**

Zwei Klassen genügten nicht. `AuditEvent` soll Konto- **und**
Organisationslöschung überdauern; es kann also weder das eine noch das andere
sein. Dasselbe gilt für die Inhalte (`Course`, `Lesson`, `Exercise`,
`Concept`, `Lab` …), für `AnalyticsEvent` und für betrieblichen Zustand wie
die Zählertabelle aus E03.

| Klasse               | Lebenszyklus                                  | Heute darin                                                                                                                                                                     |
| -------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NUTZEREIGEN`        | folgt dem Konto                               | `User` selbst, `AuthSession`, `LearningPath`, `Attempt`, `ConceptMastery`, `LessonProgress`, `LearningSession`, `ReviewQueueItem`, `MilestoneAward`, `LabAttempt`, `HintReveal` |
| `ORGANISATIONSEIGEN` | folgt der Organisation                        | `Organization`, `OrganizationMembership`, `Cohort`, `CohortMembership`, `CourseAssignment`                                                                                      |
| `PLATTFORMEIGEN`     | unabhängig von beiden, eigene Regel je Modell | `AuditEvent` (eigene Aufbewahrungsfrist), `AnalyticsEvent`, Inhalte, betrieblicher Zustand                                                                                      |

Die Klasse wird **erklärt**, nicht abgeleitet — weder aus `userId` noch aus
`organizationId` noch aus irgendeinem Fremdschlüssel. `OrganizationMembership`
verweist auf `User` und ist organisationseigen; `AuditEvent` trägt eine
Akteurskennung und ist plattformeigen. Kein Merkmal des Schemas trennt die
drei.

**Vertrag.** Jedes dauerhafte Modell, das für Löschung oder Aufbewahrung
zählt, trägt **genau eine** dieser Klassen. Es gibt **keinen Standardwert**.
Ein neues Modell ohne Klasse lässt die Lebenszyklusprüfung scheitern, statt
stillschweigend irgendwo einsortiert zu werden. Die Organisation
sieht über die Mitgliedschaft, sie besitzt nicht. Das vermeidet `tenantId` an
jeder Tabelle und hält die Löschung auf Betroffenenwunsch einfach.

## Abnahmesuite

FUNKTIONAL · SICHERHEIT · AUTORISIERUNG (Matrix, Standard verweigert) ·
MANDANTENISOLATION (jede Rolle gegen jede fremde Ressource) · MIGRATION (auf
befüllter Bestandskopie) · NEBENLÄUFIGKEIT · AUFBEWAHRUNG · AUSKUNFT/LÖSCHUNG
· BARRIEREFREIHEIT · LEISTUNG · FEHLEREINSPEISUNG (Datenbank weg, Zähler weg)
· SICHERUNG/WIEDERHERSTELLUNG (belegt) · E2E · INHALTSPRÜFUNG ·
ABHÄNGIGKEITSPRÜFUNG (`--omit=dev` ohne Fund).

Bestanden heißt: Jede Suite ist grün **und** für jede neue Regel ist gezeigt,
dass ihr Entfernen eine bestimmte Prüfung rot macht.

## Zählwerk

Aus den Überschriften und Tabellen dieses Dokuments gezählt, nicht
fortgeschrieben. Die Zahlen sind gegenüber der ersten Fassung gestiegen, weil
Änderungen nach ihrem Zweck aufgeteilt wurden (E01, E05, E09, E11, E13) und
weil zwei Lücken einen eigenen Punkt bekommen haben — E08B für die
Organisationsverwaltung und E05E für die unumkehrbare Spaltenentfernung.
Nicht, weil Arbeit hinzugekommen wäre.

| Größe                      | Wert | Herkunft                                                                  |
| -------------------------- | ---- | ------------------------------------------------------------------------- |
| Fundamentblocker           | 15   | `ENT-B01`–`ENT-B15`                                                       |
| GA-Zusatzblocker           | 6    | `ENT-G01`–`ENT-G06`                                                       |
| Fundamentänderungen        | 23   | E01A–D, E02, E03, E04A–C, E05A–E, E06, E07, E08, E08B, E09A–C, E10, ERC-F |
| GA-Änderungen              | 8    | E11A–C, E12, E13A–B, E14, ERC-GA                                          |
| Plattformänderungen gesamt | 31   | 23 + 8                                                                    |
| Lehrplangruppen            | 13   | C1–C13                                                                    |
| Programmpunkte insgesamt   | 44   | 31 + 13                                                                   |

Dreiundzwanzig Fundamentänderungen decken fünfzehn Blocker: `E10` schließt
zwei (`ENT-B11`, `ENT-B12`); `ENT-B01`, `ENT-B02` und `ENT-B08` brauchen je
mehrere Schritte (E08+E08B, E09A–C, E05C+E05D+E05E); und `E01A`, `E01C`,
`E01D` sowie `ERC-F` schließen keinen Blocker, sondern beseitigen Schulden,
belegen eine Annahme oder sammeln Belege ein.
