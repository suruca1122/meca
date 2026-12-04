import type { GameId, GameResult } from '../../../src/data/games';
import { LESSONS } from '../../../src/practice/lessons';
import type { LessonStatus } from '../../../src/practice/progress';

let n = 0;
/** Partida de prueba: 10 min, 100 puntos, salvo lo indicado. */
export function gr(game: GameId, createdAt: string, extra: Partial<GameResult> = {}): GameResult {
  return { id: `g${n++}`, studentId: 's1', game, score: 100, level: 0, durationS: 600, accuracy: 0.95, createdAt, ...extra };
}

/** Estado de lecciones con las `upTo` primeras abiertas y el resto cerradas. */
export function openUpTo(upTo: number): LessonStatus[] {
  return LESSONS.map((l) => ({ number: l.number, state: l.number <= upTo ? 'open' : 'locked', passedExercises: [], bestAccuracy: null }));
}
