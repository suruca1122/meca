import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import type { JoinedRound } from '../../src/data/competitions';
import CompetitionPage from '../../src/student/CompetitionPage';
import { WithAuth, profile } from './auth-test-utils';

const T0 = Date.parse('2027-02-12T09:00:00Z');
const SERVER = T0 + 180_000; // el reloj local va 3 minutos atrasado
const iso = (t: number) => new Date(t).toISOString();

function joined(extra: Partial<JoinedRound> = {}): JoinedRound {
  return {
    serverNow: iso(Date.now() + 180_000), startsAt: iso(SERVER + 5000), endsAt: iso(SERVER + 65_000), durationS: 60, name: 'Ronda 1', competitionName: 'Liga',
    allowBackspace: false, text: 'asdf jklñ asdf jklñ', keyLog: [], leftWindow: [], submitted: false, position: null, mine: null, ...extra,
  };
}

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(T0); });
afterEach(() => vi.useRealTimers());

function setup(join: () => Promise<JoinedRound>) {
  const joinFn = vi.fn(join);
  const save = vi.fn(async (_id: string, log: [string, number][]) => ({
    submitted: Date.now() + 180_000 >= SERVER + 65_000, netPpm: log.length * 6, accuracy: 1, errors: 0, keystrokes: log.length,
  }));
  render(
    <MemoryRouter initialEntries={['/alumno/competicion/r1']}>
      <WithAuth value={{ session: {} as never, profile: profile('student') }}>
        <Routes><Route path="/alumno/competicion/:roundId" element={<CompetitionPage join={joinFn} save={save} />} /></Routes>
      </WithAuth>
    </MemoryRouter>,
  );
  return { join: joinFn, save };
}

const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

test('sin salida dada espera', async () => {
  setup(async () => joined({ startsAt: null, endsAt: null, text: null }));
  await advance(0);
  expect(screen.getByText('Esperando la salida…')).toBeInTheDocument();
  expect(screen.getByText('Tienes un solo intento.')).toBeInTheDocument();
});

test('la cuenta atrás va con el reloj del servidor y no se puede escribir antes de la salida', async () => {
  const { save } = setup(async () => joined());
  await advance(0);
  expect(screen.getByRole('timer', { name: 'Cuenta atrás' })).toHaveTextContent('5');
  expect(screen.queryByRole('application', { name: 'Zona de escritura' })).not.toBeInTheDocument();
  await advance(5100);
  const area = screen.getByRole('application', { name: 'Zona de escritura' });
  fireEvent.keyDown(area, { key: 'a' });
  fireEvent.keyDown(area, { key: 's' });
  await advance(2000);
  expect(save).toHaveBeenCalled();
  expect(save.mock.calls.at(-1)![1].map(([k]) => k)).toEqual(['a', 's']);
  expect(screen.queryByRole('button', { name: 'Entregar' })).not.toBeInTheDocument();
});

test('al acabar el tiempo entrega y muestra el resultado y el puesto', async () => {
  // Como el servidor: el puesto llega pasado el margen de 30 s tras la hora de fin.
  const { save } = setup(async () => (Date.now() + 180_000 >= SERVER + 95_000 ? joined({ submitted: true, position: 3 }) : joined()));
  await advance(5100);
  fireEvent.keyDown(screen.getByRole('application', { name: 'Zona de escritura' }), { key: 'a' });
  await advance(60_500);
  expect(save).toHaveBeenCalled();
  expect(screen.getByText('Tu resultado')).toBeInTheDocument();
  expect(screen.getByText('Calculando tu puesto…')).toBeInTheDocument();
  await advance(31_000);
  expect(screen.getByText('Has quedado en el puesto 3')).toBeInTheDocument();
});

test('al recargar sigue con lo que llevaba', async () => {
  const { save } = setup(async () => joined({ startsAt: iso(SERVER - 10_000), endsAt: iso(SERVER + 50_000), keyLog: [['a', 1000], ['s', 2000]] }));
  await advance(0);
  fireEvent.keyDown(screen.getByRole('application', { name: 'Zona de escritura' }), { key: 'd' });
  await advance(2000);
  expect(save.mock.calls.at(-1)![1].map(([k]) => k)).toEqual(['a', 's', 'd']);
});

test('al reabrir una ronda ya entregada se ven las cifras guardadas y el puesto', async () => {
  setup(async () => joined({ submitted: true, position: 2, mine: { netPpm: 87, keystrokes: 90, errors: 1, accuracy: 0.989 } }));
  await advance(0);
  expect(screen.getByRole('heading', { name: 'Tu resultado' })).toBeInTheDocument();
  expect(screen.getByText('87')).toBeInTheDocument();
  expect(screen.getByText('90')).toBeInTheDocument();
  expect(screen.getByText('98,9 %')).toBeInTheDocument();
  expect(screen.getByText('Has quedado en el puesto 2')).toBeInTheDocument();
});
