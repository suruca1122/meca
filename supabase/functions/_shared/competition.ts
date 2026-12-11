// Competición entre grupos y centros (diseño 2026-12-11-competicion): cálculos puros compartidos por la web y
// las funciones del servidor. No importa nada, para que funcione igual en Vite y en Deno.

export const DURATIONS_S = [60, 120, 180, 300] as const;
export const DEFAULT_DURATION_S = 180;
export const MIN_RIDERS = 2;
export const MAX_RIDERS = 50;
/** La salida se da 10 s después de pulsar «Dar la salida». */
export const START_DELAY_MS = 10_000;
/** Cada cuánto guarda el puesto lo escrito. */
export const SAVE_MS = 2_000;
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Texto suficiente para 5 minutos a 300 PPM, para que nadie lo termine antes de tiempo. */
export const RACE_TEXT_MIN_CHARS = 1500 * 5;
/** Cada error resta una palabra (5 pulsaciones), igual que en src/practice/quality.ts. */
const NET_ERROR_COST = 5;

export function newScreenCode(random: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[Math.min(CODE_ALPHABET.length - 1, Math.floor(random() * CODE_ALPHABET.length))];
  return code;
}

export function repeatText(text: string, minChars: number): string {
  const t = text.trim();
  if (!t) return '';
  let out = t;
  while (out.length < minChars) out += ` ${t}`;
  return out;
}

export function netPpm(keystrokes: number, errors: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  return Math.max(0, Math.round(((keystrokes - NET_ERROR_COST * errors) * 60_000) / elapsedMs));
}

export function accuracyOf(keystrokes: number, errors: number): number {
  return keystrokes === 0 ? 1 : (keystrokes - errors) / keystrokes;
}

export type RoundPhase = 'ready' | 'countdown' | 'racing' | 'finished';

export function roundPhase(r: { startsAt: string | null; endsAt: string | null }, serverNow: number): RoundPhase {
  if (!r.startsAt || !r.endsAt) return 'ready';
  if (serverNow < Date.parse(r.startsAt)) return 'countdown';
  return serverNow < Date.parse(r.endsAt) ? 'racing' : 'finished';
}

export type Score = { studentId: string; netPpm: number; accuracy: number; errors: number; disqualified?: boolean };
export type Ranked<T extends Score> = T & { position: number };
export type Scoring = 'last_round' | 'best';

const compare = (a: Score, b: Score) => b.netPpm - a.netPpm || b.accuracy - a.accuracy || a.errors - b.errors;

/** Clasificación sin descalificados; los empates (mismas PPM netas, precisión y errores) comparten puesto: 1, 2, 2, 4. */
export function rank<T extends Score>(rows: T[]): Ranked<T>[] {
  const sorted = rows.filter((r) => !r.disqualified).sort(compare);
  const out: Ranked<T>[] = [];
  sorted.forEach((r, i) => {
    const prev = out[i - 1];
    out.push({ ...r, position: prev && compare(prev, r) === 0 ? prev.position : i + 1 });
  });
  return out;
}

export function finalStanding<T extends Score>(rounds: { position: number; entries: T[] }[], scoring: Scoring): Ranked<T>[] {
  if (rounds.length === 0) return [];
  if (scoring === 'last_round') return rank([...rounds].sort((a, b) => b.position - a.position)[0].entries);
  const best = new Map<string, T>();
  for (const r of rounds) {
    for (const e of r.entries) {
      if (e.disqualified) continue;
      const cur = best.get(e.studentId);
      if (!cur || compare(e, cur) < 0) best.set(e.studentId, e);
    }
  }
  return rank([...best.values()]);
}

/** Los N primeros de una ronda; si hay empate en el puesto N, entran todos los empatados. */
export function topN<T extends Score>(rows: T[], n: number): string[] {
  return rank(rows).filter((r) => r.position <= n).map((r) => r.studentId);
}

export function notYetRun(members: string[], rounds: { entries: { studentId: string }[] }[]): string[] {
  const ran = new Set(rounds.flatMap((r) => r.entries.map((e) => e.studentId)));
  return members.filter((m) => !ran.has(m));
}
