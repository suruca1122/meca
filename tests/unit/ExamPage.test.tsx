import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import type { Exam, StartedExam, SubmitResult } from '../../src/data/exams';
import ExamPage from '../../src/student/ExamPage';
import { WithAuth, profile } from './auth-test-utils';
import { LiveProvider } from '../../src/live/LiveProvider';
import { createLiveSession } from '../../src/live/session';

let live = createLiveSession();

const T0 = Date.parse('2027-02-12T09:00:00Z');
const exam = { id: 'x1', groupId: 'g1', evaluationId: 'e1', title: 'Examen 1', source: 'lesson', timeLimitS: 120,
  opensAt: '2027-02-12T08:00:00Z', closesAt: '2027-02-12T10:00:00Z', weight: 0, allowBackspace: false, showGrade: false } as Exam;
const started = (extra: Partial<StartedExam> = {}): StartedExam => ({
  attemptId: 'a1', text: 'asdf', title: 'Examen 1', allowBackspace: false, keyLog: [], leftWindow: [],
  startedAt: new Date(T0).toISOString(), serverNow: new Date(T0).toISOString(), deadline: new Date(T0 + 120_000).toISOString(), ...extra,
});

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(T0); live = createLiveSession(); });
afterEach(() => vi.useRealTimers());

function setup(opts: { start?: StartedExam; result?: SubmitResult } = {}) {
  const load = vi.fn().mockResolvedValue(exam);
  const start = vi.fn().mockResolvedValue(opts.start ?? started());
  const submit = vi.fn(async (_id: string, _log: unknown, _left: unknown, final: boolean) =>
    (final && opts.result) || ({ submitted: false, gradeVisible: false } as SubmitResult));
  render(
    <MemoryRouter initialEntries={['/alumno/examen/x1']}>
      <WithAuth value={{ session: {} as never, profile: profile('student') }}>
        <LiveProvider session={live} open={() => ({ send: () => {}, onWatchers: () => {}, close: () => {} })}>
          <Routes><Route path="/alumno/examen/:examId" element={<ExamPage load={load} start={start} submit={submit} />} /></Routes>
        </LiveProvider>
      </WithAuth>
    </MemoryRouter>,
  );
  return { load, start, submit };
}

const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(0); });

async function begin() {
  await flush();
  fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
  await flush();
  return screen.getByRole('application', { name: 'Zona de escritura' });
}

test('muestra las normas y empieza al pulsar Empezar', async () => {
  const { start } = setup();
  await flush();
  expect(screen.getByRole('heading', { name: 'Examen 1' })).toBeInTheDocument();
  expect(screen.getByText('Tienes un solo intento.')).toBeInTheDocument();
  expect(screen.getByText('No se puede copiar ni pegar.')).toBeInTheDocument();
  expect(screen.getByText('Si sales de esta ventana, tu profesor/a lo verá.')).toBeInTheDocument();
  expect(screen.getByText(/2 minutos/)).toBeInTheDocument();
  expect(start).not.toHaveBeenCalled();
  await begin();
  expect(start).toHaveBeenCalledWith('x1');
  expect(screen.getByText('Te quedan 2:00')).toBeInTheDocument();
  expect(screen.queryByRole('img', { name: /Teclado/ })).not.toBeInTheDocument();
  expect(screen.queryByText('Nota estimada')).not.toBeInTheDocument();
});

test('guarda cada 15 s sin entregar', async () => {
  const { submit } = setup();
  const area = await begin();
  vi.setSystemTime(T0 + 1000);
  fireEvent.keyDown(area, { key: 'a' });
  await act(async () => { await vi.advanceTimersByTimeAsync(15_000); });
  expect(submit).toHaveBeenCalledTimes(1);
  expect(submit).toHaveBeenCalledWith('a1', [['a', 1000]], [], false);
});

