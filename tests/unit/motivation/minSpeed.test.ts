import { defaultConfig } from '@shared/grade';
import type { Goal } from '../../../src/data/motivation';
import { goalProgress } from '../../../src/motivation/goals';
import { motivationOf, pilotLevel } from '../../../src/motivation/summary';
import { LESSONS } from '../../../src/practice/lessons';
import type { PassRule } from '../../../src/practice/progress';
import { pr } from './fixtures';

const rule: PassRule = { minAccuracy: 0.9, minPpm: () => 80 };
const lesson1 = (ppm: number) => LESSONS[0].exercises.map((_, i) =>
  pr('2027-01-12T10:00:00Z', { lessonNumber: 1, exerciseNumber: i + 1, accuracy: 0.95, ppm }));
const ctx = (results: ReturnType<typeof lesson1>) => ({
  results, unlockedUpTo: 1, exams: [], goals: [], gradeConfig: defaultConfig('medio', 1), period: { from: null, to: null },
  settings: { comparison: 'improvement' as const, showCars: false, minAccuracy: 0.9, lessonMinPpm: null }, passRule: rule,
});

test('con velocidad mínima, la lección no se supera si se escribe más despacio, pero la práctica sí cuenta', () => {
  const slow = motivationOf(ctx(lesson1(60)), '2027-01-12');
  expect(slow.lessons[0].state).toBe('open');
  expect(slow.xp).toBeGreaterThan(0);
  expect(motivationOf(ctx(lesson1(85)), '2027-01-12').lessons[0].state).toBe('passed');
});

test('los objetivos de lecciones y el nivel de piloto usan la misma regla', () => {
  const goal: Goal = { id: 'g', groupId: 'g1', title: 'x', startsOn: '2027-01-01', dueOn: '2027-01-31', rewardKind: 'xp', rewardValue: '50', kind: 'lessons', target: 1 };
  expect(goalProgress(goal, lesson1(60), 1, '2027-01-12', rule).done).toBe(false);
  expect(goalProgress(goal, lesson1(85), 1, '2027-01-12', rule).done).toBe(true);
  expect(pilotLevel(lesson1(60), [goal], 1, '2027-01-12', [], rule).xp)
    .toBeLessThan(pilotLevel(lesson1(85), [goal], 1, '2027-01-12', [], rule).xp);
});
