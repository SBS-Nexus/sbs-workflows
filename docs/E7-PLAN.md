# E7 · Kaufen und abrechnen – Plan

Stand 30.11.2026. Gehört zu `docs/PRODUKT-ROADMAP.md`, Abschnitt E7.

**Entschieden am 30.11.2026 (E7.0):**

1. **Zuerst Firmen:** Team-Abo für Unternehmen. Lernen bleibt für
   Privatpersonen kostenlos, bis jeder verfügbare Pfad mindestens 8 Module
   hat; dann folgt „Plus“ (E7.6).
2. **Team:** 12 € je Lernende und Monat bei Jahreszahlung, 15 € monatlich,
   netto. Admins und Lehrkräfte sind frei.
3. **Zahlungsanbieter Stripe.** SBS Deutschland ist Verkäufer und stellt
   die Rechnungen.
4. **E-Rechnung:** Der Umsatz 2026 lag unter 800.000 €. Pflicht ist sie
   damit ab 1.1.2028. ZUGFeRD kommt trotzdem in E7.4.

Konten und Kosten entstehen erst nach deinem Okay; Geheimnisse trägst du
selbst ein.

## 1. Ausgangslage (geprüft am 30.11.2026)

| Bereich        | Stand                                                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lernen         | Alles kostenlos. PythonPfad 4 Module, SQLPfad 4 Module, AIPfad 9 Module (im Aufbau), VokabelPfad lokal im Browser; weitere Pfade geplant.                                 |
| Organisationen | Live seit E5: Organisation, Rollen, Einladungen, Teams, Teamstand mit Einwilligung, CSV, Lernpläne, Beitritt per Domain (E5.4). Testphase mit 10 Plätzen, Status `TRIAL`. |
| Plätze         | Nur Lernende belegen einen Platz; Admins und Lehrkräfte nicht (`belegtPlatz`).                                                                                            |
| Recht          | Impressum, Datenschutz, AVV-Vorlage live (E6.1). Keine AGB, keine Widerrufsbelehrung, keine Preisangaben.                                                                 |
| Betrieb        | Status, Alarm, Fehlerberichte live (E6.2/E6.3). Sicherungen erst ab Railway Pro (17.12.2026, E6.4).                                                                       |

## 2. Markt (Listenpreise, Stand Herbst 2026)

| Anbieter          | Team / Business                              | Privat                                       |
| ----------------- | -------------------------------------------- | -------------------------------------------- |
| DataCamp          | 28 USD je Person und Monat, jährlich         | Premium ≈ 330 USD im Jahr                    |
| Codecademy        | 25 USD je Platz und Monat, jährlich          | Pro ≈ 20 USD im Monat jährlich, 40 monatlich |
| LinkedIn Learning | ≈ 380 USD je Lizenz und Jahr (2–20 Lizenzen) | ≈ 20 USD im Monat jährlich                   |

Quellen: Preisseiten und Vergleiche der Anbieter (DataCamp, Codecademy
Checkout, LinkedIn-Vergleich Oktober 2026). Rabattaktionen (etwa DataCamp
14 USD) sind nicht eingerechnet.

**Einordnung:** Lernpfade ist deutschsprachig und datensparsam (EU, keine
Tracker, Einzelwerte nur mit Einwilligung) und hat Lernpläne und Teamstand
eingebaut. Der Katalog ist aber noch klein. Darum liegt der Preis bewusst unter
den großen Anbietern; er steigt mit dem Katalog.

## 3. Empfehlung des Boards

1. **Zuerst Firmen, Privatpersonen später.** Für Firmen gibt es heute schon
   einen klaren Mehrwert: Organisation, Lernpläne, Teamstand, Domain-Beitritt.
   Für Privatpersonen wäre ein Bezahlplan bei 4 bis 9 Modulen je Pfad zu früh
   und bremst das Wachstum. **Lernen bleibt für Privatpersonen kostenlos**,
   bis jeder verfügbare Pfad mindestens 8 Module hat. Dann folgt „Plus“
   (Etappe E7.6).
2. **Team-Abo nur für Unternehmen** (B2B, mit Firmenname und, in der EU
   außerhalb Deutschlands, USt-IdNr.). Das hält die erste Stufe rechtlich
   schlank: kein Widerrufsrecht, kein Kündigungsbutton, keine
   OSS-Umsatzsteuer. Das kommt erst mit „Plus“.
3. **Stripe als Zahlungsanbieter**, mit Lernpfade (SBS Deutschland) als
   Verkäufer. Begründung in Abschnitt 5.
