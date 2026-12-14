# Security

Übernommene Grundlage aus PythonPfad (siehe `pythonpfad/docs/SICHERHEIT.md`),
ergänzt um die für AIPfad relevanten Unterschiede dieser Ausbaustufe.

## Authentifizierung und Sitzungen

- Passwort-Hashing: scrypt (Node-Standardbibliothek, OWASP-Parameter
  N=2^16, r=8, p=1). Siehe `src/server/auth/password.ts`.
- Sitzungen: opake 32-Byte-Token, in der Datenbank liegt nur der
  SHA-256-Hash. Cookie `httpOnly`, `SameSite=Lax`, `Secure` sobald `APP_URL`
  auf `https` zeigt. Siehe `src/server/auth/session.ts`.
- Sitzungslebenszyklus (E05A): feste Laufzeit 30 Tage, dazu Leerlauf-Ablauf
  nach sieben Tagen ohne Nutzung (`lastSeenAt`, höchstens alle 15 Minuten
  fortgeschrieben). Im Profil stehen die angemeldeten Geräte, beschrieben aus
  der Browserkennung, die bei der Anmeldung gespeichert wurde; „Überall
  abmelden“ beendet jede Sitzung der Person, auch die aktuelle.
- CSRF: Origin-Prüfung in `src/proxy.ts` samt der eingebauten Herkunftsprüfung
  von Next.js für Server Actions, dazu `SameSite=Lax` auf dem Sitzungscookie —
  Letzteres verhindert, dass bei einer seitenfremden POST-Anfrage überhaupt
  eine Sitzung mitgeschickt wird. Ein Double-Submit-Token gibt es bewusst
  nicht (E05C): Alle Schreibzugriffe mit Sitzung laufen über Server Actions,
  kein Route Handler ändert mit dem Sitzungscookie etwas. Das früher
  vorbereitete, nie angebundene Verfahren ist entfernt, weil ungenutzter
  Sicherheitscode Schutz nur vortäuscht. Die Spalte `AuthSession.csrfSecret`
  wird bis E05E noch geschrieben, aber nirgends gelesen; das prüft
  `tests/unit/csrf-entscheidung.test.ts`.
- Ratenbegrenzung: gleitendes Fenster in PostgreSQL
  (`src/server/security/rate-limit.ts`, Tabelle `rate_limit_buckets`) für
  Login, Registrierung, Aufgaben-Abgabe und Lab-Interaktionen. Der Zähler ist
  damit über alle Serverinstanzen hinweg GEMEINSAM (E03). Vorher lag er in
  einer `Map` je Prozess: Bei mehreren Instanzen zählte jede für sich, und
  die tatsächlich mögliche Anzahl Versuche war das Limit mal der Anzahl
  Instanzen. Einzelheiten unten unter "Gemeinsame Ratenbegrenzung".
  **Zwei Grenzen pro Aktion**, nicht nur eine: Die feinere Grenze schlüsselt
  nach IP **und** E-Mail-Adresse (`login`/`register`) — das begrenzt Versuche
  gegen ein einzelnes Konto wirksam, aber jede neue Adresse eröffnet einen
  frischen Zähler. Ohne eine zusätzliche, gröbere Grenze ließe sich von
  derselben IP aus unbegrenzt durch viele Adressen rotieren (Credential
  Stuffing mit geleakten Zugangsdaten; Massen-Enumeration, welche Adressen
  registriert sind). Deshalb erzwingt `enforcePerIpLimit()` zusätzlich eine
  reine IP-Grenze (`loginPerIp`: 30/15 Min., `registerPerIp`: 60/Std.) —
  beide Grenzen gelten gemeinsam, keine ersetzt die andere.
- **Bekannter, akzeptierter Kompromiss — E-Mail-Enumeration bei der
  Registrierung:** `registerAction()` antwortet mit "Für diese Adresse gibt
  es bereits ein Konto" statt einer neutralen Meldung. Das verrät technisch,
  welche Adressen registriert sind. Bewusst übernommen aus
  PythonPfad/SQLPfad (dort derselbe Kompromiss, dieselbe Meldung) statt
  eigens für AIPfad abgeschwächt: Der Nutzen für Nutzende, die aus Versehen
  ein zweites Konto anlegen wollen, wiegt in einer Lernplattform ohne
  sensible Kontoinhalte höher als das Enumerationsrisiko, und die neue
  IP-Grenze oben deckelt zumindest das Ausmaß eines automatisierten
  Massenabgleichs. Bei der **Anmeldung** gibt es diesen Kompromiss
  ausdrücklich nicht: `loginAction()` prüft immer einen Passwort-Hash, auch
  bei unbekannter Adresse, und meldet in beiden Fällen dieselbe neutrale
  Meldung ("E-Mail-Adresse oder Passwort stimmen nicht") — dort ist die
  Zeit- und Antwortgleichheit bewusst vollständig durchgehalten.

## Anmeldung über das gemeinsame Konto (E4.2)

Plan und Begründung: `docs/E4-2-BAUPLAN.md` im Repository-Wurzelverzeichnis.
Das gemeinsame Konto (konto.lernpfade.net, ZITADEL) bestätigt, wer jemand
ist. Sitzung, Rollen und Lernstand bleiben in AIPfad; nach der Rückkehr gilt
das Sitzungsverfahren oben unverändert.

- **Schalter:** `FEATURE_ZENTRALE_ANMELDUNG` (`aus` als Vorgabe). Ohne die
  vier `AUTH_*`-Werte antworten `/auth/*` mit 404. Eine halbe Konfiguration
  verhindert den Start (`src/server/env.ts`). Mit `an` leiten `/anmelden` und
  `/registrieren` weiter, und `loginAction()` und `registerAction()` nehmen
  auch bei direktem Aufruf nichts mehr an.
- **Ablauf:** OpenID Connect, Code-Flow mit PKCE (S256), `state`, `nonce` und
  Client-Secret (`client_secret_basic`), über `openid-client`
  (`src/server/auth/zentral.ts`). Das ID-Token wird auf Signatur (RS256),
  Aussteller, Zielgruppe, Ablauf und `nonce` geprüft.
- **Zustand:** `state`, `nonce`, PKCE-Verifier und Ziel liegen in einem
  HMAC-SHA256-signierten Cookie (`src/server/auth/zentral-zustand.ts`),
  dreißig Minuten gültig und nur einmal verwendbar. Es ist `httpOnly` und
  `SameSite=Lax`, unter https mit `__Host-`-Präfix. Dreißig statt zehn
  Minuten, weil eine Registrierung mit Bestätigungsmail im ersten Rundgang
  13 Minuten dauerte.
- **Verlorener Zustand:** Kommt die Rückkehr mit Code, aber ohne gültigen
  Zustand an, startet AIPfad die Anmeldung genau einmal neu
  (`nachVerlorenemZustand()`). Der mitgebrachte Code wird nie eingelöst,
  eine untergeschobene Anmeldung (Login-CSRF) bleibt ausgeschlossen. Der
  zweite Versuch trägt ein Kennzeichen im `state`; scheitert auch er, etwa
  bei gesperrten Cookies, erscheint die Hinweisseite statt einer Schleife.
- **Rücksprungziele:** nur relative Pfade derselben App (`sicheresZiel()`),
  nie in `/auth`, `/anmelden`, `/registrieren` oder `/api`. Damit gibt es
  keinen offenen Redirect.
- **Kontoregeln** (`src/server/auth/zentral-konto.ts`): Treffer über `sub`.
  Ohne Treffer zählt nur eine **bestätigte** Adresse (`email_verified`). Ein
  vorhandenes Konto wird nur verbunden, solange es noch mit keinem anderen
  `sub` verbunden ist. Eine unbestätigte Adresse verbindet und erzeugt nie
  etwas. So kann niemand über eine fremde Adresse ein Konto übernehmen oder
  eine Adresse für die echte Person blockieren.
- **Verwaltungsrechte** nur mit zweitem Faktor (`amr` enthält `mfa`).
- **Abmelden:** Endet die Sitzung in AIPfad, geht es zum `end_session_endpoint`
  des Kontos (`id_token_hint`, `post_logout_redirect_uri` auf die
  Startseite). Das ID-Token liegt dafür an der Sitzung
  (`AuthSession.oidcIdToken`); es enthält nur, was ohnehin im Konto steht.
- **Rückkanal-Abmeldung:** `POST /auth/abmelden-rueckkanal` nach OpenID
  Connect Back-Channel Logout 1.0, Abschnitt 2.6: Signatur gegen die JWKS des
  Kontos, Aussteller, Zielgruppe, `iat` höchstens fünf Minuten alt, `jti`,
  das Logout-Ereignis, `sid` oder `sub`, kein `nonce`. Beendet werden nur
  Sitzungen, die über das gemeinsame Konto entstanden sind.
