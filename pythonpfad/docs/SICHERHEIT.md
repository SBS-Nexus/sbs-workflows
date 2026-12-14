# Sicherheitsnotizen

Was geschützt wird, wie – und wo die Grenzen dieser Version liegen.

---

## 1. Was schützenswert ist

| Gut                          | Warum                                                                                          |
| ---------------------------- | ---------------------------------------------------------------------------------------------- |
| Zugangsdaten                 | Wiederverwendete Passwörter gefährden andere Dienste                                           |
| Sitzungen                    | Übernahme bedeutet vollen Zugriff auf ein Konto                                                |
| Lerndaten                    | Fortschritt, eingereichter Code, Fehlermuster – persönlich, wenn auch nicht besonders sensibel |
| Musterlösungen und Testfälle | Ihre Preisgabe entwertet den Lerneffekt                                                        |
| Der Server selbst            | Nutzercode darf ihn unter keinen Umständen erreichen                                           |

---

## 2. Bedrohungsmodell und Maßnahmen

### 2.1 Ausführung fremden Codes

**Die wichtigste Aussage: Auf dem Server wird zu keinem Zeitpunkt von Nutzenden
eingegebener Python-Code ausgeführt.**

Die Ausführung findet vollständig im Browser statt – Pyodide in einem Web
Worker. Der Worker hat keinen Zugriff auf DOM, Cookies oder `localStorage`. Für
die lernende Person bedeutet das: Ein Programm kann höchstens den eigenen
Browser-Tab beschäftigen, und dagegen wirkt das Zeitlimit.

- Zeitlimit: 8 Sekunden beim freien Ausführen, 15 Sekunden bei Testläufen.
- Abbruch per `terminate()` statt kooperativer Unterbrechung – das wirkt auch
  bei `while True: pass`.
- Nach jedem Abbruch wird die Laufzeit neu gestartet; es bleibt kein Zustand
  zurück.

### 2.2 Zugangsdaten

- **scrypt** (N = 2^16, r = 8, p = 1, 64-Byte-Schlüssel) aus der
  Node-Standardbibliothek. Die Parameter stehen im Hash und lassen sich später
  erhöhen, ohne bestehende Konten zu entwerten.
- Zufälliges Salz je Passwort, Vergleich mit `timingSafeEqual`.
- Passwortprüfung nach **Länge** (mindestens 10 Zeichen) statt nach
  Zeichenklassen. Regeln wie „mindestens ein Sonderzeichen“ führen
  erfahrungsgemäß zu vorhersehbaren Passwörtern. Zusätzlich abgelehnt werden
  bekannte Passwörter, reine Zeichenwiederholungen und Passwörter, die die
  eigene E-Mail-Adresse enthalten.
- **Kein Rückschluss auf vorhandene Konten:** Auch bei unbekannter Adresse wird
  ein Hash geprüft, damit sich an der Antwortzeit nichts ablesen lässt. Die
  Fehlermeldung lautet in beiden Fällen gleich.

### 2.3 Sitzungen

- 32 zufällige Bytes, opak (ohne Inhalt).
- In der Datenbank liegt nur der SHA-256-Hash. Ein Datenbankleck gibt damit
  keine übernehmbaren Sitzungen preis.
- Cookie: `httpOnly`, `SameSite=Lax`, in Produktion `secure`, Laufzeit 30 Tage.
- Leerlauf-Ablauf: Eine Sitzung, die sieben Tage nicht benutzt wurde, endet,
  auch wenn die 30 Tage noch nicht um sind (`sitzungAbgelaufen`, gemessen an
  `lastSeenAt`, auf 15 Minuten genau).
- Abgelaufene und ruhende Sitzungen werden bei jeder Anmeldung entfernt.
- Im Profil stehen unter „Angemeldete Geräte“ die gültigen Sitzungen mit
  Browser und System. „Überall abmelden“ beendet jede Sitzung der Person,
  auch die aktuelle, und meldet mit dem gemeinsamen Konto auch dort ab.
  Geprüft in `tests/integration/sitzungen.test.ts` und
  `e2e/lernablauf.spec.ts` (zwei Browser).
