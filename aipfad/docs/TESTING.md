# Testing

Teststrategie und aktueller, tatsächlich verifizierter Stand (nicht
Zielbild — was hier steht, wurde beim Schreiben ausgeführt und ist grün).

## Ebenen

```bash
npm run test:unit          # Domainlogik, keine I/O — Millisekunden
npm run test:integration   # Server-Dienste gegen echte PostgreSQL-Testdatenbank
npm run test:e2e           # Playwright gegen den Produktionsbuild
npm run perf:rate-limit    # Zusatzaufwand der Ratenbegrenzung, gegen echte Datenbank
npm run verify              # typecheck + lint + content:validate + unit + build
```

### Unit-Tests — 533 bestehen

`tests/unit/` (19 Dateien): `mastery.test.ts`, `spaced-repetition.test.ts`,
`retention-runner.test.ts`, `cron-auth.test.ts`, `env.test.ts`,
`audit-actions.test.ts`, `audit-redaction.test.ts`,
`hint-ladder.test.ts`, `placement.test.ts`, `grade.test.ts`,
`content-validation.test.ts`, `rate-limit.test.ts`, `terminal.test.ts`,
`eintraege.test.ts` sowie die Git-Domäne aus Ausbaustufe 2
(`git-branches`, `git-merge-conflict`, `git-schalter`,
`git-working-tree`, `grade-git-kinds`). Reine Domainlogik ohne Datenbank — deckt
Kompetenzberechnung (inkl. Deckelung nach gesehener Lösung, abnehmender
Ertrag, Gerüst-Stufen-Faktoren), Wiederholungsplanung, Hinweisleiter-Sperren,
Einstufungslogik, Bewertung je Aufgabentyp (inkl. Verbot von
Floskel-Rückmeldungen) und die tatsächlich seed-fertigen Inhalte selbst ab
(Zyklenfreiheit, Platzhaltererkennung, Mindestanzahl Reflexionsfragen).

### Integrationstests — 145 bestehen

`tests/integration/`: `auth.test.ts`, `audit.test.ts`,
`content-publication.test.ts`, `exercise-service.test.ts`,
`lesson-progress.test.ts`, `onboarding-placement.test.ts`,
`path-service.test.ts`, `rate-limit.test.ts`, `retention.test.ts`,
`retention-route.test.ts`, `stage2-git.test.ts` — gegen eine echte, separate
PostgreSQL-Testdatenbank (`TEST_DATABASE_URL`, per Docker-Compose auf
Port 5433 wie die Entwicklungsdatenbank, eigene Datenbank `aipfad_test`
innerhalb desselben Containers).

`auth.test.ts` deckt ab: Passwort-Hash wird korrekt verifiziert, eindeutiger
Index auf `email` wird durchgesetzt, `onDelete: Cascade` entfernt abhängige
Sitzungen beim Löschen eines Kontos.

`rate-limit.test.ts` deckt die gemeinsame Ratenbegrenzung ab (E03) — und zwar
das, was sich nur gegen eine echte Datenbank zeigt: dass vierzig gleichzeitige
Versuche auf denselben Schlüssel zusammen genau das Limit ausschöpfen und
nicht mehr; dass ein **zweiter, frisch gestarteter Serverprozess** den Zähler
des ersten sieht, statt bei null zu beginnen; dass zwei solche Prozesse
gleichzeitig die Grenze zusammen nicht überschreiten; dass bei unerreichbarer
Datenbank abgewiesen und nicht durchgelassen wird; dass die Tabelle den
Schlüssel nur als Digest trägt und außer Digest, Zeitpunkten und Ablauf keine
Spalte hat; und dass das Aufräumen gedeckelt ist und abgelaufene Zeilen
wirklich verschwinden.

Ein Test hält das Abnahmekriterium "kein unbegrenztes Tabellenwachstum"
unmittelbar fest: "räumt schon bei wenigen Anfragen auf, auch in einem frisch
gestarteten Prozess". Er legt zehn abgelaufene Zeilen an, führt DREI ganz
normale Entscheidungen aus — weit unter hundert — und erwartet danach genau
vier übrige: aufgeräumt wurde, und zwar gedeckelt. Eine lebende Zeile bleibt
unangetastet. Danach führt ein frisch gestarteter Kindprozess EINE Entscheidung
aus und räumt weitere zwei ab; das ist der Teil, der über Prozessgrenzen hinweg
gilt und nicht von einem Zähler im Arbeitsspeicher abhängt.

Der Test ist deterministisch (die abgelaufenen Zeilen tragen Ablaufzeitpunkte
im Jahr 2000 und sind damit sicher die ältesten der Tabelle) und schlägt unter
der Vorgängerfassung fehl: Dort räumte nur jede hundertste Anfrage auf, drei
Entscheidungen bewirkten nichts, und die Zusicherung war "expected 10 to be 4".

Ein zweiter Test prüft, was der erste ausdrücklich nicht prüft: ob die Abfuhr
auch unter GLEICHZEITIGEN Entscheidungen über der Zufuhr bleibt. Zwanzig
gleichzeitige Entscheidungen auf frischen Schlüsseln legen zwanzig Zeilen an;
mindestens zwanzig abgelaufene müssen verschwinden. Eine frühere Fassung ohne
jede Sperrklausel in der Auswahl scheiterte daran: gegen zwanzig angelegte
Zeilen wurden in drei Läufen nur 32, 10 und 12 entfernt, wo vierzig möglich
gewesen wären. Tragend ist die Sperrklausel selbst — `FOR UPDATE` allein
genügt bereits —, nicht `SKIP LOCKED`; hier stand zuvor das Gegenteil.

Ein dritter Test hält fest, dass die Ratenbegrenzung unter dauerndem,
aggressivem Aufräumen antwortfähig bleibt. Sein Löschlauf ist adversariell:
Er nimmt einen Vergleichszeitpunkt in der Zukunft und trifft damit auch
LEBENDE Zeilen, was die Produktion nicht kann. Geprüft wird deshalb, dass
jede Anfrage entweder eine wohlgeformte Entscheidung liefert ODER mit
`RateLimitUnavailableError` sperrt — nichts hängt, nichts zählt still falsch.

Zur Abdeckung des Neu-Ansatzes (`HOECHSTENS_ANLAEUFE`) gehört eine ehrliche
Einschränkung: Der adversarielle Löschlauf KANN die Wiederholschleife bis zur
Abweisung treiben, tut das aber nicht verlässlich. Gemessen wurden bei fünf
Läufen insgesamt 150 Anfragen mit genau einer Erschöpfung; eine unabhängige
Prüfung sah bei ebenfalls 150 Anfragen keine. Mit `HOECHSTENS_ANLAEUFE = 1`
bestehen die Tests deshalb weiterhin — Sperren ist in diesem Szenario ein
zulässiges Ergebnis. Der Test belegt robuste Antwortfähigkeit unter dem
adversariellen Löschlauf, nicht die Wirksamkeit einer bestimmten Zahl von
Neu-Anläufen.

### Aufbewahrung (E04A)

Die Aufbewahrung ist auf drei Dateien verteilt, entlang dessen, was sich wo
überhaupt zeigen lässt.

`tests/unit/retention-runner.test.ts` prüft die Orchestrierung mit
EINGESCHLEUSTEN Regeln, ohne Datenbank: dass Zählen und Löschen denselben
Grenzwert bekommen und eine Mutation des `Date`-Objekts im Zählweg die
Löschgrenze nicht verändern kann; dass Frist 0 als abgeschaltet gilt und nicht als "alles
löschen" (`skipped-disabled` ist etwas anderes als "gelaufen, nichts
gefunden"); dass eine zweite angemeldete Regel mit eigener Frist läuft, ohne
das Ergebnis der ersten zu berühren; dass nach einem Regelfehler die
nachfolgenden Regeln weiterlaufen, der Lauf aber `partial-failure` meldet;
und dass bei einem erst im Löschschritt auftretenden Fehler die bereits
bekannten Frist-, Grenz- und Kandidatenwerte im Bericht erhalten bleiben.

