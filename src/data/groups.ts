import type { SupabaseClient } from '@supabase/supabase-js';
import { LEVELS, type Level } from '../lib/format';
import { supabase } from '../lib/supabase';

export type Group = {
  id: string;
  schoolYearId: string;
  level: Level;
  number: number;
  name: string;
  teacherId: string;
  teacherName: string;
  createdAt: string;
  studentCount: number;
  /** Alguna evaluación del grupo tiene la nota cambiada por el profesor. */
  customized?: boolean;
};

const SELECT =
  'id, school_year_id, level, number, name, teacher_id, created_at, teacher:profiles!groups_teacher_id_fkey(full_name), enrollments(count), evaluations(customized)';

type Row = {
  id: string; school_year_id: string; level: Level; number: number; name: string; teacher_id: string; created_at: string;
  teacher: { full_name: string } | null; enrollments: { count: number }[]; evaluations?: { customized: boolean }[];
};

function toGroup(r: Row): Group {
  return {
    id: r.id, schoolYearId: r.school_year_id, level: r.level, number: r.number, name: r.name,
    teacherId: r.teacher_id, teacherName: r.teacher?.full_name ?? '', createdAt: r.created_at,
    studentCount: r.enrollments?.[0]?.count ?? 0, customized: (r.evaluations ?? []).some((e) => e.customized),
  };
}

export function sortGroups(groups: Group[]): Group[] {
  return [...groups].sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.number - b.number);
}

export async function listGroups(
  opts: { teacherId?: string; schoolYearId?: string } = {},
  db: SupabaseClient = supabase,
): Promise<Group[]> {
  let q = db.from('groups').select(SELECT);
  if (opts.teacherId) q = q.eq('teacher_id', opts.teacherId);
  if (opts.schoolYearId) q = q.eq('school_year_id', opts.schoolYearId);
  const { data, error } = await q;
  if (error) throw error;
  const groups = (data as unknown as Row[]).map(toGroup);
  // El alumno no lee el perfil de su profesor: el nombre llega por una función que solo da eso.
  await Promise.all(
    groups.filter((g) => !g.teacherName).map(async (g) => {
      const { data: name } = await db.rpc('group_teacher_name', { gid: g.id });
      g.teacherName = typeof name === 'string' ? name : '';
    }),
  );
  return sortGroups(groups);
}

export async function createGroup(
  input: { level: Level; name: string; teacherId: string; schoolYearId?: string },
  db: SupabaseClient = supabase,
): Promise<Group> {
  let yearId = input.schoolYearId;
  if (!yearId) {
    const { data: y, error: yErr } = await db.from('school_years').select('id').eq('status', 'active').maybeSingle();
    if (yErr) throw yErr;
    if (!y) throw new Error('No hay ningún curso escolar activo');
    yearId = y.id;
  }
  const { data, error } = await db
    .from('groups')
    .insert({ school_year_id: yearId, level: input.level, name: input.name.trim(), teacher_id: input.teacherId })
    .select(SELECT)
    .single();
  if (error) throw error;
  return toGroup(data as unknown as Row);
}

export async function changeGroupTeacher(groupId: string, teacherId: string, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('groups').update({ teacher_id: teacherId }).eq('id', groupId);
  if (error) throw error;
}

export async function getGroup(id: string, db: SupabaseClient = supabase): Promise<Group | null> {
  const { data, error } = await db.from('groups').select(SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? toGroup(data as unknown as Row) : null;
}