- Seiten prüfen die Anmeldung mit `requirePageUser()`: Ohne gültige Sitzung
  geht es zur Anmeldung, statt dass die Seite wirft. Ein Cookie kann seine
  Sitzung überleben; ein Wurf landete sonst bei jeder Rückkehr nach dem
  Leerlauf im Fehlerbericht. Server Actions werfen weiter (`requireUser()`).
- Beim Löschen des Kontos verschwinden alle Sitzungen (`onDelete: Cascade`).
- Löschen verlangt neben dem Wort `LÖSCHEN` das Passwort, mit dem gemeinsamen
  Konto stattdessen eine dort höchstens zehn Minuten alte Anmeldung
  (`zentralFrischBestaetigt`, wie in SQLPfad und AIPfad).

### 2.4 CSRF

Drei sich ergänzende Schichten:

1. `SameSite=Lax` auf dem Sitzungscookie: Bei einer seitenfremden
   POST-Anfrage schickt der Browser die Sitzung gar nicht mit.
2. Next.js prüft bei Server Actions den Origin gegen den Host.
3. `src/proxy.ts` lehnt schreibende Anfragen mit fremdem Origin ab, sofern
   die Anfrage einen Origin mitschickt.

Ein Double-Submit-Token gibt es bewusst nicht. Alle Schreibzugriffe mit
Sitzung laufen über Server Actions; die vier POST-Routen (Rückkanal-Abmeldung,
Konto-Ereignisse, Fehlerbericht, Team-Quelle) arbeiten ohne Sitzung. Das früher vorbereitete,
nie angebundene Verfahren ist entfernt (wie AIPfad E05C), weil ungenutzter
Sicherheitscode Schutz nur vortäuscht. Die Spalte `AuthSession.csrfSecret`
wird noch geschrieben, aber nirgends gelesen; das prüft
`tests/unit/csrf-entscheidung.test.ts`.

### 2.5 Zugriffsschutz

Zweistufig und bewusst nicht allein auf die vorgelagerte Prüfung verlassend:

- `src/proxy.ts` leitet ohne Sitzungscookie auf die Anmeldung um – das spart
  unnötige Seitenaufrufe.
- **Die eigentliche Prüfung** erfolgt in jedem Server-Aufruf über
  `requireUser()` bzw. `requireAdmin()` gegen die Datenbank. Ein gefälschtes
  Cookie kommt an der ersten Stufe vorbei und scheitert an der zweiten.

### 2.6 Content Security Policy

Seit E05D (Dezember 2026) laufen Skripte nur mit dem Nonce der jeweiligen
Anfrage; `'unsafe-inline'` gibt es in `script-src` nicht mehr. Es gibt zwei
Richtlinien, beide in `src/server/security/csp.ts` beschrieben:

**Seiten** (alles, was durch `src/proxy.ts` läuft). Der Proxy erzeugt pro
Anfrage einen neuen Nonce (128 Bit) und setzt die Richtlinie auf Anfrage und
Antwort. Next.js versieht seine eigenen Skripte damit, das Themen-Skript im
Layout liest ihn aus der Kopfzeile `x-nonce`:

```
default-src 'self';
script-src 'self' 'nonce-…' 'strict-dynamic' 'wasm-unsafe-eval';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self' data:;
connect-src 'self';
worker-src 'self' blob:;
child-src 'self' blob:;
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'none';
upgrade-insecure-requests
```

**Python-Worker, Service Worker und statische Dateien** (`/_next/static`,
`/_next/image`, `/favicon.ico`, `/pyodide`, `/sw.js`). Diese Pfade laufen
nicht durch den Proxy.
`next.config.ts` setzt für sie dieselbe Richtlinie, nur ohne Nonce und ohne
`'strict-dynamic'`, also `script-src 'self' 'wasm-unsafe-eval'`. Das ist
nötig, weil ein Worker der CSP seiner eigenen Skriptantwort gehorcht, nicht
der der Seite. Sie leistet dreierlei:

