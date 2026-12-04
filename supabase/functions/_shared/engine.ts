// Motor de escritura puro, compartido por la web (Vite) y las funciones del servidor (Deno); no importa nada: estado + tecla → estado nuevo. La pantalla solo lo dibuja.
// Se compara el carácter escrito (event.key), no la tecla física (apartado 10.2 de la spec).

export type KeyInput = { key: string; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean; at: number };

export type TypingState = {
  target: string;
  typed: string;
  marks: ('ok' | 'error')[];
  keystrokes: number;
  errors: number;
  keyErrors: Record<string, number>;
  firstAt: number | null;
  lastAt: number | null;
  finished: boolean;
  allowBackspace: boolean;
};

export function createSession(target: string, opts: { allowBackspace?: boolean } = {}): TypingState {
  return {
    target, typed: '', marks: [], keystrokes: 0, errors: 0, keyErrors: {},
    firstAt: null, lastAt: null, finished: target.length === 0, allowBackspace: opts.allowBackspace ?? true,
  };
}

/** Teclas que escriben o borran. AltGr en Windows llega como Ctrl+Alt y sí escribe. */
export function isTypingKey(e: KeyInput): boolean {
  if (e.metaKey || (e.ctrlKey && !e.altKey)) return false;
  return e.key === 'Enter' || e.key === 'Backspace' || [...e.key].length === 1;
}

export function applyKey(s: TypingState, e: KeyInput): TypingState {
  if (s.finished || !isTypingKey(e)) return s;
  if (e.key === 'Backspace') {
    if (!s.allowBackspace || s.typed.length === 0) return s;
    return { ...s, typed: s.typed.slice(0, -1), marks: s.marks.slice(0, -1) };
  }
  const ch = e.key === 'Enter' ? '\n' : e.key;
  const expected = s.target[s.typed.length];
  const ok = ch === expected;
  const typed = s.typed + ch;
  return {
    ...s,
    typed,
    marks: [...s.marks, ok ? 'ok' : 'error'],
    keystrokes: s.keystrokes + 1,
    errors: s.errors + (ok ? 0 : 1),
    keyErrors: ok ? s.keyErrors : { ...s.keyErrors, [expected]: (s.keyErrors[expected] ?? 0) + 1 },
    firstAt: s.firstAt ?? e.at,
    lastAt: e.at,
    finished: typed.length >= s.target.length,
  };
}

export function stats(s: TypingState, now: number): { ppm: number; accuracy: number; errors: number; elapsedMs: number; progress: number } {
  const end = s.finished ? s.lastAt : now;
  const elapsedMs = s.firstAt === null || end === null ? 0 : Math.max(0, end - s.firstAt);
  const ppm = elapsedMs < 1000 ? 0 : Math.round((s.keystrokes * 60000) / elapsedMs * 10) / 10;
  const accuracy = s.keystrokes === 0 ? 1 : (s.keystrokes - s.errors) / s.keystrokes;
  return { ppm, accuracy, errors: s.errors, elapsedMs, progress: s.target.length ? s.typed.length / s.target.length : 1 };
}
