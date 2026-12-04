import type { SupabaseClient } from '@supabase/supabase-js';
import type { EvalMethod, GradeConfig, Level } from '@shared/grade';
import { supabase } from '../lib/supabase';

export type EvaluationConfig = {
  id: string; groupId: string; ordinal: number; name: string; startsOn: string | null; endsOn: string | null;
  config: GradeConfig; method: EvalMethod; customized: boolean;
};

type Tables = { min_ppm: number[]; allowed_errors: number[]; penalty: number | string };
const toConfig = (r: Tables): GradeConfig => ({ minPpm: r.min_ppm, allowedErrors: r.allowed_errors, penalty: Number(r.penalty) });
const fromConfig = (c: GradeConfig) => ({ min_ppm: c.minPpm, allowed_errors: c.allowedErrors, penalty: c.penalty });

export async function listEvaluations(groupId: string, db: SupabaseClient = supabase): Promise<EvaluationConfig[]> {
  const { data, error } = await db.from('evaluations')
    .select('id, group_id, ordinal, name, starts_on, ends_on, min_ppm, allowed_errors, penalty, method, customized')
    .eq('group_id', groupId).order('ordinal');
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id, groupId: r.group_id, ordinal: r.ordinal, name: r.name, startsOn: r.starts_on, endsOn: r.ends_on,
    config: toConfig(r), method: r.method, customized: r.customized,
  }));
}

export async function saveEvaluationConfig(
  id: string, v: { config: GradeConfig; method: EvalMethod; startsOn?: string | null; endsOn?: string | null }, db: SupabaseClient = supabase,
): Promise<void> {
  const dates = v.startsOn === undefined ? {} : { starts_on: v.startsOn, ends_on: v.endsOn ?? null };
  const { data, error } = await db.from('evaluations').update({ ...fromConfig(v.config), method: v.method, ...dates }).eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('No tienes permiso para hacer esto');
}

export async function resetEvaluation(id: string, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.rpc('reset_evaluation_to_defaults', { eid: id });
  if (error) throw error;
}

/** Valores del centro de un nivel: [1ª, 2ª, 3ª evaluación]. */
export async function listDefaults(level: Level, db: SupabaseClient = supabase): Promise<GradeConfig[]> {
  const { data, error } = await db.from('grade_defaults').select('ordinal, min_ppm, allowed_errors, penalty').eq('level', level).order('ordinal');
  if (error) throw error;
  return (data ?? []).map(toConfig);
}

export async function saveDefaults(level: Level, cfgs: GradeConfig[], db: SupabaseClient = supabase): Promise<void> {
  for (const [i, c] of cfgs.entries()) {
    const { data, error } = await db.from('grade_defaults').update(fromConfig(c)).eq('level', level).eq('ordinal', i + 1).select('ordinal');
    if (error) throw error;
    if (!data?.length) throw new Error('No tienes permiso para hacer esto');
  }
}

export async function applyDefaultsToGroups(groupIds: string[], db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.rpc('apply_defaults_to_groups', { gids: groupIds });
  if (error) throw error;
}
