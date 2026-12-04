import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { defaultConfig } from '@shared/grade';
import type { Attempt, Exam, StudentExamRow } from '../../src/data/exams';
import ExamResultsPage from '../../src/teacher/ExamResultsPage';
import { WithAuth, profile } from './auth-test-utils';

const exam = { id: 'x1', groupId: 'g1', evaluationId: 'e1', title: 'Examen 1', source: 'lesson', lessonNumber: 1, exerciseNumber: 1,
  timeLimitS: 180, opensAt: '2027-02-12T09:00:00Z', closesAt: '2027-02-12T10:00:00Z', weight: 0, allowBackspace: false, showGrade: false } as Exam;
const person = (id: string, fullName: string) => ({ id, fullName, username: id, active: true });
const attempt = { id: 'a1', ppm: 145, errors: 9, leftWindow: [1000, 2000], typed: 'asdx', keystrokes: 4 } as Attempt;
const rows: StudentExamRow[] = [
  { student: person('s1', 'Ana Ruiz'), attempt, override: null, status: 'submitted', grade: 5.67, reopened: false },
  { student: person('s2', 'Blas Gil'), attempt: { ...attempt, id: 'a2' }, override: { grade: 7.5, reason: 'Revisado' }, status: 'submitted', grade: 7.5, reopened: false },
  { student: person('s3', 'Celia Mar'), attempt: null, override: null, status: 'absent', grade: null, reopened: false },
];

function setup(showGrade = false) {
  const load = vi.fn().mockResolvedValue({
    exam: { ...exam, showGrade }, groupName: '1º GM', evaluationName: '1ª evaluación', config: defaultConfig('medio', 1), rows, text: 'asdf',
  });
  const actions = { reopen: vi.fn().mockResolvedValue(undefined), override: vi.fn().mockResolvedValue(undefined), setShow: vi.fn().mockResolvedValue(undefined), remove: vi.fn() };
  render(
    <MemoryRouter initialEntries={['/profesor/examen/x1']}>
      <WithAuth value={{ session: {} as never, profile: profile('teacher') }}>
        <Routes><Route path="/profesor/examen/:examId" element={<ExamResultsPage load={load} {...actions} />} /></Routes>
      </WithAuth>
    </MemoryRouter>,
  );
  return { load, ...actions };
}

test('muestra estados y notas, con la nota a mano marcada', async () => {
  setup();
  const ana = await screen.findByRole('row', { name: /Ana Ruiz/ });
  expect(within(ana).getByText('Entregado')).toBeInTheDocument();
  expect(within(ana).getByText('5,67')).toBeInTheDocument();
  expect(within(ana).getByText('2')).toBeInTheDocument();
  expect(within(screen.getByRole('row', { name: /Blas Gil/ })).getByText('7,5 (a mano)')).toBeInTheDocument();
  expect(within(screen.getByRole('row', { name: /Celia Mar/ })).getByText('No presentado')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Borrar examen' })).not.toBeInTheDocument();
});

test('ver examen muestra lo escrito con los errores marcados', async () => {
  setup();
  const ana = await screen.findByRole('row', { name: /Ana Ruiz/ });
  await userEvent.click(within(ana).getByRole('button', { name: 'Ver examen' }));
  const dialog = screen.getByRole('dialog');
  expect(dialog.querySelectorAll('span.error')).toHaveLength(1);
  expect(within(dialog).getByText('asdf')).toBeInTheDocument();
});

test('poner nota exige motivo', async () => {
  const { override } = setup();
  const celia = await screen.findByRole('row', { name: /Celia Mar/ });
  await userEvent.click(within(celia).getByRole('button', { name: 'Poner nota' }));
  const dialog = screen.getByRole('dialog');
  await userEvent.type(within(dialog).getByLabelText('Nota'), '1');
  expect(within(dialog).getByRole('button', { name: 'Guardar nota' })).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText('Motivo'), 'No se presentó');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar nota' }));
  expect(override).toHaveBeenCalledWith('x1', 's3', 1, 'No se presentó');
});

test('reabrir llama a reopenExam con el motivo', async () => {
  const { reopen, load } = setup();
  const ana = await screen.findByRole('row', { name: /Ana Ruiz/ });
  await userEvent.click(within(ana).getByRole('button', { name: 'Reabrir' }));
  const dialog = screen.getByRole('dialog');
  await userEvent.type(within(dialog).getByLabelText('Motivo'), 'Se fue la luz');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Reabrir examen' }));
  expect(reopen).toHaveBeenCalledWith('x1', 's1', 'Se fue la luz');
  await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
});

test('mostrar la nota llama a setShowGrade y cambia el texto del estado', async () => {
  const { setShow } = setup();
  expect(await screen.findByText('Solo tú ves la nota')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Mostrar la nota a los alumnos' }));
  expect(setShow).toHaveBeenCalledWith('x1', true);
  expect(await screen.findByText('Los alumnos ven su nota')).toBeInTheDocument();
});
