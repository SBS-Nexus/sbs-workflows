# E5 · Für Unternehmen – Plan

Stand 25.11.2026. Gehört zu `docs/PRODUKT-ROADMAP.md`, Abschnitt E5, und löst
L5 („Firmenfunktionen nur in PythonPfad, ohne Plätze, Berichte oder
Abrechnung“). Baut auf E4 auf: Alle drei Apps und der Hub melden seit
25.11.2026 über das gemeinsame Konto an (`docs/E4-5-BAUPLAN.md`).

**Fertig, wenn (Roadmap):** ein Unternehmen ein Team einlädt, einen Lernplan
vergibt und den Stand ohne Support sieht.

## 1. Ausgangslage

- **PythonPfad** hat einen sorgfältigen Organisationsbereich:
  - Organisation mit Rollen `OWNER`, `TEACHER`, `MEMBER`;
  - Kohorten;
  - Einladungen mit gehashtem Token, 14 Tagen Gültigkeit und optionaler
    Adressbindung;
  - Prüfprotokoll.
- **Datenschutz** (`pythonpfad/docs/DATENSCHUTZ.md`) ist gestuft:
  - Ohne Einwilligung nur Summen, und erst ab drei Personen.
  - Mit Einwilligung Name, Lektionen, gelöste Aufgaben, letzter Tag.
  - Nie Versuche, Zeiten oder Code.
- **SQLPfad** trägt eine Kopie der Modelle, **AIPfad** keine.
- **Je App getrennt:** Eine Firma müsste drei Organisationen pflegen, und es
  gibt keine Plätze, keine Übersicht über alle Pfade und keine Lernpläne.
- **Seit E4** gibt es eine Identität für alle Apps (`sub` aus
  konto.lernpfade.net). Der Hub ruft die Plattformquellen der Apps mit
  geprüftem Token ab.

## 2. Anforderungen

- **Organisationen für alle Pfade:**
  - Plätze;
  - Rollen Admin, Lehrkraft und Lernende;
  - Einladung per Link (optional an eine Adresse gebunden), später per
    Domain.
- **Teamübersicht:**
  - Fortschritt je Person und Pfad und fällige Wiederholungen, als CSV
    exportierbar.
  - Nur Aggregate; Einzelwerte nur mit Einwilligung.
  - Keine Lernzeit- oder Verhaltensüberwachung.
- **Lernpläne:** Pfade, Reihenfolge, Ziel und Fälligkeit je Team. Lernende
  sehen ihren Plan.
- **Privat und Firma zugleich:** Dasselbe Konto lernt privat weiter. Der
  Lernstand gehört der Person und bleibt in den Apps. Verlässt jemand die
  Organisation, bleibt der Stand bei der Person.
- **Zweiter Faktor:** Pflicht für Admin und Lehrkraft (Entscheidung vom
  20.11.2026). Geprüft wird über `amr` im ID-Token.
- **Ohne Support:** Eine Firma legt ihre Organisation selbst an, lädt ein und
  sieht den Stand.
- **Später:** Firmen-SSO (OIDC/SAML) und Abrechnung der Plätze (E7).

## 3. Optionen

| Option                                     | Für                                                                                           | Gegen                                                                                                                                                                      |
| ------------------------------------------ | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A · je App (Ausbau von PythonPfad)         | Code vorhanden                                                                                | drei Organisationen je Firma, keine Übersicht über Pfade, dreifache Pflege                                                                                                 |
| B · Organisationen in ZITADEL              | Rollen im Token, Firmen-SSO je Organisation eingebaut                                         | In ZITADEL gehört jede Person genau einer Organisation. Privat und Firma zugleich, mehrere Firmen oder ein Wechsel ginge nur über Umwege. Plätze und Pläne fehlen ohnehin. |
| **C · zentral auf der Plattform (Hub-DB)** | eine Organisation für alle Pfade, Plätze und Pläne an einer Stelle, privat und Firma zugleich | Der Hub bekommt eine Datenbank; die Apps brauchen eine Team-Quelle.                                                                                                        |

**Entscheidung: C.**

- **ZITADEL bleibt die Identität:** wer jemand ist, zweiter Faktor, später
  Firmen-SSO.
- **Die Plattform** weiß, wer in welcher Organisation was darf.
- **Die Apps** wissen, was jemand gelernt hat.

Für Firmen-SSO (E5.5) bekommt ein Kunde zusätzlich eine eigene
ZITADEL-Organisation mit seinem Anbieter; die Plattform ordnet sie zu.

## 4. Zielbild

```
Browser ── www.lernpfade.net (Hub) ── /organisation, /team, /lernplan
                 │
                 ├─ Hub-DB (Postgres): Organisation, Mitgliedschaft (sub),
                 │   Team, Einwilligung, Einladung, Lernplan, Prüfprotokoll
                 │
                 └─ Hub-Server ── POST /api/platform/team-source ──▶ App
                                  Authorization: Bearer <Diensttoken>
                                  { Mitglieder: [sub, benannt?] }
                                  ◀── Summen (ab 3) + Werte nur der benannten
```

