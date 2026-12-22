import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { defaultConfig } from '@shared/grade';
import type { Group } from '../../src/data/groups';
import type { PracticeResult } from '../../src/data/practice';
import type { LiveStatus } from '../../src/live/types';
import LivePage, { type LiveData, type WatchConn } from '../../src/teacher/LivePage';

vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ profile: { id: 't1', role: 'teacher', fullName: 'Carmen', username: 'carmen', theme: 'auto', active: true }, signOut: async () => {} }),
}));

const MIN = 60_000;
const group = { id: 'g1', level: 'medio', number: 1, name: '1º GM', teacherName: 'Carmen', studentCount: 3, createdAt: '2026-09-15T08:00:00Z' } as Group;
const st = (id: string, fullName: string, lastSeenAt: string | null = null) => ({ id, fullName, username: id, active: true, lastSeenAt });
const students = [st('lucia', 'Lucía García'), st('marcos', 'Marcos Ruiz'), st('oscar', 'Óscar Benítez')];
const res = (studentId: string, createdAt: string, ppm: number, extra: Partial<PracticeResult> = {}): PracticeResult => ({
  id: `${studentId}${createdAt}`, studentId, source: 'lesson', lessonNumber: 8, exerciseNumber: 1, title: 'Lección 8 · Teclas', startedAt: createdAt,
  durationMs: 3 * MIN, keystrokes: 300, errors: 6, keyErrors: { ñ: 5, p: 2 }, ppm, accuracy: 0.98, createdAt, ...extra,
});

function status(studentId: string, over: Partial<LiveStatus> = {}): LiveStatus {
  const now = Date.now();
  return {
    studentId, at: now, activity: { kind: 'lesson', lesson: 8, exercise: 3, total: 5 }, progress: 0.4, ppm: 120, accuracy: 0.97,
    errors: 3, keystrokes: 100, lastKeyAt: now - 1000, sessionStartedAt: now - 20 * MIN, activeMs: 12 * MIN, exercisesToday: [], ppmSamples: [], ...over,
  };
}

function setup(results: PracticeResult[] = [], settings?: LiveData['settings']) {
  let emit: (s: LiveStatus) => void = () => {};
  const close = vi.fn();
  const open = vi.fn((): WatchConn => ({ onStatus: (cb) => { emit = cb; }, close }));
  const load = vi.fn(async (): Promise<LiveData> => ({ group, students, config: defaultConfig('medio', 2), results, settings }));
  const view = render(
    <MemoryRouter initialEntries={['/profesor/grupo/g1/en-clase']}>
      <Routes><Route path="/profesor/grupo/:groupId/en-clase" element={<LivePage load={load} open={open} />} /></Routes>
    </MemoryRouter>,
  );
  // Espera a que el efecto haya abierto el canal antes de emitir (con la máquina cargada puede tardar).
  const send = async (s: LiveStatus) => {
    await waitFor(() => expect(open).toHaveBeenCalled());
    act(() => emit(s));
  };
  return { send, open, close, view };
}

const card = (name: string) => screen.getByRole('article', { name });

