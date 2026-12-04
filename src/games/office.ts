// «La oficina»: llegan documentos a la bandeja cada vez más deprisa; con 5 sin escribir, se acaba.
import { seededRandom } from '../practice/reinforcement';
import type { GameModel } from './types';

export type OfficeState = {
  seed: number; tray: string[]; pos: number; score: number; keys: number; errors: number;
  nextIn: number; every: number; arrived: number; done: number;
};

const FIRST_EVERY = 6000;
const MIN_EVERY = 2500;
export const OFFICE_MAX_TRAY = 5;

export function officeGame(docs: string[]): GameModel<OfficeState> {
  const arrive = (s: OfficeState): OfficeState => {
    const r = seededRandom(s.seed * 13 + s.arrived);
    const fresh = docs.filter((d) => !s.tray.includes(d));
    const pool = fresh.length ? fresh : docs;
    return { ...s, tray: [...s.tray, pool[Math.floor(r() * pool.length)]], arrived: s.arrived + 1 };
  };
  const full = (s: OfficeState) => s.tray.length >= OFFICE_MAX_TRAY;
  return {
    start: (seed) => arrive({ seed, tray: [], pos: 0, score: 0, keys: 0, errors: 0, nextIn: FIRST_EVERY, every: FIRST_EVERY, arrived: 0, done: 0 }),
    tick(s, dt) {
      if (full(s)) return s;
      let next = { ...s, nextIn: s.nextIn - dt };
      if (next.nextIn <= 0) {
        const every = Math.max(MIN_EVERY, Math.round(next.every * 0.96));
        next = arrive({ ...next, every, nextIn: next.nextIn + every });
      }
      return next;
    },
    key(s, ch) {
      if (full(s) || !s.tray.length) return s;
      const doc = s.tray[0];
      if (ch !== doc[s.pos]) return { ...s, keys: s.keys + 1, errors: s.errors + 1 };
      const pos = s.pos + 1;
      if (pos < doc.length) return { ...s, keys: s.keys + 1, pos };
      return { ...s, keys: s.keys + 1, pos: 0, tray: s.tray.slice(1), score: s.score + doc.length, done: s.done + 1 };
    },
    over: full,
    score: (s) => s.score,
    level: () => 0,
    accuracy: (s) => (s.keys ? (s.keys - s.errors) / s.keys : 0),
  };
}