4. **Ein Abo für alle Pfade.** Abgerechnet wird auf der Plattform (Hub); die
   Apps fragen nur ab, ob eine Person über eine zahlende Organisation lernt.

## 4. Preise (Vorschlag)

Netto, zuzüglich Umsatzsteuer. Gezählt werden nur Lernende; Admins und
Lehrkräfte sind frei, wie heute.

| Plan              | Für                                 | Preis                                                                            | Enthalten                                                                                                    |
| ----------------- | ----------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Kostenlos**     | Privatpersonen                      | 0 €                                                                              | Alle Pfade, Wiederholen, Fortschritt, VokabelPfad                                                            |
| **Team**          | Unternehmen, 3 bis 49 Lernende      | **12 € je Lernende und Monat bei Jahreszahlung** (144 € im Jahr), 15 € monatlich | Organisation, Rollen, Teams, Lernpläne, Teamstand, CSV, Beitritt per Domain, Prüfprotokoll, AVV              |
| **Unternehmen**   | ab 50 Lernende                      | ab 9 € je Lernende und Monat, Jahresvertrag, auf Angebot                         | Alles aus Team, dazu Kauf auf Rechnung mit Bestellnummer, unterschriebene AVV, Firmen-SSO (E5.5), Onboarding |
| **Bildung**       | Schulen, Hochschulen, Gemeinnützige | 50 % auf Team                                                                    | wie Team                                                                                                     |
| **Plus** (später) | Privatpersonen                      | 9,90 € im Monat oder 79 € im Jahr, inklusive Umsatzsteuer                        | kommt mit E7.6, wenn der Katalog groß genug ist                                                              |

- **Testphase:** 30 Tage Team kostenlos mit bis zu 10 Lernenden, ohne
  Zahlungsdaten. Das entspricht dem heutigen `TRIAL`. Danach liest die
  Organisation weiter, lädt aber niemanden mehr ein, bis ein Abo besteht.
  Gelöscht wird nichts.
- **Plätze:** Das Abo hat eine Menge (Plätze). Mehr Lernende als Plätze ist
  nicht möglich; hinzubuchen geht jederzeit (anteilig). Abbuchen wirkt zum
  Ende der Laufzeit.
- **Preisänderung:** Bestehende Abos behalten ihren Preis bis zur
  Verlängerung.

## 5. Zahlungsanbieter

| Option                       | Für                                                                                                              | Gegen                                                                                                          |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| **Stripe** (empfohlen)       | Abos, Plätze, Kundenportal, SEPA-Lastschrift, Karte, Kauf auf Rechnung (Überweisung), Rechnungen; EU-Sitz Irland | Umsatzsteuer bleibt bei uns (für B2B einfach: 19 % oder Reverse Charge)                                        |
| Paddle / Lemon Squeezy (MoR) | übernehmen die Umsatzsteuer weltweit                                                                             | ≈ 5 % + 0,50 € je Zahlung; Rechnung kommt vom Anbieter, nicht von uns, für Firmenkunden und Einkauf hinderlich |
| Mollie                       | Sitz in den Niederlanden                                                                                         | weniger Abo-Funktionen, kein Steuer- und Plätze-Modell                                                         |

**Kosten mit Stripe** (Listenpreise, ohne Gewähr):

- Zahlung: EU-Karten etwa 1,5 % + 0,25 €; SEPA-Lastschrift 0,35 €.
- Abo-Verwaltung (Billing): 0,7 % des Umsatzes.
- Keine Grundgebühr.
- Stripe Tax (+0,5 %) erst mit „Plus“ (OSS).
- Beispiel: 50 Lernende à 144 € sind 7.200 € im Jahr. Die Gebühren liegen
  dann bei etwa 0,7 % (SEPA) bis 2,2 % (Karte).

## 6. Recht und Steuern

