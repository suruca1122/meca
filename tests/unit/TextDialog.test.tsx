import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import TextDialog from '../../src/teacher/TextDialog';

function setup(save = vi.fn().mockResolvedValue({})) {
  render(<TextDialog save={save} onClose={() => {}} onSaved={() => {}} />);
  return save;
}

test('avisa y no deja guardar con caracteres no escribibles', async () => {
  setup();
  await userEvent.type(screen.getByLabelText('Título'), 'Precios');
  await userEvent.type(screen.getByLabelText('Texto'), 'Cuesta 5 £ ✓');
  expect(screen.getByRole('alert')).toHaveTextContent('Estos caracteres no se pueden escribir con un teclado español: £ ✓. Cámbialos antes de guardar.');
  expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
});

test('guarda el texto normalizado con sus opciones', async () => {
  const save = setup();
  await userEvent.type(screen.getByLabelText('Título'), 'Carta');
  await userEvent.type(screen.getByLabelText('Texto'), '“Hola” mundo… ');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(save).toHaveBeenCalledWith({ title: 'Carta', body: '"Hola" mundo...', forPractice: true, forExam: false, shared: false });
});

test('hay que marcar al menos un uso', async () => {
  setup();
  await userEvent.type(screen.getByLabelText('Título'), 'Carta');
  await userEvent.type(screen.getByLabelText('Texto'), 'Hola');
  await userEvent.click(screen.getByLabelText('Para practicar'));
  expect(screen.getByText('Marca al menos un uso')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
});
