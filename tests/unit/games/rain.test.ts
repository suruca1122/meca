import { rainGame, type RainState } from '../../../src/games/rain';

const g = rainGame(['sala', 'salsa', 'falda', 'hada']);
const typeWord = (s: RainState, w: string) => [...w].reduce((x, c) => g.key(x, c), s);
const withDrops = (drops: RainState['drops']): RainState => ({ ...g.start(1), drops, nextIn: 99_999 });

test('al empezar cae una palabra y van saliendo más', () => {
  const s = g.start(1);
  expect(s.drops).toHaveLength(1);
  expect(g.tick(s, 2300).drops).toHaveLength(2);
});

test('escribir una palabra entera la quita y suma su longitud', () => {
  const s = typeWord(withDrops([{ id: 1, word: 'falda', y: 0.2 }]), 'falda');
  expect(s.drops).toHaveLength(0);
  expect(g.score(s)).toBe(5);
  expect(s.typed).toBe('');
});

test('una tecla que no encaja cuenta error y borra lo escrito', () => {
  let s = withDrops([{ id: 1, word: 'falda', y: 0.2 }]);
  s = g.key(s, 'f');
  s = g.key(s, 'x');
  expect(s.typed).toBe('');
  expect(s.errors).toBe(1);
  expect(g.accuracy(s)).toBe(0.5);
});

test('con dos palabras que empiezan igual apunta a la más baja', () => {
  let s = withDrops([{ id: 1, word: 'sala', y: 0.2 }, { id: 2, word: 'salsa', y: 0.6 }]);
  s = typeWord(s, 'sal');
  expect(s.target).toBe(2);
  s = typeWord(s, 'sa');
  expect(s.drops.map((d) => d.word)).toEqual(['sala']);
});

test('una palabra en el suelo quita una vida; sin vidas se acaba', () => {
  let s = withDrops([{ id: 1, word: 'hada', y: 0.99 }]);
  s = g.tick(s, 1000);
  expect(s.lives).toBe(2);
  expect(s.drops).toHaveLength(0);
  s = { ...s, lives: 1, drops: [{ id: 3, word: 'sala', y: 0.99 }] };
  expect(g.over(g.tick(s, 1000))).toBe(true);
});
