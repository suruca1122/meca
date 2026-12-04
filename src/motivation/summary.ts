// Resumen de la motivación de un alumno a partir de su contexto. Lo usan el inicio, el avatar y las celebraciones.
import type { StudentContext } from '../student/context';
import { lessonProgress, type LessonStatus } from '../practice/progress';
import { unlockedPieces } from './avatar';
import { goalProgress, goalRewards, type GoalProgress } from './goals';
import { raceStanding } from './race';
import { streakDays } from './streak';
import { gamesXp } from './gamesXp';
import { earnedTrophies } from './trophies';
import { levelOf, totalXp } from './xp';

export type MotivationCtx = Pick<StudentContext, 'results' | 'unlockedUpTo' | 'exams' | 'goals' | 'gradeConfig' | 'period'> & Partial<Pick<StudentContext, 'games'>>;

export type Motivation = {
  xp: number; level: { level: number; into: number; need: number }; streak: number;
  bestPpm: number | null; precision: number | null; lessons: LessonStatus[];
  trophies: Set<string>; goalTrophies: string[]; goals: GoalProgress[];
  pieces: Set<string>; race: ReturnType<typeof raceStanding>;
};

export function motivationOf(ctx: MotivationCtx, today: string): Motivation {
  const { results } = ctx;
  const lessons = lessonProgress(results, ctx.unlockedUpTo);
  const goals = ctx.goals.map((g) => goalProgress(g, results, ctx.unlockedUpTo, today));
  const rewards = goalRewards(goals);
  const games = ctx.games ?? [];
  const xp = totalXp(results, rewards.xp + gamesXp(games));
  const level = levelOf(xp);
  const trophies = earnedTrophies({ results, lessons, exams: ctx.exams, today, games });
  const last10 = [...results].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);
  return {
    xp, level, streak: streakDays(results, today),
    bestPpm: results.length ? Math.max(...results.map((r) => r.ppm)) : null,
    precision: last10.length ? last10.reduce((a, r) => a + r.accuracy, 0) / last10.length : null,
    lessons, trophies, goalTrophies: rewards.trophies, goals,
    pieces: unlockedPieces(level.level, trophies, rewards.pieces),
    race: raceStanding(results, ctx.gradeConfig, ctx.period),
  };
}

/** Nivel de piloto de un alumno visto por el profesor (sus prácticas + XP de objetivos cumplidos y de juegos). */
export function pilotLevel(
  results: StudentContext['results'], goals: StudentContext['goals'], unlockedUpTo: number, today: string, games: StudentContext['games'] = [],
): { level: number; into: number; need: number; xp: number } {
  const bonus = goalRewards(goals.map((g) => goalProgress(g, results, unlockedUpTo, today))).xp + gamesXp(games);
  const xp = totalXp(results, bonus);
  return { ...levelOf(xp), xp };
}
