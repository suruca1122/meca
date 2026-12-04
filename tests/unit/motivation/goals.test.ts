import type { Goal } from '../../../src/data/motivation';
import { LESSONS } from '../../../src/practice/lessons';
import { goalProgress, goalRewards, rewardLabel } from '../../../src/motivation/goals';
import { pr } from './fixtures';

const goal = (over: Partial<Goal>): Goal => ({
  id: 'g1', groupId: 'x', title: 'Objetivo', kind: 'minutes', target: 120, startsOn: '2026-12-01', dueOn: '2026-12-07',
  rewardKind: 'xp', rewardValue: '200', ...over,
});

test('minutos: solo cuentan las prácticas entre las dos fechas (Madrid, ambas incluidas)', () => {
  const rs = [
    pr('2026-11-30T23:30:00Z', { durationMs: 60 * 60_000 }), // 1 dic en Madrid
    pr('2026-12-07T21:00:00Z', { durationMs: 25 * 60_000 }), // 7 dic 22:00 en Madrid
    pr('2026-12-07T23:30:00Z', { durationMs: 60 * 60_000 }), // ya 8 dic
  ];
  const p = goalProgress(goal({}), rs, 1, '2026-12-08');
  expect(p.value).toBe(85);
  expect(p.label).toBe('1 h 25 min / 2 h');
  expect(p.done).toBe(false);
  expect(p.expired).toBe(true);
});

test('PPM: alcanzado después de la fecha límite no cuenta', () => {
  const g = goal({ kind: 'ppm', target: 150 });
  const late = goalProgress(g, [pr('2026-12-03T10:00:00Z', { ppm: 138 }), pr('2026-12-09T10:00:00Z', { ppm: 160 })], 1, '2026-12-10');
  expect(late.label).toBe('138 / 150 PPM');
  expect(late.done).toBe(false);
  const ok = goalProgress(g, [pr('2026-12-05T10:00:00Z', { ppm: 151 })], 1, '2026-12-05');
  expect(ok.done).toBe(true);
  expect(ok.expired).toBe(false);
});

test('lecciones: cuenta las superadas de la 1 a la N', () => {
  const passed = LESSONS.slice(0, 7).flatMap((l) => l.exercises.map((_, i) => pr('2026-12-02T10:00:00Z', { lessonNumber: l.number, exerciseNumber: i + 1, accuracy: 0.95 })));
  const p = goalProgress(goal({ kind: 'lessons', target: 10 }), passed, 1, '2026-12-03');
  expect(p.label).toBe('7 / 10');
  expect(p.done).toBe(false);
  expect(p.expired).toBe(false);
});

test('premios de los objetivos cumplidos', () => {
  const done = (g: Goal) => ({ goal: g, value: 1, target: 1, done: true, expired: false, label: '' });
  const r = goalRewards([
    done(goal({ rewardKind: 'xp', rewardValue: '200' })), done(goal({ rewardKind: 'xp', rewardValue: '50' })),
    done(goal({ rewardKind: 'trophy', rewardValue: 'Velocista' })), done(goal({ rewardKind: 'piece', rewardValue: 't-fuego' })),
    { ...done(goal({ rewardKind: 'xp', rewardValue: '999' })), done: false },
  ]);
  expect(r).toEqual({ xp: 250, trophies: ['Velocista'], pieces: ['t-fuego'] });
});

test('texto del premio', () => {
  expect(rewardLabel(goal({ rewardKind: 'xp', rewardValue: '200' }))).toBe('Premio: 200 XP');
  expect(rewardLabel(goal({ rewardKind: 'trophy', rewardValue: 'Velocista' }))).toBe('Premio: Trofeo «Velocista»');
  expect(rewardLabel(goal({ rewardKind: 'piece', rewardValue: 't-fuego' }), () => 'Estela de fuego')).toBe('Premio: Estela de fuego para tu avatar');
});