- **Diensttoken:** Die Plattform ruft die Team-Quelle mit einem eigenen
  Maschinenkonto ab (ZITADEL, Client Credentials, JWT). Die Apps prüfen es
  wie das Hub-Token in E4.5a, nur mit eigener Client-ID
  (`AUTH_PLATTFORM_CLIENT_ID`). Ein Personentoken öffnet die Team-Quelle nie.
- **Die App rechnet selbst zusammen:** Für Personen ohne Einwilligung
  verlassen nur Summen die App, und auch die nur ab drei Personen.
  Einzelwerte gibt sie nur für Personen heraus, die die Plattform als
  „benannt“ meldet. Die Plattform meldet nur echte Teammitglieder.
- **Unbekannte Person:** Kennt eine App eine Person nicht (dort nie
  angemeldet), zählt sie als „nicht begonnen“, nicht als Fehler.

## 5. Datenmodell (Hub-DB)

- **Organisation:**
  - Name, Kürzel (`slug`), Plätze (Zahl), Status (`test`, `aktiv`,
    `gesperrt`);
  - angelegt von, angelegt am.
- **Mitgliedschaft:**
  - Organisation, `sub`, Rolle (`ADMIN`, `LEHRKRAFT`, `LERNEND`),
    beigetreten;
  - Anzeigename aus dem Konto, beim Beitritt und bei jeder Anmeldung
    aktualisiert.
- **Team:** Organisation, Name, Kürzel, archiviert. Eine Person kann in
  mehreren Teams sein.
- **Teammitgliedschaft:**
  - Team, Mitgliedschaft;
  - Einwilligung „Stand namentlich zeigen“ mit Zeitpunkt (Standard aus,
    jederzeit widerrufbar).
- **Einladung:**
  - Organisation, optional Team, Rolle;
  - Token-Hash (SHA-256), optional gebundene Adresse;
  - gültig bis (14 Tage), eingelöst von und am;
  - endet vorher, wenn die Person, die sie erstellt hat, nicht mehr so
    einladen dürfte (Austritt, Entfernen, Konto gelöscht, andere Rolle).
- **Lernplan:** Team, Name. Dazu Planeinträge mit Reihenfolge, Pfad
  (`python`, `sql`, `ai`), Ziel (Lektionen: Anzahl oder „alle“) und
  Fälligkeit.
- **Prüfprotokoll:**
  - wer, wann, was (`team.created`, `invitation.accepted`, `plan.assigned`
    usw.);
  - nie, was jemand gelernt hat.

Plätze zählen Mitgliedschaften mit Rolle `LERNEND`. Ist die Organisation voll,
lassen sich keine weiteren Lernenden einladen oder aufnehmen. Admin und
Lehrkraft kosten keinen Platz.

## 6. Rollen und Rechte

| Recht                                 | Admin | Lehrkraft | Lernend    |
| ------------------------------------- | ----- | --------- | ---------- |
| Organisation umbenennen, Plätze sehen | ✓     | –         | –          |
| Rollen ändern, Mitglieder entfernen   | ✓     | –         | –          |
| Teams anlegen, archivieren            | ✓     | ✓         | –          |
| Einladen (Lernende)                   | ✓     | ✓         | –          |
| Einladen (Lehrkraft, Admin)           | ✓     | –         | –          |
| Teamübersicht, CSV                    | ✓     | ✓         | –          |
| Lernplan vergeben                     | ✓     | ✓         | –          |
| Eigenen Plan und eigene Teams sehen   | ✓     | ✓         | ✓          |
| Einwilligung geben oder zurücknehmen  | –     | –         | ✓ (eigene) |
| Prüfprotokoll lesen                   | ✓     | –         | –          |

Admin und Lehrkraft brauchen für Verwaltungsseiten den zweiten Faktor.
Fehlt er, führt die Seite zur Einrichtung beim Konto und dann zur erneuten
Anmeldung. Jede Organisation hat immer mindestens einen Admin.

## 7. Datenschutz

- **Gestufte Sichtbarkeit aus PythonPfad, jetzt für alle Pfade:**
  - Summen erst ab drei Personen.
  - Ein Konzept erscheint bei „woran die Gruppe hängt“ nur, wenn mindestens
    die Hälfte es begonnen hat.
  - Einzelwerte nur mit Einwilligung: Name, Lektionen (erledigt von
    gesamt), fällige Wiederholungen und der Tag der letzten Aktivität.
- **Nie:** Versuche, Bearbeitungszeiten, Fehlermeldungen, Code, Antworten
  oder Uhrzeiten.
- **Einwilligung:**
  - je Team-Mitgliedschaft, standardmäßig aus, sofort widerrufbar;
  - wird mit Zeitpunkt festgehalten;
  - die Person sieht jederzeit, wer was sieht.
