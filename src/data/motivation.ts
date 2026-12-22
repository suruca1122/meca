// Datos de la motivación (plan 5): ajustes de comparación, objetivos, avatar y tablero del grupo.
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type Comparison = 'none' | 'ppm' | 'improvement';
/**
 * `minAccuracy`: precisión mínima (0,80–0,98) para superar un ejercicio y que la práctica cuente.
 * `lessonMinPpm`: velocidad mínima para superar un ejercicio de lección; null = la del 5 de la evaluación, 0 = sin mínimo.
 */
export type GroupSettings = { comparison: Comparison; showCars: boolean; minAccuracy: number; lessonMinPpm: number | null };
export const DEFAULT_SETTINGS: GroupSettings = { comparison: 'improvement', showCars: false, minAccuracy: 0.9, lessonMinPpm: null };

export async function getGroupSettings(groupId: string, db: SupabaseClient = supabase): Promise<GroupSettings> {
  const { data, error } = await db.from('group_settings').select('comparison, show_cars, min_accuracy, lesson_min_ppm').eq('group_id', groupId).maybeSingle();
  if (error) throw error;
  return data
    ? { comparison: data.comparison, showCars: data.show_cars, minAccuracy: data.min_accuracy / 100, lessonMinPpm: data.lesson_min_ppm ?? null }
    : { ...DEFAULT_SETTINGS };
}

export async function saveGroupSettings(groupId: string, s: GroupSettings, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('group_settings')
    .upsert({ group_id: groupId, comparison: s.comparison, show_cars: s.showCars, min_accuracy: Math.round(s.minAccuracy * 100), lesson_min_ppm: s.lessonMinPpm }, { onConflict: 'group_id' });
  if (error) throw error;
}

export type GoalKind = 'minutes' | 'ppm' | 'lessons';
export type RewardKind = 'xp' | 'trophy' | 'piece';
export type Goal = {
  id: string; groupId: string; title: string; kind: GoalKind; target: number;
  startsOn: string; dueOn: string; rewardKind: RewardKind; rewardValue: string;
};

type GoalRow = {
  id: string; group_id: string; title: string; kind: GoalKind; target: number;
  starts_on: string; due_on: string; reward_kind: RewardKind; reward_value: string;
};
const GOAL_SELECT = 'id, group_id, title, kind, target, starts_on, due_on, reward_kind, reward_value';
const toGoal = (r: GoalRow): Goal => ({
  id: r.id, groupId: r.group_id, title: r.title, kind: r.kind, target: r.target,
  startsOn: r.starts_on, dueOn: r.due_on, rewardKind: r.reward_kind, rewardValue: r.reward_value,
});

export async function listGoals(groupId: string, db: SupabaseClient = supabase): Promise<Goal[]> {
  const { data, error } = await db.from('goals').select(GOAL_SELECT).eq('group_id', groupId).order('due_on').order('created_at');
  if (error) throw error;
  return (data as GoalRow[]).map(toGoal);
}

export async function saveGoal(g: Omit<Goal, 'id'> & { id?: string }, db: SupabaseClient = supabase): Promise<Goal> {
  const row = {
    group_id: g.groupId, title: g.title.trim(), kind: g.kind, target: g.target, starts_on: g.startsOn, due_on: g.dueOn,
    reward_kind: g.rewardKind, reward_value: g.rewardValue.trim(),
  };
  const q = g.id ? db.from('goals').update(row).eq('id', g.id) : db.from('goals').insert(row);
  const { data, error } = await q.select(GOAL_SELECT).single();
  if (error) throw error;
  return toGoal(data as GoalRow);
}

export async function deleteGoal(id: string, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('goals').delete().eq('id', id);
  if (error) throw error;
}

/** `body` y `skin` llegaron después: un avatar antiguo puede no tenerlos (resolveAvatar los rellena). */
export type AvatarConfig = { body: string; skin: string; helmet: string; car: string; visor: string; sticker: string; accessory: string; trail: string; upgrade: string };

export async function getAvatar(studentId: string, db: SupabaseClient = supabase): Promise<AvatarConfig | null> {
  const { data, error } = await db.from('avatars').select('config').eq('student_id', studentId).maybeSingle();
  if (error) throw error;
  return (data?.config as AvatarConfig | undefined) ?? null;
}

/** Avatares de varios alumnos (para el profesor). */
export async function listAvatars(studentIds: string[], db: SupabaseClient = supabase): Promise<Record<string, AvatarConfig>> {
  if (studentIds.length === 0) return {};
  const { data, error } = await db.from('avatars').select('student_id, config').in('student_id', studentIds);
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((r) => [r.student_id, r.config as AvatarConfig]));
}

export async function saveAvatar(config: AvatarConfig, db: SupabaseClient = supabase): Promise<void> {
  const { data: u } = await db.auth.getUser();
  const { error } = await db.from('avatars').upsert({ student_id: u.user?.id, config }, { onConflict: 'student_id' });
  if (error) throw error;
}

export type BoardRow = { studentId: string; shortName: string; isMe: boolean; rankingValue: number | null; results: [number, number][] | null };

export async function groupBoard(groupId: string, since: string, weekStart: string, db: SupabaseClient = supabase): Promise<BoardRow[]> {
  const { data, error } = await db.rpc('group_board', { gid: groupId, since, week_start: weekStart });
  if (error) throw error;
  return (data as { student_id: string; short_name: string; is_me: boolean; ranking_value: number | string | null; results: [number | string, number][] | null }[])
    .map((r) => ({
      studentId: r.student_id, shortName: r.short_name, isMe: r.is_me,
      rankingValue: r.ranking_value === null ? null : Number(r.ranking_value),
      results: r.results ? r.results.map(([p, e]) => [Number(p), Number(e)] as [number, number]) : null,
    }));
}
