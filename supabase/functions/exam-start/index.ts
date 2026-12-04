// Empieza (o continúa) el examen de un alumno. El servidor fija la hora de inicio y la hora límite,
// y solo aquí recibe el alumno el texto (apartado 10.2 de la spec).
import { corsHeaders, FORBIDDEN, getCaller, json, readBody, serviceClient } from '../_shared/auth.ts';
import { ATTEMPT_COLS, type AttemptRow, EXAM_COLS, type ExamRow, examText, UUID } from '../_shared/exams-server.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = serviceClient();
  const caller = await getCaller(req, db);
  const { examId } = await readBody(req);
  if (!caller || !caller.active || caller.role !== 'student' || typeof examId !== 'string' || !UUID.test(examId)) {
    return json(403, { error: FORBIDDEN });
  }
  const exam = await db.selectOne<ExamRow>('exams', `select=${EXAM_COLS}&id=eq.${examId}`);
  const enrolled = exam && await db.selectOne('enrollments', `select=student_id&student_id=eq.${caller.id}&group_id=eq.${exam.group_id}`);
  if (!exam || !enrolled) return json(403, { error: FORBIDDEN });

  const now = Date.now();
  const reply = async (a: AttemptRow) => json(200, {
    attemptId: a.id, text: await examText(db, exam.id), deadline: new Date(a.deadline).toISOString(),
    serverNow: new Date(now).toISOString(), allowBackspace: exam.allow_backspace, title: exam.title, keyLog: a.key_log ?? [],
    startedAt: new Date(a.started_at).toISOString(), leftWindow: a.left_window ?? [],
  });

  const current = await db.selectOne<AttemptRow>('exam_attempts',
    `select=${ATTEMPT_COLS}&exam_id=eq.${exam.id}&student_id=eq.${caller.id}&voided_at=is.null`);
  // Un intento en curso se continúa con lo guardado, sin reiniciar el reloj.
  if (current && !current.submitted_at && now < Date.parse(current.deadline)) return reply(current);

  const reopen = await db.selectOne<{ id: string; reopened_by: string }>('exam_reopens',
    `select=id,reopened_by&exam_id=eq.${exam.id}&student_id=eq.${caller.id}&used_at=is.null&order=created_at.asc`);
  if (!reopen) {
    if (current) return json(409, { error: 'Ya has hecho este examen' });
    if (now < Date.parse(exam.opens_at)) return json(403, { error: 'Este examen aún no está abierto' });
    if (now > Date.parse(exam.closes_at)) return json(403, { error: 'Este examen ya está cerrado' });
  } else {
    const stamp = new Date(now).toISOString();
    if (current) {
      const v = await db.update('exam_attempts', `id=eq.${current.id}`, { voided_at: stamp, voided_by: reopen.reopened_by });
      if (v.error) return json(500, { error: 'No se ha podido empezar el examen' });
    }
    await db.update('exam_reopens', `id=eq.${reopen.id}`, { used_at: stamp });
  }

  const attempt: AttemptRow = {
    id: crypto.randomUUID(), exam_id: exam.id, student_id: caller.id, started_at: new Date(now).toISOString(),
    deadline: new Date(now + exam.time_limit_s * 1000).toISOString(), submitted_at: null, key_log: [],
  };
  const ins = await db.insert('exam_attempts', { ...attempt, group_id: exam.group_id });
  if (ins.error) {
    // Dos pestañas a la vez: se continúa el intento que ganó.
    const winner = await db.selectOne<AttemptRow>('exam_attempts',
      `select=${ATTEMPT_COLS}&exam_id=eq.${exam.id}&student_id=eq.${caller.id}&voided_at=is.null`);
    return winner && !winner.submitted_at ? reply(winner) : json(500, { error: 'No se ha podido empezar el examen' });
  }
  return reply(attempt);
});
