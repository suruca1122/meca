import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import AddStudentDialog from '../../src/teacher/AddStudentDialog';

function setup(create = vi.fn().mockResolvedValue({ userId: 'u', username: 'lgarcia2', password: 'abcd2345' })) {
  render(<AddStudentDialog groupId="g1" taken={new Set(['lgarcia'])} create={create} onClose={() => {}} onCreated={() => {}} />);
  return create;
}

test('sugiere un usuario libre y da de alta al alumno', async () => {
  const create = setup();
  await userEvent.type(screen.getByLabelText('Nombre y apellidos'), 'Lucía García');
  expect(screen.getByLabelText('Usuario')).toHaveValue('lgarcia2');
  await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }));
  expect(create).toHaveBeenCalledWith({ role: 'student', fullName: 'Lucía García', username: 'lgarcia2', groupId: 'g1' });
  expect(await screen.findByText('Apúntala ahora: no se volverá a mostrar.')).toBeInTheDocument();
});

test('un usuario repetido muestra el error y deja el diálogo abierto', async () => {
  setup(vi.fn().mockRejectedValue(new Error('Ese usuario ya existe')));
  await userEvent.type(screen.getByLabelText('Nombre y apellidos'), 'Lucía García');
  await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Ese usuario ya existe');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});
