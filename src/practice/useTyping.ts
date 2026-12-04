import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { applyKey, createSession, stats, type KeyInput, type TypingState } from './engine';

export type FinishedPractice = { startedAt: string; durationMs: number; keystrokes: number; errors: number; keyErrors: Record<string, number> };

/** Sesión de escritura sobre el motor puro, con reloj de 250 ms y aviso único al terminar. */
export function useTyping(
  text: string, allowBackspace: boolean, onFinish: (r: FinishedPractice) => void,
  opts: { clock?: () => number; replay?: KeyInput[] } = {},
) {
  const clock = opts.clock ?? (() => performance.now());
  const [state, dispatch] = useReducer(
    (s: TypingState, e: KeyInput | { reset: true }) => ('reset' in e ? createSession(text, { allowBackspace }) : applyKey(s, e)),
    undefined,
    () => (opts.replay ?? []).reduce(applyKey, createSession(text, { allowBackspace })),
  );
  const clockRef = useRef(clock);
  clockRef.current = clock;
  const [now, setNow] = useState(() => clock());
  const startedAt = useRef<string | null>(null);
  const reported = useRef(false);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  useEffect(() => {
    if (state.firstAt === null || state.finished) return;
    const t = setInterval(() => setNow(clockRef.current()), 250);
    return () => clearInterval(t);
  }, [state.firstAt, state.finished]);

  useEffect(() => {
    if (!state.finished || reported.current || state.firstAt === null) return;
    reported.current = true;
    const s = stats(state, clockRef.current());
    finishRef.current({
      startedAt: startedAt.current ?? new Date().toISOString(),
      durationMs: Math.max(1000, Math.round(s.elapsedMs)),
      keystrokes: state.keystrokes,
      errors: state.errors,
      keyErrors: state.keyErrors,
    });
  }, [state]);

  const press = useCallback((e: KeyInput) => {
    if (startedAt.current === null && e.key !== 'Backspace') startedAt.current = new Date().toISOString();
    dispatch(e);
  }, []);

  const reset = useCallback(() => {
    startedAt.current = null;
    reported.current = false;
    dispatch({ reset: true });
  }, []);

  return { state, stats: stats(state, now), press, reset };
}