- **CSV:** enthält genau, was die Übersicht zeigt, nicht mehr.
- **Datenhaltung:**
  - Organisation löschen löscht die Plattformdaten, nie den Lernstand der
    Personen.
  - Austritt löscht die Mitgliedschaft und damit jede Sichtbarkeit.
- **Firmenkunden** brauchen eine AVV-Vorlage (E6, Rechtsseiten). Bis dahin
  kein Verkauf; die Testphase ist kostenlos.

## 8. Etappen

| Etappe                       | Inhalt                                                                                                                                                                                                       | Tor                                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| **E5.1 Organisationen**      | Hub-DB (Prisma, Migrationen im preDeploy), Organisation selbst anlegen (Testphase, 10 Plätze), Rollen, Einladung per Link, Plätze, Prüfprotokoll, `/organisation` im Hub, zweiter Faktor für Admin/Lehrkraft | Strecke gegen echten ZITADEL: anlegen, einladen, beitreten, Plätze voll, Protokoll; Integrationstests mit Postgres |
| **E5.2 Teams und Übersicht** | Teams, Einwilligung, Team-Quelle in den drei Apps (Vertrag mit Drift-Check), Diensttoken, Teamübersicht über alle Pfade, CSV                                                                                 | Lehrkraft sieht den Stand ohne Support; ohne Einwilligung nur Summen ab 3 (Tests mit 2, 3 und 4 Personen)          |
| **E5.3 Lernpläne**           | Plan je Team (Pfad, Reihenfolge, Ziel, Fälligkeit), „Dein Lernplan“ im Hub, Erfüllung in der Übersicht                                                                                                       | **Tor der Roadmap**: einladen, Plan vergeben, Stand sehen – als Rundgang und als Strecke                           |
| **E5.4 Beitritt per Domain** | Domain per DNS-TXT bestätigen; Beitritt nur mit bestätigter Adresse dieser Domain; Plätze gelten                                                                                                             | Strecke mit Testdomain; ohne bestätigte Adresse kein Beitritt                                                      |
| **E5.5 Firmen-SSO**          | Beim ersten Kunden, der es braucht: ZITADEL-Organisation mit seinem OIDC/SAML-Anbieter, Domain-Erkennung, Zuordnung zur Plattform-Organisation                                                               | Anmeldung über einen Test-Anbieter                                                                                 |
| **E5.6 Aufräumen**           | Organisationsbereich in PythonPfad/SQLPfad abschalten; vorhandene Organisationen übernehmen, falls es echte gibt                                                                                             | Zählung vor und nach; nichts ohne Freigabe löschen                                                                 |
| **E5.7 Modulziele**          | Lernplan-Eintrag mit Modul statt Lektionszahl (z. B. AIPfad „KI verantwortungsvoll einsetzen“ bis 31.01.); Fortschritts- und Team-Quelle liefern Stand je Modul (Vertrag v2)                                 | Strecke: Modulziel anlegen, Person schließt das Modul ab, Status „erreicht“; ohne Einwilligung nur Summen ab 3       |

## 9. Entscheidungen

Getroffen nach dem Maßstab „Board eines Enterprise-SaaS“:

1. **Organisationen zentral auf der Plattform** (Option C); ZITADEL bleibt
   Identität und später SSO.
2. **Der Hub bekommt eine Datenbank** (Postgres auf Railway, Region wie
   alles andere). Die Hub-Sitzung bleibt im verschlüsselten Cookie.
3. **Selbst anlegen mit Testphase:** Jede angemeldete Person mit zweitem
   Faktor kann eine Organisation anlegen und wird ihr Admin. Testphase:
   10 Plätze, bis E7 Preise und Abrechnung bringt.
4. **Teams statt „Kohorten“** in der Oberfläche; gemeint ist dasselbe.
5. **Die App rechnet die Summen,** nicht die Plattform. Einzelwerte ohne
   Einwilligung verlassen die App nie.
6. **Lernplan-Ziel = Lektionen** (Anzahl oder alle) je Pfad. Den Wert gibt
   jede Quelle schon heute geprüft heraus. Feinere Ziele (Module, Konzepte)
   kommen, wenn Kunden sie brauchen.

**Braucht deine Freigabe (Kosten):** Die Hub-Datenbank ist ein zusätzlicher
Railway-Dienst, gleich gebaut wie die App-Datenbanken.

- Gemessen am 25.11.2026 über 8,5 Tage: Jede App-Datenbank braucht im
  Mittel etwa 42 MB Arbeitsspeicher, kaum Rechenzeit und unter 0,3 GB
  Speicher.
- Zu Railway-Preisen (Arbeitsspeicher 10 USD je GB-Monat, Rechenzeit 20 USD
  je vCPU-Monat, Laufwerk 0,15 USD je GB-Monat) sind das **etwa 0,50 USD im
  Monat**.