- **Stufe B2B (E7.1–E7.5):**
  - **AGB für Unternehmer** mit Laufzeit, Verlängerung, Kündigung, Plätzen,
    Preisänderung, Haftung und Verfügbarkeit. Die AVV ist Teil des Vertrags
    (Vorlage aus E6.1).
  - **Bestellung** nur mit Bestätigung „Ich handle als Unternehmen“ und
    Firmenangaben.
  - **Umsatzsteuer:** in Deutschland 19 %. EU-Firmen mit geprüfter USt-IdNr.
    zahlen ohne Umsatzsteuer (Reverse Charge, VIES-Prüfung). Für Kunden
    außerhalb der EU klären wir das vor dem ersten solchen Verkauf.
  - **Rechnungen** nach § 14 UStG mit fortlaufender Nummer, Aufbewahrung
    10 Jahre (GoBD).
  - **E-Rechnung:** Ab 1.1.2027 muss sie ausstellen, wer 2026 mehr als
    800.000 € Umsatz hatte; ab 1.1.2028 gilt das für alle. Erlaubt sind
    XRechnung oder ZUGFeRD; ein einfaches PDF reicht dann nicht mehr. Stripe
    liefert nur PDF. Darum erzeugen wir zu jeder Rechnung zusätzlich
    ZUGFeRD (E7.4) oder lassen sie im Buchhaltungsprogramm entstehen.
    SBS Deutschland lag 2026 unter 800.000 € Umsatz; Pflicht ist sie also ab
    1.1.2028.
  - **Datenschutz:** Stripe als Empfänger in den Datenschutzhinweisen nennen.
    Stripe ist für die Zahlungsabwicklung teils selbst verantwortlich.
  - **Prüfung durch Rechtsberatung** vor dem ersten echten Verkauf
    (AGB, Bestellablauf).
- **Stufe Plus, Privatpersonen (E7.6):**
  - Bestellknopf „zahlungspflichtig bestellen“ (§ 312j BGB) und Preise
    brutto (PAngV).
  - Widerrufsbelehrung mit Muster-Widerrufsformular. Bei digitalen Inhalten
    muss die Person ausdrücklich zustimmen, dass die Leistung vor Ablauf der
    Widerrufsfrist beginnt (§ 356 Abs. 5 BGB).
  - **Kündigungsbutton** (§ 312k BGB): ständig erreichbar und ohne Anmeldung
    nutzbar. Nach Berichten über aktuelle BGH-Rechtsprechung (2026) darf die
    Kündigung nicht hinter einer Anmeldung liegen; das prüft die
    Rechtsberatung vor der Umsetzung. Dazu eine eigene Bestätigungsseite
    ohne Halteangebote.
  - OSS-Umsatzsteuer für Privatkunden in anderen EU-Ländern über Stripe Tax;
    die Meldung macht die Steuerberatung.

## 7. Technik (Zielbild)

- **Hub verwaltet Abos:** neue Tabellen `BillingCustomer` (Organisation,
  Stripe-Kunden-ID, Rechnungsadresse, USt-IdNr.) und `Subscription` (Plan,
  Status, Plätze, Laufzeitende, Stripe-IDs). Jede Änderung steht im
  Prüfprotokoll.
- **Bezahlen über Stripe Checkout** (gehostet, keine Kartendaten bei uns).
  **Verwalten über das Stripe-Kundenportal**: Zahlungsart, Rechnungen,
  Plätze, Kündigung.
- **Webhooks** `POST /api/abrechnung/stripe`: Signatur geprüft, jedes Ereignis
  nur einmal verarbeitet. Eingang geht in die Datenbank, dann wird
  verarbeitet. Status der Organisation: `TRIAL` → `ACTIVE` → bei Zahlungsausfall
  nach Mahnfrist `SUSPENDED` (nur lesen, nichts gelöscht).
- **Plätze aus dem Abo:** `Organization.seats` folgt der Abo-Menge; die
  vorhandene Platzlogik (Sperre beim Beitritt) bleibt unverändert.
- **Apps:** In Stufe B2B müssen die Apps nichts freischalten, denn Lernen
  bleibt frei. Erst mit „Plus“ kommt ein Vertrag `docs/learning-berechtigung/`
  (bytegleich, wie die Team-Quelle). Die Apps fragen dann den Hub per
  Diensttoken, mit Zwischenspeicher und Rückfall auf den letzten bekannten
  Stand.
- **Geheimnisse** (Stripe-Schlüssel, Webhook-Geheimnis) trägst du selbst bei
  Railway ein; ich sehe sie nie.
- **Testmodus zuerst:** Alles läuft zuerst im Stripe-Testmodus, mit Strecke
  (Checkout, Webhook, Plätze, Kündigung, Zahlungsausfall). Live geht es erst
  nach deinem Okay.

## 8. Etappen

