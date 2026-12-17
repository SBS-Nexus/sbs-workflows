# Sicherung und Wiederherstellung

Stand: 10. Dezember 2026 · Teil von E10 (`ENT-B11`)

Das Tor `ENT-B11` schließt sich erst mit einem **datierten Protokoll einer
gelungenen Wiederherstellung**. Diese Seite beschreibt, was dafür bis dahin
steht, was am 17.12.2026 eingeschaltet wird und wie die Probe abläuft.

## Ist-Zustand (geprüft am 10.12.2026)

Der Railway-Workspace ist im Hobby-Tarif. Dort gibt es weder Sicherungen von
Hand noch Zeitpläne. Geprüft über die Railway-API, je Datenbank:

| Datenbank       | Postgres | Laufwerk belegt (von 5 GB) | Sicherungen | Zeitpläne | Point-in-Time Recovery |
| --------------- | -------- | -------------------------- | ----------- | --------- | ---------------------- |
| `konto-db`      | 17       | 247 MB                     | keine       | keine     | aus                    |
| `lernpfade-db`  | 18       | 163 MB                     | keine       | keine     | aus                    |
| `aipfad-db`     | 18       | 175 MB                     | keine       | keine     | aus                    |
| `pythonpfad-db` | 18       | 174 MB                     | keine       | keine     | aus                    |
| `sqlpfad-db`    | 18       | 170 MB                     | keine       | keine     | aus                    |