- Sicherungen kommen mit Railway Pro (E6) dazu.

Bauen und testen geht ohne sie; in CI und lokal läuft Postgres im Container.

## 10. Risiken

- **Rückschluss aus Summen:** Ab drei Personen und nur über echte
  Teammitglieder; Teamwechsel stehen im Prüfprotokoll. Differenzangriffe
  (Summe mit und ohne eine Person) schließt die Untergrenze nicht ganz aus.
  Deshalb gibt es keine Summen über frei gewählte Personengruppen, nur über
  Teams.
- **Eine Datenbank mehr:** Sicherungen erst mit Railway Pro (ab 17.12.2026,
  E6). Bis dahin bleibt die Organisation in der Testphase.
- **Doppelte Organisationsbereiche:** Bis E5.6 gab es die
  PythonPfad-Organisationen weiter. Seit E5.6 (02.12.2026) gibt es sie nur
  noch auf der Plattform.

## 11. Stand

**25.11.2026, E5.1 gebaut** (Zweig `claude/e5-1-organisationen-20261125`):

- **Hub-Datenbank:** Prisma 7.10.1 mit eigener Migration (Organisation,
  Mitgliedschaft, Einladung, Prüfprotokoll). Prüfungen in der Datenbank:
  Plätze ≥ 0 und Nutzungen ≤ Höchstzahl.
- **Sitzung:** Der Hub kennt Adresse, Bestätigungsstand und zweiten Faktor
  (Scope `email`, `amr`). Mit `?bestaetigen=1` meldet sich die Person frisch
  an.
- **Regeln und Dienst:**
  - Rechte, Plätze und Einlösen (Reihenfolge Einladung → Person → Plätze);
  - immer mindestens ein Admin;
  - Sperre auf der Organisation bei Beitritt und Rollenwechsel.
- **Seiten:** `/organisation`, `/organisation/[kuerzel]`,
  `/einladung/[token]`; in der Kopfzeile der Link „Organisation“.
- **Tests:**
  - 7 Einheiten und 9 Integrationstests gegen Postgres; dabei treten 8
    Personen gleichzeitig bei 2 freien Plätzen bei, und genau 2 kommen
    hinein.
  - Strecke gegen echten ZITADEL: anlegen mit zweitem Faktor, einladen,
    beitreten, aufgebrauchter Link, Protokoll, ohne zweiten Faktor keine
    Verwaltung.
- **Live seit 25.11.2026:**
  - Freigabe der Hub-Datenbank am 25.11.2026; `lernpfade-db` auf Railway
    (Postgres 18, nur privat).
  - #110 gemergt als `6f68851`.
  - Der Hub läuft mit `npm run db:deploy` vor dem Start.

**26.11.2026, E5.2a gebaut** (Zweig `claude/e5-2a-teams-20261125`):

- **Teams:** Admin und Lehrkraft legen Teams an, nehmen Mitglieder der
  Organisation auf, nehmen sie heraus und archivieren Teams.
- **Einladung direkt in ein Team:** Archiviert führt sie nur noch in die
  Organisation.
- **Einwilligung je Team-Mitgliedschaft:**
  - Standardmäßig aus; nur die Person selbst ändert sie, mit Zeitpunkt.
  - Sie steht nicht im Prüfprotokoll.
  - Lernende sehen unter „Deine Teams“, was namentlich sichtbar wäre.
- **Tests:**
  - Integration: Organisationsgrenzen, Archiv, Einladung ins Team,
    Einwilligung nur durch die Person, Austritt verlässt alle Teams.
  - Strecke: Team anlegen, ins Team einladen, Einwilligung geben, Admin
    sieht „namentlich sichtbar“.
- **Als Nächstes (E5.2b):**
  - Team-Quelle in den Apps mit Diensttoken;
  - Stand des Teams über alle Pfade;
  - CSV.

**26.11.2026, E5.2b gebaut** (Zweig `claude/e5-2b-teamstand-20261126`, auf
E5.2a):

- **Anmeldevertrag:** `AUTH_PLATTFORM_SUB`, `pruefeDiensttoken()` und
  `istPlattformDienst()`. Ein Personentoken öffnet die Team-Quelle nie.
- **Team-Quelle in allen drei Apps**
  (`src/server/platform/team-source-http.ts`, bytegleich, Drift-Check):
  - Nur POST mit Diensttoken.
  - Summen ab drei bekannten Personen, Einzelwerte nur für Benannte.
  - Nur der Tag der letzten Aktivität.
- **Hub:**
  - Diensttoken per Client Credentials (`lernpfade-plattform`, angelegt von
    `einrichten.mjs --anwendungen`).
  - Strenge Prüfung der Antworten; Stand je Pfad und namentlich auf der
    Teamseite.
  - CSV mit Eintrag im Prüfprotokoll.
