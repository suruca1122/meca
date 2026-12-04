// Medidas del panel del profesor (apartado 7). Funciones puras: las pantallas solo cargan datos y pintan.
import type { Exam, StudentExamRow } from '../data/exams';
import type { EvaluationConfig } from '../data/grading';
import type { PracticeResult } from '../data/practice';
import { isoToMadrid } from '../lib/madrid';

const DAY = 86_400_000;
const round2 = (x: number) => Math.round(x * 100) / 100;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Días 'aaaa-mm-dd' (hora de Madrid), ambos incluidos; null = sin límite. */
export type Period = { from: string | null; to: string | null };

/** Periodo de una evaluación. Sin fecha de inicio, empieza con el curso (`courseStart`, si se conoce). */
export function evaluationPeriod(ev: Pick<EvaluationConfig, 'startsOn' | 'endsOn'>, courseStart?: string): Period {
  return { from: ev.startsOn ?? courseStart ?? null, to: ev.endsOn ?? null };
}

export function inPeriod(iso: string, p: Period): boolean {
  const d = isoToMadrid(iso).date;
  return (!p.from || d >= p.from) && (!p.to || d <= p.to);
}

export type StudentStats = {
  bestPpm: number | null; errorRate: number | null; practiceMs: number; exercises: number;
  /** Última práctica de todas las recibidas, no solo del periodo. */
  lastPracticeAt: string | null;
};

export function studentStats(results: PracticeResult[], period: Period): StudentStats {
  const mine = results.filter((r) => inPeriod(r.createdAt, period));
  const keys = mine.reduce((a, r) => a + r.keystrokes, 0);
  const errors = mine.reduce((a, r) => a + r.errors, 0);
  const last = results.reduce<string | null>((a, r) => (!a || r.createdAt > a ? r.createdAt : a), null);
  return {
    bestPpm: mine.length ? Math.max(...mine.map((r) => r.ppm)) : null,
    errorRate: keys > 0 ? errors / keys : null,
    practiceMs: mine.reduce((a, r) => a + r.durationMs, 0),
    exercises: mine.length,
    lastPracticeAt: last,
  };
}

export type StudentState = 'up_to_date' | 'stalled' | 'not_practising' | 'missing_exam';

export const STATE_LABELS: Record<StudentState, string> = {
  up_to_date: 'Al día', stalled: 'Estancado', not_practising: 'No practica', missing_exam: 'Falta examen',
};

/** Estado del alumno, por orden de prioridad (decisión 2 del plan 4). `examRows`: sus filas en los exámenes de la evaluación. */
export function studentState({ results, examRows, now }: { results: PracticeResult[]; examRows: StudentExamRow[]; now: number }): StudentState {
  if (examRows.some((r) => r.status === 'absent' && !r.override && !r.reopened)) return 'missing_exam';
  const last = results.reduce((a, r) => Math.max(a, Date.parse(r.createdAt)), -Infinity);
  if (!results.length || now - last >= 7 * DAY) return 'not_practising';
  const cut = now - 14 * DAY;
  const before = results.filter((r) => Date.parse(r.createdAt) < cut).map((r) => r.ppm);
  const recent = results.filter((r) => Date.parse(r.createdAt) >= cut).map((r) => r.ppm);
  if (before.length && recent.length && Math.max(...recent) <= Math.max(...before)) return 'stalled';
  return 'up_to_date';
}

/** El examen que abrió más tarde entre los que ya han abierto. */
export function lastExam(exams: Exam[], now: number): Exam | null {
  const open = exams.filter((e) => Date.parse(e.opensAt) <= now).sort((a, b) => b.opensAt.localeCompare(a.opensAt));
  return open[0] ?? null;
}

export type GroupSummary = {
  examMean: number | null; presented: number; passed: number; ppmMean: number | null; ppmDelta: number | null; idle7: number;
};

/** Tarjetas del panel. `rows`: filas del último examen (null si no hay); `previousBest`: mejor PPM de cada alumno en la evaluación anterior. */
export function groupSummary({ rows, stats, previousBest, now }: {
  rows: StudentExamRow[] | null; stats: StudentStats[]; previousBest: (number | null)[]; now: number;
}): GroupSummary {
  const grades = (rows ?? []).map((r) => r.grade).filter((g): g is number => g !== null);
  const examMean = mean(grades);
  const ppm = mean(stats.map((s) => s.bestPpm).filter((x): x is number => x !== null));
  const prev = mean(previousBest.filter((x): x is number => x !== null));
  return {
    examMean: examMean === null ? null : round2(examMean),
    presented: grades.length,
    passed: grades.filter((g) => g >= 5).length,
    ppmMean: ppm === null ? null : Math.round(ppm),
    ppmDelta: ppm === null || prev === null ? null : Math.round(ppm - prev),
    idle7: stats.filter((s) => !s.lastPracticeAt || now - Date.parse(s.lastPracticeAt) >= 7 * DAY).length,
  };
}

/** «hoy», «ayer», «hace N días» o «nunca», por días de Madrid. */
export function lastSeenLabel(iso: string | null, now: number): string {
  if (!iso) return 'nunca';
  const a = Date.parse(`${isoToMadrid(iso).date}T00:00:00Z`);
  const b = Date.parse(`${isoToMadrid(new Date(now).toISOString()).date}T00:00:00Z`);
  const days = Math.max(0, Math.round((b - a) / DAY));
  return days === 0 ? 'hoy' : days === 1 ? 'ayer' : `hace ${days} días`;
}
