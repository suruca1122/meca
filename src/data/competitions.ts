// Competición entre grupos y centros (diseño 2026-12-11-competicion): datos para Administración, el alumnado y la pantalla pública.
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  MAX_RIDERS, MIN_RIDERS, newScreenCode, RACE_TEXT_MIN_CHARS, repeatText, type Scoring,
} from '@shared/competition';
import type { KeyLog } from '@shared/exam';
import { supabase } from '../lib/supabase';
import type { AvatarConfig } from './motivation';
import { invoke } from './people';
import { getActiveYear } from './years';

export type Competition = { id: string; name: string; screenCode: string; scoring: Scoring; finishedAt: string | null; createdAt: string; createdByName: string };
export type CompetitionGroup = { groupId: string; groupName: string; teacherName: string; centreLabel: string };
export type Round = {
  id: string; competitionId: string; position: number; name: string; durationS: number; source: 'lesson' | 'custom';
  lessonNumber: number | null; exerciseNumber: number | null; customTextId: string | null; allowBackspace: boolean;
  startsAt: string | null; endsAt: string | null;
};
export type Person = { studentId: string; fullName: string; groupName: string; centre: string };
export type Entry = Person & {
  roundId: string; joinedAt: string | null; savedAt: string | null; keystrokes: number; errors: number; netPpm: number; ppm: number;
  accuracy: number; leftWindow: number; submittedAt: string | null; disqualifiedReason: string | null;
};
export type NewRound = {
  name: string; durationS: number; source: 'lesson' | 'custom'; lessonNumber?: number; exerciseNumber?: number; customTextId?: string;
  body: string; allowBackspace: boolean; studentIds: string[];
};

export const RIDERS_ERROR = 'Una ronda admite de 2 a 50 participantes';

type Row = Record<string, any>;

const COMP_COLS = 'id, name, screen_code, scoring, finished_at, created_at, creator:profiles!competitions_created_by_fkey(full_name)';
const ROUND_COLS = 'id, competition_id, position, name, duration_s, source, lesson_number, exercise_number, custom_text_id, allow_backspace, starts_at, ends_at';
const ENTRY_COLS = 'round_id, student_id, joined_at, saved_at, keystrokes, errors, net_ppm, ppm, accuracy, left_window, submitted_at, disqualified_reason';

const toCompetition = (r: Row): Competition => ({
  id: r.id, name: r.name, screenCode: r.screen_code, scoring: r.scoring, finishedAt: r.finished_at, createdAt: r.created_at,
  createdByName: r.creator?.full_name ?? '',
});
const toRound = (r: Row): Round => ({
  id: r.id, competitionId: r.competition_id, position: r.position, name: r.name, durationS: r.duration_s, source: r.source,
  lessonNumber: r.lesson_number, exerciseNumber: r.exercise_number, customTextId: r.custom_text_id, allowBackspace: r.allow_backspace,
  startsAt: r.starts_at, endsAt: r.ends_at,
});

// ── Administración ────────────────────────────────────────────────────────────────────

export async function listCompetitions(db: SupabaseClient = supabase): Promise<Competition[]> {
  const { data, error } = await db.from('competitions').select(COMP_COLS).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(toCompetition);
}

export async function getCompetition(id: string, db: SupabaseClient = supabase): Promise<Competition | null> {
  const { data, error } = await db.from('competitions').select(COMP_COLS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? toCompetition(data) : null;
}

export async function createCompetition(name: string, db: SupabaseClient = supabase): Promise<Competition> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await db.from('competitions').insert({ name: name.trim(), screen_code: newScreenCode() }).select(COMP_COLS).single();
    if (!error) return toCompetition(data);
    if (error.code !== '23505') throw error;
  }
  throw new Error('No se ha podido crear la competición. Inténtalo otra vez.');
}

async function patchCompetition(id: string, patch: Row, db: SupabaseClient) {
  const { error } = await db.from('competitions').update(patch).eq('id', id);
  if (error) throw error;
}
export const renameCompetition = (id: string, name: string, db: SupabaseClient = supabase) => patchCompetition(id, { name: name.trim() }, db);
export const setScoring = (id: string, scoring: Scoring, db: SupabaseClient = supabase) => patchCompetition(id, { scoring }, db);
export const finishCompetition = (id: string, db: SupabaseClient = supabase) => patchCompetition(id, { finished_at: new Date().toISOString() }, db);

