// Estado de las lecciones de un alumno a partir de sus prácticas y del desbloqueo del profesor.
import { LESSONS, PASS_ACCURACY } from './lessons';
import type { PracticeResult } from '../data/practice';

export type LessonStatus = { number: number; state: 'locked' | 'open' | 'passed'; passedExercises: number[]; bestAccuracy: number | null };

type ResultLike = Pick<PracticeResult, 'source' | 'lessonNumber' | 'exerciseNumber' | 'accuracy'> & Partial<Pick<PracticeResult, 'ppm' | 'createdAt'>>;

/** Regla para superar un ejercicio: precisión mínima y velocidad mínima (PPM) según la fecha de la práctica; 0 = sin mínimo. */
export type PassRule = { minAccuracy: number; minPpm: (createdAt: string) => number };

/** Día en que se pasó de 4 (lecciones 1–9) o 3 (10–20) ejercicios a 8 y entró la velocidad mínima. Lo hecho antes se respeta. */
export const LEGACY_CUTOFF = '2026-12-22T18:05:00Z';
/** Ejercicios que tenía cada lección antes del cambio. */
export const LEGACY_EXERCISES = (lesson: number) => (lesson <= 9 ? 4 : 3);

/** Precisión mínima de una regla (o del número, si solo es precisión). */
export const minAccuracyOf = (rule: number | PassRule) => (typeof rule === 'number' ? rule : rule.minAccuracy);

const asRule = (rule: number | PassRule): PassRule => (typeof rule === 'number' ? { minAccuracy: rule, minPpm: () => 0 } : rule);
const isLegacy = (createdAt: string | undefined) => !!createdAt && createdAt < LEGACY_CUTOFF;

/** ¿Supera esta práctica el ejercicio? Y si no, por qué. Lo hecho antes del cambio no necesita velocidad. */
export function exerciseVerdict(
  r: { accuracy: number; ppm: number; createdAt: string }, rule: number | PassRule,
): { passed: boolean; inaccurate: boolean; slow: boolean; minPpm: number } {
  const { minAccuracy, minPpm } = asRule(rule);
  const need = isLegacy(r.createdAt) ? 0 : minPpm(r.createdAt);
  const inaccurate = r.accuracy < minAccuracy - 1e-9;
  const slow = need > 0 && r.ppm < need;
  return { passed: !inaccurate && !slow, inaccurate, slow, minPpm: need };
}

/**
 * Una lección se supera al terminar cada uno de sus ejercicios al menos una vez con la precisión y la velocidad mínimas.
 * `rule` puede ser solo la precisión (un número, sin velocidad). Una lección superada antes del cambio con sus
 * ejercicios de entonces sigue superada.
 */
export function lessonProgress(results: ResultLike[], unlockedUpTo: number, rule: number | PassRule = PASS_ACCURACY): LessonStatus[] {
  const r0 = asRule(rule);
  const out: LessonStatus[] = [];
  for (const lesson of LESSONS) {
    const mine = results.filter((r) => r.source === 'lesson' && r.lessonNumber === lesson.number);
    const passed = new Set<number>();
    const legacyPassed = new Set<number>();
    for (const r of mine) {
      if (!r.exerciseNumber || r.exerciseNumber > lesson.exercises.length) continue;
      const createdAt = r.createdAt ?? new Date().toISOString();
      if (!exerciseVerdict({ accuracy: r.accuracy, ppm: r.ppm ?? 0, createdAt }, r0).passed) continue;
      passed.add(r.exerciseNumber);
      if (isLegacy(r.createdAt) && r.exerciseNumber <= LEGACY_EXERCISES(lesson.number)) legacyPassed.add(r.exerciseNumber);
    }
    const legacyDone = legacyPassed.size === Math.min(LEGACY_EXERCISES(lesson.number), lesson.exercises.length);
    const passedExercises = [...passed].sort((a, b) => a - b);
    const bestAccuracy = mine.length ? Math.max(...mine.map((r) => r.accuracy)) : null;
    const previousPassed = lesson.number === 1 || out[lesson.number - 2].state === 'passed';
    const state: LessonStatus['state'] =
      passedExercises.length === lesson.exercises.length || legacyDone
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
