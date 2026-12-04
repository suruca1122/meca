import { defaultConfig } from '@shared/grade';
import type { Exam, StudentExamRow } from '../../src/data/exams';
import type { EvaluationConfig } from '../../src/data/grading';
import type { PracticeResult } from '../../src/data/practice';
import {
  evaluationPeriod, groupSummary, lastExam, lastSeenLabel, STATE_LABELS, studentState, studentStats, type StudentStats,
} from '../../src/teacher/stats';

const NOW = Date.parse('2027-02-12T11:00:00Z');
const day = (n: number) => new Date(NOW - n * 86_400_000).toISOString();
let seq = 0;
const res = (createdAt: string, ppm: number, extra: Partial<PracticeResult> = {}): PracticeResult => ({
  id: `r${seq++}`, studentId: 's1', source: 'lesson', lessonNumber: 1, exerciseNumber: 1, title: 'x', startedAt: createdAt,
  durationMs: 60_000, keystrokes: 100, errors: 2, keyErrors: {}, ppm, accuracy: 0.98, createdAt, ...extra,
});
const ev = (startsOn: string | null, endsOn: string | null) =>
  ({ id: 'e', groupId: 'g', ordinal: 2, name: '2ª evaluación', startsOn, endsOn, config: defaultConfig('medio', 2), method: 'mean', customized: false }) as EvaluationConfig;
const person = (id: string) => ({ id, fullName: id, username: id, active: true });
const row = (id: string, grade: number | null, status: StudentExamRow['status'] = 'submitted', override = false): StudentExamRow =>
  ({ student: person(id), attempt: null, override: override ? { grade: grade ?? 1, reason: 'x' } : null, status, grade, reopened: false });

test('mide solo las prácticas del periodo', () => {
  const p = evaluationPeriod(ev('2027-01-08', '2027-03-25'));
  expect(p).toEqual({ from: '2027-01-08', to: '2027-03-25' });
  const s = studentStats([res(day(3), 120), res(day(10), 150, { errors: 10 }), res('2026-12-01T10:00:00Z', 200)], p);
  expect(s).toEqual({ bestPpm: 150, errorRate: 12 / 200, practiceMs: 120_000, exercises: 2, lastPracticeAt: day(3) });
});

test('sin fechas, el periodo empieza con el curso', () => {
  expect(evaluationPeriod(ev(null, null), '2026-09-15')).toEqual({ from: '2026-09-15', to: null });
});

test('sin prácticas: guiones y no practica', () => {
  const s = studentStats([], { from: null, to: null });
  expect(s).toEqual({ bestPpm: null, errorRate: null, practiceMs: 0, exercises: 0, lastPracticeAt: null });
  expect(studentState({ results: [], examRows: [], now: NOW })).toBe('not_practising');
  expect(STATE_LABELS.not_practising).toBe('No practica');
});

test('no practica tras 7 días sin practicar', () => {
  expect(studentState({ results: [res(day(7.5), 100)], examRows: [], now: NOW })).toBe('not_practising');
  expect(studentState({ results: [res(day(6), 100)], examRows: [], now: NOW })).toBe('up_to_date');
});

test('estancado si no mejora en 14 días', () => {
  const results = [res(day(1), 110), res(day(5), 118), res(day(20), 120)];
  expect(studentState({ results, examRows: [], now: NOW })).toBe('stalled');
  expect(studentState({ results: [res(day(1), 121), res(day(20), 120)], examRows: [], now: NOW })).toBe('up_to_date');
});

test('no estancado si no tiene prácticas anteriores', () => {
  expect(studentState({ results: [res(day(1), 90), res(day(3), 95)], examRows: [], now: NOW })).toBe('up_to_date');
});

test('falta examen gana a los demás estados', () => {
  expect(studentState({ results: [], examRows: [row('s1', null, 'absent')], now: NOW })).toBe('missing_exam');
  expect(studentState({ results: [res(day(1), 100)], examRows: [row('s1', 1, 'absent', true)], now: NOW })).toBe('up_to_date');
  expect(STATE_LABELS.missing_exam).toBe('Falta examen');
});

test('último examen: el que abrió más tarde entre los ya abiertos', () => {
  const ex = (id: string, opensAt: string) => ({ id, opensAt }) as Exam;
  expect(lastExam([ex('a', day(30)), ex('b', day(2)), ex('c', day(-3))], NOW)?.id).toBe('b');
  expect(lastExam([ex('c', day(-3))], NOW)).toBeNull();
});

test('resumen del grupo con el último examen', () => {
  const grades = [...Array(17).fill(6.1), ...Array(6).fill(4.3)];
  const mean = Math.round((grades.reduce((a, b) => a + b, 0) / 23) * 100) / 100;
  const rows = [...grades.map((g, i) => row(`s${i}`, g)), row('x', null, 'absent')];
  const stats: StudentStats[] = [
    { bestPpm: 120, errorRate: 0.02, practiceMs: 1, exercises: 1, lastPracticeAt: day(1) },
    { bestPpm: 112, errorRate: 0.02, practiceMs: 1, exercises: 1, lastPracticeAt: day(9) },
    { bestPpm: null, errorRate: null, practiceMs: 0, exercises: 0, lastPracticeAt: null },
  ];
  expect(groupSummary({ rows, stats, previousBest: [100, 102, null], now: NOW })).toEqual({
    examMean: mean, presented: 23, passed: 17, ppmMean: 116, ppmDelta: 15, idle7: 2,
  });
});

test('resumen de un grupo sin exámenes ni prácticas', () => {
  expect(groupSummary({ rows: null, stats: [], previousBest: [], now: NOW })).toEqual({
    examMean: null, presented: 0, passed: 0, ppmMean: null, ppmDelta: null, idle7: 0,
  });
});

test('última conexión en palabras', () => {
  expect(lastSeenLabel(null, NOW)).toBe('nunca');
  expect(lastSeenLabel(new Date(NOW - 3_600_000).toISOString(), NOW)).toBe('hoy');
  expect(lastSeenLabel(day(1), NOW)).toBe('ayer');
  expect(lastSeenLabel(day(9), NOW)).toBe('hace 9 días');
});