| Etappe                           | Inhalt                                                                                                                                 | Braucht                                                                     | Tor                                                                    |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **E7.0 Entscheidungen**          | Preise, Anbieter, Reihenfolge, Frage E-Rechnung                                                                                        | erledigt am 30.11.2026                                                      | Entscheidungen oben im Plan                                            |
| **E7.1 Preisseite und Recht**    | `/preise` im Hub (Team, Unternehmen, Bildung, kostenlos), AGB für Unternehmer, Datenschutz um Stripe ergänzt                           | Freigabe der Texte; Prüfung durch Rechtsberatung vor dem ersten Verkauf     | Seite live, axe ohne Befund, AGB verlinkt                              |
| **E7.2 Abrechnung (Testmodus)**  | Tabellen, Checkout, Webhooks, Kundenportal, Plätze aus dem Abo, Status `TRIAL`/`ACTIVE`/`SUSPENDED`, Prüfprotokoll                     | Stripe-Konto für SBS Deutschland (du, mit Identitätsprüfung), Testschlüssel | Strecke im Testmodus: kaufen, Plätze ändern, kündigen, Zahlungsausfall |
| **E7.3 Testphase-Ende**          | Hinweise 7 und 1 Tag vor Ende im Hub und per E-Mail (Scaleway), Übergang ohne Datenverlust                                             | Freigabe der Mailtexte                                                      | Ablauf in der Strecke mit verschobener Uhr                             |
| **E7.4 Rechnungen**              | Rechnungsdaten, USt-IdNr.-Prüfung (VIES), Reverse Charge, ZUGFeRD zu jeder Rechnung                                                    | Pflicht ab 1.1.2028                                                         | Rechnung validiert gegen EN 16931                                      |
| **E7.5 Unternehmen**             | Angebot und Kauf auf Rechnung (Zahlungsziel 30 Tage, Bestellnummer), Jahresvertrag, Mengenpreis                                        | –                                                                           | Testkauf auf Rechnung im Testmodus                                     |
| **Live-Schaltung**               | Live-Schlüssel, erster echter Kauf (deine eigene Organisation, danach erstattet)                                                       | **dein Okay**, Schlüssel durch dich                                         | Zahlung, Rechnung, Plätze und Protokoll stimmen                        |
| **E7.6 Plus für Privatpersonen** | Wenn jeder verfügbare Pfad mindestens 8 Module hat: Plus, Berechtigungsvertrag in den Apps, Widerruf, Kündigungsbutton, Stripe Tax/OSS | Freigabe Preise und Texte                                                   | Kauf, Widerruf und Kündigung ohne Anmeldung in der Strecke             |

## 9. Risiken

- **Zu früh, zu teuer:** Der Katalog ist klein. Der Gegenpol ist der Preis
  unter dem Markt und die kostenlose Nutzung für Privatpersonen.
- **E-Rechnung:** Pflicht ab 1.1.2028 (Umsatz 2026 unter 800.000 €); ZUGFeRD
  muss bis dahin stehen.
- **Zahlungsausfall:** Mahnlauf von Stripe (Smart Retries). Danach `SUSPENDED`,
  nie Löschen.
- **Abhängigkeit von Stripe:** Die Stripe-IDs liegen bei uns, Rechnungen
  werden archiviert. Ein Wechsel bleibt möglich.

## 10. Stand

**30.11.2026, E7.1 gebaut** (Zweig `claude/e7-1-preise-20261130`):

- **Preise an einer Stelle:** `lernpfade/src/domain/preise/preise.ts` mit
  3 Einheiten. Preisseite und später die Abrechnung nutzen dieselben Zahlen.
- **Preisseite `/preise`:** Kostenlos, Team, Unternehmen, Bildung, häufige
  Fragen.
  - Verlinkt im Fuß der Startseite und auf `/organisation`; die Kopfzeile
    bleibt unverändert.
  - Bestellung vorerst per E-Mail, mit Hinweis auf die kommende
    Online-Bestellung.
  - 2 Browsertests mit axe und 375 px.
- **AGB-Entwurf** für Unternehmen: `docs/E7-AGB-ENTWURF.md`, nicht in Kraft.
  Er geht zur Prüfung an die Rechtsberatung; die offenen Punkte stehen am
  Ende.
- **Offen:** Freigabe der Preisseite; Stripe-Konto für E7.2.

**30.11.2026, E7.2 gebaut** (Zweig `claude/e7-2-stripe-20261130`):

- **Datenbank:** `billing_subscriptions` (ein Abo je Organisation) und
  `stripe_events` (jedes Ereignis genau einmal), dazu `stripeCustomerId` an
  der Organisation. Migration `20261201090000_abrechnung`.
- **Bestellung im Bereich „Abo“** der Organisation, nur für Admins mit
  zweitem Faktor (neues Recht `abrechnung.verwalten`):
  - Zahlweise, Plätze (3 bis 49, nie weniger als belegt), Firma,
    USt-IdNr. (optional) und die Bestätigung „als Unternehmen“.
  - Danach geht es weiter zu Stripe Checkout; das Kundenportal deckt Zahlart,
    Rechnungen, Plätze und Kündigung ab.
