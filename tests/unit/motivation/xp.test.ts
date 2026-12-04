import { levelOf, practiceXp, totalXp, xpForLevel } from '../../../src/motivation/xp';
import { pr } from './fixtures';

const T = '2026-12-01T10:00:00Z';

test('XP por minutos y precisión', () => {
  expect(practiceXp(pr(T, { accuracy: 0.99 }), null)).toBe(30);
  expect(practiceXp(pr(T, { accuracy: 0.96 }), null)).toBe(24);
  expect(practiceXp(pr(T, { accuracy: 0.92 }), null)).toBe(20);
  expect(practiceXp(pr(T, { accuracy: 0.8 }), null)).toBe(10);
});

test('una práctica cuenta como mucho 30 minutos', () => {
  expect(practiceXp(pr(T, { accuracy: 0.99, durationMs: 60 * 60_000 }), null)).toBe(450);
});

test('batir la mejor marca da 50 XP más, pero no en la primera práctica', () => {
  expect(practiceXp(pr(T, { accuracy: 0.99, ppm: 140 }), 130)).toBe(80);
  expect(practiceXp(pr(T, { accuracy: 0.99, ppm: 120 }), 130)).toBe(30);
  expect(practiceXp(pr(T, { accuracy: 0.99, ppm: 140 }), null)).toBe(30);
});

test('XP total aplica los récords en orden de fecha y suma los premios', () => {
  const rs = [pr('2026-12-02T10:00:00Z', { accuracy: 0.99, ppm: 150 }), pr('2026-12-01T10:00:00Z', { accuracy: 0.99, ppm: 100 })];
  expect(totalXp(rs)).toBe(30 + 80);
  expect(totalXp(rs, 200)).toBe(310);
});

test('niveles: el nivel n pide 500 + 250·(n−1) XP', () => {
  expect(levelOf(0)).toEqual({ level: 1, into: 0, need: 500 });
  expect(levelOf(500)).toEqual({ level: 2, into: 0, need: 750 });
  expect(levelOf(8090)).toEqual({ level: 7, into: 1340, need: 2000 });
});

test('XP total para llegar a un nivel', () => {
  expect(xpForLevel(1)).toBe(0);
  expect(xpForLevel(2)).toBe(500);
  expect(xpForLevel(5)).toBe(500 + 750 + 1000 + 1250);
});
