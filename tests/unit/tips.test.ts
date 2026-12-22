import { LESSONS } from '../../src/practice/lessons';
import type { PassRule } from '../../src/practice/progress';
import { failTip, lessonTips, lessonWeakKeys, RESIST_ATTEMPTS, resists } from '../../src/practice/tips';

const rule: PassRule = { minAccuracy: 0.9, minPpm: () => 80 };
const at = '2027-01-12T10:00:00Z';
const r = (lesson: number, exercise: number, ppm: number, accuracy = 0.95, keyErrors: Record<string, number> = {}) =>
  ({ source: 'lesson' as const, lessonNumber: lesson, exerciseNumber: exercise, ppm, accuracy, createdAt: at, keyErrors });

test('una lección se resiste con 5 intentos fallidos sin superarla', () => {
  expect(RESIST_ATTEMPTS).toBe(5);
  const fails = (n: number) => Array.from({ length: n }, () => r(2, 1, 50));
  expect(resists(fails(4), 2, rule)).toBe(false);
  expect(resists(fails(5), 2, rule)).toBe(true);
  expect(resists(fails(5), 3, rule)).toBe(false);
});

test('los intentos superados no cuentan como fallidos y una lección superada ya no se resiste', () => {
  const good = LESSONS[1].exercises.map((_, i) => r(2, i + 1, 90));
  expect(resists([...good.slice(0, 5)], 2, rule)).toBe(false);
  expect(resists([...Array.from({ length: 6 }, () => r(2, 1, 50)), ...good], 2, rule)).toBe(false);
});

test('el consejo depende de por qué no se supera', () => {
  expect(failTip({ slow: true, inaccurate: false })).toMatch(/más rápido/);
  expect(failTip({ slow: false, inaccurate: true })).toMatch(/calma/);
  expect(failTip({ slow: true, inaccurate: true })).toMatch(/calma/);
});

test('cada lección tiene sus consejos', () => {
  for (const l of LESSONS) expect(lessonTips(l.number).length, `lección ${l.number}`).toBeGreaterThanOrEqual(2);
  expect(lessonTips(1).join(' ')).toMatch(/F y J/);
  expect(lessonTips(6).join(' ')).toMatch(/tilde/);
});

test('las teclas que más se fallan en una lección', () => {
  const rs = [r(2, 1, 50, 0.9, { g: 3, h: 1 }), r(2, 2, 50, 0.9, { h: 2 }), r(3, 1, 50, 0.9, { q: 9 })];
  expect(lessonWeakKeys(rs, 2)).toEqual(['g', 'h']);
});
