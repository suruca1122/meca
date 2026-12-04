import { defenseGame, type DefenseState } from '../../../src/games/defense';

const g = defenseGame(['sala', 'hada', 'falda', 'gafas', 'alas']);
const typeWord = (s: DefenseState, w: string) => [...w].reduce((x, c) => g.key(x, c), s);

test('la oleada 1 trae 5 invasores que salen poco a poco', () => {
  const s = g.start(1);
  expect(s.wave).toBe(1);
  expect(s.queue + s.invaders.length).toBe(5);
  expect(s.invaders).toHaveLength(1);
  expect(g.tick(s, 1600).invaders).toHaveLength(2);
});

test('escribir la palabra de un invasor lo derriba y suma 10', () => {
  const s0 = g.start(1);
  const s = typeWord(s0, s0.invaders[0].word);
  expect(s.invaders).toHaveLength(0);
  expect(g.score(s)).toBe(10);
});

test('terminar la oleada suma 50 y empieza la siguiente', () => {
  let s: DefenseState = { ...g.start(1), queue: 0 };
  s = typeWord(s, s.invaders[0].word);
  expect(g.score(s)).toBe(60);
  expect(s.wave).toBe(2);
  expect(g.level(s)).toBe(2);
  expect(s.queue + s.invaders.length).toBe(7);
});

test('un invasor que llega a la base rompe un escudo; sin escudos se acaba', () => {
  let s: DefenseState = { ...g.start(1), invaders: [{ id: 1, word: 'sala', y: 0.99, x: 0.5 }] };
  s = g.tick(s, 1000);
  expect(s.shields).toBe(2);
  s = { ...s, shields: 1, invaders: [{ id: 2, word: 'hada', y: 0.99, x: 0.5 }] };
  expect(g.over(g.tick(s, 1000))).toBe(true);
});

test('una tecla que no encaja cuenta error', () => {
  const s = g.key(g.start(1), 'x');
  expect(s.errors).toBe(1);
  expect(g.accuracy(s)).toBe(0);
});
