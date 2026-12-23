#!/usr/bin/env node
/**
 * E4.4 — Drift-Check für den Anmeldevertrag (docs/learning-auth/).
 *
 * Prüft, nur lesend:
 *  1. Jede App führt bytegleiche Kopien der kanonischen Dateien.
 *  2. Jede App hat ihren Adapter `src/server/auth/zentral-app.ts` mit
 *     `ANMELDE_COOKIE = '<app>_anmeldung'` und `STARTSEITE`.
 *  3. `src/server/env.ts` nimmt die Felder des Vertrags auf und prüft sie.
 *  4. Die Hinweisseite `/auth/fehler` nutzt die Texte des Vertrags.
 *  5. Das Schema hat die Felder der Verknüpfung und der Rückkanal-Abmeldung.
 *  6. `openid-client`, `jose` und die Festlegung von `oauth4webapi` stimmen in
 *     allen Apps überein.
 *  7. Die Plattformquellen nehmen das Zugriffstoken des Hubs an (E4.5).
 *  8. `session.ts` beendet Sitzungen nach Konto-Ereignissen (E05B), und das
 *     Einrichtungsskript meldet genau die Ereignisse des Vertrags.
 *     Der Lauf über gelöschte Konten ist in jeder App eingeplant.
 *  9. Der Hub prüft Konto-Ereignisse mit derselben Datei (`zentral-ereignis.ts`)
 *     und liest jede Sitzung gegen seinen Sperrvermerk (E05B). Sein Abgleich
 *     meldet den Apps höchstens so viele gelöschte Konten, wie sie annehmen.
 *
 * Es wird nichts repariert. Aufruf: `node scripts/check-learning-auth.mjs`.
 * Exit-Code 0 = alles im Vertrag, 1 = Drift (mit Liste der Befunde).
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const canonicalDir = path.join(root, 'docs', 'learning-auth');

const APPS = ['pythonpfad', 'sqlpfad', 'aipfad'];

/**
 * Kanonische Datei → Ziel in jeder App (relativ zur App-Wurzel). Ein dritter
 * Eintrag beschränkt die Datei auf die genannten Apps.
 */
const SHARED = [
  ['zentral-zustand.ts', 'src/server/auth/zentral-zustand.ts'],
  ['zentral-identitaet.ts', 'src/server/auth/zentral-identitaet.ts'],
  ['zentral-konfiguration.ts', 'src/server/auth/zentral-konfiguration.ts'],
  ['zentral-protokoll.ts', 'src/server/auth/zentral-protokoll.ts'],
  ['zentral.ts', 'src/server/auth/zentral.ts'],
  ['zentral-konto.ts', 'src/server/auth/zentral-konto.ts'],
  ['zentral-cookie.ts', 'src/server/auth/zentral-cookie.ts'],
  ['zentral-hinweise.ts', 'src/server/auth/zentral-hinweise.ts'],
  ['zentral-zugriff.ts', 'src/server/auth/zentral-zugriff.ts'],
  ['zentral-ereignis.ts', 'src/server/auth/zentral-ereignis.ts'],
  ['zentral-loeschung.ts', 'src/server/auth/zentral-loeschung.ts'],
  [
    'zentral-loeschzeitplan.ts',
    'src/server/auth/zentral-loeschzeitplan.ts',
    ['pythonpfad', 'sqlpfad'],
  ],
  ['route-anmelden.ts', 'src/app/auth/anmelden/route.ts'],
  ['route-rueckkehr.ts', 'src/app/auth/rueckkehr/route.ts'],
  ['route-abmelden-rueckkanal.ts', 'src/app/auth/abmelden-rueckkanal/route.ts'],
  ['route-konto-ereignis.ts', 'src/app/auth/konto-ereignis/route.ts'],
  ['route-konto-abgleich.ts', 'src/app/auth/konto-abgleich/route.ts'],
  ['zentral-zustand.test.ts', 'tests/unit/zentral-zustand.test.ts'],
  ['zentral-identitaet.test.ts', 'tests/unit/zentral-identitaet.test.ts'],
  ['zentral-konfiguration.test.ts', 'tests/unit/zentral-konfiguration.test.ts'],
  ['zentral-ereignis.test.ts', 'tests/unit/zentral-ereignis.test.ts'],
  ['zentral-abgleich.test.ts', 'tests/unit/zentral-abgleich.test.ts'],
  [
    'zentral-loeschzeitplan.test.ts',
    'tests/unit/zentral-loeschzeitplan.test.ts',
    ['pythonpfad', 'sqlpfad'],
  ],
  ['zentrale-anmeldung.integration.test.ts', 'tests/integration/zentrale-anmeldung.test.ts'],
  ['e2e-konto.ts', 'e2e-konto/konto.ts'],
  ['e2e-zentrale-anmeldung.spec.ts', 'e2e-konto/zentrale-anmeldung.spec.ts'],
];

const PAKETE = ['openid-client', 'jose'];

