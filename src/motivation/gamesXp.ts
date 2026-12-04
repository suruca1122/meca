// XP de los minijuegos (plan 6): 5 por minuto (máx. 25) + 20 por récord del juego; máximo 100 al día.
import type { GameId, GameResult } from '../data/games';
import { madridDay } from './streak';

export const GAME_RECORD_BONUS = 20;
export const GAMES_DAILY_CAP = 100;

export function gameXp(g: Pick<GameResult, 'durationS' | 'score'>, previousBest: number | null): number {
  const base = Math.min(25, Math.round((g.durationS / 60) * 5));
  return base + (previousBest !== null && g.score > previousBest ? GAME_RECORD_BONUS : 0);
}

/** XP de todas las partidas, en orden de fecha, con el tope diario. */
export function gamesXp(games: GameResult[], cap = GAMES_DAILY_CAP): number {
  const best: Partial<Record<GameId, number>> = {};
  const perDay = new Map<string, number>();
  for (const g of [...games].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const day = madridDay(g.createdAt);
    perDay.set(day, (perDay.get(day) ?? 0) + gameXp(g, best[g.game] ?? null));
    best[g.game] = Math.max(best[g.game] ?? 0, g.score);
  }
  let xp = 0;
  for (const v of perDay.values()) xp += Math.min(cap, v);
  return xp;
}

export function bestScores(games: GameResult[]): Partial<Record<GameId, number>> {
  const out: Partial<Record<GameId, number>> = {};
  for (const g of games) out[g.game] = Math.max(out[g.game] ?? 0, g.score);
  return out;
}