- `connect-src 'self'`: Python-Code, den Lernende ausführen, kann keine Daten
  an fremde Server schicken.
- Der Service Worker braucht keinen Nonce, und mit `'strict-dynamic'` ohne
  Nonce könnte er nichts nachladen. Solange `sw.js` die Nonce-Richtlinie trug,
  stürzte zudem chrome-headless-shell (Linux) im CI-Anmeldetest gegen ZITADEL
  zweimal an derselben Stelle ab.
- Python startet nur mit ihr. Turbopack startet den Worker als klassischen
  Worker; Pyodide prüft das mit `importScripts("data:…")` und bricht ab, wenn
  der Aufruf gelingt („Classic web workers are not supported“). Die
  Richtlinie verbietet `data:`-Skripte, der Versuch scheitert, und Pyodide
  lädt seine Bausteine per `import()`. `script-src` darf hier deshalb nie
  `data:` enthalten.

`'wasm-unsafe-eval'` ist für Pyodide notwendig. Klassisches `'unsafe-eval'`
ist in Produktion **nicht** erlaubt (nur in der Entwicklung, für den
Dev-Overlay). Weil die Python-Laufzeit selbst gehostet wird, muss kein CDN
freigeschaltet werden.

`style-src` behält `'unsafe-inline'` (akzeptiert): React setzt
`style`-Attribute, und die lassen sich nicht per Nonce freigeben. Darüber
lässt sich nur Darstellung ändern, kein Code ausführen.

Geprüft wird das an drei Stellen: `tests/unit/csp.test.ts` (Aufbau beider
Richtlinien, Weitergabe im Proxy, beide Fassungen gleich, `next.config.ts`
deckt genau die Pfade ohne Proxy ab), `e2e/csp.spec.ts` gegen den
Produktionsbuild (keine Verstöße auf öffentlichen und angemeldeten Seiten,
jedes Skript im HTML mit Nonce, Python läuft im Labor, der Worker erreicht
keinen fremden Server) und beim Ausrollen von Hand: Kopfzeilen und Seiten
der Live-Adresse ohne Verstoß.

Hinweis zum Service Worker: Er hält `/offline` und die statischen Dateien im
Browser-Speicher, samt der Kopfzeilen vom Zeitpunkt des Speicherns. Bei
bestehenden Installationen behalten diese Einträge die alte Richtlinie mit
`'unsafe-inline'`. Das ist hingenommen: `/offline` enthält keine Eingaben
und keine Daten, und in Worker- und Bündeldateien hat `'unsafe-inline'`
keine Wirkung. Die Speicherversion dafür zu erhöhen, hieße für alle rund
13 MB Python-Laufzeit neu zu laden.

Zusätzlich gesetzt: `X-Content-Type-Options: nosniff`,
`X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy` (Kamera, Mikrofon, Standort abgeschaltet),
`Cross-Origin-Opener-Policy: same-origin`.

### 2.7 Ratenbegrenzung

| Vorgang        | Grenze                                |
| -------------- | ------------------------------------- |
| Anmeldung      | 10 Versuche je 15 Minuten und Adresse |
| Registrierung  | 5 je Stunde                           |
| Aufgabenabgabe | 240 je Stunde                         |
| Tutor-Anfrage  | 30 je Stunde (konfigurierbar)         |
| Datenexport    | 5 je Stunde                           |
| Kontolöschung  | 10 Versuche je 15 Minuten und Konto   |

Gleitendes Fenster, Schlüssel aus IP-Adresse und Kennung.

### 2.8 Eingabevalidierung

Jede Server Action prüft ihre Eingaben mit Zod, bevor irgendetwas geschieht.
Längen sind überall begrenzt: eingereichter Code auf 20 000 Zeichen,
Reflexionen auf 4 000, Projektdateien auf 60 000. Datenbankschreibvorgänge
laufen ausschließlich über Prisma – parametrisiert, ohne zusammengesetztes SQL.