export async function deleteCompetition(id: string, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('competitions').delete().eq('id', id);
  if (error) throw error;
}

export async function listCompetitionGroups(id: string, db: SupabaseClient = supabase): Promise<CompetitionGroup[]> {
  const { data, error } = await db.from('competition_groups')
    .select('group_id, centre_label, group:groups(name, teacher:profiles!groups_teacher_id_fkey(full_name))').eq('competition_id', id);
  if (error) throw error;
  return (data as Row[]).map((r) => ({
    groupId: r.group_id, centreLabel: r.centre_label, groupName: r.group?.name ?? '', teacherName: r.group?.teacher?.full_name ?? '',
  })).sort((a, b) => a.centreLabel.localeCompare(b.centreLabel, 'es') || a.groupName.localeCompare(b.groupName, 'es'));
}

export async function setCompetitionGroups(id: string, groups: { groupId: string; centreLabel: string }[], db: SupabaseClient = supabase): Promise<void> {
  const del = await db.from('competition_groups').delete().eq('competition_id', id);
  if (del.error) throw del.error;
  if (groups.length === 0) return;
  const { error } = await db.from('competition_groups').insert(groups.map((g) => ({
    competition_id: id, group_id: g.groupId, centre_label: g.centreLabel.trim() || 'IES Rey Don García',
  })));
  if (error) throw error;
}

/** Todo el alumnado activo de los grupos de la competición (curso activo), con su grupo y su centro. */
export async function listCandidates(id: string, db: SupabaseClient = supabase): Promise<Person[]> {
  const groups = await listCompetitionGroups(id, db);
  if (groups.length === 0) return [];
  const year = await getActiveYear(db);
  let q = db.from('enrollments').select('group_id, student:profiles!enrollments_student_id_fkey(id, full_name, active)')
    .in('group_id', groups.map((g) => g.groupId));
  if (year) q = q.eq('school_year_id', year.id);
  const { data, error } = await q;
  if (error) throw error;
  const byGroup = new Map(groups.map((g) => [g.groupId, g]));
  return (data as Row[]).filter((r) => r.student?.active).map((r) => ({
    studentId: r.student.id, fullName: r.student.full_name,
    groupName: byGroup.get(r.group_id)?.groupName ?? '', centre: byGroup.get(r.group_id)?.centreLabel ?? '',
  })).sort((a, b) => a.fullName.localeCompare(b.fullName, 'es'));
}

async function peopleOf(id: string, studentIds: string[], db: SupabaseClient): Promise<Map<string, Person>> {
  const candidates = new Map((await listCandidates(id, db)).map((c) => [c.studentId, c]));
  const missing = studentIds.filter((s) => !candidates.has(s));
  if (missing.length) {
    const { data } = await db.from('profiles').select('id, full_name').in('id', missing);
    for (const p of (data ?? []) as Row[]) candidates.set(p.id, { studentId: p.id, fullName: p.full_name, groupName: '', centre: '' });
  }
  return candidates;
}

export async function listMembers(id: string, db: SupabaseClient = supabase): Promise<Person[]> {
  const { data, error } = await db.from('competition_members').select('student_id').eq('competition_id', id);
  if (error) throw error;
  const ids = (data as Row[]).map((r) => r.student_id as string);
  const people = await peopleOf(id, ids, db);
  return ids.map((s) => people.get(s)!).filter(Boolean).sort((a, b) => a.fullName.localeCompare(b.fullName, 'es'));
}

export async function setMembers(id: string, studentIds: string[], db: SupabaseClient = supabase): Promise<void> {
  const del = await db.from('competition_members').delete().eq('competition_id', id);
  if (del.error) throw del.error;
  if (studentIds.length === 0) return;
  const { error } = await db.from('competition_members').insert([...new Set(studentIds)].map((s) => ({ competition_id: id, student_id: s })));
  if (error) throw error;
}

export async function listRounds(id: string, db: SupabaseClient = supabase): Promise<Round[]> {
  const { data, error } = await db.from('competition_rounds').select(ROUND_COLS).eq('competition_id', id).order('position');
  if (error) throw error;
  return (data ?? []).map(toRound);
}

