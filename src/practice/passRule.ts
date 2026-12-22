// Velocidad mínima para superar ejercicios de lección: la del 5 de la evaluación (por defecto), un número fijo o ninguna.
import { defaultConfig, type GradeConfig, type Level } from '@shared/grade';
import { isoToMadrid } from '../lib/madrid';
import { currentEvaluation } from './estimate';
import type { PassRule } from './progress';

type Evaluation = { ordinal: number; startsOn: string | null; endsOn: string | null; config: GradeConfig };

/** `lessonMinPpm`: null = la del 5 de la evaluación en que se hizo cada práctica; 0 = sin mínimo; otro número = ese. */
export function passRuleOf(settings: { minAccuracy: number; lessonMinPpm: number | null }, evaluations: Evaluation[], level: Level): PassRule {
  const fixed = settings.lessonMinPpm;
  return {
    minAccuracy: settings.minAccuracy,
    minPpm: (createdAt) => {
      if (fixed !== null) return fixed;
      const ev = currentEvaluation(evaluations, isoToMadrid(createdAt).date);
      return (ev?.config ?? defaultConfig(level, 1)).minPpm[4];
    },
  };
}

/** Regla de un grupo vista por el profesorado: sin ajustes, la precisión por defecto y la del 5. */
export function groupRule(
  settings: { minAccuracy: number; lessonMinPpm?: number | null } | undefined, evaluations: Evaluation[] | undefined, level: Level,
): PassRule {
  return passRuleOf({ minAccuracy: settings?.minAccuracy ?? 0.9, lessonMinPpm: settings?.lessonMinPpm ?? null }, evaluations ?? [], level);
}

/** La velocidad mínima que hace falta hoy (para enseñarla antes de empezar y en los ajustes). */
export const minPpmToday = (rule: PassRule) => rule.minPpm(new Date().toISOString());
