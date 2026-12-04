import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { Group } from '../../src/data/groups';
import GroupUnlockDialog from '../../src/teacher/GroupUnlockDialog';

const group = { id: 'g1', level: 'medio', number: 1, name: '1º GM' } as Group;

test('abre hasta el bloque elegido a todo el grupo', async () => {
  const setGroupUnlock = vi.fn().mockResolvedValue(undefined);
  const onDone = vi.fn();
  render(<GroupUnlockDialog group={group} current={1} setGroupUnlock={setGroupUnlock} onClose={() => {}} onDone={onDone} />);
  expect(screen.getByRole('heading', { name: 'Abrir bloques al grupo Medio 1' })).toBeInTheDocument();
  expect(screen.getByText('Ahora el grupo tiene abierto hasta: 1 · Fila guía')).toBeInTheDocument();
  const options = within(screen.getByLabelText('Abrir hasta el bloque')).getAllByRole('option');
  expect(options).toHaveLength(19);
  expect(options[0]).toHaveTextContent('2 · Fila guía completa');
  await userEvent.selectOptions(screen.getByLabelText('Abrir hasta el bloque'), '4');
  await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));
  expect(setGroupUnlock).toHaveBeenCalledWith('g1', 4);
  expect(onDone).toHaveBeenCalled();
});

test('solo ofrece bloques posteriores al abierto', () => {
  render(<GroupUnlockDialog group={group} current={5} setGroupUnlock={vi.fn()} onClose={() => {}} onDone={() => {}} />);
  const options = within(screen.getByLabelText('Abrir hasta el bloque')).getAllByRole('option');
  expect(options[0]).toHaveTextContent(/^6 · /);
  expect(options).toHaveLength(15);
});

test('con los 20 abiertos no hay nada que abrir', () => {
  render(<GroupUnlockDialog group={group} current={20} setGroupUnlock={vi.fn()} onClose={() => {}} onDone={() => {}} />);
  expect(screen.getByText('El grupo ya tiene abiertos todos los bloques.')).toBeInTheDocument();
  expect(screen.queryByLabelText('Abrir hasta el bloque')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Abrir' })).not.toBeInTheDocument();
});

test('si falla, avisa en español y no cierra', async () => {
  const onDone = vi.fn();
  render(<GroupUnlockDialog group={group} current={1} setGroupUnlock={vi.fn().mockRejectedValue(new Error('Failed to fetch'))} onClose={() => {}} onDone={onDone} />);
  await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(onDone).not.toHaveBeenCalled();
});
