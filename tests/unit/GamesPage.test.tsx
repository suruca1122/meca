import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import GamesPage from '../../src/student/GamesPage';
import type { StudentContext } from '../../src/student/context';
import { WithAuth, profile } from './auth-test-utils';
import { gr } from './games/fixtures';
import { studentCtx } from './studentCtx';

function setup(ctx: StudentContext) {
  render(
    <MemoryRouter>
      <WithAuth value={{ session: {} as never, profile: profile('student') }}><GamesPage load={() => Promise.resolve(ctx)} /></WithAuth>
    </MemoryRouter>,
  );
}

const board = [
  { game: 'rain' as const, studentId: 'a', shortName: 'Ana R.', isMe: false, best: 140 },
  { game: 'rain' as const, studentId: 'me', shortName: 'Lucía G.', isMe: true, best: 90 },
];

test('cinco juegos con récord propio y top del grupo', async () => {
  setup(studentCtx({ games: [gr('rain', '2026-12-01T10:00:00Z', { score: 90 })], gameBoard: board }));
  expect(await screen.findAllByRole('article')).toHaveLength(5);
  const rain = screen.getByRole('article', { name: 'Lluvia de palabras' });
  expect(within(rain).getByText('Tu récord: 90')).toBeInTheDocument();
  expect(within(rain).getByText('Ana R.')).toBeInTheDocument();
  expect(within(rain).getByText('Lucía G. (tú)')).toBeInTheDocument();
  expect(within(rain).getByRole('link', { name: 'Jugar a Lluvia de palabras' })).toHaveAttribute('href', '/alumno/juegos/rain');
  expect(within(screen.getByRole('article', { name: 'Letra a letra' })).getByText('Aún no has jugado')).toBeInTheDocument();
});

test('sin comparación no hay top; sin la lección 8, La oficina está cerrada', async () => {
  setup(studentCtx({ settings: { comparison: 'none', showCars: false, minAccuracy: 0.9, lessonMinPpm: 0 }, gameBoard: board }));
  const rain = await screen.findByRole('article', { name: 'Lluvia de palabras' });
  expect(within(rain).queryByText('Ana R.')).not.toBeInTheDocument();
  const office = screen.getByRole('article', { name: 'La oficina' });
  expect(within(office).getByText('Se abre con la lección 8')).toBeInTheDocument();
  expect(within(office).queryByRole('link')).not.toBeInTheDocument();
});

test('con la lección 8 abierta se puede jugar a La oficina', async () => {
  setup(studentCtx({ unlockedUpTo: 8 }));
  const office = await screen.findByRole('article', { name: 'La oficina' });
  expect(within(office).getByRole('link', { name: 'Jugar a La oficina' })).toBeInTheDocument();
});
