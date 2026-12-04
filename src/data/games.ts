// Partidas de los minijuegos (plan 6).
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type GameId = 'rain' | 'defense' | 'ghost' | 'office' | 'letters';
export type GameResult = {
  id: string; studentId: string; game: GameId; score: number; level: number; durationS: number; accuracy: number; createdAt: string;
};
export type NewGame = Pick<GameResult, 'game' | 'score' | 'level' | 'durationS' | 'accuracy'>;

const SELECT = 'id, student_id, game, score, level, duration_s, accuracy, created_at';
type Row = { id: string; student_id: string; game: GameId; score: number; level: number; duration_s: number; accuracy: number | string; created_at: string };
const fromRow = (r: Row): GameResult => ({
  id: r.id, studentId: r.student_id, game: r.game, score: r.score, level: r.level, durationS: r.duration_s,
  accuracy: Number(r.accuracy), createdAt: r.created_at,
});

export async function saveGame(g: NewGame, db: SupabaseClient = supabase): Promise<GameResult> {
  const { data, error } = await db.from('game_results')
    .insert({ game: g.game, score: g.score, level: g.level, duration_s: g.durationS, accuracy: g.accuracy }).select(SELECT).single();
  if (error) throw error;
  return fromRow(data as Row);
}

/** Partidas propias, de la más antigua a la más reciente. */
export async function listMyGames(db: SupabaseClient = supabase): Promise<GameResult[]> {
  const { data: u } = await db.auth.getUser();
  return listGames(u.user ? [u.user.id] : [], db);
}

/** Partidas de unos alumnos (el profesor solo recibe las de sus grupos). */
export async function listGames(studentIds: string[], db: SupabaseClient = supabase): Promise<GameResult[]> {
  if (!studentIds.length) return [];
  const { data, error } = await db.from('game_results').select(SELECT).in('student_id', studentIds).order('created_at');
  if (error) throw error;
  return (data as Row[]).map(fromRow);
}

export type GameBoardRow = { game: GameId; studentId: string; shortName: string; isMe: boolean; best: number };

/** Top 5 por juego del grupo desde `since` (más la fila propia). */
export async function gameBoard(groupId: string, since: string, db: SupabaseClient = supabase): Promise<GameBoardRow[]> {
  const { data, error } = await db.rpc('game_board', { gid: groupId, since });
  if (error) throw error;
  return (data as { game: GameId; student_id: string; short_name: string; is_me: boolean; best: number }[])
    .map((r) => ({ game: r.game, studentId: r.student_id, shortName: r.short_name, isMe: r.is_me, best: r.best }));
}
