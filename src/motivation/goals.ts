// Objetivos del profesor: progreso y premios (plan 5, decisión 6). Funciones puras.
import type { Goal } from '../data/motivation';
import type { PracticeResult } from '../data/practice';
import { formatDuration } from '../lib/format';
import { lessonProgress, minAccuracyOf, type PassRule } from '../practice/progress';
import { countable, DEFAULT_MIN_ACCURACY } from '../practice/quality';
import { madridDay } from './streak';

export type GoalProgress = { goal: Goal; value: number; target: number; done: boolean; expired: boolean; label: string };

/** Progreso de un objetivo con las prácticas que cuentan hechas entre `startsOn` y `dueOn` (días de Madrid). */
export function goalProgress(goal: Goal, all: PracticeResult[], unlockedUpTo: number, today: string, rule: number | PassRule = DEFAULT_MIN_ACCURACY): GoalProgress {
  const results = countable(all, minAccuracyOf(rule));
  const inside = results.filter((r) => { const d = madridDay(r.createdAt); return d >= goal.startsOn && d <= goal.dueOn; });
  let value: number;
  let label: string;
  if (goal.kind === 'minutes') {
    value = Math.round(inside.reduce((a, r) => a + r.durationMs, 0) / 60_000);
    label = `${formatDuration(value * 60_000)} / ${formatDuration(goal.target * 60_000)}`;
  } else if (goal.kind === 'ppm') {
    value = inside.length ? Math.round(Math.max(...inside.map((r) => r.ppm))) : 0;
    label = `${value} / ${goal.target} PPM`;
  } else {
    const upToDue = results.filter((r) => madridDay(r.createdAt) <= goal.dueOn);
    value = lessonProgress(upToDue, unlockedUpTo, rule).slice(0, goal.target).filter((l) => l.state === 'passed').length;
    label = `${value} / ${goal.target}`;
  }
  const done = value >= goal.target;
  return { goal, value, target: goal.target, done, expired: !done && today > goal.dueOn, label };
}

export function goalRewards(progress: GoalProgress[]): { xp: number; trophies: string[]; pieces: string[] } {
  const out = { xp: 0, trophies: [] as string[], pieces: [] as string[] };
  for (const p of progress.filter((x) => x.done)) {
    if (p.goal.rewardKind === 'xp') out.xp += Number(p.goal.rewardValue) || 0;
    else if (p.goal.rewardKind === 'trophy') out.trophies.push(p.goal.rewardValue);
    else out.pieces.push(p.goal.rewardValue);
  }
  return out;
}

export function rewardLabel(goal: Goal, pieceName: (id: string) => string = (id) => id): string {
  if (goal.rewardKind === 'xp') return `Premio: ${goal.rewardValue} XP`;
  if (goal.rewardKind === 'trophy') return `Premio: Trofeo «${goal.rewardValue}»`;
  return `Premio: ${pieceName(goal.rewardValue)} para tu avatar`;
}
