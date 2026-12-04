import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { defaultConfig, type Level } from '@shared/grade';
import type { Group } from '../../src/data/groups';
import GradeDefaultsPage from '../../src/admin/GradeDefaultsPage';
import { WithAuth, profile } from './auth-test-utils';

const group = (id: string, name: string, level: Level, customized: boolean) =>
  ({ id, name, level, number: 1, schoolYearId: 'y', teacherId: 't', teacherName: 'Profe', createdAt: '', studentCount: 3, customized }) as Group;

function setup() {
  const loadDefaults = vi.fn(async (level: Level) => [1, 2, 3].map((o) => defaultConfig(level, o)));
  const loadGroups = vi.fn(async () => [group('g1', '1º GM A', 'medio', false), group('g2', '1º GM B', 'medio', true), group('g3', '1º GS', 'superior', false)]);
  const save = vi.fn().mockResolvedValue(undefined);
  const apply = vi.fn().mockResolvedValue(undefined);
  render(
    <MemoryRouter>
      <WithAuth value={{ session: {} as never, profile: profile('admin') }}>
        <GradeDefaultsPage loadDefaults={loadDefaults} loadGroups={loadGroups} save={save} apply={apply} />
      </WithAuth>
    </MemoryRouter>,
  );
  return { save, apply };
}

async function openMedio() {
  await userEvent.click(await screen.findByRole('tab', { name: 'Grado Medio' }));
}

test('guarda las tres evaluaciones del nivel', async () => {
  const { save } = setup();
  await openMedio();
  const resta = screen.getByLabelText('Resta por cada error de más');
  await userEvent.clear(resta);
  await userEvent.type(resta, '0,25');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar para todo el centro' }));
  expect(save).toHaveBeenCalledWith('medio', [1, 2, 3].map((o) => ({ ...defaultConfig('medio', o), penalty: 0.25 })));
  expect(await screen.findByText('Valores guardados')).toBeInTheDocument();
});

test('avisa si la 2ª evaluación pide menos que la 1ª', async () => {
  setup();
  await openMedio();
  expect(screen.getByText('Todo es progresivo')).toBeInTheDocument();
  const ppm = screen.getByLabelText('Pulsaciones/min de la nota 3 en la 2ª evaluación');
  await userEvent.clear(ppm);
  await userEvent.type(ppm, '10');
  const status = screen.getByRole('status');
  expect(within(status).getByText('2ª evaluación pide menos o igual que 1ª evaluación en la nota 3')).toBeInTheDocument();
  expect(screen.queryByText('Todo es progresivo')).not.toBeInTheDocument();
});

test('aplica a los grupos marcados tras confirmar', async () => {
  const { apply } = setup();
  await openMedio();
  expect(screen.getByRole('row', { name: /1º GM B/ })).toHaveTextContent('Cambiado por el profesor');
  expect(screen.getByRole('row', { name: /1º GM A/ })).toHaveTextContent('Con los valores del centro');
  expect(screen.queryByRole('row', { name: /1º GS/ })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('checkbox', { name: '1º GM B' }));
  await userEvent.click(screen.getByRole('button', { name: 'Aplicar a 2 grupos' }));
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmar' }));
  await waitFor(() => expect(apply).toHaveBeenCalledWith(['g1', 'g2']));
  expect(await screen.findByText('Se han aplicado los valores a 2 grupos')).toBeInTheDocument();
});
