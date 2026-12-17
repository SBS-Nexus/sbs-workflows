# konto – Identitätsdienst der Lernpfade

Ein Konto für alle Pfade (Roadmap E4). Bauplan und Begründungen:
`docs/E4-1-BAUPLAN.md`, Gesamtplan: `docs/E4-KONTO-PLAN.md`.

## Dienste (Railway, Projekt `sbs-lernpfade-staging`)

| Dienst        | Quelle                                             | Erreichbar                                           |
| ------------- | -------------------------------------------------- | ---------------------------------------------------- |
| `konto-proxy` | `konto/proxy/` (Caddy, Dockerfile)                 | öffentlich: `konto.lernpfade.net`                    |
| `konto`       | `ghcr.io/zitadel/zitadel:v4.20.5` (Digest)         | privat, Port 8080 (h2c)                              |
| `konto-login` | `konto/login/` (ZITADEL Login v4.20.5 mit Patches) | privat, Port 3000                                    |
| `konto-mail`  | `konto/mail/` (Node 22, ohne Abhängigkeiten)       | öffentlich (Railway-Adresse), nur signierte Anfragen |
| `konto-db`    | `ghcr.io/railwayapp-templates/postgres-ssl:17`     | privat, Laufwerk mit Sicherung                       |

## Geheimnisse

| Variable                        | Dienst        | Herkunft                                                                     |
| ------------------------------- | ------------- | ---------------------------------------------------------------------------- |
| `ZITADEL_MASTERKEY`             | `konto`       | lokal erzeugt; Kopie im Passwortmanager (ohne ihn ist die Datenbank wertlos) |
| `ZITADEL_SESSION_COOKIE_SECRET` | `konto-login` | lokal erzeugt                                                                |
| `ZITADEL_SERVICE_USER_TOKEN`    | `konto-login` | `einrichten.mjs` (Token von `login-client`)                                  |
| `ZITADEL_SIGNING_KEY`           | `konto-mail`  | `einrichten.mjs` (Signaturschlüssel des Mailanbieters)                       |
| `SCW_SECRET_KEY`                | `konto-mail`  | trägt die Inhaberin selbst ein (Scaleway-IAM-Anwendung, nur Mailversand)     |
| `AUTH_CLIENT_SECRET`            | `aipfad`      | `einrichten.mjs --anwendungen` (Anwendung „AIPfad“ im Projekt „Lernpfade“)   |
| `AUTH_STATE_SECRET`             | `aipfad`      | lokal erzeugt (signiert den Anmeldezustand, E4.2)                            |
| `AUTH_EREIGNIS_SCHLUESSEL`      | jede App, Hub | `einrichten.mjs --ereignisse` (`<app>-ereignis.json`, `hub-ereignis.json`)   |

Geheimnisse gehen nur als Datei an Railway (`railway api … --variables @datei`)
und nie durch Protokolle oder die Kommandozeile.

Bei den Apps und beim Hub die Variablen immer mit `skipDeploys: true` setzen
und danach den freigegebenen Stand ausrollen:
`serviceInstanceDeployV2(serviceId, environmentId, commitSha)`. Ohne
`skipDeploys` baut Railway neu, und zwar vom Standardzweig `main` des
Repositorys, nicht vom zuletzt ausgerollten Stand. So geschehen am
08.12.2026: PythonPfad lief rund zehn Minuten auf dem Stand vom 23.11.2026,
bis er wieder auf `0c040da` stand. Außer einer eigenen Gesundheitsprüfung kam
keine Anfrage an. AIPfad und SQLPfad scheiterten beim Start und gingen nicht
live. `konto` läuft aus einem festen Abbild und ist davon nicht betroffen.

## Einrichtung und spätere Änderungen

Für jede Einrichtung gibt es einen befristeten System-Nutzer:

1. Lokal ein Schlüsselpaar erzeugen (RSA 2048). Den öffentlichen Schlüssel als
   `ZITADEL_SYSTEMAPIUSERS` beim Dienst `konto` setzen, zum Beispiel
   `{"einrichtung":{"KeyData":"<Base64 des PEM>","Memberships":[{"MemberType":"System","Roles":["SYSTEM_OWNER","IAM_OWNER","ORG_OWNER"]}]}}`,
   dann `konto` neu starten.