- **Tests:**
  - 16 Einheiten in jeder App.
  - Hub: 16 Einheiten zu Vertrag und CSV, 3 zum Abruf.
  - Strecke: Teamstand aus AIPfad und CSV gegen echten ZITADEL.
- **Live:**
  - `einrichten.mjs --anwendungen` mit befristetem System-Nutzer (legt das
    Maschinenkonto an);
  - `AUTH_PLATTFORM_SUB` in den Apps und `PLATTFORM_*` im Hub setzen;
  - alle vier ausrollen.

**26.11.2026, E5.2 live:**

- #111 gemergt als `ec3f7cc`, #112 als `2c4f95b`.
- Maschinenkonto `lernpfade-plattform` in Produktion angelegt.
- `AUTH_PLATTFORM_SUB` in den drei Apps, `PLATTFORM_*` im Hub; alle vier auf
  `2c4f95b`.
- Geprüft: Die Team-Quelle antwortet ohne oder mit falschem Token mit 401.

**26.11.2026, E5.3 gebaut** (Zweig `claude/e5-3-lernplaene-20261126`):

- **Migration `lernplaene`:** ein Plan je Team mit Einträgen (Pfad, Ziel in
  Lektionen oder alle, Fälligkeit als Tag). Prüfungen in der Datenbank für
  Pfad, Ziel und Position.
- **Regeln** (`src/domain/lernplan/regeln.ts`):
  - Status je Person „erreicht“, „offen“, „überfällig“ oder „noch nicht
    begonnen“.
  - Überfällig erst am Tag nach der Fälligkeit, deutsche Zeit.
  - Erreicht bleibt erreicht.
- **Teamseite:**
  - Plan anlegen; Einträge hinzufügen, verschieben, entfernen; Plan löschen.
  - Erfüllung je Eintrag: Team-Ø ab drei Personen, namentlich mit
    Einwilligung.
  - Alle Änderungen stehen im Prüfprotokoll.
- **„Dein Lernplan“ für Lernende:**
  - Der eigene Stand kommt über den Hub-Server; gerechnet wird im Browser.
  - Die Organisation sieht davon nichts.
  - Mit Link zum Weiterlernen im Pfad.
- **Tests:**
  - 5 Einheiten zu den Regeln, 5 Integrationstests (19 gesamt).
  - Strecke gegen echten ZITADEL: Lernplan vergeben, Person sieht „0 von 1 ·
    offen“, Admin sieht „Ada Testkonto: offen“.
  - Das ist das Tor der Roadmap als Test.

**26.11.2026, E5.3 live:** #113 gemergt als `438b7a8`, Hub ausgerollt,
Migration `lernplaene` angewandt. Damit ist das Tor der Roadmap technisch
erfüllt und in der Strecke geprüft. Offen sind der Rundgang mit einem echten
Team sowie E5.4 bis E5.6.

**30.11.2026, E5.4 gebaut** (Zweig `claude/e5-4-domain-20261130`):

- **Migration `domains`:**
  - Tabelle `organization_domains`: Domain, Prüfwert, bestätigt am, Beitritt
    an oder aus, zuletzt geprüft.
  - Ein Teilindex sorgt dafür, dass eine Domain höchstens für eine
    Organisation bestätigt ist.
- **Regeln** (`src/domain/organisation/domain.ts`):
  - Eingaben werden bereinigt (auch `ada@firma.de` oder eine Adresse mit
    Pfad); Umlautdomains in Punycode.
  - Freemail-Anbieter und die Domains der Plattform lassen sich nicht
    beanspruchen.
  - Subdomains zählen nicht mit.
  - Beitritt nur mit bestätigter Adresse genau dieser Domain, als Lernend,
    und nur auf freie Plätze.
- **Bestätigung:**
  - TXT-Eintrag `_lernpfade-verifizierung.<domain>` mit
    `lernpfade-verifizierung=<Wert>`, wie bei Microsoft 365 oder Google
    Workspace.
  - Abgefragt per DNS-over-HTTPS (`DOMAIN_DOH_URL`, Voreinstellung
    Cloudflare) mit 5 s Frist.
  - Gefragt wird nur nach der Firmendomain, nie nach Personen.
- **Oberfläche:**
  - Admins finden auf der Organisationsseite den Abschnitt „Beitritt per
    Domain“: Domain hinzufügen, TXT-Eintrag mit Kopierknöpfen, prüfen,
    Beitritt ein- und ausschalten, entfernen.
  - Personen sehen unter `/organisation` „Organisation deiner Firma“ und
    treten mit einem Klick bei.
- **Prüfprotokoll:** Hinzufügen, Bestätigen, Ein- und Ausschalten, Entfernen
  und jeder Beitritt über die Domain.
