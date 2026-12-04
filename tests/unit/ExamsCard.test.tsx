import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { Exam, MyExam } from '../../src/data/exams';
import ExamsCard from '../../src/student/ExamsCard';

const exam = (id: string, title: string, opensAt: string, closesAt: string) =>
  ({ id, title, opensAt, closesAt, timeLimitS: 180, groupId: 'g', evaluationId: 'e', source: 'lesson', weight: 0, allowBackspace: false, showGrade: false }) as Exam;

test('separa disponibles, próximos y hechos', () => {
  const exams: MyExam[] = [
    { exam: exam('x1', 'Examen hoy', '2027-02-12T09:00:00Z', '2027-02-12T10:00:00Z'), status: 'available', grade: null },
    { exam: exam('x2', 'Examen sin acabar', '2027-02-12T09:00:00Z', '2027-02-12T10:00:00Z'), status: 'in_progress', grade: null },
    { exam: exam('x3', 'Examen marzo', '2027-03-05T09:00:00Z', '2027-03-05T10:00:00Z'), status: 'upcoming', grade: null },
    { exam: exam('x4', 'Examen enero', '2027-01-15T09:00:00Z', '2027-01-15T10:00:00Z'), status: 'submitted', grade: 7.25 },
    { exam: exam('x5', 'Examen oculto', '2027-01-20T09:00:00Z', '2027-01-20T10:00:00Z'), status: 'submitted', grade: null },
    { exam: exam('x6', 'Examen perdido', '2027-01-10T09:00:00Z', '2027-01-10T10:00:00Z'), status: 'absent', grade: null },
  ];
  render(<MemoryRouter><ExamsCard exams={exams} /></MemoryRouter>);
  const now = screen.getByRole('list', { name: 'Disponibles ahora' });
  expect(within(now).getByRole('link', { name: 'Empezar examen' })).toHaveAttribute('href', '/alumno/examen/x1');
  expect(within(now).getByRole('link', { name: 'Seguir con el examen' })).toHaveAttribute('href', '/alumno/examen/x2');
  const next = screen.getByRole('list', { name: 'Próximos' });
  expect(within(next).getByText(/Examen marzo/)).toBeInTheDocument();
  expect(within(next).getByText(/10:00–11:00/)).toBeInTheDocument();
  const done = screen.getByRole('list', { name: 'Hechos' });
  expect(within(done).getByText('7,25')).toBeInTheDocument();
  expect(within(done).getByText('Entregado')).toBeInTheDocument();
  expect(within(done).getByText('No presentado')).toBeInTheDocument();
});
