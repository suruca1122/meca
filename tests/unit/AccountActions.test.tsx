import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import AccountActions from '../../src/admin/AccountActions';

const person = { id: 'lucia', fullName: 'Lucía García López', username: 'lucia', active: true, lastSeenAt: null };

test('cambiar nombre: recuerda la protección de datos y guarda el nombre nuevo', async () => {
  const rename = vi.fn().mockResolvedValue(undefined);
  const onChanged = vi.fn();
  render(<AccountActions person={person} onChanged={onChanged} rename={rename} />);
  await userEvent.click(screen.getByRole('button', { name: 'Cambiar nombre' }));
  const dialog = screen.getByRole('dialog', { name: 'Cambiar nombre' });
  expect(dialog).toHaveTextContent('Por protección de datos, escribe solo el nombre, sin apellidos');
  expect(dialog).toHaveTextContent('El usuario para entrar (lucia) no cambia.');
  const input = screen.getByLabelText('Nombre');
  expect(input).toHaveValue('Lucía García López');
  await userEvent.clear(input);
  await userEvent.type(input, 'Lucía G.');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(rename).toHaveBeenCalledWith('lucia', 'Lucía G.');
  expect(onChanged).toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('para profesores no muestra el aviso de alumnos', async () => {
  render(<AccountActions person={{ ...person, fullName: 'Carmen Navarro' }} onChanged={() => {}} rename={vi.fn()} kind="teacher" />);
  await userEvent.click(screen.getByRole('button', { name: 'Cambiar nombre' }));
  expect(screen.getByRole('dialog')).not.toHaveTextContent('Por protección de datos');
});
