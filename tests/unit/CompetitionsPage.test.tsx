import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import CompetitionsPage from '../../src/admin/CompetitionsPage';
import type { Competition } from '../../src/data/competitions';
import { WithAuth, profile } from './auth-test-utils';

const comp = (id: string, name: string, finishedAt: string | null = null): Competition =>
  ({ id, name, screenCode: 'ABC234', scoring: 'last_round', finishedAt, createdAt: '2026-12-01T10:00:00Z' });

test('lista las competiciones y crea una nueva', async () => {
  const list = vi.fn().mockResolvedValue([comp('c1', 'Liga de otoño', '2026-12-02T10:00:00Z'), comp('c2', 'Copa')]);
  const create = vi.fn().mockResolvedValue(comp('c3', 'Liga de invierno'));
  render(
    <MemoryRouter initialEntries={['/admin/competiciones']}>
      <WithAuth value={{ session: {} as never, profile: profile('admin') }}>
        <Routes>
          <Route path="/admin/competiciones" element={<CompetitionsPage list={list} create={create} />} />
          <Route path="/admin/competiciones/:id" element={<p>Página de la competición</p>} />
        </Routes>
      </WithAuth>
    </MemoryRouter>,
  );
  expect(await screen.findByRole('link', { name: 'Liga de otoño' })).toHaveAttribute('href', '/admin/competiciones/c1');
  expect(screen.getByText('Terminada')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: '+ Nueva competición' }));
  await userEvent.type(screen.getByLabelText('Nombre'), 'Liga de invierno');
  await userEvent.click(screen.getByRole('button', { name: 'Crear' }));
  expect(create).toHaveBeenCalledWith('Liga de invierno');
  expect(await screen.findByText('Página de la competición')).toBeInTheDocument();
});
