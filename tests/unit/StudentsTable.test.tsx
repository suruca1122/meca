import { render, screen, within } from '@testing-library/react';
import StudentsTable from '../../src/teacher/StudentsTable';
import type { Person } from '../../src/data/people';

const people = [
  { id: 'a', fullName: 'Ana Ruiz', username: 'aruiz', active: true },
  { id: 'b', fullName: 'Blas Gil', username: 'bgil', active: true },
] as Person[];

test('muestra la lección por la que va cada alumno', () => {
  render(<StudentsTable students={people} lessons={{ a: 4, b: 1 }} onChanged={() => {}} />);
  expect(screen.getByRole('columnheader', { name: 'Lección' })).toBeInTheDocument();
  const ana = screen.getByRole('row', { name: /Ana Ruiz/ });
  expect(within(ana).getByText('4')).toBeInTheDocument();
  const blas = screen.getByRole('row', { name: /Blas Gil/ });
  expect(within(blas).getByText('1')).toBeInTheDocument();
  expect(within(ana).getByRole('button', { name: 'Abrir lecciones' })).toBeInTheDocument();
});
