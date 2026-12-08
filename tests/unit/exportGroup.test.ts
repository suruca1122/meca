import { defaultConfig } from '@shared/grade';
import type { Exam, StudentExamRow } from '../../src/data/exams';
import type { EvaluationConfig } from '../../src/data/grading';
import { exportFileName, groupWorkbook, type PracticeLine } from '../../src/teacher/exportGroup';
import type { Group } from '../../src/data/groups';

const evaluation = {
  id: 'e1', groupId: 'g1', ordinal: 1, name: '1ª evaluación', startsOn: null, endsOn: null,
  config: defaultConfig('medio', 1), method: 'mean', customized: false,
} as unknown as EvaluationConfig;
const ana = { id: 'ana', fullName: 'Ana Ruiz', username: 'aruiz', active: true };
const blas = { id: 'blas', fullName: 'Blas Gil', username: 'bgil', active: true };
const exam = (id: string, title: string, opensAt: string) => ({ id, title, opensAt, closesAt: opensAt, weight: 0 }) as Exam;
const exams = [exam('x1', 'Examen 1', '2026-10-01T08:00:00Z'), exam('x2', 'Examen 2', '2026-11-01T08:00:00Z')];
const row = (student: typeof ana, grade: number | null, status: StudentExamRow['status']): StudentExamRow =>
  ({ student, attempt: null, override: null, status, grade, reopened: false });
const examRows = { x1: [row(ana, 6.5, 'submitted'), row(blas, null, 'absent')], x2: [row(ana, 7.25, 'submitted'), row(blas, 4, 'submitted')] };
const practice: PracticeLine[] = [
  { student: ana, lesson: 8, state: 'up_to_date', stats: { bestPpm: 138, errorRate: 0.0213, practiceMs: 220 * 60_000, exercises: 31, lastPracticeAt: '2026-11-20T10:00:00Z' } },
  { student: blas, lesson: 1, state: 'not_practising', stats: { bestPpm: null, errorRate: null, practiceMs: 0, exercises: 0, lastPracticeAt: null } },
];

test('hojas Notas y Práctica con sus columnas', () => {
  const [notas, practica] = groupWorkbook({ evaluation, students: [ana, blas], exams, examRows, practice });
  expect(notas.name).toBe('Notas');
  expect(notas.rows[0]).toEqual(['Estudiante', 'Usuario', 'Examen 1', 'Examen 2', 'Nota final']);
  expect(notas.rows[1]).toEqual(['Ana Ruiz', 'aruiz', 6.5, 7.25, 6.88]);
  expect(notas.rows[2]).toEqual(['Blas Gil', 'bgil', 'No presentado', 4, 4]);
  expect(practica.name).toBe('Práctica');
  expect(practica.rows[0]).toEqual(['Estudiante', 'Usuario', 'Lección', 'Mejor PPM', '% de errores', 'Minutos practicados', 'Ejercicios', 'Última práctica', 'Estado']);
  expect(practica.rows[1]).toEqual(['Ana Ruiz', 'aruiz', 8, 138, 2.1, 220, 31, '20/11/2026', 'Al día']);
  expect(practica.rows[2]).toEqual(['Blas Gil', 'bgil', 1, null, null, 0, 0, null, 'No practica']);
});

test('sin exámenes, la hoja de notas solo trae los alumnos', () => {
  const [notas] = groupWorkbook({ evaluation, students: [ana], exams: [], examRows: {}, practice: [] });
  expect(notas.rows).toEqual([['Estudiante', 'Usuario', 'Nota final'], ['Ana Ruiz', 'aruiz', null]]);
});

test('el nombre del archivo lleva el grupo y la evaluación, sin tildes (algunos navegadores las descartan)', () => {
  const g = { level: 'medio', number: 2 } as Group;
  expect(exportFileName(g, evaluation)).toBe('Meca-Rey Medio 2 - 1a evaluacion.xlsx');
});