- **Webhook `/api/abrechnung/stripe`:** Signatur geprüft und genau einmal
  wirksam.
  - Status: `active`, `trialing` und `past_due` ergeben ACTIVE; beendet ergibt
    SUSPENDED (nur lesen, nichts gelöscht).
  - Die Plätze folgen der Menge im Abo.
  - Jede Änderung steht im Prüfprotokoll, eingetragen von „Abrechnung“.
- **Schutz vor Fehlbetrieb:**
  - Ohne Schlüssel ist die Abrechnung aus, und die Preisseite verweist
    weiter auf die E-Mail.
  - Mit Testschlüsseln sehen nur Organisationen aus `ABRECHNUNG_TEST_ORGS`
    den Bereich.
  - Mit Live-Schlüsseln gibt es keine Bestellung ohne `ABRECHNUNG_AGB_URL`.
- **Tests:**
  - Regeln und Konfiguration als Unit-Tests; 6 Integrationstests gegen
    Postgres (darunter SEPA: erst „wird abgeschlossen“, dann aktiv).
  - Browserstrecke `e2e-konto/hub-abo.spec.ts` gegen echten ZITADEL und eine
    Stripe-Attrappe mit Testkasse und Testportal: abbrechen, bezahlen,
    Plätze ändern, Zahlung scheitert und wird nachgeholt, kündigen.
- **Offen bis zum Testkauf bei Stripe:**
  - Stripe-Konto (du).
  - Im Testmodus einrichten:
    - Produkt „Lernpfade Team“ mit den Preisen `lernpfade_team_jaehrlich`
      (144 € je Platz und Jahr) und `lernpfade_team_monatlich` (15 € je
      Platz und Monat);
    - Steuersatz 19 % (`STRIPE_STEUERSATZ_DE`);
    - Kundenportal (Menge ändern, Kündigung zum Laufzeitende);
    - Karte und SEPA;
    - Webhook auf `https://www.lernpfade.net/api/abrechnung/stripe`.
  - `STRIPE_SECRET_KEY` und `STRIPE_WEBHOOK_SECRET` trägst du selbst bei
    Railway ein; `ABRECHNUNG_TEST_ORGS=sbs-deutschland`.
- **Vor dem Live-Betrieb:**
  - Stripe in der Datenschutzerklärung (mit Freigabe).
  - Geprüfte AGB.
  - E7.4 Rechnungen (E7.4a gebaut, Abschnitt 11).

**01.12.2026, E7.3 gebaut** (Zweig `claude/e7-3-testphase-20261201`):

- **Ende der Testphase:** neue Spalte `trialEndsAt`. Neue Organisationen
  bekommen 30 Tage ab Anlage; laufende Testphasen werden in der Migration auf
  „angelegt + 30 Tage“ gesetzt.
- **Sperre ohne Hintergrundlauf:** Ab dem Ende gilt die Organisation sofort
  als gesperrt. Das betrifft Einladungen, Einladungslinks und den Beitritt
  per Domain. Beim ersten Aufruf danach wird `SUSPENDED` gesetzt und
  `trial.ended` ins Prüfprotokoll geschrieben, genau einmal.
  - Mitglieder lernen weiter; Teams, Lernpläne und das Protokoll bleiben.
  - Bestellen bleibt möglich; mit dem Abo wird die Organisation wieder
    `ACTIVE`.
- **Hinweise auf der Seite der Organisation:** Sie erscheinen für alle, die
  einladen dürfen.
  - Während der Testphase das Enddatum.
  - Ab 7 Tagen vorher ein deutlicher Kasten.
  - Nach dem Ende, was weiter geht und was nicht.
  - Statt des Einladeformulars steht dann eine Erklärung mit dem Weg zum Abo.
- **Tests:**
  - Regeln als Unit-Tests, auch für Kalendertage in Berlin über den
    Zeitwechsel.
  - 4 Integrationstests mit verschobener Uhr.
  - Browserstrecke `e2e-konto/hub-testphase.spec.ts`, die das Ende in der
    Datenbank verschiebt.
- **Offen – E7.3b, E-Mail 7 Tage und 1 Tag vor dem Ende:** braucht die
  Freigabe der Texte und einen täglichen Lauf. Entwurf:

  > **Betreff:** Eure Testphase bei Lernpfade endet am {Datum}
  >
  > Hallo {Name},
  >
  > die kostenlose Testphase von „{Organisation}“ endet am {Datum}. Danach
  > lernen alle weiter, und alle Daten bleiben erhalten. Neue Einladungen und
  > Beitritte gibt es dann mit dem Team-Abo: 12 € je Lernende und Monat bei
  > Jahreszahlung, 15 € bei monatlicher Zahlung, netto.
  >
  > Abo abschließen: {Link zur Organisation}
  >
  > Fragen? Antworte einfach auf diese E-Mail.
  > Lernpfade · SBS Deutschland GmbH & Co. KG

  Am Tag vor dem Ende dieselbe E-Mail mit dem Betreff „Eure Testphase bei
  Lernpfade endet morgen“. Empfänger sind nur Admins; ein Abmeldelink ist
  nicht nötig, weil es eine Vertragsmitteilung ist, keine Werbung.

