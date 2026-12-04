import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import AddStudentDialog from '../../src/teacher/AddStudentDialog';

// El servidor sabe qué usuarios existen en todo el centro: 'lgarcia' ya está cogido.
const freeUsername = vi.fn(async (base: string) => (base === 'lgarcia' ? 'lgarcia2' : base));

function setup(existingNames: string[] = [], create = vi.fn().mockResolvedValue({ userId: 'u', username: 'luciag', password: 'abcd2345' })) {
  render(<AddStudentDialog groupId="g1" existingNames={existingNames} freeUsername={freeUsername} create={create} onClose={() => {}} onCreated={() => {}} />);
  return create;
}

test('sugiere un usuario libre y da de alta al alumno', async () => {
  const create = setup();
  await userEvent.type(screen.getByLabelText('Nombre'), 'Lucía G.');
  await waitFor(() => expect(screen.getByLabelText('Usuario')).toHaveValue('luciag'));
  await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }));
  expect(create).toHaveBeenCalledWith({ role: 'student', fullName: 'Lucía G.', username: 'luciag', groupId: 'g1' });
  expect(await screen.findByText('Apúntala ahora: no se volverá a mostrar.')).toBeInTheDocument();
});

test('un usuario repetido muestra el error y deja el diálogo abierto', async () => {
  setup([], vi.fn().mockRejectedValue(new Error('Ese usuario ya existe')));
  await userEvent.type(screen.getByLabelText('Nombre'), 'Lucía G.');
  await waitFor(() => expect(screen.getByLabelText('Usuario')).toHaveValue('luciag'));
  await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Ese usuario ya existe');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('avisa de la protección de datos y deja seguir si escriben apellidos', async () => {
  const create = setup(['Pablo']);
  expect(screen.getByText(/Por protección de datos, escribe solo el nombre del alumno, sin apellidos/)).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Nombre'), 'Lucía García López');
  expect(screen.getByRole('status')).toHaveTextContent('Parece que has escrito apellidos');
  await waitFor(() => expect(screen.getByLabelText('Usuario')).toHaveValue('lgarcia2'));
  await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }));
  expect(create).toHaveBeenCalled();
});

test('avisa si ya hay un alumno con el mismo nombre', async () => {
  setup(['Lucía']);
  await userEvent.type(screen.getByLabelText('Nombre'), 'Lucía');
  expect(screen.getByRole('status')).toHaveTextContent('Ya hay un alumno «Lucía» en el grupo');
});
