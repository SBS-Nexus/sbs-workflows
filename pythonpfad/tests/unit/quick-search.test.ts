import { describe, expect, it } from 'vitest';
import { appearanceKey, themeAfterToggle } from '@/lib/preferences/appearance';
import {
  APPEARANCE_ENTRIES,
  areaEntries,
  foldForSearch,
  fuzzyMatch,
  rankEntries,
  searchSections,
  splitByRanges,
  startSections,
  type SearchableEntry,
  type SearchEntry,
} from '@/lib/quick-search';

describe('Textfaltung', () => {
  it('macht Umlaute und ß vergleichbar', () => {
    expect(foldForSearch('Schleife')).toBe('schleife');
    expect(foldForSearch('Ausführen')).toBe('ausfuhren');
    expect(foldForSearch('Straße')).toBe('strasse');
    expect(foldForSearch('ÜBUNG')).toBe('ubung');
  });
});

describe('Unscharfe Suche', () => {
  it('findet zusammenhängende Teilzeichenketten', () => {
    const match = fuzzyMatch('Was ist ein Programm?', 'programm');
    expect(match).not.toBeNull();
    expect(match?.ranges).toEqual([{ start: 12, end: 20 }]);
  });

  it('findet Zeichen auch verteilt über den Text', () => {
    const match = fuzzyMatch('Entscheidungen treffen', 'etreffen');
    expect(match).not.toBeNull();
  });

  it('lehnt ab, wenn ein Zeichen fehlt', () => {
    expect(fuzzyMatch('Schleifen', 'schleifex')).toBeNull();
  });

  it('behandelt Umlaute auf beiden Seiten gleich', () => {
    expect(fuzzyMatch('Code ausführen', 'ausfuhren')).not.toBeNull();
    expect(fuzzyMatch('Code ausfuhren', 'ausführen')).not.toBeNull();
    expect(fuzzyMatch('Straße', 'strasse')).not.toBeNull();
  });

  it('verzichtet im zweiten Anlauf lieber auf die Hervorhebung als auf den Treffer', () => {
    // „strasse" hat ein s mehr als die längentreue Faltung von „Straße".
    // Gefunden wird der Eintrag trotzdem – nur eben ohne markierte Stellen,
    // weil die Positionen nach der ß-Auflösung nicht mehr passen würden.
    const match = fuzzyMatch('Straße', 'strasse');
    expect(match).not.toBeNull();
    expect(match?.ranges).toEqual([]);
  });

  it('liefert Trefferbereiche, die exakt auf den Originaltext passen', () => {
    const text = 'Übungen zu Schleifen';
    const match = fuzzyMatch(text, 'schleif');
    expect(match).not.toBeNull();
    const range = match?.ranges[0];
    expect(range).toBeDefined();
    // Der springende Punkt: Trotz Umlaut im Text stimmen die Indizes.
    expect(text.slice(range!.start, range!.end)).toBe('Schleif');
  });

  it('bewertet Wortanfänge höher als Treffer mitten im Wort', () => {
    const amAnfang = fuzzyMatch('Fehler finden', 'fe');
    const mittendrin = fuzzyMatch('Oberfläche', 'fe');
    expect(amAnfang).not.toBeNull();
    expect(mittendrin).not.toBeNull();
    expect(amAnfang!.score).toBeGreaterThan(mittendrin!.score);
  });

  it('bevorzugt zusammenhängende Treffer gegenüber verstreuten', () => {
    const zusammen = fuzzyMatch('Projekte', 'proj');
    const verstreut = fuzzyMatch('Python rechnet oft jetzt', 'proj');
    expect(zusammen).not.toBeNull();
    expect(verstreut).not.toBeNull();
    expect(zusammen!.score).toBeGreaterThan(verstreut!.score);
  });

  it('schiebt Treffer zum späteren Wortanfang, statt am ersten Zeichen zu kleben', () => {
    // Das „a" aus „Code" wäre der erste Fund, gemeint ist aber „ausführen".
    const match = fuzzyMatch('Code ausführen', 'ausf');
    expect(match?.ranges).toEqual([{ start: 5, end: 9 }]);
  });

  it('nimmt die Eingabe an einem Stück statt verstreuter Anfangsbuchstaben', () => {
    const titel = ['Agenten bewerten', 'Arbeitsverzeichnis', 'Teilauftrag abgeben', 'Aufgabe'];
    const reihenfolge = rankEntries(
      titel.map((title) => ({ title })),
      'ab',
    ).map((treffer) => treffer.item.title);
    expect(reihenfolge).toEqual(['Teilauftrag abgeben', 'Aufgabe']);
  });

  it('markiert mehrere Wörter samt Leerzeichen und lieber den Wortanfang', () => {
    expect(fuzzyMatch('Was ist ein Programm?', 'ein prog')?.ranges).toEqual([
      { start: 8, end: 16 },
    ]);
    expect(fuzzyMatch('Eingabe abfangen', 'ab')?.ranges).toEqual([{ start: 8, end: 10 }]);
  });

  it('behandelt eine leere Eingabe als Treffer ohne Hervorhebung', () => {
    expect(fuzzyMatch('Egal', '')).toEqual({ score: 0, ranges: [], whole: true });
    expect(fuzzyMatch('Egal', '   ')).toEqual({ score: 0, ranges: [], whole: true });
  });

  it('lehnt Eingaben ab, die länger als der Text sind', () => {
    expect(fuzzyMatch('kurz', 'sehr viel laenger')).toBeNull();
  });
});

