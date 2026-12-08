import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { Exam } from '../../src/data/exams';
import ExamsPage from '../../src/student/ExamsPage';
import { WithAuth, profile } from './auth-test-utils';
import { studentCtx } from './studentCtx';
import type { StudentContext } from '../../src/student/context';

const exam = { id: 'x1', title: 'Examen hoy', opensAt: '2027-02-12T09:00:00Z', closesAt: '2027-02-12T10:00:00Z', timeLimitS: 180, groupId: 'g', evaluationId: 'e', source: 'lesson', weight: 0, allowBackspace: false, showGrade: false } as Exam;

function setup(ctx: StudentContext) {
  render(
    <MemoryRouter initialEntries={['/alumno/examenes']}>
      <WithAuth value={{ session: {} as never, profile: profile('student') }}>
        <ExamsPage load={() => Promise.resolve(ctx)} />
      </WithAuth>
    </MemoryRouter>,
  );
}

test('pantalla propia de exámenes, marcada en el menú', async () => {
  setup(studentCtx({ exams: [{ exam, status: 'available', grade: null }] }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Exámenes' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Empezar examen' })).toHaveAttribute('href', '/alumno/examen/x1');
  const link = within(screen.getByRole('navigation', { name: 'Estudiante' })).getByRole('link', { name: 'Exámenes' });
  expect(link).toHaveAttribute('href', '/alumno/examenes');
  expect(link).toHaveAttribute('aria-current', 'page');
});

test('sin exámenes lo dice', async () => {
  setup(studentCtx());
  expect(await screen.findByText('No tienes exámenes por ahora.')).toBeInTheDocument();
});
