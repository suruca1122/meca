import type { PracticeResult } from '../data/practice';
import { isoToMadrid } from '../lib/madrid';
import { counts, DEFAULT_MIN_ACCURACY } from '../practice/quality';
import type { LiveActivity, LiveExercise, LiveStatus } from '../live/types';

/** Lo que llega por el canal lo escribe un alumno: se comprueba la forma antes de usarlo. */
export function isLiveStatus(x: unknown): x is LiveStatus {
  const s = x as LiveStatus;
  return !!s && typeof s === 'object' && typeof s.studentId === 'string' && typeof s.at === 'number' && Number.isFinite(s.at)
    && !!s.activity && typeof s.activity === 'object' && typeof s.activity.kind === 'string'
    && typeof s.sessionStartedAt === 'number' && typeof s.activeMs === 'number' && typeof s.progress === 'number'
    && typeof s.errors === 'number' && typeof s.keystrokes === 'number'
    && Array.isArray(s.exercisesToday) && Array.isArray(s.ppmSamples);
}

export function isToday(iso: string, today: string): boolean {
  return isoToMadrid(iso).date === today;
}

/** Ejercicios de hoy: los guardados antes de la sesión en vivo y los de la sesión. Sin sesión, solo los guardados. */
export function todayExercises(status: LiveStatus | null, savedToday: PracticeResult[], minAccuracy = DEFAULT_MIN_ACCURACY): LiveExercise[] {
  const before = savedToday
    .filter((r) => !status || Date.parse(r.createdAt) < status.sessionStartedAt)
    .map((r): LiveExercise => ({
      title: r.title, ppm: Math.round(r.ppm), errors: r.errors, passed: counts(r, minAccuracy),
      ...(r.source === 'lesson' ? { lesson: r.lessonNumber, exercise: r.exerciseNumber } : {}), at: Date.parse(r.createdAt),
    }));
  return [...before, ...(status?.exercisesToday ?? [])].sort((a, b) => a.at - b.at);
}

const HM = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' });
export const hourMinute = (ms: number) => HM.format(new Date(ms));

/** Puntos de la gráfica de la sesión: las muestras en vivo o, si no hay, un punto por práctica guardada hoy. */
export function sessionSamples(status: LiveStatus | null, savedToday: PracticeResult[]): { label: string; ppm: number }[] {
  if (status && status.ppmSamples.length) return status.ppmSamples.map((p) => ({ label: hourMinute(p.at), ppm: p.ppm }));
  return [...savedToday].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((r) => ({ label: hourMinute(Date.parse(r.createdAt)), ppm: r.ppm }));
}

export function activityText(a: LiveActivity): string {
  switch (a.kind) {
    case 'lesson': return `Lección ${a.lesson} · Ejercicio ${a.exercise} de ${a.total}`;
    case 'text': return `Texto: ${a.title}`;
    case 'reinforcement': return 'Refuerzo de teclas';
    case 'game': return `Minijuego: ${a.title}`;
    case 'exam': {
      const m = Math.floor(Math.max(0, a.remainingS) / 60);
      const s = String(Math.max(0, a.remainingS) % 60).padStart(2, '0');
      return `Examen: ${a.title} · quedan ${m}:${s}`;
    }
    default: return 'En el inicio';
  }
}
