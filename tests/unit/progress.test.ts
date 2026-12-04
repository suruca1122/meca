import { LESSONS } from '../../src/practice/lessons';
import { currentLesson, effectiveUnlock, lessonProgress } from '../../src/practice/progress';

const lesson1 = (accuracy: number) =>
  LESSONS[0].exercises.map((_, i) => ({ source: 'lesson' as const, lessonNumber: 1, exerciseNumber: i + 1, accuracy }));

test('sin prácticas solo está abierta la lección 1', () => {
  const p = lessonProgress([], 1);
  expect(p).toHaveLength(20);
  expect(p[0].state).toBe('open');
  expect(p.slice(1).every((l) => l.state === 'locked')).toBe(true);
});

test('superar todos los ejercicios de la lección 1 con 90 % abre la 2', () => {
  const p = lessonProgress(lesson1(0.9), 1);
  expect(p[0].state).toBe('passed');
  expect(p[0].passedExercises).toEqual(LESSONS[0].exercises.map((_, i) => i + 1));
  expect(p[0].bestAccuracy).toBe(0.9);
  expect(p[1].state).toBe('open');
  expect(p[2].state).toBe('locked');
});

test('un ejercicio con 89 % no cuenta como superado', () => {
  const results = lesson1(0.9);
  results[0].accuracy = 0.89;
  const p = lessonProgress(results, 1);
  expect(p[0].state).toBe('open');
  expect(p[0].passedExercises).not.toContain(1);
  expect(p[1].state).toBe('locked');
});

test('el profesor abre hasta la 5: 1–5 abiertas, 6 cerrada, ninguna superada', () => {
  const p = lessonProgress([], 5);
  expect(p.slice(0, 5).every((l) => l.state === 'open')).toBe(true);
  expect(p[5].state).toBe('locked');
});

test('currentLesson devuelve la primera abierta sin superar', () => {
  expect(currentLesson(lessonProgress([], 1))).toBe(1);
  expect(currentLesson(lessonProgress(lesson1(1), 1))).toBe(2);
});

test('lo abierto de un alumno es lo que llegue más lejos: el grupo o su desbloqueo propio', () => {
  expect(effectiveUnlock(1, 4)).toBe(4);
  expect(effectiveUnlock(7, 4)).toBe(7);
  expect(lessonProgress([], effectiveUnlock(1, 3)).map((s) => s.state).slice(0, 4)).toEqual(['open', 'open', 'open', 'locked']);
});
