// Estado de las lecciones de un alumno a partir de sus prácticas y del desbloqueo del profesor.
import { LESSONS, PASS_ACCURACY } from './lessons';
import type { PracticeResult } from '../data/practice';

export type LessonStatus = { number: number; state: 'locked' | 'open' | 'passed'; passedExercises: number[]; bestAccuracy: number | null };

type ResultLike = Pick<PracticeResult, 'source' | 'lessonNumber' | 'exerciseNumber' | 'accuracy'>;

/** Una lección se supera al terminar cada uno de sus ejercicios al menos una vez con la precisión mínima o más (por defecto PASS_ACCURACY). */
export function lessonProgress(results: ResultLike[], unlockedUpTo: number, minAccuracy = PASS_ACCURACY): LessonStatus[] {
  const out: LessonStatus[] = [];
  for (const lesson of LESSONS) {
    const mine = results.filter((r) => r.source === 'lesson' && r.lessonNumber === lesson.number);
    const passed = new Set<number>();
    for (const r of mine) {
      if (r.accuracy >= minAccuracy - 1e-9 && r.exerciseNumber && r.exerciseNumber <= lesson.exercises.length) passed.add(r.exerciseNumber);
    }
    const passedExercises = [...passed].sort((a, b) => a - b);
    const bestAccuracy = mine.length ? Math.max(...mine.map((r) => r.accuracy)) : null;
    const previousPassed = lesson.number === 1 || out[lesson.number - 2].state === 'passed';
    const state: LessonStatus['state'] =
      passedExercises.length === lesson.exercises.length
        ? 'passed'
        : previousPassed || lesson.number <= unlockedUpTo
          ? 'open'
          : 'locked';
    out.push({ number: lesson.number, state, passedExercises, bestAccuracy });
  }
  return out;
}

/** La primera lección abierta y sin superar, o la 20 si están todas superadas. */
export function currentLesson(statuses: LessonStatus[]): number {
  return statuses.find((s) => s.state === 'open')?.number ?? 20;
}

/** Lo abierto de un alumno: lo que llegue más lejos, el bloque abierto a su grupo o su desbloqueo propio. */
export function effectiveUnlock(own: number, group: number): number {
  return Math.max(own, group);
}
