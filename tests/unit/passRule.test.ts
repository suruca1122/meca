import { expect, test } from 'vitest';
import { defaultConfig } from '@shared/grade';
import { passRuleOf } from '../../src/practice/passRule';

const ev = (ordinal: number, startsOn: string | null, endsOn: string | null, five: number) => {
  const config = defaultConfig('medio', ordinal);
  config.minPpm = config.minPpm.map((v, i) => (i === 4 ? five : v));
  return { ordinal, startsOn, endsOn, config };
};
const evaluations = [ev(1, '2026-09-10', '2026-12-20', 80), ev(2, '2027-01-08', '2027-03-20', 105), ev(3, '2027-03-30', '2027-06-20', 125)];

test('por defecto, la velocidad mínima es la del 5 de la evaluación en que se hizo la práctica', () => {
  const r = passRuleOf({ minAccuracy: 0.9, lessonMinPpm: null }, evaluations, 'medio');
  expect(r.minAccuracy).toBe(0.9);
  expect(r.minPpm('2026-11-02T10:00:00Z')).toBe(80);
  expect(r.minPpm('2027-02-02T10:00:00Z')).toBe(105);
});

test('sin evaluaciones con fechas se usa la 1ª; sin evaluaciones, la del centro para la 1ª', () => {
  const noDates = evaluations.map((e) => ({ ...e, startsOn: null, endsOn: null }));
  expect(passRuleOf({ minAccuracy: 0.9, lessonMinPpm: null }, noDates, 'medio').minPpm('2027-02-02T10:00:00Z')).toBe(80);
  expect(passRuleOf({ minAccuracy: 0.9, lessonMinPpm: null }, [], 'medio').minPpm('2027-02-02T10:00:00Z')).toBe(defaultConfig('medio', 1).minPpm[4]);
});

test('un número fijo vale para todo y 0 es sin mínimo', () => {
  expect(passRuleOf({ minAccuracy: 0.85, lessonMinPpm: 60 }, evaluations, 'medio').minPpm('2027-02-02T10:00:00Z')).toBe(60);
  expect(passRuleOf({ minAccuracy: 0.85, lessonMinPpm: 0 }, evaluations, 'medio').minPpm('2027-02-02T10:00:00Z')).toBe(0);
});
