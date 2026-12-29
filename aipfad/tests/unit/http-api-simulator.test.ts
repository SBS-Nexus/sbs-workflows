import { describe, expect, it } from 'vitest';
import {
  anfrageAlsText,
  antwortAlsText,
  beantworte,
  neuerBestand,
  neuerVerlauf,
  sende,
  zerlegeZiel,
  type Anfrage,
  type Auftrag,
  type Ziel,
} from '@/domain/http-api/simulator';

/**
 * Der Simulator hinter dem HTTP-Labor. Er muss sich an RFC 9110 halten, sonst
 * übt das Labor etwas Falsches ein.
 */

const AUFTRAEGE: Auftrag[] = [
  { id: 15, titel: 'Aufzug warten', prioritaet: 'normal', status: 'erledigt' },
  { id: 17, titel: 'Altes Regal abbauen', prioritaet: 'normal', status: 'offen' },
];

const anfrage = (teil: Partial<Anfrage> = {}): Anfrage => ({
  methode: 'GET',
  ziel: '/v1/auftraege',
  schluessel: 'lesen',
  inhaltstyp: 'keiner',
  body: '',
  ...teil,
});

const anlegen = (body: string, teil: Partial<Anfrage> = {}): Anfrage =>
  anfrage({
    methode: 'POST',
    schluessel: 'schreiben',
    inhaltstyp: 'application/json',
    body,
    ...teil,
  });

const frage = (a: Anfrage): ReturnType<typeof beantworte>['antwort'] =>
  beantworte(a, neuerBestand(AUFTRAEGE)).antwort;

describe('Adressen', () => {
  it('trennt Pfad und Query und nimmt auch die volle Adresse der API an', () => {
    expect(zerlegeZiel('/v1/auftraege?status=offen')?.pfad).toBe('/v1/auftraege');
    expect(zerlegeZiel('/v1/auftraege?status=offen')?.query.get('status')).toBe('offen');
    expect(zerlegeZiel(' https://api.werkstatt.example/v1/auftraege/17 ')?.pfad).toBe(
      '/v1/auftraege/17',
    );
  });

  it.each(['', 'auftraege', '//boese.example/v1/auftraege', 'https://boese.example/v1/auftraege'])(
    'lehnt „%s“ ab',
    (ziel) => {
      expect(zerlegeZiel(ziel)).toBeNull();
      expect(frage(anfrage({ ziel })).status).toBe(400);
    },
  );
});

describe('Statuscodes', () => {
  it.each([
    ['Liste lesen', anfrage(), 200],
    ['einen Auftrag lesen', anfrage({ ziel: '/v1/auftraege/17' }), 200],
    ['unbekannte Nummer', anfrage({ ziel: '/v1/auftraege/99' }), 404],
    ['unbekannter Pfad', anfrage({ ziel: '/v1/auftrag' }), 404],
    ['Schrägstrich am Ende', anfrage({ ziel: '/v1/auftraege/' }), 404],
    ['ohne Schlüssel', anfrage({ schluessel: 'keiner' }), 401],
    ['PUT auf die Liste', anfrage({ methode: 'PUT', schluessel: 'schreiben' }), 405],
    ['löschen mit Leseschlüssel', anfrage({ methode: 'DELETE', ziel: '/v1/auftraege/17' }), 403],
    ['anlegen ohne Content-Type', anlegen('{}', { inhaltstyp: 'keiner' }), 415],
    ['anlegen mit kaputtem JSON', anlegen("{ 'titel': 'Lampe' }"), 400],
    ['anlegen ohne Titel', anlegen('{}'), 422],
    ['anlegen mit einer Liste', anlegen('[]'), 422],
    ['anlegen mit fremdem Feld', anlegen('{"titel":"Lampe","admin":true}'), 422],
    ['anlegen', anlegen('{"titel":"Lampe tauschen","prioritaet":"hoch"}'), 201],
    ['unbekannter Filterwert', anfrage({ ziel: '/v1/auftraege?status=weg' }), 400],
  ] as const)('%s → %i', (_name, a, status) => {
    expect(frage(a).status).toBe(status);
  });

  it('schickt die Header mit, die RFC 9110 zu 401, 405 und 201 vorsieht', () => {
    const header = (a: Anfrage): Record<string, string> =>
      Object.fromEntries(frage(a).header.map((h) => [h.name, h.wert]));
    expect(header(anfrage({ schluessel: 'keiner' }))['WWW-Authenticate']).toBe('Bearer');
    expect(header(anfrage({ methode: 'PUT', schluessel: 'schreiben' })).Allow).toBe('GET, POST');
    expect(header(anlegen('{"titel":"Lampe tauschen"}')).Location).toBe('/v1/auftraege/18');
  });

  it('nennt bei kaputtem JSON die typische Ursache', () => {
    expect(frage(anlegen("{ 'titel': 'Lampe' }")).erklaerung).toContain(
      'doppelte Anführungszeichen',
    );
    expect(frage(anlegen('{ "titel": "Lampe", }')).erklaerung).toContain('Komma zu viel');
    expect(frage(anlegen('{ titel: "Lampe" }')).erklaerung).toContain('Namen von Feldern');
    expect(frage(anlegen('   ')).erklaerung).toContain('leer');
  });

  it('filtert nach Status und weist auf übergangene Parameter hin', () => {
    expect(JSON.parse(frage(anfrage({ ziel: '/v1/auftraege?status=offen' })).body ?? '')).toEqual({
      anzahl: 1,
      auftraege: [AUFTRAEGE[1]],
    });
    const vertippt = frage(anfrage({ ziel: '/v1/auftraege?stauts=offen' }));
    expect(vertippt.status).toBe(200);
    expect(vertippt.erklaerung).toContain('stauts');
  });
});

