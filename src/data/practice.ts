import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type NewPractice = {
  source: 'lesson' | 'custom' | 'reinforcement';
  lessonNumber?: number;
  exerciseNumber?: number;
  customTextId?: string;
  title: string;
  startedAt: string;
  durationMs: number;
  keystrokes: number;
  errors: number;
  keyErrors: Record<string, number>;
};

export type PracticeResult = NewPractice & { id: string; studentId: string; ppm: number; accuracy: number; createdAt: string };

const PENDING = 'meca.pending';
const SELECT = 'id, student_id, source, lesson_number, exercise_number, custom_text_id, title, started_at, duration_ms, keystrokes, errors, ppm, accuracy, key_errors, created_at';

type Row = {
  id: string; student_id: string; source: NewPractice['source']; lesson_number: number | null; exercise_number: number | null;
  custom_text_id: string | null; title: string; started_at: string; duration_ms: number; keystrokes: number; errors: number;
  ppm: number | string; accuracy: number | string; key_errors: Record<string, number>; created_at: string;
};

function toResult(r: Row): PracticeResult {
  return {
    id: r.id, studentId: r.student_id, source: r.source,
    lessonNumber: r.lesson_number ?? undefined, exerciseNumber: r.exercise_number ?? undefined,
    customTextId: r.custom_text_id ?? undefined, title: r.title, startedAt: r.started_at, durationMs: r.duration_ms,
    keystrokes: r.keystrokes, errors: r.errors, ppm: Number(r.ppm), accuracy: Number(r.accuracy),
    keyErrors: r.key_errors ?? {}, createdAt: r.created_at,
  };
}

function toRow(p: NewPractice) {
  return {
    source: p.source, lesson_number: p.lessonNumber ?? null, exercise_number: p.exerciseNumber ?? null,
    custom_text_id: p.customTextId ?? null, title: p.title, started_at: p.startedAt, duration_ms: Math.round(p.durationMs),
    keystrokes: p.keystrokes, errors: p.errors, key_errors: p.keyErrors,
  };
}

const isNetworkError = (e: { message?: string }) => /fetch|network|load failed/i.test(e.message ?? '');

function readPending(): NewPractice[] {
  try {
    const v = JSON.parse(localStorage.getItem(PENDING) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function writePending(list: NewPractice[]) {
  if (list.length) localStorage.setItem(PENDING, JSON.stringify(list));
  else localStorage.removeItem(PENDING);
}

/** Guarda una práctica terminada. Sin conexión, la deja pendiente en el navegador. */
export async function savePractice(p: NewPractice, db: SupabaseClient = supabase): Promise<'saved' | 'pending'> {
  const { error } = await db.from('practice_results').insert(toRow(p));
  if (!error) return 'saved';
  if (isNetworkError(error)) {
    writePending([...readPending(), p]);
    return 'pending';
  }
  throw error;
}

/** Envía las prácticas pendientes. Devuelve cuántas se han guardado. */
export async function flushPending(db: SupabaseClient = supabase): Promise<number> {
  const queue = readPending();
  const keep: NewPractice[] = [];
  let saved = 0;
  for (const p of queue) {
    const { error } = await db.from('practice_results').insert(toRow(p));
    if (!error) saved++;
    else if (isNetworkError(error)) keep.push(p);
    else console.warn('Práctica pendiente descartada', error.message);
  }
  writePending(keep);
  return saved;
}

const PAGE = 1000; // máximo de filas que devuelve Supabase por petición

/** Pide los resultados por páginas hasta reunir `limit` o acabarse: Supabase corta cada respuesta en 1000 filas. */
async function fetchPaged(
  build: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>, limit: number,
): Promise<PracticeResult[]> {
  const out: PracticeResult[] = [];
  while (out.length < limit) {
    const size = Math.min(PAGE, limit - out.length);
    const { data, error } = await build(out.length, out.length + size - 1);
    if (error) throw error;
    const rows = data as Row[];
    out.push(...rows.map(toResult));
    if (rows.length < size) break;
  }
  return out;
}

/** Resultados del alumno con sesión, del más reciente al más antiguo. */
export async function listMyResults(limit: number, db: SupabaseClient = supabase): Promise<PracticeResult[]> {
  const { data: u } = await db.auth.getUser();
  return fetchPaged((from, to) => db.from('practice_results').select(SELECT)
    .eq('student_id', u.user?.id ?? '').order('created_at', { ascending: false }).order('id').range(from, to), limit);
}

/** `since`: solo los creados desde ese instante (ISO). */
export async function listResultsOfStudents(studentIds: string[], db: SupabaseClient = supabase, since?: string): Promise<PracticeResult[]> {
  if (studentIds.length === 0) return [];
  return fetchPaged((from, to) => {
    let q = db.from('practice_results').select(SELECT).in('student_id', studentIds);
    if (since) q = q.gte('created_at', since);
    return q.order('created_at', { ascending: false }).order('id').range(from, to);
  }, Infinity);
}

export async function getUnlock(studentId: string, db: SupabaseClient = supabase): Promise<number> {
  const { data, error } = await db.from('lesson_unlocks').select('up_to').eq('student_id', studentId).maybeSingle();
  if (error) throw error;
  return data?.up_to ?? 1;
}

export async function listUnlocks(studentIds: string[], db: SupabaseClient = supabase): Promise<Record<string, number>> {
  if (studentIds.length === 0) return {};
  const { data, error } = await db.from('lesson_unlocks').select('student_id, up_to').in('student_id', studentIds);
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((r) => [r.student_id, r.up_to]));
}

export async function setUnlock(studentId: string, upTo: number, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('lesson_unlocks').upsert({ student_id: studentId, up_to: upTo }, { onConflict: 'student_id' });
  if (error) throw error;
}

/** Hasta qué lección tiene abierto todo el grupo (1 si el profesor no ha abierto nada). */
export async function getGroupUnlock(groupId: string, db: SupabaseClient = supabase): Promise<number> {
  const { data, error } = await db.from('group_unlocks').select('up_to').eq('group_id', groupId).maybeSingle();
  if (error) throw error;
  return data?.up_to ?? 1;
}

export async function setGroupUnlock(groupId: string, upTo: number, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('group_unlocks').upsert({ group_id: groupId, up_to: upTo }, { onConflict: 'group_id' });
  if (error) throw error;
}
