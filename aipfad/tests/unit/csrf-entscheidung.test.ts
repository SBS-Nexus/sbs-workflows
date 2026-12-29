import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * E05C: Das nie angebundene Double-Submit-CSRF-Verfahren ist entfernt.
 *
 * Belegt wird die Entscheidung so, wie die Roadmap es verlangt: Kein Pfad
 * liest das Feld `csrfSecret` mehr, und die alten Bausteine sind nicht
 * zurückgekehrt. Ungenutzter Sicherheitscode sähe wie Schutz aus und wäre
 * keiner. Wirksam sind `SameSite=Lax`, die Herkunftsprüfung von Next.js für
 * Server Actions und die bedingte Prüfung in `src/proxy.ts`.
 *
 * Die Spalte selbst bleibt bis E05E stehen und wird bei jeder Anmeldung noch
 * geschrieben. Erlaubt sind deshalb genau diese Fundstellen.
 */

const SRC = path.join(import.meta.dirname, '../../src');

/** Wo `csrfSecret` noch stehen darf, und warum. */
const ERLAUBT: Record<string, string> = {
  'server/auth/session.ts': 'Schreiben in createSession, die Spalte ist NOT NULL',
  'server/konto/datenverzeichnis.ts': 'als Geheimnis aus der Datenauskunft ausgenommen',
  'server/observability/logger.ts': 'Schwärzungsliste der Protokollierung',
};

function quelldateien(verzeichnis: string): string[] {
  return readdirSync(verzeichnis, { withFileTypes: true }).flatMap((eintrag) => {
    const voll = path.join(verzeichnis, eintrag.name);
    if (eintrag.isDirectory()) return eintrag.name === 'generated' ? [] : quelldateien(voll);
    return /\.(ts|tsx)$/.test(eintrag.name) ? [voll] : [];
  });
}

const dateien = quelldateien(SRC).map((voll) => ({
  name: path.relative(SRC, voll).split(path.sep).join('/'),
  inhalt: readFileSync(voll, 'utf8'),
}));

describe('E05C: kein Double-Submit-CSRF mehr', () => {
  it('findet überhaupt Quelldateien', () => {
    expect(dateien.length).toBeGreaterThan(100);
  });

  it('kennt die alten Bausteine nicht mehr', () => {
    const muster = /\b(assertCsrf|getCsrfToken|CsrfError|CSRF_COOKIE(?:_NAME)?)\b|aipfad_csrf/;
    expect(dateien.filter((datei) => muster.test(datei.inhalt)).map((d) => d.name)).toEqual([]);
  });

  it('nennt csrfSecret nur an den erlaubten Stellen', () => {
    const fundstellen = dateien
      .filter((datei) => datei.inhalt.includes('csrfSecret'))
      .map((datei) => datei.name)
      .sort();
    expect(fundstellen).toEqual(Object.keys(ERLAUBT).sort());
  });

  it('schreibt csrfSecret in der Sitzungsverwaltung nur, liest es nie', () => {
    const sitzung = dateien.find((datei) => datei.name === 'server/auth/session.ts')!;
    const zeilen = sitzung.inhalt.split('\n').filter((zeile) => zeile.includes('csrfSecret'));
    expect(zeilen).toHaveLength(1);
    expect(zeilen[0]).toMatch(/^\s*csrfSecret: randomBytes\(32\)\.toString\('base64url'\),$/);
  });
});
