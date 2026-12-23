import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import { destroyKontoSitzungen, destroyZentraleSitzungen } from '@/server/auth/session';
import { kontoFuerIdentitaet } from '@/server/auth/zentral-konto';
import {
  kontoVormerken,
  loeschlaufTrocken,
  verbundeneKennungen,
} from '@/server/auth/zentral-loeschung';
import type { ZentraleIdentitaet } from '@/server/auth/zentral-identitaet';

/**
 * Kontoregeln der Anmeldung über das gemeinsame Konto (E4.2,
 * docs/E4-2-BAUPLAN.md, Abschnitt 2) gegen eine echte Datenbank: Nur dort
 * greifen der eindeutige Index auf `authSubject` und die Bedingung beim
 * Verbinden tatsächlich.
 */

const DOMAIN = '@zentral.integrationtest.local';

function identitaet(teil: Partial<ZentraleIdentitaet> = {}): ZentraleIdentitaet {
  return {
    sub: 'sub-ada',
    email: `ada${DOMAIN}`,
    emailBestaetigt: true,
    name: 'Ada Lovelace',
    sid: 'sid-1',
    zweiFaktoren: false,
    ...teil,
  };
}

async function sitzung(
  userId: string,
  oidcSid: string | null,
  kennung: string,
  erstellt?: Date,
): Promise<void> {
  await prisma.authSession.create({
    data: {
      ...(erstellt ? { createdAt: erstellt } : {}),
      userId,
      tokenHash: kennung.padEnd(64, '0'),
      csrfSecret: 'c'.repeat(32),
      expiresAt: new Date(Date.now() + 60_000),
      oidcSid,
      oidcIdToken: oidcSid ? 'eyJ.test.token' : null,
    },
  });
}

async function neuesKonto(teil: Partial<ZentraleIdentitaet> = {}): Promise<string> {
  const ergebnis = await kontoFuerIdentitaet(identitaet(teil));
  if (!ergebnis.ok) throw new Error('Konto erwartet');
  return ergebnis.userId;
}

const TAG_MS = 24 * 60 * 60 * 1000;

