import { createLiveSession } from '../../src/live/session';

function clock(start = Date.parse('2027-02-12T09:00:00Z')) {
  let t = start;
  return { now: () => t, advance: (ms: number) => { t += ms; } };
}

test('cuenta el tiempo escribiendo con huecos de 10 s o menos', () => {
  const c = clock();
  const s = createLiveSession(c.now);
  s.key(); c.advance(2000); s.key(); c.advance(10_000); s.key(); // 12 s
  c.advance(25_000); s.key(); // hueco largo: no cuenta
  c.advance(3000); s.key(); // +3 s
  const snap = s.snapshot('ana');
  expect(snap.activeMs).toBe(15_000);
  expect(snap.lastKeyAt).toBe(c.now());
  expect(snap.studentId).toBe('ana');
});

test('reinicia la sesión tras 30 minutos sin actividad', () => {
  const c = clock();
  const s = createLiveSession(c.now);
  s.setActivity({ kind: 'lesson', lesson: 3, exercise: 1, total: 6 });
  s.key(); c.advance(5000); s.key();
  s.exerciseDone({ title: 'Lección 3 · ej. 1', ppm: 100, errors: 2, passed: true, lesson: 3, exercise: 1 });
  expect(s.snapshot('ana').exercisesToday).toHaveLength(1);
  c.advance(31 * 60_000);
  s.key();
  const snap = s.snapshot('ana');
  expect(snap.sessionStartedAt).toBe(c.now());
  expect(snap.activeMs).toBe(0);
  expect(snap.exercisesToday).toEqual([]);
});

test('una muestra de PPM por minuto, como mucho 60', () => {
  const c = clock();
  const s = createLiveSession(c.now);
  const p = (ppm: number) => s.progress({ ppm, accuracy: 0.98, progress: 0.5, errors: 1, keystrokes: 50 });
  p(100); c.advance(20_000); p(110); // mismo minuto: se queda la última
  expect(s.snapshot('ana').ppmSamples).toEqual([{ at: c.now(), ppm: 110 }]);
  for (let i = 0; i < 70; i++) { c.advance(60_000); s.key(); p(120 + i); }
  const samples = s.snapshot('ana').ppmSamples;
  expect(samples).toHaveLength(60);
  expect(samples[59].ppm).toBe(189);
  expect(s.snapshot('ana')).toMatchObject({ ppm: 189, accuracy: 0.98, progress: 0.5, errors: 1, keystrokes: 50 });
});

test('cambiar de actividad pone el progreso a cero y avisa; el reloj del examen no avisa', () => {
  const c = clock();
  const s = createLiveSession(c.now);
  const changes: number[] = [];
  s.subscribe(() => changes.push(c.now()));
  s.progress({ ppm: 90, accuracy: 0.9, progress: 0.4, errors: 3, keystrokes: 30 });
  s.setActivity({ kind: 'exam', title: 'Examen 1', remainingS: 180, leftWindow: 0 });
  expect(s.snapshot('ana')).toMatchObject({ ppm: null, progress: 0, errors: 0, keystrokes: 0 });
  s.setActivity({ kind: 'exam', title: 'Examen 1', remainingS: 179, leftWindow: 0 });
  expect(changes).toHaveLength(1);
  expect(s.snapshot('ana').activity).toMatchObject({ remainingS: 179 });
  s.setActivity({ kind: 'exam', title: 'Examen 1', remainingS: 170, leftWindow: 1 });
  expect(changes).toHaveLength(2);
});
