import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import GroupSettingsPage from '../../src/teacher/GroupSettingsPage';
import GroupNav from '../../src/teacher/GroupNav';
import { group } from './studentCtx';
import { WithAuth, profile } from './auth-test-utils';

test('guarda la comparación y los coches', async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  render(
    <MemoryRouter initialEntries={['/profesor/grupo/g1/ajustes']}>
      <WithAuth value={{ session: {} as never, profile: profile('teacher') }}>
        <Routes>
          <Route path="/profesor/grupo/:groupId/ajustes" element={
            <GroupSettingsPage load={async () => ({ group, settings: { comparison: 'improvement', showCars: false } })} save={save} />} />
        </Routes>
      </WithAuth>
    </MemoryRouter>,
  );
  expect(await screen.findByLabelText('Ranking de mejora semanal (recomendado)')).toBeChecked();
  await userEvent.click(screen.getByLabelText('Ranking de PPM'));
  await userEvent.click(screen.getByLabelText('Mostrar los coches de los compañeros en la carrera'));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(save).toHaveBeenCalledWith('g1', { comparison: 'ppm', showCars: true });
  expect(await screen.findByText('Ajustes guardados.')).toBeInTheDocument();
});

test('el menú del grupo tiene objetivos y ajustes', () => {
  render(<MemoryRouter><GroupNav groupId="g1" /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Objetivos y premios' })).toHaveAttribute('href', '/profesor/grupo/g1/objetivos');
  expect(screen.getByRole('link', { name: 'Ajustes del grupo' })).toHaveAttribute('href', '/profesor/grupo/g1/ajustes');
});