**02.12.2026, E7.3b gebaut** (Zweig `claude/e7-3b-erinnerungen-20261202`, Mailtext am
02.12.2026 freigegeben):

- **Versand:** über die HTTPS-Schnittstelle von Scaleway TEM, weil Railway
  Hobby SMTP sperrt.
  - Der Schlüssel kommt als Railway-Verweis auf konto-mail
    (`${{konto-mail.SCW_SECRET_KEY}}`; Richtlinie: nur Mails senden, nur
    Projekt lernpfade).
  - Absender ist `info@lernpfade.net`, Antworten gehen an
    `info@sbsdeutschland.com`.
- **Empfänger:** nur Admins, unter ihrer bestätigten Adresse.
  - Die Adresse steht seit E7.3b an der Mitgliedschaft: beim Anlegen
    gespeichert, bei jedem Besuch aktualisiert.
  - Beim Wechsel weg von der Admin-Rolle wird sie gelöscht.
- **Lauf:** stündlich im laufenden Hub (`src/server/abrechnung/zeitplan.ts`).
  - Ein Zeitplan bei GitHub liefe nur auf dem Hauptzweig, ein eigener
    Railway-Dienst kostete extra.
  - Der Lauf vermerkt abgelaufene Testphasen auch ohne Seitenaufruf.
  - Die 7-Tage-Mail geht zwischen 7 und 2 Tagen vorher, die letzte ab dem
    Vortag. Ausgefallene Läufe werden nachgeholt, nie geht eine doppelt.
  - `trial_reminders` beansprucht jede Mail vor dem Versand, eindeutig je
    Organisation und Art. Scheitert der Versand an alle Admins, wird der
    Anspruch zurückgegeben.
  - Ins Prüfprotokoll kommt nur, was verschickt wurde, ohne Adressen.
- **Tests:** Regeln, Versand mit nachgebauter Schnittstelle und 4
  Integrationstests mit verschobener Uhr.
- **Nachtrag Datenschutzerklärung:** Sie sollte erwähnen, dass Admin-Adressen
  für Vertragsmitteilungen gespeichert werden. Das braucht deine Freigabe.


## 11. E7.4 Rechnungen (Plan und E7.4a, 02.12.2026)

E7.4 hat zwei Teile. Der erste muss vor dem ersten Verkauf an eine Firma
außerhalb Deutschlands stehen, der zweite erst zum 1.1.2028.

**E7.4a Rechnungsdaten und Umsatzsteuer, live seit 02.12.2026** (#158,
Migration `ust_pruefung` angewandt):

- **Formular:** Zur Firma kommen Straße, Postleitzahl, Ort und Land (die
  27 EU-Länder, Deutschland zuerst). Die USt-IdNr. ist in Deutschland
  freiwillig, sonst Pflicht. Geprüft werden Format und Ländervorsatz
  (Griechenland `EL`) je Land (`src/domain/abrechnung/steuer.ts`).
- **Steuerfall:**
  - Sitz in Deutschland: 19 % über `STRIPE_STEUERSATZ_DE`. Ohne Steuersatz
    bestellt niemand, live gibt es dann keinen Abo-Bereich.
  - Sitz in einem anderen EU-Land: Abfrage bei VIES, der Schnittstelle der
    EU-Kommission (`src/server/abrechnung/vies.ts`), mit unserer USt-IdNr.
    als anfragender Stelle. Nur bei gültiger Nummer geht es weiter, ohne
    Umsatzsteuer (Reverse Charge): Der Kunde ist bei Stripe als `reverse`
    vermerkt, der Checkout hat keinen Steuersatz, und jede Rechnung trägt
    in der Fußzeile den Hinweis „Steuerschuldnerschaft des
    Leistungsempfängers“ auf Deutsch und Englisch (§ 14a Abs. 1 UStG).
  - Sitz außerhalb der EU: online noch nicht, die Seite nennt die
    E-Mail-Adresse. Das klären wir vor dem ersten solchen Verkauf.
  - Ist VIES nicht erreichbar, bestellt niemand ohne Prüfung. Die Seite
    bittet, es in ein paar Minuten noch einmal zu versuchen.
