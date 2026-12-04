// Racha de días practicando, por días de Madrid (plan 5, decisión 3).
import { isoToMadrid } from '../lib/madrid';

export const madridDay = (iso: string) => isoToMadrid(iso).date;

/** 'aaaa-mm-dd' ± n días. */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function days(results: { createdAt: string }[]): Set<string> {
  return new Set(results.map((r) => madridDay(r.createdAt)));
}

/** Racha actual. Si hoy aún no ha practicado, cuenta la que acabó ayer. */
export function streakDays(results: { createdAt: string }[], today: string): number {
  const set = days(results);
  let day = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

/** La racha más larga de la historia. */
export function bestStreak(results: { createdAt: string }[]): number {
  const sorted = [...days(results)].sort();
  let best = 0;
  let run = 0;
  sorted.forEach((d, i) => {
    run = i > 0 && addDays(sorted[i - 1], 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}
