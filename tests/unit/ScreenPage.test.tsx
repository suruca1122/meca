import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import ScreenPage from '../../src/competition/ScreenPage';
import type { Board, BoardRider } from '../../src/data/competitions';

const rider = (i: number, netPpm: number, status: BoardRider['status'] = 'typing'): BoardRider =>
  ({ key: i, shortName: `Persona ${i}.`, centre: i % 2 ? 'Centro A' : 'Centro B', avatar: null, netPpm, accuracy: 0.97, errors: 2, status });

function board(over: { serverNow: number; startsAt?: number | null; riders?: BoardRider[]; final?: Board['final'] }): Board {
  const iso = (t: number | null | undefined) => (t == null ? null : new Date(t).toISOString());
  return {
    serverNow: new Date(over.serverNow).toISOString(), name: 'Liga de invierno', finished: false, scoring: 'last_round', centres: ['Centro A', 'Centro B'],
    round: { name: 'Ronda 1', number: 1, total: 2, startsAt: iso(over.startsAt), endsAt: iso(over.startsAt == null ? null : over.startsAt + 60_000),
      durationS: 60, riders: over.riders ?? [rider(1, 0, 'absent'), rider(2, 0, 'waiting')] },
    final: over.final ?? null,
  };
}

function show(load: () => Promise<Board | null>) {
  render(
    <MemoryRouter initialEntries={['/pantalla/ABC234']}>
      <Routes><Route path="/pantalla/:code" element={<ScreenPage load={load} />} /></Routes>
    </MemoryRouter>,
  );
}

test('código que no existe', async () => {
  show(vi.fn().mockResolvedValue(null));
  expect(await screen.findByText('Esa pantalla no existe')).toBeInTheDocument();
});

test('antes de la salida', async () => {
  show(vi.fn().mockResolvedValue(board({ serverNow: Date.now() })));
  expect(await screen.findByText('Esperando la salida')).toBeInTheDocument();
  expect(screen.getByText('Ronda 1 de 2')).toBeInTheDocument();
  expect(screen.getByText('2 participantes')).toBeInTheDocument();
});

test('la cuenta atrás sigue el reloj del servidor aunque el local vaya 5 minutos atrasado', async () => {
  const server = Date.now() + 300_000;
  show(vi.fn().mockResolvedValue(board({ serverNow: server, startsAt: server + 5000 })));
  expect(await screen.findByRole('timer', { name: 'Cuenta atrás' })).toHaveTextContent(/^[45]$/);
});

test('con más de 12 participantes: 10 carriles y el resto en lista, sin ids', async () => {
  const now = Date.now();
  const riders = Array.from({ length: 15 }, (_, i) => rider(i + 1, 100 + i * 5));
  show(vi.fn().mockResolvedValue(board({ serverNow: now, startsAt: now - 10_000, riders })));
  expect(await screen.findAllByRole('listitem', { name: /PPM netas$/ })).toHaveLength(10);
  expect(screen.getAllByRole('listitem', { name: /^Puesto \d+: [^,]+$/ })).toHaveLength(5);
  expect(screen.getByRole('listitem', { name: 'Puesto 1: Persona 15., Centro A, 170 PPM netas' })).toBeInTheDocument();
  expect(document.body.innerHTML).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);
});

test('clasificación final con podio', async () => {
  const now = Date.now();
  const final = [1, 2, 3, 4].map((i) => ({ ...rider(i, i * 50, 'done'), round: 1 }));
  show(vi.fn().mockResolvedValue({ ...board({ serverNow: now, startsAt: now - 120_000 }), finished: true, final }));
  expect(await screen.findByRole('heading', { name: 'Clasificación final' })).toBeInTheDocument();
  const podium = screen.getByRole('list', { name: 'Podio' });
  expect(podium).toHaveTextContent('Persona 4.');
  expect(podium).toHaveTextContent('Persona 2.');
  expect(podium).not.toHaveTextContent('Persona 1.');
});