- **Nachweis:** Jede beantwortete Abfrage steht in `vat_checks` (Nummer,
  Ergebnis, Abfragekennung von VIES, Zeit) und im Prüfprotokoll. Eine
  Organisation mit Nachweisen lässt sich nicht löschen (aufbewahrt wie
  Rechnungen, zehn Jahre).
- **Stripe:** Die Anschrift kommt aus unserem Formular. Der Checkout
  überschreibt sie nicht mehr; vorher konnte er ein anderes Land setzen als
  das, nach dem die Steuer berechnet war. Am Kunden steht genau die
  angegebene USt-IdNr.; eine alte fällt weg.
- **Tests:** Regeln je Land, VIES-Antworten (Form am 02.12.2026 am
  Testdienst der EU geprüft), 4 neue Integrationstests. Die Strecke
  `hub-abo` bestellt erst mit Sitz in Österreich (falsches Format, laut
  VIES ungültig, gültig mit Reverse Charge in der Testkasse) und kauft dann
  mit Sitz in Deutschland mit Steuersatz. Dafür gibt es eine VIES-Attrappe
  (`e2e-konto/vies-attrappe.mjs`).

**Vor dem ersten echten Verkauf, für dich im Stripe-Dashboard:**

- Unsere USt-IdNr. `DE345927327` als Steuer-ID des Kontos hinterlegen und auf
  Rechnungen zeigen. Sie gehört auf jede Rechnung (§ 14 Abs. 4 UStG), bei
  Reverse Charge zusammen mit der des Kunden.
- Im Kundenportal Änderungen an Rechnungsanschrift und Steuer-ID
  abschalten. Sonst ändert ein Kunde dort sein Land, und der Steuerfall
  bleibt der alte. Änderungen laufen dann über uns.
- Die Datenschutzhinweise sollten die VIES-Abfrage nennen (Empfänger:
  EU-Kommission und die Steuerverwaltung des Landes). Den Text lege ich dir
  zur Freigabe vor, bevor jemand außerhalb Deutschlands bestellt.

**E7.4b E-Rechnung, offen bis zur Entscheidung:** Pflicht ab 1.1.2028
(Abschnitt 6). Drei Wege:

1. **Selbst erzeugen:** ZUGFeRD (PDF/A-3 mit eingebettetem XML nach EN 16931)
   aus jeder Stripe-Rechnung. Dann ist unser Dokument die Rechnung, nicht
   mehr das PDF von Stripe; zwei Rechnungen für eine Leistung darf es nicht
   geben. Aufwendig, aber ohne neue Kosten.
2. **Buchhaltungsprogramm:** Es übernimmt die Stripe-Rechnungen und stellt
   die E-Rechnung aus. Das braucht ein Konto (Kosten) und deine
   Entscheidung, am besten mit der Steuerberatung.
3. **Stripe selbst:** Vor dem Bau prüfen, ob Stripe inzwischen ZUGFeRD oder
   XRechnung ausgibt.

Empfehlung: Weg 3 zuerst prüfen, sonst Weg 2, wenn die Steuerberatung schon
ein Programm nutzt, sonst Weg 1. Zeit ist bis Herbst 2027.

## 12. E7.5a Angebot für Unternehmen (03.12.2026)

