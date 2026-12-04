import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { defaultConfig } from '@shared/grade';
import type { Group } from '../../src/data/groups';
import type { EvaluationConfig } from '../../src/data/grading';
import GradeConfigPage, { overlapWarnings } from '../../src/teacher/GradeConfigPage';
import { WithAuth, profile } from './auth-test-utils';

const group = { id: 'g1', level: 'medio', number: 1, name: '1º GM Gestión Administrativa', teacherName: 'Carmen', studentCount: 0 } as Group;
const evals = (): EvaluationConfig[] => [1, 2, 3].map((n) => ({
  id: `e${n}`, groupId: 'g1', ordinal: n, name: `${n}ª evaluación`, startsOn: null, endsOn: null,
  config: defaultConfig('medio', n), method: 'mean', customized: false,
}));

function setup(save = vi.fn().mockResolvedValue(undefined), reset = vi.fn().mockResolvedValue(undefined), path = '/profesor/grupo/g1/nota') {
  const load = vi.fn().mockResolvedValue({ group, evaluations: evals() });
  render(
    <MemoryRouter initialEntries={[path]}>
      <WithAuth value={{ session: {} as never, profile: profile('teacher') }}>
        <Routes>
          <Route path="/profesor/grupo/:groupId/nota" element={<GradeConfigPage load={load} save={save} reset={reset} extras={() => null} />} />
        </Routes>
      </WithAuth>
    </MemoryRouter>,
  );
  return { save, reset, load };
}

test('guarda la tabla cambiada', async () => {
  const { save } = setup();
  const input = await screen.findByLabelText('Pulsaciones/min de la nota 1');
  expect(screen.getByRole('tab', { name: '1ª evaluación' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByText('Con los valores del centro')).toBeInTheDocument();
  await userEvent.clear(input);
  await userEvent.type(input, '65');
  await userEvent.clear(screen.getByLabelText('Resta por cada error de más'));
  await userEvent.type(screen.getByLabelText('Resta por cada error de más'), '0,25');
  await userEvent.selectOptions(screen.getByLabelText('Nota de la evaluación'), 'weighted');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar configuración' }));
  expect(save).toHaveBeenCalledWith('e1', {
    config: { ...defaultConfig('medio', 1), minPpm: [65, ...defaultConfig('medio', 1).minPpm.slice(1)], penalty: 0.25 },
    method: 'weighted', startsOn: null, endsOn: null,
  });
  expect(await screen.findByText('Configuración guardada')).toBeInTheDocument();
});

test('guarda las fechas de la evaluación', async () => {
  const { save } = setup();
  const start = await screen.findByLabelText('Empieza');
  fireEvent.change(start, { target: { value: '2026-09-15' } });
  fireEvent.change(screen.getByLabelText('Termina'), { target: { value: '2026-12-20' } });
  await userEvent.click(screen.getByRole('button', { name: 'Guardar configuración' }));
  expect(save).toHaveBeenCalledWith('e1', expect.objectContaining({ startsOn: '2026-09-15', endsOn: '2026-12-20' }));
});

test('no deja guardar si termina antes de empezar', async () => {
  setup();
  fireEvent.change(await screen.findByLabelText('Empieza'), { target: { value: '2027-03-01' } });
  fireEvent.change(screen.getByLabelText('Termina'), { target: { value: '2027-01-01' } });
  expect(screen.getByText('La evaluación no puede terminar antes de empezar.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Guardar configuración' })).toBeDisabled();
});

test('avisa si dos evaluaciones se pisan', () => {
  expect(overlapWarnings([
    { name: '1ª evaluación', startsOn: '2026-09-15', endsOn: '2026-12-20' },
    { name: '2ª evaluación', startsOn: '2026-12-10', endsOn: '2027-03-20' },
    { name: '3ª evaluación', startsOn: null, endsOn: null },
  ])).toEqual(['La 1ª evaluación y la 2ª evaluación se pisan']);
  expect(overlapWarnings([
    { name: '1ª evaluación', startsOn: '2026-09-15', endsOn: '2026-12-20' },
    { name: '2ª evaluación', startsOn: '2027-01-08', endsOn: null },
  ])).toEqual([]);
});

test('cambia de evaluación con las pestañas', async () => {
  setup();
  await userEvent.click(await screen.findByRole('tab', { name: '2ª evaluación' }));
  expect(screen.getByLabelText('Pulsaciones/min de la nota 1')).toHaveValue('60');
});

test('avisa si deja de ser progresiva', async () => {
  setup();
  const input = await screen.findByLabelText('Pulsaciones/min de la nota 2');
  await userEvent.clear(input);
  await userEvent.type(input, '30');
  expect(screen.getByRole('status')).toHaveTextContent('La nota 2 pide las mismas PPM o menos que la nota 1');
});

test('volver a los valores del centro pide confirmación', async () => {
  const { reset, load } = setup();
  await userEvent.click(await screen.findByRole('button', { name: 'Volver a los valores del centro' }));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText('Se sustituirá la configuración de la 1ª evaluación por la del centro.')).toBeInTheDocument();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar' }));
  expect(reset).toHaveBeenCalledWith('e1');
  await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
});

test('«Exámenes» del menú del grupo lleva a la sección de exámenes', async () => {
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  setup(undefined, undefined, '/profesor/grupo/g1/nota#examenes');
  await screen.findByRole('button', { name: 'Guardar configuración' });
  expect(document.getElementById('examenes')).not.toBeNull();
  expect(scroll).toHaveBeenCalled();
});