const failures = [];
const fail = (message) => failures.push(message);
const rel = (file) => path.relative(root, file);
const read = (file) => (existsSync(file) ? readFileSync(file) : null);
const text = (file) => read(file)?.toString('utf8') ?? null;

for (const [canonical, target, apps = APPS] of SHARED) {
  const canonicalFile = path.join(canonicalDir, canonical);
  const soll = read(canonicalFile);
  if (soll === null) {
    fail(`kanonische Datei fehlt: ${rel(canonicalFile)}`);
    continue;
  }
  for (const app of apps) {
    const file = path.join(root, app, target);
    const ist = read(file);
    if (ist === null) fail(`${app}: Kopie fehlt: ${rel(file)}`);
    else if (!ist.equals(soll))
      fail(`${app}: weicht vom Vertrag ab: ${rel(file)} (Quelle ${canonical})`);
  }
}

// E4.5b: Der Hub nutzt den signierten Anmeldezustand des Vertrags.
{
  const soll = read(path.join(canonicalDir, 'zentral-zustand.ts'));
  const ist = read(path.join(root, 'lernpfade/src/server/konto/zentral-zustand.ts'));
  if (ist === null) fail('lernpfade: Kopie fehlt: lernpfade/src/server/konto/zentral-zustand.ts');
  else if (soll && !ist.equals(soll)) fail('lernpfade: zentral-zustand.ts weicht vom Vertrag ab');
  const hilfe = read(path.join(root, 'lernpfade/e2e-konto/konto.ts'));
  const hilfeSoll = read(path.join(canonicalDir, 'e2e-konto.ts'));
  if (hilfe === null) fail('lernpfade: Kopie fehlt: lernpfade/e2e-konto/konto.ts');
  else if (hilfeSoll && !hilfe.equals(hilfeSoll)) fail('lernpfade: e2e-konto/konto.ts weicht vom Vertrag ab');
}

// E05B: Der Hub nimmt Konto-Ereignisse an, mit derselben Signaturprüfung wie
// die Apps, und keine Sitzung gilt ohne Blick auf den Sperrvermerk.
{
  const soll = read(path.join(canonicalDir, 'zentral-ereignis.ts'));
  const ist = read(path.join(root, 'lernpfade/src/server/konto/zentral-ereignis.ts'));
  if (ist === null) fail('lernpfade: Kopie fehlt: lernpfade/src/server/konto/zentral-ereignis.ts');
  else if (soll && !ist.equals(soll)) fail('lernpfade: zentral-ereignis.ts weicht vom Vertrag ab');
  const route = text(path.join(root, 'lernpfade/src/app/auth/konto-ereignis/route.ts')) ?? '';
  if (!route.includes('export async function POST') || !route.includes('sperreEintragen(')) {
    fail('lernpfade: /auth/konto-ereignis fehlt oder trägt keinen Sperrvermerk ein');
  }
  const cookies = text(path.join(root, 'lernpfade/src/server/konto/cookies.ts')) ?? '';
  if (!cookies.includes('sitzungGesperrt(')) {
    fail('lernpfade: sitzungLesen prüft den Sperrvermerk nicht (cookies.ts)');
  }
  const anwendungen = text(path.join(root, 'konto/einrichtung/anwendungen.mjs')) ?? '';
  if (anwendungen.includes('ereignisse: false')) {
    fail('konto/einrichtung/anwendungen.mjs: eine Anwendung ist von den Konto-Ereignissen ausgenommen');
  }
}