- **Tests:**
  - 5 Einheiten zu den Regeln und 3 zur DNS-Abfrage.
  - 8 Integrationstests gegen Postgres, darunter: eine Domain nur für eine
    Organisation, gleichzeitige Beitritte füllen nur freie Plätze, fremde
    Organisationen kommen nicht heran.
  - Strecke gegen echten ZITADEL mit DNS-Attrappe und Testdomain
    `aipfad.test`.
  - Ohne bestätigte Adresse kommt niemand bis zum Beitritt: Die Anmeldung
    verlangt erst die Bestätigung, und der Dienst lehnt ab.
- **Später:** die Domain regelmäßig neu prüfen und den Beitritt aussetzen,
  wenn der Eintrag verschwindet. Ein Standardteam für Beitritte per Domain
  kommt, wenn Kunden es brauchen.

**30.11.2026, E5.4 live:** #121 gemergt als `b1574dc`, Hub ausgerollt,
Migration `domains` angewandt. In der CI lief die Strecke gegen echten
ZITADEL mit 12 statt 10 Tests: Domain bestätigen, beitreten, Protokoll,
entfernen, und ohne bestätigte Adresse kein Beitritt. Offen sind der
Rundgang mit einer echten Firmendomain sowie E5.5 und E5.6.

**30.11.2026, Rundgang mit echter Firmendomain:**

- Organisation „SBS Deutschland“ angelegt (Admin: persönliches Konto, nicht
  das Verwaltungskonto des Anmeldesystems).
- `sbsdeutschland.de` per TXT-Eintrag bei Strato bestätigt; Beitritt an,
  im Prüfprotokoll vermerkt.
- Gefunden und behoben:
  - Der Link „Zweiten Faktor einrichten“ trägt jetzt die Kontoangabe
    (`loginName`). Ohne sie zeigte die Anmelde-App „Wir wissen noch nicht,
    wer du bist“.
  - Nach dem Bestätigen stand noch „Domain hinzugefügt …“ da; das Formular
    baut sich bei jeder Änderung der Liste neu auf.
- Offen: Beitritt einer zweiten Person mit `@sbsdeutschland.de`.

**02.12.2026, E5.7 live** (Abschnitt 12), in drei Schritten, jeder erst
nach dem vorigen ausgerollt:

- **(A)** #146 als `09eac9a`: Der Hub nimmt Fortschritts- und Team-Antworten
  in Version 1 und 2 an. Nur der Hub ausgerollt.
- **(B)** #147 als `42a4546`: Die drei Apps liefern Version 2.
  - Fortschritt: Stand je Modul, nur Kennung und Zahlen, ohne Titel.
  - Team: auf eine Anfrage in Version 2 Katalog, Summen je Modul (ab drei
    Personen) und Stand je Modul der Benannten; auf Version 1 genau die alte
    Antwort.
  - Alle vier Dienste ausgerollt: `/api/ready` 200, beide Quellen ohne
    Token 401.
- **(C)** #148 als `072e6d8`: Modulziele im Lernplan, Migration
  `lernplan_module` angewandt, die Team-Anfrage geht in Version 2. Die
  Strecke gegen echten ZITADEL legt das Modulziel „KI verantwortungsvoll
  einsetzen“ an und sieht „offen · 0 von N“ bei der Lehrkraft, unter „Dein
  Lernplan“ und im Prüfprotokoll.
- **Gefunden und behoben:**
  - Ein CHECK, dessen Ausdruck NULL ergibt, gilt in Postgres als erfüllt; die
    Migration verlangt den Titel darum ausdrücklich mit `IS NOT NULL`.
  - Die Apps lesen Lektionen gesamt und je Modul aus denselben zwei Abfragen.
    Getrennte Zählungen konnten auseinanderlaufen, und der Hub hätte dann die
    ganze Antwort verworfen.
  - Der Anmeldetest der Apps prüfte noch Version 1. Er ist eine Kopie aus
    `docs/learning-auth/`, die Quelle ändert sich mit.
- **Live geprüft:** alle vier Dienste auf dem jeweiligen Stand, Migration im
  preDeploy angewandt, Seiten des Hubs 200.
- **Rundgang live** mit dem Testteam „Prüfung Modulziele“ in „SBS
  Deutschland“ (danach archiviert):
  - Die Kataloge aller drei Apps kommen an: PythonPfad 8, SQLPfad 8 und
    AIPfad 10 Module, je mit Lektionszahl.
  - Das Modulziel „KI verantwortungsvoll einsetzen“ wurde gespeichert und
    wieder entfernt; das Prüfprotokoll nennt beide Male das Modul.
  - Gefunden: Nach dem Hinzufügen sprang der Pfad im Browser auf PythonPfad,
    die Modulliste blieb bei AIPfad. Falsch speichern ließ sich nichts, der
    Server prüft gegen den Katalog. Behoben in #150.
  - Ebenfalls gefunden, aus E5.3: Jede Teamseite mit Lernplan warf beim Laden
    React-Fehler #418. „Lernplan löschen“ ist ein Formular und stand in einem
    Absatz; der Browser schließt einen Absatz vor einem Formular, das HTML
    passte dann nicht mehr zu React. Behoben in #151; die Strecke lädt die
    Teamseite neu und lässt keinen solchen Fehler zu.