2. `node konto/einrichtung/einrichten.mjs --basis https://konto.lernpfade.net --schluessel <pem> --mail-endpunkt https://<konto-mail>/ --ausgabe <ordner>`
   - `--nur-pruefen` testet nur den Zugang.
   - `--login-token-erneuern` erzeugt einen neuen Token für die Anmelde-App.
   - `--mail-neu` legt den Mailanbieter neu an und erneuert damit den
     Signaturschlüssel.
   - `--anwendungen` richtet das Projekt „Lernpfade“ mit den Anwendungen aus
     `einrichtung/anwendungen.mjs` ein und schaltet die Rückkanal-Abmeldung
     ein. Zugangsdaten entstehen nur beim Anlegen oder mit
     `--secret-erneuern <schluessel>`. `--anwendung-basis aipfad=<adresse>`
     richtet eine Anwendung auf eine andere Adresse aus (CI-Strecke).
     Dazu legt es das Maschinenkonto `lernpfade-plattform` an und gibt ihm
     genau die Rolle `ORG_OWNER_VIEWER` in der Standard-Organisation. Der Hub
     schlägt damit nach, ob es die Konten aus Mitgliedschaften und Apps noch
     gibt (`lernpfade/src/server/konto/konto-abgleich.ts`, `app-abgleich.ts`).
     Das Maschinenkonto kann damit alle Konten lesen, aber nichts ändern. Ein
     neues Secret nur beim Anlegen oder mit `--plattform-secret-erneuern`.
   - `--ereignisse` (E05B) legt je App und für den Hub ein Ziel
     `lernpfade-ereignisse-<app>` an (Webhook auf `/auth/konto-ereignis`,
     JSON, signiert, 2 s, damit alle vier in die 10 s einer Ausführung
     passen) und schickt Passworttausch, Sperre, Deaktivierung und Löschung
     dorthin. Der Hub vermerkt die Person statt Sitzungszeilen zu löschen
     (`lernpfade/src/server/konto/sperrliste.ts`). Der
     Signaturschlüssel entsteht nur beim Anlegen oder mit
     `--ereignis-schluessel-erneuern <app>` und landet in
     `<app>-ereignis.json` als `AUTH_EREIGNIS_SCHLUESSEL`. Erneuern gilt
     sofort: Bis die App den neuen Schlüssel hat, lehnt sie Ereignisse ab
     (401), und ZITADEL wiederholt nicht.
3. Die JSON-Dateien aus `<ordner>` als Variablen an die genannten Dienste
   übergeben, danach löschen.
4. `ZITADEL_SYSTEMAPIUSERS` wieder entfernen, `konto` neu starten, den privaten
   Schlüssel löschen.

Das Skript ist wiederholbar: Was schon so eingestellt ist, meldet es als „schon so“.

## Einstellungen der Anmelde-App

- `EMAIL_VERIFICATION=true` bei `konto-login` und `konto-login-probe`: Wer
  seine Adresse noch nicht bestätigt hat, kommt vor dem Abschluss der
  Anmeldung auf die Bestätigungsseite. Die Apps verbinden ohnehin nur
  bestätigte Adressen (E4.2); so bleibt niemand auf halbem Weg hängen.

## Prüfung gegen einen echten ZITADEL

`konto/pruefung/e2e/` startet ZITADEL in derselben Version mit der eigenen
Anmelde-App per Docker Compose. `starte.sh` richtet die Instanz mit
`einrichten.mjs` ein und legt mit `pruefung/testkonten.mjs` Testkonten an;
Letzteres läuft nur gegen localhost. Die Strecke in der CI ist
`.github/workflows/konto-e2e.yml`, die Anleitung für lokal steht in
`aipfad/docs/TESTING.md`.

## Übernahme der App-Konten (E4.3)

`konto/uebernahme/uebernahme.mjs` übernimmt die Konten aus den App-Datenbanken
ins gemeinsame Konto. Plan: `docs/E4-4-BAUPLAN.md`, Abschnitt 4.

- Mit `--modus probe` zählt und prüft es nur; erst `--modus einfuhr`
  schreibt.
- Quellen: `--quelle <app>=<postgres-url>` oder `UEBERNAHME_DB_<APP>`.
- Übernommen werden Adresse, Name und scrypt-Hash, umgeschrieben ins Format
  von ZITADEL. Die Adresse bleibt unbestätigt, und es geht keine Mail hinaus.
- Die Ausgabe enthält nur Zahlen. Vorhandene Adressen werden übersprungen.
- Geprobt wird mit `konto/pruefung/uebernahme-pruefung.mjs` gegen
  `konto/pruefung/e2e` (`KONTO_E2E_UMFANG=zitadel starte.sh`).
