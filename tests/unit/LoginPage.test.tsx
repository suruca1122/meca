import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import LoginPage from '../../src/auth/LoginPage';
import { WithAuth } from './auth-test-utils';

function renderLogin(signIn = vi.fn().mockResolvedValue(undefined)) {
  render(
    <MemoryRouter>
      <WithAuth value={{ signIn }}>
        <LoginPage />
      </WithAuth>
    </MemoryRouter>,
  );
  return signIn;
}

test('envía usuario y clave tal cual a signIn', async () => {
  const signIn = renderLogin();
  await userEvent.type(screen.getByLabelText('Usuario'), ' LGarcia ');
  await userEvent.type(screen.getByLabelText('Clave'), 'clave');
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(signIn).toHaveBeenCalledWith(' LGarcia ', 'clave');
});

test('muestra el error en español', async () => {
  renderLogin(vi.fn().mockRejectedValue({ message: 'Invalid login credentials' }));
  await userEvent.type(screen.getByLabelText('Usuario'), 'lgarcia');
  await userEvent.type(screen.getByLabelText('Clave'), 'mala');
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Usuario o clave incorrectos');
});

test('muestra la marca', () => {
  renderLogin();
  expect(screen.getByText('Meca-Rey')).toBeInTheDocument();
  expect(screen.getByText('IES Rey Don García · Departamento de Administración')).toBeInTheDocument();
});
