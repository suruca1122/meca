import { defaultConfig, type GradeConfig, type Level } from '@shared/grade';

export type EvaluationDates = { ordinal: number; startsOn: string | null; endsOn: string | null };

/**
 * Configuración para la nota estimada mientras el grupo no tiene la suya (plan 3): los valores por defecto
 * del nivel y de la evaluación cuyas fechas incluyen hoy (o la 1ª si ninguna). `today` es 'aaaa-mm-dd'.
 */
export function currentConfig(level: Level, evaluations: EvaluationDates[], today: string): GradeConfig {
  const current = evaluations.find(
    (e) => (e.startsOn || e.endsOn) && (!e.startsOn || e.startsOn <= today) && (!e.endsOn || today <= e.endsOn),
  );
  return defaultConfig(level, current?.ordinal ?? 1);
}
