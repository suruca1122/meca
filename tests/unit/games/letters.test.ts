import { lettersGame } from '../../../src/games/letters';

const g = lettersGame(['a', 's', 'd']);

test('la letra sale del alfabeto dado y acertar suma un punto y cambia de letra', () => {
  const s = g.start(1);
  expect(['a', 's', 'd']).toContain(s.current);
  const s2 = g.key(s, s.current);
  expect(g.score(s2)).toBe(1);
  expect(s2.step).toBe(1);
  expect(s2.limit).toBeLessThan(s.limit);
});

test('tres fallos y se acaba; el tiempo agotado cuenta como fallo', () => {
  let s = g.start(1);
  const wrong = (x: typeof s) => ['a', 's', 'd'].find((c) => c !== x.current)!;
  s = g.key(s, wrong(s));
  s = g.tick(s, s.limit + 1);
  expect(s.misses).toBe(2);
  expect(g.over(s)).toBe(false);
  s = g.key(s, wrong(s));
  expect(g.over(s)).toBe(true);
  expect(g.accuracy(s)).toBe(0);
});

test('el tiempo por letra no baja de 600 ms', () => {
  let s = g.start(2);
  for (let i = 0; i < 100; i++) s = g.key(s, s.current);
  expect(s.limit).toBe(600);
  expect(g.accuracy(s)).toBe(1);
});
