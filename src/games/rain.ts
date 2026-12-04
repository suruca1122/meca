// «Lluvia de palabras»: caen palabras cada vez más deprisa; tres vidas.
import { seededRandom } from '../practice/reinforcement';
import { nextLane, type GameModel } from './types';

export type Drop = { id: number; word: string; y: number; x?: number };
export type RainState = {
  seed: number; drops: Drop[]; typed: string; target: number | null; lives: number; score: number;
  keys: number; errors: number; nextIn: number; spawnEvery: number; speed: number; spawned: number;
};

const LIVES = 3;
const FIRST_EVERY = 2200;
const MIN_EVERY = 800;
const FIRST_SPEED = 0.08; // fracción de la altura por segundo

export function rainGame(words: string[]): GameModel<RainState> {
  const spawn = (s: RainState): RainState => {
    const r = seededRandom(s.seed * 31 + s.spawned);
    const onScreen = new Set(s.drops.map((d) => d.word));
    const free = words.filter((w) => !onScreen.has(w));
    const pool = free.length ? free : words;
    const word = pool[Math.floor(r() * pool.length)];
    return {
      ...s, drops: [...s.drops, { id: s.spawned + 1, word, y: 0, x: nextLane(s.drops.at(-1)?.x, r()) }], spawned: s.spawned + 1,
      spawnEvery: Math.max(MIN_EVERY, s.spawnEvery * 0.96), speed: s.speed * 1.03,
    };
  };
  const lowest = (drops: Drop[], prefix: string) =>
    drops.filter((d) => d.word.startsWith(prefix)).sort((a, b) => b.y - a.y)[0] ?? null;

  return {
    start: (seed) => spawn({
      seed, drops: [], typed: '', target: null, lives: LIVES, score: 0, keys: 0, errors: 0,
      nextIn: FIRST_EVERY, spawnEvery: FIRST_EVERY, speed: FIRST_SPEED, spawned: 0,
    }),
    tick(s, dt) {
      if (s.lives <= 0) return s;
      const moved = s.drops.map((d) => ({ ...d, y: d.y + (s.speed * dt) / 1000 }));
      const landed = moved.filter((d) => d.y >= 1);
      const drops = moved.filter((d) => d.y < 1);
      const lostTarget = landed.some((d) => d.id === s.target);
      let next: RainState = {
        ...s, drops, lives: Math.max(0, s.lives - landed.length), nextIn: s.nextIn - dt,
        ...(lostTarget ? { typed: '', target: null } : {}),
      };
      if (next.lives > 0 && next.nextIn <= 0) next = { ...spawn(next), nextIn: next.nextIn + next.spawnEvery };
      return next;
    },
    key(s, ch) {
      if (s.lives <= 0) return s;
      const typed = s.typed + ch;
      const t = lowest(s.drops, typed);
      if (!t) return { ...s, keys: s.keys + 1, errors: s.errors + 1, typed: '', target: null };
      if (t.word === typed) {
        return { ...s, keys: s.keys + 1, typed: '', target: null, score: s.score + t.word.length, drops: s.drops.filter((d) => d.id !== t.id) };
      }
      return { ...s, keys: s.keys + 1, typed, target: t.id };
    },
    over: (s) => s.lives <= 0,
    score: (s) => s.score,
    level: () => 0,
    accuracy: (s) => (s.keys ? (s.keys - s.errors) / s.keys : 0),
  };
}