Zwei Prüfungen richten sich gegen Fehler, die der Rahmen selbst machen
könnte. Eine negative oder nicht ganzzahlige Frist wird abgewiesen, bevor
eine Grenze entsteht: Negativ hieße eine Grenze in der Zukunft, auf die jede
Zeile passt, und der Rahmen darf sich dabei nicht darauf verlassen, dass
`env.ts` das schon abfängt — `retentionDays()` gehört der Regel, nicht der
Umgebung. Und `durationMs` wird gegen einen Lauf geprüft, der messbar Zeit
kostet; die frühere Prüfung `>= 0` traf auf jede Differenz zweier Uhrstände
zu und blieb auch dann grün, wenn der Wert fest auf 0 verdrahtet wurde.

Die Regeln sind eingeschleust, weil beides anders kaum zu zeigen wäre: Einen
Teilfehler mit echten Tabellen verlässlich herbeizuführen ist schwer, und
eine zweite produktive Datenart nur für einen Test zu erfinden wäre teurer
als die Eigenschaft, die sie belegen soll.

`tests/unit/retention-limit.test.ts` prüft die Sicherheitsbremse als reine
Rechnung.

`tests/integration/retention.test.ts` prüft gegen echte Zeilen, was nur dort
sichtbar wird. `ATTEMPT_RETENTION_DAYS` ist im Integrationstest-Setup fest
auf 365 Tage gepinnt, damit eine lokale `.env` die Testgrenze nicht verändert: Der Trockenlauf zählt eine Zeile und lässt beide stehen; der
Ernstfall entfernt genau die zu alte; ein zweiter Ernstfall meldet
`deletedCount: 0`; zwei gleichzeitige Läufe entfernen zusammen genau die
alten Zeilen und scheitern nicht; und die Grenze liegt bei `createdAt <
cutoff` — derselbe Datensatz liefert im Trockenlauf genau einen Kandidaten und
im anschließenden Ernstfall genau eine Löschung; eine Zeile GENAU auf der
Grenze bleibt stehen (`lt`, nicht `lte`, unverändert aus der
Vorgängerfassung übernommen).

### Auditgrundlage (E07)

`tests/unit/audit-actions.test.ts` hält das Verzeichnis der prüfpflichtigen
Vorgänge zusammen: genau sechzehn, jede Bezeichnung nur einmal, zu jeder
genau ein Eigentümerpunkt, und keine Bezeichnung mit Eigentümer „E07" — E07
liefert die Grundlage, nicht die Ereignisse. Seit E07b verlangt er zudem,
dass jeder Fundamentvorgang einen Ort hat, der ihn schreibt (AIPfad oder
Hub), und dass `IM_HUB_GESCHRIEBEN` genau die Schlüssel aus
`lernpfade/src/server/organisation/pruefpflicht.ts` nennt; die Datei wird
dafür als Text gelesen. Deshalb läuft diese Kette auch bei Änderungen an
genau dieser Datei des Hubs. Geprüft wird außerdem, dass
geerbte Eigenschaften (`toString`, `constructor`) nicht als gültige Vorgänge
durchgehen; dafür steht `Object.hasOwn` statt `in`.

`tests/unit/audit-redaction.test.ts` prüft die Schwärzung. Der Kern jeder
Prüfung ist derselbe: Der ursprüngliche Wert darf im Ergebnis nirgends mehr
vorkommen — deshalb wird gegen die serialisierte Ausgabe geprüft und nicht
nur gegen einzelne Felder; ein Feldvergleich übersähe eine Kopie an anderer
Stelle. Abgedeckt sind verschachtelte Objekte, Objekte innerhalb von Arrays,
Groß- und Kleinschreibung, jedes einzelne der vierzehn verbotenen Felder
(einschließlich der deutschen Schreibweise `passwort`, die lange in Regel und
Prosa auseinanderliefen), die Grenze des Namensvergleichs — `userEmail` und
`accessToken` werden bewusst NICHT geschwärzt —,
sehr tiefe Verschachtelung, ein zyklischer Wert (die Funktion terminiert),
Werte, die kein gültiges JSON sind, und einen eigenen `__proto__`-Schlüssel
aus JSON. Dieser wird auch verschachtelt fail-closed abgewiesen: Der aktuelle
Prisma-JSON-Pfad verliert ihn vor JSONB, und eine Auditspur darf akzeptierte
Metadaten nicht still verkürzen. Zusätzlich werden verschachtelte `Date`-,
`Map`- und Klassenwerte sowie nicht aufzählbare oder Symbolschlüssel auch
unterhalb der Wurzel fail-closed abgewiesen, statt durch `Object.entries`
unbemerkt zu `{}` oder zu einer informationsärmeren Struktur zu werden.
Nicht-endliche Zahlen werden ebenfalls abgewiesen, bevor JSON sie zu `null`
macht; `-0` scheitert, bevor JSON es zu `0` normalisiert. Für Arrays sichern eigene Regressionen, dass nur dichte Standard-Arrays
ohne zusätzliche Eigenschaften akzeptiert werden; Löcher, Unterklassen,
Symbolschlüssel und sonstige Zusatzfelder scheitern fail-closed.

`tests/integration/audit.test.ts` prüft gegen echte Zeilen, was sich nur
dort zeigt. Die wichtigste Prüfung ist die Kontolöschung: Ein Konto wird
angelegt, eine Auditzeile mit seiner Akteurskennung geschrieben, das Konto
gelöscht — und die Zeile lebt weiter, mit unveränderter Kennung. Das belegt
die fehlende Kaskade, auf der E04C später aufsetzt. Daneben: Anfügen und
Lesen, Filter nach Akteur, Organisation und Vorgangsart sowie die Regression,
dass ein explizit leerer Filter nicht zu „kein Filter" wird, die
Organisationskennung als undurchsichtiges Abbild ohne Fremdschlüssel, und
dass Metadaten **gespeichert** geschwärzt sind — gelesen wird dafür direkt
an der Tabelle, am Dienst vorbei, denn entscheidend ist, was in der
Datenbank steht, nicht was der Rückgabewert zeigt —, und dass ein eigener
`__proto__`-Metadatenschlüssel mit eigener Meldung abgewiesen wird und
keine informationsärmere Auditzeile zurücklässt. Eine weitere Regression
übergibt einen verschachtelten `Date`-Wert und belegt gegen PostgreSQL, dass
der Dienst ihn abweist und keine Zeile schreibt, statt ihn als `{}` zu
persistieren. Dieselbe Datenbankprüfung weist `NaN`, `-0` und ein sparse Array
zurück und belegt, dass auch dabei keine informationsärmere Auditzeile
geschrieben wird. Eine erfundene
Vorgangsbezeichnung wird abgewiesen, und in der Zeile stehen weder Name noch
Adresse, nur die Kennung.

Vier Prüfungen belegen das Anfügen in der Transaktion des Aufrufers — über
den Dienst (`appendAuditEventInTransaction`), nicht über ein direktes
`tx.auditEvent.create`. Das Muster ist das, das E04C braucht: In einer
Transaktion wird ein Konto gelöscht und `ACCOUNT_DELETED` angefügt. Wird die
Transaktion nach beiden Schreibvorgängen absichtlich abgebrochen, bleibt
weder die Löschung noch die Auditzeile; dass die Zeile wirklich in dieser
Transaktion lag, zeigt sie selbst — innen sichtbar, über den globalen Client
noch nicht. Gelingt die Transaktion, sind beide festgeschrieben, mit
serverseitigem Zeitpunkt und geschwärzt gespeicherten Metadaten. Und eine
ungültige Auditeingabe rollt die Löschung mit zurück. Eine vierte Regression
weist den globalen Prisma-Client selbst dann zur Laufzeit ab, wenn der
Typecheck absichtlich umgangen wird, ebenso eine Hülle um sein Delegate
(`{ auditEvent: prisma.auditEvent }`), die den Typ ohne Cast erfüllt;
zusätzlich hält eine
`@ts-expect-error`-Zuweisung fest, dass derselbe Aufruf schon statisch
unzulässig ist. Gegenprobe beim Schreiben: Schreibt der Dienst dort über den
globalen Client statt über `tx`, scheitert die Abbruchprüfung.

