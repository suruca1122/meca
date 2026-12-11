import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import RoundDialog from '../../src/admin/RoundDialog';
import type { Entry, Person, Round } from '../../src/data/competitions';
import { LESSONS } from '../../src/practice/lessons';

const person = (id: string, fullName: string): Person => ({ studentId: id, fullName, groupName: 'G', centre: 'C' });
const members = [person('a', 'Ana'), person('b', 'Blas'), person('c', 'Celia')];
const round = { id: 'r1', competitionId: 'k', position: 1, name: 'Ronda 1', durationS: 180, source: 'lesson', lessonNumber: 1, exerciseNumber: 1,
  customTextId: null, allowBackspace: false, startsAt: '2027-01-01T10:00:00Z', endsAt: '2027-01-01T10:03:00Z' } as Round;
const entry = (p: Person, netPpm: number): Entry => ({ ...p, roundId: 'r1', joinedAt: 'x', savedAt: 'x', keystrokes: 1, errors: 0, netPpm, ppm: netPpm,
  accuracy: 1, leftWindow: 0, submittedAt: 'x', disqualifiedReason: null });

function setup(opts: { members?: Person[]; history?: { round: Round; entries: Entry[] }[] } = {}) {
  const save = vi.fn().mockResolvedValue(undefined);
  render(<RoundDialog members={opts.members ?? members} history={opts.history ?? []} texts={[]} nextPosition={(opts.history?.length ?? 0) + 1}
    save={save} onClose={() => {}} onSaved={() => {}} />);
  return save;
}

const checked = () => screen.getAllByRole('checkbox', { name: /^(Ana|Blas|Celia)$/ }).filter((c) => (c as HTMLInputElement).checked)
  .map((c) => c.getAttribute('aria-label'));

test('crea la ronda con todos los inscritos y 3 minutos por defecto', async () => {
  const save = setup();
  expect(screen.getByLabelText('Nombre')).toHaveValue('Ronda 1');
  expect(screen.getByText('3 participantes (de 2 a 50)')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(save).toHaveBeenCalledWith({
    name: 'Ronda 1', durationS: 180, source: 'lesson', lessonNumber: 1, exerciseNumber: 1, customTextId: undefined,
    body: LESSONS[0].exercises[0].text, allowBackspace: false, studentIds: ['a', 'b', 'c'],
  });
});

test('los N primeros de una ronda anterior', async () => {
  setup({ history: [{ round, entries: [entry(members[0], 120), entry(members[1], 200), entry(members[2], 90)] }] });
  expect(screen.getByLabelText('Nombre')).toHaveValue('Ronda 2');
  await userEvent.clear(screen.getByLabelText('Cuántos'));
  await userEvent.type(screen.getByLabelText('Cuántos'), '2');
  await userEvent.click(screen.getByRole('button', { name: 'Los primeros' }));
  expect(checked()).toEqual(['Ana', 'Blas']);
  expect(screen.getByText('2 participantes (de 2 a 50)')).toBeInTheDocument();
});

test('los que no han corrido todavía', async () => {
  setup({ history: [{ round, entries: [entry(members[0], 120)] }] });
  await userEvent.click(screen.getByRole('button', { name: 'Los que no han corrido todavía' }));
  expect(checked()).toEqual(['Blas', 'Celia']);
});

test('más de 50 no deja guardar y propone repartirlos', async () => {
  setup({ members: Array.from({ length: 51 }, (_, i) => person(`s${i}`, `Persona ${i}`)) });
  expect(screen.getByText('0 participantes (de 2 a 50)')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Todos los inscritos' }));
  expect(screen.getByText(/Reparte a la gente en varias rondas/)).toBeInTheDocument();
  expect(screen.getByText('51 participantes (de 2 a 50)')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
});