- **„erreicht“ in der Strecke:** Die Testperson schließt das Modul in AIPfad
  ab (Testfortschritt direkt in AIPfads Datenbank, `e2e-konto/aipfad-daten.ts`;
  wie AIPfad eine Lektion abschließt, prüft AIPfad selbst). Danach zeigen
  Lehrkraft und „Dein Lernplan“ „erreicht · N von N“. Der Fortschritt wird
  danach wieder herausgenommen.

**02.12.2026, E5.6 gebaut** (Zweig `claude/e5-6-aufraeumen-20261202`):

- **Zählung vorher** (live, nur lesend, über einen kurzlebigen Dienst im
  privaten Netz, danach gelöscht):

  | App        | Konten | Organisationen | Mitgliedschaften | Kohorten | Kohortenmitglieder | Einladungen | Protokoll |
  | ---------- | -----: | -------------: | ---------------: | -------: | -----------------: | ----------: | --------: |
  | PythonPfad |      2 |              0 |                0 |        0 |                  0 |           0 |         0 |
  | SQLPfad    |      1 |              0 |                0 |        0 |                  0 |           0 |         0 |

  Es gibt keine echten Organisationen, also nichts zu übernehmen.
- **PythonPfad:** Der Bereich ist entfernt, nicht nur abgeschaltet. Das
  betrifft Seiten, Server Actions, Dienst, Berechtigungen, den Abschnitt
  „Kohorten und Sichtbarkeit“ im Profil, den Menüeintrag, den Sucheintrag,
  den Schalter `FEATURE_ORGANISATIONEN` und die Tests dazu. Grund: Hinter
  einem Schalter blieben die Server Actions eigene, aufrufbare
  Einstiegspunkte.
  - `/organisation` und `/einladung/…` leiten im Proxy vorübergehend (307)
    zu `/organisation` im Hub weiter, nur bei GET und HEAD und nur mit
    `NEXT_PUBLIC_LEARNING_HUB_URL`. 307 statt 308, damit sich eine falsche
    Adresse korrigieren lässt.
  - Team- und Fortschrittsquelle bleiben unverändert.
- **SQLPfad:** Hier gab es nur die Tabellen, keinen Code. Nichts
  abzuschalten.
- **Tabellen bleiben** in beiden Apps (`organizations`, `memberships`,
  `cohorts`, `cohort_memberships`, `invitations`, `audit_entries`), im Schema
  als stillgelegt vermerkt. Abbau nur mit Freigabe, in einer eigenen
  Migration.
- **Zählung nachher:** nach dem Ausrollen, mit demselben Weg.

**02.12.2026, E5.6 live:** #154 gemergt als `256fb07`, nur PythonPfad
ausgerollt.

- **Live geprüft:**
  - `/organisation`, `/organisation/…` und `/einladung/…` antworten mit 307
    zum Hub.
  - `/organisationen` antwortet mit 404, `/api/ready` mit 200.
- **Zählung nachher:** unverändert. PythonPfad hat 2 Konten, SQLPfad 1, in
  beiden 0 Organisationen, Mitgliedschaften, Kohorten, Einladungen und
  Protokolleinträge. Gelöscht wurde nichts.
- **Gefunden beim Prüfen, älter als E5.6:** `NEXT_PUBLIC_LEARNING_HUB_URL`
  stand in allen drei Apps noch auf der Railway-Adresse
  `lernpfade-hub-staging.up.railway.app`, ein Rest aus dem Umzug.
  - Die Dachleiste der Apps und die neue Weiterleitung führten dorthin.
  - Eine Anmeldung dort begann auf der Railway-Adresse und kehrte nach
    `www.lernpfade.net` zurück, wo das Zustandscookie fehlte.
  - Behoben ohne Codeänderung: Die Variable ist in AIPfad, PythonPfad und
    SQLPfad auf `https://www.lernpfade.net` gesetzt. Die drei Apps wurden auf
    ihrem jeweiligen Stand neu gebaut, weil `NEXT_PUBLIC_*` beim Bauen
    feststeht.
  - Der Hub antwortete weiter auch unter der Railway-Adresse. Erledigt am
    selben Tag mit #156, siehe unten.
- **E5 offen:** Rundgang mit einer zweiten Person der Firmendomain, E5.5
  Firmen-SSO beim ersten Kunden, der es braucht. Der Abbau der stillgelegten
  Tabellen in PythonPfad und SQLPfad geschieht nur mit Freigabe.

**02.12.2026, eine Adresse für den Hub:** #156 gemergt als `b7a689f`, nur
der Hub ausgerollt.

