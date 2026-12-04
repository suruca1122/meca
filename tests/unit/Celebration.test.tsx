import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import Celebration from '../../src/ui/Celebration';

const items = [{ kind: 'trophy' as const, text: '¡Trofeo nuevo: Primera práctica!' }, { kind: 'record' as const, text: '¡Nuevo récord personal: 120 PPM!' }];

beforeEach(() => localStorage.clear());

test('lista los logros, aplaude y se cierra con «Seguir»', async () => {
  const applause = vi.fn();
  const onClose = vi.fn();
  render(<Celebration achievements={items} onClose={onClose} applause={applause} />);
  expect(screen.getByRole('dialog', { name: '¡Enhorabuena!' })).toBeInTheDocument();
  expect(screen.getByText('¡Trofeo nuevo: Primera práctica!')).toBeInTheDocument();
  expect(applause).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByLabelText('Sonido de aplausos'));
  expect(localStorage.getItem('meca.applause')).toBe('0');
  await userEvent.click(screen.getByRole('button', { name: 'Seguir' }));
  expect(onClose).toHaveBeenCalled();
});

test('con el sonido quitado no aplaude', () => {
  localStorage.setItem('meca.applause', '0');
  const applause = vi.fn();
  render(<Celebration achievements={items} onClose={() => {}} applause={applause} />);
  expect(screen.getByLabelText('Sonido de aplausos')).not.toBeChecked();
  expect(applause).not.toHaveBeenCalled();
});

test('al cambiar de fase enseña el vehículo nuevo en grande', () => {
  render(<Celebration achievements={[{ kind: 'phase', text: '¡Ya tienes coche!', level: 5 }]} avatar={null} onClose={() => {}} applause={() => {}} />);
  expect(screen.getByRole('dialog', { name: '¡Ya tienes coche!' })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /^Avatar: utilitario/ })).toBeInTheDocument();
});
