# Anmeldevertrag — Anmeldung über das gemeinsame Konto (E4.2, E4.4)

PythonPfad, SQLPfad und AIPfad melden über das gemeinsame Konto
(konto.lernpfade.net, ZITADEL) an. Das Konto bestätigt, wer jemand ist.
Sitzung, Rollen und Lernstand bleiben in jeder App. Pläne:
`docs/E4-2-BAUPLAN.md` und `docs/E4-4-BAUPLAN.md`.

## Ablage und Synchronisation

Wie bei Shell, Komponenten und Tokens: kein gemeinsames Paket, sondern
**bytegleiche Kopien**. Kanonisch ist dieser Ordner.

| Kanonisch (`docs/learning-auth/`)        | Kopie je App                                   |
| ---------------------------------------- | ---------------------------------------------- |
| `zentral-zustand.ts`                     | `src/server/auth/zentral-zustand.ts`           |
| `zentral-identitaet.ts`                  | `src/server/auth/zentral-identitaet.ts`        |
| `zentral-konfiguration.ts`               | `src/server/auth/zentral-konfiguration.ts`     |
| `zentral-protokoll.ts`                   | `src/server/auth/zentral-protokoll.ts`         |
| `zentral.ts`                             | `src/server/auth/zentral.ts`                   |
| `zentral-konto.ts`                       | `src/server/auth/zentral-konto.ts`             |
| `zentral-cookie.ts`                      | `src/server/auth/zentral-cookie.ts`            |
| `zentral-hinweise.ts`                    | `src/server/auth/zentral-hinweise.ts`          |
| `zentral-zugriff.ts`                     | `src/server/auth/zentral-zugriff.ts`           |
| `zentral-ereignis.ts`                    | `src/server/auth/zentral-ereignis.ts`          |
| `zentral-loeschung.ts`                   | `src/server/auth/zentral-loeschung.ts`         |
| `zentral-loeschzeitplan.ts`              | `src/server/auth/zentral-loeschzeitplan.ts` ¹  |
| `route-anmelden.ts`                      | `src/app/auth/anmelden/route.ts`               |
| `route-rueckkehr.ts`                     | `src/app/auth/rueckkehr/route.ts`              |
| `route-abmelden-rueckkanal.ts`           | `src/app/auth/abmelden-rueckkanal/route.ts`    |
| `route-konto-ereignis.ts`                | `src/app/auth/konto-ereignis/route.ts`         |
| `route-konto-abgleich.ts`                | `src/app/auth/konto-abgleich/route.ts`         |
| `zentral-zustand.test.ts`                | `tests/unit/zentral-zustand.test.ts`           |
| `zentral-identitaet.test.ts`             | `tests/unit/zentral-identitaet.test.ts`        |
| `zentral-konfiguration.test.ts`          | `tests/unit/zentral-konfiguration.test.ts`     |
| `zentral-ereignis.test.ts`               | `tests/unit/zentral-ereignis.test.ts`          |
| `zentral-abgleich.test.ts`               | `tests/unit/zentral-abgleich.test.ts`          |
| `zentral-loeschzeitplan.test.ts`         | `tests/unit/zentral-loeschzeitplan.test.ts` ¹  |
| `zentrale-anmeldung.integration.test.ts` | `tests/integration/zentrale-anmeldung.test.ts` |
| `e2e-konto.ts`                           | `e2e-konto/konto.ts`                           |
| `e2e-zentrale-anmeldung.spec.ts`         | `e2e-konto/zentrale-anmeldung.spec.ts`         |

¹ Nur PythonPfad und SQLPfad. AIPfad ruft den Lauf im vorhandenen
Aufbewahrungslauf auf (`/api/cron/retention`).

Geändert wird nur hier. Danach in alle drei Apps kopieren und prüfen:

```bash
node scripts/check-learning-auth.mjs
```

Der Check läuft in `.github/workflows/lernpfade-ci.yml` als eigener Job. Er
scheitert, wenn:

- eine Kopie fehlt oder abweicht,
- ein Adapter fehlt,
- `env.ts` die Felder nicht aufnimmt,
- `/auth/fehler` die Texte nicht nutzt,
- das Schema ohne die Verknüpfungsfelder ist,
- `session.ts` ohne `destroyKontoSitzungen(sub, vor)` ist,
- der Lauf über gelöschte Konten nicht eingeplant ist,
- der Hub beim Abgleich mehr gelöschte Konten meldet, als die Apps annehmen,
- oder `openid-client`, `jose` und die Festlegung von `oauth4webapi`
  zwischen den Apps abweichen.

## App-eigen

- `src/server/auth/zentral-app.ts`: `ANMELDE_COOKIE` (`<app>_anmeldung`)
  und `STARTSEITE` nach der Anmeldung.
- `src/server/env.ts`: nimmt `...zentraleAnmeldungFelder` auf und prüft mit
  `pruefeZentraleAnmeldung`.
- `src/server/auth/session.ts`:
  - `createSession(userId, zentral?)`,
  - `destroySession()` mit Rückgabe `{ zentral, idToken }`,
  - `destroyZentraleSitzungen()`,
  - `destroyKontoSitzungen(sub, vor)` (E05B): alle Sitzungen der Person mit
    `createdAt` vor dem Ereignis.
- `src/app/auth/fehler/page.tsx`: eigene Bausteine, Texte aus
  `zentral-hinweise.ts`.
