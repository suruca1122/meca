import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import Home from '../../src/auth/Home';
import { WithAuth, profile } from './auth-test-utils';

function app(value: Parameters<typeof WithAuth>[0]['value']) {
  render(
    <MemoryRouter initialEntries={['/']}>
      <WithAuth value={value}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/profesor" element={<p>panel profesor</p>} />
          <Route path="/entrar" element={<p>pantalla de entrada</p>} />
        </Routes>
      </WithAuth>
    </MemoryRouter>,
  );
}

test('lleva a cada uno a su panel', () => {
  app({ session: {} as never, profile: profile('teacher') });
  expect(screen.getByText('panel profesor')).toBeInTheDocument();
});

test('sin sesión, a la entrada', () => {
  app({});
  expect(screen.getByText('pantalla de entrada')).toBeInTheDocument();
});

test('con sesión pero sin perfil, explica qué pasa en vez de volver a la entrada', () => {
  app({ session: {} as never, profile: null });
  expect(screen.getByRole('heading', { name: 'No encontramos tu cuenta' })).toBeInTheDocument();
});
