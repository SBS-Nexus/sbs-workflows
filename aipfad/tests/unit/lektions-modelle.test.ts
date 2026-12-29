import { describe, expect, it } from 'vitest';
import { course } from '@/content/course';
import { bearbeiteDatei, fuehreGitBefehlAus } from '@/domain/git/working-tree';
import { baueGraph } from '@/domain/git/branches';
import {
  CHUNK_SAETZE,
  DREI_ORTE_START,
  GESPRAECH,
  MODELL_VON_LEKTION,
  TREFFERLISTE,
  ZEIGER_COMMITS_HOECHSTENS,
  ZEIGER_START,
  chunkMitPaar,
  chunkVorschau,
  dreiOrteSchritt,
  dreiOrteUrteil,
  herausgefallen,
  kommazahl,
  mergeVorschau,
  modellVonLektion,
  pfeilAehnlichkeit,
  pfeilUrteil,
  trefferGuete,
  trefferUrteil,
  zeigerCommit,
  zeigerWechsel,
  type DreiOrteSchritt,
} from '@/domain/lektion/modelle';

describe('Zuordnung der kleinen Modelle', () => {
  it('nennt nur Lektionen, die es gibt', () => {
    const slugs = new Set(course.modules.flatMap((m) => m.lessons.map((l) => l.slug)));
    for (const slug of Object.keys(MODELL_VON_LEKTION)) expect(slugs, slug).toContain(slug);
  });

  it('liefert ohne Modell nichts, auch nicht für geerbte Namen', () => {
    expect(modellVonLektion('die-drei-orte')).toBe('drei-orte');
    expect(modellVonLektion('was-ist-aipfad')).toBeNull();
    expect(modellVonLektion('toString')).toBeNull();
  });
});

describe('Kontextfenster', () => {
  const tokens = (n: number): number[] => GESPRAECH.slice(0, n).map((m) => m.tokens);

  it('verliert von vorn, sobald der Platz nicht reicht', () => {
    expect(herausgefallen(tokens(4), 100)).toBe(0);
    expect(herausgefallen(tokens(5), 100)).toBe(1);
    expect(herausgefallen(tokens(8), 100)).toBe(4);
    expect(herausgefallen(tokens(8), 180)).toBe(0);
    expect(herausgefallen([], 60)).toBe(0);
  });

  it('hat für jede Stellung mindestens die neueste Nachricht im Fenster', () => {
    for (let n = 1; n <= GESPRAECH.length; n++) {
      for (let fenster = 60; fenster <= 180; fenster += 20) {
        expect(herausgefallen(tokens(n), fenster)).toBeLessThan(n);
      }
    }
  });
});

describe('Drei Orte', () => {
  const lauf = (...schritte: DreiOrteSchritt[]) =>
    schritte.reduce(dreiOrteSchritt, DREI_ORTE_START);

  it('nimmt beim Commit nur die vorgemerkte Fassung mit', () => {
    const vorher = lauf('aendern', 'add', 'aendern');
    expect(vorher).toEqual({ arbeitsverzeichnis: 3, stagingArea: 2, repository: 1 });
    expect(dreiOrteUrteil(vorher)).toContain('Ein Commit nimmt nur Fassung 2 mit');
    expect(dreiOrteSchritt(vorher, 'commit')).toEqual({
      arbeitsverzeichnis: 3,
      stagingArea: 2,
      repository: 2,
    });
  });

  it('beschreibt jeden Zustand', () => {
    expect(dreiOrteUrteil(lauf())).toContain('nichts zu tun');
    expect(dreiOrteUrteil(lauf('aendern'))).toContain('nur im Arbeitsverzeichnis');
    expect(dreiOrteUrteil(lauf('aendern', 'add'))).toContain('Der nächste Commit nimmt sie mit');
    expect(dreiOrteUrteil(lauf('aendern', 'add', 'commit'))).toContain('nichts zu tun');
  });

  it('stimmt Schritt für Schritt mit dem Git-Simulator der Labs überein', () => {
    const pfad = 'preise.md';
    const folge: DreiOrteSchritt[] = [
      ...(['commit', 'aendern', 'commit', 'add', 'aendern', 'commit'] as const),
      ...(['add', 'add', 'commit', 'aendern', 'aendern', 'add', 'commit'] as const),
    ];
    let orte = DREI_ORTE_START;
    let lab = {
      dateien: [{ pfad, arbeitsbaum: '1', index: '1', head: '1' }],
      commits: [{ id: 'c01', nachricht: 'Start', stand: { [pfad]: '1' } }],
    } as Parameters<typeof fuehreGitBefehlAus>[0];
    for (const schritt of folge) {
      orte = dreiOrteSchritt(orte, schritt);
      lab =
        schritt === 'aendern'
          ? bearbeiteDatei(lab, pfad, String(orte.arbeitsverzeichnis))
          : fuehreGitBefehlAus(lab, schritt === 'add' ? `git add ${pfad}` : 'git commit -m "x"')
              .zustand;
      expect(lab.dateien[0], schritt).toMatchObject({
        arbeitsbaum: String(orte.arbeitsverzeichnis),
        index: String(orte.stagingArea),
        head: String(orte.repository),
      });
    }
  });
});

