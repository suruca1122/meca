// Consejos para las lecciones que se resisten (diseño 2026-12-22-lecciones-afianzar).
import type { PracticeResult } from '../data/practice';
import { exerciseVerdict, lessonProgress, type PassRule } from './progress';
import { weakKeys } from './reinforcement';

/** Intentos fallidos en una lección, sin superarla, a partir de los cuales se ofrecen consejos. */
export const RESIST_ATTEMPTS = 5;

type ResultLike = Pick<PracticeResult, 'source' | 'lessonNumber' | 'exerciseNumber' | 'accuracy' | 'ppm' | 'createdAt'>;

/** ¿Se le resiste la lección? 5 intentos o más que no superan su ejercicio, y la lección sin superar. */
export function resists(results: ResultLike[], lesson: number, rule: number | PassRule): boolean {
  const mine = results.filter((r) => r.source === 'lesson' && r.lessonNumber === lesson);
  const failed = mine.filter((r) => !exerciseVerdict(r, rule).passed).length;
  return failed >= RESIST_ATTEMPTS && lessonProgress(mine, 20, rule)[lesson - 1].state !== 'passed';
}

/** Un consejo según por qué no se ha superado el ejercicio. La precisión va primero: la velocidad llega sola. */
export function failTip(v: { slow: boolean; inaccurate: boolean }): string {
  if (v.inaccurate) return 'Escribe con calma, mirando la pantalla y no el teclado: la velocidad llega sola.';
  return 'Repite el ejercicio: cada vuelta te saldrá más rápido. Lee una palabra por delante de la que escribes para no pararte.';
}

const TIPS: [number, number, string[]][] = [
  [1, 2, ['Apoya los índices en las teclas F y J: tienen una marca para encontrarlas sin mirar.', 'Después de cada tecla, el dedo vuelve a su sitio en la fila guía.', 'Pulsa el espacio con el pulgar, sin levantar las manos.']],
  [3, 3, ['Sube el dedo hasta la tecla y vuelve a la fila guía: la mano no se mueve.', 'La Q es del meñique izquierdo y la P, del meñique derecho.']],
  [4, 4, ['Para la fila de abajo, dobla un poco el dedo en lugar de mover la muñeca.', 'La B se pulsa con el índice izquierdo; la N y la M, con el derecho.']],
  [5, 5, ['Pulsa Mayús con el meñique de la mano contraria a la de la letra.', 'Suelta Mayús en cuanto escribas la letra, para no poner dos mayúsculas seguidas.']],
  [6, 6, ['Primero pulsa la tecla de la tilde, a la derecha de la Ñ, y después la vocal.', 'Para la diéresis, Mayús y la tecla de la tilde, y después la u.']],
  [7, 7, ['No olvides los signos de apertura ¿ y ¡: se escriben al principio de la pregunta o la exclamación.', 'Después de una coma o de un punto va siempre un espacio.']],
  [8, 8, ['Cada número lo pulsa el mismo dedo que la letra que tiene debajo.', 'Ve despacio en las cifras: un número mal escrito cambia un importe.']],
  [9, 9, ['La @ se escribe con AltGr y el 2; el €, con AltGr y la E.', 'El % es Mayús y el 5; la barra /, Mayús y el 7.']],
  [10, 12, ['Lee una palabra por delante de la que escribes: así no te paras.', 'Mantén un ritmo constante: es mejor ir parejo que a golpes.']],
  [13, 16, ['Intro sirve para cambiar de línea: no pulses el espacio al final de la línea.', 'Fíjate en las mayúsculas de los nombres, los cargos y los saludos.']],
  [17, 17, ['Las cifras y los importes piden precisión: comprueba cada número con la vista antes de seguir.', 'Los decimales van con coma y los miles, con punto.']],
  [18, 20, ['Siéntate bien y relaja los hombros: en los textos largos el cansancio trae errores.', 'Si te equivocas, sigue: pararte cuesta más tiempo que el error.']],
];
const ALWAYS = 'Repite los ejercicios que ya has superado: también cuentan como práctica y te dan soltura.';

/** Consejos para la lección n: los suyos y uno general. */
export function lessonTips(lesson: number): string[] {
  const own = TIPS.find(([from, to]) => lesson >= from && lesson <= to)?.[2] ?? [];
  return [...own, ALWAYS];
}

/** Teclas que más se fallan en los intentos de esa lección. */
export function lessonWeakKeys(results: (ResultLike & Pick<PracticeResult, 'keyErrors'>)[], lesson: number): string[] {
  return weakKeys(results.filter((r) => r.source === 'lesson' && r.lessonNumber === lesson), 3);
}