- **Konto-Ereignisse (E05B):** Die Rückkanal-Abmeldung meldet nur das
  Abmelden. Für Passworttausch (`user.human.password.changed`), Sperre
  (`user.locked`), Deaktivierung (`user.deactivated`) und Löschung
  (`user.removed`) schickt ZITADEL das Ereignis über eine Ausführung
  (Actions v2) an `POST /auth/konto-ereignis`. Die Route beendet dann alle
  Sitzungen der Person, die vor dem Ereignis entstanden sind. Das gilt auch
  für eigene Sitzungen aus der Zeit vor der Verbindung.
  - Bei `user.removed` enden alle Sitzungen, und die App ersetzt in derselben
    Transaktion Name und Adresse durch Platzhalter (`zentral-loeschung.ts`).
    Der Lernstand ist danach zum Löschen vorgemerkt; gelöscht wird er noch
    nicht (ENTERPRISE-ROADMAP, E05B).
  - Die Signatur `ZITADEL-Signature` ist HMAC-SHA256 über `<t>.<Inhalt>`
    mit einem eigenen Schlüssel je App (`AUTH_EREIGNIS_SCHLUESSEL`, ZITADEL
    erzeugt ihn), Vergleich in konstanter Zeit, `t` höchstens 300 s
    entfernt.
  - Ohne Schlüssel gibt es die Route nicht (404). Falsche Signatur ergibt
    401 und beendet nichts.
  - Der Hub (www.lernpfade.net) nimmt dieselben Ereignisse an. Seine
    Sitzung liegt nur verschlüsselt im Cookie. Darum vermerkt er `sub` mit
    dem Zeitpunkt in seiner Datenbank, und jede Hub-Sitzung, die vorher
    begann, gilt nicht mehr. Ist die Datenbank nicht erreichbar, gilt die
    Sitzung für diese Anfrage nicht. Der Hub löscht den Vermerk 31 Tage
    nach dem letzten Ereignis; ein Lauf im Server räumt stündlich auf.
    Bei `user.removed` enden dazu alle Mitgliedschaften der Person in
    Organisationen, samt Teams und Einwilligungen, mit einem Eintrag ohne
    Namen im Prüfprotokoll. Verpasste Löschungen holt der Hub mit einem
    Abgleich alle sechs Stunden nach. Er löscht nur, wenn das Konto die Person
    nicht findet und ihr jüngstes Ereignis `user.removed` ist; eine Störung
    beim Konto löscht nichts.
  - Für den Abgleich hat das Dienstkonto `lernpfade-plattform` im Konto die
    Rolle `ORG_OWNER_VIEWER`. Damit kann es alle Konten lesen (Name, Adresse),
    aber nichts ändern; eine engere Rolle bietet ZITADEL v4.20.5 nicht. Das
    Token dafür geht nur an das Konto. Das Token, das die Apps für die
    Team-Quelle und den Abgleich bekommen, hat die Zielgruppe des Kontos nicht
    und wird dort abgewiesen.
  - Verpasste Löschungen in den Apps holt ebenfalls der Hub nach, alle sechs
    Stunden über `/auth/konto-abgleich` (Diensttoken der Plattform, sonst 401).
    `GET` nennt ihm nur die Kennungen der verbundenen Personen. `POST` nimmt
    höchstens fünf Kennungen an und merkt diese Personen vor wie nach
    `user.removed`; gelöscht wird dabei nichts. Meldet sich jemand wieder an,
    fällt die Vormerkung weg.
  - Alle drei Apps bekommen dasselbe Diensttoken. Eine App in fremder Hand
    könnte damit bei den anderen Kennungen lesen und Personen vormerken. Darum
    gibt der Weg keine Namen und Adressen heraus, und jede Vormerkung lässt
    sich 14 Tage lang zurücknehmen.
  - Ein Ereignis zweimal schadet nicht: Wer sich nach dem Ereignis angemeldet
    hat, behält die Sitzung, auch wenn das Ereignis später ankommt oder
    wieder eingespielt wird.
  - Beim Passworttausch steht im Inhalt der Hash des neuen Passworts
    (`event_payload`). Die Route liest dieses Feld nicht und protokolliert
    den Inhalt nie.
  - Protokolliert werden nur Art, Anzahl der beendeten Sitzungen und
    Verzögerung, ohne `sub`.
- **Protokolle** enthalten weder Adresse noch Name noch Token, nur gekürzte
  Konto-IDs und Gründe.

## Kein Live-KI-Aufruf in dieser Ausbaustufe

Anders als PythonPfads optionaler KI-Tutor macht AIPfad in dieser
Ausbaustufe **keinen** Aufruf an einen externen KI-Anbieter. Alle Übungen
und Labs (Terminal-Simulator, Tokenizer, Context-Window-Visualisierung,
Prompt-Repair) sind deterministisch und laufen vollständig gegen
statische, mitgelieferte Beispieldaten. Es gibt daher:

- keine API-Schlüssel in dieser Ausbaustufe,
- keine Datenübertragung an Dritte beim Bearbeiten von Übungen,
- keinen Kostenrahmen, der überschritten werden könnte.

Ein AI-Gateway für spätere Live-Funktionen ist ein dokumentierter nächster
Ausbauschritt (siehe `docs/LEHRPLAN.md`) und wird, wenn gebaut, serverseitig
zentralisiert, mit expliziter Einwilligung, Rate-Limits und Kostenbudget –
niemals mit einem API-Schlüssel im Client.

## Terminal-Simulator

Der Terminal-Simulator in Stufe 1 führt **keine echten Befehle aus**. Er ist
eine deterministische, vorab geskriptete Zustandsmaschine
(`TERMINAL_SIMULATION`-Nutzlast, siehe `src/domain/content/exercise-payload.ts`):
Jeder Schritt hat einen erwarteten Befehl und eine vordefinierte Ausgabe.
Es gibt keinen Weg, beliebige Zeichenketten an eine echte Shell zu senden.
Gefährliche Befehle (z. B. `rm`) sind in der Nutzlast explizit als
`dangerous: true` markiert und werden im UI entsprechend hervorgehoben.

## Eingabevalidierung

Jede Server-Action- und Route-Handler-Grenze validiert Eingaben mit Zod.
Formulardaten werden nie ungeprüft in eine Datenbankabfrage oder Antwort
übernommen.

## Sicherheits-Header

Strikte Content-Security-Policy mit Nonce (E05D): `src/proxy.ts` erzeugt
für jede Anfrage einen neuen Nonce und setzt die Richtlinie aus
`src/server/security/csp.ts`. Skripte laufen nur mit diesem Nonce
(`'strict-dynamic'` für nachgeladene Seitenbündel), ohne `unsafe-inline` und
in Produktion ohne `unsafe-eval`. `style-src` behält `unsafe-inline`, weil
React `style`-Attribute setzt. Die übrigen Kopfzeilen setzt
`next.config.ts`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, eingeschränkte
`Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`. HSTS wird
in `src/proxy.ts` nur gesetzt, wenn `APP_URL` tatsächlich auf `https` zeigt.

## Datenschutz

- Personenbezogene Lerndaten (`Attempt`, `ConceptMastery`, `LessonProgress`
  usw.) und anonyme Produktanalyse (`AnalyticsEvent`) sind strikt getrennt;
  `AnalyticsEvent` hat keinen Fremdschlüssel auf `User`.
- Jeder Fremdschlüssel auf `User` hat `onDelete: Cascade` – ein einziges
  `prisma.user.delete()` entfernt die **nutzereigenen** Zeilen.
- **Seit E07 heißt das nicht mehr „sämtliche personenbezogenen Daten".**
  `AuditEvent` ist plattformeigen und trägt absichtlich keinen
  Fremdschlüssel auf `User`: Sein Akteursabdruck (`actorUserId`, eine
  Kennung, kein Name und keine Adresse) überdauert die Kontolöschung. Ohne
  diese Eigenschaft löschte eine Kontolöschung die Spur ihrer selbst.
  Solche Zeilen verschwinden allein über die Auditfrist
  (`AUDIT_RETENTION_DAYS`); einen fachlichen Löschpfad für eine einzelne
  Zeile gibt es nicht. Wer also nach einer Kontolöschung fragt, bekommt die
  genaue Antwort: nutzereigene Daten sind weg, der minimale Akteursabdruck
  bleibt bis zum Ablauf seiner Frist. Dieses Dokument trifft dazu keine
  rechtliche Einordnung.
- Personenbezug und Lebenszyklus sind **zwei Achsen**. `AuditEvent` ist
  zugleich plattformeigen (Lebenszyklus) und personenbezogen, sobald der
  Abdruck eine Person benennt. `AnalyticsEvent` bleibt anonym und wird
  **nicht** mit Personen in Beziehung gesetzt.
- Aufbewahrungsfristen werden seit E04A von einem geplanten Lauf ausgeführt,
  nicht mehr nur beschrieben. Einzelheiten unten unter "Geplante
  Aufbewahrung".

## Geplante Aufbewahrung (E04A)