test('muestra resumen y tarjetas al recibir estados', async () => {
  const { send, open } = setup([res('lucia', new Date(Date.now() - 40 * 86_400_000).toISOString(), 140)]);
  expect(await screen.findByRole('heading', { name: 'En clase ahora' })).toBeInTheDocument();
  expect(open).toHaveBeenCalledWith('g1', 't1');
  await send(status('lucia'));
  await send(status('marcos', { lastKeyAt: Date.now() - 90_000, ppm: 80 }));
  expect(screen.getByText(/EN VIVO · actualizado hace \d+ s/)).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Conectados' })).toHaveTextContent('2 / 3');
  expect(screen.getByRole('group', { name: 'Escribiendo ahora' })).toHaveTextContent('1');
  expect(screen.getByRole('group', { name: 'En minijuego' })).toHaveTextContent('0');
  expect(screen.getByRole('group', { name: 'En pausa' })).toHaveTextContent('1');
  expect(screen.getByRole('group', { name: 'PPM media ahora' })).toHaveTextContent('120');
  const lucia = card('Lucía García');
  expect(lucia).toHaveTextContent('Escribiendo');
  expect(lucia).toHaveTextContent('Lección 8 · Ejercicio 3 de 5');
  expect(within(lucia).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
  expect(lucia).toHaveTextContent('120 PPM');
  expect(lucia).toHaveTextContent('▼'); // muy por debajo de su mejor marca (140)
  expect(card('Marcos Ruiz')).toHaveTextContent('En pausa');
  const oscar = card('Óscar Benítez');
  expect(oscar).toHaveTextContent('Sin conectar');
  expect(oscar).toHaveTextContent('Últ. conexión: nunca');
});

test('ignora estados de alumnos de otros grupos', async () => {
  const { send } = setup();
  await screen.findByRole('heading', { name: 'En clase ahora' });
  await send(status('intruso'));
  expect(screen.getByRole('group', { name: 'Conectados' })).toHaveTextContent('0 / 3');
});

test('filtro necesitan atención', async () => {
  const { send } = setup();
  await screen.findByRole('heading', { name: 'En clase ahora' });
  await send(status('lucia'));
  await send(status('marcos', { lastKeyAt: Date.now() - 4 * MIN - 5000 }));
  expect(screen.getByText('Avisos:').parentElement).toHaveTextContent('Marcos Ruiz: sin escribir desde hace 4 minutos');
  await userEvent.click(screen.getByRole('button', { name: 'Necesitan atención' }));
  expect(screen.getAllByRole('article').map((a) => a.getAttribute('aria-label'))).toEqual(['Marcos Ruiz']);
  await userEvent.click(screen.getByRole('button', { name: 'Sin conectar' }));
  expect(screen.getAllByRole('article').map((a) => a.getAttribute('aria-label'))).toEqual(['Óscar Benítez']);
  await userEvent.click(screen.getByRole('button', { name: 'Todos' }));
  expect(screen.getAllByRole('article')).toHaveLength(3);
});

test('reconstruye la sesión con las prácticas de hoy', async () => {
  const today = (minAgo: number) => new Date(Date.now() - minAgo * MIN).toISOString();
  setup([res('lucia', today(30), 110), res('lucia', today(10), 125, { exerciseNumber: 2 }), res('lucia', new Date(Date.now() - 3 * 86_400_000).toISOString(), 90)]);
  await screen.findByRole('heading', { name: 'En clase ahora' });
  expect(card('Lucía García')).toHaveTextContent('2 ejercicios hoy');
  await userEvent.click(within(card('Lucía García')).getByRole('button', { name: 'Ver sesión' }));
  const sheet = screen.getByRole('dialog', { name: 'Sesión de Lucía García' });
  const list = within(sheet).getByRole('list', { name: 'Ejercicios de hoy' });
  expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  expect(within(sheet).getByRole('img', { name: /Teclas que más falla: Ñ \(10\), P \(4\)/ })).toBeInTheDocument();
});

test('al pulsar una tarjeta abre la ficha de la sesión', async () => {
  const { send } = setup([res('lucia', new Date(Date.now() - 40 * 86_400_000).toISOString(), 130)]);
  await screen.findByRole('heading', { name: 'En clase ahora' });
  const now = Date.now();
  await send(status('lucia', {
    ppmSamples: [{ at: now - 3 * MIN, ppm: 100 }, { at: now - 2 * MIN, ppm: 112 }, { at: now - MIN, ppm: 120 }],
    exercisesToday: [{ title: 'Lección 8 · ej. 2', ppm: 118, errors: 4, passed: true, lesson: 8, exercise: 2, at: now - 5 * MIN }],
  }));
  await userEvent.click(within(card('Lucía García')).getByRole('button', { name: 'Ver sesión' }));
  const sheet = screen.getByRole('dialog', { name: 'Sesión de Lucía García' });
  expect(sheet).toHaveTextContent('Tiempo de sesión');
  expect(sheet).toHaveTextContent('20 min');
  expect(sheet).toHaveTextContent('Escribiendo de verdad');
  expect(sheet).toHaveTextContent('12 min');
  expect(within(sheet).getByRole('img', { name: /PPM en esta sesión: 3 minutos, de 100 a 120; su mejor marca, 130/ })).toBeInTheDocument();
  expect(within(within(sheet).getByRole('list', { name: 'Ejercicios de hoy' })).getByText(/Lección 8 · ej. 2/)).toBeInTheDocument();
  expect(within(sheet).getByRole('link', { name: 'Ver ficha completa →' })).toHaveAttribute('href', '/profesor/alumno/lucia');
});

test('al salir deja de mirar', async () => {
  const { close, view } = setup();
  await screen.findByRole('heading', { name: 'En clase ahora' });
  view.unmount();
  expect(close).toHaveBeenCalled();
});

test('refrescar las prácticas de hoy no vuelve a abrir el canal', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    let emit: (s: LiveStatus) => void = () => {};
    const open = vi.fn((): WatchConn => ({ onStatus: (cb) => { emit = cb; }, close: () => {} }));
    const refreshSaved = vi.fn(async () => [res('lucia', new Date().toISOString(), 99)]);
    render(
      <MemoryRouter initialEntries={['/profesor/grupo/g1/en-clase']}>
        <Routes><Route path="/profesor/grupo/:groupId/en-clase" element={<LivePage load={async () => ({ group, students, config: defaultConfig('medio', 2), results: [] })} open={open} refreshSaved={refreshSaved} />} /></Routes>
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { name: 'En clase ahora' });
    await act(async () => { await vi.advanceTimersByTimeAsync(61_000); });
    expect(refreshSaved).toHaveBeenCalled();
    expect(card('Lucía García')).toHaveTextContent('1 ejercicio hoy');
    expect(open).toHaveBeenCalledTimes(1);
    act(() => emit(status('lucia')));
    expect(card('Lucía García')).toHaveTextContent('Escribiendo');
  } finally {
    vi.useRealTimers();
  }
});

test('aviso en rojo si escribe muy rápido y con muchos errores; la mejor marca ignora las que no cuentan', async () => {
  const old = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const { send } = setup([res('lucia', old, 100), res('lucia', old, 743, { accuracy: 0.1, id: 'mash' })]);
  await screen.findByRole('heading', { name: 'En clase ahora' });
  await send(status('lucia', { activity: { kind: 'text', title: 'Carta' }, ppm: 650, accuracy: 0.15, keystrokes: 400 }));
  const item = within(card('Lucía García')).getByText(/escribe muy rápido y con muchos errores/);
  expect(item).toHaveClass('error', 'alert-bad');
  await userEvent.click(screen.getByRole('button', { name: 'Necesitan atención' }));
  expect(screen.getAllByRole('article').map((a) => a.getAttribute('aria-label'))).toEqual(['Lucía García']);
});

test('la precisión mínima del grupo cambia el aviso de precisión', async () => {
  const { send } = setup([], { comparison: 'improvement', showCars: false, minAccuracy: 0.8, lessonMinPpm: 0 });
  await screen.findByRole('heading', { name: 'En clase ahora' });
  await send(status('lucia', { accuracy: 0.85 }));
  expect(card('Lucía García')).not.toHaveTextContent('precisión por debajo');
  await send(status('lucia', { accuracy: 0.75 }));
  expect(card('Lucía García')).toHaveTextContent('precisión por debajo del 80 % para pasar de lección');
});
