import { bestScores, gameXp, gamesXp } from '../../../src/motivation/gamesXp';
import { gr } from '../games/fixtures';

test('5 XP por minuto hasta 25 y 20 más por récord', () => {
  expect(gameXp(gr('rain', '2026-12-03T10:00:00Z', { durationS: 120 }), null)).toBe(10);
  expect(gameXp(gr('rain', '2026-12-03T10:00:00Z', { durationS: 600 }), null)).toBe(25);
  expect(gameXp(gr('rain', '2026-12-03T10:00:00Z', { durationS: 120, score: 200 }), 150)).toBe(30);
  expect(gameXp(gr('rain', '2026-12-03T10:00:00Z', { durationS: 120, score: 100 }), 150)).toBe(10);
});

test('como mucho 100 XP de juegos al día de Madrid', () => {
  const six = Array.from({ length: 6 }, (_, i) => gr('letters', `2026-12-03T1${i}:00:00Z`, { score: 10 }));
  expect(gamesXp(six)).toBe(100);
  const split = [...six.slice(0, 5), gr('letters', '2026-12-03T23:30:00Z', { score: 10 })];
  expect(gamesXp(split)).toBe(125);
});

test('el récord se cuenta por juego', () => {
  const games = [gr('rain', '2026-12-03T10:00:00Z', { score: 50, durationS: 60 }), gr('defense', '2026-12-03T11:00:00Z', { score: 40, durationS: 60 })];
  expect(gamesXp(games)).toBe(10);
  expect(bestScores([...games, gr('rain', '2026-12-03T12:00:00Z', { score: 70 })])).toEqual({ rain: 70, defense: 40 });
});