Bis E04A gab es `applyRetentionPolicy()` in `server/auth/session.ts` — ohne
Aufrufer, bei `crons: []`. Die Frist war damit eine Absichtserklärung. Die
Funktion ist entfernt; ihre Löschbedingung lebt unverändert als Regel im
Aufbewahrungsrahmen weiter (`src/server/retention/`), und ein Zeitplan ruft
sie auf.

**Was läuft.** Genau ein Zeitplan ruft `/api/cron/retention` auf, täglich
`0 3 * * *` nach UTC: auf Railway der Cron-Service `aipfad-retention`
(docs/DEPLOYMENT.md). Bis zum 18.11.2026 war es der einzige Eintrag in
`vercel.json`. Der genaue Zeitpunkt ist nicht zugesichert — die Plattform
startet den Lauf um einige Minuten versetzt, nicht auf die Sekunde.

**Was aufgeräumt wird.** Seit E07 laufen zwei Datenarten mit getrennten
Fristen. Für `Attempt` kommt die Frist aus `ATTEMPT_RETENTION_DAYS`
(Vorgabe 365); gelöscht wird, was `createdAt < jetzt − Frist` erfüllt.
**Frist 0 schaltet nur diese Attempt-Regel ab** — es heißt ausdrücklich
nicht "alles löschen, was älter als jetzt ist". Für `AuditEvent` kommt die
Frist aus dem verpflichtenden `AUDIT_RETENTION_DAYS` (ohne Vorgabewert,
größer als 0); gelöscht wird, was `occurredAt < jetzt − Frist` erfüllt.
Auf der jeweiligen Grenze bleibt eine Zeile stehen. Für Auditzeilen bedeutet
`0` ausdrücklich **nicht** "aus": Der Konfigurationsvertrag lehnt den Wert
ab und die Anwendung startet damit nicht. In `RETENTION_MODE=execute`
können beide Regeln ihre abgelaufenen Zeilen unwiderruflich löschen. Das
Protokoll unterscheidet bei der Attempt-Regel `skipped-disabled` von
"gelaufen, nichts gefunden".

Die Liste der Regeln steht an genau einer Stelle
(`src/server/retention/rules.ts`). Eine weitere Datenart meldet dort ihre
Regel an; ein zweiter Zeitplan ist dafür nicht nötig und wäre die eigentliche
Gefahr.

**Trockenlauf zuerst.** `RETENTION_MODE` kennt `dry-run` und `execute` und
hat keinen dritten, unklaren Wert. Vorgabe ist `dry-run`: Eine Bereitstellung,
die den Modus vergisst, zählt nur. Beide Modi rechnen dieselbe Grenze — der
Trockenlauf zeigt also, was der Ernstfall täte, und nicht etwas Ähnliches.
Der Weg von Trockenlauf zu Ernstfall steht in docs/DEPLOYMENT.md.

**Sicherheitsbremse (E6.5).** Eine falsch gesetzte Frist ist eine gültige
Zahl und käme durch jede Prüfung beim Start. Deshalb hält der Ernstlauf an,
wenn eine Regel mehr als 10 % ihrer Datenart und mehr als 50 Zeilen löschen
würde: Die Regel meldet `failed` mit `RetentionLimitExceededError`, gelöscht
wird nichts, die übrigen Regeln laufen weiter. Der Trockenlauf kündigt das mit
`confirmationRequired: true` an. `RETENTION_CONFIRM` gibt eine Menge frei,
gebunden an Regel, Frist und Höchstzahl (`src/server/retention/limit.ts`).

**Zugang.** Die Route ist nur mit dem Kopfzeilenwert
`Authorization: Bearer <CRON_SECRET>` benutzbar; so ruft der Cron-Service
geplante Läufe auf, wie zuvor Vercel. Geprüft wird VOR jedem Datenbankzugriff. Fehlt die Kopfzeile, ist
sie falsch, oder ist gar kein Geheimnis gesetzt, antwortet die Route mit 401
und rührt nichts an. `CRON_SECRET` ist seit E04A Teil der beim Start
geprüften Konfiguration (mindestens 16 Zeichen): Eine Instanz, die ohne
Geheimnis startet, hätte entweder eine offene Route oder einen wirkungslosen
Zeitplan — beides still.

**Mehrfachausführung.** Zwei Läufe hintereinander oder gleichzeitig sind
unschädlich. Das trägt die Löschbedingung selbst, nicht eine Sperre: Was weg
ist, erfüllt die Bedingung nicht mehr. Ein zweiter Lauf meldet
`deletedCount: 0` und Erfolg. Die Plattform sichert weder genau eine
Zustellung noch Überschneidungsfreiheit zu; darauf verlässt sich hier nichts.

**Wenn eine Regel scheitert.** Die übrigen laufen weiter, und was vorher
gelöscht wurde, bleibt gelöscht. Es gibt bewusst keine gemeinsame
Transaktion über alle Regeln: Die Fristen verschiedener Datenarten haben
nichts miteinander zu tun, und eine kaputte Regel dürfte nicht dafür sorgen,
dass auf Dauer gar nichts mehr aufgeräumt wird. Der Lauf meldet dann
`partial-failure`, und die Route antwortet mit 500 — sonst zeigte die
Aufrufübersicht ein grünes Häkchen; auf Railway endet der Cron-Service dann
mit einem Fehler. Er wiederholt nur kurz (`curl --retry`, gedacht für den
Aufwachvorgang); danach ist die Wiederholung der nächste planmäßige Lauf, der
die liegengebliebenen Daten mit erfasst.

**Was protokolliert wird.** Zahlen, keine Inhalte: Lauf-Kennung, Modus,
Regel-Kennung, Frist, Kandidaten- und Löschzahl, Dauer, Status, im
Fehlerfall nur die Fehlerart. Keine Adressen, keine Nutzerkennungen, keine
Antwortinhalte, kein Geheimnis, keine Datenbankmeldung — eine solche kann
Verbindungsangaben oder Feldinhalte enthalten. Eine Zeile je Regel und eine
Zusammenfassung je Lauf, nie eine Zeile je gelöschtem Datensatz. Dasselbe
gilt für die Antwort der Route: Sie nennt Zahlen, nicht wessen Daten
betroffen waren.

**Grenze dieser Ausbaustufe.** Das hier ist ein technischer
Aufbewahrungsmechanismus. Seit E07 laufen darin **zwei** Datenarten:
`ATTEMPT_RETENTION` und `AUDIT_RETENTION`. Datenauskunft und Kontolöschung
auf Verlangen stehen im eigenen Abschnitt unten (E04B, E04C). Aus E04A folgt
keine Aussage über rechtliche Anforderungen.

## Datenauskunft und Kontolöschung (E04B, E04C)

Beide stehen im Profil (`/profil`) und wirken nur auf das angemeldete Konto.
Die Kennung kommt aus der Sitzung, nie aus einer Eingabe.

**Datenauskunft.** Eine JSON-Datei mit festem Aufbau
(`format: aipfad-datenauskunft`, `version: 1`). Welche Daten hineingehören,
legt `src/server/konto/datenverzeichnis.ts` fest, und zwar auf zwei Ebenen:
Jedes Modell ist als `PERSONENBEZOGEN`, `ANONYM` oder
`BETRIEBLICH_OHNE_PERSONENBEZUG` eingeordnet, und für jedes personenbezogene
Modell ist jede Spalte entschieden, entweder mit ihrem Namen in der Datei
oder mit `null`. Beides ist über die generierten Prisma-Typen vollständig:
Ein neues Modell oder eine neue Spalte ohne Entscheidung scheitert beim
Typecheck. Nicht in der Datei stehen Geheimnisse (`passwordHash`,
`tokenHash`, `csrfSecret`, `oidcIdToken`), interne Zeilenkennungen und
Verweise, die stattdessen mit Titel erscheinen. `AuditEvent` gehört hinein,
soweit die Person als Akteur genannt ist, obwohl es keinen Fremdschlüssel auf
`User` hat. `AnalyticsEvent` gehört nicht hinein. Die Datei entsteht im
Browser und wird auf dem Server nicht gespeichert. Jede Auskunft schreibt
`PERSONAL_DATA_EXPORTED`; scheitert dieser Eintrag, gibt es keine Datei.
Grenze: zehn Auskünfte je Konto und Stunde.

**Kontolöschung.** Verlangt das getippte Wort „löschen“ und eine erneute
Anmeldung: mit dem gemeinsamen Konto eine höchstens zehn Minuten alte
(`auth_time` im ID-Token, `zentralFrischBestaetigt()`), sonst das Passwort.
Grenze: zehn Versuche je Konto in 15 Minuten, damit eine fremde Sitzung das
Passwort nicht durchprobieren kann. Gelöscht wird in einer Transaktion:
zuerst `ACCOUNT_DELETED` angefügt, dann die Nutzerzeile entfernt; die
Löschregeln im Datenmodell nehmen jedes nutzereigene Modell mit. Bestehen
bleiben die Auditzeilen der Person mit ihrer Kennung, ohne Name und Adresse,
bis `AUDIT_RETENTION_DAYS` abläuft. Die Seite sagt das so; sie behauptet
nicht, alle personenbezogenen Daten seien fort. Das Lernpfade-Konto und die
anderen Lernpfade sind nicht betroffen.

