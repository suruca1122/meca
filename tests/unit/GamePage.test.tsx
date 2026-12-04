import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import GamePage from '../../src/student/GamePage';
import type { StudentContext } from '../../src/student/context';
import { WithAuth, profile } from './auth-test-utils';
import { studentCtx } from './studentCtx';

function setup(path: string, ctx: StudentContext) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <WithAuth value={{ session: {} as never, profile: profile('student') }}>
        <Routes><Route path="/alumno/juegos/:game" element={<GamePage load={() => Promise.resolve(ctx)} />} /></Routes>
      </WithAuth>
    </MemoryRouter>,
  );
}

test('La oficina sin la lección 8 avisa y no arranca', async () => {
  setup('/alumno/juegos/office', studentCtx());
  expect(await screen.findByText('Se abre con la lección 8')).toBeInTheDocument();
  expect(screen.queryByRole('application')).not.toBeInTheDocument();
});

test('La oficina con la lección 8 abierta se juega', async () => {
  setup('/alumno/juegos/office', studentCtx({ unlockedUpTo: 8 }));
  expect(await screen.findByRole('application', { name: 'Zona de juego' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'La oficina' })).toBeInTheDocument();
});

test('un juego que no existe', async () => {
  setup('/alumno/juegos/tetris', studentCtx());
  expect(await screen.findByText('Este juego no existe.')).toBeInTheDocument();
});
