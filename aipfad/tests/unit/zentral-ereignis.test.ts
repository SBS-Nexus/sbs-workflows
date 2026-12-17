import { createHmac } from 'node:crypto';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  leseKontoEreignis,
  pruefeEreignisSignatur,
  SITZUNGEN_BEENDEN,
  UngueltigesEreignis,
} from '@/server/auth/zentral-ereignis';

/**
 * Konto-Ereignisse (E05B, Vertrag docs/learning-auth/): Signatur wie ZITADEL
 * sie bildet (pkg/actions/signing.go in v4.20.5), Inhalt wie
 * `ContextInfoEvent`, und die Route mit nachgebildeter Sitzungsschicht.
 */

const mocks = vi.hoisted(() => ({
  destroyKontoSitzungen: vi.fn<(sub: string, vor: Date) => Promise<number>>(),
  kontoVormerken: vi.fn<(sub: string) => Promise<{ sitzungen: number; vorgemerkt: boolean }>>(),
  sendeFehler: vi.fn<(angaben: Record<string, unknown>) => Promise<boolean>>(),
  zentralerZugang: vi.fn<() => { ereignisSchluessel: string } | null>(),
}));
vi.mock('@/server/auth/session', () => ({
  destroyKontoSitzungen: mocks.destroyKontoSitzungen,
}));
vi.mock('@/server/auth/zentral-loeschung', () => ({
  KONTO_GELOESCHT: 'user.removed',
  kontoVormerken: mocks.kontoVormerken,
}));
vi.mock('@/server/fehlerbericht/fehlerbericht-server', () => ({ sendeFehler: mocks.sendeFehler }));
vi.mock('@/server/auth/zentral', () => ({ zentralerZugang: mocks.zentralerZugang }));

/** Testwert, kein echtes Geheimnis. */
const SCHLUESSEL = 'testgeheimnis-ereignis-nur-fuer-unit-tests';
const JETZT = Date.parse('2026-12-08T12:00:00Z');

function signatur(inhalt: string, zeitS: number, schluessel = SCHLUESSEL): string {
  const hmac = createHmac('sha256', schluessel).update(`${zeitS}.${inhalt}`).digest('hex');
  return `t=${zeitS},v1=${hmac}`;
}

function ereignis(teil: Record<string, unknown> = {}): string {
  return JSON.stringify({
    aggregateID: '312345678901234567',
    aggregateType: 'user',
    resourceOwner: '300000000000000001',
    instanceID: '300000000000000000',
    version: 'v2',
    sequence: 7,
    event_type: 'user.locked',
    created_at: '2026-12-08T11:59:58.123456789Z',
    userID: '300000000000000002',
    event_payload: { encodedHash: '$argon2id$geheim' },
    ...teil,
  });
}

describe('Signatur der Konto-Ereignisse', () => {
  const inhalt = ereignis();
  const zeit = JETZT / 1000;

  it('nimmt eine passende Signatur an', () => {
    expect(pruefeEreignisSignatur(inhalt, signatur(inhalt, zeit), SCHLUESSEL, JETZT)).toBe(true);
  });

  it('nimmt sie an, wenn eine von mehreren v1 passt', () => {
    const kopf = `${signatur(inhalt, zeit, 'anderer-schluessel-0000000')},v1=${signatur(inhalt, zeit).split('v1=')[1]}`;
    expect(pruefeEreignisSignatur(inhalt, kopf, SCHLUESSEL, JETZT)).toBe(true);
  });

  it('lehnt fremden Schlüssel, geänderten Inhalt und alte oder künftige Zeit ab', () => {
    const kopf = signatur(inhalt, zeit);
    expect(pruefeEreignisSignatur(inhalt, kopf, 'anderer-schluessel-0000000', JETZT)).toBe(false);
    expect(pruefeEreignisSignatur(`${inhalt} `, kopf, SCHLUESSEL, JETZT)).toBe(false);
    expect(pruefeEreignisSignatur(inhalt, signatur(inhalt, zeit - 301), SCHLUESSEL, JETZT)).toBe(
      false,
    );
    expect(pruefeEreignisSignatur(inhalt, signatur(inhalt, zeit + 301), SCHLUESSEL, JETZT)).toBe(
      false,
    );
    expect(pruefeEreignisSignatur(inhalt, signatur(inhalt, zeit - 299), SCHLUESSEL, JETZT)).toBe(
      true,
    );
  });

  it('lehnt kaputte Köpfe und einen leeren Schlüssel ab', () => {
    const hmac = signatur(inhalt, zeit).split('v1=')[1] ?? '';
    for (const kopf of [
      null,
      '',
      `v1=${hmac}`,
      `t=${zeit}`,
      `t=${zeit},v1=${hmac.toUpperCase()}`,
      `t=${zeit},v1=${hmac.slice(2)}`,
      `t=abc,v1=${hmac}`,
      `t=${zeit},${hmac}`,
      `t=${zeit},v1=${hmac},${'x'.repeat(1024)}`,
    ]) {
      expect(pruefeEreignisSignatur(inhalt, kopf, SCHLUESSEL, JETZT), String(kopf)).toBe(false);
    }
    expect(pruefeEreignisSignatur(inhalt, signatur(inhalt, zeit, ''), '', JETZT)).toBe(false);
  });
});

