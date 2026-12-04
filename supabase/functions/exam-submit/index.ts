// Guarda o entrega lo escrito en un examen. El servidor reaplica el registro de pulsaciones con el mismo motor
// que la web, descarta lo que pase de la hora límite según su reloj y calcula pulsaciones, errores y PPM.
import { corsHeaders, FORBIDDEN, getCaller, json, readBody, serviceClient } from '../_shared/auth.ts';
import { measureExam, validateLog } from '../_shared/exam.ts';
import { ATTEMPT_COLS, type AttemptRow, EXAM_COLS, type ExamRow, examText, GRACE_MS, UUID } from '../_shared/exams-server.ts';
import { gradeExercise } from '../_shared/grade.ts';

/** Margen por la latencia entre el navegador y el servidor. */
const LATENCY_MS = 2000;

function validLeftWindow(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length > 1000) return null;
  return v.every((t) => Number.isInteger(t) && t >= 0) ? (v as number[]) : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = serviceClient();
  const caller = await getCaller(req, db);
  const { attemptId, keyLog, leftWindow, final } = await readBody(req);
  if (!caller || !caller.active || caller.role !== 'student' || typeof attemptId !== 'string' || !UUID.test(attemptId)) {
    return json(403, { error: FORBIDDEN });
  }
  const attempt = await db.selectOne<AttemptRow>('exam_attempts',
    `select=${ATTEMPT_COLS}&id=eq.${attemptId}&student_id=eq.${caller.id}&voided_at=is.null`);
  if (!attempt) return json(403, { error: FORBIDDEN });
  if (attempt.submitted_at) return json(409, { error: 'Este examen ya está entregado' });

  const now = Date.now();
  // Pasado el margen ya no se acepta nada nuevo: se entrega lo último que se guardó a tiempo.
  const late = now > Date.parse(attempt.deadline) + GRACE_MS;
  const log = late ? (validateLog(attempt.key_log) ?? []) : validateLog(keyLog);
  const left = late ? (validLeftWindow(attempt.left_window ?? []) ?? []) : validLeftWindow(leftWindow ?? []);
  if (!log || !left) return json(400, { error: 'El registro de pulsaciones no es válido' });

  const exam = (await db.selectOne<ExamRow>('exams', `select=${EXAM_COLS}&id=eq.${attempt.exam_id}`))!;
  const elapsed = now - Date.parse(attempt.started_at);
  const limitMs = Math.min(exam.time_limit_s * 1000, elapsed + LATENCY_MS);
  const m = measureExam(await examText(db, exam.id), log, { allowBackspace: exam.allow_backspace, limitMs });
  const submitted = final === true || late;

  const upd = await db.update('exam_attempts', `id=eq.${attempt.id}&submitted_at=is.null`, {
    key_log: log, typed: m.typed, keystrokes: m.keystrokes, errors: m.errors, duration_ms: m.durationMs, ppm: m.ppm,
    left_window: left, ...(submitted ? { submitted_at: new Date(now).toISOString() } : {}),
  });
  if (upd.error) return json(500, { error: 'No se ha podido guardar el examen' });

  if (!exam.show_grade) return json(200, { submitted, gradeVisible: false });
  const ev = await db.selectOne<{ min_ppm: number[]; allowed_errors: number[]; penalty: number | string }>(
    'evaluations', `select=min_ppm,allowed_errors,penalty&id=eq.${exam.evaluation_id}`);
  const grade = ev ? gradeExercise(m.ppm, m.errors, { minPpm: ev.min_ppm, allowedErrors: ev.allowed_errors, penalty: Number(ev.penalty) }).grade : null;
  return json(200, { submitted, gradeVisible: true, keystrokes: m.keystrokes, errors: m.errors, ppm: m.ppm, grade });
});