describe('Wirkung', () => {
  it('GET ändert nichts, DELETE wirkt zweimal wie einmal, POST nicht', () => {
    const start = neuerBestand(AUFTRAEGE);
    expect(beantworte(anfrage(), start).bestand).toBe(start);

    const loeschen = anfrage({
      methode: 'DELETE',
      ziel: '/v1/auftraege/17',
      schluessel: 'schreiben',
    });
    const einmal = beantworte(loeschen, start);
    const zweimal = beantworte(loeschen, einmal.bestand);
    expect([einmal.antwort.status, zweimal.antwort.status]).toEqual([204, 404]);
    expect(zweimal.bestand).toEqual(einmal.bestand);

    const neu = anlegen('{"titel":"Lampe tauschen"}');
    const a = beantworte(neu, start);
    const b = beantworte(neu, a.bestand);
    expect(b.bestand.auftraege).toHaveLength(AUFTRAEGE.length + 2);
    expect(start.auftraege).toEqual(AUFTRAEGE);
  });

  it('vergibt nach dem Löschen keine Nummer doppelt', () => {
    const loeschen = beantworte(
      anfrage({ methode: 'DELETE', ziel: '/v1/auftraege/17', schluessel: 'schreiben' }),
      neuerBestand(AUFTRAEGE),
    );
    const neu = beantworte(anlegen('{"titel":"Lampe tauschen"}'), loeschen.bestand);
    expect(JSON.parse(neu.antwort.body ?? '').id).toBe(18);
  });
});

describe('Darstellung als HTTP-Text', () => {
  it('zeigt Anfrage und Antwort in der Form von HTTP/1.1', () => {
    expect(
      anfrageAlsText(anlegen('{"titel":"Lampe"}', { ziel: '/v1/auftraege?status=offen' })),
    ).toBe(
      'POST /v1/auftraege?status=offen HTTP/1.1\nHost: api.werkstatt.example\n' +
        'Authorization: Bearer beispiel-schreiben\nContent-Type: application/json\n\n{"titel":"Lampe"}',
    );
    const geloescht = frage(
      anfrage({ methode: 'DELETE', ziel: '/v1/auftraege/17', schluessel: 'schreiben' }),
    );
    expect(antwortAlsText(geloescht)).toBe('HTTP/1.1 204 No Content');
  });
});

describe('Aufgaben', () => {
  it('gelten erst als gelöst, wenn Methode, Pfad, Query, Status und Felder stimmen', () => {
    const ziel: Ziel = {
      art: 'antwort',
      methode: 'GET',
      pfad: '/v1/auftraege',
      query: { status: 'offen' },
      status: 200,
    };
    const start = neuerVerlauf(AUFTRAEGE);
    const ohneFilter = sende(ziel, start, anfrage());
    expect(ohneFilter.geloest).toBe(false);
    expect(ohneFilter.zwischenstand).toContain('noch nicht erreicht');
    expect(sende(ziel, start, anfrage({ ziel: '/v1/auftraege?status=offen' })).geloest).toBe(true);

    const hoch: Ziel = {
      art: 'antwort',
      methode: 'POST',
      pfad: '/v1/auftraege',
      felder: { prioritaet: 'hoch' },
      status: 201,
    };
    const normal = sende(hoch, start, anlegen('{"titel":"Lampe tauschen"}'));
    expect(normal.geloest).toBe(false);
    expect(normal.zwischenstand).toContain('„prioritaet“ ist „normal“ statt „hoch“');
  });

  it('verlorene Antwort: erst nachsehen löst, ein zweites POST legt doppelt an', () => {
    const ziel: Ziel = { art: 'genau-einmal', titel: 'Filter wechseln' };
    const neu = anlegen('{"titel":"Filter wechseln"}');

    // Vor dem Verlust zählt Nachsehen nicht.
    expect(sende(ziel, neuerVerlauf(AUFTRAEGE), anfrage()).geloest).toBe(false);

    const erster = sende(ziel, neuerVerlauf(AUFTRAEGE), neu);
    expect(erster.ergebnis.art).toBe('zeitueberschreitung');
    expect(erster.geloest).toBe(false);
    expect(sende(ziel, erster.verlauf, anfrage()).geloest).toBe(true);

    const zweiter = sende(ziel, erster.verlauf, neu);
    expect(zweiter.ergebnis).toMatchObject({ art: 'antwort', antwort: { status: 201 } });
    const doppelt = sende(ziel, zweiter.verlauf, anfrage());
    expect(doppelt.geloest).toBe(false);
    expect(doppelt.zwischenstand).toContain('2-mal');

    const aufgeraeumt = sende(
      ziel,
      doppelt.verlauf,
      anfrage({ methode: 'DELETE', ziel: '/v1/auftraege/19', schluessel: 'schreiben' }),
    );
    expect(aufgeraeumt.geloest).toBe(false);
    expect(sende(ziel, aufgeraeumt.verlauf, anfrage()).geloest).toBe(true);
  });
});