describe('Inhalt der Konto-Ereignisse', () => {
  it('liest Person, Art und Zeitpunkt', () => {
    expect(leseKontoEreignis(ereignis(), JETZT)).toEqual({
      art: 'user.locked',
      beendetSitzungen: true,
      sub: '312345678901234567',
      zeitpunkt: new Date('2026-12-08T11:59:58.123Z'),
    });
  });

  it('beendet Sitzungen genau bei Passworttausch, Sperre, Deaktivierung und Löschung', () => {
    expect([...SITZUNGEN_BEENDEN]).toEqual([
      'user.human.password.changed',
      'user.locked',
      'user.deactivated',
      'user.removed',
    ]);
    for (const art of SITZUNGEN_BEENDEN) {
      expect(leseKontoEreignis(ereignis({ event_type: art }), JETZT).beendetSitzungen).toBe(true);
    }
    for (const art of ['user.unlocked', 'user.reactivated', 'user.human.added']) {
      expect(leseKontoEreignis(ereignis({ event_type: art }), JETZT).beendetSitzungen).toBe(false);
    }
  });

  it('weist alles andere als ein Ereignis einer Person ab', () => {
    const faelle: Array<[string, string]> = [
      ['kein json', 'kein JSON'],
      ['[]', 'kein Objekt'],
      ['null', 'kein Objekt'],
      [ereignis({ aggregateType: 'org' }), 'kein Ereignis einer Person'],
      [ereignis({ event_type: undefined }), 'Art fehlt'],
      [ereignis({ event_type: 'User Locked' }), 'Art fehlt'],
      [ereignis({ aggregateID: '' }), 'Person fehlt'],
      [ereignis({ aggregateID: 'a/b' }), 'Person fehlt'],
      [ereignis({ aggregateID: 42 }), 'Person fehlt'],
      [ereignis({ created_at: 'gestern' }), 'Zeitpunkt fehlt'],
      [ereignis({ created_at: undefined }), 'Zeitpunkt fehlt'],
      [ereignis({ created_at: '2026-12-08T12:05:01Z' }), 'Zeitpunkt in der Zukunft'],
    ];
    for (const [inhalt, grund] of faelle) {
      expect(() => leseKontoEreignis(inhalt, JETZT), inhalt).toThrow(
        new UngueltigesEreignis(grund),
      );
    }
  });
});

