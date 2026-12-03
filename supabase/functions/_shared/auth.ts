// Utilidades de servidor para las funciones (Deno). Usa la clave maestra: nunca se importa desde la web.
import { Db } from './db.ts';
import type { Role } from './accounts.ts';

export type Caller = { id: string; role: Role; active: boolean };

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

export const FORBIDDEN = 'No tienes permiso para hacer esto';

export function serviceClient(): Db {
  return new Db(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
}

export async function getCaller(req: Request, db: Db): Promise<Caller | null> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const user = await db.userFromToken(token);
  if (!user) return null;
  const p = await db.selectOne<Caller>('profiles', `select=id,role,active&id=eq.${user.id}`);
  return p ? { id: p.id, role: p.role, active: p.active } : null;
}

/** Id del curso activo, o null. */
export async function activeYearId(db: Db): Promise<string | null> {
  const y = await db.selectOne<{ id: string }>('school_years', 'select=id&status=eq.active');
  return y?.id ?? null;
}

/** El profesor da clase al alumno en el curso activo. */
export async function teachesStudent(db: Db, teacherId: string, studentId: string): Promise<boolean> {
  const year = await activeYearId(db);
  if (!year) return false;
  const { data } = await db.select(
    'enrollments',
    `select=group_id,groups!inner(teacher_id)&student_id=eq.${studentId}&school_year_id=eq.${year}&groups.teacher_id=eq.${teacherId}`,
  );
  return (data ?? []).length > 0;
}

/**
 * Puede gestionar la cuenta (clave, baja) de la persona indicada: 200 sí, 403 no, 404 no existe.
 * Solo el administrador recibe 404; a un profesor no se le dice si la cuenta existe.
 */
export async function manageStatus(db: Db, caller: Caller, targetId: string): Promise<200 | 403 | 404> {
  if (!caller.active || (caller.role !== 'admin' && caller.role !== 'teacher')) return 403;
  const target = await db.selectOne<{ role: Role }>('profiles', `select=role&id=eq.${targetId}`);
  if (caller.role === 'admin') return target ? 200 : 404;
  return target?.role === 'student' && (await teachesStudent(db, caller.id, targetId)) ? 200 : 403;
}

export const NOT_FOUND = 'Esa cuenta no existe';

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    return b && typeof b === 'object' ? b : {};
  } catch {
    return {};
  }
}
