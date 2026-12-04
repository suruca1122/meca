import { defaultConfig } from '@shared/grade';
import type { Goal } from '../../../src/data/motivation';
import { goalProgress } from '../../../src/motivation/goals';
import { motivationOf, pilotLevel } from '../../../src/motivation/summary';
import { lessonProgress } from '../../../src/practice/progress';
import { pr } from './fixtures';

const honest = pr('2026-12-01T10:00:00Z', { ppm: 120, accuracy: 0.96, durationMs: 120_000 });
const mashed = pr('2026-12-02T10:00:00Z', { ppm: 743, accuracy: 0.1, durationMs: 600_000, errors: 6700, keystrokes: 7430 });
const ctx = (minAccuracy: number, results = [honest, mashed]) => ({
  results, unlockedUpTo: 1, exams: [], goals: [], gradeConfig: defaultConfig('medio', 1), period: { from: null, to: null },
  settings: { comparison: 'improvement' as const, showCars: false, minAccuracy },
});

test('la práctica aporreada no da PPM, trofeos, XP ni racha', () => {
  const m = motivationOf(ctx(0.9), '2026-12-02');
  const onlyHonest = motivationOf(ctx(0.9, [honest]), '2026-12-02');
  expect(m.bestPpm).toBe(120);
  expect(m.xp).toBe(onlyHonest.xp);
  expect(m.trophies).toEqual(onlyHonest.trophies);
  expect(m.trophies.has('p250')).toBe(false);
  expect(m.streak).toBe(onlyHonest.streak);
  expect(pilotLevel([honest, mashed], [], 1, '2026-12-02', [], 0.9).xp).toBe(onlyHonest.xp);
});

test('el mínimo del grupo decide si una lección se supera', () => {
  const at85 = [1, 2, 3, 4].map((n) => pr('2026-12-01T10:00:00Z', { lessonNumber: 1, exerciseNumber: n, accuracy: 0.85 }));
  expect(lessonProgress(at85, 1)[0].state).toBe('open');
  expect(lessonProgress(at85, 1, 0.8)[0].state).toBe('passed');
  expect(motivationOf(ctx(0.8, at85), '2026-12-02').lessons[0].state).toBe('passed');
});

test('los objetivos de minutos y PPM no cuentan las prácticas por debajo del mínimo', () => {
  const base = { id: 'g', groupId: 'g1', title: 'x', startsOn: '2026-12-01', dueOn: '2026-12-31', rewardKind: 'xp' as const, rewardValue: '1' };
  const minutes: Goal = { ...base, kind: 'minutes', target: 10 };
  const ppm: Goal = { ...base, kind: 'ppm', target: 500 };
  expect(goalProgress(minutes, [honest, mashed], 1, '2026-12-02').value).toBe(2);
  expect(goalProgress(ppm, [honest, mashed], 1, '2026-12-02').done).toBe(false);
  expect(goalProgress(ppm, [honest, mashed], 1, '2026-12-02', 0.05).done).toBe(true);
});
