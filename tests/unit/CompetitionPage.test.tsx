import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import CompetitionPage, { type CompetitionApi } from '../../src/admin/CompetitionPage';
import type { Competition, Entry, Person, Round } from '../../src/data/competitions';
import { WithAuth, profile } from './auth-test-utils';

const at = (s: number) => new Date(Date.now() + s * 1000).toISOString();
const comp: Competition = { id: 'k', name: 'Liga', screenCode: 'ABC234', scoring: 'last_round', finishedAt: null, createdAt: at(-9999), createdByName: 'Admin' };
const round = (id: string, position: number, startsAt: string | null, endsAt: string | null): Round => ({
  id, competitionId: 'k', position, name: `Ronda ${position}`, durationS: 60, source: 'lesson', lessonNumber: 1, exerciseNumber: 1,
  customTextId: null, allowBackspace: false, startsAt, endsAt,
});
const person = (id: string, fullName: string): Person => ({ studentId: id, fullName, groupName: 'Grupo A', centre: 'Centro A' });
const entry = (roundId: string, p: Person, netPpm: number): Entry => ({ ...p, roundId, joinedAt: at(-100), savedAt: at(-100), keystrokes: 10, errors: 1,
  netPpm, ppm: netPpm + 5, accuracy: 0.98, leftWindow: 0, submittedAt: at(-50), disqualifiedReason: null });
const ana = person('a', 'Ana Ruiz');
const blas = person('b', 'Blas Gil');

function setup(rounds: Round[], role: 'admin' | 'teacher' = 'admin', members: Person[] = [ana, blas]) {
  const api: CompetitionApi = {
    getCompetition: vi.fn().mockResolvedValue(comp),
    listCompetitionGroups: vi.fn().mockResolvedValue([{ groupId: 'g', groupName: 'Grupo A', teacherName: 'Profe', centreLabel: 'Centro A' }]),
    setCompetitionGroups: vi.fn().mockResolvedValue(undefined),
    listCandidates: vi.fn().mockResolvedValue([ana, blas]),
    listMembers: vi.fn().mockResolvedValue(members),
    setMembers: vi.fn().mockResolvedValue(undefined),
    listRounds: vi.fn().mockResolvedValue(rounds),
    listEntries: vi.fn().mockImplementation(async (rid: string) => [entry(rid, ana, 200), entry(rid, blas, 150)]),
    createRound: vi.fn(), updateRound: vi.fn(), deleteRound: vi.fn(),
    startRound: vi.fn(), cancelStart: vi.fn().mockResolvedValue(undefined),
    disqualify: vi.fn().mockResolvedValue(undefined),
    renameCompetition: vi.fn(), setScoring: vi.fn().mockResolvedValue(undefined), finishCompetition: vi.fn().mockResolvedValue(undefined),
    listGroups: vi.fn().mockResolvedValue([{ id: 'g2', name: 'Grupo B', teacherName: 'Profe' }]), listTexts: vi.fn().mockResolvedValue([]),
  };
  render(
    <MemoryRouter initialEntries={[`/${role === 'admin' ? 'admin' : 'profesor'}/competiciones/k`]}>
      <WithAuth value={{ session: {} as never, profile: profile(role) }}>
        <Routes><Route path={`/${role === 'admin' ? 'admin' : 'profesor'}/competiciones/:id`} element={<CompetitionPage api={api} pollMs={60_000} />} /></Routes>
      </WithAuth>
    </MemoryRouter>,
  );
  return api;
}

test('con una ronda en cuenta atrás solo se puede anular esa salida', async () => {
  const api = setup([round('r1', 1, at(-500), at(-440)), round('r2', 2, at(5), at(65)), round('r3', 3, null, null)]);
  const r2 = await screen.findByRole('region', { name: 'Ronda 2' });
  await userEvent.click(within(r2).getByRole('button', { name: 'Anular salida' }));
  expect(api.cancelStart).toHaveBeenCalledWith('r2');
  const r3 = screen.getByRole('region', { name: 'Ronda 3' });
  expect(within(r3).queryByRole('button', { name: 'Dar la salida' })).not.toBeInTheDocument();
  expect(screen.getByText('/pantalla/ABC234', { exact: false })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Terminar competición' })).toBeDisabled();
});

test('descalificar pide el motivo', async () => {
  const api = setup([round('r1', 1, at(-500), at(-440))]);
  const r1 = await screen.findByRole('region', { name: 'Ronda 1' });
  const row = (await within(r1).findByRole('cell', { name: 'Ana Ruiz' })).closest('tr')!;
  await userEvent.click(within(row as HTMLElement).getByRole('button', { name: 'Descalificar' }));
  await userEvent.type(screen.getByLabelText('Motivo'), 'Copia el texto');
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Descalificar' }));
  expect(api.disqualify).toHaveBeenCalledWith('r1', 'a', 'Copia el texto');
});

test('criterio del resultado y terminar la competición', async () => {
  const api = setup([round('r1', 1, at(-500), at(-440))]);
  await userEvent.click(await screen.findByLabelText('La mejor marca de cada estudiante'));
  expect(api.setScoring).toHaveBeenCalledWith('k', 'best');
  await userEvent.click(screen.getByRole('button', { name: 'Terminar competición' }));
  await userEvent.click(screen.getByRole('button', { name: 'Sí, terminar' }));
  expect(api.finishCompetition).toHaveBeenCalledWith('k');
});

test('en una competición del profesorado no hay centro: cada grupo se etiqueta con su nombre', async () => {
  const api = setup([], 'teacher');
  expect(await screen.findByRole('heading', { name: 'Grupos' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '← Competiciones' })).toHaveAttribute('href', '/profesor/competiciones');
  expect(screen.queryByLabelText('Centro')).not.toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText('Añadir grupo'), 'g2');
  expect(screen.getByRole('option', { name: 'Grupo B' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: '+ Añadir grupo' }));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar grupos' }));
  expect(api.setCompetitionGroups).toHaveBeenCalledWith('k', [{ groupId: 'g', centreLabel: 'Grupo A' }, { groupId: 'g2', centreLabel: 'Grupo B' }]);
});

test('repetir una ronda solo apunta a quien sigue inscrito', async () => {
  const api = setup([round('r1', 1, at(-200), at(-100))], 'admin', [ana]);
  await userEvent.click(await screen.findByRole('button', { name: 'Repetir ronda' }));
  expect(api.createRound).toHaveBeenCalledWith('k', expect.objectContaining({ studentIds: ['a'] }));
});

test('en una competición del profesorado las tablas no repiten el grupo como centro', async () => {
  setup([round('r1', 1, at(-200), at(-100))], 'teacher');
  expect(await screen.findAllByRole('columnheader', { name: 'Nombre' })).toHaveLength(2);
  expect(screen.queryByRole('columnheader', { name: 'Centro' })).not.toBeInTheDocument();
});
