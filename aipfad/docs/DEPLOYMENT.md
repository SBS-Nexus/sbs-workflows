# Deployment

## Status dieser Ausbaustufe

**Staging läuft auf Railway seit dem 18.11.2026**, unter
`https://aipfad-staging.up.railway.app`. Das ist kein Produktivbetrieb: Es
gibt keine eigene Domain, keine Sicherungen und noch keine echten Konten.
Zielplattform ist Railway, wie für den Lernpfade-Hub. Bis zum 18.11.2026 war
Vercel vorgesehen; `vercel.json` ist seitdem entfernt. `aipfad/` bleibt ein
eigenständiges Deployment-Ziel, mit eigener Datenbank und eigener
Konfiguration, unabhängig von PythonPfad und SQLPfad.

Reihenfolge, Gates, Ergebnisse und offene Entscheidungen stehen im Umzugsplan
`docs/RAILWAY-UMZUG-FACHAPPS.md` im Wurzelverzeichnis des Repositories.

## Lokale Einrichtung

```bash
cp .env.example .env        # DEPLOYMENT_ID lokal z. B. auf `lokal` lassen
docker compose up -d        # Postgres auf Port 5433 (nicht 5432 – Kollision mit pythonpfad vermeiden)
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

## Produktions-Build

```bash
npm run build
npm run start
```

`npm run verify` führt Typprüfung, Lint, Inhaltsvalidierung, Unit-Tests und Build in Folge aus
und ist das lokale Äquivalent des CI-Gates. Beim Start einer Node.js-Serverinstanz
führt `src/instrumentation.ts` den Konfigurationsvertrag aus, bevor Next.js
Anfragen annimmt.

## Umgebungsvariablen

Siehe `.env.example`. Notwendig: `DATABASE_URL`, `DEPLOYMENT_ID`, seit
E04A `CRON_SECRET` und seit E07 `AUDIT_RETENTION_DAYS`. `APP_URL` hat lokal
den Standard `http://localhost:3000`; in Produktion muss sie auf die echte
HTTPS-Adresse gesetzt werden. Optional: `ATTEMPT_RETENTION_DAYS`,
`RETENTION_MODE` (Vorgabe `dry-run`), `FEATURE_KONTO_LOESCHEN` (Vorgabe
`aus`, siehe unten), `SEED_DEMO_USERS`.

