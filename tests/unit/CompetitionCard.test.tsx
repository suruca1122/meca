import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import type { MyRound, Round } from '../../src/data/competitions';
import CompetitionCard from '../../src/student/CompetitionCard';

const round = { id: 'r1', competitionId: 'k', position: 1, name: 'Ronda 1', durationS: 180, source: 'lesson', lessonNumber: 1, exerciseNumber: 1,
  customTextId: null, allowBackspace: false, startsAt: null, endsAt: null } as Round;

test('avisa de la competición con un enlace para entrar', async () => {
  const load = vi.fn().mockResolvedValue([{ round, competitionName: 'Liga de invierno' }] as MyRound[]);
  render(<MemoryRouter><CompetitionCard load={load} /></MemoryRouter>);
  expect(await screen.findByText('Competición: Liga de invierno · Ronda 1')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/alumno/competicion/r1');
});

test('sin competición no muestra nada', async () => {
  const load = vi.fn().mockResolvedValue([]);
  const { container } = render(<MemoryRouter><CompetitionCard load={load} /></MemoryRouter>);
  await vi.waitFor(() => expect(load).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
});
