#!/usr/bin/env node
/**
 * Drift-Check für die gemeinsame Lernbühne (Lernerlebnis, Etappe 3).
 *
 * Prüft, nur lesend:
 *  1. AIPfad, PythonPfad und SQLPfad führen bytegleiche Kopien der kanonischen
 *     Dateien aus `docs/learning-stage/`.
 *  2. Jede App bindet das CSS in `src/app/globals.css` ein und definiert keine
 *     der Klassen daneben noch einmal selbst.
 *  3. Jede App benutzt die Bühne auf ihrer Lektionsseite, den Zettel in ihren
 *     Aufträgen und die Karte in ihren kleinen Modellen, statt eine ungenutzte Kopie neben einer eigenen Lösung
 *     zu führen.
 *
 * Es wird nichts repariert. Aufruf: `node scripts/check-learning-stage.mjs`.
 * Exit-Code 0 = alles im Vertrag, 1 = Drift (mit Liste der Befunde).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const canonicalDir = path.join(root, 'docs', 'learning-stage');

/** Kanonische Datei → Ziel in jeder App (relativ zur App-Wurzel). */
const SHARED = {
  'learning-stage.css': 'src/styles/learning-stage.css',
  'learning-stage.ts': 'src/lib/learning-stage.ts',
  'learning-stage.test.ts': 'tests/unit/learning-stage.test.ts',
  'betrieb.ts': 'src/lib/betrieb.ts',
  'buehnen-pruefung.ts': 'e2e/buehnen-pruefung.ts',
  'aufdeck-liste.tsx': 'src/components/lernbuehne/aufdeck-liste.tsx',
  'auftrags-zettel.tsx': 'src/components/lernbuehne/auftrags-zettel.tsx',
  'buehnen-kopf.tsx': 'src/components/lernbuehne/buehnen-kopf.tsx',
  'buehnen-symbole.tsx': 'src/components/lernbuehne/buehnen-symbole.tsx',
  'modell-karte.tsx': 'src/components/lernbuehne/modell-karte.tsx',
  'modul-weg.tsx': 'src/components/lernbuehne/modul-weg.tsx',
  'schritt-leiste.tsx': 'src/components/lernbuehne/schritt-leiste.tsx',
  'zeichen-rahmen.tsx': 'src/components/lernbuehne/zeichen-rahmen.tsx',
};

/** Wo die Lektion jeder App ihre Bühne aufbaut. */
const APPS = {
  aipfad: 'src/app/lektion/[slug]/[schritt]/page.tsx',
  pythonpfad: 'src/app/(app)/lernen/[slug]/lesson-workspace.tsx',
  sqlpfad: 'src/components/aufgabe/lektionsbuehne.tsx',
};

/** Wo jede App ihre Aufträge aus dem Betrieb zeigt. */
const AUFTRAEGE = {
  aipfad: 'src/app/auftraege/[slug]/[schritt]/page.tsx',
  pythonpfad: 'src/app/(app)/projekte/[slug]/project-workspace.tsx',
  sqlpfad: 'src/components/projekt/projekt-zettel.tsx',
};

/** Wo jede App ihre kleinen Modelle sammelt, und was sie dafür rechnet. */
const MODELLE = 'src/components/lektion/modelle';

const CSS_IMPORT = "@import '../styles/learning-stage.css';";

const failures = [];
const fail = (message) => failures.push(message);
const rel = (file) => path.relative(root, file);
const read = (file) => (existsSync(file) ? readFileSync(file) : null);

for (const [name, target] of Object.entries(SHARED)) {
  const canonicalFile = path.join(canonicalDir, name);
  const canonical = read(canonicalFile);
  if (canonical === null) {
    fail(`kanonische Datei fehlt: ${rel(canonicalFile)}`);
    continue;
  }
  for (const app of Object.keys(APPS)) {
    const file = path.join(root, app, target);
    const copy = read(file);
    if (copy === null) fail(`Kopie fehlt: ${rel(file)}`);
    else if (!copy.equals(canonical)) fail(`Kopie weicht ab: ${rel(file)} ≠ ${rel(canonicalFile)}`);
  }
}

for (const [app, stage] of Object.entries(APPS)) {
  const globalsFile = path.join(root, app, 'src/app/globals.css');
  const globals = read(globalsFile)?.toString('utf8') ?? '';
  if (!globals.includes(CSS_IMPORT))
    fail(`${rel(globalsFile)} bindet das CSS der Lernbühne nicht ein (${CSS_IMPORT})`);
  if (/\.lp-stage[\w-]*[^{};]*\{/.test(globals.replace(/\/\*[\s\S]*?\*\//g, '')))
    fail(`${rel(globalsFile)}: Regeln für .lp-stage gehören in den Vertrag, nicht in die App`);

  const stageFile = path.join(root, app, stage);
  const source = read(stageFile)?.toString('utf8');
  if (source === undefined) fail(`fehlt: ${rel(stageFile)}`);
  else {
    for (const part of ['schritt-leiste', 'buehnen-kopf'])
      if (!source.includes(`'@/components/lernbuehne/${part}'`))
        fail(`${rel(stageFile)} nutzt den gemeinsamen Baustein ${part} nicht`);
  }

  const orderFile = path.join(root, app, AUFTRAEGE[app]);
  const order = read(orderFile)?.toString('utf8');
  if (order === undefined) fail(`fehlt: ${rel(orderFile)}`);
  else if (!order.includes(`'@/components/lernbuehne/auftrags-zettel'`))
    fail(`${rel(orderFile)} nutzt den gemeinsamen Baustein auftrags-zettel nicht`);

  const modelDir = path.join(root, app, MODELLE);
  const models = existsSync(modelDir)
    ? readdirSync(modelDir).filter(
        (name) => name.endsWith('-modell.tsx') && name !== 'kleines-modell.tsx',
      )
    : [];
  if (models.length === 0) fail(`keine kleinen Modelle in ${rel(modelDir)}`);
  for (const name of models) {
    const source = read(path.join(modelDir, name)).toString('utf8');
    if (!source.includes(`'@/components/lernbuehne/modell-karte'`))
      fail(`${rel(path.join(modelDir, name))} nutzt den gemeinsamen Baustein modell-karte nicht`);
  }
}

if (failures.length > 0) {
  console.error(`Lernbühne: ${failures.length} Abweichung(en) vom Vertrag`);
  for (const message of failures) console.error(`  ✗ ${message}`);
  console.error(
    '\nKanonisch ist docs/learning-stage/ — dort ändern und in alle drei Apps kopieren.',
  );
  process.exit(1);
}

console.log(
  `Lernbühne: ${Object.keys(SHARED).length} Vertragsdateien in ${Object.keys(APPS).length} Apps ` +
    'bytegleich, CSS eingebunden, Lektionen, Aufträge und Modelle bauen darauf auf.',
);
