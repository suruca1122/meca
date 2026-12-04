// Corrección de exámenes en el servidor (apartados 5.4 y 10.2 de la spec): se reaplica el registro de
// pulsaciones con el mismo motor que la web, y solo cuenta lo escrito dentro del tiempo límite.
import { applyKey, createSession } from './engine.ts';

/** [tecla, ms desde el inicio del examen]. */
export type KeyLog = [key: string, t: number][];

export type ExamMeasure = {
  keystrokes: number; errors: number; durationMs: number; ppm: number;
  typed: string; marks: ('ok' | 'error')[]; finished: boolean;
};

const MAX_ENTRIES = 50_000;

export function validateLog(log: unknown): KeyLog | null {
  if (!Array.isArray(log) || log.length > MAX_ENTRIES) return null;
  let prev = 0;
  for (const entry of log) {
    if (!Array.isArray(entry) || entry.length !== 2) return null;
    const [key, t] = entry;
    if (typeof key !== 'string' || !(key === 'Enter' || key === 'Backspace' || [...key].length === 1)) return null;
    if (typeof t !== 'number' || !Number.isInteger(t) || t < prev) return null;
    prev = t;
  }
  return log as KeyLog;
}

export function measureExam(text: string, log: KeyLog, opts: { allowBackspace: boolean; limitMs: number }): ExamMeasure {
  let s = createSession(text, { allowBackspace: opts.allowBackspace });
  for (const [key, t] of log) {
    if (t > opts.limitMs) break;
    s = applyKey(s, { key, at: t });
  }
  const durationMs = s.firstAt === null || s.lastAt === null ? 0 : Math.max(1000, s.lastAt - s.firstAt);
  const ppm = s.keystrokes === 0 ? 0 : Math.round((s.keystrokes * 60000) / durationMs * 10) / 10;
  return { keystrokes: s.keystrokes, errors: s.errors, durationMs, ppm, typed: s.typed, marks: s.marks, finished: s.finished };
}
