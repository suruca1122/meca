import { cardState, liveAlerts, mergeStatus, normalizeClock } from '../../src/live/alerts';
import type { LiveStatus } from '../../src/live/types';

const NOW = Date.parse('2027-02-12T10:00:00Z');
const MIN = 60_000;
const st = (over: Partial<LiveStatus> = {}): LiveStatus => ({
  studentId: 'ana', at: NOW - 2000, activity: { kind: 'lesson', lesson: 8, exercise: 3, total: 5 },
  progress: 0.4, ppm: 120, accuracy: 0.97, errors: 3, keystrokes: 100, lastKeyAt: NOW - 1000,
  sessionStartedAt: NOW - 30 * MIN, activeMs: 20 * MIN, exercisesToday: [], ppmSamples: [], ...over,
});
const ctx: { now: number; bestPpm: number | null; passAccuracy: number } = { now: NOW, bestPpm: 140, passAccuracy: 0.9 };
const texts = (s: LiveStatus, c = ctx) => liveAlerts(s, c).map((a) => a.text);

test('sin avisos si todo va bien', () => {
  expect(liveAlerts(st(), ctx)).toEqual([]);
});

test('sin escribir desde hace 3 minutos o más', () => {
  expect(liveAlerts(st({ lastKeyAt: NOW - 4 * MIN - 5000 }), ctx)).toEqual([{ text: 'sin escribir desde hace 4 minutos', tone: 'warn' }]);
  expect(texts(st({ lastKeyAt: NOW - 2 * MIN }))).toEqual([]);
});

test('precisión por debajo del 90 % tras 50 pulsaciones', () => {
  expect(texts(st({ accuracy: 0.85, keystrokes: 60 }))).toEqual(['precisión por debajo del 90 % para pasar de lección']);
  expect(texts(st({ accuracy: 0.85, keystrokes: 40 }))).toEqual([]);
});

test('3 intentos hoy del mismo ejercicio sin superarlo', () => {
  const fail = { title: 'L8 e3', ppm: 100, errors: 20, passed: false, lesson: 8, exercise: 3, at: NOW - MIN };
  expect(texts(st({ exercisesToday: [fail, fail, fail] }))).toEqual(['3er intento sin superarla']);
  expect(texts(st({ exercisesToday: [fail, fail, fail, fail] }))).toEqual(['4º intento sin superarla']);
  expect(texts(st({ exercisesToday: [fail, fail, fail, { ...fail, passed: true }] }))).not.toContain('3er intento sin superarla');
  expect(texts(st({ exercisesToday: [fail, fail] }))).toEqual([]);
});

test('ritmo bajando: últimos 10 min 10 PPM o más por debajo de los primeros 10', () => {
  const start = NOW - 30 * MIN;
  const ppmSamples = [
    ...[0, 1, 2, 3, 4].map((i) => ({ at: start + i * 2 * MIN, ppm: 130 })),
    ...[1, 3, 5, 7, 9].map((i) => ({ at: NOW - i * MIN, ppm: 115 })),
  ];
  expect(texts(st({ ppmSamples, ppm: 115 }))).toEqual(['ritmo bajando: −15 PPM en los últimos 10 min']);
  expect(texts(st({ ppmSamples: ppmSamples.map((p) => ({ ...p, ppm: 130 })) }))).toEqual([]);
});

test('en examen: ha salido de la ventana y le queda 1 minuto', () => {
  const exam = (remainingS: number, leftWindow: number) => st({ activity: { kind: 'exam', title: 'Examen 1', remainingS, leftWindow } });
  expect(texts(exam(120, 1))).toEqual(['ha salido de la ventana del examen']);
  expect(texts(exam(55, 0))).toEqual(['le queda 1 minuto']);
  expect(texts(exam(120, 0))).toEqual([]);
});

test('en positivo: supera su marca, nuevo récord y lección superada', () => {
  expect(liveAlerts(st({ ppm: 151, keystrokes: 80 }), ctx)).toEqual([{ text: 'Supera su marca: 151 PPM', tone: 'good' }]);
  const rec = { title: 'L8 e2', ppm: 150, errors: 2, passed: true, lesson: 8, exercise: 2, at: NOW - MIN };
  expect(texts(st({ exercisesToday: [rec] }))).toEqual(['¡Nuevo récord personal!']);
  expect(texts(st({ exercisesToday: [{ ...rec, ppm: 100, lessonPassed: true }] }))).toEqual(['Lección superada']);
  expect(texts(st({ ppm: 151 }), { ...ctx, bestPpm: null })).toEqual([]);
});

