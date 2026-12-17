import { describe, expect, it } from 'vitest';
import {
  alsEuro,
  alsZahl,
  frage,
  kiAnfrageAlsText,
  kiAntwortAlsText,
  kostenJeTausend,
  nachrichten,
  type KiAnfrage,
  type KiErgebnis,
  type Lage,
  type Modell,
} from '@/domain/ki-api/simulator';

/**
 * Der Simulator hinter dem KI-API-Labor. Er bildet drei Regeln nach, die
 * mehrere Anbieter übereinstimmend dokumentieren: Der Verlauf kommt mit jeder
 * Anfrage, Eingabe und Ausgabe zählen getrennt, und eine abgeschnittene
 * Antwort kommt trotzdem mit 200.
 */

const KLEIN: Modell = { id: 'klein', name: 'Klein', preisEingabe: 1, preisAusgabe: 5 };
const GROSS: Modell = { id: 'gross', name: 'Groß', preisEingabe: 10, preisAusgabe: 50 };
const MODELLE = [KLEIN, GROSS];

const LAGE: Lage = {
  bausteine: [
    { id: 'regeln', rolle: 'system', titel: 'Regeln', text: 'Kurz.', token: 10, fest: true },
    { id: 'akte', rolle: 'user', titel: 'Akte', text: 'Akte …', token: 5000, fest: false },
    { id: 'auszug', rolle: 'user', titel: 'Auszug', text: 'Auszug …', token: 200, fest: false },
    { id: 'frage', rolle: 'user', titel: 'Frage', text: 'Wie viel?', token: 10, fest: true },
  ],
  bedarf: [
    {
      einerVon: ['akte', 'auszug'],
      antwort: { text: 'Dazu fehlt mir etwas.', token: 8 },
      hinweis: 'Es fehlt die Unterlage.',
    },
  ],
  antwort: { text: 'Es sind genau zwölf Stück, Stand heute.', token: 100 },
  zuSchwach: [
    {
      modell: 'klein',
      antwort: { text: 'Es sind elf Stück.', token: 20 },
      hinweis: 'Das kleine Modell verzählt sich.',
    },
  ],
  budget: 10,
};

const loese = (teil: Partial<KiAnfrage> = {}, lage: Lage = LAGE): KiErgebnis => {
  const ergebnis = frage(MODELLE, lage, {
    modell: 'gross',
    maxToken: 1000,
    mitgeschickt: ['auszug'],
    ...teil,
  });
  if (!ergebnis) throw new Error('Modell unbekannt.');
  return ergebnis;
};

describe('Nachrichten und Verbrauch', () => {
  it('schickt feste und gewählte Nachrichten in der Reihenfolge des Gesprächs', () => {
    const ids = nachrichten(LAGE, {
      modell: 'klein',
      maxToken: 1,
      mitgeschickt: ['auszug', 'akte'],
    }).map((n) => n.id);
    expect(ids).toEqual(['regeln', 'akte', 'auszug', 'frage']);
  });

  it('zählt alles Mitgeschickte als Eingabe und nur Geschriebenes als Ausgabe', () => {
    expect(loese()).toMatchObject({ eingabeToken: 220, ausgabeToken: 100 });
    expect(loese({ mitgeschickt: ['akte', 'auszug'] }).eingabeToken).toBe(5220);
  });

  it('macht eine höhere Obergrenze nicht teurer', () => {
    expect(loese({ maxToken: 4000 }).kostenJeTausend).toBe(
      loese({ maxToken: 100 }).kostenJeTausend,
    );
  });

  it('rechnet Eingabe und Ausgabe mit getrennten Preisen, auf ganze Cent', () => {
    expect(kostenJeTausend(KLEIN, 1000, 1000)).toBe(6);
    expect(kostenJeTausend(GROSS, 220, 100)).toBe(7.2);
    expect(kostenJeTausend(KLEIN, 3, 1)).toBe(0.01);
  });
});

describe('Ergebnis', () => {
  it('löst mit passendem Modell, nötiger Unterlage und im Rahmen', () => {
    expect(loese()).toMatchObject({ geloest: true, stoppgrund: 'end', text: LAGE.antwort.text });
  });

  it('schneidet an der Obergrenze ab, ohne ein Wort zu zerteilen', () => {
    const ergebnis = loese({ maxToken: 50 });
    expect(ergebnis).toMatchObject({ geloest: false, stoppgrund: 'max_tokens', ausgabeToken: 50 });
    expect(LAGE.antwort.text.startsWith(`${ergebnis.text} `)).toBe(true);
    expect(ergebnis.text.length).toBeLessThan(LAGE.antwort.text.length);
  });

  it('gilt bei genau erreichter Länge als vollständig', () => {
    expect(loese({ maxToken: 100 }).stoppgrund).toBe('end');
  });

  it('antwortet ohne die nötige Unterlage ausweichend und nennt den Grund', () => {
    expect(loese({ mitgeschickt: [] })).toMatchObject({
      geloest: false,
      text: 'Dazu fehlt mir etwas.',
      erklaerung: 'Es fehlt die Unterlage.',
    });
  });

  it('lässt ein zu schwaches Modell falsch antworten, obwohl nichts fehlt', () => {
    expect(loese({ modell: 'klein' })).toMatchObject({
      geloest: false,
      stoppgrund: 'end',
      erklaerung: 'Das kleine Modell verzählt sich.',
    });
  });

  it('weist eine richtige, aber zu teure Antwort zurück und nennt beide Beträge', () => {
    const ergebnis = loese({ mitgeschickt: ['akte'] });
    expect(ergebnis.geloest).toBe(false);
    expect(ergebnis.erklaerung).toContain(alsEuro(ergebnis.kostenJeTausend));
    expect(ergebnis.erklaerung).toContain('10,00 €');
    expect(loese({ mitgeschickt: ['akte'] }, { ...LAGE, budget: undefined }).geloest).toBe(true);
  });

  it('kennt nur die vorgesehenen Modelle', () => {
    expect(
      frage(MODELLE, LAGE, { modell: 'unbekannt', maxToken: 10, mitgeschickt: [] }),
    ).toBeNull();
  });
});

describe('Darstellung', () => {
  it('zeigt die Anfrage mit gültigem JSON und einem Beispielschlüssel', () => {
    const text = kiAnfrageAlsText(LAGE, {
      modell: 'klein',
      maxToken: 300,
      mitgeschickt: ['auszug'],
    });
    const [kopf, body] = text.split('\n\n');
    expect(kopf).toContain('POST /v1/antworten HTTP/1.1');
    expect(kopf).toContain('Host: api.sprachmodell.example');
    expect(kopf).toContain('Bearer beispiel-schluessel');
    expect(JSON.parse(body ?? '')).toMatchObject({
      model: 'klein',
      max_tokens: 300,
      messages: [{ role: 'system' }, { role: 'user' }, { role: 'user' }],
    });
  });

  it('meldet auch eine abgeschnittene Antwort mit 200', () => {
    const text = kiAntwortAlsText('gross', loese({ maxToken: 50 }));
    expect(text.startsWith('HTTP/1.1 200 OK')).toBe(true);
    expect(JSON.parse(text.split('\n\n')[1] ?? '')).toMatchObject({
      stop_reason: 'max_tokens',
      usage: { input_tokens: 220, output_tokens: 50 },
    });
  });

  it('schreibt Zahlen und Beträge deutsch', () => {
    expect(alsZahl(24_100)).toBe('24.100');
    expect(alsZahl(1_234_567)).toBe('1.234.567');
    expect(alsZahl(50)).toBe('50');
    expect(alsEuro(0.5)).toBe('0,50 €');
  });
});