function roundRow(r: NewRound): Row {
  const ids = [...new Set(r.studentIds)];
  if (r.studentIds.length < MIN_RIDERS || r.studentIds.length > MAX_RIDERS || ids.length < MIN_RIDERS) throw new Error(RIDERS_ERROR);
  return {
    name: r.name.trim(), duration_s: r.durationS, source: r.source,
    lesson_number: r.source === 'lesson' ? r.lessonNumber ?? null : null, exercise_number: r.source === 'lesson' ? r.exerciseNumber ?? null : null,
    custom_text_id: r.source === 'custom' ? r.customTextId ?? null : null,
    body: repeatText(r.body, RACE_TEXT_MIN_CHARS), allow_backspace: r.allowBackspace,
  };
}

async function setEntries(roundId: string, studentIds: string[], db: SupabaseClient) {
  const del = await db.from('competition_entries').delete().eq('round_id', roundId);
  if (del.error) throw del.error;
  const { error } = await db.from('competition_entries').insert([...new Set(studentIds)].map((s) => ({ round_id: roundId, student_id: s })));
  if (error) throw error;
}

export async function createRound(competitionId: string, r: NewRound, db: SupabaseClient = supabase): Promise<Round> {
  const row = roundRow(r);
  const { data: last } = await db.from('competition_rounds').select('position').eq('competition_id', competitionId)
    .order('position', { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await db.from('competition_rounds')
    .insert({ ...row, competition_id: competitionId, position: (last?.position ?? 0) + 1 }).select(ROUND_COLS).single();
  if (error) throw error;
  try {
    await setEntries(data.id, r.studentIds, db);
  } catch (e) {
    await db.from('competition_rounds').delete().eq('id', data.id);
    throw e;
  }
  return toRound(data);
}

export async function updateRound(roundId: string, r: NewRound, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('competition_rounds').update(roundRow(r)).eq('id', roundId);
  if (error) throw error;
  await setEntries(roundId, r.studentIds, db);
}

export async function deleteRound(roundId: string, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('competition_rounds').delete().eq('id', roundId);
  if (error) throw error;
}

export async function listEntries(roundId: string, db: SupabaseClient = supabase): Promise<Entry[]> {
  const { data: round, error: e1 } = await db.from('competition_rounds').select('competition_id').eq('id', roundId).single();
  if (e1) throw e1;
  // Quien no entregó a tiempo pasa a contar sobre la duración completa antes de leer los resultados.
  const closed = await db.rpc('competition_close', { comp: round.competition_id });
  if (closed.error) throw closed.error;
  const { data, error } = await db.from('competition_entries').select(ENTRY_COLS).eq('round_id', roundId);
  if (error) throw error;
  const rows = data as Row[];
  const people = await peopleOf(round.competition_id, rows.map((r) => r.student_id), db);
  return rows.map((r) => ({
    ...(people.get(r.student_id) ?? { studentId: r.student_id, fullName: '', groupName: '', centre: '' }),
    roundId: r.round_id, joinedAt: r.joined_at, savedAt: r.saved_at, keystrokes: r.keystrokes, errors: r.errors, netPpm: r.net_ppm,
    ppm: Number(r.ppm), accuracy: Number(r.accuracy), leftWindow: Array.isArray(r.left_window) ? r.left_window.length : 0,
    submittedAt: r.submitted_at, disqualifiedReason: r.disqualified_reason,
  })).sort((a, b) => a.fullName.localeCompare(b.fullName, 'es'));
}

export async function disqualify(roundId: string, studentId: string, reason: string | null, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('competition_entries').update({ disqualified_reason: reason?.trim() || null })
    .eq('round_id', roundId).eq('student_id', studentId);
  if (error) throw error;
}

export function startRound(roundId: string, db: SupabaseClient = supabase) {
  return invoke<{ startsAt: string; endsAt: string; serverNow: string }>('competition-start', { roundId, action: 'start' }, db);
}

export async function cancelStart(roundId: string, db: SupabaseClient = supabase): Promise<void> {
  await invoke('competition-start', { roundId, action: 'cancel' }, db);
}

// ── Alumnado ──────────────────────────────────────────────────────────────────────────

export type MyRound = { round: Round; competitionName: string };

/** Rondas en las que corro y que aún no han terminado (ni he entregado). */
export async function listMyRounds(db: SupabaseClient = supabase): Promise<MyRound[]> {
  const { data, error } = await db.from('competition_entries')
    .select(`submitted_at, round:competition_rounds(${ROUND_COLS}, competition:competitions(name, finished_at))`).is('submitted_at', null);
  if (error) throw error;
  const now = Date.now();
  return (data as Row[])
    .filter((r) => r.round && !r.round.competition?.finished_at && (!r.round.ends_at || Date.parse(r.round.ends_at) > now))
    .map((r) => ({ round: toRound(r.round), competitionName: r.round.competition?.name ?? '' }))
    .sort((a, b) => (a.round.startsAt ? 0 : 1) - (b.round.startsAt ? 0 : 1) || a.round.position - b.round.position);
}

export type JoinedRound = {
  serverNow: string; startsAt: string | null; endsAt: string | null; durationS: number; name: string; competitionName: string;
  allowBackspace: boolean; text: string | null; keyLog: KeyLog; leftWindow: number[]; submitted: boolean; position: number | null;
  /** Las cifras guardadas de quien llama, una vez entregada la ronda (para verlas al volver a entrar). */
  mine: { netPpm: number; keystrokes: number; errors: number; accuracy: number } | null;
};

export function joinRound(roundId: string, db: SupabaseClient = supabase) {
  return invoke<JoinedRound>('competition-play', { roundId, action: 'join' }, db);
}

export function saveRound(roundId: string, keyLog: KeyLog, leftWindow: number[], db: SupabaseClient = supabase) {
  return invoke<{ submitted: boolean; netPpm: number; accuracy: number; errors: number; keystrokes: number }>(
    'competition-play', { roundId, action: 'save', keyLog, leftWindow }, db);
}

// ── Pantalla pública ──────────────────────────────────────────────────────────────────

export type BoardRider = {
  key: number; shortName: string; centre: string; avatar: AvatarConfig | null; netPpm: number; accuracy: number; errors: number;
  status: 'absent' | 'waiting' | 'typing' | 'done';
};
export type Board = {
  serverNow: string; name: string; finished: boolean; scoring: Scoring; centres: string[];
  round: { name: string; number: number; total: number; startsAt: string | null; endsAt: string | null; durationS: number; riders: BoardRider[] } | null;
  final: (BoardRider & { round: number })[] | null;
};

export async function getBoard(code: string, db: SupabaseClient = supabase): Promise<Board | null> {
  const { data, error } = await db.rpc('competition_board', { code });
  if (error) throw error;
  if (!data) return null;
  const fix = <T extends { accuracy: number | string }>(r: T) => ({ ...r, accuracy: Number(r.accuracy) });
  const b = data as Board;
  return {
    ...b,
    round: b.round ? { ...b.round, riders: (b.round.riders ?? []).map(fix) } : null,
    final: b.final ? b.final.map(fix) : null,
  };
}

// ── Exportar ──────────────────────────────────────────────────────────────────────────

export function entryStatus(e: Entry, endsAt: string | null, now = Date.now()): string {
  if (e.disqualifiedReason) return `Descalificado: ${e.disqualifiedReason}`;
  if (!e.joinedAt) return 'Sin conectar';
  if (e.submittedAt || (endsAt && now >= Date.parse(endsAt))) return 'Entregado';
  return e.keystrokes > 0 ? 'Escribiendo' : 'Esperando';
}

const cell = (v: string | number) => {
  const s = String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const pct = (a: number) => `${(a * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`;

export function entriesCsv(rows: (Entry & { position: number | null })[], endsAt: string | null = null): string {
  const head = ['Puesto', 'Nombre', 'Centro', 'Grupo', 'PPM netas', 'PPM', 'Errores', 'Precisión', 'Salidas de la ventana', 'Estado'];
  const body = rows.map((r) => [r.position ?? '', r.fullName, r.centre, r.groupName, r.netPpm, r.ppm.toLocaleString('es-ES'), r.errors,
    pct(r.accuracy), r.leftWindow, entryStatus(r, endsAt)].map(cell).join(';'));
  return `﻿${[head.join(';'), ...body].join('\n')}`;
}