Ein Datenverlust heute wäre endgültig. Deshalb bleiben bis zur Probe gesperrt:
der Ernstlauf der Aufbewahrung (`RETENTION_MODE=execute`, E6.5), das
Löschen von Konten (`FEATURE_KONTO_LOESCHEN`, E04C) und im gemeinsamen Konto
die Schwärzung gelöschter Konten samt den Fristen bestehender
([R8](RUNBOOKS.md#r8-gelöschtes-konto-schwärzen)).

Bewusst ohne Sicherung:

- **`sqlpfad-mssql`** hat kein Laufwerk (SQL Server stürzt auf dem
  Railway-Laufwerk ab, `sqlpfad/docs/SQL-RUNNER.md`). Die Übungsdatenbanken
  entstehen aus dem Lehrplan neu.
- **Railway-Variablen** sind keine Daten, aber ohne sie läuft nichts. Fast
  alle lassen sich beim jeweiligen Anbieter neu erzeugen (R5 in
  [`RUNBOOKS.md`](RUNBOOKS.md)). Die Ausnahme ist der **Masterkey von
  ZITADEL**: Ohne ihn ist eine Kopie von `konto-db` wertlos. Er muss außerhalb
  von Railway liegen (Passwortmanager der Betriebsverantwortung).

## Ziele

| Ziel                         | Wert                                                             | Begründung                                                                     |
| ---------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Höchster Datenverlust (RPO)  | 24 Stunden; für `konto-db` und `lernpfade-db` Minuten            | Konten und Abrechnung sind nicht nachzuerfassen, Lernfortschritt zur Not schon |
| Höchste Ausfallzeit (RTO)    | 4 Stunden je Datenbank                                           | wird mit der Probe gemessen; ohne Messung ist der Wert nur ein Vorsatz         |
| Aufbewahrung der Sicherungen | 6 Tage täglich, 27 Tage wöchentlich, 89 Tage monatlich           | Railway-Vorgabe für die drei Zeitpläne                                         |
| Probe                        | vierteljährlich und nach jedem Wechsel der Postgres-Hauptversion | eine einmal gelungene Wiederherstellung sagt nichts über die nächste           |

## Was am 17.12.2026 eingeschaltet wird

Der Wechsel auf Railway Pro ist beschlossen; den Tarif stellt die
Betriebsverantwortung selbst um. Danach, in dieser Reihenfolge:

1. **Zeitpläne täglich, wöchentlich und monatlich** für alle fünf
   Datenbanken. Datenbanken aus Railways Vorlagen bekommen sie im Pro-Tarif von
   selbst; nachsehen und fehlende ergänzen.
2. **Eine Sicherung von Hand** je Datenbank, damit nicht bis zum ersten
   Tageslauf gewartet wird.
3. **Point-in-Time Recovery** für `konto-db` und `lernpfade-db`. Railway
   archiviert dann laufend und stellt auf eine Sekunde genau wieder her, in
   einem **neuen** Dienst neben dem alten, etwa vier Wochen zurück. Abgerechnet
   wird über die vorhandenen Zähler für Speicher, ohne eigene Gebühr.
4. **Die Probe** nach dem Abschnitt unten.
5. Danach erst die Freigaben, die auf Sicherungen warten (E6.5, E04C, R8).

### Offene Entscheidung: eine Kopie außerhalb von Railway

Railway-Sicherungen lassen sich nur im selben Projekt und derselben Umgebung
wiederherstellen, und wer ein Laufwerk löscht, löscht seine Sicherungen mit.
Gegen den Verlust des Projekts oder des Zugangs helfen sie nicht.

**Empfehlung:** wöchentlich ein logischer Abzug (`pg_dump`) aller fünf
Datenbanken, verschlüsselt mit einem Schlüssel, der nicht in Railway liegt,
in einem Objektspeicher in der EU bei einem zweiten Anbieter. Naheliegend ist
Scaleway (Paris), weil Scaleway schon für die Mails des Kontos unter Vertrag
ist. Das kostet wenige Cent im Monat, braucht aber einen Nachtrag in
Datenschutzerklärung und AVV (Zweck „Sicherungskopie" bei Scaleway) und einen
Schlüssel, den nur die Betriebsverantwortung hat. Entschieden wird das vor dem
Bau; bis dahin gilt: kein Abzug verlässt Railway.

## Die Wiederherstellungsprobe

**Ziel:** belegen, dass aus einer Railway-Sicherung genau der gesicherte
Stand zurückkommt, und messen, wie lange das dauert – ohne eine laufende
Datenbank anzufassen.

**Warum auf einer Wegwerfdatenbank:** Railway spielt eine Sicherung immer in
den Dienst zurück, zu dem sie gehört (neues Laufwerk, Tausch beim nächsten
Ausrollen). Eine Probe an `lernpfade-db` selbst würde den Hub zurücksetzen.
Deshalb läuft die Probe an einer Kopie in einem eigenen Dienst `probe-db`.

**Ablauf** (je Schritt Uhrzeit notieren)

1. **Kopie anlegen.** Dienst `probe-db` aus Railways Postgres-Vorlage im
   selben Projekt, gleiches Image wie die Quelle (`postgres-ssl:18`). Am
   Dienst eine Variable `QUELLE_URL` als Referenz
   `${{lernpfade-db.DATABASE_URL}}` anlegen – so berührt kein Passwort die
   Kommandozeile.
2. **Befüllen** im Dienst selbst, nur lesend an der Quelle:

   ```bash
   railway ssh --service probe-db -- sh -c 'pg_dump -Fc "$QUELLE_URL" | pg_restore --no-owner -d "$DATABASE_URL"'
   ```

3. **Zählung A:** `docs/betrieb/zaehlung.sql` an der Kopie. Ergebnis
   aufheben.
4. **Sicherung von Hand** an `probe-db` anlegen und abwarten, bis sie fertig
   ist.
5. **Verändern:** eine Tabelle `probe_marke` mit einer Zeile anlegen. Zählung B
   muss sich in genau dieser Zeile von A unterscheiden.
6. **Wiederherstellen:** die Sicherung aus Schritt 4 zurückspielen, den
   vorbereiteten Tausch ausrollen. Zeit vom Klick bis „bereit" messen.
7. **Zählung C:** muss Zeile für Zeile gleich A sein, `probe_marke` gibt es
   nicht mehr.
8. **Point-in-Time** (wenn an): `lernpfade-db` auf einen Zeitpunkt von vor
   einer Stunde in einen neuen Dienst wiederherstellen, dort Zählung; der
   Unterschied zur Quelle darf nur Zeilen betreffen, die in dieser Stunde
   entstanden. Danach den neuen Dienst löschen.
9. **Aufräumen:** `probe-db` mit Laufwerk und Sicherungen löschen. Die Variable
   mit der Referenz verschwindet mit dem Dienst.
10. **Protokoll** als `docs/betrieb/wiederherstellung/<datum>.md` nach der
    Vorlage unten und eine Zeile im [Betriebsprotokoll](PROTOKOLL.md).

**Danach `konto-db`:** Die gleiche Probe mit einer Kopie von `konto-db`
(Postgres 17, also `probe-db` mit `postgres-ssl:17`) zeigt, dass die Daten
zurückkommen. Dass das Konto damit
**läuft**, zeigt sie nicht: Dafür startet ein Wegwerf-ZITADEL mit demselben
Image und dem Masterkey gegen die Kopie und muss `/debug/ready` melden. Das
ist die zweite Probe, weil sie den Masterkey außerhalb von Railway
voraussetzt.

### Vorlage für das Protokoll

```markdown
# Wiederherstellungsprobe <datum>

- Quelle: <datenbank>, Postgres <version>, <größe>
- Sicherung: <id>, angelegt <uhrzeit>, Größe <…>
- Freigegeben von: <rolle>, durchgeführt von: <rolle>

| Schritt                      | Uhrzeit (UTC) | Ergebnis                     |
| ---------------------------- | ------------- | ---------------------------- |
| Kopie angelegt und befüllt   |               |                              |
| Zählung A                    |               | <n> Tabellen, <summe> Zeilen |
| Sicherung fertig             |               |                              |
| Marke gesetzt, Zählung B     |               |                              |
| Wiederherstellung angestoßen |               |                              |
| bereit                       |               | Dauer <min>                  |
| Zählung C gleich A           |               | ja/nein                      |
| aufgeräumt                   |               |                              |

Abweichungen und Lehren: …
```

## Was die Probe nicht ersetzt

Eine gelungene Probe zeigt, dass Railway zurückspielen kann. Ob die Folgen
für die Anwendung beherrscht sind – Konten ohne Gegenstück, nachzuholende
Stripe-Ereignisse, beendete Sitzungen –, steht in R4 der
[Runbooks](RUNBOOKS.md) und wird bei der ersten echten Wiederherstellung
mitgeprüft.