### 2.9 XSS

React maskiert Textinhalte selbstständig. `dangerouslySetInnerHTML` wird an
genau einer Stelle verwendet: für das kurze Inline-Skript zum Farbschema in
`app/layout.tsx`, dessen Inhalt fest im Quelltext steht. Eingereichter Code
wird ausschließlich als Text in `<pre>`-Elementen und im Editor dargestellt,
nie als HTML.

### 2.10 Geheimnisse

`src/server/env.ts` ist mit `server-only` markiert und kann dadurch nicht
versehentlich in ein Client-Bundle geraten. Kein Geheimnis trägt ein
`NEXT_PUBLIC_`-Präfix. Fehlerausgaben an die Nutzeroberfläche enthalten keine
technischen Einzelheiten; im Fehlerfall wird nur eine Kennung angezeigt, die
sich im Server-Log wiederfinden lässt.

---

### 2.11 Anmeldung über das gemeinsame Konto (E4.4)

Seit E4.4 kann die App über das gemeinsame Konto (konto.lernpfade.net,
ZITADEL) anmelden, gesteuert über `FEATURE_ZENTRALE_ANMELDUNG` (Vorgabe `aus`,
Werte in `.env.example`).

- Der Code kommt aus dem Vertrag `docs/learning-auth/` im
  Repository-Wurzelverzeichnis, bytegleich mit AIPfad und der jeweils
  anderen App.
- Die Sicherheitsbegründung steht in `aipfad/docs/SECURITY.md`, Abschnitt
  „Anmeldung über das gemeinsame Konto“:
  - PKCE, `state`, `nonce` und signierter Zustand.
  - Nur relative Rücksprungziele.
  - Verknüpfung nur mit bestätigter Adresse; Admins nur mit zweitem Faktor.
  - Abmelden über `end_session`, dazu die Rückkanal-Abmeldung.
  - Passworttausch, Sperre, Deaktivierung oder Löschung beim Konto beenden
    die Sitzungen hier ebenfalls (E05B, `POST /auth/konto-ereignis`, signiert,
    mit `AUTH_EREIGNIS_SCHLUESSEL`; ohne Schlüssel aus). Nach einer Löschung
    ersetzt die App außerdem Name und Adresse und merkt den Lernstand zum
    Löschen vor; gelöscht wird er noch nicht.
- Mit Schalter `an` leiten `/anmelden` und `/registrieren` weiter. Die eigenen
  Formulare nehmen auch bei direktem Aufruf nichts mehr an.
- Organisationen (seit E5.6): `/einladung` und `/organisation` leiten im
  Proxy zum Hub weiter, nur bei GET und HEAD und nur mit konfigurierter
  Hub-Adresse. Seiten und Server Actions des früheren Bereichs sind entfernt.

## 3. Bewusste Grenzen dieser Version

### 3.1 Der Browser ist keine Vertrauensgrenze

**Vollständig serverseitig bewertet** werden Einfachauswahl, Mehrfachauswahl,
freie Erklärung, Ausgabe vorhersagen, Zeilen ordnen, Code ergänzen und Fehler
finden. Die richtigen Antworten verlassen den Server nie – ein Unit-Test prüft
das für jede der 61 Aufgaben einzeln.

**Bei Code-Aufgaben** führt der Browser die Tests aus und meldet das Ergebnis
zurück. Wer will, kann diese Meldung manipulieren.

Was dagegen spricht, es dabei zu belassen – und warum es trotzdem vertretbar
ist:

- Es gibt keine Zeugnisfunktion. Wer sich selbst etwas vormacht, schadet
  ausschließlich dem eigenen Lernfortschritt.
- Die Quelltextregeln (`sourceChecks`) werden serverseitig nachgeprüft. Wer
  `print(100)` einreicht, wo eine Berechnung verlangt ist, fällt auf – auch bei
  gemeldeten grünen Tests. Ein Integrationstest deckt genau diesen Fall ab.
- Gemeldete Ergebnisse zu unbekannten Test-IDs werden verworfen, und eine
  Abgabe mit weniger Ergebnissen als Tests gilt nie als bestanden.
