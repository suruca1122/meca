import type { GradeConfig } from '@shared/grade';

export type EvaluationDates = { ordinal: number; startsOn: string | null; endsOn: string | null };

/** La evaluación cuyas fechas incluyen hoy, o la 1ª si ninguna. `today` es 'aaaa-mm-dd'. */
export function currentEvaluation<T extends EvaluationDates>(evaluations: T[], today: string): T | undefined {
  const sorted = [...evaluations].sort((a, b) => a.ordinal - b.ordinal);
  return sorted.find(
    (e) => (e.startsOn || e.endsOn) && (!e.startsOn || e.startsOn <= today) && (!e.endsOn || today <= e.endsOn),
  ) ?? sorted[0];
}

/** Tabla de la evaluación en curso del grupo, para la nota estimada de la práctica. */
export function currentConfig(evaluations: (EvaluationDates & { config: GradeConfig })[], today: string): GradeConfig {
  return currentEvaluation(evaluations, today)!.config;
}
