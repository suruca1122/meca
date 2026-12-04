import { countable, counts, isAnomalous, netPpm } from '../../src/practice/quality';
import { pr } from './motivation/fixtures';

test('PPM netas: cada error resta 5 pulsaciones y nunca baja de 0', () => {
  expect(netPpm({ keystrokes: 400, errors: 10, durationMs: 120_000 })).toBe(175);
  expect(netPpm({ keystrokes: 1486, errors: 1300, durationMs: 120_000 })).toBe(0);
});

test('una práctica cuenta si su precisión llega al mínimo', () => {
  expect(counts({ accuracy: 0.9 }, 0.9)).toBe(true);
  expect(counts({ accuracy: 0.8999 }, 0.9)).toBe(false);
  expect(counts({ accuracy: 0.85 }, 0.8)).toBe(true);
  const rs = [pr('2026-12-01T10:00:00Z', { accuracy: 0.95 }), pr('2026-12-02T10:00:00Z', { accuracy: 0.2, ppm: 743 })];
  expect(countable(rs, 0.9)).toEqual([rs[0]]);
});

test('anómala: muy rápida con poca precisión, o rapidísima', () => {
  expect(isAnomalous({ ppm: 743, accuracy: 0.12 })).toBe(true);
  expect(isAnomalous({ ppm: 250, accuracy: 0.69 })).toBe(true);
  expect(isAnomalous({ ppm: 249, accuracy: 0.3 })).toBe(false);
  expect(isAnomalous({ ppm: 320, accuracy: 0.95 })).toBe(false);
  expect(isAnomalous({ ppm: 600, accuracy: 1 })).toBe(true);
});
