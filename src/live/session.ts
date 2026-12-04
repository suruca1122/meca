import type { LiveActivity, LiveExercise, LiveProgress, LiveStatus } from './types';

const ACTIVE_GAP_MS = 10_000;
const RESET_MS = 30 * 60_000;
const MAX_SAMPLES = 60;

const ZERO: LiveProgress = { ppm: null, accuracy: null, progress: 0, errors: 0, keystrokes: 0 };

/** Lo que importa para avisar al profesor en el acto: el reloj del examen cambia cada segundo y no cuenta. */
function activityKey(a: LiveActivity): string {
  return JSON.stringify(a.kind === 'exam' ? { ...a, remainingS: 0 } : a);
}

/** El ejercicio en sí: en un examen, salir de la ventana no lo cambia. */
function exerciseKey(a: LiveActivity): string {
  return JSON.stringify(a.kind === 'exam' ? { kind: a.kind, title: a.title } : a);
}

export type LiveSession = ReturnType<typeof createLiveSession>;

/** Sesión en vivo del alumno: lo que hace, su ritmo y lo que lleva hecho. Se reinicia tras 30 minutos sin actividad. */
export function createLiveSession(now: () => number = Date.now) {
  let activity: LiveActivity = { kind: 'home' };
  let progress = ZERO;
  let sessionStartedAt = now();
  let lastActivityAt = sessionStartedAt;
  let lastKeyAt: number | null = null;
  let activeMs = 0;
  let exercises: LiveExercise[] = [];
  let samples: { at: number; ppm: number }[] = [];
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());

  function touch(t: number) {
    if (t - lastActivityAt > RESET_MS) {
      sessionStartedAt = t;
      lastKeyAt = null;
      activeMs = 0;
      exercises = [];
      samples = [];
    }
    lastActivityAt = t;
  }

  return {
    setActivity(a: LiveActivity) {
      const changed = activityKey(a) !== activityKey(activity);
      touch(now());
      if (exerciseKey(a) !== exerciseKey(activity)) progress = ZERO;
      activity = a;
      if (changed) notify();
    },
    key() {
      const t = now();
      touch(t);
      if (lastKeyAt !== null && t - lastKeyAt <= ACTIVE_GAP_MS) activeMs += t - lastKeyAt;
      lastKeyAt = t;
    },
    progress(p: LiveProgress) {
      const t = now();
      touch(t);
      progress = p;
      if (p.ppm === null) return;
      const last = samples[samples.length - 1];
      if (last && Math.floor(last.at / 60_000) === Math.floor(t / 60_000)) samples[samples.length - 1] = { at: t, ppm: p.ppm };
      else samples = [...samples, { at: t, ppm: p.ppm }].slice(-MAX_SAMPLES);
    },
    exerciseDone(r: Omit<LiveExercise, 'at'>) {
      const t = now();
      touch(t);
      exercises = [...exercises, { ...r, at: t }];
      notify();
    },
    snapshot(studentId: string): LiveStatus {
      return {
        studentId, at: now(), activity, ...progress, lastKeyAt, sessionStartedAt, activeMs,
        exercisesToday: exercises, ppmSamples: samples,
      };
    },
    /** Avisa al cambiar de actividad o terminar un ejercicio. */
    subscribe(l: () => void) {
      listeners.add(l);
      return () => { listeners.delete(l); };
    },
  };
}

/** La sesión de la app. */
export const liveSession = createLiveSession();
