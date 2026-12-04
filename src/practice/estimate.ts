import type { GradeConfig } from '@shared/grade';

export type EvaluationDates = { ordinal: number; startsOn: string | null; endsOn: string | null };

/**
 * La evaluación cuyas fechas incluyen hoy. Si ninguna, la de número más bajo que aún no ha terminado
 * (entre la 1ª y la 2ª, la 2ª); si todas han terminado, la última. Sin fechas, la 1ª. `today` es 'aaaa-mm-dd'.
 */
export function currentEvaluation<T extends EvaluationDates>(evaluations: T[], today: string): T | undefined {
  const sorted = [...evaluations].sort((a, b) => a.ordinal - b.ordinal);
  const now = sorted.find(
    (e) => (e.startsOn || e.endsOn) && (!e.startsOn || e.startsOn <= today) && (!e.endsOn || today <= e.endsOn),
  );
  if (now) return now;
  if (!sorted.some((e) => e.endsOn)) return sorted[0];
  return sorted.find((e) => !e.endsOn || today <= e.endsOn) ?? sorted[sorted.length - 1];
}

/** Tabla de la evaluación en curso del grupo, para la nota estimada de la práctica. */
export function currentConfig(evaluations: (EvaluationDates & { config: GradeConfig })[], today: string): GradeConfig {
  return currentEvaluation(evaluations, today)!.config;
}