Siebzehn Prüfungen sichern die Grenzen des Dienstes selbst: dass ein
fehlendes oder falsches `tx` (`undefined`, `null`, eine Kennung, `{}`, der
Kontext des Aufrufers) mit eigener
Meldung statt eines Laufzeitfehlers samt Wert abgewiesen wird, dass
Fehlermeldungen einzeilig und speicherbar bleiben (kein Zeilenumbruch —
auch kein U+2028/U+2029 oder NEL — aus
fremdem Text, kein beim Kürzen halbiertes Ersatzpaar), dass ein Lesefilter
wie beim Schreiben höchstens 200 Zeichen lang ist, dass eine
überlange Vorgangsbezeichnung in der Fehlermeldung gekürzt wird (die Meldung
kann in einem Log landen) und eine, die keine Zeichenkette ist, nur als ihre
Art erscheint (kein `String()` über fremde Inhalte; ebenso ein
Symbolschlüssel), dass Metadaten, die kein einfaches Objekt sind (`Map`,
Klasseninstanz, nicht aufzählbarer oder Symbolschlüssel), abgewiesen werden,
dass Zeichen, die PostgreSQL nicht
speichern kann (Nullzeichen, einzelnes Ersatzzeichen), in Kennungsfeldern,
Metadaten und Lesefiltern mit eigener Meldung abgewiesen werden — ein gültiges
Ersatzpaar nicht —, dass ein leeres oder vertauschtes Zeitfenster abgewiesen
wird statt ein falsches Negativ zu liefern, dass eine Zeitgrenze außerhalb der Jahre 1 bis 9999
abgewiesen wird, dass gespeicherte Metadaten, die kein Objekt sind, beim Lesen
auffallen und deren Kennung nur bereinigt in der Meldung erscheint, dass eine fehlende
Vorgangsbezeichnung „fehlt" heißt — auch bei einem geerbten Wert auf
`Object.prototype` — und gesetzte, aber leere Metadaten (`null`, `undefined`)
abgewiesen werden, dass die Metadatengröße und die Länge der Kennungsfelder
begrenzt sind — der Vertrag „knappe betriebliche Tatsachen" stand bis dahin
nur in der Prosa —, dass ein gesetztes, aber ungültiges Kennungsfeld beim
Anfügen abgewiesen wird (`actorUserId: undefined` würde sonst still zu „kein
Akteur"), dass ein unbekanntes Eingabefeld (`actorId` aus einem Spread)
abgewiesen wird und ein fehlendes `targetType` als „fehlt" gemeldet wird, dass
die Vorgangsbezeichnung genau einmal gelesen wird (ein Getter mit wechselndem
Wert schriebe sonst eine ungeprüfte), dass ein explizit leerer Akteurs- oder
Organisationsfilter nichts findet statt alles, dass ein unbekannter
Vorgangsfilter (`ACCOUNT_DELETE`, auch `''`) abgewiesen wird statt ein
falsches Negativ zu liefern, dass ein gesetzter, aber ungültiger Filter
(`undefined`, ein Prisma-Operator wie `{ not: 'x' }`, ein ungültiges Datum,
ein unbekannter — auch nicht aufzählbarer — Schlüssel, eine Klasseninstanz
oder `null`/`undefined` statt eines einfachen Objekts) einen Fehler wirft, statt die
Abfrage still auf fremde Zeilen auszuweiten, dass ein eigener Getter
einschränkt und wie `take` und eine Zeitgrenze mit überschriebenem `getTime`
genau einmal gelesen wird, dass ein Proxy mit widersprüchlichem `has` die
geprüfte Schlüsselliste nicht umgeht, und dass die gelesene Menge auch bei
unbrauchbarem Limit
gedeckelt bleibt; `Number('keine-zahl')` ist genau der Wert, den
`Number(searchParams.get('take'))` liefert.

Die Auditaufbewahrung wird gegen denselben Rahmen geprüft wie die
Versuchsdaten: Trockenlauf zählt und löscht nichts, der Ernstfall trifft
genau die zu alte Zeile, ein zweiter Ernstfall löscht nichts mehr. Zwei
weitere Prüfungen sind E07-eigen: dass ein Auditlauf keine `Attempt`-Zeile
anfasst (zwei Datenarten, zwei Fristen, zwei Variablen), und dass eine
scheiternde Auditregel die Attempt-Semantik gegen echte Zeilen nicht
verändert. Der allgemeine Teilfehlerfall selbst steht weiterhin im
Unit-Test und wird hier nicht wiederholt.

Dass die produktive Regelliste seit E07 genau `ATTEMPT_RETENTION` und
`AUDIT_RETENTION` enthält, hält `tests/integration/retention.test.ts` fest —
dort stand bis E07 `['ATTEMPT_RETENTION']`.

`tests/integration/retention-route.test.ts` prüft die Route: ohne Kopfzeile
401 und nichts gelöscht, falsches Geheimnis 401 und nichts gelöscht,
gültiges Geheimnis im Trockenlauf 200 ohne Löschung, im Ernstfall 200 mit
Löschung, zweiter Aufruf 200 mit `deletedCount: 0`, `Cache-Control:
no-store`, und weder Geheimnis noch Datensatzinhalte in der Antwort. Der
Teilfehlerfall ersetzt dafür die produktive Regelliste und belegt, dass die
Route dann mit 500 antwortet, während die nachfolgende Regel trotzdem läuft.

Ein Umstand, von dem die Isolation dieser Datei abhängt: `vitest.config.ts`
setzt `fileParallelism: false`. Der Test zum aggressiven Aufräumen leert die
Tabelle `rate_limit_buckets` absichtlich vollständig, und mehrere andere
Integrationsdateien schreiben dort hinein (über `submitAttempt`,
`revealNextHint`, `recordLabAttempt`). Ohne die serielle Ausführung — oder ohne
das `finally`, das den Löschlauf abwartet — griffe dieser Test in fremde
Dateien.

Die beiden Prozess-Tests starten `rate-limit-worker.ts` über `tsx` als echten
Kindprozess — zwei `PrismaClient` nebeneinander wären zwar zwei
Verbindungspools, aber ein Prozess mit gemeinsamem Modulzustand, und genau
dieser Modulzustand war das Problem, das E03 beseitigt. Sie brauchen deshalb
spürbar länger als die übrigen Tests.

Zwei Tests dort sind Regressionstests und sehen harmlos aus.

"hält eine eben erst geschriebene Zeile nicht für abgelaufen" würde in der CI
nie anschlagen. Vergliche das Aufräumen `expiresAt` gegen `now()` der
Datenbank, wäre es falsch: In der Spalte steht die UTC-Wanduhrzeit, `now()`
ist `timestamptz`, und beim Vergleich deutet PostgreSQL die Spalte mit der
Zeitzone der Sitzung. Auf einem Rechner in `Europe/Berlin` gilt damit jede
frisch geschriebene Zeile sofort als abgelaufen — um den Zonenversatz, eine
Stunde im Winter, zwei in der Sommerzeit — und würde mitten im Fenster
aufgeräumt. Die CI läuft in UTC, wo der Versatz null ist; dort wäre nichts zu
sehen.

Das liegt NICHT an der Spaltenart: Der Fehler tritt mit `timestamp` genauso
auf wie mit `timestamptz`. Tragend ist allein, dass der Vergleichszeitpunkt
aus der Anwendung kommt (`pruneExpiredBuckets()`).

"überspringt eine gesperrte Zeile, die gleichzeitig aufgefrischt wird" prüft
die HEUTIGE Wettlaufsicherung: Eine zweite, unabhängige Verbindung hält eine
abgelaufene Zeile mit `FOR UPDATE` fest; der Aufräumlauf muss sie wegen
`FOR UPDATE SKIP LOCKED` sofort überspringen und null Zeilen entfernen.
Anschließend wird die gesperrte Zeile auf einen lebenden Ablaufzeitpunkt
fortgeschrieben und muss bestehen bleiben.

Das zusätzliche `expiresAt`-Prädikat am äußeren `DELETE` bleibt als
defensive Redundanz bestehen. Es ist unter der aktuellen SKIP-LOCKED-Auswahl
nicht der Mechanismus dieses Tests: Entfernt man nur dieses Prädikat, bleibt
die Suite grün. Deshalb wird hier ausdrücklich KEINE eigenständige
Testabdeckung oder aktuelle Lasttragfähigkeit dieses zweiten Prädikats
behauptet.

`onboarding-placement.test.ts` deckt den Abschluss des Onboardings ab:
Abbruch vor der Transaktion, Abbruch MITTEN in ihr (die Kurse werden dafür
kurz auf `DRAFT` gesetzt, damit der Fehler erst nach dem Schreiben der
Nutzerzeile auftritt), Abweisung eines zweiten Durchlaufs, Trennung der
Konten und die Rückrechnung Punktzahl → Band. Dazu die Client-Grenze: Was
nach dem Abschluss zurückgegeben wird, ist Wort für Wort gegen die Fragen
geprüft und seine Schlüsselmenge abschließend aufgezählt — mit gemischt
richtigen und falschen Antworten, damit auch ein Feld auffällt, das der
Server nur im Fehlerfall anhängte.

### Datenauskunft und Kontolöschung (E04B, E04C)

`tests/integration/konto-daten.test.ts` legt zwei Personen mit je einer Zeile
in jedem personenbezogenen Modell an. Nachgebildet sind nur Cookies und
Weiterleitung; Sitzung, Passwortprüfung und die Prüfung der frischen
Anmeldung laufen echt.

- Die Auskunft enthält genau die als `PERSONENBEZOGEN` eingeordneten Modelle,
  keines leer, und das Verzeichnis deckt jedes Modell aus `Prisma.ModelName`
  ab. Spalten sind zusätzlich beim Typecheck vollständig entschieden.
- Kein Passwort-Hash, kein Sitzungstoken, kein CSRF-Wert und kein ID-Token
  steht in der Datei, ebenso nichts von der zweiten Person.
- Ohne Sitzung gibt es keine Auskunft; mit Sitzung schreibt sie genau ein
  `PERSONAL_DATA_EXPORTED`.
- Nach der Löschung hat jedes nutzereigene Modell keine Zeile der Person
  mehr. Ihre Auditzeilen bestehen weiter, `ACCOUNT_DELETED` mit Kennung und
  leeren Angaben. Die Cookies sind fort, die zweite Person ist unberührt.
- Falsches Wort, falsches Passwort und ausgeschalteter Schalter löschen
  nichts und schreiben kein `ACCOUNT_DELETED`.
- Mit dem gemeinsamen Konto zählt das Passwort nicht. Eine Sitzung ohne
  `auth_time` und eine elf Minuten alte Anmeldung reichen nicht, eine eine
  Minute alte reicht.

`e2e/profil.spec.ts` geht denselben Weg im Produktionsbuild mit lokaler
Anmeldung: Profil über „Mehr“, Axe-Prüfung, Download mit eigener Adresse und
ohne Passwort, falsches Passwort, Löschung, danach keine Anmeldung mehr.

### End-to-End — 37 bestehen, gegen den echten Produktionsbuild

`e2e/kernablauf.spec.ts` (Desktop): Registrierung → Onboarding → Pfad →
Lektion → Aufgabe einreichen → Kompetenz-Rückmeldung sichtbar → Lektion
abschließen → Fortschrittsseite zeigt Aktualisierung. Das ist derselbe Weg,
der während der Entwicklung manuell im Browser mit
`playwright-project`/Chrome verifiziert wurde (inklusive Kontrolle der
tatsächlich in der Datenbank gespeicherten `ConceptMastery`-Zeile).

`e2e/mobil.spec.ts` (Pixel-7-Viewport): Startseite und Navigation bleiben
auf einem schmalen Bildschirm bedienbar.

`e2e/onboarding-placement.spec.ts`: der Einstufungsablauf — überspringen,
vollständig beantworten, zurückgehen ohne Antwortverlust, und die Sperre
gegen ein Absenden mitten im Ablauf (mit Gegenprobe, dass das Absenden am
Ende durchkommt). Dazu: Nach dem Absenden springt der Fokus auf das
Ergebnis statt auf den Seitenanfang — für beide Ausgänge, mit und ohne
Einstufung. Dass dabei wirklich ein Rahmen gezeichnet wird, prüft der
beantwortete Weg, über die Tastatur ausgelöst (nach einem Mausklick bleibt
er richtigerweise aus). Der übersprungene Weg prüft nur Sprungpunkt und
Beschriftung. Die axe-Prüfung des Onboardings geht jetzt bis zum
Ergebnisbildschirm.

`e2e/accessibility.spec.ts`: axe-Prüfung je Seite. `e2e/stage2-git.spec.ts`
und `e2e/regression-codex-pr29.spec.ts` stammen aus Ausbaustufe 2.

Läuft gegen `npm run build && npm run start` auf Port 3101 (nicht gegen den
Entwicklungsserver) — bildet damit Server Components, Caching und die
Content-Security-Policy realistisch ab.

### Anmeldung über das gemeinsame Konto (E4.2) — gegen einen echten ZITADEL

`e2e-konto/zentrale-anmeldung.spec.ts` mit eigener Konfiguration
(`playwright.konto.config.ts`, ohne Wiederholungen) und Schalter `an`. Die
Gegenseite ist echt: ZITADEL v4.20.5 und die eigene Anmelde-App aus
`konto/login` per Docker Compose (`konto/pruefung/e2e/`). Eingerichtet wird
sie mit demselben Skript wie konto.lernpfade.net, Testkonten entstehen mit
zufälligen Passwörtern.

Fünf Abläufe:

1. Anmelden von einer geschützten Seite aus, Onboarding, Abmelden. Danach
   meldet weder AIPfad noch das Konto still wieder an, und beim Konto ist
   keine Sitzung aus dem Test offen.
2. Zweiter Besuch ohne Onboarding. Dann endet die Sitzung beim Konto von
   außen, und die Rückkanal-Abmeldung beendet die Sitzung in AIPfad.
3. Geht der Anmeldezustand unterwegs verloren (wie nach mehr als dreißig
   Minuten), startet AIPfad die Anmeldung selbst neu und landet auf `/pfad`
   statt auf der Hinweisseite.
4. Ein Konto mit unbestätigter Adresse kommt nur bis zur Bestätigungsseite.
5. `/registrieren` öffnet die Registrierung beim Konto.

Lokal:

```sh
export KONTO_E2E_DIR=$(mktemp -d)
docker build -t lernpfade/konto-login:e2e konto/login
konto/pruefung/e2e/starte.sh
# in aipfad/: Datenbank migrieren und befüllen, npm run build, dann
npx playwright test -c playwright.konto.config.ts
docker compose -f konto/pruefung/e2e/compose.yaml down -v
```

Gefunden hat die Strecke beim ersten Lauf zwei Fehler, die live gewesen
wären:

- `post_logout_redirect_uri` ging ohne Schrägstrich hinaus, registriert ist
  sie mit. ZITADEL lehnt das Abmelden dann ab.
- Kennt die Anmelde-App die Organisation, ergänzt ZITADEL fehlende Texte
  aus den eingebauten statt aus denen der Instanz. Die Bestätigungsseite
  zeigte deshalb „Benutzer verifizieren“ in Sie-Form. `einrichten.mjs` setzt
  die Texte jetzt auch für die Organisation.

## Was während der Entwicklung zusätzlich manuell verifiziert wurde

Über `playwright-project` (echter Chrome, kein Headless-Mock) wurden diese
Bildschirme tatsächlich gerendert und auf Konsolenfehler geprüft (Desktop
1280px und Mobil 390px): Startseite, Registrierung, Setup-Center,
Nachschlagen (inkl. funktionierender diakritik-toleranter Suche),
Wissenslandkarte (voller 17-Konzepte-Graph), Lernen/Bibliothek,
Onboarding-Formular, Pfad-Übersicht, alle vier Lektionsschritte inklusive
Aufgaben-Einreichung, Labs-Übersicht und das Tokenizer-Lab. In jedem Fall:
0 Konsolenfehler.

## Bekannte Lücken (ehrlich, nicht verschwiegen)

- `path-service` hat keine eigenen Integrationstests — er wird bisher nur
  über Onboarding und E2E mitgeprüft.
- `evaluatePlacement()` wird auf der Unit-Ebene mit Teilmengen geprüft,
  `finalisiereOnboarding()` dagegen nie: Das Schema ließe eine einzelne
  Antwort zu, die Oberfläche erzeugt das nicht, und die dann gespeicherte
  Punktzahl fiele irreführend niedrig aus.
- Die Rahmenprüfung liest `outlineStyle` und `outlineWidth`, nicht
  `outlineColor`. Ein von Hand geschriebenes `outline: 2px solid transparent`
  käme also durch, ohne dass etwas gezeichnet wird. (Tailwinds
  `outline-hidden` ist NICHT dieser Fall: Es setzt außerhalb von
  `forced-colors` `outline-style: none` und wird erkannt.)
- Keine Lastprüfung. Die Sperre gegen zwei gleichzeitige Abschlüsse ist mit
  genau zwei Vorgängen nachgestellt, nicht mit vielen.
- Die Messung von `npm run perf:rate-limit` läuft gegen eine Datenbank auf
  demselben Rechner. Sie beziffert eine Untergrenze, keine Produktionslatenz,
  und sie läuft nicht in der CI — sie ist ein Werkzeug zum Nachrechnen, kein
  Tor.

Drei Einträge standen hier, die es nicht mehr gibt: Der
Accessibility-Scan (`e2e/accessibility.spec.ts`, 8 axe-Prüfungen), das
Leistungsbudget (`perf-budget.json`, `scripts/pruefe-leistungsbudget.mjs`,
`npm run perf`) und der CI-Workflow (`.github/workflows/aipfad-ci.yml`)
sind vorhanden. Sie wurden angelegt, ohne dass diese Liste nachgezogen
wurde — eine Lückenliste, die erfundene Lücken nennt, ist schlimmer als
keine.

## Ausbaustufe 2 (Git & GitHub)

Die Zahlen unten sind ausgeführt, nicht geschätzt.

### Unit

Drei neue Domainmodule sind vollständig ohne Datenbank geprüft:

- `git-working-tree.test.ts` — die drei Orte und ihr Zusammenspiel.
  Kern der Prüfung sind die Stellen, an denen das Verständnis in der Praxis
  scheitert: dass `git add` eine Momentaufnahme macht, dass eine danach
  erneut geänderte Datei in BEIDEN Abschnitten steht, dass `git diff` ohne
  Zusatz nur die nicht vorgemerkten Änderungen zeigt, und dass ein Commit
  ausschließlich Vorgemerktes mitnimmt.
- `git-branches.test.ts` — Branch als Zeiger, Fast-Forward gegen
  Merge-Commit, Anordnung des Commit-Graphen. Ausdrücklich geprüft: Der
  hereingeholte Ast behält nach dem Merge seine eigene Zeile — sonst flacht
  der Graph genau dort ab, wo die Verzweigung erklärt werden soll.
- `git-merge-conflict.test.ts` — Marker lesen, je Stelle entscheiden, und die
  Reihenfolge auflösen → `git add` → `git commit`. Geprüft wird auch, dass
  ein Vormerken mit verbliebenen Markern abgelehnt wird: Git selbst prüft das
  nicht.
- `grade-git-kinds.test.ts` — die drei neuen Interaktionsformen, jeweils
  einschließlich der Zusicherung, dass die öffentliche Fassung keine
  Lösungsdaten enthält.

Die Inhaltsprüfung ist erweitert: Sie meldet destruktive Befehle ohne
Erklärung, widersprüchliche Wirkbereiche, im Lernstoff genannte Befehle ohne
Eintrag in der Referenz, Labs ohne Konzeptbezug und Textwände.

### Integration

`stage2-git.test.ts` prüft gegen die echte Datenbank, dass die neuen Inhalte
durch dieselbe Maschinerie laufen wie die der ersten Ausbaustufe: Bewertung,
Kompetenzfortschreibung, Wiederholungsplanung, Lektionsabschluss und die
Veröffentlichungskette über alle Ebenen.

### End-to-End und Accessibility

`stage2-git.spec.ts` deckt den Weg der lernenden Person ab: Module in der
Bibliothek finden, eine Lektion mit den neuen Aufgabenformen abschließen, die
drei Labs bedienen und den Fortschritt wiederfinden.

Der Axe-Gate ist um die neuen, interaktiven Bestandteile erweitert:
Commit-Graph, Git-Simulator, Konflikteditor, Einsortier- und
Interpretationsaufgabe. Bewusst als EIN Test über alle Seiten: Jede Anmeldung
legt ein Konto an, und die Registrierung ist absichtlich mengenbegrenzt — ein
Testlauf, der diese Grenze selbst reißt, prüft am Ende nur noch sich selbst.

### Visual QA

Gemessen statt betrachtet: Auf zehn Seiten und in drei Breiten (1280, 412 und
320 Pixel) wurde geprüft, dass die Seite nicht waagerecht überläuft und dass
kein Element breiter ist als der Bildschirm, ohne in einem eigenen
scrollbaren Behälter zu stecken. Zusätzlich unter Last: Commit-Graph nach
sieben Befehlen, Konflikteditor mit einer sehr langen eigenen Zeile,
Git-State-Lab nach mehreren Befehlen. Ergebnis: kein Überlauf.

## Stufe 9 (LP-10A, Embeddings & semantische Suche)

Ausgeführt am 2026-11-07 gegen eigene, synthetische Datenbanken im lokalen
Docker-Postgres (`aipfad_lp10a` für Build und E2E, `aipfad_lp10a_test` für
die Integrationstests).

### Unit

`tests/unit/retrieval-math.test.ts` (55 Tests): Skalarprodukt, Vektornorm
und Kosinusähnlichkeit gegen von Hand gerechnete Werte; Nullvektoren auf
beiden Seiten, unterschiedliche Dimensionen, NaN/±Infinity/Nicht-Zahlen,
Überlauf großer Komponenten (Wert bleibt berechenbar, ein nicht
darstellbarer Rechenweg wird als `UEBERLAUF` gemeldet); deterministischer
Tie-Break über die Kennung in Codepunkt-Reihenfolge, auch bei
Gleitkomma-Rauschen; Top-k-Grenzen; Schwelle; Precision/Recall mit `null`
für nicht definierte Werte; keine Mutation eingefrorener Eingaben.

`tests/unit/semantic-retrieval-content.test.ts`: vier Lektionen mit
gestuften Hilfen, jedes neue Konzept genau einmal eingeführt und über
`embedding` am Graphen, keine Anbieter- oder Preisangaben, jede Aufgabe mit
Musterlösung bestanden und mit falscher Antwort nicht; das Lab zeigt den
irreführenden Treffer, den fehlenden Treffer und den Treffer ohne
gemeinsames Wort; die in den Lektionen zitierten Scores stimmen mit dem
überein, was das Lab berechnet; 18 Negativfälle für die Lab-Konfiguration,
auch über `validateCourseGraph()`.

### Integration

`tests/integration/semantic-retrieval-lab.test.ts`: Seed von Modul, Konzepten
und Lab; Aufgaben durch die bestehende Bewertung; Abschluss über die
bestehende Server Action `recordLabCompletionAction` (nur die Sitzung ist
ersetzt), Zuordnung allein zum angemeldeten Konto, kein Abschluss ohne
Sitzung, unbekannter Lab-Slug abgewiesen ohne Schreibzugriff, kein stilles
Speichern ohne gültigen Zeitstempel, bestehende Abschlüsse unverändert,
alle bisherigen Labs weiter abrufbar; erneutes Seeden erhält Lab-Abschluss
und Lektionsfortschritt.

### Migration

`20261107120000_semantic_retrieval_lab` auf einer Datenbank im Stand des
Basis-Commits mit sieben Labs und sieben Lab-Abschlüssen eingespielt:
Enum erweitert, alle bestehenden Zeilen in `labs` und `lab_attempts`
zeilengenau identisch (Kennungen, Konfigurations-Hash, Ergebnis), ein
zweites `migrate deploy` ohne Wirkung, `migrate diff` ohne Drift.

### End-to-End

`e2e/stage9-retrieval.spec.ts` (5 Tests, Desktop-Projekt): Modul in der
Bibliothek, unbekannter Lab-Slug ergibt 404; eine Lektion samt teilweise
richtiger und richtiger Rechenaufgabe; das Lab mit Rangliste, Top-k,
Rechenweg, Suchbestand, beiden Entscheidungen, keinem Schreib- oder
Fremdaufruf vor dem Abschluss und gespeichertem Abschluss in `/labs`;
Bedienung allein mit der Tastatur; 375 px ohne horizontales Scrollen der
Seite; axe ohne serious/critical Befunde; keine Konsolenfehler.

Gesamtlauf: 54 von 55 bestanden. Der eine Fehler ist
`shell-navigation.spec.ts:129` („700 → 640 px: linke Kante im Bild"); er
tritt im unveränderten Basis-Commit 3da3dde mit derselben Signatur auf
(dort 3 von 4 grün, hier 3 von 4 grün) und betrifft keinen Code aus LP-10A.

Ein vollständiger E2E-Lauf legt 49 Konten an (vorher 44). Die
Registrierungsgrenze je Herkunft liegt bei 60 pro Stunde und wird in der
Datenbank gezählt — wer die Suite mehrfach innerhalb einer Stunde gegen
dieselbe Datenbank laufen lässt, trifft sie.

## Stufe 10 (LP-10B, RAG – Wissen mit Quellen nutzen)

Ausgeführt am 2026-11-08 gegen eigene, synthetische Datenbanken im lokalen
Docker-Postgres (`aipfad_lp10b` für Build und E2E, `aipfad_lp10b_test` für
die Integrationstests). Gesamtstand: 824 Unit-, 140 Integrations- und 59
E2E-Tests bestanden.

### Unit

`tests/unit/rag-domain.test.ts` (37 Tests): Chunk-Grenzen mit und ohne
Overlap, Abdeckung jedes Satzes, deterministische Chunk-Kennungen,
Quellzuordnung, Chunk-Vektor als Summe, Wort-Einheiten, ungültige
Strategien; Kontextauswahl mit Top-k aus LP-10A, Budget mit Nachrücken,
Budget 0, stabile Auswahl bei Gleichstand; Belegprüfung für belegt,
veraltet, widersprüchlich, unbelegt, zerschnitten und erfundene Quelle;
kein Verweis auf einen Chunk außerhalb des Kontexts; Evaluation mit `null`
für nicht definierte Maße; keine Mutation der Eingaben.

`tests/unit/rag-content.test.ts`: vier Lektionen, 13 Aufgaben (jede mit
Musterlösung bestanden, mit falscher Antwort nicht), acht Konzepte über
`chunking` und `halluzination` angebunden; die vier Szenarien des Labs treten
mit den echten Daten ein; die in den Lektionen zitierten Scores, Einheiten
und Kennzahlen stimmen mit der Lab-Rechnung überein; 20 Negativfälle für
die Lab-Konfiguration, darunter ein Überlauf und ein Overlap ≥ Chunkgröße,
die beide als Befund statt als Absturz zurückkommen; Dokumenttexte werden
nie als HTML gesetzt oder ausgewertet.

Zwei LP-10A-Tests prüften, dass das Embeddings-Modul das letzte Modul ist.
Ihre Absicht — bestehende Module bleiben in ihrer Reihenfolge — prüfen sie
jetzt über die feste Position direkt hinter den sechs älteren Modulen.

### Integration

`tests/integration/rag-pipeline-lab.test.ts`: Seed von Modul, Konzepten und
Lab; Konfiguration übersteht die JSON-Spalte; LP-10A und alle älteren Labs
bleiben abrufbar; Abschluss über die bestehende Server Action nur für das
angemeldete Konto, ohne Nutzerkennung aus dem Ergebnis, nicht ohne Sitzung,
nicht für einen unbekannten Slug; bestehende Abschlüsse unverändert;
erneutes Seeden erhält Fortschritt.

### Migration

`20261108120000_rag_pipeline_lab` auf einer Datenbank im Stand des Parents
f3e9f59 (mit LP-10A) eingespielt, nachdem dort acht Lab-Abschlüsse und zwei
Lektionsfortschritte angelegt waren: Enum erweitert, alle bestehenden Zeilen
zeilengenau identisch, zweites `migrate deploy` ohne Wirkung, `migrate diff`
ohne Drift. Produktiv ist die Migration nicht angewendet.

### End-to-End

`e2e/stage10-rag.spec.ts` (4 Tests, seriell, **ein** Konto für alle):
Modul und Lektionen, Aufgabenfeedback, 404 für einen unbekannten Lab-Slug;
im Lab Chunking, Top-k, Kontextbudget, Quellbelege, alle vier Fehlerfälle,
drei Entscheidungen, kein Schreib- oder Fremdaufruf vor dem Abschluss und
gespeicherter Abschluss; Tastatur und Screenreader-Beschriftungen; 375 px in
dunklem und hellem Schema; axe ohne serious/critical Befunde; keine
Konsolenfehler außer der erwarteten Browsermeldung zur absichtlichen
404-Antwort.

Bis einschließlich LP-10B legt ein vollständiger E2E-Lauf 50 Konten an (vorher 49).
Mit LP-11A kommt **ein** weiteres Konto hinzu: aktuell 51 Registrierungen je
vollständigem seriellen E2E-Lauf. Die Grenze `registerPerIp` liegt bei
60 pro Stunde und wird in der Datenbank gezählt. Wiederholte komplette
Läufe in derselben Stunde können deshalb regulär gedrosselt werden.

## LP-11A – integrierte Testabdeckung

`tests/unit/tool-calling-vertrag.test.ts` prüft JSON-Syntax, Belegregel, strikte Felder, unerlaubte Tool-Namen, manipulierte Argumente und die statische Lab-Konfiguration. Ein zusätzlicher Inhalts-/Interaktionstest überprüft die neuen Lektionen und den Lab-Vertrag. Die Migration `20261109190000_tool_calling_lab` fügt dem Enum `LabKind` ausschließlich den neuen Wert `TOOL_CALLING` hinzu. Die CI-/E2E-Prüfungen für den integrierten LP-11A-Stand sind abgeschlossen; produktive Migrationen sind weiterhin nicht erfolgt.

## LP-11B.1 – Qualität des Tool-Vertragslabs

Die CI für den integrierten LP-11A-Stand auf PR #70 (`42730437226`) war erfolgreich;
vor dem Merge wurden 871 Unit-, 140 Integrations- und 61 E2E-Tests bestanden.

LP-11B.1 behebt Rückmeldungen zu richtig abgelehnten Eingaben: Die Farbe
kennzeichnet die fachliche Richtigkeit der Lernentscheidung, nicht die Gültigkeit
von JSON. Die Erklärung des redaktionellen Beispiels erscheint nur bei unverändertem
JSON. Der Playwright-Test prüft jetzt auch die sichtbaren Ergebnisse mit axe bei
375 px. Die Modulvoraussetzung `rag-wissen-mit-quellen` und die eindeutige
Reihenfolge von `tc-tool-grenze` sind per Unit-Test geschützt. Ein dedizierter
Integrationstest für die neue Lab-Art prüft den Seed, die Konfiguration und die
Trennung von Lab-Abschlüssen nach Nutzer.

Die Änderungen werden nur gegen synthetische CI-Datenbanken geprüft. Die
produktive Anwendung von `20261109190000_tool_calling_lab` bleibt offen.

## LP-11B.2 – JSON-Verträge und Lernqualität

- Der JSON-Rohparser verweigert nun doppelte Objektschlüssel (auch in
  verschachtelten Objekten und bei gleichwertigen Unicode-Escapes), bevor
  JavaScript JSON.parse sonst den jeweils letzten Wert beibehält.
  Gleiche Schlüssel in unterschiedlichen Objekten bleiben erlaubt.
- Die serverseitige Projektion sendet die öffentlichen Lab-Beispiele ohne
  das redaktionelle Gültigkeitskennzeichen erwartetGueltig an den Browser.
  Das Erklärungstextfeld bleibt bewusst öffentlich, weil es als
  Selbstkontroll-Feedback benötigt wird. Dies ersetzt keine serverseitige
  Autorisierung oder Leistungsbewertung.
- Unbekannte Werkzeugnamen erhalten neutrale Allowlist-Rückmeldungen.
- Neun Aufgaben besitzen drei gestufte, fachlich individuelle Hilfen.
  Lernziele, Fehlerbilder und Reflexionen sind für jede Lektion präzisiert.
- Eine weitere Lab-Entscheidung zu einer synthetischen Tool-Rückgabe
  behandelt eingebettete Handlungsaufforderungen als fremde Daten.
- Der bestehende serielle Browser-Test nutzt weiterhin dasselbe Testkonto;
  durch den zusätzlichen Lab-Schritt entsteht keine weitere Registrierung.

Alle Änderungen sind ohne externe Modell- oder Werkzeugaufrufe konzipiert.
Es wird keine neue Prisma-Migration benötigt. Vollständige CI-Nachweise
gelten erst nach einem erfolgreichen Run auf dem finalen Feature-Tree.

## Stufe 6 – HTTP & APIs

`tests/unit/http-api-simulator.test.ts` prüft den Simulator gegen RFC 9110:
Statuscodes, die vorgesehenen Header (WWW-Authenticate, Allow, Location),
Idempotenz von DELETE gegen POST und die Aufgabe mit der verlorenen Antwort.
`tests/unit/http-apis-content.test.ts` prüft Stellung im Kurs, Konzepte,
Musterlösungen und dass das Labor unlösbare Aufgaben ablehnt.
`tests/integration/http-api-lab.test.ts` prüft Seed und Abschluss,
`e2e/stage6-7-apis.spec.ts` spielt alle vier Aufgaben im Browser durch und
stellt sicher, dass dabei keine Anfrage ins Netz geht. Die Migration
`20261216190000_http_api_lab` ergänzt `LabKind` nur um den Wert `HTTP_API`.

## Aufgabenstellung in Lektionen

`e2e/aufgabenstellung.spec.ts` öffnet je Aufgabenform und je Aufgabe mit neuem
Zusammenhang ein Beispiel aus dem Kursinhalt und prüft, dass Titel, Frage und
Zusammenhang zu sehen sind. Anlass: Bis 16.12.2026 gab die Lektionsseite die
Frage nicht aus, ohne dass ein Test es bemerkte; die vorhandenen Tests lasen
nur die Antwortmöglichkeiten. Titel und Frage gibt seitdem `ExerciseRunner`
selbst aus, nicht mehr die aufrufende Seite.

## Stufe 7 – KI-APIs & SDKs

`tests/unit/ki-api-simulator.test.ts` prüft Verbrauch, Kosten, Abschneiden an der
Obergrenze und die Reihenfolge der Rückmeldungen.
`tests/unit/ki-apis-content.test.ts` prüft Stellung im Kurs, Konzepte,
Musterlösungen, das Rechenbeispiel der Kostenlektion gegen den Simulator und dass
weder echte Anbieter noch echte Modelle vorkommen. Die Labor-Konfiguration lehnt
Aufgaben ab, deren Kostenrahmen auch ohne Weglassen eingehalten wäre.
`tests/integration/ki-api-lab.test.ts` prüft Seed und Abschluss.
`e2e/stage6-7-apis.spec.ts` spielt die Labore beider Stufen mit einem einzigen
Konto durch, weil ein voller Lauf sonst an die Grenze von 60 Registrierungen je
Stunde käme. Die Migration `20261216230000_ki_api_lab` ergänzt `LabKind` nur um
den Wert `AI_API`.

## Stufe 8, Praxisteil – Tool Calling in der Praxis

`tests/unit/werkzeugschleife.test.ts` prüft die Auswahl der Abläufe und die
Zählung der Anfragen. `tests/unit/tool-calling-praxis-content.test.ts` prüft
Stellung im Kurs, Konzepte, Musterlösungen und das Labor: Von jeder Musterlösung
aus führt jede andere Wahl eines Schalters zurück in eine ungelöste Aufgabe.
Die Labor-Konfiguration (`src/domain/labs/werkzeugschleife-config.ts`) spielt
beim Seed und beim Laden alle Kombinationen durch. Sie lehnt fehlende und
unerreichbare Abläufe ab, ebenso Ergebnisse ohne Aufruf und Aufrufe ohne
Ergebnis, die die API nicht beanstandet.
`tests/integration/werkzeug-labor.test.ts` prüft Seed und Abschluss, auch dass
der Abschluss nicht auf das Vertragslabor derselben Lab-Art übergeht.
`e2e/stage8-offline-tools.spec.ts` spielt beide Labore der Stufe mit einem Konto
durch; die Zahl der Registrierungen je Lauf bleibt gleich.

## Stufe 11 – KI-Agenten

`tests/unit/ki-agenten-content.test.ts` prüft Stellung im Kurs, Konzepte,
Musterlösungen und dass weder Anbieter noch Modelle noch Frameworks vorkommen.
Zum Labor prüft er die Musterlösungen samt Gegenprobe je Schalter, dass jeder
zusammengefasste Lauf die Zahl der Anfragen nennt, und die Zählung der langen
Läufe. Außerdem rechnet er die Aufgabe zur Verlässlichkeit nach.
`tests/integration/agenten-labor.test.ts` prüft Seed und Abschluss. Das Labor spielt `e2e/stage8-offline-tools.spec.ts` mit, weil es
dieselbe Technik nutzt; die Zahl der Registrierungen je Lauf bleibt gleich.

## Stufe 12 – MCP

`tests/unit/mcp-content.test.ts` prüft Stellung im Kurs, Konzepte, Musterlösungen,
beide Rechenaufgaben und dass weder Anbieter noch Modelle noch Produkte vorkommen.
Zum Labor prüft er die Musterlösungen samt Gegenprobe je Schalter. Dazu kommen zwei
Regeln über alle Läufe: Gehen Kundendaten an einen Server nach außen, gilt der Lauf
als nicht bestanden, außer die Person hat es abgelehnt. Und nach einem Nein steht
immer ein Ergebnis, das nichts ausgeführt hat.
`tests/integration/mcp-labor.test.ts` prüft Seed und Abschluss.
`e2e/stage8-offline-tools.spec.ts` spielt das Labor mit demselben Konto durch wie
die anderen Labore dieser Technik; die Zahl der Registrierungen je Lauf bleibt
gleich.

## Stufe 16 – KI-Sicherheit

`tests/unit/ki-sicherheit-content.test.ts` prüft Stellung im Kurs, Konzepte,
Musterlösungen, die Rechenaufgabe und dass weder Anbieter noch Modelle noch Produkte
vorkommen. Weil das Modul auch im Pfad für Governance steht, dürfen Lektionen und
Labor die Begriffe Agent und MCP nicht benutzen; auch das prüft der Test. Zum Labor
prüft er die Musterlösungen samt Gegenprobe je Schalter. Dazu kommen Regeln über
alle Läufe: Gehen echte Daten hinaus, erfährt der Azubi ein Gehalt, steht der Code in
einer Antwort oder wird mehr als die Rechnung gezahlt, gilt der Lauf als nicht
bestanden. Er rechnet auch die Zahl der Anfragen in den Testläufen nach.
`tests/integration/sicherheits-labor.test.ts` prüft Seed und Abschluss.
`e2e/stage8-offline-tools.spec.ts` spielt das Labor mit demselben Konto durch wie
die anderen Labore dieser Technik; die Zahl der Registrierungen je Lauf bleibt
gleich.

## Stufe 15 – Evaluationen

`tests/unit/evaluationen-content.test.ts` prüft Stellung im Kurs, Konzepte,
Musterlösungen, die Rechenaufgaben, die Zahlen der ausgearbeiteten Beispiele und dass
weder Anbieter noch Modelle noch Produkte vorkommen. Agent und MCP dürfen auch hier
nicht auftauchen. Zum Labor prüft er die Musterlösungen samt Gegenprobe je Schalter und
dass in jeder Aufgabe auch eine zu strenge oder zu teure Wahl scheitert. Die
Entscheidungen beim Vergleich zweier Fassungen rechnet er mit einem Vorzeichentest
nach, dazu gekippte Fälle, Anfragen und die Nacht mit 500 Antworten.
`tests/integration/mess-labor.test.ts` prüft Seed und Abschluss.
`e2e/stage8-offline-tools.spec.ts` spielt das Labor mit demselben Konto durch wie
die anderen Labore dieser Technik; die Zahl der Registrierungen je Lauf bleibt
gleich.

## Stufe 17 – KI-Governance

`tests/unit/ki-governance-content.test.ts` prüft Stellung im Kurs und in den Pfaden,
Konzepte, Musterlösungen und die Prüfzeiten. Dazu kommen Regeln für Rechtsinhalte: In
jeder Lektion und im Labor steht der Rechtsstand, jedes ausgearbeitete Beispiel trennt
Fakt, Auslegung und Empfehlung, und für Anhang III steht die Frist nach der Änderung vom
Juli 2026 da. Ob eine Aussage rechtlich stimmt, kann kein Test prüfen; dafür gibt es die
Tabellen und den Prüftermin in `docs/QUELLEN.md`. Zum Labor prüft er die Musterlösungen
samt Gegenprobe je Schalter und dass in jeder Aufgabe auch eine zu strenge oder zu teure
Regel scheitert. `tests/integration/governance-labor.test.ts` prüft Seed und Abschluss.
`e2e/stage8-offline-tools.spec.ts` spielt das Labor mit demselben Konto durch wie die
anderen Labore dieser Technik; die Zahl der Registrierungen je Lauf bleibt gleich.

## Stufe 13 – AI-Coding

`tests/unit/ai-coding-content.test.ts` prüft Stellung im Kurs und im Pfad für
Entwickler:innen, Konzepte und Musterlösungen. Er prüft, dass weder Werkzeug- noch
Anbieternamen, Paketbefehle oder Rechtsbegriffe vorkommen und dass die Zahlen der Studie
so dastehen wie in der Quelle. Er rechnet die Rechenaufgaben und das Labor nach und
prüft die Behauptung, dass Uhrzeiten als Text falsch sortiert werden, mit echtem Code.
Zum Labor prüft er die Musterlösungen samt Gegenprobe je Schalter, dass keine
Starteinstellung schon löst und dass in jeder Aufgabe eine zu strenge Wahl auch dann
scheitert, wenn alles andere stimmt. `tests/unit/musterabgabe.ts` kennt dafür jetzt auch
`promptRepair` und `interpretation`. `tests/integration/code-labor.test.ts` prüft Seed
und Abschluss. `e2e/stage8-offline-tools.spec.ts` spielt das Labor mit demselben Konto
durch wie die anderen Labore dieser Technik; die Zahl der Registrierungen je Lauf bleibt
gleich.

## Stufe 14 – CI/CD

`tests/unit/ci-cd-content.test.ts` prüft Stellung im Kurs und im Pfad für
Entwickler:innen, Konzepte und Musterlösungen. Er prüft, dass weder Plattform-, Werkzeug-
noch Anbieternamen, Paketbefehle oder Rechtsbegriffe vorkommen und dass die Befragung so
dasteht wie in der Quelle, als Zusammenhang und nicht als Ursache. Er rechnet die
Beispiele nach: die Pipeline der Bäckerei, die Rechenaufgaben, die Schwelle der
Testsammlung und die Anteile beim schrittweisen Ausliefern. Zum Labor prüft er die
Musterlösungen samt Gegenprobe je Schalter, dass keine Starteinstellung schon löst und
dass in jeder Aufgabe eine zu strenge Wahl auch dann scheitert, wenn alles andere stimmt.
`tests/integration/pipeline-labor.test.ts` prüft Seed und Abschluss.
`e2e/stage8-offline-tools.spec.ts` spielt das Labor mit demselben Konto durch wie die
anderen Labore dieser Technik; die Zahl der Registrierungen je Lauf bleibt gleich.
`tests/unit/ai-coding-content.test.ts` prüft seitdem, dass AI-Coding direkt hinter
Enterprise AI steht, und nicht mehr, dass es den Kurs abschließt.

## Stufe 20 – Enterprise AI

`tests/unit/enterprise-ai-content.test.ts` prüft Stellung im Kurs und in den Pfaden,
Konzepte und Musterlösungen. Er rechnet jede Zahl aus Rechenaufgaben, ausgearbeiteten
Beispielen und Labor nach, etwa die Kosten über drei Jahre und die Zeiten der
Erprobung. Rechtsaussagen dürfen nur in der Lektion zur Anbieterprüfung stehen, dort
mit Rechtsstand und Kennzeichnung jedes Schritts. Zum Labor prüft er die
Musterlösungen samt Gegenprobe je Schalter und dass in jeder Aufgabe jede zu strenge
oder zu teure Wahl auch dann scheitert, wenn alles andere stimmt.
`tests/integration/enterprise-labor.test.ts` prüft Seed und Abschluss.
`e2e/stage8-offline-tools.spec.ts` spielt das Labor mit demselben Konto durch wie die
anderen Labore dieser Technik; die Zahl der Registrierungen je Lauf bleibt gleich.

## Stufe 3 – Maschinelles Lernen

`tests/unit/ml-grundlagen-content.test.ts` prüft Stellung im Kurs und in allen Pfaden
außer dem für Entscheider:innen, Konzepte und Musterlösungen. Er prüft, dass weder
Werkzeug-, Bibliotheks-, Anbieter- noch Firmennamen vorkommen, keine Rechts- und
Personalfragen und keine Begriffe späterer Module wie Agent, MCP oder Terminal. Er
rechnet die Zahlen der Lektionen und Rechenaufgaben nach, etwa den Schritt beim
Gradientenabstieg, Trefferquote und Präzision und den gewichteten Gesamtwert. Zum Labor
prüft er, dass die Musterlösung nicht im Browser ankommt, dass genau eine Wahl je Aufgabe
löst und dass keine Startwahl schon löst.

`tests/unit/ml-modell.test.ts` prüft die Rechenkerne in `src/domain/ml/modell.ts` für
sich: Schreibweise der Zahlen, Gradientenabstieg mit zu kleiner, passender und zu großer
Lernrate, die Kurve nach der Methode der kleinsten Quadrate (eine Parabel exakt, eine
Gerade, zu wenige Punkte), getrennte Messung von Training, Validierung und Test,
Wahrheitsmatrix bei Gleichstand, Präzision ohne Alarm, Gleichstand beim besten Grad und
den Gesamtwert, der eine Gruppe verdeckt. Dazu die Fälle, die das Schema der Lab-Art
`ML_MODEL` ablehnen muss.

`tests/integration/modell-labor.test.ts` prüft Seed-Reihenfolge, die Lab-Art samt
unveränderter Konfiguration und dass der Abschluss nur beim angemeldeten Konto landet.
`tests/integration/semantic-retrieval-lab.test.ts` und
`tests/unit/semantic-retrieval-content.test.ts` zählen das neue Modul vor den Embeddings
mit; `tests/unit/rag-content.test.ts` prüft die Reihenfolge jetzt relativ statt über feste
Positionen.

`e2e/stage6-7-apis.spec.ts` spielt das Modell-Labor mit dem Konto der API-Labore durch:
alle vier Aufgaben mit falscher und richtiger Wahl, die Testdaten erst nach der richtigen
Wahl, kein Aufruf an einen fremden Rechner und der gespeicherte Abschluss. Bei 375 px
prüft es Überlauf und axe für Labor und Lektion. Die Zahl der Registrierungen je Lauf
bleibt gleich.

## Stufe 19 – Fortgeschritten

`tests/unit/fortgeschrittene-techniken-content.test.ts` prüft, dass das Modul am Ende des
Kurses steht und nur im ganzen Kurs, in keinem zugeschnittenen Pfad. Dazu die fünfzehn
neuen Konzepte in der Reihenfolge ihrer Voraussetzungen, vier Aufgaben je Lektion in
mindestens drei Formen und die Musterlösungen. Er prüft, dass weder Werkzeug-,
Bibliotheks-, Anbieter-, Firmen- noch Verfahrensnamen aus Fachartikeln vorkommen und
keine Rechtsbegriffe. Er rechnet die Zahlen der Lektionen und Rechenaufgaben nach, etwa
die Gewichte eines Adapters, den Speicher je Bit, die Token mehrerer Läufe und die
Mehrheit. Zur Werkstatt prüft er, dass die Musterlösung nicht im Browser ankommt, dass
genau eine Wahl je Aufgabe löst und dass die Zahlen im Fazit stimmen.

`tests/unit/modell-werkstatt.test.ts` prüft die Rechenkerne in
`src/domain/fortgeschritten/werkstatt.ts` für sich: Schreibweise der Zahlen, den kleinsten
Rang, der reicht, Speicher genau auf der Grenze der Karte, Gleichstand beim Zählen der
Stimmen, keine klare Mehrheit bei gleich vielen Stimmen und ungültige Stellen. Dazu die
Fälle, die das Schema der Lab-Art `MODEL_WORKSHOP` ablehnen muss.

`tests/integration/modell-werkstatt.test.ts` prüft, dass das Modul als letztes direkt
hinter CI/CD geseedet wird, die Lab-Art samt unveränderter Konfiguration und dass der
Abschluss nur beim angemeldeten Konto landet. `tests/unit/ci-cd-content.test.ts` prüft die
Stellung von CI/CD jetzt relativ statt über den letzten Platz.

`e2e/stage6-7-apis.spec.ts` spielt die Modell-Werkstatt mit dem Konto der API-Labore
durch: alle vier Aufgaben mit falscher und richtiger Wahl, kein Aufruf an einen fremden
Rechner und der gespeicherte Abschluss. Bei 375 px prüft es Überlauf und axe für die
Werkstatt, auch mit der Tabelle aus neun Läufen, und für eine Lektion. Die Zahl der
Registrierungen je Lauf bleibt gleich. Das Modell-Labor aus Stufe 3 läuft in derselben
Datei weiter und sichert den gemeinsamen Rechenrahmen
(`src/components/labs/rechen-rahmen.tsx`) ab.
