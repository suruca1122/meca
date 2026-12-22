import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { defaultConfig } from '@shared/grade';
import { LESSONS } from '../../src/practice/lessons';
import PracticePage from '../../src/student/PracticePage';
import type { StudentContext } from '../../src/student/context';
import { WithAuth, profile } from './auth-test-utils';
import { LiveProvider } from '../../src/live/LiveProvider';
import { createLiveSession } from '../../src/live/session';

let live = createLiveSession();
beforeEach(() => { live = createLiveSession(); });

const ctx: StudentContext = { group: null, gradeConfig: defaultConfig('medio', 1), results: [], unlockedUpTo: 1, texts: [], exams: [],
  settings: { comparison: 'improvement', showCars: false, minAccuracy: 0.9, lessonMinPpm: 0 }, goals: [], avatar: null, evaluationName: null, period: { from: null, to: null }, board: [], games: [], gameBoard: [] };

function setup(path: string, save = vi.fn().mockResolvedValue('saved')) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <WithAuth value={{ session: {} as never, profile: profile('student') }}>
        <LiveProvider session={live} open={() => ({ send: () => {}, onWatchers: () => {}, close: () => {} })}>
          <Routes>
            <Route path="/alumno" element={<p>Inicio del alumno</p>} />
            <Route path="/alumno/leccion/:lesson/:exercise" element={<PracticePage mode="lesson" loadContext={async () => ctx} save={save} />} />
          </Routes>
        </LiveProvider>
      </WithAuth>
    </MemoryRouter>,
  );
  return save;
}

async function typeAll(text: string) {
  const area = await screen.findByRole('application', { name: 'Zona de escritura' });
  for (const c of text) fireEvent.keyDown(area, { key: c === '\n' ? 'Enter' : c });
}

test('terminar un ejercicio guarda la práctica con su lección y ejercicio', async () => {
  const save = setup('/alumno/leccion/1/1');
  const text = LESSONS[0].exercises[0].text;
  await typeAll(text);
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(save.mock.calls[0][0]).toMatchObject({ source: 'lesson', lessonNumber: 1, exerciseNumber: 1, keystrokes: text.length, errors: 0, title: 'Lección 1 · Dedos en su sitio' });
  expect(await screen.findByRole('heading', { name: 'Resultado' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Siguiente ejercicio' })).toHaveAttribute('href', '/alumno/leccion/1/2');
});

test('sin conexión avisa de que se enviará después', async () => {
  setup('/alumno/leccion/1/1', vi.fn().mockResolvedValue('pending'));
  await typeAll(LESSONS[0].exercises[0].text);
  expect(await screen.findByText('Sin conexión: tu resultado se enviará en cuanto vuelva.')).toBeInTheDocument();
});

test('una lección cerrada no deja practicar', async () => {
  setup('/alumno/leccion/3/1');
  expect(await screen.findByText('Esta lección aún está cerrada.')).toBeInTheDocument();
  expect(screen.queryByRole('application')).not.toBeInTheDocument();
});

test('si el servidor rechaza el resultado, el alumno lo ve igualmente con un aviso', async () => {
  setup('/alumno/leccion/1/1', vi.fn().mockRejectedValue(new Error('boom')));
  await typeAll(LESSONS[0].exercises[0].text);
  expect(await screen.findByRole('heading', { name: 'Resultado' })).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('No se ha podido guardar este resultado.');
  expect(screen.getByRole('button', { name: 'Repetir' })).toBeInTheDocument();
});

test('informa en vivo de la lección, las teclas y el ejercicio terminado', async () => {
  setup('/alumno/leccion/1/1');
  const text = LESSONS[0].exercises[0].text;
  await screen.findByRole('application', { name: 'Zona de escritura' });
  expect(live.snapshot('a').activity).toEqual({ kind: 'lesson', lesson: 1, exercise: 1, total: LESSONS[0].exercises.length });
  await typeAll(text.slice(0, 3));
  expect(live.snapshot('a')).toMatchObject({ keystrokes: 3, errors: 0 });
  expect(live.snapshot('a').lastKeyAt).not.toBeNull();
  await typeAll(text.slice(3));
  await waitFor(() => expect(live.snapshot('a').exercisesToday).toHaveLength(1));
  expect(live.snapshot('a').exercisesToday[0]).toMatchObject({ title: 'Lección 1 · Dedos en su sitio', errors: 0, passed: true, lesson: 1, exercise: 1 });
});

test('celebra lo conseguido al terminar: la primera práctica da trofeos', async () => {
  setup('/alumno/leccion/1/1');
  await typeAll(LESSONS[0].exercises[0].text);
  const dialog = await screen.findByRole('dialog', { name: '¡Enhorabuena!' });
  expect(dialog).toHaveTextContent('¡Trofeo nuevo: Sin fallos!');
  expect(dialog).toHaveTextContent('¡Trofeo nuevo: Primera práctica!');
  fireEvent.click(screen.getByRole('button', { name: 'Seguir' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Resultado' })).toBeInTheDocument();
});

test('«Reiniciar» vuelve a empezar el ejercicio sin guardar nada', async () => {
  const save = setup('/alumno/leccion/1/1');
  await typeAll('asd');
  expect(screen.getByText(/% del texto/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reiniciar' }));
  expect(await screen.findByText('Empieza a escribir cuando quieras: el tiempo cuenta desde la primera tecla.')).toBeInTheDocument();
  expect(screen.getByRole('application', { name: 'Zona de escritura' })).toHaveFocus();
  expect(save).not.toHaveBeenCalled();
});

test('«Salir» vuelve al inicio del alumno sin guardar nada', async () => {
  const save = setup('/alumno/leccion/1/1');
  await typeAll('asd');
  fireEvent.click(screen.getByRole('link', { name: 'Salir de la práctica' }));
  expect(await screen.findByText('Inicio del alumno')).toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
});

test('por debajo de la precisión mínima: no cuenta, se explica y no hay celebración', async () => {
  const save = setup('/alumno/leccion/1/1');
  const text = LESSONS[0].exercises[0].text;
  await typeAll('x'.repeat(text.length));
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1)); // se guarda igualmente: el profesor la ve
  expect(await screen.findByText(
    'Esta práctica no cuenta: no suma PPM, trofeos ni XP y no supera el ejercicio. Tu precisión ha sido del 0 % y necesitas al menos un 90 %. Escribe con calma: la velocidad llega sola.',
  )).toBeInTheDocument();
  expect(screen.queryByRole('dialog', { name: '¡Enhorabuena!' })).not.toBeInTheDocument();
  expect(live.snapshot('a').exercisesToday[0]).toMatchObject({ passed: false });
});

test('el resultado y la barra en directo muestran las PPM netas', async () => {
  setup('/alumno/leccion/1/1');
  await screen.findByRole('application', { name: 'Zona de escritura' });
  expect(screen.getByText('PPM netas')).toBeInTheDocument();
  await typeAll(LESSONS[0].exercises[0].text);
  const result = await screen.findByRole('region', { name: 'Resultado' });
  expect(within(result).getByText('PPM netas')).toBeInTheDocument();
});