Die Löschung ist im Betrieb nicht rücknehmbar. Deshalb steht sie hinter
`FEATURE_KONTO_LOESCHEN` (Vorgabe `aus`); solange der Schalter aus ist,
verweist das Profil auf die Adresse in den Datenschutzhinweisen. Wann er
eingeschaltet werden darf, steht in `docs/DEPLOYMENT.md`.

## Auditgrundlage (E07)

Seit E07 gibt es `AuditEvent`. E07 liefert ausdrücklich nur die
**Grundlage**: Modell, Dienst, Verzeichnis der Vorgangsbezeichnungen,
Schwärzungsregel, Aufbewahrung. Jeder prüfpflichtige Vorgang bringt seinen
Erzeuger in derselben Änderung mit, in der er selbst entsteht. Bei der
Auslieferung von E07 gab es deshalb keinen. Heute gibt es zwei:
`PERSONAL_DATA_EXPORTED` (E04B) und `ACCOUNT_DELETED` (E04C). Die übrigen
Vorgänge des Verzeichnisses existieren noch nicht und werden deshalb auch
nicht protokolliert.

**Nur Anfügen und Lesen — auf Ebene der Anwendungsschnittstelle.**
`src/server/audit/service.ts` bietet der Anwendung genau zwei Fähigkeiten:
Anfügen und Lesen. Es gibt kein Ändern, kein Löschen und kein
Prisma-Delegate nach außen. Das ist eine Eigenschaft der **Schnittstelle**.

Anfügen gibt es in zwei Formen über **denselben** Schreibweg — dieselbe
Prüfung der Vorgangsbezeichnung, dieselbe Schwärzung, dieselben
Größengrenzen, derselbe serverseitige Zeitpunkt:

- `appendAuditEvent(eingabe)` schreibt über den globalen Client.
- `appendAuditEventInTransaction(tx, eingabe)` schreibt über die Transaktion
  des Aufrufers und öffnet selbst keine. Ein fachlicher Vorgang, dessen Spur
  nicht ohne ihn bestehen darf — E04C löscht ein Konto und schreibt
  `ACCOUNT_DELETED` —, übergibt sein `tx` aus `prisma.$transaction`; Vorgang
  und Spur werden dann gemeinsam festgeschrieben oder gemeinsam verworfen.
  Der Parameter ist bewusst schmal (`AuditAppendTransaction`: als
  Schreibfähigkeit nur `auditEvent.create`). Der globale Prisma-Client ist
  zusätzlich negativ ausgeschlossen: Er besitzt `$connect`, ein
  interaktiver `Prisma.TransactionClient` nicht. Das hält den falschen
  Client beim Typecheck ab — aber **nur, wenn `prisma` direkt übergeben
  wird**. Eine Hilfsfunktion mit `db: Prisma.TransactionClient` (das übliche
  Muster hier) nimmt den globalen Client typkorrekt an, weil jener Typ
  `$connect` gar nicht kennt; die Information geht beim Aufrufer verloren.
  Deshalb wird dieselbe Eigenschaft zur Laufzeit geprüft — auch gegen einen
  Cast, ein fehlendes oder ein falsches `tx` (etwa eine Kennung oder der
  Kontext des Aufrufers statt seines `tx` — verlangt wird ein
  `auditEvent.create`). Die
  Laufzeitprüfung schlägt laut fehl, kann aber fachliche Schreibvorgänge nicht
  zurücknehmen, die vorher außerhalb einer Transaktion liefen. **Empfehlung
  für Erzeuger:** im Transaktionsrumpf zuerst anfügen, dann ändern. Beides wird
  ohnehin gemeinsam festgeschrieben; ein falscher Client scheitert dann aber,
  bevor irgendein fachlicher Schreibvorgang stattfand. Zur Laufzeit wird außerdem eine Hülle um
  das Delegate des globalen Clients (`{ auditEvent: prisma.auditEvent }`)
  abgewiesen — sie hat kein `$connect` und erfüllt den Typ ohne Cast.
  **Diese Grenze fängt Versehen, keinen Vorsatz.** Eine eigens gebaute
  Weiterleitung (`{ auditEvent: { create: (a) => prisma.auditEvent.create(a) } }`)
  oder das Delegate eines zweiten, eigens erzeugten `PrismaClient` kommt
  durch; das lässt sich zur Laufzeit nicht allgemein erkennen. Es ist aber
  auch keine neue Fähigkeit: Wer so baut, könnte ebenso direkt
  `prisma.auditEvent.create` aufrufen — dieselbe Grenze wie „nur anfügbar"
  oben, eine Eigenschaft der Schnittstelle, keine Durchsetzung. Scheitert die
  Prüfung der Auditeingabe, rollt das auch den fachlichen Vorgang zurück.

Beim Lesen gilt: **Ein Filter fehlt, oder er ist gültig.** Ein gesetzter
Akteurs- oder Organisationsfilter muss eine Zeichenkette sein; eine leere
Zeichenkette ist gültig und findet nichts. Ein gesetzter Vorgangsfilter muss
eine **bekannte** Vorgangsbezeichnung sein: Ein falsch geschriebener
(`ACCOUNT_DELETE`) fände sonst nichts, und ein leeres Ergebnis hieße für die
prüfende Person „kein solcher Vorgang" — ein falsches Negativ. Ein gesetzter Schlüssel mit
anderem Wert — `undefined` aus `session?.userId`, ein Prisma-Operator wie
`{ not: 'x' }` aus einem Anfragekörper — wirft einen `TypeError`, statt als
„kein Filter" zu gelten und die Abfrage auf fremde Zeilen auszuweiten. Die
Abfrage muss ein **einfaches Objekt** sein: Bei einer Klasseninstanz lägen
Getter auf dem Prototyp, wo keine Schlüsselprüfung sie sieht, und ein falsch
geschriebener (`actorId`) fiele still weg — typkorrekt. Jeder eigene Schlüssel,
auch ein nicht aufzählbarer, muss auf der Positivliste stehen; ein unbekannter
(`actorId`, `targetId`) wird abgewiesen. Eine gesetzte Zeitgrenze muss ein
gültiges `Date` zwischen den Jahren 1 und 9999 sein, und ein Fenster aus beiden
Grenzen darf nicht leer oder vertauscht sein — es fände nichts, und „nichts"
hieße „kein Vorgang im Zeitraum"; gelesen wird ihr innerer
Zeitwert, nicht ein überschreibbares `getTime`. Ein Kennungsfilter darf kein
Zeichen enthalten, das PostgreSQL nicht speichern kann (Nullzeichen, einzelnes
Ersatzzeichen) — ein `%00` aus einer Adresse ließe sonst Prisma mit absolutem
Quellpfad scheitern — und ist wie beim Schreiben höchstens 200 Zeichen lang;
ein längerer kann nichts finden und wäre nur Last. Jeder Wert wird genau einmal gelesen, damit ein
Getter nicht beim zweiten Zugriff etwas anderes liefert als geprüft, und über
„vorhanden" entscheidet die geprüfte Schlüsselliste, nicht eine zweite Frage an
das Objekt. Die Form wird geprüft, bevor irgendein Wert gelesen wird. Die Meldung nennt
nur das Feld, nie den Wert; ein fremder Wert, der keine Zeichenkette ist,
erscheint nur als seine Art (`(object)`), nie über `String()` — ebenso ein
Symbolschlüssel, dessen Beschreibung fremder Text ist. Fremder Text in einer
Meldung — auch die Kennung einer an der Anwendung vorbei geschriebenen Zeile —
ist gekürzt, einzeilig (C0- und C1-Steuerzeichen sowie U+2028/U+2029 ersetzt;
ein Umbruch täuschte sonst eine eigene Logzeile vor) und speicherbar (kein beim
Kürzen halbiertes Ersatzpaar). Die Abfrage
selbst ist **Pflicht**: `readAuditEvents(undefined)` — etwa
`readAuditEvents(bauAbfrage(sitzung))` ohne Sitzung — wird abgewiesen, statt
über einen Vorgabewert zu einer Abfrage über alle Akteure zu werden. Wer
ungefiltert lesen will, schreibt `{}` ausdrücklich; ein solcher Aufruf liest
über Akteure hinweg, und diese Grenze zieht die spätere Route.