- **Was es tut:** `lernpfade/src/proxy.ts` mit
  `src/lib/kanonische-adresse.ts`. Anfragen an einen Host aus
  `HUB_ALTE_HOSTS` leiten mit Pfad und Abfrage zu `HUB_URL` weiter.
  - Nur GET und HEAD. Schreibende Anfragen laufen wie bisher, statt ihren
    Inhalt zu verlieren.
  - 307 statt 308, damit Browser sich eine falsche Adresse nicht dauerhaft
    merken.
  - Ohne `HUB_ALTE_HOSTS` reicht der Schritt alles unverändert durch: lokal,
    in der CI und bei der Zustandsprüfung von Railway.
- **Am Hub gesetzt:** `HUB_ALTE_HOSTS=lernpfade-hub-staging.up.railway.app`.
- **Live geprüft:**
  - Alte Adresse, `GET /organisation?x=1`: 307 zu
    `https://www.lernpfade.net/organisation?x=1`.
  - Alte Adresse, `HEAD /`: 307 zur Startseite auf `www`.
  - Alte Adresse, `POST`: keine Weiterleitung.
  - `www`: `/`, `/organisation` und `/fortschritt` antworten mit 200; die
    Anmeldung startet wie bisher bei `konto.lernpfade.net`.
- **Rücknahme:** `HUB_ALTE_HOSTS` am Hub löschen und neu starten, ohne
  neu zu bauen.
- **Gelernt in der CI:**
  - Next.js kürzt ein Weiterleitungsziel auf derselben Origin wie die
    Anfrage zum Pfad. Die Strecke `e2e-konto/hub-adresse.spec.ts` vergleicht
    deshalb die aufgelöste Adresse.
  - Playwright startet nach einem Fehlschlag einen neuen Worker. Das zuletzt
    genutzte Fenster des zweiten Faktors liegt deshalb in einer Datei in
    `KONTO_E2E_DIR`, nicht im Speicher. Sonst schickt die nächste Strecke
    denselben Code, und ZITADEL lehnt ihn ab.

## 12. E5.7 Modulziele im Lernplan (Plan, 02.12.2026)

**Warum:** Ein Lernplan-Eintrag gibt heute einen Pfad und eine Zahl von
Lektionen vor. Für Unternehmen zählt oft ein bestimmtes Thema: „Alle im
Vertrieb schließen bis 31. Januar das AIPfad-Modul ‚KI verantwortungsvoll
einsetzen‘ ab“ – als nachvollziehbare Maßnahme zur KI-Kompetenz nach Art. 4
KI-Verordnung. Seit AIPfad den Pfad nach Lernziel zuschneidet, sagt eine
Lektionszahl im AIPfad zudem je Person etwas anderes.

**Vertrag v2 (Fortschritts- und Team-Quelle):**

- Fortschrittsquelle: zusätzlich `modules: [{ slug, completed, total }]` in
  Kursreihenfolge (höchstens 50, Kennung `^[a-z0-9][a-z0-9-]{0,63}$`). Bewusst
  ohne Titel: Die Quelle bleibt bei Zahlen und Kennungen; Titel kommen nur aus
  dem Katalog der Team-Quelle bzw. stehen im Lernplan.
- Team-Quelle: `katalog: [{ slug, titel, lektionen }]`, je benannter Person
  `module: [{ slug, completed }]`, in den Summen (ab drei Personen)
  `module: [{ slug, abgeschlossen }]`. Einzelwerte weiter nur mit
  Einwilligung.
- Übergang in drei Schritten, jeder erst nach dem Ausrollen des vorigen:
  (A) der Hub nimmt v1 und v2 an, erwartet von den Apps aber weiter v1;
  (B) die Apps liefern v2, der Hub erwartet v2 (Drift-Check);
  (C) Modulziele im Hub, die Team-Anfrage geht in v2.
  Grund: Der Hub liest die Fortschrittsquelle im Browser, und die Route nimmt
  keinen Parameter an – er kann keine Version wählen. Eine App beantwortet
  eine Team-Anfrage in deren Version.

**Hub:**

- `learning_plan_items.module_slug` (optional). Mit Modul ist das Ziel „alle
  Lektionen des Moduls“; eine Lektionszahl entfällt.
- Formular: nach dem Pfad optional ein Modul aus dem Katalog der Team-Quelle
  (ohne erreichbare Quelle nur Lektionszahl).
- Status je Person aus `module`, Teamdurchschnitt aus den Summen,
  „Dein Lernplan“ aus der eigenen Fortschrittsquelle. Prüfprotokoll nennt
  das Modul.

**Datenschutz:** keine neuen Datenarten; Modulstand ist eine feinere
Aufteilung des bereits geteilten Lektionsstands und folgt denselben Regeln.

**Etappen:** (A) Hub nimmt v1 und v2 an; (B) Vertrag v2 in den drei Apps;
(C) Modulziele im Hub (Migration, Formular, Status, Strecke).
