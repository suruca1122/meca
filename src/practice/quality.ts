// Cuándo cuenta una práctica, PPM netas y prácticas anómalas (diseño 2026-12-04-precision-minima).
import { PASS_ACCURACY } from './lessons';

export const DEFAULT_MIN_ACCURACY = PASS_ACCURACY;
/** Cada error resta una palabra (5 pulsaciones), como el «net WPM» habitual. */
export const NET_ERROR_COST = 5;
export const ANOMALY_PPM = 250;
export const ANOMALY_ACCURACY = 0.7;
export const ANOMALY_TOP_PPM = 600;

export function netPpm(r: { keystrokes: number; errors: number; durationMs: number }): number {
  if (r.durationMs <= 0) return 0;
  return Math.max(0, Math.round(((r.keystrokes - NET_ERROR_COST * r.errors) * 60_000) / r.durationMs));
}

/** La práctica cuenta para PPM, trofeos, XP, objetivos, lecciones y estadísticas. */
export function counts(r: { accuracy: number }, minAccuracy = DEFAULT_MIN_ACCURACY): boolean {
  return r.accuracy >= minAccuracy - 1e-9;
}

export function countable<T extends { accuracy: number }>(results: T[], minAccuracy = DEFAULT_MIN_ACCURACY): T[] {
  return results.filter((r) => counts(r, minAccuracy));
}

/** Velocidad y falta de precisión que conviene que el profesor revise. */
export function isAnomalous(r: { ppm: number; accuracy: number }): boolean {
  return r.ppm >= ANOMALY_TOP_PPM || (r.ppm >= ANOMALY_PPM && r.accuracy < ANOMALY_ACCURACY);
}