Dieselbe Regel gilt beim **Anfügen**: `actorUserId`, `organizationId` und
`targetId` fehlen, oder sie sind gültige Zeichenketten. Ein gesetztes
`undefined` — `actorUserId: session?.userId` nach einer gescheiterten
Sitzungssuche — wird abgewiesen, statt still als „kein Akteur" geschrieben zu
werden; sonst verlöre gerade die Spur einer Kontolöschung ihre Zuordnung. Auch
die Eingabe muss ein einfaches Objekt mit bekannten Feldern sein: Ein
unbekanntes (`actorId` statt `actorUserId`, etwa aus einem Spread, den
TypeScript nicht meldet) wird abgewiesen, statt still zu entfallen und dieselbe
Zuordnung zu kosten. Über „vorhanden" entscheidet auch hier die geprüfte
Schlüsselliste, nie ein geerbter Wert; eine fehlende Vorgangsbezeichnung heißt
„fehlt". Die Vorgangsbezeichnung wird genau einmal gelesen: Geprüft und
geschrieben wird derselbe Wert. Fehlt `metadata`, ist es `{}`; ist es gesetzt,
muss es ein **einfaches** Objekt sein — `metadata: diff ?? null` wird
abgewiesen, statt still als leere Tatsachen geschrieben zu werden, ebenso ein
nicht aufzählbarer oder Symbolschlüssel, den die Schwärzung nicht sähe, und ebenso
eine `Map` oder Klasseninstanz, die die Schwärzung auf `{}` reduzierte. Diese
Formregel gilt **rekursiv**: Auch verschachtelte Objekte und Objekte in Arrays
müssen einfache Objekte mit ausschließlich aufzählbaren Zeichenkettenschlüsseln
sein. `Date`, `Map`, Klasseninstanzen sowie unsichtbare oder Symbolschlüssel
werden dort fail-closed abgewiesen, statt als `{}` oder verkürzte Tatsachen in
der Auditspur zu landen. Zahlen müssen endlich sein; `NaN` und
`±Infinity` werden abgewiesen, bevor JSON sie zu `null` umdeuten kann.
Auch `-0` wird abgewiesen, weil JSON daraus `0` machen würde
(`Object.is(-0, 0)` ist falsch). Arrays müssen dichte Standard-Arrays ohne Löcher, Unterklassen oder zusätzliche
eigene Eigenschaften sein; sonst würden JSON und `Array.map` akzeptierte
Informationen verlieren. Weder Kennungsfelder noch Metadaten (Schlüssel wie Werte, auch verschachtelt) dürfen
Zeichen enthalten, die PostgreSQL nicht speichern kann; der Dienst meldet das
Feld selbst, statt die Datenbank mit Quellpfad scheitern und im
Transaktionspfad den fachlichen Vorgang ohne Begründung zurückrollen zu lassen.

Beim Lesen gespeicherter Zeilen fällt nicht nur eine unbekannte
Vorgangsbezeichnung auf, sondern auch Metadaten, die kein Objekt sind — beides
kann nur an der Anwendung vorbei entstehen.

Daneben gibt es `appendAuditEventMitZeitpunktFuerTests`, das ausdrücklich
benannte Anfügen mit gewähltem Zeitpunkt. Es existiert nur für die
Aufbewahrungsprüfungen und hat im Anwendungscode nichts zu suchen.

**Ausdrücklich nicht zugesichert: Manipulationssicherheit auf
Datenbankebene.** Es gibt keine eigene Datenbankrolle, kein `REVOKE`, keinen
Anfügeauslöser und keinen manipulationsgeschützten Speicher. Wer
Schreibrechte auf der Datenbank hat, kann Auditzeilen ändern oder löschen.
Wer „nur anfügbar" liest, muss „in der Anwendung" mitlesen.

**Abbildsemantik.** `actorUserId` und `organizationId` sind Kennungen ohne
Fremdschlüssel. Sie überdauern eine Kontolöschung beziehungsweise eine
künftige Organisationslöschung — genau dafür gibt es sie. Gespeichert wird
**nur** die Kennung: kein Name, keine Adresse, kein lesbares Etikett. Für
die belegten Zwecke (E04B ordnet Zeilen der angemeldeten Person zu, E04C und
E13B überdauern eine Löschung) genügt die Kennung; ein lesbares Etikett wäre
zusätzlicher Personenbezug ohne gezeigten Bedarf.

**Metadaten.** Ein Objekt mit knappen betrieblichen Tatsachen — etwa
`previousRole`, `newRole`, `reasonCode`, `source`. Ausdrücklich **kein**
Dokumentenspeicher, keine Anfrageinhalte, keine Lernendenantworten, keine
Profilabbilder, keine Geheimnisse. Vor dem Schreiben läuft eine feste,
**rekursive** Schwärzungsregel (`src/server/audit/redaction.ts`) über die
Felder `email`, `name`, `password`, `passwordHash`, `token`, `tokenHash`,
`csrfSecret`, `authorization`, `cookie`, `secret`, `apiKey`,
`submittedAnswer`, `solutionNotes` sowie die deutsche Schreibweise
`passwort` — vierzehn Namen, ohne Rücksicht auf Groß- und Kleinschreibung,
auch in verschachtelten Objekten und in Objekten innerhalb von Arrays.

**Verglichen wird der ganze Feldname, nicht ein Namensbestandteil.**
`userEmail`, `accessToken`, `emailAddress`, `user_email` und `api_key` werden
deshalb **nicht** geschwärzt. Das ist Absicht: Eine Teilstringsuche träfe auch
harmlose Namen — `name` steckt in `hostname`, `filename`, `courseName` — und
gäbe eine Sicherheit vor, die sie nicht hat. Wer einen Ereigniserzeuger
schreibt, kann sich also nicht darauf verlassen, dass eine ungünstig benannte
Kopie abgefangen wird. Der Wert wird durch `[entfernt]` ersetzt; der ursprüngliche Wert
wird weder zurückgegeben noch protokolliert noch in eine Fehlermeldung
aufgenommen. Die Regel ist die zweite Verteidigungslinie: `metadata: {
...requestBody }` bleibt falsch, auch wenn sie darin etwas schwärzt.

Sie ist bewusst **nicht** die Regel des Loggers. Der Logger schwärzt nur die
oberste Ebene, was für flache Logfelder genügt; Metadaten sind JSON und
dürfen verschachtelt sein.

**Aufbewahrung.** `AUDIT_RETENTION_DAYS` ist **Pflicht**, ohne Vorgabewert
und strikt größer als 0. Für Auditzeilen ist die altersbasierte Aufbewahrung
der **einzige** Löschweg; eine 0 hieße im Rahmen „abgeschaltet" und damit
„nie löschen" — eine Aufbewahrungsentscheidung, die niemand getroffen hätte.
Der Wert in `.env.example` ist ein technischer Beispielwert und **keine**
rechtliche Empfehlung. Die Regel läuft im Rahmen aus E04A mit, über
denselben Cron und denselben Lauf; ein zweiter Zeitplan entsteht nicht.

**Die Frist allein löscht noch nichts.** Sie ist notwendig, nicht
hinreichend: Der Rahmen löscht nur bei `RETENTION_MODE=execute`, und die
Vorgabe ist `dry-run`. Eine Bereitstellung, die den Modus nie umstellt,
zählt Auditzeilen dauerhaft nur — sie behält sie also, obwohl eine Frist
gesetzt ist. Das ist für eine unwiderrufliche Löschung die richtige Vorgabe,
aber wer die Frist für wirksam hält, ohne den Modus zu prüfen, irrt.

**Kein Ersatz für Logs.** Auditzeilen sind nicht der Logstrom und umgekehrt.
Es wird nichts automatisch aus dem Logger in `AuditEvent` gespiegelt: andere
Zwecke, andere Aufbewahrung.

## Gemeinsame Ratenbegrenzung (E03)

Der Zähler liegt in PostgreSQL, Tabelle `rate_limit_buckets`, eine Zeile je
Grenzenschlüssel. Kein Redis, kein zusätzlicher Dienst: Die Datenbank wird zur
Laufzeit ohnehin gebraucht.

**Was gespeichert wird.** Drei Spalten, mehr nicht: `keyHash`, `hits`,
`expiresAt`. Der Grenzenschlüssel selbst — er enthält je nach Grenze eine
IP-Adresse, eine E-Mail-Adresse oder eine Nutzerkennung — geht ausschließlich
als SHA-256-Digest hinein. **Es wird keine IP-Adresse und keine E-Mail-Adresse
im Klartext gespeichert**, und es gibt keinen Fremdschlüssel auf `User`.

Das ist ein **pseudonymisierter Nachschlageschlüssel, nicht Anonymisierung**:
Wer die Tabelle lesen kann und eine bestimmte Adresse vermutet, kann den
Digest nachrechnen und den Verdacht bestätigen. Der Digest ist ungeschlüsselt
(kein HMAC), weil der Zweck Datensparsamkeit beim Nachschlagen ist und nicht
Geheimhaltung gegenüber jemandem, der bereits Lesezugriff auf die Datenbank
hat; ein zusätzliches Geheimnis müsste verwaltet und gedreht werden, ohne an
dieser Lage etwas zu ändern.

