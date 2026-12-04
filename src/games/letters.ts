// «Letra a letra»: una letra suelta; cada vez hay menos tiempo. Tres fallos y se acaba.
import { seededRandom } from '../practice/reinforcement';
import type { GameModel } from './types';

export type LettersState = {
  seed: number; step: number; current: string; limit: number; left: number; hits: number; misses: number;
};

const START_MS = 2000;
const MIN_MS = 600;
const MAX_MISSES = 3;

export function lettersGame(letters: string[]): GameModel<LettersState> {
  const pick = (seed: number, step: number, prev?: string) => {
    const r = seededRandom(seed * 7919 + step);
    let c = letters[Math.floor(r() * letters.length)];
    if (letters.length > 1) while (c === prev) c = letters[Math.floor(r() * letters.length)];
    return c;
  };
  const advance = (s: LettersState, hit: boolean): LettersState => {
    const limit = hit ? Math.max(MIN_MS, Math.round(s.limit * 0.95)) : s.limit;
    const step = s.step + 1;
    return {
      ...s, step, current: pick(s.seed, step, s.current), limit, left: limit,
      hits: s.hits + (hit ? 1 : 0), misses: s.misses + (hit ? 0 : 1),
    };
  };
  return {
    start: (seed) => ({ seed, step: 0, current: pick(seed, 0), limit: START_MS, left: START_MS, hits: 0, misses: 0 }),
    tick: (s, dt) => (s.misses >= MAX_MISSES ? s : s.left - dt <= 0 ? advance(s, false) : { ...s, left: s.left - dt }),
    key: (s, ch) => (s.misses >= MAX_MISSES ? s : advance(s, ch === s.current)),
    over: (s) => s.misses >= MAX_MISSES,
    score: (s) => s.hits,
    level: () => 0,
    accuracy: (s) => (s.hits + s.misses ? s.hits / (s.hits + s.misses) : 0),
  };
}
