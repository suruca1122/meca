import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { defaultConfig } from '@shared/grade';
import type { StudentContext } from '../../src/student/context';
import AvatarPage from '../../src/student/AvatarPage';
import { WithAuth, profile } from './auth-test-utils';

const ctx: StudentContext = {
  group: null, gradeConfig: defaultConfig('medio', 1), results: [], unlockedUpTo: 1, texts: [], exams: [],
  settings: { comparison: 'improvement', showCars: false, minAccuracy: 0.9 }, goals: [], avatar: null, evaluationName: null,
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
  expect(screen.getAllByRole('img', { name: /Avatar: casco rojo/ }).length).toBeGreaterThan(0);
});
