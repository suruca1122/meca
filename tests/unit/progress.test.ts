import { describe, expect, test } from 'vitest';
import { LESSONS } from '../../src/practice/lessons';
import { currentLesson, effectiveUnlock, exerciseVerdict, LEGACY_CUTOFF, LEGACY_EXERCISES, lessonProgress, type PassRule } from '../../src/practice/progress';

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

describe('velocidad mínima y respeto de lo superado', () => {
  const before = new Date(Date.parse(LEGACY_CUTOFF) - 86_400_000).toISOString();
  const after = new Date(Date.parse(LEGACY_CUTOFF) + 86_400_000).toISOString();
  const rule = (minPpm: number): PassRule => ({ minAccuracy: 0.9, minPpm: () => minPpm });
  const res = (lesson: number, exercise: number, ppm: number, createdAt: string, accuracy = 0.95) =>
    ({ source: 'lesson' as const, lessonNumber: lesson, exerciseNumber: exercise, accuracy, ppm, createdAt });

  test('una lección superada antes del cambio con sus ejercicios originales sigue superada', () => {
    const old = Array.from({ length: LEGACY_EXERCISES(1) }, (_, i) => res(1, i + 1, 20, before));
    const p = lessonProgress(old, 1, rule(80));
    expect(p[0].state).toBe('passed');
    expect(p[1].state).toBe('open');
  });

  test('lo hecho después del cambio necesita la velocidad mínima', () => {
    const all = LESSONS[0].exercises.map((_, i) => res(1, i + 1, 79, after));
    expect(lessonProgress(all, 1, rule(80))[0].state).toBe('open');
    const fast = LESSONS[0].exercises.map((_, i) => res(1, i + 1, 80, after));
    expect(lessonProgress(fast, 1, rule(80))[0].state).toBe('passed');
  });

  test('a medias antes del cambio: lo hecho cuenta sin velocidad y lo que falta, con velocidad', () => {
    const half = [res(1, 1, 20, before), res(1, 2, 20, before)];
    const rest = LESSONS[0].exercises.slice(2).map((_, i) => res(1, i + 3, 90, after));
    const p = lessonProgress([...half, ...rest], 1, rule(80));
    expect(p[0].state).toBe('passed');
    expect(p[0].passedExercises).toEqual(LESSONS[0].exercises.map((_, i) => i + 1));
  });

  test('con un número, la regla es solo de precisión, como antes', () => {
    const slow = LESSONS[0].exercises.map((_, i) => res(1, i + 1, 5, after));
    expect(lessonProgress(slow, 1, 0.9)[0].state).toBe('passed');
  });

  test('veredicto de un ejercicio: dice si falla por precisión, por velocidad o por las dos', () => {
    expect(exerciseVerdict({ accuracy: 0.95, ppm: 85, createdAt: after }, rule(80))).toEqual({ passed: true, inaccurate: false, slow: false, minPpm: 80 });
    expect(exerciseVerdict({ accuracy: 0.95, ppm: 62, createdAt: after }, rule(80))).toEqual({ passed: false, inaccurate: false, slow: true, minPpm: 80 });
    expect(exerciseVerdict({ accuracy: 0.8, ppm: 62, createdAt: after }, rule(80))).toEqual({ passed: false, inaccurate: true, slow: true, minPpm: 80 });
    expect(exerciseVerdict({ accuracy: 0.95, ppm: 10, createdAt: after }, rule(0)).passed).toBe(true);
  });
});
