// «Duelo contra el fantasma»: una frase; el coche fantasma va a la velocidad de tu récord.
import { applyKey, createSession, type TypingState } from '../practice/engine';
import { seededRandom } from '../practice/reinforcement';
import type { GameResult } from '../data/games';
import type { PracticeResult } from '../data/practice';
import type { GameModel } from './types';
import { countable, DEFAULT_MIN_ACCURACY } from '../practice/quality';
import { phrase } from './words';

export type GhostState = { typing: TypingState; elapsed: number; ghostPpm: number; ghostDoneAt: number | null; doneAt: number | null };

const MAX_MS = 5 * 60_000;
const MAX_SCORE = 1500;

/** Caracteres que lleva el fantasma. */
export const ghostPos = (s: GhostState) => Math.min(s.typing.target.length, Math.floor((s.ghostPpm * s.elapsed) / 60_000));

/** Récord del fantasma; si no hay, la mejor PPM de práctica que cuenta (precisión mínima); si tampoco, 60. */
export function ghostPpmFor(games: GameResult[], all: Pick<PracticeResult, 'ppm' | 'accuracy'>[], minAccuracy = DEFAULT_MIN_ACCURACY): number {
  const ghost = games.filter((g) => g.game === 'ghost').map((g) => g.score);
  if (ghost.length) return Math.max(...ghost);
  const results = countable(all, minAccuracy);
  if (results.length) return Math.round(Math.max(...results.map((r) => r.ppm)));
  return 60;
}

export function ghostGame(words: string[], ghostPpm: number): GameModel<GhostState> {
  const correct = (s: GhostState) => s.typing.keystrokes - s.typing.errors;
  const end = (s: GhostState) => s.doneAt ?? s.elapsed;
  return {
    start: (seed) => ({
      typing: createSession(phrase(words, seededRandom(seed), 120), { allowBackspace: false }),
      elapsed: 0, ghostPpm: Math.max(20, ghostPpm), ghostDoneAt: null, doneAt: null,
    }),
    tick(s, dt) {
      if (s.doneAt !== null) return s;
      const next = { ...s, elapsed: s.elapsed + dt };
      if (next.ghostDoneAt === null && ghostPos(next) >= s.typing.target.length) next.ghostDoneAt = next.elapsed;
      return next;
    },
    key(s, ch) {
      if (s.doneAt !== null) return s;
      const typing = applyKey(s.typing, { key: ch === '\n' ? 'Enter' : ch, at: s.elapsed });
      return { ...s, typing, doneAt: typing.finished ? s.elapsed : null };
    },
    over: (s) => s.doneAt !== null || s.elapsed >= MAX_MS,
    score: (s) => Math.min(MAX_SCORE, Math.round((correct(s) * 60_000) / Math.max(1000, end(s)))),
    level: (s) => (s.doneAt !== null && (s.ghostDoneAt === null || s.doneAt < s.ghostDoneAt) ? 1 : 0),
    accuracy: (s) => (s.typing.keystrokes ? correct(s) / s.typing.keystrokes : 0),
  };
}
