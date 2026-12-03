import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import CreateTeacherDialog from '../../src/admin/CreateTeacherDialog';

// 'cnavarro' ya existe en el centro (por ejemplo, un alumno).
const freeUsername = vi.fn(async (base: string) => (base === 'cnavarro' ? 'cnavarro2' : base));

test('la sugerencia de usuario del profesor mira todo el centro', async () => {
  const create = vi.fn().mockResolvedValue({ userId: 'u', username: 'cnavarro2', password: 'abcd2345' });
  render(<CreateTeacherDialog freeUsername={freeUsername} create={create} onClose={() => {}} onCreated={() => {}} />);
  await userEvent.type(screen.getByLabelText('Nombre y apellidos'), 'Carmen Navarro');
  await waitFor(() => expect(screen.getByLabelText('Usuario')).toHaveValue('cnavarro2'));
  await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }));
  expect(create).toHaveBeenCalledWith({ role: 'teacher', fullName: 'Carmen Navarro', username: 'cnavarro2', password: undefined });
});