- Die Runner-Abstraktion existiert genau dafür: Ein `ContainerRunner` gegen
  einen isolierten Sandbox-Dienst schließt die Lücke, ohne dass UI oder
  Domainlogik sich ändern.

### 3.2 Versteckte Tests

Sie werden erst beim Absenden ausgeliefert, nicht schon beim Laden der Aufgabe.
Das erschwert das gezielte Anpassen an einen einzelnen Testfall, verhindert es
aber nicht. Mit einem serverseitigen Runner entfiele diese Grenze.

### 3.3 Ratenbegrenzung im Arbeitsspeicher

Für eine Instanz ausreichend. Bei mehreren Instanzen muss der Speicher gegen
einen gemeinsamen Zähler getauscht werden; die Schnittstelle in
`src/server/security/rate-limit.ts` bleibt dabei gleich.

### 3.4 Nicht enthalten

- E-Mail-Bestätigung und Passwort-Zurücksetzen (beides braucht Mailversand)
- Zwei-Faktor-Authentifizierung
- Sperre nach wiederholten Fehlversuchen über die Ratenbegrenzung hinaus
- Audit-Protokoll für Adminzugriffe

---

## 4. Vor dem Produktivbetrieb

- [ ] `AUTH_SECRET` mit `openssl rand -base64 48` neu erzeugen
- [ ] `SEED_DEMO_USERS` nicht gesetzt (in Produktion ohnehin wirkungslos); bei
      Installationen aus früheren Fassungen die Beispielkonten
      `lernende@example.org` und `admin@example.org` einmalig entfernen
- [ ] Ausschließlich HTTPS ausliefern (`secure`-Cookies greifen nur dort)
- [ ] `APP_URL` auf die tatsächliche Domain setzen
- [ ] Datenbankzugang mit eigenem Benutzer und minimalen Rechten
- [ ] Regelmäßige Sicherung der Datenbank einrichten
- [ ] `ATTEMPT_RETENTION_DAYS` mit der eigenen Datenschutzerklärung abgleichen
- [ ] Bei externem KI-Anbieter: Auftragsverarbeitung klären, bevor der
      Schlüssel gesetzt wird
- [ ] `npm audit` in die Auslieferungskette aufnehmen

---

## 5. Sicherheitslücke melden

Bitte nicht über ein öffentliches Ticket, sondern direkt an die im Repository
hinterlegte Kontaktadresse. Hilfreich sind: betroffene Version, Schritte zur
Nachstellung und die vermutete Auswirkung.

---

## Nachtrag: Organisationen, Einladungen und Betrieb

> **Organisationen und Einladungen stillgelegt seit E5.6 (02.12.2026):** Sie
> liegen auf der Lernplattform. Die Abschnitte dazu beschreiben den früheren
> Stand; „Zwischenspeicher im Browser“ und „Protokolle“ gelten weiter.

### Einladungen

- Token aus 32 zufälligen Bytes, in der Datenbank ausschließlich als
  SHA-256-Hash. Ein Datenbankleck gibt keine einlösbaren Einladungen preis.
- Gültigkeit vierzehn Tage, einmalige Einlösung, optionale Bindung an eine
  E-Mail-Adresse.
- Unbekannte, abgelaufene und bereits eingelöste Token bekommen dieselbe
  Antwort. Eine Unterscheidung verriete, ob ein geratenes Token je gültig war.
- Der Link wird genau einmal angezeigt und lässt sich später nicht erneut
  hervorholen – er steht nirgends im Klartext.
- Eingelöst wird erst auf Knopfdruck. Sonst würden Link-Vorschauen in
  Messengern die Einladung im Vorbeigehen verbrauchen.

### Rollentrennung

- Eine Lehrkraft kann niemanden zur Inhaberin machen. Sonst ließe sich die
  Verwaltungsberechtigung über den Umweg einer Einladung erlangen.
