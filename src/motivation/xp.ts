// Experiencia (XP) y nivel de piloto (plan 5, decisiones 1 y 2). No se guardan: se recalculan con las prácticas.
import type { PracticeResult } from '../data/practice';

const MAX_MINUTES = 30;
export const RECORD_BONUS = 50;

function accuracyFactor(a: number): number {
  if (a >= 0.98) return 1.5;
  if (a >= 0.95) return 1.2;
  if (a >= 0.9) return 1;
  return 0.5;
}

/** XP de una práctica. `previousBest`: mejor PPM antes de ella (null si es la primera). */
export function practiceXp(r: Pick<PracticeResult, 'durationMs' | 'accuracy' | 'ppm'>, previousBest: number | null): number {
  const minutes = Math.min(MAX_MINUTES, r.durationMs / 60_000);
  const base = Math.round(minutes * 10 * accuracyFactor(r.accuracy));
  return base + (previousBest !== null && r.ppm > previousBest ? RECORD_BONUS : 0);
}

/** XP de todas las prácticas, en orden de fecha, más los XP de premios. */
export function totalXp(results: PracticeResult[], bonusXp = 0): number {
  let best: number | null = null;
  let xp = bonusXp;
  for (const r of [...results].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    xp += practiceXp(r, best);
    best = best === null ? r.ppm : Math.max(best, r.ppm);
  }
  return xp;
}

export const levelNeed = (level: number) => 500 + 250 * (level - 1);

/** Nivel alcanzado, XP dentro del nivel y XP que pide el nivel para pasar al siguiente. */
export function levelOf(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let rest = Math.max(0, xp);
  while (rest >= levelNeed(level)) {
    rest -= levelNeed(level);
    level++;
  }
  return { level, into: rest, need: levelNeed(level) };
}

/** XP total que hace falta para llegar a un nivel. */
export function xpForLevel(level: number): number {
  let xp = 0;
  for (let l = 1; l < level; l++) xp += levelNeed(l);
  return xp;
}
