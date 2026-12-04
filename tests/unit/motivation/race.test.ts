import { defaultConfig } from '@shared/grade';
import { raceStanding } from '../../../src/motivation/race';
import { pr } from './fixtures';

const cfg = defaultConfig('medio', 2);
const period = { from: '2027-01-08', to: '2027-03-20' };

test('la posición es la mejor nota estimada de la evaluación', () => {
  const a = pr('2027-02-01T10:00:00Z', { ppm: 138, errors: 4 });
  const b = pr('2027-02-02T10:00:00Z', { ppm: 150, errors: 12 });
  const s = raceStanding([a, b], cfg, period)!;
  expect(s.best.id).toBe(a.id);
  expect(s.grade).toBeCloseTo(6.2, 2);
});

test('lo de fuera de la evaluación no cuenta; sin prácticas no hay posición', () => {
  expect(raceStanding([pr('2026-12-01T10:00:00Z', { ppm: 200, errors: 0 })], cfg, period)).toBeNull();
  expect(raceStanding([], cfg, period)).toBeNull();
});