- Das Prüfprotokoll bleibt der Inhaberin vorbehalten.
- Eine bestehende Rolle wird beim Einlösen einer Einladung nicht herabgestuft.
- Eine fremde Organisation antwortet wie nicht vorhanden. Wer nicht dazugehört,
  soll nicht erfahren, ob es sie gibt.

### Server Actions

Jede Aktion prüft die Mitgliedschaft und die Rolle neu. Die Einwilligung zur
namentlichen Anzeige lässt sich nur für die eigene Mitgliedschaft setzen – ohne
diese Prüfung ließe sich über eine fremde Kennung die Einwilligung einer
anderen Person setzen.

### Zwischenspeicher im Browser

Der Service Worker legt keine einzige HTML-Seite des angemeldeten Bereichs ab.
Diese Seiten enthalten Lernstand und Namen; im
Browser-Cache blieben sie auch nach dem Abmelden und auf geteilten Geräten
liegen. Ebenfalls nicht zwischengespeichert wird alles außer GET.

### Protokolle

Eine Sperrliste entfernt E-Mail-Adressen, Passwörter, Token, eingereichten Code
und Namen aus Protokollzeilen, auch wenn sie versehentlich mitgegeben werden.
Sie ist die letzte Verteidigungslinie und ersetzt nicht das Nachdenken an der
Aufrufstelle.

### Betriebsendpunkte

`/api/ready` ist von außen erreichbar und nennt deshalb weder
Verbindungszeichenfolge noch Hostname noch Datenbankmeldung. Der Grund eines
Fehlschlags steht im Protokoll, nicht in der Antwort.

### Prüfliste vor dem Ausrollen (Ergänzung)

- [ ] `FEATURE_*`-Schalter bewusst gesetzt oder bewusst weggelassen
- [ ] `/api/health` und `/api/ready` in die Überwachung aufgenommen
- [ ] Protokollziel eingerichtet und geprüft, dass keine personenbezogenen
      Felder ankommen
- [ ] Bei Einsatz in einer Einrichtung: Einwilligungstext im Profil mit der
      dortigen Datenschutzerklärung abgeglichen

## Lernpfade-Wiederholungsquelle (LP-05B)

`GET /api/platform/review-source?limit=N` ist eine **schreibgeschützte**
Quelle für den Lernpfade-Hub (`/wiederholen`). PythonPfad bleibt das System der
Wahrheit; geplant, abgeschlossen und umgeplant wird ausschließlich hier.
Architektur und Begründung: `docs/LEARNING-PLATFORM.md` (Repository-Wurzel),
Abschnitt 10.

- **Identität:** die Aufgabe (`sourceKind=exercise`, `sourceItemId=<exerciseId>`).
- **Umfang allein aus der Sitzung:** Die Route liest die angemeldete Person
  über `getCurrentUser()` aus der eigenen Sitzung. Eine `userId` aus der
  Anfrage gibt es nicht; jeder Abfrageparameter außer `limit` wird mit 400
  abgewiesen. Ohne Sitzung: 401. Kein Admin-Durchgriff.
- **Gelesen wird:** nur eigene, fällige (`dueAt <= jetzt`), nicht abgeschlossene (`completedAt = null`) `ReviewQueueItem`-Zeilen, deren Aufgabe samt Lektion, Modul und Kurs `PUBLISHED` ist (strenger als die Einzelprüfungen der übrigen Dienste, nie lockerer).
- **Keine Musterlösung:** Die Antwortseite ist die öffentliche
  Konzepterklärung (`Concept.description`) — nie Lösung, Lösungsnotizen,
  Hinweise oder Tests.
- **Nur lesend:** keine Abschluss-, Planungs- oder Schreibfunktion. Die
  einzige Schreibwirkung ist die bestehende Sitzungspflege in
  `getCurrentUser()` (abgelaufene Sitzung löschen, `lastSeenAt`), wie bei
  jedem Seitenaufruf.
- **Grenzen:** `limit` ganze Zahl 1–25 (Vorgabe 10), sonst 400. Die Antwort
  meldet `truncated`, wenn weitere fällige Einträge existieren.