describe('Bewertete Liste', () => {
  const EINTRAEGE: SearchableEntry[] = [
    { title: 'Schleifen wiederholen' },
    { title: 'Was ist ein Programm?' },
    { title: 'Fortschritt', keywords: 'dashboard statistik kompetenz' },
  ];

  it('sortiert den besten Treffer nach vorn', () => {
    const results = rankEntries(EINTRAEGE, 'schleif');
    expect(results[0]?.item.title).toBe('Schleifen wiederholen');
  });

  it('findet über Stichwörter, hebt dort aber nichts hervor', () => {
    const results = rankEntries(EINTRAEGE, 'dashboard');
    expect(results[0]?.item.title).toBe('Fortschritt');
    expect(results[0]?.ranges).toEqual([]);
  });

  it('gewichtet Stichworttreffer schwächer als Titeltreffer', () => {
    const eintraege: SearchableEntry[] = [
      { title: 'Statistik' },
      { title: 'Fortschritt', keywords: 'statistik' },
    ];
    const results = rankEntries(eintraege, 'statistik');
    expect(results[0]?.item.title).toBe('Statistik');
  });

  it('hält die Höchstzahl ein', () => {
    const viele = Array.from({ length: 50 }, (_, index) => ({ title: `Aufgabe ${index}` }));
    expect(rankEntries(viele, 'aufgabe', 5)).toHaveLength(5);
  });

  it('liefert bei leerer Eingabe alle Einträge bis zur Höchstzahl', () => {
    expect(rankEntries(EINTRAEGE, '')).toHaveLength(3);
  });
});

describe('Zerlegung für die Hervorhebung', () => {
  it('setzt den Text lückenlos wieder zusammen', () => {
    const text = 'Was ist ein Programm?';
    const match = fuzzyMatch(text, 'prog');
    const parts = splitByRanges(text, match?.ranges ?? []);
    expect(parts.map((part) => part.text).join('')).toBe(text);
    expect(parts.filter((part) => part.highlighted).map((part) => part.text)).toEqual(['Prog']);
  });

  it('kommt ohne Trefferbereiche zurecht', () => {
    expect(splitByRanges('Ohne Treffer', [])).toEqual([
      { text: 'Ohne Treffer', highlighted: false },
    ]);
  });
});

describe('Stichwörter', () => {
  const BEREICHE: SearchableEntry[] = [
    { title: 'Fortschritt', keywords: 'dashboard statistik kompetenz übersicht' },
  ];

  it('zählen nur vom Wortanfang an', () => {
    expect(rankEntries(BEREICHE, 'stat')).toHaveLength(1);
    expect(rankEntries(BEREICHE, 'ubersicht')).toHaveLength(1);
    // Alle Buchstaben kommen vor, aber kein Wort beginnt so.
    expect(rankEntries(BEREICHE, 'board')).toHaveLength(0);
  });

  it('dürfen in anderer Reihenfolge stehen als die Eingabe', () => {
    expect(rankEntries(BEREICHE, 'kompetenz dashboard')).toHaveLength(1);
  });
});

