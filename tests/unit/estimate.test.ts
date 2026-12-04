import { defaultConfig } from '@shared/grade';
import { currentConfig, currentEvaluation } from '../../src/practice/estimate';

const evals = (dates: [string | null, string | null][]) =>
  dates.map(([startsOn, endsOn], i) => ({ ordinal: i + 1, startsOn, endsOn, config: defaultConfig('superior', i + 1) }));

test('sin fechas usa la 1ª evaluación', () => {
  expect(currentEvaluation(evals([[null, null], [null, null], [null, null]]), '2026-12-04')?.ordinal).toBe(1);
});

test('usa la evaluación cuyas fechas incluyen hoy', () => {
  const e = evals([['2026-09-15', '2026-12-20'], ['2027-01-08', '2027-03-25'], ['2027-04-05', '2027-06-20']]);
  expect(currentEvaluation(e, '2027-02-10')?.ordinal).toBe(2);
  expect(currentEvaluation(e, '2027-03-25')?.ordinal).toBe(2);
  expect(currentEvaluation(e, '2026-12-04')?.ordinal).toBe(1);
});

test('usa la tabla guardada de la evaluación en curso', () => {
  const e = evals([['2026-09-15', '2026-12-20'], ['2027-01-08', '2027-03-25'], [null, null]]);
  e[1].config = { ...e[1].config, minPpm: [61, 75, 90, 105, 120, 135, 150, 170, 185, 200] };
  expect(currentConfig(e, '2027-02-10').minPpm[0]).toBe(61);
});

test('entre dos evaluaciones usa la primera que aún no ha terminado', () => {
  const e = evals([['2026-09-15', '2026-12-20'], ['2027-01-08', '2027-03-25'], ['2027-04-05', '2027-06-20']]);
  expect(currentEvaluation(e, '2026-12-28')?.ordinal).toBe(2);
  expect(currentEvaluation(e, '2027-07-01')?.ordinal).toBe(3);
});