describe('Anmeldung über das gemeinsame Konto (Integration)', () => {
  beforeEach(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await prisma.user.deleteMany({ where: { authSubject: { startsWith: 'sub-' } } });
  });

  it('legt bei bestätigter Adresse ein neues Konto ohne Passwort an', async () => {
    const ergebnis = await kontoFuerIdentitaet(identitaet());
    expect(ergebnis).toMatchObject({
      ok: true,
      art: 'neu',
      role: 'LEARNER',
      onboardingCompleted: false,
    });

    const konto = await prisma.user.findUniqueOrThrow({ where: { authSubject: 'sub-ada' } });
    expect(konto.email).toBe(`ada${DOMAIN}`);
    expect(konto.name).toBe('Ada Lovelace');
    expect(konto.passwordHash).toBeNull();
    expect(konto.authLinkedAt).toBeInstanceOf(Date);
  });

  it('findet dasselbe Konto beim nächsten Mal über sub, auch mit neuer Adresse', async () => {
    const erst = await kontoFuerIdentitaet(identitaet());
    const dann = await kontoFuerIdentitaet(identitaet({ email: `ada.neu${DOMAIN}` }));
    expect(dann).toMatchObject({ ok: true, art: 'bekannt' });
    expect(erst.ok && dann.ok && erst.userId === dann.userId).toBe(true);

    const konto = await prisma.user.findUniqueOrThrow({ where: { authSubject: 'sub-ada' } });
    expect(konto.email).toBe(`ada.neu${DOMAIN}`);
  });

  it('übernimmt eine unbestätigte neue Adresse nicht', async () => {
    await kontoFuerIdentitaet(identitaet());
    await kontoFuerIdentitaet(identitaet({ email: `ada.neu${DOMAIN}`, emailBestaetigt: false }));
    const konto = await prisma.user.findUniqueOrThrow({ where: { authSubject: 'sub-ada' } });
    expect(konto.email).toBe(`ada${DOMAIN}`);
  });

  it('verbindet ein vorhandenes Konto mit derselben bestätigten Adresse', async () => {
    const lokal = await prisma.user.create({
      data: {
        email: `ada${DOMAIN}`,
        name: 'Ada lokal',
        passwordHash: await hashPassword('ein-sicheres-testpasswort-123'),
        onboardingCompleted: true,
      },
    });

    const ergebnis = await kontoFuerIdentitaet(identitaet());
    expect(ergebnis).toMatchObject({
      ok: true,
      art: 'verbunden',
      userId: lokal.id,
      onboardingCompleted: true,
    });

    const konto = await prisma.user.findUniqueOrThrow({ where: { id: lokal.id } });
    expect(konto.authSubject).toBe('sub-ada');
    // Name und Passwort bleiben, wie sie waren.
    expect(konto.name).toBe('Ada lokal');
    expect(konto.passwordHash).not.toBeNull();
  });

  it('verbindet und erzeugt nichts bei unbestätigter Adresse', async () => {
    const lokal = await prisma.user.create({
      data: { email: `ada${DOMAIN}`, name: 'Ada lokal', passwordHash: 'scrypt$x' },
    });

    const ergebnis = await kontoFuerIdentitaet(identitaet({ emailBestaetigt: false }));
    expect(ergebnis).toEqual({ ok: false, grund: 'adresse-unbestaetigt' });
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: lokal.id } })).authSubject,
    ).toBeNull();

    const ohneKonto = await kontoFuerIdentitaet(
      identitaet({ sub: 'sub-neu', email: `neu${DOMAIN}`, emailBestaetigt: false }),
    );
    expect(ohneKonto).toEqual({ ok: false, grund: 'adresse-unbestaetigt' });
    expect(await prisma.user.count({ where: { email: `neu${DOMAIN}` } })).toBe(0);
  });

  it('legt kein zweites Konto über ein schon verbundenes', async () => {
    await kontoFuerIdentitaet(identitaet());
    const fremd = await kontoFuerIdentitaet(identitaet({ sub: 'sub-andere-person' }));
    expect(fremd).toEqual({ ok: false, grund: 'adresse-vergeben' });
    expect(await prisma.user.count({ where: { email: `ada${DOMAIN}` } })).toBe(1);
  });

  it('übersteht zwei gleichzeitige Rückkehren derselben Person', async () => {
    const [a, b] = await Promise.all([
      kontoFuerIdentitaet(identitaet()),
      kontoFuerIdentitaet(identitaet()),
    ]);
    expect(a.ok && b.ok && a.userId === b.userId).toBe(true);
    expect(await prisma.user.count({ where: { authSubject: 'sub-ada' } })).toBe(1);
  });

  it('meldet über den Rückkanal genau die Sitzungen zur sid ab', async () => {
    const ergebnis = await kontoFuerIdentitaet(identitaet());
    if (!ergebnis.ok) throw new Error('Konto erwartet');
    await sitzung(ergebnis.userId, 'sid-1', 'a');
    await sitzung(ergebnis.userId, 'sid-2', 'b');
    await sitzung(ergebnis.userId, null, 'c');

    expect(await destroyZentraleSitzungen({ sid: 'sid-1', sub: 'sub-ada' })).toBe(1);
    // Eine sid mit fremdem sub trifft nichts.
    expect(await destroyZentraleSitzungen({ sid: 'sid-2', sub: 'sub-fremd' })).toBe(0);

    const uebrig = await prisma.authSession.findMany({ where: { userId: ergebnis.userId } });
    expect(uebrig.map((s) => s.oidcSid).sort()).toEqual([null, 'sid-2'].sort());
  });

  it('meldet über den Rückkanal ohne sid alle zentralen Sitzungen der Person ab', async () => {
    const ergebnis = await kontoFuerIdentitaet(identitaet());
    if (!ergebnis.ok) throw new Error('Konto erwartet');
    await sitzung(ergebnis.userId, 'sid-1', 'd');
    await sitzung(ergebnis.userId, 'sid-2', 'e');
    await sitzung(ergebnis.userId, null, 'f');

    expect(await destroyZentraleSitzungen({ sid: null, sub: 'sub-ada' })).toBe(2);
    expect(await prisma.authSession.count({ where: { userId: ergebnis.userId } })).toBe(1);
    expect(await destroyZentraleSitzungen({ sid: null, sub: null })).toBe(0);
  });

  it('beendet nach einem Konto-Ereignis alle älteren Sitzungen der Person, sonst keine', async () => {
    const ada = await kontoFuerIdentitaet(identitaet());
    const bert = await kontoFuerIdentitaet(
      identitaet({ sub: 'sub-bert', email: `bert${DOMAIN}`, sid: 'sid-bert' }),
    );
    if (!ada.ok || !bert.ok) throw new Error('Konten erwartet');
    const ereignis = new Date(Date.now() - 1000);
    const vorher = new Date(ereignis.getTime() - 60_000);
    // Über das Konto und eine eigene aus der Zeit vor der Verbindung.
    await sitzung(ada.userId, 'sid-1', 'g', vorher);
    await sitzung(ada.userId, null, 'h', vorher);
    // Nach dem Ereignis neu angemeldet: bleibt.
    await sitzung(ada.userId, 'sid-2', 'i', new Date(ereignis.getTime() + 1));
    await sitzung(bert.userId, 'sid-bert', 'j', vorher);

    expect(await destroyKontoSitzungen('sub-ada', ereignis)).toBe(2);
    const uebrig = await prisma.authSession.findMany({ select: { oidcSid: true, userId: true } });
    expect(uebrig.filter((s) => s.userId === ada.userId).map((s) => s.oidcSid)).toEqual(['sid-2']);
    expect(uebrig.filter((s) => s.userId === bert.userId)).toHaveLength(1);
    // Unbekannte Person: nichts zu tun. Zweimal dasselbe Ereignis: nichts mehr.
    expect(await destroyKontoSitzungen('sub-unbekannt', ereignis)).toBe(0);
    expect(await destroyKontoSitzungen('sub-ada', ereignis)).toBe(0);
  });
});

