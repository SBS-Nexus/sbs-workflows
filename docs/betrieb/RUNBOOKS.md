# Runbooks für den Betrieb

Stand: 15. Dezember 2026 · Teil von E10 (`ENT-B12`)

Diese Seite ist für den Moment geschrieben, in dem etwas nicht stimmt. Jedes
Runbook beginnt mit dem, was sofort zu tun ist; Hintergründe stehen in den
verlinkten Dokumenten. Jeder Eingriff in den Betrieb bekommt eine Zeile im
[Betriebsprotokoll](PROTOKOLL.md).

| Runbook                                                             | Wann                                                                           |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [R1 Ausrollen](#r1-ausrollen)                                       | ein gemergter Stand soll live gehen                                            |
| [R2 Zurücknehmen](#r2-zurücknehmen)                                 | ein ausgerollter Stand macht Probleme                                          |
| [R3 Störung](#r3-störung)                                           | Alarm von Better Stack oder Sentry, Meldung von außen                          |
| [R4 Datenbank wiederherstellen](#r4-datenbank-wiederherstellen)     | Daten sind verloren oder beschädigt                                            |
| [R5 Geheimnis tauschen](#r5-geheimnis-tauschen)                     | ein Schlüssel ist bekannt geworden oder läuft ab                               |
| [R6 Gelöschtes Konto im Hub](#r6-gelöschtes-konto-im-hub)           | Organisation ohne Admin, Abgleich bricht ab, Mitgliedschaft überlebt ihr Konto |
| [R7 Gelöschtes Konto in den Apps](#r7-gelöschtes-konto-in-den-apps) | App-Abgleich meldet etwas, Konto versehentlich gelöscht                        |
| [R8 Gelöschtes Konto schwärzen](#r8-gelöschtes-konto-schwärzen)     | ein Konto ist seit 14 Tagen gelöscht; monatlich die Fristen bestehender Konten |

## Die Landschaft

Alles läuft im Railway-Projekt `sbs-lernpfade-staging`, Umgebung `staging`.
Der Name ist historisch: Diese Umgebung bedient die öffentlichen Domains.

| Dienst                            | Aufgabe                                 | Prüfadresse                  | Daten                                     |
| --------------------------------- | --------------------------------------- | ---------------------------- | ----------------------------------------- |
| `lernpfade-hub`                   | www.lernpfade.net                       | `/api/status` (alle Dienste) | `lernpfade-db`                            |
| `aipfad`                          | www.aipfad.de                           | `/api/health`, `/api/ready`  | `aipfad-db`                               |
| `pythonpfad`                      | pythonpfad.de                           | `/api/health`, `/api/ready`  | `pythonpfad-db`                           |
| `sqlpfad`                         | sqlpfad.de                              | `/api/health`, `/api/ready`  | `sqlpfad-db`                              |
| `sqlpfad-runner`, `sqlpfad-mssql` | Übungsdatenbanken für SQLPfad           | über SQLPfad                 | keine dauerhaften (bewusst ohne Laufwerk) |
| `konto-proxy`                     | konto.lernpfade.net                     | `/healthz`                   | –                                         |
| `konto`                           | ZITADEL, das gemeinsame Konto           | `/debug/ready` (privat)      | `konto-db`; braucht den Masterkey         |
| `konto-login`                     | Anmeldeseiten                           | `/ui/v2/login/healthy`       | –                                         |
| `konto-login-probe`               | Probebühne für neue Anmeldeseiten       | `/ui/v2/login/healthy`       | –                                         |
| `konto-mail`                      | Mails des Kontos über Scaleway          | `/healthz`                   | –                                         |
| `aipfad-retention`                | täglicher Aufbewahrungslauf (03:00 UTC) | Laufbericht im Log           | –                                         |

Überwachung: Better Stack prüft Hub, die drei Apps und das Konto alle drei
Minuten und meldet per Mail. Sentry meldet neue Fehler mit hoher Priorität per
Mail. Die Statusseite www.lernpfade.net/status zeigt alle Dienste auf einen
Blick.

## Grundsätze

1. **Ausgerollt wird ein Commit, kein Zweig.** Die Dienste haben keinen
   Branch-Trigger.
2. **Variablen nur mit `skipDeploys: true`, danach den Commit gezielt
   ausrollen.** Ohne `skipDeploys` baut Railway den alten Stand von `main`
   (23.11.2026) und rollt ihn aus.
3. **Geheimnisse nur als Datei** an die Railway-API, nie über die
   Kommandozeile oder ein Protokoll. Die Datei danach löschen.
4. **Erst zurück, dann suchen.** Ist ein Ausrollen der letzten Stunden der
   wahrscheinliche Auslöser, zuerst R2, Ursache danach.
5. **Endgültiges nur mit Freigabe:** Ernstlauf der Aufbewahrung,
   Kontolöschung, Wiederherstellung einer Datenbank, zerstörende Migrationen.

## R1 Ausrollen

**Vorher**

1. Der PR ist gemergt, CI war auf seinem letzten Commit grün.
2. Migrationen im Stand? In [`MIGRATIONEN.md`](MIGRATIONEN.md) nachsehen.
   Ist eine nicht nur `ADDITIV`: zuerst eine Sicherung von Hand
   ([`SICHERUNG.md`](SICHERUNG.md), ab Railway Pro).
3. Ändert sich ein Vertrag zwischen Hub und Apps, zuerst die Seite ausrollen,
   die alten und neuen Stand versteht.
4. Bei `aipfad`: `DEPLOYMENT_ID` auf den vollen Hash setzen (mit
   `skipDeploys`). Ohne Wert startet AIPfad nicht.

**Ausrollen**

```bash
railway api 'mutation { serviceInstanceDeployV2(serviceId: "<dienst>", environmentId: "<umgebung>", commitSha: "<voller-hash>") }'
```

Variablen setzen (Datei `variablen.json` mit
`{"input": {"projectId": "…", "environmentId": "…", "serviceId": "…", "variables": {"NAME": "wert"}, "skipDeploys": true}}`):

```bash
railway api 'mutation($input: VariableCollectionUpsertInput!) { variableCollectionUpsert(input: $input) }' --variables @variablen.json
```

**Danach**

1. Bereitstellung steht auf `SUCCESS`. Bei Apps und Hub lief vorher das
   Pre-Deploy (`prisma migrate deploy`); scheitert es, bleibt die bisherige
   Bereitstellung aktiv (siehe R2, Fall „Pre-Deploy gescheitert").
2. Prüfadresse antwortet mit 200, www.lernpfade.net/status zeigt überall
   „betrieb".
3. Bei sichtbaren Änderungen die Seite **im Browser** öffnen, nicht nur mit
   `curl`: Fehler beim Rendern zeigen sich erst dort (Störung 22.11.2026).
   Neue Anmeldeseiten zuerst auf `konto-login-probe`.
4. Sentry: keine neuen Fehler zum neuen Release.
5. Zeile im Betriebsprotokoll: Dienst, Commit, Uhrzeit, Ergebnis.

**ZITADEL selbst aktualisieren** (`konto`, Image mit Digest) ist kein normales
Ausrollen: ZITADEL baut beim Start seine Datenbank um, ein Zurück auf das alte
Image ist danach nicht sicher. Nur mit frischer Sicherung von `konto-db`,
vorher die Versionshinweise lesen, Masterkey bereithalten und die Regeln der
Schwärzung gegen die neue Version prüfen (R8).

## R2 Zurücknehmen

**Erst prüfen, ob ein Schalter reicht.** Das ist schneller und lässt den Code
in Ruhe:

| Schalter                                    | Wirkung                                      |
| ------------------------------------------- | -------------------------------------------- |
| `FEATURE_ZENTRALE_ANMELDUNG=aus` (Apps)     | Apps melden wieder mit eigenen Formularen an |
| `FEATURE_KONTO_LOESCHEN=aus` (Apps)         | Löschen des Kontos nicht mehr möglich        |
| `RETENTION_MODE=dry-run` (AIPfad)           | Aufbewahrungslauf zählt nur noch             |
| Cron-Zeitplan von `aipfad-retention` leeren | Lauf findet gar nicht mehr statt             |

Schalter setzen wie in R1 (mit `skipDeploys`), dann den **aktuellen** Commit
ausrollen.

**Code zurück**

1. Migrationen zwischen Ziel und aktuellem Stand ansehen:

   ```bash
   git diff --name-only <ziel-hash> <aktueller-hash> -- '*/prisma/migrations/*/migration.sql'
   ```

   Steht in [`MIGRATIONEN.md`](MIGRATIONEN.md) bei einer davon „nein", nicht
   zurückrollen, sondern vorwärts beheben. Bei „bedingt" die Folge bewusst
   tragen und ins Protokoll schreiben.

2. Schnellster Weg ist Railways Rollback auf die vorige erfolgreiche
   Bereitstellung. Er stellt Image **und** Variablen wieder her, baut also
   nichts neu (bei AIPfad kommt die alte `DEPLOYMENT_ID` mit):

   ```bash
   railway api 'query { deployments(first: 5, input: { serviceId: "<dienst>", environmentId: "<umgebung>" }) { edges { node { id status createdAt canRollback meta } } } }'
   railway api 'mutation { deploymentRollback(id: "<bereitstellung>") }'
   ```

   Nur Bereitstellungen mit `canRollback: true` gehen so zurück. Railway hält
   die Images nicht unbegrenzt: Am 10.12.2026 ließ sich eine drei Tage alte
   Bereitstellung noch zurücknehmen, eine acht Tage alte nicht mehr. Fehlt
   die gewünschte, den vorigen Commit nach R1 ausrollen.

   Laut Railway kommen dabei die Variablen der Ziel-Bereitstellung mit.
   Haben sie sich seither geändert, vorher entscheiden, ob das gewollt ist
   (Vergleich siehe unten).

3. Das ältere Pre-Deploy findet keine neue Migration; die schon eingespielten
   bleiben. In den Apps läuft dabei auch der ältere Seed: Inhalte stehen
   danach auf dem älteren Stand, neu hinzugekommene bleiben in der Datenbank.

**Wieder vorwärts**

Denselben Rollback auf die neuere Bereitstellung auslösen. Sie steht danach
als `REMOVED` in der Liste, behält aber `canRollback: true`. So wird nichts
gebaut, und Railway greift nicht auf den alten Stand von `main` zurück.

**Prüfen, vorher und nachher**

- Variablen je Name als Hash vergleichen, nie die Werte ausgeben:

  ```bash
  railway api 'query { variables(projectId: "<projekt>", environmentId: "<umgebung>", serviceId: "<dienst>", unrendered: true) }' \
    | python3 -c 'import sys,json,hashlib; v=json.load(sys.stdin)["data"]["variables"]; [print(k, hashlib.sha256(str(v[k]).encode()).hexdigest()[:10]) for k in sorted(v)]'
  ```

- Während der Umschaltung alle zwei Sekunden `/api/status` und eine Seite
  abfragen, auf der sich alter und neuer Stand unterscheiden (etwa der Stand
  der Datenschutzerklärung). So sieht man, wann welche Version antwortet und
  ob eine Anfrage scheitert.
- Danach die HTTP-Logs des Dienstes für das Zeitfenster auf Status ≥ 500
  durchsehen.

**Geübt am 10.12.2026 am Hub:** zurück von `eef9e32` auf `f968935`, nach
49 Sekunden wieder vorwärts. Je rund 20 Sekunden vom Auslösen bis zur
Antwort der anderen Version, keine gescheiterte Anfrage, Variablen
unverändert. Das ältere Pre-Deploy meldete trotz der neueren, schon
eingespielten Migration nur „No pending migrations to apply". Einzelheiten im
[Betriebsprotokoll](PROTOKOLL.md).

**Pre-Deploy gescheitert**

Nichts zurücknehmen: Die bisherige Bereitstellung läuft weiter. Scheiterte
eine Migration mittendrin, markiert Prisma sie als fehlgeschlagen und spielt
keine weitere ein. Dann:

1. Mit der Datenbank verbunden `npx prisma migrate status` ausführen und
   nachsehen, welche Teile angekommen sind.
2. Den Rest von Hand vervollständigen oder entfernen – nur mit Sicherung davor.
3. `npx prisma migrate resolve --applied <name>` oder `--rolled-back <name>`,
   dann erneut ausrollen.

## R3 Störung

**In den ersten fünf Minuten**

1. www.lernpfade.net/status öffnen: Welcher Dienst ist gestört?
2. status.railway.com: Hat Railway eine Störung? Dann ist unser Teil
   Beobachten und Mitteilen.
3. Gab es in den letzten Stunden ein Ausrollen oder eine Variablenänderung?
   Dann R2.
4. Zeile im Betriebsprotokoll anlegen: Beginn, Dienst, erster Eindruck.

**Dann je nach Dienst**

| Befund                                          | Wahrscheinlich               | Tun                                                                                                                               |
| ----------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Keine Anmeldung möglich, überall                | Konto gestört                | Reihenfolge prüfen: `konto-db` → `konto` (`/debug/ready`) → `konto-login` → `konto-proxy`. Neustart in dieser Reihenfolge.        |
| Registrierung oder Passwort-Mail kommt nicht an | `konto-mail` oder Scaleway   | Log von `konto-mail`; Scaleway-Konsole, Transaktionsmails.                                                                        |
| Eine App antwortet nicht                        | Absturz oder Datenbank       | `/api/health` (Prozess) gegen `/api/ready` (Datenbank) halten; Log nach `level=error`, Fehler per `@requestId` verfolgen.         |
| Datenbank voll                                  | Laufwerk (5 GB je Datenbank) | Belegung in Railway ansehen, Laufwerk vergrößern. Nichts löschen, um Platz zu schaffen.                                           |
| SQLPfad-Übungen leer nach Neustart              | gewollt                      | Nichts: Übungsdatenbanken baut der Runner beim nächsten Zugriff neu auf.                                                          |
| Zahlungen kommen nicht an                       | Stripe-Webhooks scheitern    | Hub-Log, dann Stripe-Dashboard → Webhooks. Stripe wiederholt drei Tage lang; nach der Behebung prüfen, dass alle zugestellt sind. |
| Fehlerflut in Sentry ohne Ausfall               | Fehler in einem Pfad         | Release und erste Meldung vergleichen, bei Bezug zum letzten Ausrollen R2.                                                        |

Logs: in Railway beim Dienst oder über die Railway-API; jede Anfrage trägt
eine `requestId`, die im Log und im Fehlerbericht steht.

**Mitteilen**

- Dauert eine Störung länger als 30 Minuten oder betrifft sie Daten:
  Admins der betroffenen Organisationen per Mail informieren (ihre Adressen
  stehen in `lernpfade-db`, Tabelle `memberships`, Spalte `email`).
- **Verdacht auf eine Datenpanne** (Daten gelangten an Unbefugte, gingen
  verloren oder wurden verfälscht): Firmenkunden sind nach AVV §6
  unverzüglich zu informieren. Als Verantwortliche für eigene Kundendaten
  melden wir nach Art. 33 DSGVO binnen 72 Stunden ab Kenntnis an die LfDI
  Baden-Württemberg, außer es besteht voraussichtlich kein Risiko. Die
  Entscheidung samt Begründung gehört ins Protokoll – auch die, nicht zu
  melden.

**Nachbereiten**

Im Protokoll: Ende, Ursache, Wirkung (wer, wie lange), was es behoben hat,
was verhindert, dass es wieder passiert. Eine Folgeaufgabe bekommt einen PR
oder einen Eintrag in der Roadmap.

## R4 Datenbank wiederherstellen

**Nur mit Freigabe.** Eine Wiederherstellung setzt eine Datenbank auf einen
älteren Stand; alles danach Geschriebene fehlt im laufenden Betrieb. Wie
Sicherungen entstehen und wie die Wiederherstellung geprobt wird, steht in
[`SICHERUNG.md`](SICHERUNG.md).

**Entscheiden**

1. Ist es wirklich nötig? Ein Fehler in Code oder Daten, den eine
   Vorwärts-Korrektur behebt, braucht keine Wiederherstellung.
2. Welcher Zeitpunkt? Der letzte Stand **vor** dem Schaden. Mit Point-in-Time
   Recovery sekundengenau, sonst die letzte tägliche Sicherung davor.
3. Was geht verloren? Die Tabelle unten je Datenbank lesen und die Folgen
   ausdrücklich freigeben lassen.

**Ausführen**

1. Betroffene App per Schalter oder Wartungshinweis vom Schreiben abhalten,
   wenn möglich.
2. In Railway beim Datenbankdienst die Sicherung wiederherstellen. Railway
   legt dafür ein **neues** Laufwerk an und bereitet den Tausch vor; das alte
   Laufwerk bleibt ungemountet im Projekt und ist der Weg zurück.
3. Den vorbereiteten Tausch ausrollen. Erst dann gilt der ältere Stand.
4. Zählen: Zeilen je Tabelle mit der Zählung aus dem Sicherungszeitpunkt
   vergleichen (Abfrage in `SICHERUNG.md`).
5. Die Folgeschritte der Tabelle unten ausführen.
6. App wieder freigeben, Protokoll schreiben, Kunden nach R3 informieren.

**Folgen je Datenbank**

| Datenbank                                  | Was nach dem Sicherungszeitpunkt fehlt                                                 | Folgeschritte                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `konto-db`                                 | neue Konten, Passwortwechsel, zweite Faktoren, Sperren                                 | Masterkey muss zum Stand passen. Konten, die danach entstanden, gibt es in Hub und Apps noch, im Konto nicht mehr: Betroffene registrieren sich neu und bekommen eine neue Kennung; alte Zuordnungen in Hub und Apps prüfen und auflösen. Der Konto-Abgleich trifft diese nicht, er meldet sie nur (R6, R7). Konten, die danach gelöscht wurden, sind im Konto wieder da und dort erneut zu löschen; ihre Kennungen stehen in den Apps bei den Vormerkungen seit dem Zeitpunkt (`SELECT "authSubject" FROM users WHERE "kontoEntferntAm" >= '<Zeitpunkt>';`). Auch die Schwärzungen seit dem Zeitpunkt sind verloren: R8 wiederholen. |
| `lernpfade-db`                             | Organisationen, Mitgliedschaften, Teams, Lernpläne, Abos, Prüfprotokoll, Sperrvermerke | Stripe ist für Abos maßgeblich: Ereignisse seit dem Zeitpunkt im Stripe-Dashboard erneut senden und Abos abgleichen. Sperrvermerke werden nicht erneut geschickt: `HUB_SESSION_SECRET` tauschen (R5), das beendet alle Hub-Sitzungen. Mitgliedschaften seither gelöschter Konten sind wieder da: Der Konto-Abgleich beendet sie, bei auffällig vielen bricht er ab (R6).                                                                                                                                                                                                                                                              |
| `aipfad-db`, `pythonpfad-db`, `sqlpfad-db` | Lernfortschritt, Abgaben, Sitzungen, Prüfereignisse (AIPfad)                           | Konten entstehen bei der nächsten Anmeldung über das gemeinsame Konto neu. Sitzungen und Sperren seit dem Zeitpunkt fehlen: alle Sitzungen beenden (`DELETE FROM auth_sessions;`), die Anmeldung über das Konto läuft danach ohne Passwort weiter. Seither gelöschte Konten stehen wieder mit Name und Adresse da: Der App-Abgleich merkt sie binnen sechs Stunden vor, bei auffällig vielen bricht er ab (R7).                                                                                                                                                                                                                       |

Der Ausgang zählt als Datenpanne im Sinne von R3, wenn Daten von Kunden
verloren sind.

## R5 Geheimnis tauschen

**Wann:** Ein Wert ist bekannt geworden (in einem Log, einem Chat, einem
Commit), eine Person mit Zugriff ist gegangen, oder eine Frist läuft ab.

**Wie, für jedes Geheimnis gleich**

1. Neuen Wert lokal erzeugen und nur in eine Datei schreiben
   (`openssl rand -base64 48 > wert.txt`).
2. Variablendatei bauen und mit `skipDeploys` setzen (R1), Datei löschen.
3. Den aktuellen Commit ausrollen, Prüfadresse und Funktion prüfen.
4. Beim Anbieter den alten Schlüssel widerrufen, wo es einen gibt.
5. Protokoll: welches Geheimnis, warum, wann – nie der Wert.

| Geheimnis                                       | Wo              | Wirkung des Tauschs                                                                                                                                                                                                                                                                           |
| ----------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HUB_SESSION_SECRET`                            | `lernpfade-hub` | alle Hub-Sitzungen enden, Anmeldung über das Konto läuft danach ohne Passwort weiter                                                                                                                                                                                                          |
| `CRON_SECRET`                                   | `aipfad`        | `aipfad-retention` liest ihn per Referenz: danach auch diesen Dienst neu bereitstellen, sonst scheitert der nächste Lauf                                                                                                                                                                      |
| Stripe-Schlüssel, Webhook-Geheimnis             | `lernpfade-hub` | neuen Schlüssel in Stripe anlegen, setzen, alten in Stripe löschen                                                                                                                                                                                                                            |
| `SENTRY_DSN`                                    | jeder Dienst    | Schlüssel im Sentry-Projekt neu erzeugen; nur Meldungen, keine Daten betroffen                                                                                                                                                                                                                |
| `SCW_SECRET_KEY`                                | `konto-mail`    | in Scaleway neuen Schlüssel der IAM-Anwendung erzeugen, alten löschen; der Hub liest ihn per Referenz und wird danach neu ausgerollt                                                                                                                                                          |
| `AUTH_CLIENT_SECRET`, `PLATTFORM_CLIENT_SECRET` | Hub und Apps    | im Konto beim jeweiligen Client neu erzeugen; bis zum Ausrollen scheitern Anmeldungen dieses Dienstes                                                                                                                                                                                         |
| `AUTH_EREIGNIS_SCHLUESSEL`                      | Hub und Apps    | `konto/einrichtung/einrichten.mjs --ereignisse --ereignis-schluessel-erneuern <app>`. Gilt sofort: Bis der neue Wert ausgerollt ist, lehnt der Dienst Konto-Ereignisse ab, und ZITADEL wiederholt sie nicht. Zügig setzen und ausrollen; im Zweifel danach die Sitzungen des Dienstes beenden |
| `AUTH_STATE_SECRET`                             | Apps            | Anmeldungen, die gerade laufen, scheitern einmal und beginnen neu                                                                                                                                                                                                                             |
| Token der Anmelde-App                           | `konto-login`   | Skript `konto/einrichtung` mit `--login-token-erneuern` (läuft November 2028 ab)                                                                                                                                                                                                              |
| Datenbank-Passwort                              | `*-db`          | über Railway zurücksetzen; die Dienste lesen es per Referenz, also danach neu ausrollen                                                                                                                                                                                                       |
| Masterkey von ZITADEL                           | `konto`         | **nicht tauschen**: Er verschlüsselt Daten in `konto-db`. Bekannt geworden heißt: Vorfall nach R3.                                                                                                                                                                                            |

Anmeldedaten bei Railway, GitHub, Stripe, Sentry, Scaleway, Better Stack und
Strato gehören zu Personen, nicht zu Diensten: Zweiter Faktor überall, und
bei Weggang einer Person entziehen.

## R6 Gelöschtes Konto im Hub

Wird ein Konto gelöscht, beendet der Hub selbst alle Mitgliedschaften der
Person, nimmt ihren Namen aus Angebotsanfragen und vermerkt es im
Prüfprotokoll. Erreicht ihn das Ereignis nicht, holt der Konto-Abgleich es nach:
Eine Minute nach dem Start und dann alle sechs Stunden schlägt der Hub jede
Person mit Mitgliedschaft oder Angebotsanfrage beim Konto nach. Drei Fälle
brauchen den Betrieb.

### Organisation ohne Admin

**Woran man es merkt:** Im Log des Hubs steht „Organisation ohne Admin“ mit
`organisationId`, oder jemand aus der Organisation meldet sich. Die
Organisation läuft weiter: Lernende lernen, Lehrkräfte laden ein und führen
Teams. Abo, Rollen und Domains verwaltet niemand, und Mitteilungen zum Vertrag
erreichen niemanden. Alle betroffenen Organisationen:

```sql
SELECT o.id, o.slug, o.name, o.status, o."stripeCustomerId" IS NOT NULL AS abrechnung, count(m.id) AS mitglieder
FROM organizations o LEFT JOIN memberships m ON m."organizationId" = o.id
GROUP BY o.id
HAVING count(m.id) FILTER (WHERE m.role = 'ADMIN') = 0;
```

**Neuen Admin bestimmen**

1. Mit Abo: den Vertragspartner über die Rechnungsadresse in Stripe
   anschreiben. Ohne Abo: warten, bis sich jemand meldet.
2. Nachweisen lassen, dass die Organisation dahintersteht. Eine Absenderadresse
   genügt nie: Sie lässt sich fälschen, und eine Adresse der bestätigten Domain
   hat jede Person im Unternehmen. Für jede Anfrage und jeden Weg einen neuen
   Zufallswert nehmen (`openssl rand -hex 16`). Im Zweifel nicht vergeben.
   - **Mit Abo, über die Rechnungsadresse:** Der Wert steht nur in unserer
     Nachricht aus Schritt 1. Die Antwort muss ihn nennen und sagen, wer Admin
     wird, mit der Adresse des Lernpfade-Kontos. Kommt keine, bleibt der Weg
     über die Domain: Als Rechnungsadresse trägt der Hub die Adresse der Person
     ein, die gebucht hat, und das kann die gelöschte sein.
   - **Über die Domain:** Die Organisation zeigt, dass sie ihre bestätigte Domain
     verwaltet. Der Wert gilt für genau eine Mitgliedschaft; sie vor dem
     Verschicken bestimmen, wie in Schritt 3. Nur diese Domains zählen:

     ```sql
     SELECT domain, "verifiedAt" FROM organization_domains
     WHERE "organizationId" = '<Organisation>' AND "verifiedAt" IS NOT NULL;
     ```

     Sie setzt im DNS den TXT-Eintrag `_lernpfade-admin.<Domain>` mit dem Wert
     `lernpfade-admin=<Zufallswert>`. Der Name sagt der IT, was sie freigibt.
     Erst wenn genau dieser Wert erscheint, weiter mit Schritt 3:

     ```bash
     dig +short TXT _lernpfade-admin.<Domain> @1.1.1.1
     ```

     Der alte Eintrag `_lernpfade-verifizierung` zählt nicht: Er steht seit der
     Bestätigung öffentlich im DNS.

   - **Keiner der beiden Wege möglich**, etwa ohne Abo und ohne bestätigte
     Domain: Niemand wird Admin. Die Personen legen eine neue Organisation an.
3. Die Person muss schon Mitglied sein. Ihre Mitgliedschaft über die Adresse
   ihres Kontos bestimmen, nie über den Namen: Den Anzeigenamen wählt jede
   Person selbst, und er kann mehrfach vorkommen.

   In der Konsole des Kontos das Konto suchen, dessen E-Mail-Adresse genau so
   lautet und bestätigt ist. Der Anmeldename zählt nicht: Bei der Registrierung
   lässt sich jede Adresse eintragen, auch eine fremde. Die Benutzer-ID des
   Kontos ist die Kennung (`sub`):

   ```sql
   SELECT id, role, "joinedAt" FROM memberships
   WHERE "organizationId" = '<Organisation>' AND sub = '<Kennung>';
   ```

   Genau eine Zeile: Ihre `id` ist die Mitgliedschaft. Nicht vergeben, wenn es
   kein Konto mit dieser Adresse gibt oder mehrere, wenn die Adresse nicht
   bestätigt ist oder wenn keine Zeile kommt.

   Rolle und Eintrag zusammen schreiben:

   ```sql
   WITH neu AS (
     UPDATE memberships SET role = 'ADMIN'
     WHERE id = '<Mitgliedschaft>' AND "organizationId" = '<Organisation>' AND role <> 'ADMIN'
     RETURNING id, "organizationId"
   )
   INSERT INTO audit_entries (id, "organizationId", "actorSub", "actorName", action, "targetType", "targetId", summary)
   SELECT gen_random_uuid()::text, "organizationId", 'betrieb', 'Lernpfade-Betrieb', 'membership.role-changed', 'membership', id,
          'Der Lernpfade-Betrieb hat auf Anfrage der Organisation ein Mitglied zu Admin gemacht.'
   FROM neu;
   ```

   `INSERT 0 1` heißt: erledigt. Verwalten kann die Person, sobald ihr Konto
   einen zweiten Faktor hat. Ihre Adresse trägt der Hub beim nächsten Besuch ein.

4. Zeile im Betriebsprotokoll, ohne Namen.

### Konto-Abgleich bricht ab

**Woran man es merkt:** Sentry meldet „Konto-Abgleich abgebrochen, nichts
gelöscht“ mit dem Grund; dieselbe Zeile steht im Log des Hubs (`bereich`
`hub-konto-abgleich`). Ein Abbruch ändert nichts, der nächste Lauf versucht es
nach sechs Stunden neu. Ein gesunder Lauf schreibt „Konto-Abgleich“ mit
`geprueft`, `geloescht` und `ohneBeleg`. Steht dort „Konto-Abgleich aus“ oder
„nicht gestartet“, fehlen dem Hub die Werte `PLATTFORM_*` oder die der
Anmeldung.

| Grund                                                           | Bedeutet                                                                    | Tun                                                                                                                                                    |
| --------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Berechtigung`                                                  | `lernpfade-plattform` hat im Konto die Rolle `ORG_OWNER_VIEWER` nicht       | `konto/einrichtung/einrichten.mjs --anwendungen` setzt sie, nur mit Freigabe                                                                           |
| `Dienstkonto`                                                   | kein Token: `PLATTFORM_CLIENT_SECRET` falsch oder das Konto antwortet nicht | Konto nach R3 prüfen, dann den Wert nach R5                                                                                                            |
| `nicht erreichbar`, `Zeitüberschreitung`, `unerwartete Antwort` | Konto gestört                                                               | R3. Läuft das Konto wieder, reicht der nächste Lauf                                                                                                    |
| `Widerspruch`                                                   | Das Konto findet eine Person nicht, kennt aber keine Löschung               | Datenbank des Kontos prüfen (R3). Nichts von Hand löschen                                                                                              |
| `auffällig viele`                                               | mehr als fünf Konten fehlen oder, ab zweien, mehr als die Hälfte            | Erst die Ursache klären: Wurde eine Datenbank wiederhergestellt (R4)? Wurden wirklich so viele Konten gelöscht? Dann weiter mit dem nächsten Abschnitt |

Ein Neustart des Hubs stößt den Abgleich nach einer Minute neu an.

### Mitgliedschaft überlebt das Konto

**Woran man es merkt:** Der Abgleich bricht wegen `auffällig viele` ab, oder er
meldet „Person ohne Konto, Löschung nicht belegt“: Das Konto kennt die
Person nicht, hat aber auch kein Ereignis über ihre Löschung, etwa nach einer
Wiederherstellung von `konto-db`. Beides löscht der Hub nicht selbst.

„Konto-Ereignis nicht verarbeitet“ mit `art` `user.removed` braucht keinen
Eingriff. Spätestens nach einem Tag hat der Abgleich die Löschung nachgeholt;
nur wenn er selbst abbricht, weiter oben beginnen.

**Nur mit Freigabe**, es löscht endgültig:

1. Die betroffenen Kennungen bestimmen. Alle Personen mit Mitgliedschaft oder
   Angebotsanfrage nennt diese Abfrage:

   ```sql
   SELECT sub FROM memberships
   UNION SELECT "requestedBySub" FROM offer_requests WHERE "requestedBySub" <> '';
   ```

   In der Konsole des Kontos prüfen, welche es dort nicht gibt, und in den
   Ereignissen von ZITADEL, ob `user.removed` dazu vorliegt. Fehlt dieses
   Ereignis, erst klären, ob die Person sich neu registriert hat (R4).

2. Mitgliedschaften beenden und vermerken, in einer Anweisung:

   ```sql
   WITH weg AS (
     DELETE FROM memberships WHERE sub = '<Kennung>' RETURNING id, "organizationId"
   )
   INSERT INTO audit_entries (id, "organizationId", "actorSub", "actorName", action, "targetType", "targetId", summary)
   SELECT gen_random_uuid()::text, "organizationId", 'lernpfade-konto', 'Lernpfade-Konto', 'membership.account-deleted', 'membership', id,
          'Das Lernpfade-Konto eines Mitglieds wurde gelöscht. Die Mitgliedschaft ist beendet.'
   FROM weg;
   ```

3. Die Angaben zur Person aus ihren Angebotsanfragen nehmen und vermerken. Die
   Anfragen selbst bleiben. `INSERT 0 0` heißt: Es gab keine.

   ```sql
   WITH weg AS (
     UPDATE offer_requests SET "requestedBySub" = '', "requestedByName" = '', message = NULL
     WHERE "requestedBySub" = '<Kennung>' RETURNING "organizationId"
   )
   INSERT INTO audit_entries (id, "organizationId", "actorSub", "actorName", action, "targetType", "targetId", summary)
   SELECT DISTINCT ON ("organizationId") gen_random_uuid()::text, "organizationId", 'lernpfade-konto', 'Lernpfade-Konto',
          'billing.offer_person_removed', 'organization', "organizationId",
          'Ein Lernpfade-Konto wurde gelöscht. Die Angaben zur Person sind aus den Angebotsanfragen entfernt.'
   FROM weg;
   ```

4. Mit der Abfrage am Anfang von R6 prüfen, ob eine Organisation jetzt ohne
   Admin ist.
5. Zeile im Betriebsprotokoll, ohne Kennung.

## R7 Gelöschtes Konto in den Apps

Wird ein Konto gelöscht, ersetzen AIPfad, PythonPfad und SQLPfad Name und
Adresse der Person durch Platzhalter, beenden ihre Sitzungen und merken sie zum
Löschen vor (`users."kontoEntferntAm"`). Der Lernstand bleibt; nach 14 Tagen ist
er fällig, gelöscht wird er noch nicht automatisch. Erreicht eine App das
Ereignis nicht, holt der App-Abgleich es nach: Alle sechs Stunden schlägt der
Hub die Personen aller drei Apps beim Konto nach und meldet jeder App die
gelöschten.

### App-Abgleich meldet etwas

**Woran man es merkt:** Sentry meldet eine der Zeilen unten; sie steht auch im
Log des Hubs (`bereich` `hub-konto-abgleich`). Ein gesunder Lauf schreibt
„App-Abgleich“ mit `geprueft`, `geloescht`, `ohneBeleg` und `vorgemerkt` je App.

| Meldung                                                   | Bedeutet                                                                                                     | Tun                                                                                                                                                             |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| „App-Abgleich abgebrochen, niemand vorgemerkt“            | Das Konto gab keine klare Auskunft, oder es fehlen auffällig viele Konten (über alle Apps zusammen)          | Nach dem Grund in der Tabelle in R6, „Konto-Abgleich bricht ab“. Bei `auffällig viele` erst die Ursache klären, dann die belegten von Hand vormerken            |
| „App-Abgleich, App ausgelassen“ mit `app` und `grund`     | Nur diese App hat nicht wie vereinbart geantwortet                                                           | Status 401: `AUTH_PLATTFORM_SUB` der App prüfen. 404: Die App läuft mit einem Stand ohne `/auth/konto-abgleich`. Sonst R3; der nächste Lauf holt es nach        |
| „App-Konto ohne gemeinsames Konto, Löschung nicht belegt“ | Das Konto kennt die Person nicht, aber auch keine Löschung, etwa nach einer Wiederherstellung von `konto-db` | Klären, ob die Person sich neu registriert hat (R4). Dann die alte Kennung von Hand vormerken und den Lernstand an die neue hängen (unten), sonst stehen lassen |

### Von Hand vormerken

**Nur mit Freigabe.** Name und Adresse der Person sind danach in der App weg; sie
kommen zurück, wenn sie sich mit derselben Kennung wieder anmeldet. Vorher in der
Konsole des Kontos prüfen, dass es das Konto nicht gibt und in den Ereignissen
`user.removed` dazu steht. Fehlt das Ereignis, nur vormerken, wenn geklärt ist,
dass sich die Person neu registriert hat. Dann in jeder der drei App-Datenbanken:

```sql
BEGIN;
DELETE FROM auth_sessions WHERE "userId" IN (SELECT id FROM users WHERE "authSubject" = '<Kennung>');
UPDATE users
SET name = 'Gelöschtes Konto', email = 'geloescht-' || id || '@konto.invalid',
    "kontoEntferntAm" = now(), "updatedAt" = now()
WHERE "authSubject" = '<Kennung>' AND "kontoEntferntAm" IS NULL;
COMMIT;
```

`UPDATE 0` heißt: Die App kennt die Person nicht, oder sie ist schon vorgemerkt.
Danach eine Zeile im Betriebsprotokoll, ohne Kennung.

### Konto versehentlich gelöscht

Innerhalb von 14 Tagen ist der Lernstand noch da. Die Anweisungen sind gegen eine
Testdatenbank geprüft, der ganze Weg ist noch nicht geübt. **Nur mit Freigabe:**

1. Die Person registriert sich mit **derselben** E-Mail-Adresse neu und bestätigt
   sie. Das ist der Nachweis: Nur wer die Adresse besitzt, bekommt den Lernstand.
   In den Apps meldet sie sich noch nicht an.
2. Beide Kennungen bestimmen. Die neue ist die Benutzer-ID des Kontos mit dieser
   bestätigten Adresse. Die alte steht in den Ereignissen von ZITADEL: das
   `user.removed` aus dem genannten Zeitraum, dessen Person zuletzt genau diese
   Adresse trug. Passt keine oder passen mehrere, abbrechen. Nach der Schwärzung
   (R8) ist die Adresse dort nicht mehr zu finden und dieser Weg zu Ende.
3. In jeder der drei App-Datenbanken:

   ```sql
   BEGIN;
   -- Was unter der neuen Kennung schon entstanden ist, tritt zurück.
   DELETE FROM auth_sessions WHERE "userId" IN (SELECT id FROM users WHERE "authSubject" = '<neu>');
   UPDATE users
   SET "authSubject" = NULL, name = 'Gelöschtes Konto', email = 'geloescht-' || id || '@konto.invalid',
       "kontoEntferntAm" = now(), "updatedAt" = now()
   WHERE "authSubject" = '<neu>' AND EXISTS (
     SELECT 1 FROM users alt WHERE alt."authSubject" = '<alt>' AND alt."kontoEntferntAm" IS NOT NULL
   );
   UPDATE users SET "authSubject" = '<neu>', "kontoEntferntAm" = now(), "updatedAt" = now()
   WHERE "authSubject" = '<alt>' AND "kontoEntferntAm" IS NOT NULL;
   COMMIT;
   ```

   `UPDATE 1` in der letzten Anweisung heißt: erledigt. `UPDATE 0` heißt: Diese
   App hatte keinen Lernstand der Person; dort ändert sich nichts, nur ihre
   Sitzungen sind beendet.

4. Die Person meldet sich in den Apps an, binnen 14 Tagen. Das nimmt die
   Vormerkung zurück und trägt Name und Adresse wieder ein.
5. Zeile im Betriebsprotokoll, ohne Namen und Kennung.

Mitgliedschaften in Organisationen kommen so nicht zurück. Dafür braucht die
Person eine neue Einladung.

## R8 Gelöschtes Konto schwärzen

Löscht ZITADEL ein Konto, hängt es nur das Ereignis `user.removed` an. Was vorher
geschah, bleibt in seinem Ereignisspeicher stehen, mit Namen, Adresse,
Passwort-Hash und Angaben zum Gerät. Einen eigenen Weg, das zu entfernen, hat
ZITADEL v4.20.5 nicht: `AuditLogRetention` blendet alte Ereignisse nur aus. Das
Werkzeug `konto/schwaerzung/` ersetzt oder entfernt diese Angaben, frühestens
14 Tage nach der Löschung.

**Danach bleibt** je Ereignis die Art, der Zeitpunkt, die zufällige Kennung der
Person und ihrer Sitzungen und die App, an der sie sich angemeldet hat. Name und
Adresse sind Platzhalter. `user.removed` bleibt das jüngste Ereignis, deshalb
belegt der Konto-Abgleich (R6, R7) die Löschung weiter.

### Wer macht wann was?

| Wann                              | Wer                                 | Was                                                                                                                                               |
| --------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Anfrage zur Löschung              | Betrieb                             | Person über ihre Kontoadresse bestätigen lassen, Konto in der Konsole löschen, Termin für Tag 15 notieren, ohne Namen und Kennung                 |
| Tag 0 bis 14                      | –                                   | Bedenkzeit wie beim Lernstand in den Apps: Ein versehentlich gelöschtes Konto lässt sich nach R7 zuordnen. Das Werkzeug rührt die Person nicht an |
| ab Tag 15, spätestens Tag 21      | Betrieb                             | Probe, Zahl vergleichen, Freigabe einholen                                                                                                        |
| am selben Tag                     | Betriebsverantwortung, dann Betrieb | Freigabe mit der Zahl aus der Probe, dann der Ernstlauf                                                                                           |
| nach jeder Wiederherstellung (R4) | Betrieb                             | Probe am selben Tag, siehe unten                                                                                                                  |
| einmal im Monat                   | Betrieb, mit derselben Freigabe     | [Fristen bestehender Konten](#fristen-bestehender-konten)                                                                                         |
| vor jedem Update von ZITADEL      | wer das Update baut                 | Job „Schwärzung gelöschter Konten“ in `konto-e2e.yml` mit der neuen Version laufen lassen und die neuen Ereignisarten in `regeln.mjs` einordnen   |

Tag 21 hält die Monatsfrist für Anfragen ein (Art. 12 Abs. 3 DSGVO), wenn das
Konto innerhalb einer Woche nach der Anfrage gelöscht wird.

**Gesperrt bis zur gelungenen Wiederherstellungsprobe** ([`SICHERUNG.md`](SICHERUNG.md)):
Die Schwärzung lässt sich nicht zurücknehmen. Bis dahin ist nur die Probe erlaubt.

### Ausführen

1. **Dienst anlegen.** Befristeter Railway-Dienst `konto-schwaerzung` im selben
   Projekt: `rootDirectory` `/konto`, `dockerfilePath` `schwaerzung/Dockerfile`,
   Neustart `NEVER`, keine öffentliche Adresse. Variablen:
   `SCHWAERZUNG_DB` als Referenz `${{konto-db.DATABASE_URL}}` (privates Netz) und
   `SCHWAERZUNG_MODUS=probe`. Wie in R1 erst die Variablen mit `skipDeploys`, dann
   den gemergten Stand über seinen Commit ausrollen.
2. **Probe lesen.** Sie ändert nichts und steht als JSON im Protokoll des Dienstes,
   nur mit Zahlen. Weiter geht es nur, wenn `hindernisse` leer ist und
   `personen.offen` zu den notierten Terminen passt. Ist die Zahl höher, wurde
   ein Konto gelöscht, von dem niemand weiß: erst klären.
3. **Freigabe** der Betriebsverantwortung mit genau dieser Zahl. Keine eigene
   Sicherung davor anlegen: Die tägliche reicht, und jede weitere enthielte die
   Angaben noch einmal.
4. **Schwärzen:** `SCHWAERZUNG_MODUS=schwaerzen` und `SCHWAERZUNG_ERWARTET=<Zahl>`
   setzen, denselben Commit erneut ausrollen. Das Konto läuft weiter; am Ende
   sperrt das Aufräumen einzelne Tabellen für Sekunden, Anmeldungen warten so
   lange. Ruhige Uhrzeit wählen.
5. **Prüfen:** `ergebnis` lautet „<Zahl> geschwärzt, keine Reste“. Das Werkzeug hat
   dann jede Tabelle nach Adressen, Telefonnummer und Passwort-Hashes der Person
   durchsucht. Danach einmal selbst anmelden.
6. **Dienst löschen**, Zeile im Betriebsprotokoll: Zahl der Personen und Commit,
   kein Name, keine Kennung.

### Das Werkzeug hält an

Ein Hindernis bei einer Person hält den ganzen Lauf an, bevor etwas geschrieben
ist. Jede Person hat eine eigene Transaktion; die Meldungen nennen nie Werte.

| Meldung                                                             | Bedeutet                                                                      | Tun                                                                                                                                        |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `ohne Regel: …`, `nicht genutzter Anmeldeweg: …`                    | ZITADEL schreibt etwas, wofür es keine Regel gibt, etwa nach einem Update     | Im Quelltext der laufenden Version nachsehen, was darin steht, Regel und Test in `konto/schwaerzung/` ergänzen, per PR                     |
| `offener Auftrag in queue.river_job`                                | Mail oder Meldung an eine App steht noch aus                                  | Zehn Minuten warten, Probe wiederholen. Bleibt es dabei: R3, die App oder der Mailversand antwortet nicht                                  |
| `Zeile in eventstore.fields`, `Konto ohne bekanntes Anlageereignis` | Die Daten sehen anders aus, als das Werkzeug erwartet                         | Nicht von Hand ändern. Ursache klären, Werkzeug anpassen                                                                                   |
| `erwartet …, offen …: nichts geändert`                              | Seit der Probe ist eine Person fällig geworden oder schon geschwärzt          | Neue Probe, neue Freigabe                                                                                                                  |
| `Reste gefunden, nichts geändert`                                   | Ein Wert der Person steht auch in einer Tabelle, die das Werkzeug nicht kennt | Die genannte Tabelle ansehen, Werkzeug anpassen. Diese Person ist unverändert                                                              |
| `… geschwärzt, dann Abbruch` mit `Datenbankfehler` oder `pg_stats`  | Die genannte Zahl ist erledigt, der Rest oder das Aufräumen fehlt             | Probe wiederholen und mit deren Zahl neu starten, auch wenn sie 0 ist: Das holt das Aufräumen nach. `55P03` heißt, eine Tabelle war belegt |

### Fristen bestehender Konten

Auch bei Konten, die es weiter gibt, sammelt sich im Ereignisspeicher etwas an,
das niemand mehr braucht. Dasselbe Werkzeug entfernt es mit
`SCHWAERZUNG_UMFANG=bestand`. Ohne diese Angabe gilt `geloescht`, also alles oben.

| Was                                                                       | Frist   | Beginnt                                                                      | Warum so lange                                                                                                                                                                                                             |
| ------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Passwort-Hash, den ein neuerer ersetzt hat                                | 7 Tage  | mit dem Ersetzen                                                             | Er dient nichts mehr, auch nicht der Missbrauchserkennung: Dass und wann gewechselt wurde, bleibt stehen. Die Woche ist nur Abstand zum laufenden Betrieb                                                                  |
| IP-Adresse und Browser einer beendeten Sitzung und der Token daraus       | 30 Tage | mit Abmeldung oder Ablauf; bei Token, wenn auch das Erneuern nicht mehr geht | Wer einen fremden Zugriff bemerkt, meldet ihn meist binnen Wochen. Dann zeigen sie, von wo er kam. Die Protokolle der Dienste reichen auch nur 30 Tage zurück, danach gibt es nichts mehr, womit man sie abgleichen könnte |
| dasselbe bei einer Sitzung, zu der kein Konto feststeht                   | 7 Tage  | mit dem letzten Ereignis, nie vor dem Ablauf                                 | Die Woche reicht, um eine Störung oder gehäufte Fehlversuche zu untersuchen. Einen Vorfall, den eine Person melden könnte, gibt es nicht                                                                                   |
| eingegebene Adresse in einer Anmeldeanfrage, die nie zur Anmeldung führte | 7 Tage  | mit dem letzten Ereignis                                                     | Wie oben. Dazu kommt: Die Adresse kann jemandem gehören, der hier gar kein Konto hat                                                                                                                                       |

**Unberührt bleiben** das gültige Passwort, laufende Sitzungen und Token, die Art und
der Zeitpunkt jedes Ereignisses und gelöschte Konten (für sie gilt die Bedenkzeit
oben). Am Quelltext von v4.20.5 geprüft und in `konto-e2e.yml` gegen einen echten
ZITADEL belegt:

- Eine **Passworthistorie** gibt es nicht. ZITADEL prüft nur gegen den jüngsten
  Hash; der neue darf auch heute schon einem früheren gleichen.
- Bei **laufenden Sitzungen** liegt das Ende in der Zukunft, ihre Frist hat also noch
  nicht begonnen. Eine beendete nimmt ZITADEL nicht wieder auf, und zum Erneuern
  eines Tokens liest es IP-Adresse und Browser nicht.
- Auch eine **abgebrochene Anmeldung** kann eine Sitzung hinterlassen, etwa wenn jemand
  die Abfrage seines Passkeys schließt. Steht das Konto dazu fest, gelten die 30 Tage: Die
  Person könnte den Versuch melden.
- **Neuaufbau der Tabellen:** Gerät und eingegebene Adresse dürfen fehlen. Beim Hash
  steht ein Platzhalter, weil ZITADEL daran erkennt, ob ein Konto ein Passwort hat.
  Anmelden kann sich damit niemand.

**Wann:** einmal im Monat, am besten zusammen mit einer fälligen Schwärzung. Eine
Angabe ist also spätestens einen Monat nach Ablauf ihrer Frist weg, in Sicherungen
89 Tage später. Es gelten dieselben Sperren und dieselbe Freigabe wie oben: **kein
Ernstlauf vor der gelungenen Wiederherstellungsprobe.**

**Ausführen** wie oben, mit diesen Unterschieden:

1. Zusätzlich `SCHWAERZUNG_UMFANG=bestand` setzen. Ein Lauf erledigt nur einen Umfang.
2. In der Probe zählen `zuAendern.gesamt` und `stichtag`. `fristLaeuft` nennt, was noch
   wartet, `sitzungenOhneAblauf` Sitzungen, die ohne Abmeldung nie enden. Die Anmelde-App
   gibt jeder Sitzung einen Ablauf mit; steht dort etwas anderes als 0, hat sie jemand an
   ihr vorbei angelegt.
3. Für den Ernstlauf beides unverändert übernehmen: `SCHWAERZUNG_ERWARTET=<gesamt>` und
   `SCHWAERZUNG_STICHTAG=<stichtag>`. So ändert er genau das, was freigegeben ist, auch wenn
   inzwischen weitere Fristen abgelaufen sind.
4. `ergebnis` lautet „<Zahl> geändert, keine Reste“. Alles geschieht in einer
   Transaktion: ganz oder gar nicht. Danach selbst an- und abmelden.
5. Beim Löschen des Dienstes nur Zahlen und Commit ins Betriebsprotokoll.

Meldungen, die es nur hier gibt:

| Meldung                                                                                         | Bedeutet                                                                              | Tun                                                                                                                                    |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `ohne Regel: … (ohne Frist)`                                                                    | Hash, Gerät oder Adresse steht in einem Ereignis, wo sie hier nie stand               | Im Quelltext nachsehen, ob die Angabe dort noch gebraucht wird, Frist in `fristen.mjs` ergänzen                                        |
| `Tabelle ohne Regel: …`, `Tabelle fehlt: …`                                                     | ZITADEL hat nach einem Update eine Tabelle neu angelegt                               | Neuen Namen in `bestand.mjs` eintragen, die Probe in CI laufen lassen                                                                  |
| `Reihenfolge der Passwort-Hashes nicht eindeutig`, `Jüngster Passwort-Hash ist ein Platzhalter` | Es steht nicht fest, welches Passwort gilt                                            | Nicht weiterlaufen lassen. Beim Platzhalter kann sich die Person nicht anmelden: Passwort zurücksetzen lassen, dann die Ursache klären |
| `Dauer nicht lesbar`, `Anfang eines Ablaufs fehlt`                                              | Ein Ablauf sieht anders aus als erwartet                                              | Nicht von Hand ändern. Ursache klären, Werkzeug anpassen                                                                               |
| `erwartet …, offen …`, `seit der Zählung verändert`                                             | Zahl oder Stichtag stammen nicht aus derselben Probe                                  | Neue Probe, neue Freigabe                                                                                                              |
| `Datenbankfehler 40001`                                                                         | ZITADEL hat im selben Moment dieselbe Zeile geändert                                  | Nichts geändert. Mit denselben Angaben noch einmal starten                                                                             |
| `Ein gültiger Passwort-Hash wäre verändert`, `Nach dem Ändern noch etwas offen`                 | Die eigene Gegenprobe des Werkzeugs schlägt an                                        | Nichts geändert. Fehler im Werkzeug: Ursache klären, Test ergänzen                                                                     |
| `… geändert, Aufräumen abgebrochen`                                                             | Die Ereignisse sind geändert, alte Fassungen liegen noch in den Dateien der Datenbank | Neue Probe und mit deren Zahl und Stichtag noch einmal starten, auch wenn sie 0 ist                                                    |

### Was in Sicherungen bleibt

Sicherungen von `konto-db` aus der Zeit vor der Schwärzung enthalten die Angaben
weiter und lassen sich nicht einzeln ändern. Sie laufen von selbst aus: tägliche
nach 6, wöchentliche nach 27 und monatliche nach 89 Tagen, Point-in-Time
Recovery nach etwa vier Wochen. **Spätestens 89 Tage nach der Schwärzung** ist die
letzte Kopie weg, also gut dreieinhalb Monate nach der Löschung. Das gilt nur, wenn

- von Hand angelegte Sicherungen und nach R4 abgehängte Laufwerke von `konto-db`
  binnen derselben 89 Tage gelöscht werden, denn für sie gibt es keinen
  Zeitplan, und
- eine Wiederherstellung die Angaben nicht zurückholt: Nach R4 am selben Tag die
  Probe laufen lassen. Konten, deren Löschung im wiederhergestellten Stand steht,
  zählt sie wieder als offen, sobald deren 14 Tage um sind. Konten, die danach
  gelöscht wurden, sind erneut zu löschen; ihre Bedenkzeit beginnt neu.

Die Protokolle der Dienste gehören nicht dazu, sie laufen nach höchstens 30 Tagen
aus.
