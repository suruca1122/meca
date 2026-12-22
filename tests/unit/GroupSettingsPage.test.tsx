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
            <GroupSettingsPage load={async () => ({ group, settings: { comparison: 'improvement', showCars: false, minAccuracy: 0.9, lessonMinPpm: null }, gradeFive: 80 })} save={save} />} />
        </Routes>
      </WithAuth>
    </MemoryRouter>,
  );
  expect(await screen.findByLabelText('Ranking de mejora semanal (recomendado)')).toBeChecked();
  await userEvent.click(screen.getByLabelText('Ranking de PPM'));
  await userEvent.click(screen.getByLabelText('Mostrar los coches del resto de la clase en la carrera'));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(save).toHaveBeenCalledWith('g1', { comparison: 'ppm', showCars: true, minAccuracy: 0.9, lessonMinPpm: null });
  expect(await screen.findByText('Ajustes guardados.')).toBeInTheDocument();
});

function renderPage(save = vi.fn().mockResolvedValue(undefined)) {
  render(
    <MemoryRouter initialEntries={['/profesor/grupo/g1/ajustes']}>
      <WithAuth value={{ session: {} as never, profile: profile('teacher') }}>
        <Routes>
          <Route path="/profesor/grupo/:groupId/ajustes" element={
            <GroupSettingsPage load={async () => ({ group, settings: { comparison: 'improvement', showCars: false, minAccuracy: 0.9, lessonMinPpm: null }, gradeFive: 80 })} save={save} />} />
        </Routes>
      </WithAuth>
    </MemoryRouter>,
  );
  return save;
}

test('precisión mínima: 90 % por defecto, se cambia y avisa de que subirla quita trofeos', async () => {
  const save = renderPage();
  const input = await screen.findByLabelText('Precisión mínima (%)');
  expect(input).toHaveValue(90);
  expect(screen.getByText(/Subir el mínimo puede quitar trofeos y récords ya conseguidos/)).toBeInTheDocument();
  await userEvent.clear(input);
  await userEvent.type(input, '85');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(save).toHaveBeenCalledWith('g1', { comparison: 'improvement', showCars: false, minAccuracy: 0.85, lessonMinPpm: null });
});

test('precisión mínima fuera de 80–98: no guarda', async () => {
  const save = renderPage();
  const input = await screen.findByLabelText('Precisión mínima (%)');
  await userEvent.clear(input);
  await userEvent.type(input, '70');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(screen.getByRole('alert')).toHaveTextContent('La precisión mínima tiene que estar entre el 80 % y el 98 %.');
  expect(save).not.toHaveBeenCalled();
});

test('el menú del grupo tiene objetivos y ajustes', () => {
  render(<MemoryRouter><GroupNav groupId="g1" /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Objetivos y premios' })).toHaveAttribute('href', '/profesor/grupo/g1/objetivos');
  expect(screen.getByRole('link', { name: 'Ajustes del grupo' })).toHaveAttribute('href', '/profesor/grupo/g1/ajustes');
});

test('velocidad mínima: por defecto la del 5, o un número fijo, o sin mínimo', async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  renderPage(save);
  const five = await screen.findByLabelText('La del 5 de la evaluación (80 PPM)');
  expect(five).toBeChecked();
  await userEvent.click(screen.getByLabelText('Un número fijo'));
  const n = screen.getByLabelText('PPM mínimas');
  await userEvent.clear(n);
  await userEvent.type(n, '60');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(save).toHaveBeenLastCalledWith('g1', expect.objectContaining({ lessonMinPpm: 60 }));
  await userEvent.click(screen.getByLabelText('Sin mínimo'));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(save).toHaveBeenLastCalledWith('g1', expect.objectContaining({ lessonMinPpm: 0 }));
  await userEvent.click(five);
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(save).toHaveBeenLastCalledWith('g1', expect.objectContaining({ lessonMinPpm: null }));
});

test('un número fijo fuera de 10–400 no se guarda', async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  renderPage(save);
  await userEvent.click(await screen.findByLabelText('Un número fijo'));
  const n = screen.getByLabelText('PPM mínimas');
  await userEvent.clear(n);
  await userEvent.type(n, '5');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('La velocidad mínima tiene que estar entre 10 y 400 PPM.');
  expect(save).not.toHaveBeenCalled();
});
