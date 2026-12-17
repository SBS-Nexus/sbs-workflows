import { describe, expect, it } from 'vitest';
import {
  FREIE_LOESCHMENGE,
  istBestaetigt,
  parseRetentionConfirmations,
  ueberschreitetLoeschgrenze,
} from '@/server/retention/limit';

/** Die Sicherheitsbremse als reine Rechnung; ihr Einbau steht in `retention-runner.test.ts`. */

describe('Löschgrenze', () => {
  it('lässt kleine Mengen immer durch, auch wenn sie die ganze Tabelle sind', () => {
    expect(ueberschreitetLoeschgrenze(0, 0)).toBe(false);
    expect(ueberschreitetLoeschgrenze(FREIE_LOESCHMENGE, FREIE_LOESCHMENGE)).toBe(false);
  });

  it('greift oberhalb eines Zehntels, nicht auf der Grenze', () => {
    expect(ueberschreitetLoeschgrenze(100, 1000)).toBe(false);
    expect(ueberschreitetLoeschgrenze(101, 1000)).toBe(true);
  });

  it('greift, wenn die Gesamtzahl unbrauchbar ist', () => {
    expect(ueberschreitetLoeschgrenze(51, Number.NaN)).toBe(true);
    expect(ueberschreitetLoeschgrenze(51, 0)).toBe(true);
  });
});

describe('Bestätigung', () => {
  const bestaetigungen = [{ ruleId: 'A', retentionDays: 365, maxRows: 500 }];

  it('gilt nur für genau diese Regel, Frist und Menge', () => {
    expect(istBestaetigt(bestaetigungen, 'A', 365, 500)).toBe(true);
    expect(istBestaetigt(bestaetigungen, 'A', 365, 501)).toBe(false);
    expect(istBestaetigt(bestaetigungen, 'B', 365, 500)).toBe(false);
    // Der Fall, für den es die Bindung gibt: stehen gebliebene Bestätigung,
    // danach falsch gesetzte Frist.
    expect(istBestaetigt(bestaetigungen, 'A', 3, 500)).toBe(false);
  });

  it('liest keine, eine und mehrere Angaben', () => {
    expect(parseRetentionConfirmations('')).toEqual([]);
    expect(parseRetentionConfirmations('  ')).toEqual([]);
    expect(
      parseRetentionConfirmations('ATTEMPT_RETENTION:365:1200, AUDIT_RETENTION:30:90'),
    ).toEqual([
      { ruleId: 'ATTEMPT_RETENTION', retentionDays: 365, maxRows: 1200 },
      { ruleId: 'AUDIT_RETENTION', retentionDays: 30, maxRows: 90 },
    ]);
  });

  it.each([
    'ja',
    'ATTEMPT_RETENTION',
    'ATTEMPT_RETENTION:365',
    'A:365:*',
    'A:0:5',
    'A:365:5,',
    'A:-1:5',
  ])('weist „%s“ ab, statt etwas hineinzulesen', (wert) => {
    expect(parseRetentionConfirmations(wert)).toBeNull();
  });
});
