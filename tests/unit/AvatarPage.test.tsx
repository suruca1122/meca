import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { defaultConfig } from '@shared/grade';
import type { StudentContext } from '../../src/student/context';
import AvatarPage from '../../src/student/AvatarPage';
import { WithAuth, profile } from './auth-test-utils';

const ctx: StudentContext = {
  group: null, gradeConfig: defaultConfig('medio', 1), results: [], unlockedUpTo: 1, texts: [], exams: [],
  settings: { comparison: 'improvement', showCars: false, minAccuracy: 0.9, lessonMinPpm: 0 }, goals: [], avatar: null, evaluationName: null,
  period: { from: null, to: null }, board: [], games: [], gameBoard: [],
};

function setup(save = vi.fn().mockResolvedValue(undefined)) {
  render(
    <MemoryRouter>
      <WithAuth value={{ session: {} as never, profile: profile('student') }}>
        <AvatarPage load={() => Promise.resolve(ctx)} save={save} today="2026-12-04" />
      </WithAuth>
    </MemoryRouter>,
  );
  return save;
}

test('elige una pieza libre y guarda; las bloqueadas no se pueden elegir', async () => {
  const save = setup();
  const rojo = await screen.findByRole('button', { name: 'Casco rojo' });
  await userEvent.click(rojo);
  expect(rojo).toHaveAttribute('aria-pressed', 'true');
  const negro = screen.getByRole('button', { name: /Casco negro · Nivel 6/ });
  expect(negro).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Guardar avatar' }));
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ helmet: 'h-rojo' }));
  expect(await screen.findByText('Avatar guardado.')).toBeInTheDocument();
  expect(screen.getAllByRole('img', { name: /casco rojo/ }).length).toBeGreaterThan(0);
});

test('galería: fases, piezas abiertas primero y mejoras de otras fases', async () => {
  setup();
  const phases = await screen.findByRole('list', { name: 'Fases' });
  const items = within(phases).getAllByRole('listitem');
  expect(items.map((i) => i.textContent)).toEqual(['A pie · Tu fase', 'Utilitario · Nivel 5', 'Fórmula uno · Nivel 12']);
  const visor = screen.getByRole('group', { name: 'Visera' });
  const names = within(visor).getAllByRole('button').map((b) => b.textContent);
  expect(names[0]).toBe('Visera clara');
  const upgrades = screen.getByRole('group', { name: 'Mejoras' });
  expect(within(upgrades).getByRole('button', { name: /Llantas deportivas · Nivel 6 · Para el utilitario/ })).toBeDisabled();
  expect(within(upgrades).getByRole('button', { name: /Halo · Nivel 15 · Para el fórmula uno/ })).toBeDisabled();
});

test('elige chica o chico y color de piel', async () => {
  const save = setup();
  const body = await screen.findByRole('group', { name: 'Chica o chico' });
  expect(within(body).getByRole('button', { name: 'Sin indicar' })).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(within(body).getByRole('button', { name: 'Chica' }));
  await userEvent.click(within(screen.getByRole('group', { name: 'Color de piel' })).getByRole('button', { name: 'Piel morena' }));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar avatar' }));
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ body: 'b-chica', skin: 'k-morena' }));
});