test('al llegar a 0 entrega lo escrito', async () => {
  const { submit } = setup({ result: { submitted: true, gradeVisible: false } });
  const area = await begin();
  vi.setSystemTime(T0 + 2000);
  fireEvent.keyDown(area, { key: 'a' });
  fireEvent.keyDown(area, { key: 's' });
  await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
  expect(submit).toHaveBeenLastCalledWith('a1', [['a', 2000], ['s', 2000]], [], true);
  expect(screen.getByRole('heading', { name: 'Examen entregado' })).toBeInTheDocument();
});

test('apunta las salidas de la ventana', async () => {
  const { submit } = setup();
  await begin();
  vi.setSystemTime(T0 + 5000);
  act(() => { window.dispatchEvent(new Event('blur')); });
  await flush();
  expect(submit).toHaveBeenLastCalledWith('a1', [], [5000], false);
  act(() => { window.dispatchEvent(new Event('focus')); });
  vi.setSystemTime(T0 + 9000);
  act(() => { window.dispatchEvent(new Event('blur')); });
  await flush();
  expect(submit).toHaveBeenLastCalledWith('a1', [], [5000, 9000], false);
});

test('continúa un intento en curso con lo ya escrito', async () => {
  vi.setSystemTime(T0 + 30_000);
  const { submit } = setup({
    start: started({ keyLog: [['a', 1000], ['s', 1500]], leftWindow: [1200], serverNow: new Date(T0 + 30_000).toISOString() }),
  });
  const area = await begin();
  expect(screen.getByText('Te quedan 1:30')).toBeInTheDocument();
  const chars = [...screen.getByTestId('texto').querySelectorAll('span[data-i]')];
  expect(chars[0]).toHaveClass('ok');
  expect(chars[1]).toHaveClass('ok');
  expect(chars[2]).toHaveClass('next');
  vi.setSystemTime(T0 + 31_000);
  fireEvent.keyDown(area, { key: 'd' });
  await act(async () => { await vi.advanceTimersByTimeAsync(15_000); });
  expect(submit).toHaveBeenCalledWith('a1', [['a', 1000], ['s', 1500], ['d', 31000]], [1200], false);
});

test('tras entregar muestra la nota', async () => {
  const { submit } = setup({ result: { submitted: true, gradeVisible: true, keystrokes: 4, errors: 1, ppm: 160, grade: 6.5 } });
  const area = await begin();
  for (const key of ['a', 's', 'd', 'x']) fireEvent.keyDown(area, { key });
  await flush();
  expect(submit).toHaveBeenLastCalledWith('a1', expect.any(Array), [], true);
  expect(screen.getByRole('heading', { name: 'Examen entregado' })).toBeInTheDocument();
  expect(screen.getByText('6,5')).toBeInTheDocument();
  expect(screen.getByText('160')).toBeInTheDocument();
});

test('con la nota oculta, tras entregar no muestra nota', async () => {
  setup({ result: { submitted: true, gradeVisible: false } });
  const area = await begin();
  fireEvent.click(screen.getByRole('button', { name: 'Entregar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sí, entregar' }));
  await flush();
  expect(area).not.toBeInTheDocument();
  expect(screen.getByText('Tu profesor/a te dirá la nota.')).toBeInTheDocument();
  expect(screen.queryByText(/Nota/)).not.toBeInTheDocument();
});

test('informa en vivo del examen, el tiempo que queda y las salidas de la ventana', async () => {
  setup();
  const area = await begin();
  expect(live.snapshot('a').activity).toEqual({ kind: 'exam', title: 'Examen 1', remainingS: 120, leftWindow: 0 });
  fireEvent.keyDown(area, { key: 'a' });
  expect(live.snapshot('a').keystrokes).toBe(1);
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(live.snapshot('a').activity).toMatchObject({ remainingS: 115 });
  act(() => { window.dispatchEvent(new Event('blur')); });
  expect(live.snapshot('a').activity).toMatchObject({ leftWindow: 1 });
});