test('en pausa a los 61 s sin teclas', () => {
  expect(cardState(st({ lastKeyAt: NOW - 59_000 }), NOW)).toBe('typing');
  expect(cardState(st({ lastKeyAt: NOW - 61_000 }), NOW)).toBe('paused');
  expect(cardState(st({ activity: { kind: 'exam', title: 'E', remainingS: 30, leftWindow: 0 } }), NOW)).toBe('exam');
});

test('sin conectar a los 31 s sin mensajes', () => {
  expect(cardState(st({ at: NOW - 29_000 }), NOW)).toBe('typing');
  expect(cardState(st({ at: NOW - 31_000 }), NOW)).toBe('offline');
  expect(cardState(null, NOW)).toBe('offline');
});

test('sin conectar no da avisos', () => {
  expect(liveAlerts(st({ at: NOW - 40_000, lastKeyAt: NOW - 10 * MIN }), ctx)).toEqual([]);
});

test('se queda con el más reciente', () => {
  const ids = new Set(['ana']);
  const a = mergeStatus({}, st({ at: 2, ppm: 100 }), ids);
  expect(mergeStatus(a, st({ at: 1, ppm: 50 }), ids).ana.ppm).toBe(100);
  expect(mergeStatus(a, st({ at: 3, ppm: 110 }), ids).ana.ppm).toBe(110);
});

test('ignora a alumnos de otros grupos', () => {
  const prev = {};
  expect(mergeStatus(prev, st({ studentId: 'intruso' }), new Set(['ana']))).toBe(prev);
});

test('corrige el reloj del alumno con la hora de llegada', () => {
  const s = st({ at: NOW - 120_000, lastKeyAt: NOW - 125_000, sessionStartedAt: NOW - 600_000,
    exercisesToday: [{ title: 'x', ppm: 1, errors: 0, passed: true, at: NOW - 130_000 }], ppmSamples: [{ at: NOW - 180_000, ppm: 90 }] });
  const n = normalizeClock(s, NOW);
  expect(n).toMatchObject({ at: NOW, lastKeyAt: NOW - 5000, sessionStartedAt: NOW - 480_000 });
  expect(n.exercisesToday[0].at).toBe(NOW - 10_000);
  expect(n.ppmSamples[0].at).toBe(NOW - 60_000);
});

test('en un minijuego: estado «Minijuego» salvo que esté en pausa', async () => {
  const { activityText } = await import('../../src/teacher/liveView');
  const game = { kind: 'game' as const, title: 'Lluvia de palabras' };
  expect(cardState(st({ activity: game }), NOW)).toBe('game');
  expect(cardState(st({ activity: game, lastKeyAt: NOW - 2 * MIN }), NOW)).toBe('paused');
  expect(activityText(game)).toBe('Minijuego: Lluvia de palabras');
});

test('escribir muy rápido y con muchos errores da un aviso en rojo (tras 50 pulsaciones)', () => {
  const mash = st({ activity: { kind: 'text', title: 'Carta' }, ppm: 700, accuracy: 0.12, keystrokes: 300 });
  const alerts = liveAlerts(mash, ctx);
  expect(alerts[0]).toEqual({ text: 'escribe muy rápido y con muchos errores: revisa lo que hace', tone: 'bad' });
  // Ni récord ni «supera su marca» con esa precisión.
  expect(alerts.some((a) => a.tone === 'good')).toBe(false);
  expect(texts({ ...mash, keystrokes: 40 })).not.toContain('escribe muy rápido y con muchos errores: revisa lo que hace');
  expect(texts(st({ ppm: 300, accuracy: 0.95 }))).not.toContain('escribe muy rápido y con muchos errores: revisa lo que hace');
});

test('fuera de las lecciones, precisión baja: la práctica no contará', () => {
  expect(texts(st({ activity: { kind: 'text', title: 'Carta' }, accuracy: 0.85, keystrokes: 60 }), { ...ctx, passAccuracy: 0.9 }))
    .toEqual(['precisión por debajo del 90 %: esta práctica no contará']);
});

test('un ejercicio de hoy que no cuenta no es récord', () => {
  const ex = { title: 'x', ppm: 700, errors: 500, passed: false, at: NOW - MIN };
  expect(texts(st({ exercisesToday: [ex] }))).not.toContain('¡Nuevo récord personal!');
});