**Wie lange.** `expiresAt` ist der jüngste GEZÄHLTE Versuch plus Fensterbreite
— der Zeitpunkt, ab dem die Zeile nichts mehr abweisen kann. Ein abgewiesener
Versuch wird nicht gezählt und verlängert die Aufbewahrung deshalb auch nicht.
Abgelaufene Zeilen werden tatsächlich entfernt, nicht nur als entfernbar
markiert: JEDE abgeschlossene Entscheidung entfernt bis zu zwei abgelaufene
Zeilen über den Index auf `expiresAt`. Längste Fensterbreite im System: eine
Stunde.

**Was damit beschränkt ist, und was nicht.** Drei Aussagen, die auseinander
gehalten gehören:

- **Je Zeile:** Eine Zeile trägt höchstens so viele Zeitpunkte, wie die Grenze
  dieses Schlüssels erlaubt — derzeit höchstens 240 (`submitAttempt`). Das ist
  eine Schranke JE SCHLÜSSEL, keine Schranke für die Tabelle.
- **Lebende Zeilen:** Eine Zeile je unterschiedlichem Schlüssel, der im
  laufenden Fenster vorkam. Wie viele das sind, hängt am tatsächlichen
  Verkehr; eine feste Obergrenze gibt es dafür nicht und kann es nicht geben.
- **Abgelaufene Zeilen:** Eine Entscheidung legt höchstens EINE neue Zeile an
  und räumt bis zu ZWEI abgelaufene weg. "Bis zu zwei" ist nicht dasselbe wie
  "zwei" — ob die Abfuhr die Zufuhr wirklich übersteigt, hängt daran, dass
  gleichzeitige Läufe nicht dieselben Zeilen greifen; siehe den Absatz zur
  Auswahl unten. Gemessen gilt es: zwanzig gleichzeitige Entscheidungen
  entfernen vierzig Zeilen. Bleibt der Verkehr ganz aus, bleiben Zeilen
  liegen — dann entstehen aber auch keine neuen.

Entscheidend ist, dass das Aufräumen an der einzelnen Entscheidung hängt und
nicht an einem prozesslokalen Zähler. Eine frühere Fassung räumte nur jede
hundertste Anfrage auf, gezählt im Arbeitsspeicher des Prozesses: Eine
Instanz, die vorher endete, räumte NIE auf, und auf einer Plattform mit
kurzlebigen Instanzen wuchs die Tabelle dadurch unbegrenzt — das
Abnahmekriterium "kein unbegrenztes Tabellenwachstum" war damit nicht
erfüllt. Nachgestellt vor der Änderung: drei Prozesse mit je 99 Entscheidungen
entfernten von zwanzig abgelaufenen Zeilen keine einzige. Seit der Umstellung
räumt bereits die ERSTE Anfrage eines frisch gestarteten Prozesses mit; ein
Integrationstest hält das fest und schlägt unter der alten Fassung fehl.

Weil nun jede Entscheidung aufräumt, treffen viele Läufe gleichzeitig auf
dieselben ältesten Zeilen. Ohne ZEILENSPERRE in der Auswahl bricht die Abfuhr
dabei ein: Einer löscht, die übrigen finden die Zeilen beim Wiederprüfen
verschwunden und löschen nichts. Gemessen gegen einen Rückstand von hundert
Zeilen, zwanzig gleichzeitige Entscheidungen, ideal wären vierzig — ohne
Sperrklausel wurden in drei Läufen 32, 10 und 12 Zeilen entfernt, bei zwanzig
neu angelegten. Die Zufuhr kann die Abfuhr damit übersteigen, und die
Abnahmebedingung war NICHT erfüllt.

Die Auswahl steht deshalb in einer `MATERIALIZED`-CTE mit
`FOR UPDATE SKIP LOCKED`. Was welcher Teil beiträgt, ist getrennt gemessen:

- **Die Sperrklausel** stellt die Abfuhr wieder her. Das leistet bereits ein
  einfaches `FOR UPDATE` (drei Läufe, je vierzig von vierzig). Eine frühere
  Fassung dieses Abschnitts schrieb diese Wirkung `SKIP LOCKED` zu — das war
  eine Fehlzuschreibung und ist hiermit richtiggestellt.
- **`SKIP LOCKED`** verhindert, dass ein Aufräumlauf hinter einer gerade
  gehaltenen Zeile wartet, statt zur nächsten freien zu greifen.
- **`MATERIALIZED`** pinnt die begrenzte Auswahl auf eine einmal
  materialisierte Menge, bevor das `DELETE` darauf zugreift, sodass die
  Deckelung nicht von einer möglichen Mehrfachauswertung der Unterabfrage
  abhängt. Die belastbaren Messungen der aktuellen Form sind: Bei fünf
  abgelaufenen Zeilen und `LIMIT 2` werden genau zwei entfernt; zwanzig
  gleichzeitige Entscheidungen entfernen vierzig Zeilen, fünfzig entfernen
  hundert. Ein Integrationstest hält fest, dass bei n gleichzeitigen
  Entscheidungen mindestens n abgelaufene Zeilen verschwinden. Eine frühere
  Behauptung, die nicht-materialisierte Form lösche reproduzierbar fünf von fünf
  Zeilen, wurde in unabhängigen Prüfungen nicht bestätigt und ist deshalb nicht
  mehr Teil der Begründung.

**Atomarität.** Prüfen und Zählen bilden eine Transaktion mit Zeilensperre
(`SELECT … FOR UPDATE`, davor ein `INSERT … ON CONFLICT DO NOTHING`, damit
auch der allererste Zugriff auf einen Schlüssel serialisiert ist). Zwei
gleichzeitige Anfragen auf denselben Schlüssel können nicht beide freie
Kapazität sehen. Nachgewiesen in `tests/integration/rate-limit.test.ts`, und
zwar über **zwei getrennte Serverprozesse** mit je eigenem Verbindungspool —
nicht über zwei Aufrufe in einem Prozess.

Ein Sonderfall ist eigens behandelt: Räumt ein Aufräumlauf die Zeile genau
zwischen Anlegen und Sperren weg, sperrt `FOR UPDATE` nichts mehr. Dann wird
neu angesetzt statt auf dem leeren Stand entschieden — sonst bliebe bei zwei
gleichzeitigen Anläufen ein Versuch ungezählt. Dieser Zweig ist nicht
verlässlich abgedeckt: Ein Test trifft ihn, aber nur je nach Lauf (siehe
docs/TESTING.md). Reicht der Neu-Ansatz nicht aus, wird abgewiesen, nie
durchgelassen.

**Verhalten bei nicht erreichbarer Datenbank: FAIL CLOSED.** Ist die Grenze
nicht prüfbar, wird abgewiesen (`RateLimitUnavailableError`), nicht
durchgelassen. Einheitlich für alle Grenzen. Für Anmeldung und Registrierung
ist das der Kern der Sache: Durchlassen hieße, bei einem Datenbankausfall
genau den Schutz abzuschalten, der Credential Stuffing begrenzt — der Ausfall
wäre damit das Zeitfenster für den Angriff. Für `submitAttempt`, `hintReveal`
und `labAttempt` gilt dieselbe Regel ohne Nachteil: Alle drei greifen
unmittelbar danach selbst auf die Datenbank zu und scheitern ohne sie ohnehin.
Der Datenbankfehler wird protokolliert (nur Fehlerart und Code, nie der
Schlüssel) und nicht still verschluckt. Geprüft mit einem echten Prozess gegen
eine unerreichbare Adresse.

Die Kehrseite, offen benannt: Sperren und Zeilensperre zusammen können einen
Ansturm verstärken. Viele gleichzeitige Anfragen auf DENSELBEN Schlüssel
werden serialisiert und belegen dabei Verbindungen aus dem Pool; laufen
Transaktionen in eine Zeitgrenze, werden sie abgewiesen — und das kann auch
Anfragen auf ganz andere Schlüssel treffen, die keine Verbindung mehr
bekommen. Das ist die bewusst gewählte Richtung (abweisen statt durchlassen),
aber es ist kein kostenloser Schutz.

**Zusatzaufwand je Anfrage.** Nachzurechnen mit:

```bash
DATABASE_URL=… npm run perf:rate-limit
```

300 Messungen je Füllstand nach 50 nicht gewerteten Aufwärmläufen.

Hier steht bewusst **ein datierter Bezugslauf** und keine Spanne. Zweimal
wurde versucht, die Streuung als Spanne zu fassen — erst über drei Läufe, dann
über sechs — und beide Male fiel eine unabhängige Nachmessung heraus, die
zweite sogar nach oben UND nach unten (p95 bei Füllstand 240: 5,07 ms in einer
Prüfung, 3,26 ms in einer anderen, gegen eine angegebene Spanne von 4,2–4,9
ms). Eine Spanne von einem Entwicklungsrechner behauptet eine Stabilität, die
diese Messung nicht hat. Deshalb: eine Momentaufnahme mit Datum, und wer eine
Zahl braucht, führt den Befehl selbst aus.

Bezugslauf vom 28.09.2026, PostgreSQL 14.21, Node 22.23.2, darwin/arm64,
Datenbank auf demselben Rechner (Loopback), 300 Messungen je Füllstand nach 50
nicht gewerteten Aufwärmläufen:

| Füllstand der Zeile                       | p50     | p95     | max     |
| ----------------------------------------- | ------- | ------- | ------- |
| 0 (neue Zeile)                            | 0,87 ms | 1,71 ms | 2,08 ms |
| 10 (ausgereizte Anmeldegrenze)            | 0,83 ms | 1,31 ms | 2,43 ms |
| 120 (`labAttempt`, `hintReveal`)          | 2,60 ms | 4,17 ms | 7,20 ms |
| 240 (`submitAttempt`, ungünstigster Fall) | 3,84 ms | 4,84 ms | 5,63 ms |

Diese Zahlen gelten für die Fassung, in der JEDE Entscheidung aufräumt. Das
Aufräumen liegt damit in der gemessenen Strecke — nicht mehr bei jeder
hundertsten Anfrage, sondern bei jeder. Die vorherigen Zahlen sind dadurch
hinfällig und stehen hier nicht mehr.

Was die `max`-Spalte zeigt, und warum hier bewusst KEINE Spanne steht: Einzelne
Messungen springen nach oben — 7,20 ms gegen einen Median von 2,60 ms im
selben Lauf, und in anderen Läufen deutlich weiter (beobachtet wurden schon
99 ms bei einem Median von 1,5 ms). Woran das im Einzelfall liegt, sagt die
Messung nicht; ein Entwicklungsrechner unter anderer Last ist eine
mögliche, aber nicht belegte Erklärung. Eine Ursache für einzelne Ausschläge
wird aus diesen Messwerten ausdrücklich nicht abgeleitet. Zweimal wurde hier versucht,
die Streuung als Spanne zu fassen, und beide Male fiel eine unabhängige
Nachmessung heraus; ein dritter Versuch, sie als Satz statt als Tabelle zu
schreiben ("über alle bisher beobachteten Läufe … zwischen X und Y"), wurde
ebenfalls binnen einer Prüfung widerlegt. Eine Spanne von diesem Rechner
behauptet eine Stabilität, die die Messung nicht hat. Deshalb steht hier eine
datierte Momentaufnahme, und wer eine Zahl braucht, führt den Befehl selbst
aus und bekommt seine eigene.

Das ist eine **Untergrenze und keine Produktionslatenz**: Netzstrecke und
Poolverhalten der Zielplattform kommen hinzu. Vorher lag der Zähler im
Arbeitsspeicher, sein Aufwand war gegenüber jedem Datenbankzugriff
vernachlässigbar — die gemessene Dauer IST deshalb der Zusatzaufwand.

**Rücknahme.** Das Schema ist additiv. Wird der Code zurückgenommen, darf die
Tabelle stehen bleiben; sie stört niemanden und enthält nach einer Stunde
nichts Wirksames mehr. Eine Down-Migration ist dafür nicht nötig, und es gibt
bewusst keinen Laufzeitschalter zurück auf den Speicherzähler: Ein zweiter,
dauerhaft mitgeführter Betriebsmodus wäre mehr Fläche als die Rücknahme wert,
und ein Zurücknehmen des Commits ist in diesem Repository der übliche Weg.

## Lernpfade-Wiederholungsquelle (LP-05B)

`GET /api/platform/review-source?limit=N` ist eine **schreibgeschützte**
Quelle für den Lernpfade-Hub (`/wiederholen`). AIPfad bleibt das System der
Wahrheit; geplant, abgeschlossen und umgeplant wird ausschließlich hier.
Architektur und Begründung: `docs/LEARNING-PLATFORM.md` (Repository-Wurzel),
Abschnitt 10.

- **Identität:** die Aufgabe (`sourceKind=exercise`, `sourceItemId=<exerciseId>`).
- **Umfang allein aus der Sitzung:** Die Route liest die angemeldete Person
  über `getCurrentUser()` aus der eigenen Sitzung. Eine `userId` aus der
  Anfrage gibt es nicht; jeder Abfrageparameter außer `limit` wird mit 400
  abgewiesen. Ohne Sitzung: 401. Kein Admin-Durchgriff.
- **Gelesen wird:** nur eigene, fällige (`dueAt <= jetzt`), nicht abgeschlossene (`completedAt = null`) `ReviewQueueItem`-Zeilen, deren Aufgabe über `veroeffentlichteAufgabe` — dasselbe Prädikat wie `/wiederholen` — über die ganze Inhaltskette veröffentlicht ist. Zurückgezogene Inhalte erscheinen nicht.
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

- **Gezählt wird:** mit denselben Prädikaten wie `/fortschritt` der App
  (`veroeffentlichteLektion`, `veroeffentlichteAufgabe`) veröffentlichte und
  eigene abgeschlossene Lektionen sowie fällige, offene Wiederholungen;
  Konzepte mit eigenem `ConceptMastery`-Beleg und davon „bereit" nach
  `meetsPrerequisite` (der Wert 0–100 verlässt die App nicht); der späteste
  Aufgabenversuch, Lab-Eintrag oder Lektionsabschluss. AIPfad kennt keine
  Projekte: `projects.kind = "unsupported"`, nie „0 von 0".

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

## Beobachtbarkeit (E06)

**Anfrage-Kennung.** `src/proxy.ts` vergibt jeder Anfrage eine neue Kennung:
16 Hexadezimalzeichen aus einer zufälligen UUID, ohne Bezug zur Person. Der
Server liest sie aus `x-request-id`, die Antwort trägt sie als
`X-Request-Id`, auch bei Umleitung und Abweisung. Was der Client unter
diesem Namen schickt, überschreibt der Proxy; sonst ließen sich Zeilen unter
einer fremden Kennung einschleusen. Wer einen Fehler meldet, kann die
Kennung nennen, und der Betrieb findet damit alle Zeilen dieser Anfrage.

**Jede Zeile trägt sie.** `LogFields.requestId` ist Pflicht, eine Zeile ohne
Kennung kompiliert nicht. Server Actions, Routen und Dienste lesen sie über
`anfrageKennung()` oder `anfrageKennungAus(request.headers)`
(`src/server/observability/`). Außerhalb einer Anfrage, etwa im Kindprozess
des Ratengrenzen-Tests, entsteht eine eigene. Die Anmeldung über das
gemeinsame Konto übernimmt sie ebenfalls (`neueAnfrageId(request.headers)`).

**Jede Server Action protokolliert.** `protokolliereAktion` schreibt genau
eine Zeile je Aufruf: `action_completed` mit `outcome` (`ok`, `rejected` bei
`ok: false`, `redirect` bei einer Weiterleitung von Next.js) oder
`action_failed` mit `errorType`. Darin stehen Aktionsname, Kennung und Dauer,
nichts weiter: keine Eingaben, keine Antworten, keine Konto-Kennung. Der
Fehler selbst geht unverändert weiter, an die Fehlerseite und an den
Fehlerbericht.

**Fehlerart statt Fehlertext.** `fehlerArt()` nennt den Namen, bei Datenbank-
und Systemfehlern dazu den Code (`PrismaClientKnownRequestError:P2002`,
`Error:ECONNREFUSED`). Name und Code zählen nur, wenn sie wie solche
aussehen. Meldungen von Datenbank und Bibliotheken kommen nie hinein; sie
können Eingaben, Adressen oder Verbindungsdaten enthalten.

**Bereitstellung.** Jede Zeile trägt `deployment` und `version`, die ersten
acht Zeichen von `RAILWAY_DEPLOYMENT_ID` und die ersten sieben von
`RAILWAY_GIT_COMMIT_SHA`. So bleibt eine Zeile nach einer Rücknahme ihrer
Auslieferung zuordenbar.

**Geprüft** in `tests/unit/beobachtbarkeit.test.ts`. Die Datei liest den
Quelltext und wird rot, wenn ein Aufruf von `logger.*` oder `protokoll.*`
ohne `requestId` steht, wenn eine exportierte Server Action nicht eingehüllt
ist oder wenn ein Serverpfad mit `console.*` am Logger vorbei schreibt.
Dazu kommen Laufzeittests für Kennung, Logger, Hülle und Proxy und
`e2e/beobachtbarkeit.spec.ts`.

**Grenzen.** Der Fehlerbericht (E6.3) trägt die Kennung noch nicht als
Merkmal. Railway führt in seinen HTTP-Protokollen eine eigene Kennung.
Seiten schreiben beim Rendern keine eigenen Zeilen; ihre Fehler meldet der
Fehlerbericht.

## Bekannte, akzeptierte Restrisiken dieser Ausbaustufe

- **`deepmerge-ts` (transitive Abhängigkeit von `prisma`/`@prisma/config`,
  Dev-Werkzeug):** `npm audit` meldet eine hohe Einstufung
  (Stack-Erschöpfung beim Zusammenführen rekursiver Objektgraphen,
  GHSA-ggr8-5vv4-36mx). Betroffen ist ausschließlich die Prisma-CLI
  (Migrations-/Codegenerierungs-Werkzeug), nicht der zur Laufzeit
  ausgelieferte `@prisma/client`. Ein Fix würde ein Downgrade auf
  Prisma 6.x erzwingen, was der bewussten Versionsübereinstimmung mit
  PythonPfad/SQLPfad (Prisma 7.9.1) widerspräche. `npm audit --omit=dev`
  meldet für die tatsächlich ausgelieferten Abhängigkeiten **keine**
  Funde.

