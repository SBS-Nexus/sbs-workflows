import assert from 'node:assert/strict';
import test from 'node:test';
import { alteHostsAus, kanonischesZiel, type Anfrage } from './kanonische-adresse.ts';

const LIVE = {
  alteHosts: 'lernpfade-hub-staging.up.railway.app',
  basis: 'https://www.lernpfade.net',
};

function anfrage(teil: Partial<Anfrage> = {}): Anfrage {
  return {
    methode: 'GET',
    hosts: [null, 'lernpfade-hub-staging.up.railway.app'],
    pfad: '/organisation',
    abfrage: '?x=1',
    ...teil,
  };
}

test('die alte Railway-Adresse führt mit Pfad und Abfrage zur Hub-Adresse', () => {
  assert.equal(kanonischesZiel(anfrage(), LIVE), 'https://www.lernpfade.net/organisation?x=1');
  assert.equal(
    kanonischesZiel(anfrage({ pfad: '/', abfrage: '' }), LIVE),
    'https://www.lernpfade.net/',
  );
  assert.equal(
    kanonischesZiel(anfrage({ methode: 'head', abfrage: '' }), LIVE),
    'https://www.lernpfade.net/organisation',
  );
});

test('der Host darf aus x-forwarded-host kommen, mit Port und in Großbuchstaben', () => {
  const ziel = kanonischesZiel(
    anfrage({ hosts: ['Lernpfade-Hub-Staging.up.railway.app:443, proxy.intern', 'intern:8080'] }),
    LIVE,
  );
  assert.equal(ziel, 'https://www.lernpfade.net/organisation?x=1');
});

test('die eigene Adresse, localhost und fremde Hosts bleiben, wo sie sind', () => {
  for (const host of ['www.lernpfade.net', 'localhost:3000', '127.0.0.1:3210', 'healthcheck.railway.app', 'staging.up.railway.app']) {
    assert.equal(kanonischesZiel(anfrage({ hosts: [null, host] }), LIVE), null, host);
  }
  assert.equal(kanonischesZiel(anfrage({ hosts: [] }), LIVE), null, 'ohne Host');
});

test('schreibende Anfragen werden nicht umgeleitet', () => {
  for (const methode of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    assert.equal(kanonischesZiel(anfrage({ methode }), LIVE), null, methode);
  }
});

test('ohne Einstellung oder mit unbrauchbarer Hub-Adresse geschieht nichts', () => {
  assert.equal(kanonischesZiel(anfrage(), {}), null, 'nichts gesetzt');
  assert.equal(kanonischesZiel(anfrage(), { alteHosts: '', basis: LIVE.basis }), null, 'keine alten Hosts');
  assert.equal(kanonischesZiel(anfrage(), { alteHosts: LIVE.alteHosts }), null, 'keine Basis');
  for (const basis of ['www.lernpfade.net', 'http://www.lernpfade.net', 'https://www.lernpfade.net/?a=1', 'https://nutzer:pw@www.lernpfade.net', 'javascript:alert(1)']) {
    assert.equal(kanonischesZiel(anfrage(), { alteHosts: LIVE.alteHosts, basis }), null, basis);
  }
});

test('steht die eigene Adresse unter den alten, gibt es keine Schleife', () => {
  assert.equal(
    kanonischesZiel(anfrage({ hosts: [null, 'www.lernpfade.net'] }), {
      alteHosts: 'www.lernpfade.net, lernpfade-hub-staging.up.railway.app',
      basis: LIVE.basis,
    }),
    null,
  );
});

test('die Basis verliert den Schrägstrich am Ende, lokal ist http erlaubt', () => {
  assert.equal(
    kanonischesZiel(anfrage(), { alteHosts: LIVE.alteHosts, basis: 'https://www.lernpfade.net/' }),
    'https://www.lernpfade.net/organisation?x=1',
  );
  assert.equal(
    kanonischesZiel(anfrage({ hosts: [null, 'alt.lernpfade.test'] }), {
      alteHosts: 'alt.lernpfade.test',
      basis: 'http://127.0.0.1:3210',
    }),
    'http://127.0.0.1:3210/organisation?x=1',
  );
});

test('die Liste der alten Hosts verträgt Leerzeichen, Ports und leere Einträge', () => {
  assert.deepEqual(
    [...alteHostsAus(' A.example.test:443 , ,b.example.test ')],
    ['a.example.test', 'b.example.test'],
  );
});