- `/anmelden`, `/registrieren`, `logoutAction`, der Proxy mit `?ziel=`.
- Der Proxy setzt die Anfrage-Kennung (E06): eine neue je Anfrage, 16
  Hexadezimalzeichen, als `x-request-id` an den Server und als
  `X-Request-Id` in die Antwort. Was der Client unter diesem Namen schickt,
  überschreibt er.
- `e2e-konto/app.ts`: Startseite, Cookie-Name, Onboarding, wo „Abmelden“
  steht. Dazu `playwright.konto.config.ts`.

## Was der Vertrag regelt

Die Sicherheitsbegründung steht in `aipfad/docs/SECURITY.md`, Abschnitt
„Anmeldung über das gemeinsame Konto“. Kurz:

- Code-Flow mit PKCE, `state` und `nonce`.
- Signierter Zustand, 30 Minuten gültig. Geht er verloren, startet die
  Anmeldung einmal selbst neu.
- Rücksprungziele nur relativ.
- Verbunden oder angelegt wird nur mit bestätigter Adresse.
- Adminrechte nur mit zweitem Faktor.
- Abmelden über `end_session`, Rückkanal-Abmeldung nach Back-Channel
  Logout 1.0.
- Konto-Ereignisse (E05B): Die Rückkanal-Abmeldung meldet nur das Abmelden.
  Passworttausch, Sperre, Deaktivierung und Löschung schickt ZITADEL über
  eine Ausführung (Actions v2) an `POST /auth/konto-ereignis`, eingerichtet
  mit `konto/einrichtung/einrichten.mjs --ereignisse`. Die Route prüft die
  Signatur `ZITADEL-Signature` (HMAC-SHA256 über `<t>.<Inhalt>`, 300 s
  Toleranz) mit `AUTH_EREIGNIS_SCHLUESSEL` und beendet alle Sitzungen der
  Person, die vor dem Ereignis entstanden sind. Ohne den Schlüssel ist die
  Route nicht vorhanden (404). ZITADEL stellt einmal zu und wiederholt
  nicht; was verloren geht, steht in `aipfad/docs/SECURITY.md`.
  Der Hub nimmt dieselben Ereignisse an, mit einer bytegleichen Kopie von
  `zentral-ereignis.ts` in `lernpfade/src/server/konto/`. Seine Sitzung
  liegt nur im Cookie; statt Sitzungen zu löschen, vermerkt er die Person
  mit dem Zeitpunkt (`lernpfade/src/server/konto/sperrliste.ts`).
- Gelöschte Konten (E05B, `zentral-loeschung.ts`): `user.removed` beendet
  alle Sitzungen der Person, ersetzt Name und Adresse durch Platzhalter und
  setzt `User.kontoEntferntAm`. Damit ist die Adresse wieder frei. Der
  Lernstand bleibt; ein täglicher Lauf zählt, bei wem die Frist von 14 Tagen
  um ist, und löscht noch nichts. Meldet sich dieselbe Kennung wieder an,
  nimmt `zentral-konto.ts` die Vormerkung zurück. Stand und nächste Schritte:
  `aipfad/docs/ENTERPRISE-ROADMAP.md`, E05B.
- Konto-Abgleich (E05B, `route-konto-abgleich.ts`): holt verpasste Löschungen
  nach. `GET /auth/konto-abgleich` nennt dem Hub die Kennungen (`sub`) der
  verbundenen, noch nicht vorgemerkten Personen. Er schlägt sie beim Konto nach
  (`lernpfade/src/server/konto/app-abgleich.ts`) und schickt mit `POST`
  höchstens fünf zurück, deren Löschung das Konto belegt. Die App merkt sie vor;
  die 14 Tage beginnen dann. Beides nur mit dem Diensttoken der Plattform
  (`istPlattformDienst()`), ohne `AUTH_PLATTFORM_SUB` ist der Weg aus.
- Protokollzeilen (`zentral-protokoll.ts`) tragen `requestId`. Das ist die
  Anfrage-Kennung des Proxys (`neueAnfrageId(request.headers)`); fehlt sie,
  entsteht eine eigene.
- `?bestaetigen=1` verlangt eine frische Anmeldung beim Konto. Wann sie war,
  liest `anmeldezeitAus()` aus dem gespeicherten ID-Token; SQLPfad nutzt das
  vor dem Löschen eines Kontos.
- Plattformquellen (E4.5, `docs/E4-5-BAUPLAN.md`): Mit
  `Authorization: Bearer` nehmen `/api/platform/{progress,review}-source` nur
  ein Zugriffstoken des Hubs an (`zentral-zugriff.ts`, `pruefeHubToken()`).
  Geprüft werden Signatur, Aussteller, Ablauf, Zielgruppe und `client_id` =
  `AUTH_HUB_CLIENT_ID`. Ohne diesen Wert ist der Weg aus.
- Team-Quelle (E5.2, `docs/E5-PLAN.md`): `istPlattformDienst()` in
  `zentral-zugriff.ts` nimmt nur das Diensttoken des Maschinenkontos der
  Plattform an (`pruefeDiensttoken()`: Signatur, Aussteller, Ablauf, `sub` =
  `AUTH_PLATTFORM_SUB`). Ohne diesen Wert ist der Weg aus. Die Team-Quelle
  selbst ist ein Plattformadapter (`src/server/platform/team-source-http.ts`,
  `scripts/check-platform-sources.mjs`).
