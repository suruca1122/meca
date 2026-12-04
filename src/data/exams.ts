import type { SupabaseClient } from '@supabase/supabase-js';
import { gradeExercise, type GradeConfig } from '@shared/grade';
import type { KeyLog } from '@shared/exam';
import { supabase } from '../lib/supabase';
import { listGroups } from './groups';
import { invoke, type Person } from './people';
import { getActiveYear } from './years';

export type Exam = {
  id: string; evaluationId: string; groupId: string; title: string; source: 'lesson' | 'custom';
  lessonNumber?: number; exerciseNumber?: number; customTextId?: string;
  timeLimitS: number; opensAt: string; closesAt: string; weight: number; allowBackspace: boolean; showGrade: boolean;
};
export type NewExam = Omit<Exam, 'id' | 'groupId'> & { body: string };

export type Attempt = {
  id: string; examId: string; studentId: string; startedAt: string; deadline: string; submittedAt: string | null;
  keystrokes: number; errors: number; durationMs: number; ppm: number; typed: string; leftWindow: number[]; voidedAt: string | null;
};
export type Override = { studentId: string; grade: number; reason: string; createdAt: string };
export type Reopen = { studentId: string; usedAt: string | null };

export type ExamStatus = 'pending' | 'in_progress' | 'submitted' | 'absent';
export type StudentExamRow = {
  student: Person; attempt: Attempt | null; override: { grade: number; reason: string } | null;
  status: ExamStatus; grade: number | null; reopened: boolean;
};

const EXAM_COLS = 'id, evaluation_id, group_id, title, source, lesson_number, exercise_number, custom_text_id, time_limit_s, opens_at, closes_at, weight, allow_backspace, show_grade';
const ATTEMPT_COLS = 'id, exam_id, student_id, started_at, deadline, submitted_at, keystrokes, errors, duration_ms, ppm, typed, left_window, voided_at';

type Row = Record<string, any>;

function toExam(r: Row): Exam {
  return {
    id: r.id, evaluationId: r.evaluation_id, groupId: r.group_id, title: r.title, source: r.source,
    lessonNumber: r.lesson_number ?? undefined, exerciseNumber: r.exercise_number ?? undefined, customTextId: r.custom_text_id ?? undefined,
    timeLimitS: r.time_limit_s, opensAt: r.opens_at, closesAt: r.closes_at, weight: Number(r.weight),
    allowBackspace: r.allow_backspace, showGrade: r.show_grade,
  };
}

function toAttempt(r: Row): Attempt {
  return {
    id: r.id, examId: r.exam_id, studentId: r.student_id, startedAt: r.started_at, deadline: r.deadline, submittedAt: r.submitted_at,
    keystrokes: r.keystrokes, errors: r.errors, durationMs: r.duration_ms, ppm: Number(r.ppm), typed: r.typed,
    leftWindow: r.left_window ?? [], voidedAt: r.voided_at,
  };
}

// ── Estados (funciones puras) ─────────────────────────────────────────────────────────

/** Estado de un alumno en un examen para el profesor. Pasada la hora límite, el intento cuenta como entregado. */
export function examStatus(attempt: Pick<Attempt, 'submittedAt' | 'deadline'> | null, exam: Pick<Exam, 'closesAt'>, now: number): ExamStatus {
  if (attempt) return attempt.submittedAt || now >= Date.parse(attempt.deadline) ? 'submitted' : 'in_progress';
  return now > Date.parse(exam.closesAt) ? 'absent' : 'pending';
}

