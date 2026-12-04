import { act, render, screen } from '@testing-library/react';
import { vi } from 'vitest';

// Perfil que devolverá la base de datos en cada consulta.
let fail = false;
const rpc = vi.fn(async () => ({ data: null, error: null }));
const row = { id: 'u1', role: 'student', username: 'alux', full_name: 'Alumno X', theme: 'auto', active: true };

vi.mock('../../src/lib/supabase', () => {
  const query = { select: () => query, eq: () => query, maybeSingle: async () => (fail ? { data: null, error: { message: 'Failed to fetch' } } : { data: { ...row }, error: null }) };
  return {
    supabase: {
      from: () => query,
      rpc: (...a: unknown[]) => rpc(...(a as [])),
      auth: {
        getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      },
    },
  };
});

const { AuthProvider, useAuth } = await import('../../src/auth/AuthProvider');

function Estado() {
  const { profile } = useAuth();
  return <p>{profile ? (profile.active ? 'activa' : 'de baja') : 'sin perfil'}</p>;
}

test('al volver a la ventana se vuelve a leer el perfil, para notar una baja sin esperar', async () => {
  render(<AuthProvider><Estado /></AuthProvider>);
  expect(await screen.findByText('activa')).toBeInTheDocument();
  row.active = false;
  await act(async () => {}); // termina los efectos (el escuchador de la ventana) antes de lanzar el evento
  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(await screen.findByText('de baja')).toBeInTheDocument();
});

test('un fallo de red al volver a leer el perfil no hace creer que la cuenta no existe', async () => {
  row.active = true;
  render(<AuthProvider><Estado /></AuthProvider>);
  expect(await screen.findByText('activa')).toBeInTheDocument();
  fail = true;
  await act(async () => {}); // termina los efectos (el escuchador de la ventana) antes de lanzar el evento
  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(screen.getByText('activa')).toBeInTheDocument();
  fail = false;
});

test('apunta la última conexión al tener sesión y cada 5 minutos', async () => {
  fail = false;
  row.active = true;
  vi.useFakeTimers({ shouldAdvanceTime: true });
  rpc.mockClear();
  render(<AuthProvider><Estado /></AuthProvider>);
  expect(await screen.findByText('activa')).toBeInTheDocument();
  expect(rpc).toHaveBeenCalledWith('touch_last_seen');
  rpc.mockClear();
  await act(async () => { await vi.advanceTimersByTimeAsync(5 * 60_000); });
  expect(rpc).toHaveBeenCalledWith('touch_last_seen');
  vi.useRealTimers();
});