`AUDIT_RETENTION_DAYS` ist Pflicht, ohne Vorgabewert und **größer als 0**.
Der Grund liegt in der Datenart: Für `AuditEvent` ist die altersbasierte
Aufbewahrung der einzige Löschweg — es gibt keinen fachlichen Pfad, der eine
Auditzeile entfernt. Ein stiller Vorgabewert oder eine 0 (im Rahmen:
„abgeschaltet") hieße deshalb, Auditzeilen für immer zu behalten; das wäre
eine Aufbewahrungsentscheidung, die niemand getroffen hat. Deshalb bricht
der Start ab, statt etwas anzunehmen.

Welche Frist richtig ist, entscheidet die Bereitstellung. `.env.example`
zeigt `365` als **technischen Beispielwert**; das ist ausdrücklich keine
rechtliche Empfehlung, und dieses Dokument trifft keine rechtliche
Einordnung. Wie `ATTEMPT_RETENTION_DAYS` unterliegt die Variable dem
Bereitstellungszyklus: Eine Änderung wirkt erst in einer neuen
Bereitstellung.

`CRON_SECRET` ist Pflicht, weil die Anwendung seit E04A einen Zeitplan hat,
der eine Route mit Löschwirkung aufruft. Ohne Geheimnis wäre entweder die
Route offen oder der Zeitplan wirkungslos — beides still. Mindestens 16
Zeichen; einen Wert erzeugt etwa `openssl rand -base64 32`. `.env.example`
enthält nur einen Platzhalter.

`AUTH_SECRET` gehört nicht mehr zum Vertrag: AIPfad verwendet opake,
kryptografisch zufällige Sitzungstoken und speichert davon nur SHA-256-Hashes;
die frühere Variable wurde von keiner Codezeile verbraucht. Ein nicht
verwendetes Secret als Pflichtvariable vorzutäuschen wäre kein zusätzlicher
Schutz.

## Health/Readiness

- `/api/health` – liegt der Prozess überhaupt (kein Datenbankzugriff). Das
  ist der Healthcheck von Railway beim Ausrollen.
- `/api/ready` – prüft zusätzlich die Datenbankverbindung. Kein „200 OK,
  obwohl die Datenbank nicht erreichbar ist".

## Betrieb auf Railway

Im Railway-Projekt kommen drei Services dazu:

| Service            | Quelle                                                | Aufgabe                                  |
| ------------------ | ----------------------------------------------------- | ---------------------------------------- |
| `aipfad-db`        | Railway PostgreSQL, EU-Region                         | Datenbank, nur über das private Netz     |
| `aipfad`           | dieses Repository, Root Directory `/aipfad`, Railpack | die Anwendung                            |
| `aipfad-retention` | Image `curlimages/curl`, feste Version samt Digest    | ruft den Aufbewahrungslauf auf und endet |

Einstellungen des Service `aipfad`:

| Einstellung      | Wert                                           |
| ---------------- | ---------------------------------------------- |
| Build Command    | leer lassen (Vorgabe `npm run build`)          |
| Pre-Deploy       | `sh -c "npm run db:deploy && npm run db:seed"` |
| Start Command    | `npm run start -- --hostname 0.0.0.0`          |
| Healthcheck Path | `/api/health`                                  |
| Branch-Trigger   | keiner; ausgerollt wird gezielt ein Commit     |

Variablen: `DATABASE_URL` als Referenz `${{aipfad-db.DATABASE_URL}}`,
`APP_URL`, `CRON_SECRET` (neu erzeugt), `RETENTION_MODE=dry-run` und
`DEPLOYMENT_ID`.

`DEPLOYMENT_ID` ist der volle Hash des ausgerollten Commits, als fester Wert.
Er wird **vor jedem Ausrollen** auf den neuen Commit gesetzt (mit
`skipDeploys`, dann gezielt diesen Commit ausrollen). Die Referenz
`${{RAILWAY_GIT_COMMIT_SHA}}` funktioniert hier nicht: Beim gezielten
Ausrollen ohne Branch-Trigger löst Railway sie leer auf. Die erste
Bereitstellung am 18.11.2026 brach deshalb beim Start mit
„DEPLOYMENT_ID fehlt" ab – der Konfigurationsvertrag hat damit genau getan,
wofür er da ist.

Das Pre-Deploy läuft zwischen Build und Start, im privaten Netz. Scheitert es,
wird nicht ausgerollt, und die bisherige Bereitstellung läuft weiter.
`RAILPACK_PRUNE_DEPS` bleibt ungesetzt, weil `prisma` und `tsx` in den
`devDependencies` stehen und dort gebraucht werden.

Ausgerollt und zurückgenommen wird wie beim Hub: gezielt einen Commit per
„Deploy" oder `railway api 'mutation { serviceInstanceDeployV2(…) }'`, zurück
mit dem vorigen Commit. Eingespielte Migrationen bleiben dabei eingespielt.

## Aufbewahrung in Betrieb nehmen (E04A)

Der geplante Lauf löscht Daten unwiderruflich. Deshalb diese Reihenfolge, und
nicht die kürzere.

**Stand 18.11.2026:** Schritte 1 bis 4 sind erledigt. Der erste, von Hand
ausgelöste Lauf meldete `dry-run`, Status `success`, 0 Kandidaten bei 365 Tagen
Frist. Das passt zur frischen Datenbank. Schritt 5 verlangt mehrere
planmäßige Läufe; `RETENTION_MODE` bleibt bis dahin `dry-run`.

1. `CRON_SECRET` im Service `aipfad` setzen — eigener, zufälliger Wert,
   mindestens 16 Zeichen, nicht der Platzhalter aus `.env.example` — und
   `AUDIT_RETENTION_DAYS` auf die für diese Bereitstellung festgelegte positive
   Frist setzen. Die Variable ist seit E07 Pflicht: Ohne sie startet die
   Anwendung nicht, und `0` ist für Auditzeilen ungültig. Sie muss deshalb
   gesetzt sein, **bevor** ein Stand mit E07 ausgerollt wird.
2. `RETENTION_MODE=dry-run` setzen.
3. Bereitstellen.
4. Den Cron-Service `aipfad-retention` anlegen (unten) und den ersten Lauf
   einmal von Hand auslösen. Das Protokoll von `aipfad` ansehen
   (`retention_run_completed`).
5. Die gemeldeten Kandidatenzahlen prüfen: Passen sie zur Erwartung? Eine
   unerwartet hohe Zahl ist der Grund, warum dieser Schritt vor dem nächsten
   steht. Mehrere planmäßige Läufe abwarten.
6. Erst dann `RETENTION_MODE=execute` setzen — ausdrücklich, nicht nebenbei.
   In diesem Modus löscht derselbe Lauf sowohl abgelaufene `Attempt`- als
   auch abgelaufene `AuditEvent`-Zeilen nach ihren jeweiligen Fristen;
   diese Löschungen sind unwiderruflich.
7. Railway rollt nach dem Speichern neu aus. Das ist nötig: `getEnv()` hält das
   geprüfte Ergebnis je Prozess fest, sodass eine laufende Instanz ihren alten
   Modus behalten würde.
8. Den nächsten Lauf prüfen: Status `success`, Löschzahlen plausibel.
9. Weiter beobachten. Ein Lauf mit `partial-failure` oder `failed` antwortet
   mit 500; der Cron-Service endet dann mit einem Fehler, und Railway zeigt
   den Lauf als fehlgeschlagen. 500 kommt auch, wenn derselbe Aufruf die
   gelöschten Konten nicht zählen konnte (E05B); im Log steht dann
   `Gelöschte Konten nicht gezählt`.

**Wenn die Sicherheitsbremse anhält.** Meldet ein Ernstlauf
`RetentionLimitExceededError`, hat er bei dieser Regel nichts gelöscht.

1. Zuerst die Frist prüfen (`retentionDays` im Bericht). Ist sie falsch, die
   Variable korrigieren; mehr ist nicht nötig.
2. Ist die Menge gewollt, `RETENTION_CONFIRM=REGEL:TAGE:HÖCHSTZAHL` setzen, mit
   `ruleId`, `retentionDays` und etwas mehr als `candidateCount` aus dem
   Bericht, zum Beispiel `ATTEMPT_RETENTION:365:1200`.
3. Nach dem nächsten erfolgreichen Lauf `RETENTION_CONFIRM` wieder leeren.

**Zeitplan.** Der Service `aipfad-retention` hat den Cron Schedule
`0 3 * * *`. Railway rechnet in **UTC**, und die Minute ist nicht zugesichert.
Läuft der vorige Lauf noch, überspringt Railway den neuen. Variablen:

- `CRON_SECRET=${{aipfad.CRON_SECRET}}`
- `RETENTION_URL=https://${{aipfad.RAILWAY_PUBLIC_DOMAIN}}/api/cron/retention`
  (mit eigener Domain deren Adresse)

Start Command:

```sh
sh -c 'exec curl --fail-with-body -sS --max-time 300 --retry 3 --retry-delay 20 --retry-connrefused -H "Authorization: Bearer $CRON_SECRET" "$RETENTION_URL"'
```

Der Aufruf geht über die öffentliche Adresse: Sie weckt einen schlafenden
Service zuverlässig, und das Geheimnis reist per TLS. Der erste Aufruf nach
einer Pause kann mit 502 antworten, während AIPfad startet. `--retry`
wiederholt dann. Das ist erlaubt, weil der Lauf mehrfach ausführbar ist.
Scheitern alle Versuche, ist die Wiederholung der nächste planmäßige Lauf, der
die liegengebliebenen Daten mit erfasst.

**Rücknahme.** Zum Anhalten `RETENTION_MODE=dry-run` setzen; Railway rollt neu
aus, danach zählt der Lauf weiter und löscht nichts. **Sofort und ohne neue
Bereitstellung von AIPfad** hilft, den Cron Schedule von `aipfad-retention`
zu leeren oder den Service zu entfernen. Dann ruft niemand mehr die Route auf,
und die Anwendung selbst läuft unverändert weiter. Auf Vercel ging das nur
über eine neue Bereitstellung oder das Anhalten des ganzen Projekts.

`ATTEMPT_RETENTION_DAYS=0` schaltet die Regel ab, wirkt aber ebenfalls erst
mit der neuen Bereitstellung. `AUDIT_RETENTION_DAYS=0` ist kein
Ausschalter: Die Anwendung startet damit gar nicht erst.

Was eine Rücknahme NICHT leistet: Bereits gelöschte Zeilen kommen dadurch
nicht zurück. Weder ein Code-Rückbau noch das Umschalten auf `dry-run` stellt
Daten wieder her. Dafür bräuchte es eine Sicherung; eine solche gibt es in
dieser Ausbaustufe nicht, und ihr Aufbau gehört zu E10. Genau deshalb steht
der Trockenlauf vor dem Ernstfall.

## Kontolöschung einschalten (E04C)

Das Profil bietet die Datenauskunft immer an. Die Kontolöschung erscheint
erst mit `FEATURE_KONTO_LOESCHEN=an`; bis dahin verweist das Profil auf die
Adresse in den Datenschutzhinweisen, und die Server Action lehnt ab.

Eingeschaltet wird erst, wenn beides belegt ist:

1. Die Datenbank wird regelmäßig gesichert.
2. Eine Wiederherstellung aus einer Sicherung ist einmal erprobt.

Der Grund: Eine Löschung lässt sich im Betrieb nicht zurücknehmen. Geht
dabei durch einen Fehler mehr verloren als das eine Konto, hilft nur eine
Sicherung. Zurücknehmen lässt sich nur der Zugang: `FEATURE_KONTO_LOESCHEN=aus`
setzen und neu bereitstellen.

## Nächste Schritte für einen echten Produktivbetrieb

1. Erledigt am 18.11.2026: die drei Railway-Services oben (Staging).
2. Datenbanksicherungen einschalten, bevor echte Konten entstehen und bevor
   `RETENTION_MODE=execute` gesetzt wird (E10).
3. `APP_URL` auf die tatsächliche HTTPS-Domain setzen, sobald eine existiert.
   Für Live-Daten im Lernpfade-Hub muss sie unter derselben registrierbaren
   Domain liegen wie der Hub; `*.up.railway.app` ist ein Public Suffix.
4. Der GitHub-Actions-Workflow für `aipfad/` existiert seit Ausbaustufe 2:
   `.github/workflows/aipfad-ci.yml`. Er führt acht Prüfschritte aus —
   Formatprüfung, Lint, Typecheck, Inhaltsvalidierung, Unit-, Integrations-
   und E2E-Tests sowie den Produktionsbuild — gegen eine echte
   PostgreSQL-Instanz im Lauf.
