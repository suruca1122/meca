import type { LiveStatus } from './types';

export type CardState = 'typing' | 'exam' | 'game' | 'paused' | 'offline';

export const OFFLINE_MS = 30_000;
export const PAUSE_MS = 60_000;
const IDLE_ALERT_MS = 3 * 60_000;
const WINDOW_MS = 10 * 60_000;
const MIN_KEYS = 50;

export const CARD_LABELS: Record<CardState, string> = {
  typing: 'Escribiendo', exam: 'Examen', game: 'Minijuego', paused: 'En pausa', offline: 'Sin conectar',
};

/** Decisión 6: sin mensajes en 30 s, «Sin conectar»; más de 60 s sin teclas, «En pausa». */
export function cardState(status: LiveStatus | null, now: number): CardState {
  if (!status || now - status.at > OFFLINE_MS) return 'offline';
  if (status.activity.kind === 'exam') return 'exam';
  const last = status.lastKeyAt ?? status.sessionStartedAt;
  if (now - last > PAUSE_MS) return 'paused';
  return status.activity.kind === 'game' ? 'game' : 'typing';
}

export type LiveAlert = { text: string; tone: 'warn' | 'good' };

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Avisos de la decisión 6 para la tarjeta de un alumno conectado. */
export function liveAlerts(status: LiveStatus, ctx: { now: number; bestPpm: number | null; passAccuracy: number }): LiveAlert[] {
  const { now, bestPpm, passAccuracy } = ctx;
  if (cardState(status, now) === 'offline') return [];
  const out: LiveAlert[] = [];
  const warn = (text: string) => out.push({ text, tone: 'warn' });
  const good = (text: string) => out.push({ text, tone: 'good' });
  const a = status.activity;

  const idle = now - (status.lastKeyAt ?? status.sessionStartedAt);
  if (idle >= IDLE_ALERT_MS) warn(`sin escribir desde hace ${Math.floor(idle / 60_000)} minutos`);

  if (a.kind === 'lesson') {
    if (status.keystrokes >= MIN_KEYS && status.accuracy !== null && status.accuracy < passAccuracy) {
      warn(`precisión por debajo del ${Math.round(passAccuracy * 100)} % para pasar de lección`);
    }
    const same = status.exercisesToday.filter((e) => e.lesson === a.lesson && e.exercise === a.exercise);
    const failed = same.filter((e) => !e.passed).length;
    if (failed >= 3 && !same.some((e) => e.passed)) warn(`${failed === 3 ? '3er' : `${failed}º`} intento sin superarla`);
  }

  if (now - status.sessionStartedAt >= 2 * WINDOW_MS) {
    const first = status.ppmSamples.filter((p) => p.at < status.sessionStartedAt + WINDOW_MS).map((p) => p.ppm);
    const last = status.ppmSamples.filter((p) => p.at >= now - WINDOW_MS).map((p) => p.ppm);
    if (first.length && last.length) {
      const drop = Math.round(mean(first) - mean(last));
      if (drop >= 10) warn(`ritmo bajando: −${drop} PPM en los últimos 10 min`);
    }
  }

  if (a.kind === 'exam') {
    if (a.leftWindow > 0) warn('ha salido de la ventana del examen');
    if (a.remainingS > 0 && a.remainingS <= 60) warn('le queda 1 minuto');
  }

  if (bestPpm !== null) {
    if (status.exercisesToday.some((e) => e.ppm > bestPpm)) good('¡Nuevo récord personal!');
    else if (a.kind !== 'exam' && status.keystrokes >= MIN_KEYS && status.ppm !== null && status.ppm > bestPpm) good(`Supera su marca: ${Math.round(status.ppm)} PPM`);
  }
  if (status.exercisesToday.some((e) => e.lessonPassed)) good('Lección superada');
  return out;
}

/** Se queda con el mensaje más reciente de cada alumno del grupo; los de fuera se ignoran. */
export function mergeStatus(prev: Record<string, LiveStatus>, incoming: LiveStatus, studentIds: Set<string>): Record<string, LiveStatus> {
  if (!studentIds.has(incoming.studentId)) return prev;
  const old = prev[incoming.studentId];
  if (old && old.at >= incoming.at) return prev;
  return { ...prev, [incoming.studentId]: incoming };
}

/** Pasa las horas del alumno al reloj del profesor: su ordenador puede ir adelantado o atrasado. */
export function normalizeClock(s: LiveStatus, receivedAt: number): LiveStatus {
  const d = receivedAt - s.at;
  return {
    ...s, at: receivedAt, lastKeyAt: s.lastKeyAt === null ? null : s.lastKeyAt + d, sessionStartedAt: s.sessionStartedAt + d,
    exercisesToday: s.exercisesToday.map((e) => ({ ...e, at: e.at + d })), ppmSamples: s.ppmSamples.map((p) => ({ ...p, at: p.at + d })),
  };
}
