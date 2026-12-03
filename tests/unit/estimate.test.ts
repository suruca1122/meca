import { defaultConfig } from '@shared/grade';
import { currentConfig } from '../../src/practice/estimate';

const evals = (dates: [string | null, string | null][]) => dates.map(([startsOn, endsOn], i) => ({ ordinal: i + 1, startsOn, endsOn }));

test('sin fechas usa la 1ª evaluación del nivel', () => {
  expect(currentConfig('medio', evals([[null, null], [null, null], [null, null]]), '2026-12-04')).toEqual(defaultConfig('medio', 1));
});

test('usa la evaluación cuyas fechas incluyen hoy', () => {
  const e = evals([['2026-09-15', '2026-12-20'], ['2027-01-08', '2027-03-25'], ['2027-04-05', '2027-06-20']]);
  expect(currentConfig('superior', e, '2027-02-10')).toEqual(defaultConfig('superior', 2));
  expect(currentConfig('superior', e, '2027-03-25')).toEqual(defaultConfig('superior', 2));
  expect(currentConfig('superior', e, '2026-12-04')).toEqual(defaultConfig('superior', 1));
});
