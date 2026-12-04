// La carrera del 0 al 10 (plan 5, decisión 4): mejor nota estimada de la evaluación actual.
import { gradeExercise, type GradeConfig } from '@shared/grade';
import type { PracticeResult } from '../data/practice';
import { inPeriod, type Period } from '../teacher/stats';

export function bestGrade(pairs: [number, number][], config: GradeConfig): number | null {
  if (pairs.length === 0) return null;
  return Math.max(...pairs.map(([ppm, errors]) => gradeExercise(ppm, errors, config).grade));
}

export function raceStanding(results: PracticeResult[], config: GradeConfig, period: Period): { grade: number; best: PracticeResult } | null {
  let out: { grade: number; best: PracticeResult } | null = null;
  for (const r of results) {
    if (!inPeriod(r.createdAt, period)) continue;
    const grade = gradeExercise(r.ppm, r.errors, config).grade;
    if (!out || grade > out.grade) out = { grade, best: r };
  }
  return out;
}
