// Qué celebrar al terminar una práctica (plan 5): trofeos, nivel, récord y objetivos, en una sola lista.
import type { Motivation } from './summary';
import { TROPHIES } from './trophies';

export type Achievement = { kind: 'trophy' | 'level' | 'record' | 'goal'; text: string };
/** `goalsDone`: objetivos cumplidos, id → título. */
export type MotivationSnapshot = { trophies: Set<string>; level: number; bestPpm: number | null; goalsDone: Map<string, string> };

export function snapshotOf(m: Motivation): MotivationSnapshot {
  return {
    trophies: new Set(m.trophies), level: m.level.level, bestPpm: m.bestPpm,
    goalsDone: new Map(m.goals.filter((g) => g.done).map((g) => [g.goal.id, g.goal.title])),
  };
}

export function achievementsOf(before: MotivationSnapshot, after: MotivationSnapshot): Achievement[] {
  const out: Achievement[] = [];
  for (const t of TROPHIES) {
    if (after.trophies.has(t.id) && !before.trophies.has(t.id)) out.push({ kind: 'trophy', text: `¡Trofeo nuevo: ${t.name}!` });
  }
  if (after.level > before.level) out.push({ kind: 'level', text: `¡Subes a nivel ${after.level}!` });
  if (before.bestPpm !== null && after.bestPpm !== null && after.bestPpm > before.bestPpm) {
    out.push({ kind: 'record', text: `¡Nuevo récord personal: ${Math.round(after.bestPpm)} PPM!` });
  }
  for (const [id, title] of after.goalsDone) {
    if (!before.goalsDone.has(id)) out.push({ kind: 'goal', text: `¡Objetivo cumplido: ${title}!` });
  }
  return out;
}