// E05B: ZITADEL schickt genau die Ereignisse, nach denen die Apps Sitzungen
// beenden. Die Liste steht im Vertrag und im Einrichtungsskript.
{
  const liste = (quelle, name) =>
    [...(quelle?.match(new RegExp(`${name}\\s*=\\s*\\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(
      /'([a-z.]+)'/g,
    )].map((treffer) => treffer[1]);
  const vertrag = liste(text(path.join(canonicalDir, 'zentral-ereignis.ts')), 'SITZUNGEN_BEENDEN');
  const einrichtung = liste(text(path.join(root, 'konto/einrichtung/einrichten.mjs')), 'EREIGNISSE');
  if (vertrag.length === 0 || vertrag.join() !== einrichtung.join()) {
    fail(
      `konto/einrichtung/einrichten.mjs: EREIGNISSE (${einrichtung.join(', ')}) ≠ SITZUNGEN_BEENDEN (${vertrag.join(', ')})`,
    );
  }
}

// E05B: Der Hub meldet einer App nie mehr gelöschte Konten auf einmal, als sie
// annimmt, und ruft die Adresse auf, unter der ihre Route liegt.
{
  const grenze = (quelle, name) => quelle?.match(new RegExp(`export const ${name} = (\\d+);`))?.[1];
  const hub = grenze(
    text(path.join(root, 'lernpfade/src/server/konto/konto-abgleich.ts')),
    'HOECHSTENS_FEHLEND',
  );
  const vertrag = grenze(
    text(path.join(canonicalDir, 'zentral-loeschung.ts')),
    'HOECHSTENS_JE_ABGLEICH',
  );
  if (!hub || hub !== vertrag) {
    fail(`lernpfade: HOECHSTENS_FEHLEND (${hub}) ≠ HOECHSTENS_JE_ABGLEICH (${vertrag}) des Vertrags`);
  }
  const abgleich = text(path.join(root, 'lernpfade/src/server/konto/app-abgleich.ts')) ?? '';
  if (!abgleich.includes("APP_ABGLEICH_PFAD = '/auth/konto-abgleich'")) {
    fail('lernpfade: app-abgleich.ts ruft /auth/konto-abgleich nicht auf');
  }
}

const versionen = {};
for (const app of APPS) {
  const adapter = text(path.join(root, app, 'src/server/auth/zentral-app.ts'));
  if (adapter === null) {
    fail(`${app}: Adapter fehlt: ${app}/src/server/auth/zentral-app.ts`);
  } else {
    if (!adapter.includes(`export const ANMELDE_COOKIE = '${app}_anmeldung';`)) {
      fail(`${app}: zentral-app.ts setzt ANMELDE_COOKIE nicht auf '${app}_anmeldung'`);
    }
    if (!/export const STARTSEITE = '\/[a-z-]+';/.test(adapter)) {
      fail(`${app}: zentral-app.ts nennt keine STARTSEITE`);
    }
  }

  const env = text(path.join(root, app, 'src/server/env.ts')) ?? '';
  if (!env.includes('...zentraleAnmeldungFelder') || !env.includes('pruefeZentraleAnmeldung')) {
    fail(`${app}: src/server/env.ts nimmt die Felder des Vertrags nicht auf`);
  }

  const seite = text(path.join(root, app, 'src/app/auth/fehler/page.tsx')) ?? '';
  if (!seite.includes('hinweisFuer(')) {
    fail(`${app}: /auth/fehler fehlt oder nutzt die Texte des Vertrags nicht`);
  }

  // E4.5: Die Plattformquellen nehmen das Zugriffstoken des Hubs an.
  for (const quelle of ['progress-source', 'review-source']) {
    const route = text(path.join(root, app, `src/app/api/platform/${quelle}/route.ts`)) ?? '';
    if (!route.includes('nutzerAusHubToken(request)')) {
      fail(`${app}: /api/platform/${quelle} prüft kein Zugriffstoken des Hubs (nutzerAusHubToken)`);
    }
  }

  // E05B: Die Route der Konto-Ereignisse braucht diese Funktion der App.
  const sitzung = text(path.join(root, app, 'src/server/auth/session.ts')) ?? '';
  if (!sitzung.includes('export async function destroyKontoSitzungen(sub: string, vor: Date)')) {
    fail(`${app}: session.ts ohne destroyKontoSitzungen(sub, vor)`);
  }

  // E05B: Der Lauf über gelöschte Konten hängt an einem Zeitplan der App, in
  // AIPfad am Aufbewahrungslauf, sonst am Start des Servers.
  const [plan, aufruf] =
    app === 'aipfad'
      ? ['src/app/api/cron/retention/route.ts', 'await loeschlaufTrocken(requestId)']
      : ['src/instrumentation.ts', 'starteLoeschlauf()'];
  if (!(text(path.join(root, app, plan)) ?? '').includes(aufruf)) {
    fail(`${app}: ${plan} startet den Lauf über gelöschte Konten nicht (${aufruf})`);
  }

  const schema = text(path.join(root, app, 'prisma/schema.prisma')) ?? '';
  for (const feld of [
    'authSubject  String?   @unique',
    'authLinkedAt DateTime?',
    'oidcSid',
    'oidcIdToken',
    'kontoEntferntAm DateTime?',
  ]) {
    if (!schema.includes(feld)) fail(`${app}: Schema ohne ${feld.split(' ')[0]}`);
  }

  const paket = JSON.parse(text(path.join(root, app, 'package.json')) ?? '{}');
  versionen[app] = {
    ...Object.fromEntries(PAKETE.map((name) => [name, paket.dependencies?.[name]])),
    oauth4webapi: paket.overrides?.oauth4webapi,
  };
}

const [erste, ...weitere] = APPS;
for (const name of [...PAKETE, 'oauth4webapi']) {
  if (!versionen[erste][name]) fail(`${erste}: ${name} ist nicht festgelegt`);
  for (const app of weitere) {
    if (versionen[app][name] !== versionen[erste][name]) {
      fail(
        `${app}: ${name} ${versionen[app][name] ?? 'fehlt'}, ${erste} hat ${versionen[erste][name]}`,
      );
    }
  }
}

if (failures.length > 0) {
  console.error(`Anmeldevertrag: ${failures.length} Befund(e)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(
  `Anmeldevertrag: ${SHARED.length} Dateien in ${APPS.length} Apps bytegleich, Adapter, Umgebung, Schema und Pakete stimmen.`,
);
