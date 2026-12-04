import type { EvalMethod } from '@shared/grade';

export const METHOD_NAMES: Record<EvalMethod, string> = {
  mean: 'Media', best: 'Mejor nota', last: 'Última nota', weighted: 'Media ponderada',
};
