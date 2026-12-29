import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Abgleich mit dem gemeinsamen Konto (E05B, Vertrag docs/learning-auth/): die
 * Route mit nachgebildetem Diensttoken und ohne Datenbank. Was Lesen und
 * Vormerken in Postgres tun, prüft `zentrale-anmeldung.integration.test.ts`.
 */

const mocks = vi.hoisted(() => ({
  istPlattformDienst: vi.fn<(request: Request) => Promise<boolean>>(),
  kontoVormerken: vi.fn<(sub: string) => Promise<{ sitzungen: number; vorgemerkt: boolean }>>(),
  verbundeneKennungen: vi.fn<() => Promise<string[]>>(),
}));
vi.mock('@/server/auth/zentral-zugriff', () => ({ istPlattformDienst: mocks.istPlattformDienst }));
vi.mock('@/server/auth/zentral-loeschung', () => ({
  HOECHSTENS_JE_ABGLEICH: 5,
  kontoVormerken: mocks.kontoVormerken,
  verbundeneKennungen: mocks.verbundeneKennungen,
}));

const ADA = '312345678901234567';
const BERT = '312345678901234568';

describe('Route /auth/konto-abgleich', () => {
  const zeilen: string[] = [];

  beforeEach(() => {
    mocks.istPlattformDienst.mockResolvedValue(true);
    mocks.verbundeneKennungen.mockResolvedValue([ADA, BERT]);
    mocks.kontoVormerken.mockResolvedValue({ sitzungen: 2, vorgemerkt: true });
    for (const stufe of ['info', 'warn', 'error'] as const) {
      vi.spyOn(console, stufe).mockImplementation((zeile: string) => {
        zeilen.push(zeile);
      });
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
    mocks.istPlattformDienst.mockReset();
    mocks.kontoVormerken.mockReset();
    mocks.verbundeneKennungen.mockReset();
    zeilen.length = 0;
  });

  async function rufe(inhalt?: unknown): Promise<Response> {
    const { GET, POST } = await import('@/app/auth/konto-abgleich/route');
    const adresse = 'http://app.test/auth/konto-abgleich';
    if (inhalt === undefined) return GET(new NextRequest(adresse));
    const body = typeof inhalt === 'string' ? inhalt : JSON.stringify(inhalt);
    return POST(new NextRequest(adresse, { method: 'POST', body }));
  }

  it('nennt der Plattform nur die Kennungen', async () => {
    const antwort = await rufe();
    expect(antwort.status).toBe(200);
    expect(antwort.headers.get('cache-control')).toBe('no-store');
    expect(await antwort.json()).toEqual({ schemaVersion: 1, kennungen: [ADA, BERT] });
    expect(JSON.parse(zeilen[0] ?? '{}')).toMatchObject({ anzahl: 2 });
    expect(zeilen.join('\n')).not.toContain(ADA);
  });

  it('gibt ohne Diensttoken nichts heraus und merkt niemanden vor', async () => {
    mocks.istPlattformDienst.mockResolvedValue(false);
    expect((await rufe()).status).toBe(401);
    expect((await rufe({ schemaVersion: 1, geloescht: [ADA] })).status).toBe(401);
    expect(mocks.verbundeneKennungen).not.toHaveBeenCalled();
    expect(mocks.kontoVormerken).not.toHaveBeenCalled();
  });

  it('merkt die gemeldeten Personen vor und protokolliert ohne Kennung', async () => {
    mocks.kontoVormerken.mockResolvedValueOnce({ sitzungen: 0, vorgemerkt: false });
    const antwort = await rufe({ schemaVersion: 1, geloescht: [ADA, BERT] });
    expect(antwort.status).toBe(200);
    expect(await antwort.json()).toEqual({ schemaVersion: 1, vorgemerkt: 1 });
    // Nur die Kennung, kein Zeitpunkt: Die Frist beginnt mit dem Vormerken.
    expect(mocks.kontoVormerken.mock.calls).toEqual([[ADA], [BERT]]);
    expect(JSON.parse(zeilen[0] ?? '{}')).toMatchObject({
      gemeldet: 2,
      vorgemerkt: 1,
      sitzungen: 2,
    });
    expect(zeilen.join('\n')).not.toMatch(/31234567890123456/);
  });

  it('lehnt jede andere Form ab, auch mehr als fünf auf einmal', async () => {
    const sechs = Array.from({ length: 6 }, (_, i) => `sub-${i}`);
    const faelle: unknown[] = [
      'kein json',
      [],
      null,
      { schemaVersion: 1 },
      { schemaVersion: 2, geloescht: [ADA] },
      { schemaVersion: 1, geloescht: [] },
      { schemaVersion: 1, geloescht: sechs },
      { schemaVersion: 1, geloescht: [ADA, ADA] },
      { schemaVersion: 1, geloescht: [42] },
      { schemaVersion: 1, geloescht: ['mit leerzeichen'] },
      { schemaVersion: 1, geloescht: [ADA], seit: '2026-12-01' },
      { schemaVersion: 1, geloescht: ['x'.repeat(5000)] },
    ];
    for (const fall of faelle) {
      expect((await rufe(fall)).status, JSON.stringify(fall)).toBe(400);
    }
    expect(mocks.kontoVormerken).not.toHaveBeenCalled();
    expect((await rufe({ schemaVersion: 1, geloescht: sechs.slice(0, 5) })).status).toBe(200);
  });

  it('antwortet 503, wenn die Datenbank nicht mitspielt', async () => {
    mocks.verbundeneKennungen.mockRejectedValue(new TypeError('verbindung weg'));
    expect((await rufe()).status).toBe(503);
    mocks.kontoVormerken.mockRejectedValue(new TypeError('verbindung weg'));
    expect((await rufe({ schemaVersion: 1, geloescht: [ADA] })).status).toBe(503);
    expect(zeilen).toHaveLength(2);
    expect(zeilen.join('\n')).toContain('TypeError');
    expect(zeilen.join('\n')).not.toMatch(/verbindung weg|31234567890123456/);
  });
});
