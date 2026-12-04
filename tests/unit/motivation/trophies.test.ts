import type { MyExam } from '../../../src/data/exams';
import { LESSONS } from '../../../src/practice/lessons';
import { lessonProgress } from '../../../src/practice/progress';
import { earnedTrophies, TROPHIES, type TrophyCtx } from '../../../src/motivation/trophies';
import { pr } from './fixtures';

const passLessons = (upTo: number) => LESSONS.slice(0, upTo).flatMap((l) =>
  l.exercises.map((_, i) => pr('2026-12-01T10:00:00Z', { lessonNumber: l.number, exerciseNumber: i + 1, accuracy: 0.95, ppm: 90 })));
const ctx = (over: Partial<TrophyCtx>): TrophyCtx => {
  const results = over.results ?? [];
  return { results, lessons: lessonProgress(results, 1), exams: [], today: '2026-12-04', ...over };
};
const exam = (grade: number | null) => ({ grade, status: 'submitted', exam: {} } as unknown as MyExam);

test('37 trofeos con identificadores únicos', () => {
  expect(TROPHIES).toHaveLength(37);
  expect(new Set(TROPHIES.map((t) => t.id)).size).toBe(37);
});

test('lecciones superadas', () => {
  const got = earnedTrophies(ctx({ results: passLessons(3) }));
  expect(got.has('l3')).toBe(true);
  expect(got.has('l4')).toBe(false);
  expect(got.has('n1')).toBe(true);
});

test('velocidad según la mejor marca', () => {
  const got = earnedTrophies(ctx({ results: [pr('2026-12-01T10:00:00Z', { ppm: 151 })] }));
  expect(got.has('p150')).toBe(true);
  expect(got.has('p175')).toBe(false);
});

test('aprobado solo con nota visible de 5 o más', () => {
  expect(earnedTrophies(ctx({ exams: [exam(4.9)] })).has('exam5')).toBe(false);
  expect(earnedTrophies(ctx({ exams: [exam(null)] })).has('exam5')).toBe(false);
  expect(earnedTrophies(ctx({ exams: [exam(5)] })).has('exam5')).toBe(true);
});

test('precisión 98: diez prácticas seguidas', () => {
  const ten = Array.from({ length: 10 }, (_, i) => pr(`2026-12-0${(i % 3) + 1}T1${i}:00:00Z`, { accuracy: 0.985 }));
  expect(earnedTrophies(ctx({ results: ten })).has('a98')).toBe(true);
  expect(earnedTrophies(ctx({ results: [...ten.slice(0, 9), pr('2026-12-03T19:30:00Z', { accuracy: 0.9 })] })).has('a98')).toBe(false);
});

test('sin fallos, rachas, tiempo, textos y refuerzo', () => {
  const days = ['01', '02', '03'].map((d) => pr(`2026-12-${d}T10:00:00Z`, { errors: 0, durationMs: 25 * 60_000 }));
  const got = earnedTrophies(ctx({ results: [...days, pr('2026-12-03T11:00:00Z', { source: 'custom', lessonNumber: undefined, exerciseNumber: undefined })] }));
  expect(got.has('perfect')).toBe(true);
  expect(got.has('perfect5')).toBe(false);
  expect(got.has('s3')).toBe(true);
  expect(got.has('s5')).toBe(false);
  expect(got.has('t1h')).toBe(true);
  expect(got.has('text')).toBe(true);
  expect(got.has('reinf')).toBe(false);
});

test('trofeos de minijuegos', async () => {
  const { gr } = await import('../games/fixtures');
  const all = (['rain', 'defense', 'ghost', 'office', 'letters'] as const).map((g) => gr(g, '2026-12-03T10:00:00Z'));
  expect(earnedTrophies(ctx({ games: all.slice(0, 4) })).has('g5')).toBe(false);
  expect(earnedTrophies(ctx({ games: all })).has('g5')).toBe(true);
  expect(earnedTrophies(ctx({ games: [gr('rain', '2026-12-03T10:00:00Z', { score: 299 })] })).has('rain300')).toBe(false);
  expect(earnedTrophies(ctx({ games: [gr('rain', '2026-12-03T10:00:00Z', { score: 300 })] })).has('rain300')).toBe(true);
  expect(earnedTrophies(ctx({ games: [gr('defense', '2026-12-03T10:00:00Z', { level: 5 })] })).has('wave5')).toBe(true);
  expect(earnedTrophies(ctx({ games: [gr('rain', '2026-12-03T10:00:00Z', { level: 5 })] })).has('wave5')).toBe(false);
});

test('PPM netas: 75, 100, 125 y 150', () => {
  // 2 min, 260 pulsaciones, 4 errores: (260 − 20) / 2 = 120 PPM netas.
  const got = earnedTrophies(ctx({ results: [pr('2026-12-01T10:00:00Z', { keystrokes: 260, errors: 4, ppm: 130 })] }));
  expect(['net75', 'net100'].every((id) => got.has(id))).toBe(true);
  expect(got.has('net125')).toBe(false);
  expect(TROPHIES.find((t) => t.id === 'net150')).toMatchObject({ name: 'Limpio 150', description: 'Llega a 150 PPM netas' });
});
