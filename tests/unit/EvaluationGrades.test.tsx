import { render, screen, within } from '@testing-library/react';
import type { Exam, StudentExamRow } from '../../src/data/exams';
import EvaluationGrades from '../../src/teacher/EvaluationGrades';

const exam = (id: string, title: string, opensAt: string, weight = 0) => ({ id, title, opensAt, weight } as Exam);
const ana = { id: 'a', fullName: 'Ana Ruiz', username: 'a', active: true };
const blas = { id: 'b', fullName: 'Blas Gil', username: 'b', active: true };
const row = (student: typeof ana, grade: number | null): StudentExamRow =>
  ({ student, attempt: null, override: null, status: grade === null ? 'absent' : 'submitted', grade, reopened: false });

test('la nota final usa el método y deja fuera al no presentado', () => {
  const exams = [exam('x1', 'Examen 1', '2027-01-10T09:00:00Z'), exam('x2', 'Examen 2', '2027-02-10T09:00:00Z')];
  const results = { x1: [row(ana, 6), row(blas, null)], x2: [row(ana, 8), row(blas, 5)] };
  render(<EvaluationGrades title="Notas de la 1ª evaluación" students={[ana, blas]} exams={exams} results={results} method="mean" />);
  const a = screen.getByRole('row', { name: /Ana Ruiz/ });
  expect(within(a).getAllByRole('cell').map((c) => c.textContent)).toEqual(['Ana Ruiz', '6', '8', '7']);
  const b = screen.getByRole('row', { name: /Blas Gil/ });
  expect(within(b).getAllByRole('cell').map((c) => c.textContent)).toEqual(['Blas Gil', 'No presentado', '5', '5']);
});