describe('Gelöschtes gemeinsames Konto (Integration)', () => {
  beforeEach(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await prisma.user.deleteMany({ where: { authSubject: { startsWith: 'sub-' } } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('beendet alle Sitzungen, ersetzt Name und Adresse und behält den Lernstand', async () => {
    const ada = await neuesKonto();
    const bert = await neuesKonto({ sub: 'sub-bert', email: `bert${DOMAIN}` });
    await sitzung(ada, 'sid-1', 'k');
    // Auch eine Sitzung, die jünger ist als das Ereignis: Das Konto ist weg.
    await sitzung(ada, 'sid-2', 'l', new Date(Date.now() + 60_000));
    await sitzung(bert, 'sid-bert', 'm');
    await prisma.learningSession.create({ data: { userId: ada } });

    const um = new Date();
    expect(await kontoVormerken('sub-ada', um)).toEqual({ sitzungen: 2, vorgemerkt: true });

    const konto = await prisma.user.findUniqueOrThrow({ where: { id: ada } });
    expect(konto.kontoEntferntAm).toEqual(um);
    // Nur ganze Wörter prüfen: Die Ersatzadresse enthält eine zufällige Kennung,
    // in der „ada“ zufällig vorkommen kann.
    expect(`${konto.name} ${konto.email}`).not.toMatch(/\b(ada|lovelace)\b/i);
    expect(konto.email).not.toBe(`ada${DOMAIN}`);
    expect(konto.email).toMatch(/@konto\.invalid$/);
    expect(await prisma.learningSession.count({ where: { userId: ada } })).toBe(1);

    // Niemand sonst ist betroffen.
    expect(await prisma.authSession.count({ where: { userId: bert } })).toBe(1);
    const unberuehrt = await prisma.user.findUniqueOrThrow({ where: { id: bert } });
    expect(unberuehrt).toMatchObject({ email: `bert${DOMAIN}`, kontoEntferntAm: null });
  });

  it('lässt die Frist beim zweiten Ereignis stehen und übergeht Unbekannte', async () => {
    const ada = await neuesKonto();
    const erstes = new Date(Date.now() - TAG_MS);
    await kontoVormerken('sub-ada', erstes);
    expect(await kontoVormerken('sub-ada')).toEqual({ sitzungen: 0, vorgemerkt: false });
    const konto = await prisma.user.findUniqueOrThrow({ where: { id: ada } });
    expect(konto.kontoEntferntAm).toEqual(erstes);

    expect(await kontoVormerken('sub-unbekannt')).toEqual({ sitzungen: 0, vorgemerkt: false });
  });

  it('gibt die Adresse frei: Wer sich neu registriert, bekommt ein neues Konto', async () => {
    const alt = await neuesKonto();
    const neu = identitaet({ sub: 'sub-ada-neu' });
    expect(await kontoFuerIdentitaet(neu)).toEqual({ ok: false, grund: 'adresse-vergeben' });

    await kontoVormerken('sub-ada');
    const ergebnis = await kontoFuerIdentitaet(neu);
    expect(ergebnis).toMatchObject({ ok: true, art: 'neu' });
    expect(ergebnis.ok && ergebnis.userId).not.toBe(alt);
    // Der alte Lernstand bleibt vorgemerkt und geht nicht auf das neue Konto über.
    const vorgemerkt = await prisma.user.findUniqueOrThrow({ where: { id: alt } });
    expect(vorgemerkt.kontoEntferntAm).not.toBeNull();
  });

  it('nimmt die Vormerkung zurück, wenn sich dieselbe Kennung wieder anmeldet', async () => {
    const ada = await neuesKonto();
    await kontoVormerken('sub-ada');

    expect(await kontoFuerIdentitaet(identitaet())).toMatchObject({
      ok: true,
      art: 'zurueckgenommen',
      userId: ada,
    });
    expect(await prisma.user.findUniqueOrThrow({ where: { id: ada } })).toMatchObject({
      name: 'Ada Lovelace',
      email: `ada${DOMAIN}`,
      kontoEntferntAm: null,
    });
    expect(await kontoFuerIdentitaet(identitaet())).toMatchObject({ art: 'bekannt' });
  });

  it('nennt dem Abgleich nur verbundene Personen, die noch nicht vorgemerkt sind', async () => {
    await neuesKonto();
    await neuesKonto({ sub: 'sub-bert', email: `bert${DOMAIN}` });
    await prisma.user.create({ data: { email: `ohne-konto${DOMAIN}`, name: 'Ohne Konto' } });
    const eigene = async () => (await verbundeneKennungen()).filter((k) => k.startsWith('sub-'));
    expect(await eigene()).toEqual(['sub-ada', 'sub-bert']);

    await kontoVormerken('sub-ada');
    expect(await eigene()).toEqual(['sub-bert']);
    await kontoFuerIdentitaet(identitaet());
    expect(await eigene()).toEqual(['sub-ada', 'sub-bert']);
  });

  it('zählt im Trockenlauf erst nach 14 Tagen als fällig und löscht nichts', async () => {
    const jetzt = new Date();
    const ada = await neuesKonto();
    const bert = await neuesKonto({ sub: 'sub-bert', email: `bert${DOMAIN}` });
    await neuesKonto({ sub: 'sub-cleo', email: `cleo${DOMAIN}` });
    await kontoVormerken('sub-ada', new Date(jetzt.getTime() - 14 * TAG_MS - 1));
    await kontoVormerken('sub-bert', new Date(jetzt.getTime() - 14 * TAG_MS));

    const zeilen: string[] = [];
    vi.spyOn(console, 'info').mockImplementation((zeile: string) => void zeilen.push(zeile));
    expect(await loeschlaufTrocken('a1b2c3d4e5f60718', jetzt)).toBe(true);
    expect(JSON.parse(zeilen[0] ?? '{}')).toMatchObject({
      message: 'Gelöschte Konten, Trockenlauf',
      requestId: 'a1b2c3d4e5f60718',
      vorgemerkt: 2,
      faellig: 1,
      fristTage: 14,
    });
    expect(await prisma.user.count({ where: { id: { in: [ada, bert] } } })).toBe(2);
  });

  it('meldet einen gescheiterten Trockenlauf, statt ihn als Erfolg auszugeben', async () => {
    vi.spyOn(prisma.user, 'count').mockRejectedValue(new TypeError('verbindung weg') as never);
    const zeilen: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((zeile: string) => void zeilen.push(zeile));
    expect(await loeschlaufTrocken()).toBe(false);
    expect(zeilen.join('\n')).toContain('Gelöschte Konten nicht gezählt');
    expect(zeilen.join('\n')).not.toContain('verbindung weg');
  });
});
