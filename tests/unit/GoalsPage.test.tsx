import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import GoalsPage, { type GoalsData } from '../../src/teacher/GoalsPage';
import type { Goal } from '../../src/data/motivation';
import { group } from './studentCtx';
import { pr } from './motivation/fixtures';
import { WithAuth, profile } from './auth-test-utils';

const goal: Goal = { id: 'go1', groupId: 'g1', title: 'Llegar a 120 PPM', kind: 'ppm', target: 120, startsOn: '2027-02-01', dueOn: '2027-03-01', rewardKind: 'xp', rewardValue: '200' };
const st = (id: string, fullName: string) => ({ id, fullName, username: id, active: true });

function setup(remove = vi.fn().mockResolvedValue(undefined), over: Partial<GoalsData> = {}) {
  const data: GoalsData = {
    group, goals: [goal], students: [st('a', 'Ana Ruiz'), st('b', 'Pablo Sanz')], unlocks: {}, groupUnlock: 1,
    results: [pr('2027-02-05T10:00:00Z', { studentId: 'a', ppm: 125 }), pr('2027-02-05T10:00:00Z', { studentId: 'b', ppm: 90 })],
    ...over,
  };
  render(
    <MemoryRouter initialEntries={['/profesor/grupo/g1/objetivos']}>
      <WithAuth value={{ session: {} as never, profile: profile('teacher') }}>
        <Routes>
          <Route path="/profesor/grupo/:groupId/objetivos" element={<GoalsPage load={async () => data} remove={remove} today="2027-02-10" />} />
        </Routes>
      </WithAuth>
    </MemoryRouter>,
  );
  return remove;
}

test('lista los objetivos con cuántos lo han conseguido y el progreso de cada alumno', async () => {
  setup();
  const item = await screen.findByRole('article', { name: 'Llegar a 120 PPM' });
  expect(item).toHaveTextContent('Lo han conseguido: 1 / 2');
  expect(item).toHaveTextContent('Premio: 200 XP');
  await userEvent.click(within(item).getByRole('button', { name: 'Ver estudiantes' }));
  expect(within(item).getByRole('row', { name: /Ana Ruiz/ })).toHaveTextContent('¡Conseguido!');
  expect(within(item).getByRole('row', { name: /Pablo Sanz/ })).toHaveTextContent('90 / 120 PPM');
});

test('borrar pide confirmación', async () => {
  const remove = setup();
  const item = await screen.findByRole('article', { name: 'Llegar a 120 PPM' });
  await userEvent.click(within(item).getByRole('button', { name: 'Borrar' }));
  expect(screen.getByText('¿Borrar el objetivo «Llegar a 120 PPM»? El alumnado dejará de verlo.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }));
  expect(remove).toHaveBeenCalledWith('go1');
});

test('las prácticas por debajo de la precisión mínima del grupo no cumplen objetivos', async () => {
  const results = [pr('2027-02-05T10:00:00Z', { studentId: 'a', ppm: 125, accuracy: 0.85 })];
  setup(undefined, { results });
  expect(await screen.findByRole('article', { name: 'Llegar a 120 PPM' })).toHaveTextContent('Lo han conseguido: 0 / 2');
});

test('con un mínimo del 80 % sí cuenta la práctica al 85 %', async () => {
  const results = [pr('2027-02-05T10:00:00Z', { studentId: 'a', ppm: 125, accuracy: 0.85 })];
  setup(undefined, { results, settings: { comparison: 'improvement', showCars: false, minAccuracy: 0.8, lessonMinPpm: 0 } });
  expect(await screen.findByRole('article', { name: 'Llegar a 120 PPM' })).toHaveTextContent('Lo han conseguido: 1 / 2');
});
