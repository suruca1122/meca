import type { SupabaseClient } from '@supabase/supabase-js';
import type { Role } from '@shared/accounts';
import { supabase } from '../lib/supabase';
import { listGroups, type Group } from './groups';

export type Person = { id: string; username: string; fullName: string; active: boolean; lastSeenAt?: string | null };

type Row = { id: string; username: string; full_name: string; active: boolean; last_seen_at?: string | null };
const toPerson = (r: Row): Person => ({
  id: r.id, username: r.username, fullName: r.full_name, active: r.active,
  ...(r.last_seen_at !== undefined ? { lastSeenAt: r.last_seen_at } : {}),
});

export async function listTeachers(db: SupabaseClient = supabase): Promise<(Person & { groups: Group[] })[]> {
  const { data, error } = await db.from('profiles').select('id, username, full_name, active').eq('role', 'teacher').order('full_name');
  if (error) throw error;
  const year = await db.from('school_years').select('id').eq('status', 'active').maybeSingle();
  const groups = year.data ? await listGroups({ schoolYearId: year.data.id }, db) : [];
  return (data as Row[]).map((r) => ({ ...toPerson(r), groups: groups.filter((g) => g.teacherId === r.id) }));
}

/** Personas que pueden llevar un grupo: profesores activos y administradores activos. */
export async function listAssignable(db: SupabaseClient = supabase): Promise<(Person & { role: Role })[]> {
  const { data, error } = await db
    .from('profiles')
    .select('id, username, full_name, active, role')
    .in('role', ['teacher', 'admin'])
    .eq('active', true)
    .order('full_name');
  if (error) throw error;
  return (data as (Row & { role: Role })[]).map((r) => ({ ...toPerson(r), role: r.role }));
}

export async function listStudents(groupId: string, db: SupabaseClient = supabase): Promise<Person[]> {
  const { data, error } = await db
    .from('enrollments')
    .select('student:profiles!enrollments_student_id_fkey(id, username, full_name, active, last_seen_at)')
    .eq('group_id', groupId);
  if (error) throw error;
  return (data as unknown as { student: Row }[])
    .map((r) => toPerson(r.student))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'es'));
}

/** Alumno y su grupo, o null si no está en un grupo visible para quien pregunta (RLS: los grupos del profesor). */
export async function getEnrolledStudent(studentId: string, db: SupabaseClient = supabase): Promise<{ student: Person; groupId: string } | null> {
  const { data, error } = await db
    .from('enrollments')
    .select('group_id, student:profiles!enrollments_student_id_fkey(id, username, full_name, active, last_seen_at)')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false }) // el curso más reciente
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const r = data as unknown as { group_id: string; student: Row };
  return { student: toPerson(r.student), groupId: r.group_id };
}

/** Llama a una función del servidor y convierte su error en un mensaje en español. */
export async function invoke<T>(name: string, body: Record<string, unknown>, db: SupabaseClient): Promise<T> {
  const { data, error } = await db.functions.invoke(name, { body });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    const payload = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
    throw new Error(payload?.error ?? error.message);
  }
  return data as T;
}

export type NewAccount = { role: 'teacher' | 'student'; fullName: string; username: string; password?: string; groupId?: string };

export function createAccount(input: NewAccount, db: SupabaseClient = supabase) {
  return invoke<{ userId: string; username: string; password: string }>('create-user', { ...input }, db);
}

export async function resetPassword(userId: string, db: SupabaseClient = supabase): Promise<string> {
  return (await invoke<{ password: string }>('reset-password', { userId }, db)).password;
}

export async function setActive(userId: string, active: boolean, db: SupabaseClient = supabase): Promise<void> {
  await invoke('set-active', { userId, active }, db);
}

/** Primer usuario libre en todo el centro a partir de una base (lgarcia → lgarcia2…). */
export async function freeUsername(base: string, db: SupabaseClient = supabase): Promise<string> {
  const { data, error } = await db.rpc('free_username', { base });
  if (error) throw error;
  return data as string;
}

/** Cambia el nombre de una cuenta (el usuario de entrada no cambia). Profesor: sus alumnos; administrador: todos. */
export async function renameAccount(userId: string, fullName: string, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.rpc('rename_account', { pid: userId, new_name: fullName });
  if (error) throw error;
}