- **Konto-Ereignisse kommen höchstens einmal an (E05B).** ZITADEL stellt
  jedes Ereignis einmal zu und wiederholt nicht, auch nicht nach einem Fehler
  (`internal/execution/worker.go` in v4.20.5: abgebrochen statt
  wiederholt). Ist eine App in dem Moment nicht erreichbar, bleiben ihre
  Sitzungen bis zum Ablauf (7 Tage Leerlauf, höchstens 30 Tage) bestehen,
  im Hub höchstens 30 Tage ab der Anmeldung. Verpasste Löschungen holt der Hub
  selbst nach, samt Ende der Sitzungen; Passworttausch, Sperre und
  Deaktivierung nicht.
  - Je Ziel 2 s Zeitlimit, damit alle vier Ziele (drei Apps und Hub) in die
    10 s einer Ausführung passen.
  - Ein Fehler bei einer App hält die übrigen nicht auf.
  - ZITADEL protokolliert `error calling target`, die App
    `Konto-Ereignis nicht verarbeitet`.
    Die App meldet das auch an Sentry (`KontoEreignis`).
  - Abhilfe im Einzelfall: das Konto in der Konsole sperren und wieder
    entsperren. Das schickt `user.locked` erneut. Nach einer Löschung hilft
    das nicht, weil es das Konto nicht mehr gibt; dann holt der Abgleich des
    Hubs die Löschung nach, sobald er ausgerollt ist (ENTERPRISE-ROADMAP, E05B,
    Schritt 2). Von Hand geht es nach R7 in `docs/betrieb/RUNBOOKS.md`.
  - Der Hub (www.lernpfade.net) ist nicht angebunden; seine Sitzung liegt
    ohne Datenbank im Cookie.

Ein Eintrag stand hier und ist mit E03 erledigt: Die Ratenbegrenzung lag im
Prozessspeicher und war bei horizontaler Skalierung wirkungslos. Sie liegt
jetzt in PostgreSQL und wird instanzübergreifend durchgesetzt (siehe oben).

## Sicherheitsprüfung zu PR #29

### Durchgeführte Prüfungen

Der dedizierte `claude-security`-Workflow **konnte nicht ausgeführt
werden**: Die dafür nötige Workflow-Fähigkeit von Claude Code stand in der
Sitzung nicht zur Verfügung. Das ist ausdrücklich **kein** bestandener
Sicherheitstest und darf nicht als solcher dargestellt werden.

> dedicated claude-security workflow could not execute because the required
> Claude Code workflow capability was unavailable in this session.

Ersatzweise wurden zwei unabhängige, getrennt aufgesetzte Prüfungen über
`aipfad/` und `.github/workflows/aipfad-ci.yml` durchgeführt:

1. **Auth, Authorisierung, Missbrauch, Datenschutz** — 0 kritisch, 0 hoch.
2. **Web, Daten, Lieferkette** — 0 kritisch, 0 hoch.

Ausdrücklich gegengeprüft und ohne Fund: kein IDOR über `LessonProgress`,
`Attempt`, `HintReveal`, `LabAttempt`, `ConceptMastery`, `ReviewQueueItem`
(jede Abfrage ist auf die Sitzungs-`userId` bezogen); kein Mass Assignment;
unveröffentlichte Inhalte sind auf keinem Pfad erreichbar; `toPublicPayload()`
entfernt die Lösungsdaten aller zehn Interaktionsformen (`payload.kind`,
nicht zu verwechseln mit der didaktischen Achse `ExerciseType`); Hinweistexte
verlassen die öffentliche Aufgabe nicht; genau ein `dangerouslySetInnerHTML`
mit einer Konstanten; kein Open Redirect; scrypt mit OWASP-Parametern und
`timingSafeEqual`; Sitzungstoken nur als SHA-256-Hash gespeichert; Lockfile
vollständig integritätsgesichert.

### Einstufung der mittleren Funde

| Fund                                                                                       | Einstufung                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ratengrenzen über ein client-gesetztes `x-forwarded-for` umgehbar                          | **BEHOBEN** — zuerst `x-real-ip` vom Railway-Edge, sonst der rechte Eintrag der Kette (`server/security/client-ip.ts`).                                                                                                                                                                                   |
| Anmeldegrenze nur je (IP, E-Mail), ein Konto über viele Herkünften beliebig oft angreifbar | **BEHOBEN** — zusätzliche kontobezogene Grenze ohne IP-Anteil.                                                                                                                                                                                                                                            |
| Rechenaufwand von scrypt vor der Authentifizierung als Verstärkungsfläche                  | **BEHOBEN** — die Grenzen greifen davor, auf der Zielplattform setzt der Edge die Herkunft selbst (nach dem Ausrollen von außen zu prüfen), und seit E03 zählt der gemeinsame Zähler über alle Instanzen hinweg. Damit ist der Aufwand je Herkunft und Konto tatsächlich gedeckelt, nicht nur je Instanz. |
| Ratenbegrenzung im Prozessspeicher, hält nicht über Instanzen                              | **BEHOBEN** (E03) — der Zähler liegt in PostgreSQL (`rate_limit_buckets`), Prüfen und Zählen bilden eine Transaktion mit Zeilensperre. Nachgewiesen über zwei getrennte Serverprozesse in `tests/integration/rate-limit.test.ts`.                                                                         |
| `script-src` erlaubt `'unsafe-inline'`                                                     | **BEHOBEN** (E05D) — Skripte laufen nur mit dem Nonce der Anfrage; das Themen-Skript trägt ihn, `unsafe-inline` ist aus `script-src` entfernt. Belegt in `tests/unit/csp.test.ts` und `e2e/csp.spec.ts`.                                                                                                  |

Es bleibt kein mittlerer Fund ohne Einstufung.

Die niedrigen Funde sind dokumentiert und angenommen: unter anderem die
Existenzauskunft bei der Registrierung, die auf Haupt-Versionen statt auf
Commit-Hashes gepinnten GitHub-Actions (der Lauf trägt keine Geheimnisse),
`legacy-peer-deps`, das vorbereitete, aber nicht angebundene
Double-Submit-Verfahren und die ebenfalls nicht angebundene
Aufbewahrungsfrist — beide sind oben als solche gekennzeichnet.

## Git-Simulatoren (Ausbaustufe 2)

Die drei Git-Simulatoren unter `src/domain/git/` sind **reine Funktionen über
einem übergebenen Zustand**. Sie führen kein echtes Git aus, öffnen keine
Shell, greifen auf kein Dateisystem zu und sprechen kein Netz an. Ein
eingegebener Befehl wird zerlegt und mit einer festen Liste umgesetzter
Unterbefehle verglichen; alles andere wird abgelehnt. Damit gibt es keine
Command Injection, weil es keinen Interpreter gibt, in den etwas
hineingereicht werden könnte.

Nicht umgesetzte Schalter werden ausdrücklich abgelehnt statt übergangen
(`src/domain/git/schalter.ts`). Das ist zunächst eine didaktische
Entscheidung — ein still anderes Ergebnis lehrt etwas Falsches —, hat aber
denselben Effekt wie eine Erlaubnisliste: Was nicht ausdrücklich vorgesehen
ist, passiert nicht.

Es werden **keine GitHub-Zugangsdaten** verarbeitet, gespeichert oder
abgefragt. Das GitHub-Kapitel erklärt den Ablauf; es verbindet sich mit
keinem realen Repository, und es gibt keinen Schreibpfad nach außen.

Mechanisch über den gesamten Stage-2-Code geprüft und ohne Fund: kein
`child_process`, kein `exec`/`spawn`, kein Dateisystemzugriff, kein
`eval`/`new Function`, kein Netzwerkaufruf, kein `dangerouslySetInnerHTML`,
keine neue Abhängigkeit.

### Bewusst geänderte Grenze: Registrierungen je IP-Adresse

`registerPerIp` wurde von 15 auf 60 Anmeldungen je Stunde angehoben. Hinter
einer öffentlichen IP-Adresse steckt oft ein ganzes Netz — eine Schulklasse,
ein Büro, ein Café. Bei fünfzehn Anmeldungen je Stunde hätte der erste
Kurstag reguläre Nutzung blockiert, und ein fälschlich ausgesperrter Kurs
ist hier der größere Schaden. Gegen massenhafte Kontoerstellung bleibt die
Grenze wirksam; die Begrenzung je Konto und je Anmeldeversuch ist
unverändert.

## Bei Verdacht auf eine Sicherheitslücke

Kein öffentliches Formular in dieser Ausbaustufe. Bitte über die im
Haupt-Repository hinterlegten Kontaktwege melden.