describe('Zeiger und Merge', () => {
  it('bewegt beim Commit nur den eigenen Branch', () => {
    const nachher = zeigerCommit(ZEIGER_START);
    expect(nachher.branches).toEqual({ main: 'c03', feature: 'c02' });
    const drueben = zeigerCommit(zeigerWechsel(nachher));
    expect(drueben.aktuellerBranch).toBe('feature');
    expect(drueben.branches).toEqual({ main: 'c03', feature: 'c04' });
    expect(drueben.commits.find((c) => c.id === 'c04')?.eltern).toEqual(['c02']);
  });

  it('wird Fast-Forward genau dann, wenn auf main nichts dazukam', () => {
    for (let aufMain = 0; aufMain <= 2; aufMain++) {
      for (let aufFeature = 1; aufFeature <= 3; aufFeature++) {
        const { vorher, nachher, art } = mergeVorschau(aufMain, aufFeature);
        const spitze = nachher.commits.find((c) => c.id === nachher.branches.main);
        expect(nachher.aktuellerBranch).toBe('main');
        if (aufMain === 0) {
          expect(art).toBe('fast-forward');
          expect(nachher.branches.main).toBe(vorher.branches.feature);
          expect(nachher.commits).toHaveLength(vorher.commits.length);
        } else {
          expect(art).toBe('merge-commit');
          expect(spitze?.eltern).toEqual([vorher.branches.main, vorher.branches.feature]);
        }
      }
    }
  });

  it('passt in jeder Stellung in die Zeichnung mit fünf Spalten und zwei Zeilen', () => {
    let zustand = ZEIGER_START;
    while (zustand.commits.length < ZEIGER_COMMITS_HOECHSTENS) zustand = zeigerCommit(zustand);
    const bilder = [zustand, mergeVorschau(2, 3).vorher, mergeVorschau(2, 3).nachher];
    for (const knoten of bilder.flatMap(baueGraph)) {
      expect(knoten.spalte).toBeLessThan(5);
      expect(knoten.zeile).toBeLessThan(2);
    }
  });
});

describe('Zwei Pfeile', () => {
  it('trifft die bekannten Winkel und schreibt keine negative Null', () => {
    expect(pfeilAehnlichkeit(0, 2)).toBe(1);
    expect(pfeilAehnlichkeit(60, 2)).toBe(0.5);
    expect(Object.is(pfeilAehnlichkeit(90, 3), 0)).toBe(true);
    expect(pfeilAehnlichkeit(180, 1)).toBe(-1);
    expect(kommazahl(pfeilAehnlichkeit(120, 1), 2)).toBe('−0,50');
  });

  it('hängt nur vom Winkel ab, nie von der Länge', () => {
    for (let winkel = 0; winkel <= 180; winkel += 5) {
      const werte = [1, 1.5, 2, 2.5, 3].map((laenge) => pfeilAehnlichkeit(winkel, laenge));
      expect(new Set(werte).size, `${winkel} Grad`).toBe(1);
      expect(pfeilUrteil(winkel).length).toBeGreaterThan(20);
    }
  });
});

describe('Trefferliste', () => {
  it('rechnet Precision und Recall für jedes k', () => {
    const treffer = TREFFERLISTE.map((_, i) => trefferGuete(i + 1).relevantGefunden);
    expect(treffer).toEqual([1, 2, 2, 3, 3, 3, 4, 4]);
    expect(trefferGuete(2)).toMatchObject({ precision: 1, recall: 0.5 });
    expect(trefferUrteil(trefferGuete(2))).toContain('Dafür fehlt noch etwas');
    expect(trefferUrteil(trefferGuete(3))).toContain('Etwas Unpassendes');
    expect(trefferUrteil(trefferGuete(7))).toContain('alles Passende');
  });
});

describe('Chunks', () => {
  it('trennt Regel und Ausnahme nur bei kleinen Chunks ohne passenden Overlap', () => {
    expect(chunkMitPaar(chunkVorschau(1, 0))).toBeNull();
    expect(chunkMitPaar(chunkVorschau(2, 0))).toBeNull();
    expect(chunkMitPaar(chunkVorschau(2, 1))).toBe(2);
    expect(chunkMitPaar(chunkVorschau(3, 0))).toBe(1);
    expect(chunkVorschau(2, 1)).toHaveLength(5);
  });

  it('deckt in jeder Stellung alle Sätze ab', () => {
    for (let groesse = 1; groesse <= 4; groesse++) {
      for (let overlap = 0; overlap < groesse; overlap++) {
        const chunks = chunkVorschau(groesse, overlap);
        expect(chunks[0]?.von).toBe(0);
        expect(chunks.at(-1)?.bis).toBe(CHUNK_SAETZE.length - 1);
      }
    }
  });
});
