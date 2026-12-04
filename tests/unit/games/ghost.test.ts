import { ghostGame, ghostPpmFor, ghostPos, type GhostState } from '../../../src/games/ghost';
import { pr } from '../motivation/fixtures';
import { gr } from './fixtures';

const g = ghostGame(['sala', 'falda', 'las', 'hada'], 60);
const typeAll = (s: GhostState, text: string) => [...text].reduce((x, c) => g.key(x, c), s);

test('la frase sale de las palabras dadas y el fantasma va a su velocidad', () => {
  const s = g.start(3);
  expect(s.typing.target.length).toBeGreaterThanOrEqual(100);
  for (const w of s.typing.target.split(' ')) expect(['sala', 'falda', 'las', 'hada']).toContain(w);
  expect(ghostPos(g.tick(s, 60_000))).toBe(60);
});

test('terminar la frase acaba la partida; gana si llega antes que el fantasma', () => {
  let s = g.start(3);
  s = g.tick(s, 30_000); // 30 s: el fantasma va por el carácter 30
  s = typeAll(s, s.typing.target);
  expect(g.over(s)).toBe(true);
  expect(g.level(s)).toBe(1);
  expect(g.score(s)).toBe(Math.round((s.typing.target.length * 60_000) / 30_000));
  let slow = g.tick(g.start(3), 200_000);
  slow = typeAll(slow, slow.typing.target);
  expect(g.level(slow)).toBe(0);
});

test('los errores no cuentan en la puntuación', () => {
  let s = g.tick(g.start(3), 60_000);
  s = typeAll(s, 'x'.repeat(s.typing.target.length));
  expect(g.score(s)).toBe(0);
  expect(g.accuracy(s)).toBe(0);
});

test('velocidad del fantasma: récord del juego, si no la mejor práctica, si no 60', () => {
  expect(ghostPpmFor([gr('ghost', '2026-12-01T10:00:00Z', { score: 140 }), gr('rain', '2026-12-01T10:00:00Z', { score: 900 })], [])).toBe(140);
  expect(ghostPpmFor([], [pr('2026-12-01T10:00:00Z', { ppm: 110.5 })])).toBe(111);
  expect(ghostPpmFor([], [])).toBe(60);
});

test('el fantasma ignora las prácticas por debajo de la precisión mínima', () => {
  const rs = [pr('2026-12-01T10:00:00Z', { ppm: 743, accuracy: 0.1 }), pr('2026-12-01T11:00:00Z', { ppm: 100, accuracy: 0.95 })];
  expect(ghostPpmFor([], rs)).toBe(100);
  expect(ghostPpmFor([], rs.slice(0, 1))).toBe(60);
  expect(ghostPpmFor([], [pr('2026-12-01T10:00:00Z', { ppm: 120, accuracy: 0.85 })], 0.8)).toBe(120);
});