**Live seit 03.12.2026** (#159). Ab 50 Lernenden gibt es
kein Abo zum Selbstbuchen, sondern ein Angebot: Jahresvertrag, Preis je
Platz ab 9 € netto im Monat, Kauf auf Rechnung mit 30 Tagen Zahlungsziel,
auf Wunsch mit Bestellnummer.

**Ablauf:**

1. **Anfrage im Hub:** Im Bereich „Abo“ steht unter dem Team-Abo
   „Ab 50 Lernenden: Angebot für Unternehmen anfordern“. Mit mehr als 49
   Lernenden steht nur noch das Angebot, aufgeklappt.
   - Abgefragt werden Plätze (50 bis 10.000, nicht weniger als heute
     Lernende), Rechnungsdaten wie beim Team-Abo, Bestellnummer und
     Nachricht (beide freiwillig).
   - Die USt-IdNr. wird wie in E7.4a geprüft, außerhalb Deutschlands bei
     VIES.
   - Der Hub legt den Kunden bei Stripe an: Anschrift, Steuerfall,
     Reverse-Charge-Hinweis und die Bestellnummer als Feld auf jeder
     Rechnung.
   - Die Anfrage steht in `offer_requests` und im Prüfprotokoll. Je
     Organisation ist höchstens eine offen; zurückziehen geht jederzeit.
     Wird das Konto der anfragenden Person gelöscht, entfernt der Hub dort
     Kennung, Namen und Nachricht; die Anfrage bleibt.
   - Eine Mail geht an `info@sbsdeutschland.com`, mit allen Angaben und der
     Antwortadresse der anfragenden Person. Scheitert der Versand, steht die
     Anfrage trotzdem; im Log steht `angebotsanfrage_mail_fehlgeschlagen`.
2. **Angebot bei Stripe:** SBS Deutschland erstellt es im Dashboard und
   schickt das PDF (die Schritte stehen unten). Sagt der Kunde zu, wird das
   Angebot im Dashboard als angenommen markiert.
3. **Abo per Webhook:** Stripe legt das Abo an. Der Hub erkennt die
   Organisation am Kunden, Metadaten braucht es nicht.
   - Plätze und Status `ACTIVE` folgen wie beim Team-Abo.
   - Die Anfrage gilt als angenommen.
   - Im Bereich „Abo“ steht „Unternehmen · jährlich“ mit „Zahlung per
     Rechnung, 30 Tage Zahlungsziel“.
   - Ist eine Rechnung überfällig (`invoice.overdue`), steht das im
     Prüfprotokoll. Die Organisation bleibt nutzbar; gesperrt wird erst,
     wenn Stripe das Abo beendet.

**Für SBS Deutschland, je Anfrage im Stripe-Dashboard:**

1. Den Kunden suchen (Name der Firma aus der Mail). Anschrift, USt-IdNr.
   und Bestellnummer stehen schon dort.
2. **Angebote → Angebot erstellen** für diesen Kunden:
   - Produkt „Lernpfade für Unternehmen“ mit einem Preis je Platz und Jahr
     (mindestens 108 € netto, also 9 € im Monat), Menge = Plätze.
   - Bei Kunden mit Sitz in Deutschland den Steuersatz 19 % wählen, bei
     Reverse Charge keinen.
   - Zahlung: **Rechnung senden**, Zahlungsziel 30 Tage.
   - Laufzeit ein Jahr, Verlängerung wie im Vertrag.
3. Das Angebot abschließen und als PDF an die Antwortadresse aus der Mail
   schicken.
4. Sagt der Kunde zu (per Mail oder mit unterschriebenem PDF), das Angebot
   als angenommen markieren. Stripe legt dann das Abo an und schickt die
   erste Rechnung.
5. Das Abo steht nach wenigen Sekunden im Hub. Kommt es nicht, im Dashboard
   unter **Entwickler → Webhooks** nach fehlgeschlagenen Zustellungen
   sehen.
6. Zieht der Kunde die Anfrage im Hub zurück, kommt eine Mail; ein
   offenes Angebot dann im Dashboard stornieren.

**Einmalig, vor dem ersten Angebot.** Im Testkonto am 03.12.2026 eingerichtet
und mit Test-Uhren geprüft (Ende 30 Tage nach Fälligkeit, vorher zwei
Erinnerungen). Das Live-Konto braucht dasselbe noch einmal:

- Im Webhook-Ziel des Hubs zusätzlich das Ereignis `invoice.overdue`
  abonnieren.
- Unter **Abrechnung → Automatisierungen** die Meldung „Rechnung
  überfällig“ einschalten, etwa 1 Tag nach Fälligkeit. Mahnungen per Mail
  schickt Stripe dann selbst.
- Festlegen, was nach einer langen Überfälligkeit geschieht: Abo
  beenden (dann sperrt der Hub die Organisation) oder offen lassen. Mein
  Vorschlag: nach 30 Tagen beenden, vorher zwei Mahnungen.

**Bewusst nicht in E7.5a:**

- Staffelpreise werden nicht festgelegt. Den Preis legt SBS Deutschland je
  Angebot fest, mindestens 9 €.
- Das Angebot entsteht nicht im Hub, sondern bei Stripe. Bei wenigen
  Angeboten im Jahr lohnt sich eigener Code dafür nicht.
- Kein Wechsel vom Team-Abo zum Angebot im Hub. Das geht per Mail; SBS
  Deutschland passt das Abo bei Stripe an.

**Tests:**

- Regeln der Anfrage (Grenzen, Bereinigung, Mailzeilen).
- 5 Integrationstests: Anfrage mit Mail und Antwortadresse, zweite
  Anfrage, Zurückziehen, VIES und Rechte, Mailfehler ohne Daten im Log,
  Abo per Rechnung mit überfälliger Rechnung, höchstens eine offene
  Anfrage in der Datenbank.
- Die Strecke `hub-abo` hat einen zweiten Test. Die Stripe-Attrappe hat
  dafür die Seite `/angebote`, die die Arbeit im Dashboard nachspielt.
