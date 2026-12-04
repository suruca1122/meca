import type { PracticeResult } from '../../../src/data/practice';

let n = 0;
/** Práctica de prueba: 2 min, 98 %, 120 PPM, lección 1 ej. 1, salvo lo indicado. */
export function pr(createdAt: string, extra: Partial<PracticeResult> = {}): PracticeResult {
  return {
    id: `r${n++}`, studentId: 's1', source: 'lesson', lessonNumber: 1, exerciseNumber: 1, title: 'x',
    startedAt: createdAt, durationMs: 120_000, keystrokes: 240, errors: 2, keyErrors: {}, ppm: 120, accuracy: 0.98,
    createdAt, ...extra,
  };
}
