import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import RequireRole from '../../src/auth/RequireRole';
import { WithAuth, profile } from './auth-test-utils';

function app(value: Parameters<typeof WithAuth>[0]['value']) {
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <WithAuth value={value}>
        <Routes>
          <Route path="/admin" element={<RequireRole roles={['admin']}><p>zona admin</p></RequireRole>} />
          <Route path="/alumno" element={<p>inicio alumno</p>} />
          <Route path="/entrar" element={<p>pantalla de entrada</p>} />
        </Routes>
      </WithAuth>
    </MemoryRouter>,
  );
}

test('un alumno que entra en /admin acaba en /alumno', () => {
  app({ session: {} as never, profile: profile('student') });
  expect(screen.getByText('inicio alumno')).toBeInTheDocument();
});

test('sin sesión se va a la entrada', () => {
  app({});
  expect(screen.getByText('pantalla de entrada')).toBeInTheDocument();
});

test('el admin ve su zona', () => {
  app({ session: {} as never, profile: profile('admin') });
  expect(screen.getByText('zona admin')).toBeInTheDocument();
});

test('una cuenta de baja ve un aviso claro en vez de un panel vacío', () => {
  app({ session: {} as never, profile: profile('admin', { active: false }) });
  expect(screen.getByRole('heading', { name: 'Tu cuenta está de baja' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Salir' })).toBeInTheDocument();
  expect(screen.queryByText('zona admin')).not.toBeInTheDocument();
});

test('una sesión sin perfil ve un aviso en vez de volver a la entrada sin explicación', () => {
  app({ session: {} as never, profile: null });
  expect(screen.getByRole('heading', { name: 'No encontramos tu cuenta' })).toBeInTheDocument();
});