describe('Route /auth/konto-ereignis', () => {
  const zeilen: string[] = [];

  beforeEach(() => {
    vi.useFakeTimers({ now: JETZT, toFake: ['Date'] });
    mocks.zentralerZugang.mockReturnValue({ ereignisSchluessel: SCHLUESSEL });
    mocks.destroyKontoSitzungen.mockResolvedValue(2);
    mocks.kontoVormerken.mockResolvedValue({ sitzungen: 3, vorgemerkt: true });
    mocks.sendeFehler.mockResolvedValue(true);
    for (const stufe of ['info', 'warn', 'error'] as const) {
      vi.spyOn(console, stufe).mockImplementation((zeile: string) => {
        zeilen.push(zeile);
      });
    }
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    mocks.destroyKontoSitzungen.mockReset();
    mocks.kontoVormerken.mockReset();
    mocks.sendeFehler.mockReset();
    mocks.zentralerZugang.mockReset();
    zeilen.length = 0;
  });

  async function senden(
    inhalt: string,
    kopf: Record<string, string> = { 'zitadel-signature': signatur(inhalt, JETZT / 1000) },
  ): Promise<Response> {
    const { POST } = await import('@/app/auth/konto-ereignis/route');
    return POST(
      new NextRequest('http://app.test/auth/konto-ereignis', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...kopf },
        body: inhalt,
      }),
    );
  }

  it('beendet die Sitzungen vor dem Ereignis und protokolliert ohne Personendaten', async () => {
    const inhalt = ereignis({ event_type: 'user.human.password.changed' });
    const antwort = await senden(inhalt);
    expect(antwort.status).toBe(200);
    expect(antwort.headers.get('cache-control')).toBe('no-store');
    expect(mocks.destroyKontoSitzungen).toHaveBeenCalledWith(
      '312345678901234567',
      new Date('2026-12-08T11:59:58.123Z'),
    );
    expect(zeilen).toHaveLength(1);
    expect(JSON.parse(zeilen[0] ?? '{}')).toMatchObject({
      message: 'Konto-Ereignis',
      art: 'user.human.password.changed',
      sitzungen: 2,
      verzoegerungMs: 1877,
    });
    expect(zeilen.join('\n')).not.toMatch(/312345678901234567|argon2id/);
  });

  it('merkt nur bei einem gelöschten Konto vor', async () => {
    for (const art of SITZUNGEN_BEENDEN.filter((a) => a !== 'user.removed')) {
      expect((await senden(ereignis({ event_type: art }))).status).toBe(200);
    }
    expect(mocks.kontoVormerken).not.toHaveBeenCalled();
    mocks.destroyKontoSitzungen.mockClear();
    zeilen.length = 0;

    expect((await senden(ereignis({ event_type: 'user.removed' }))).status).toBe(200);
    expect(mocks.kontoVormerken).toHaveBeenCalledExactlyOnceWith('312345678901234567');
    expect(mocks.destroyKontoSitzungen).not.toHaveBeenCalled();
    expect(JSON.parse(zeilen[0] ?? '{}')).toMatchObject({
      message: 'Konto-Ereignis',
      art: 'user.removed',
      sitzungen: 3,
      vorgemerkt: true,
    });
    expect(zeilen.join('\n')).not.toContain('312345678901234567');
  });

  it('ist ohne Schlüssel nicht vorhanden', async () => {
    mocks.zentralerZugang.mockReturnValue({ ereignisSchluessel: '' });
    expect((await senden(ereignis())).status).toBe(404);
    mocks.zentralerZugang.mockReturnValue(null);
    expect((await senden(ereignis())).status).toBe(404);
    expect(mocks.destroyKontoSitzungen).not.toHaveBeenCalled();
  });

  it('lehnt eine falsche oder fehlende Signatur ab, ohne etwas zu beenden', async () => {
    const inhalt = ereignis();
    const fremd = signatur(inhalt, JETZT / 1000, 'anderer-schluessel-0000000');
    expect((await senden(inhalt, { 'zitadel-signature': fremd })).status).toBe(401);
    expect((await senden(inhalt, {})).status).toBe(401);
    expect(mocks.destroyKontoSitzungen).not.toHaveBeenCalled();
    expect(JSON.parse(zeilen[0] ?? '{}')).toMatchObject({
      message: 'Konto-Ereignis abgelehnt',
      grund: 'Signatur',
    });
  });

  it('lehnt falschen Inhaltstyp, Übergröße und falsche Form ab', async () => {
    const inhalt = ereignis();
    const mitTyp = {
      'zitadel-signature': signatur(inhalt, JETZT / 1000),
      'content-type': 'text/plain',
    };
    expect((await senden(inhalt, mitTyp)).status).toBe(400);
    expect((await senden(ereignis({ event_payload: 'x'.repeat(40_000) }))).status).toBe(400);
    expect((await senden(ereignis({ aggregateType: 'org' }))).status).toBe(400);
    expect(mocks.destroyKontoSitzungen).not.toHaveBeenCalled();
  });

  it('nimmt Ereignisse ohne Wirkung an, ohne etwas zu beenden', async () => {
    expect((await senden(ereignis({ event_type: 'user.unlocked' }))).status).toBe(200);
    expect(mocks.destroyKontoSitzungen).not.toHaveBeenCalled();
    expect(JSON.parse(zeilen[0] ?? '{}')).toMatchObject({
      message: 'Konto-Ereignis ohne Wirkung',
      art: 'user.unlocked',
    });
  });

  it('meldet 503 und einen Fehlerbericht, wenn die Datenbank nicht mitspielt', async () => {
    mocks.kontoVormerken.mockRejectedValue(new TypeError('verbindung weg'));
    const antwort = await senden(ereignis({ event_type: 'user.removed' }));
    expect(antwort.status).toBe(503);
    expect(mocks.sendeFehler).toHaveBeenCalledOnce();
    const bericht = JSON.stringify(mocks.sendeFehler.mock.calls);
    expect(bericht).toContain('Konto-Ereignis nicht verarbeitet: user.removed');
    expect(bericht).not.toMatch(/312345678901234567|verbindung weg/);
    expect(JSON.parse(zeilen[0] ?? '{}')).toMatchObject({
      level: 'error',
      message: 'Konto-Ereignis nicht verarbeitet',
      errorType: 'TypeError',
    });
    expect(zeilen.join('\n')).not.toContain('verbindung weg');
  });
});
