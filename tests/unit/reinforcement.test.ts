import { WORDS } from '../../src/practice/words';
import { buildReinforcement, weakKeys } from '../../src/practice/reinforcement';

test('weakKeys suma fallos y se queda con las 5 peores con 2 o más', () => {
  const keys = weakKeys([
    { keyErrors: { a: 1, ñ: 3, ' ': 9, '\n': 4, q: 2 } },
    { keyErrors: { a: 1, z: 5, x: 2, m: 2, p: 1 } },
  ]);
  expect(keys).toEqual(['z', 'ñ', 'a', 'm', 'q']);
});

test('buildReinforcement solo usa palabras con esas teclas y es determinista', () => {
  const keys = ['ñ', 'z'];
  const text = buildReinforcement(keys, WORDS, 42);
  expect(buildReinforcement(keys, WORDS, 42)).toBe(text);
  expect(text.length).toBeGreaterThanOrEqual(230);
  expect(text.length).toBeLessThanOrEqual(270);
  for (const w of text.split(' ')) expect(keys.some((k) => w.includes(k)), w).toBe(true);
});

test('con menos de 2 teclas débiles weakKeys devuelve menos de 2', () => {
  expect(weakKeys([{ keyErrors: { a: 3, b: 1 } }]).length).toBeLessThan(2);
});