describe('Trefferliste', () => {
  const EINTRAEGE: SearchEntry[] = [
    ...areaEntries('sql', { learn: 'module kurs', review: 'auffrischen' }),
    { id: 'l1', title: 'Verbinden mit JOIN', kind: 'lektion', href: '/lernen/l1', resume: true },
    { id: 'l2', title: 'Zeilen auswählen', kind: 'lektion', href: '/lernen/l2' },
    { id: 'p1', title: 'Verbinden und Gruppieren', kind: 'projekt', href: '/projekte/p1' },
    ...APPEARANCE_ENTRIES,
  ];

  it('hat eindeutige Kennungen und je Eintrag genau ein Ziel', () => {
    expect(new Set(EINTRAEGE.map((eintrag) => eintrag.id)).size).toBe(EINTRAEGE.length);
    for (const eintrag of EINTRAEGE)
      expect([eintrag.href, eintrag.action].filter(Boolean), eintrag.id).toHaveLength(1);
  });

  it('stellt die Gruppe mit dem besten Treffer nach oben', () => {
    const gruppen = searchSections(EINTRAEGE, 'zeilen');
    expect(gruppen[0]?.title).toBe('Lektionen');
    expect(gruppen[0]?.items[0]?.item.id).toBe('l2');
  });

  it('nummeriert über alle Gruppen hinweg', () => {
    const nummern = searchSections(EINTRAEGE, 'verbinden').flatMap((gruppe) =>
      gruppe.items.map((eintrag) => eintrag.index),
    );
    expect(nummern.length).toBeGreaterThan(1);
    expect(nummern).toEqual(nummern.map((_, index) => index));
  });

  it('lässt Zufallstreffer weg, wenn es einen klaren gibt', () => {
    const titel = searchSections(EINTRAEGE, 'wiederholen').flatMap((gruppe) =>
      gruppe.items.map((eintrag) => eintrag.item.title),
    );
    expect(titel).toEqual(['Wiederholen']);
  });

  it('zeigt verstreute Buchstaben nur, wenn nichts an einem Stück passt', () => {
    const titel = ['Freigabeliste für Server', 'Pipeline in Stufen'].map((title) => ({ title }));
    const gefunden = (eingabe: string): string[] =>
      rankEntries(titel, eingabe).map((treffer) => treffer.item.title);
    expect(gefunden('list')).toEqual(['Freigabeliste für Server']);
    // Ohne Vokale getippt: Hier helfen die verstreuten Buchstaben.
    expect(gefunden('ppln')).toEqual(['Pipeline in Stufen']);
  });

  it('findet die gemeinsamen Aktionen mit naheliegenden Wörtern', () => {
    expect(rankEntries(EINTRAEGE, 'dunkel')[0]?.item.id).toBe('aktion-farbschema');
    expect(rankEntries(EINTRAEGE, 'dark')[0]?.item.id).toBe('aktion-farbschema');
    expect(rankEntries(EINTRAEGE, 'animation')[0]?.item.id).toBe('aktion-bewegung');
  });

  it('zeigt ohne Eingabe Angefangenes, Bereiche und Aktionen', () => {
    const gruppen = startSections(EINTRAEGE);
    expect(gruppen.map((gruppe) => gruppe.title)).toEqual(['Weiterlernen', 'Bereiche', 'Aktionen']);
    expect(gruppen[0]?.items.map((eintrag) => eintrag.item.id)).toEqual(['l1']);
    expect(startSections(areaEntries('sql', {})).map((gruppe) => gruppe.title)).toEqual([
      'Bereiche',
    ]);
  });
});

describe('Hell und Dunkel', () => {
  it('wechselt immer auf die andere Seite und folgt dem System, wo es passt', () => {
    expect(themeAfterToggle(false, false)).toBe('dark');
    expect(themeAfterToggle(true, false)).toBe('system');
    expect(themeAfterToggle(true, true)).toBe('light');
    expect(themeAfterToggle(false, true)).toBe('system');
  });

  it('behält die Schlüssel, unter denen die Wahl schon gespeichert ist', () => {
    expect(appearanceKey('python', 'theme')).toBe('pythonpfad-theme');
    expect(appearanceKey('sql', 'reduce-motion')).toBe('sqlpfad-reduce-motion');
    expect(appearanceKey('ai', 'theme')).toBe('aipfad-theme');
  });
});