export function studentExamRow(
  student: Person, exam: Exam, attempts: Attempt[], overrides: Override[], reopens: Reopen[], cfg: GradeConfig, now: number,
): StudentExamRow {
  const attempt = attempts.find((a) => a.studentId === student.id && !a.voidedAt) ?? null;
  const reopened = reopens.some((r) => r.studentId === student.id && !r.usedAt);
  const last = overrides.filter((o) => o.studentId === student.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const override = last ? { grade: last.grade, reason: last.reason } : null;
  const status: ExamStatus = !attempt && reopened ? 'pending' : examStatus(attempt, exam, now);
  const computed = attempt && status === 'submitted' ? gradeExercise(attempt.ppm, attempt.errors, cfg).grade : null;
  return { student, attempt, override, status, grade: override?.grade ?? computed, reopened };
}

export type MyExamStatus = 'upcoming' | 'available' | 'in_progress' | 'submitted' | 'absent';

export function myExamStatus(
  exam: Pick<Exam, 'opensAt' | 'closesAt'>, attempts: { deadline: string; submittedAt: string | null; voided: boolean }[],
  hasReopen: boolean, now: number,
): MyExamStatus {
  const valid = attempts.find((a) => !a.voided);
  if (valid && !valid.submittedAt && now < Date.parse(valid.deadline)) return 'in_progress';
  if (hasReopen) return 'available';
  if (valid) return 'submitted';
  if (now < Date.parse(exam.opensAt)) return 'upcoming';
  return now > Date.parse(exam.closesAt) ? 'absent' : 'available';
}

// ── Profesor ─────────────────────────────────────────────────────────────────────────

export async function listExams(by: { groupId: string } | { evaluationId: string }, db: SupabaseClient = supabase): Promise<Exam[]> {
  let q = db.from('exams').select(EXAM_COLS);
  q = 'groupId' in by ? q.eq('group_id', by.groupId) : q.eq('evaluation_id', by.evaluationId);
  const { data, error } = await q.order('opens_at');
  if (error) throw error;
  return (data ?? []).map(toExam);
}

export async function getExam(id: string, db: SupabaseClient = supabase): Promise<Exam | null> {
  const { data, error } = await db.from('exams').select(EXAM_COLS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? toExam(data) : null;
}

export async function createExam(e: NewExam, db: SupabaseClient = supabase): Promise<Exam> {
  const { data, error } = await db.from('exams').insert({
    evaluation_id: e.evaluationId, title: e.title.trim(), source: e.source,
    lesson_number: e.source === 'lesson' ? e.lessonNumber : null, exercise_number: e.source === 'lesson' ? e.exerciseNumber : null,
    custom_text_id: e.source === 'custom' ? e.customTextId : null, time_limit_s: e.timeLimitS, opens_at: e.opensAt, closes_at: e.closesAt,
    weight: e.weight, allow_backspace: e.allowBackspace, show_grade: e.showGrade,
  }).select(EXAM_COLS).single();
  if (error) throw error;
  const t = await db.from('exam_texts').insert({ exam_id: data.id, body: e.body });
  if (t.error) {
    await db.from('exams').delete().eq('id', data.id);
    throw t.error;
  }
  return toExam(data);
}

export async function deleteExam(id: string, db: SupabaseClient = supabase): Promise<void> {
  const { data, error } = await db.from('exams').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('No se puede borrar un examen que ya ha empezado algún alumno');
}

export async function setShowGrade(examId: string, show: boolean, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('exams').update({ show_grade: show }).eq('id', examId);
  if (error) throw error;
}

/** Texto del examen; null si no se puede leer (el alumno, antes de empezar). */
export async function getExamText(id: string, db: SupabaseClient = supabase): Promise<string | null> {
  const { data, error } = await db.from('exam_texts').select('body').eq('exam_id', id).maybeSingle();
  if (error) throw error;
  return data?.body ?? null;
}

export async function examResults(exam: Exam, students: Person[], cfg: GradeConfig, db: SupabaseClient = supabase): Promise<StudentExamRow[]> {
  const [a, o, r] = await Promise.all([
    db.from('exam_attempts').select(ATTEMPT_COLS).eq('exam_id', exam.id),
    db.from('exam_grade_overrides').select('student_id, grade, reason, created_at').eq('exam_id', exam.id),
    db.from('exam_reopens').select('student_id, used_at').eq('exam_id', exam.id),
  ]);
  for (const res of [a, o, r]) if (res.error) throw res.error;
  const attempts = (a.data ?? []).map(toAttempt);
  const overrides = (o.data ?? []).map((x) => ({ studentId: x.student_id, grade: Number(x.grade), reason: x.reason, createdAt: x.created_at }));
  const reopens = (r.data ?? []).map((x) => ({ studentId: x.student_id, usedAt: x.used_at }));
  const now = Date.now();
  return students.map((s) => studentExamRow(s, exam, attempts, overrides, reopens, cfg, now));
}

export async function reopenExam(examId: string, studentId: string, reason: string, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('exam_reopens').insert({ exam_id: examId, student_id: studentId, reason: reason.trim() });
  if (error) throw error;
}

export async function overrideGrade(examId: string, studentId: string, grade: number, reason: string, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('exam_grade_overrides').insert({ exam_id: examId, student_id: studentId, grade, reason: reason.trim() });
  if (error) throw error;
}

// ── Alumno ───────────────────────────────────────────────────────────────────────────

export type StartedExam = { attemptId: string; text: string; deadline: string; serverNow: string; allowBackspace: boolean; title: string; keyLog: KeyLog;
  startedAt: string; leftWindow: number[] };
export type SubmitResult = { submitted: boolean; gradeVisible: boolean; keystrokes?: number; errors?: number; ppm?: number; grade?: number | null };

export function startExam(examId: string, db: SupabaseClient = supabase): Promise<StartedExam> {
  return invoke('exam-start', { examId }, db);
}

export function submitExam(attemptId: string, keyLog: KeyLog, leftWindow: number[], final: boolean, db: SupabaseClient = supabase): Promise<SubmitResult> {
  return invoke('exam-submit', { attemptId, keyLog, leftWindow, final }, db);
}

export type MyExam = { exam: Exam; status: MyExamStatus; grade: number | null };

/** Exámenes del grupo del alumno en el curso activo. La nota solo llega si el profesor la muestra. */
export async function listMyExams(db: SupabaseClient = supabase): Promise<MyExam[]> {
  const year = await getActiveYear(db);
  const group = year ? (await listGroups({ schoolYearId: year.id }, db))[0] : undefined;
  if (!group) return [];
  const exams = await listExams({ groupId: group.id }, db);
  if (exams.length === 0) return [];
  const ids = exams.map((e) => e.id);
  const [st, re] = await Promise.all([
    db.rpc('my_exam_status', { exam_ids: ids }),
    db.from('exam_reopens').select('exam_id').in('exam_id', ids).is('used_at', null),
  ]);
  if (st.error) throw st.error;
  if (re.error) throw re.error;
  const status = (st.data ?? []) as { exam_id: string; deadline: string; submitted_at: string | null; voided: boolean }[];
  const reopened = new Set((re.data ?? []).map((r) => r.exam_id));

  const visible = exams.filter((e) => e.showGrade).map((e) => e.id);
  let attempts: Attempt[] = [];
  let overrides: (Override & { examId: string })[] = [];
  const configs = new Map<string, GradeConfig>();
  if (visible.length) {
    const [a, o, ev] = await Promise.all([
      db.from('exam_attempts').select(ATTEMPT_COLS).in('exam_id', visible).is('voided_at', null),
      db.from('exam_grade_overrides').select('exam_id, student_id, grade, reason, created_at').in('exam_id', visible),
      db.from('evaluations').select('id, min_ppm, allowed_errors, penalty').eq('group_id', group.id),
    ]);
    attempts = (a.data ?? []).map(toAttempt);
    overrides = (o.data ?? []).map((x) => ({ examId: x.exam_id, studentId: x.student_id, grade: Number(x.grade), reason: x.reason, createdAt: x.created_at }));
    for (const e of ev.data ?? []) configs.set(e.id, { minPpm: e.min_ppm, allowedErrors: e.allowed_errors, penalty: Number(e.penalty) });
  }

  const now = Date.now();
  return exams.map((exam) => {
    const mine = status.filter((s) => s.exam_id === exam.id).map((s) => ({ deadline: s.deadline, submittedAt: s.submitted_at, voided: s.voided }));
    const st2 = myExamStatus(exam, mine, reopened.has(exam.id), now);
    let grade: number | null = null;
    if (exam.showGrade && st2 === 'submitted') {
      const o = overrides.filter((x) => x.examId === exam.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      const att = attempts.find((x) => x.examId === exam.id);
      const cfg = configs.get(exam.evaluationId);
      grade = o ? o.grade : att && cfg ? gradeExercise(att.ppm, att.errors, cfg).grade : null;
    }
    return { exam, status: st2, grade };
  });
}
