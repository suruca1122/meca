// «Defiende la base»: oleadas de invasores con palabras; cada palabra acertada derriba a uno. Tres escudos.
import { seededRandom } from '../practice/reinforcement';
import { nextLane, type GameModel } from './types';

export type Invader = { id: number; word: string; y: number; x: number };
export type DefenseState = {
  seed: number; wave: number; queue: number; invaders: Invader[]; typed: string; target: number | null;
  shields: number; score: number; keys: number; errors: number; nextIn: number; spawned: number;
};

const SHIELDS = 3;
const RELEASE_MS = 1500;
const KILL = 10;
const WAVE_BONUS = 50;
const waveSize = (n: number) => 3 + 2 * n;
const waveSpeed = (n: number) => 0.05 + 0.01 * n;

export function defenseGame(words: string[]): GameModel<DefenseState> {
  const release = (s: DefenseState): DefenseState => {
    if (s.queue <= 0) return s;
    const r = seededRandom(s.seed * 17 + s.spawned);
    const onScreen = new Set(s.invaders.map((i) => i.word));
    const free = words.filter((w) => !onScreen.has(w));
    const pool = free.length ? free : words;
    const word = pool[Math.floor(r() * pool.length)];
    return {
      ...s, queue: s.queue - 1, spawned: s.spawned + 1, nextIn: RELEASE_MS,
      invaders: [...s.invaders, { id: s.spawned + 1, word, y: 0, x: nextLane(s.invaders.at(-1)?.x, r()) }],
    };
  };
  const nextWave = (s: DefenseState): DefenseState => {
    if (s.queue > 0 || s.invaders.length > 0 || s.shields <= 0) return s;
    const wave = s.wave + 1;
    return release({ ...s, wave, queue: waveSize(wave), score: s.score + WAVE_BONUS, typed: '', target: null });
  };
  const lowest = (inv: Invader[], prefix: string) =>
    inv.filter((i) => i.word.startsWith(prefix)).sort((a, b) => b.y - a.y)[0] ?? null;

  return {
    start: (seed) => release({
      seed, wave: 1, queue: waveSize(1), invaders: [], typed: '', target: null, shields: SHIELDS,
      score: 0, keys: 0, errors: 0, nextIn: RELEASE_MS, spawned: 0,
    }),
    tick(s, dt) {
      if (s.shields <= 0) return s;
      const moved = s.invaders.map((i) => ({ ...i, y: i.y + (waveSpeed(s.wave) * dt) / 1000 }));
      const landed = moved.filter((i) => i.y >= 1);
      let next: DefenseState = {
        ...s, invaders: moved.filter((i) => i.y < 1), shields: Math.max(0, s.shields - landed.length), nextIn: s.nextIn - dt,
        ...(landed.some((i) => i.id === s.target) ? { typed: '', target: null } : {}),
      };
      if (next.nextIn <= 0 && next.queue > 0) next = release(next);
      return nextWave(next);
    },
    key(s, ch) {
      if (s.shields <= 0) return s;
      const typed = s.typed + ch;
      const t = lowest(s.invaders, typed);
      if (!t) return { ...s, keys: s.keys + 1, errors: s.errors + 1, typed: '', target: null };
      if (t.word === typed) {
        return nextWave({ ...s, keys: s.keys + 1, typed: '', target: null, score: s.score + KILL, invaders: s.invaders.filter((i) => i.id !== t.id) });
      }
      return { ...s, keys: s.keys + 1, typed, target: t.id };
    },
    over: (s) => s.shields <= 0,
    score: (s) => s.score,
    level: (s) => s.wave,
    accuracy: (s) => (s.keys ? (s.keys - s.errors) / s.keys : 0),
  };
}
