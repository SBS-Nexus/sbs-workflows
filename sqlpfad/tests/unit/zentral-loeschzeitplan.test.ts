import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ABSTAND_MS, ERSTER_LAUF_MS, starteLoeschlauf } from '@/server/auth/zentral-loeschzeitplan';

/** Zeitplan des Laufs über gelöschte Konten (E05B, Vertrag docs/learning-auth/). */

const mocks = vi.hoisted(() => ({ loeschlaufTrocken: vi.fn<() => Promise<boolean>>() }));
vi.mock('@/server/auth/zentral-loeschung', () => ({ loeschlaufTrocken: mocks.loeschlaufTrocken }));

beforeEach(() => {
  vi.useFakeTimers();
  mocks.loeschlaufTrocken.mockResolvedValue(true);
});

afterEach(() => {
  vi.useRealTimers();
  globalThis.kontoLoeschlaufGeplant = undefined;
});

it('läuft kurz nach dem Start und dann täglich, auch wenn er zweimal gestartet wird', async () => {
  starteLoeschlauf();
  starteLoeschlauf();
  expect(mocks.loeschlaufTrocken).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(ERSTER_LAUF_MS);
  expect(mocks.loeschlaufTrocken).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(ABSTAND_MS);
  expect(mocks.loeschlaufTrocken).toHaveBeenCalledTimes(2);
});