- Auf Railway läuft es als befristeter Dienst `konto-uebernahme`
  (`rootDirectory` `/konto`, `dockerfilePath` `uebernahme/Dockerfile`,
  Neustart `NEVER`). Er bekommt:
  - `UEBERNAHME_DB_AIPFAD`, `…_PYTHONPFAD`, `…_SQLPFAD` als Referenzen auf
    `DATABASE_URL` der App-Datenbanken (privates Netz),
  - `UEBERNAHME_BASIS`, `UEBERNAHME_MODUS`,
  - `UEBERNAHME_SCHLUESSEL` (der private Schlüssel des befristeten
    System-Nutzers).
- Nach dem Lauf werden der Dienst gelöscht, der System-Nutzer entfernt und
  der Schlüssel gelöscht. Der Bericht steht nur im Protokoll des Dienstes,
  als Zahlen.

## Schwärzung gelöschter Konten

`konto/schwaerzung/schwaerzen.mjs` entfernt Namen, Adressen, Passwort-Hashes und
Geräteangaben von Personen, die seit mindestens 14 Tagen gelöscht sind, aus dem
Ereignisspeicher von ZITADEL. Wer das wann ausführt, steht in
`docs/betrieb/RUNBOOKS.md`, R8.

- Ohne Angabe zählt es nur (`SCHWAERZUNG_MODUS=probe`). Zum Schreiben braucht es
  `schwaerzen` und die Zahl der Personen aus der Probe (`SCHWAERZUNG_ERWARTET`).
- `regeln.mjs` legt für jede Angabe jeder Ereignisart fest, ob sie bleibt,
  ersetzt oder entfernt wird. Was dort nicht steht, hält das Werkzeug an. Die
  Regeln gelten für ZITADEL v4.20.5; vor jedem Update sind sie zu prüfen.
- Es ändert nur `payload`, nie Zeilen, Ereignisarten, Reihenfolge oder
  Zeitpunkte. So kann ZITADEL seine Tabellen weiter aus den Ereignissen aufbauen.
- Der Datenbankzugang muss Superuser sein (bei Railway ist er es), weil auch die
  Spaltenstatistik von Postgres Werte enthält.
- Geprobt wird mit `konto/pruefung/schwaerzung-pruefung.mjs` gegen
  `konto/pruefung/e2e`, Job „Schwärzung gelöschter Konten“ in `konto-e2e.yml`.

Mit `SCHWAERZUNG_UMFANG=bestand` gilt dasselbe Werkzeug den Konten, die es weiter
gibt: Es entfernt ersetzte Passwort-Hashes, Geräteangaben beendeter Sitzungen und
Adressen aus Anmeldungen, die nie zustande kamen. `fristen.mjs` legt fest, ab wann,
`bestand.mjs` liest und schreibt. Statt der Personen zählt die Probe Ereignisse und
nennt einen Stichtag; der Ernstlauf braucht beides (`SCHWAERZUNG_STICHTAG`).

## Fristen

- **Bestehende Konten:** einmal im Monat abgelaufene Angaben entfernen: ersetzte
  Passwort-Hashes nach 7 Tagen, Geräteangaben beendeter Sitzungen nach 30, nie
  zustande gekommene Anmeldungen nach 7 (`docs/betrieb/RUNBOOKS.md`, R8).
- **Gelöschte Konten:** ab dem 15. Tag nach der Löschung schwärzen, spätestens am 21. (`docs/betrieb/RUNBOOKS.md`, R8).
- **Token der Anmelde-App:** läuft zwei Jahre nach der Einrichtung ab (Datum
  gibt das Skript aus). Rechtzeitig mit `--login-token-erneuern` ersetzen, den
  alten danach in der Konsole beim Nutzer `login-client` löschen. Läuft er ab,
  kann sich niemand mehr anmelden.

## Sicherung und Rücknahme

- Sicherungen des Laufwerks von `konto-db` gibt es bei Railway erst im
  Pro-Tarif. Der Wechsel ist für den 17.12.2026 geplant, danach täglich,
  wöchentlich und monatlich. Eine Wiederherstellung braucht zusätzlich den
  Masterkey.
- Seit E4.2 kann AIPfad über den Dienst anmelden. Zurücknehmen heißt dort
  zuerst `FEATURE_ZENTRALE_ANMELDUNG=aus`: Die eigenen Formulare gelten dann
  wieder. Konten, die nur über das gemeinsame Konto entstanden sind, haben
  kein eigenes Passwort; sie können sich erst wieder anmelden, wenn der Schalter zurück auf `an` steht.
