import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import StudentsTable, { type OverviewRow } from '../../src/teacher/StudentsTable';

const row = (id: string, fullName: string, lesson: number): OverviewRow => ({
  student: { id, fullName, username: id, active: true, lastSeenAt: null }, exam: '—', bestPpm: null, errorRate: null,
  practiceMs: 0, lesson, state: 'not_practising', lastSeen: 'nunca',
});

test('muestra la lección por la que va cada alumno y abre su ficha', async () => {
  const onSelect = vi.fn();
  render(<StudentsTable rows={[row('a', 'Ana Ruiz', 4), row('b', 'Blas Gil', 1)]} onChanged={() => {}} onSelect={onSelect} />);
  expect(screen.getByRole('columnheader', { name: 'Lección' })).toBeInTheDocument();
  const ana = screen.getByRole('row', { name: /Ana Ruiz/ });
  expect(within(ana).getByText('4 / 20')).toBeInTheDocument();
  expect(within(screen.getByRole('row', { name: /Blas Gil/ })).getByText('1 / 20')).toBeInTheDocument();
  expect(within(ana).getByRole('button', { name: 'Abrir lecciones' })).toBeInTheDocument();
  await userEvent.click(within(ana).getByRole('button', { name: 'Ana Ruiz' }));
  expect(onSelect).toHaveBeenCalledWith('a');
});
