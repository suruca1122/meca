import { bestStreak, madridDay, streakDays } from '../../../src/motivation/streak';
import { pr } from './fixtures';

test('días seguidos; si hoy aún no ha practicado, la racha de ayer sigue viva', () => {
  const rs = [pr('2026-12-02T10:00:00Z'), pr('2026-12-03T10:00:00Z')];
  expect(streakDays(rs, '2026-12-04')).toBe(2);
  expect(streakDays([...rs, pr('2026-12-04T09:00:00Z')], '2026-12-04')).toBe(3);
  expect(streakDays([pr('2026-12-01T10:00:00Z'), pr('2026-12-03T10:00:00Z')], '2026-12-04')).toBe(1);
  expect(streakDays([pr('2026-12-01T10:00:00Z')], '2026-12-04')).toBe(0);
  expect(streakDays([], '2026-12-04')).toBe(0);
});

test('cuenta el día de Madrid, no el de UTC', () => {
  expect(madridDay('2026-12-03T23:30:00Z')).toBe('2026-12-04');
  expect(streakDays([pr('2026-12-03T23:30:00Z')], '2026-12-04')).toBe(1);
});

test('mejor racha de la historia', () => {
  const rs = ['01', '02', '03', '05', '06'].map((d) => pr(`2026-12-${d}T10:00:00Z`));
  expect(bestStreak(rs)).toBe(3);
  expect(bestStreak([])).toBe(0);
});