- **Cache:** `Cache-Control: private, no-store, max-age=0`, `Vary: Origin,
Cookie`, Route `force-dynamic`. Personenbezogene Antworten landen in keinem
  geteilten Zwischenspeicher.
- **CORS:** nur für genau die Origin in `PLATFORM_HUB_ORIGIN`
  (`Access-Control-Allow-Credentials: true`). Vorgabe leer = keine Freigabe.
  Keine Wildcard, keine Liste, `http` nur für `localhost`; ein ungültiger
  Wert lässt `getEnv()` scheitern. Kein `OPTIONS`-Handler: Der einfache GET
  braucht keinen Preflight.
- **Fehler:** 401 `unauthenticated`, 400 `invalid_request`, 500
  `unavailable` — ohne Meldung, Stack oder Datenbankdetail. Protokolliert wird
  nur Ereignisname und Fehlerart.
- **Same-Site-Voraussetzung:** Das Sitzungscookie bleibt unverändert
  host-only, `httpOnly`, `SameSite=Lax`. Der Browser schickt es nur mit, wenn
  Hub und App same-site sind (gemeinsame registrierbare Domain). Unter
  Plattform-Adressen wie `*.up.railway.app` oder `*.vercel.app` (Public Suffix) ist das nicht der Fall; dort antwortet die Route dem Hub mit 401. Die Cookie-Attribute werden dafür ausdrücklich nicht gelockert.
- **Restrisiko:** Eine XSS-Lücke in der freigegebenen Hub-Origin könnte über
  diese Route die Wiederholungsdaten der angemeldeten Person lesen — nur
  lesen, nur diese Route. Deshalb genau eine Origin und Vorgabe aus.
- `src/server/platform/review-source-http.ts` ist in PythonPfad, SQLPfad und
  AIPfad wortgleich (getrennte Bereitstellungen, kein gemeinsames Paket).

## Lernpfade-Fortschrittsquelle (LP-07)

`GET /api/platform/progress-source` ist eine eigene, **schreibgeschützte**
Quelle für `/fortschritt` im Lernpfade-Hub. Architektur und Vertrag:
`docs/LEARNING-PLATFORM.md` (Repository-Wurzel), Abschnitt 12.

- **Gezählt wird:** veröffentlichte Lektionen (Lektion, Modul und Kurs
  `PUBLISHED`) und davon eigene `COMPLETED`; fällige Wiederholungen wie die
  Wiederholungsquelle; Konzepte mit eigenem `ConceptMastery`-Beleg und davon
  „bereit" nach `meetsPrerequisite` (der Wert 0–100 verlässt die App nicht);
  veröffentlichte Projekte und davon eigene mit Abgabe `ACCEPTED`; der
  späteste Versuch, Lernsitzungseintrag oder Lektionsabschluss.

- **Umfang allein aus der Sitzung:** `getCurrentUser()` der eigenen Sitzung.
  Die Route nimmt **keinen** Abfrageparameter an; jeder — insbesondere eine
  `userId` — wird mit 400 abgewiesen. Ohne Sitzung: 401. Nur GET.
- **Datensparsam:** nur Zähler, feste Aufzählungswerte und ein Zeitstempel —
  keine Namen, Kennungen, Titel, Inhalte, Antworten oder Rohwerte eines
  Kompetenzmodells.
- **Transport, Cache, CORS, Fehler, Same-Site:** wie die
  Wiederholungsquelle (`PLATFORM_HUB_ORIGIN`, Vorgabe leer = aus;
  `private, no-store, max-age=0`; `Vary: Origin, Cookie`; 401/400/500 ohne
  Details). Die Cookie-Attribute werden nicht gelockert.
- **Nur lesend:** keine Sitzungsfortschreibung, kein Kompetenz- oder
  Planungsupdate. Die Integrationstests prüfen das gegen echte Zeilen.
- `src/server/platform/progress-source-http.ts` ist in PythonPfad, SQLPfad und
  AIPfad wortgleich.
