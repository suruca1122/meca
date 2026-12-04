import { beforeAll, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { adminClient, callFn, ensureYear, seedAdmin, signIn } from './helpers';

let teacher: SupabaseClient;
let student: SupabaseClient;
let other: SupabaseClient;
let studentId: string;
let evaluationId: string;
let otherEvaluationId: string;

const minutes = (m: number) => new Date(Date.now() + m * 60000).toISOString();

async function newExam(opts: { opensIn?: number; closesIn?: number; showGrade?: boolean; evaluation?: string; body?: string; as?: SupabaseClient } = {}) {
  const db = opts.as ?? teacher;
  const { data, error } = await db.from('exams').insert({
    evaluation_id: opts.evaluation ?? evaluationId, title: 'Examen', source: 'lesson', lesson_number: 1, exercise_number: 1,
    time_limit_s: 120, opens_at: minutes(opts.opensIn ?? -5), closes_at: minutes(opts.closesIn ?? 60), show_grade: opts.showGrade ?? false,
  }).select('id').single();
  if (error) throw error;
  const t = await db.from('exam_texts').insert({ exam_id: data.id, body: opts.body ?? 'asdf' });
  if (t.error) throw t.error;
  return data.id as string;
}

beforeAll(async () => {
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  await ensureYear();
  const sfx = Date.now() % 100000;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Elena Ruiz', username: `eruiz${sfx}`, password: 'clave-segura' });
  teacher = await signIn(`eruiz${sfx}`, 'clave-segura');
  const t2 = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Otro Profe', username: `oprof${sfx}`, password: 'clave-segura' });
  const teacher2 = await signIn(`oprof${sfx}`, 'clave-segura');
  const year = (await adminClient().from('school_years').select('id').eq('status', 'active').single()).data!.id;
  const g = (await teacher.from('groups').insert({ school_year_id: year, level: 'medio', name: 'Exámenes', teacher_id: t.body.userId }).select('id').single()).data!;
  const g2 = (await teacher2.from('groups').insert({ school_year_id: year, level: 'medio', name: 'Otro', teacher_id: t2.body.userId }).select('id').single()).data!;
  evaluationId = (await teacher.from('evaluations').select('id').eq('group_id', g.id).eq('ordinal', 1).single()).data!.id;
  otherEvaluationId = (await teacher2.from('evaluations').select('id').eq('group_id', g2.id).eq('ordinal', 1).single()).data!.id;
  const s = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Pablo Gil', username: `pgil${sfx}`, groupId: g.id });
  studentId = s.body.userId;
  student = await signIn(`pgil${sfx}`, s.body.password);
  const o = await callFn(teacher2, 'create-user', { role: 'student', fullName: 'Rita Sol', username: `rsol${sfx}`, groupId: g2.id });
  other = await signIn(`rsol${sfx}`, o.body.password);
  // Examen del otro grupo, para probar que Pablo no puede empezarlo
  (globalThis as { otherExam?: string }).otherExam = await newExam({ evaluation: otherEvaluationId, as: teacher2 });
});

test('el alumno empieza un examen abierto y recibe el texto y la hora límite del servidor', async () => {
  const id = await newExam();
  const before = Date.now();
  const r = await callFn(student, 'exam-start', { examId: id });
  expect(r.status).toBe(200);
  expect(r.body).toMatchObject({ text: 'asdf', allowBackspace: false, title: 'Examen', keyLog: [] });
  const deadline = Date.parse(r.body.deadline);
  expect(deadline - Date.parse(r.body.serverNow)).toBe(120000);
  expect(Math.abs(deadline - (before + 120000))).toBeLessThan(5000);
});

test('no puede empezar antes de que abra ni después de que cierre', async () => {
  const early = await callFn(student, 'exam-start', { examId: await newExam({ opensIn: 30, closesIn: 90 }) });
  expect(early).toMatchObject({ status: 403, body: { error: 'Este examen aún no está abierto' } });
  const late = await callFn(student, 'exam-start', { examId: await newExam({ opensIn: -120, closesIn: -60 }) });
  expect(late).toMatchObject({ status: 403, body: { error: 'Este examen ya está cerrado' } });
});

test('entrega: el servidor mide pulsaciones, errores y PPM y devuelve la nota', async () => {
  const id = await newExam({ showGrade: true });
  const s = await callFn(student, 'exam-start', { examId: id });
  const r = await callFn(student, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [['a', 0], ['s', 500], ['x', 1000], ['f', 1500]], leftWindow: [700], final: true });
  expect(r.status).toBe(200);
  expect(r.body).toMatchObject({ submitted: true, gradeVisible: true, keystrokes: 4, errors: 1, ppm: 160 });
  expect(r.body.grade).toBe(10);
  const { data } = await teacher.from('exam_attempts').select('typed, left_window, submitted_at').eq('id', s.body.attemptId).single();
  expect(data).toMatchObject({ typed: 'asxf', left_window: [700] });
  expect(data!.submitted_at).not.toBeNull();
});

test('con la nota oculta, la entrega no devuelve medidas ni nota', async () => {
  const id = await newExam();
  const s = await callFn(student, 'exam-start', { examId: id });
  const r = await callFn(student, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [['a', 0], ['s', 500]], leftWindow: [], final: true });
  expect(r).toMatchObject({ status: 200, body: { submitted: true, gradeVisible: false } });
  expect(r.body).not.toHaveProperty('ppm');
  expect(r.body).not.toHaveProperty('grade');
});

test('las pulsaciones con tiempo mayor que el transcurrido según el servidor no cuentan', async () => {
  const id = await newExam({ showGrade: true });
  const s = await callFn(student, 'exam-start', { examId: id });
  const r = await callFn(student, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [['a', 0], ['s', 1000], ['d', 60000], ['f', 600000]], leftWindow: [], final: true });
  expect(r.body.keystrokes).toBe(2);
});

test('no puede entregar dos veces', async () => {
  const id = await newExam();
  const s = await callFn(student, 'exam-start', { examId: id });
  await callFn(student, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [['a', 0]], leftWindow: [], final: true });
  const again = await callFn(student, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [['a', 0]], leftWindow: [], final: true });
  expect(again).toMatchObject({ status: 409, body: { error: 'Este examen ya está entregado' } });
  const restart = await callFn(student, 'exam-start', { examId: id });
  expect(restart).toMatchObject({ status: 409, body: { error: 'Ya has hecho este examen' } });
});

test('no puede empezar un examen de otro grupo, ni entregar el intento de otro', async () => {
  const r = await callFn(student, 'exam-start', { examId: (globalThis as { otherExam?: string }).otherExam });
  expect(r.status).toBe(403);
  const id = await newExam();
  const s = await callFn(student, 'exam-start', { examId: id });
  const steal = await callFn(other, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [], leftWindow: [], final: true });
  expect(steal.status).toBe(403);
});

test('empezar otra vez continúa el mismo intento sin reiniciar el reloj', async () => {
  const id = await newExam();
  const s = await callFn(student, 'exam-start', { examId: id });
  await callFn(student, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [['a', 0], ['s', 300]], leftWindow: [150], final: false });
  const again = await callFn(student, 'exam-start', { examId: id });
  expect(again.status).toBe(200);
  expect(again.body).toMatchObject({ attemptId: s.body.attemptId, deadline: s.body.deadline, keyLog: [['a', 0], ['s', 300]], leftWindow: [150] });
  expect(Date.parse(again.body.startedAt)).toBe(Date.parse(s.body.startedAt));
  expect(Date.parse(s.body.deadline) - Date.parse(s.body.startedAt)).toBe(120000);
});

test('pasada la hora límite, cualquier guardado cuenta como entrega', async () => {
  const id = await newExam();
  const s = await callFn(student, 'exam-start', { examId: id });
  await adminClient().from('exam_attempts')
    .update({ started_at: minutes(-10), deadline: minutes(-8) }).eq('id', s.body.attemptId);
  const r = await callFn(student, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [['a', 0]], leftWindow: [], final: false });
  expect(r.body.submitted).toBe(true);
});

test('pasado el margen, se entrega lo último guardado a tiempo y no un registro nuevo', async () => {
  const id = await newExam({ showGrade: true });
  const s = await callFn(student, 'exam-start', { examId: id });
  await callFn(student, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [['a', 0]], leftWindow: [10], final: false });
  await adminClient().from('exam_attempts')
    .update({ started_at: minutes(-10), deadline: minutes(-8) }).eq('id', s.body.attemptId);
  const r = await callFn(student, 'exam-submit', {
    attemptId: s.body.attemptId, keyLog: [['a', 0], ['s', 100], ['d', 200], ['f', 300]], leftWindow: [], final: true,
  });
  expect(r.body).toMatchObject({ submitted: true, keystrokes: 1 });
  const { data } = await adminClient().from('exam_attempts').select('keystrokes, typed, left_window, submitted_at').eq('id', s.body.attemptId).single();
  expect(data).toMatchObject({ keystrokes: 1, typed: 'a', left_window: [10] });
  expect(data!.submitted_at).not.toBeNull();
});

test('con una reapertura puede repetirlo aunque haya cerrado, y el intento anterior queda anulado', async () => {
  const id = await newExam();
  const s = await callFn(student, 'exam-start', { examId: id });
  await callFn(student, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [['a', 0]], leftWindow: [], final: true });
  await teacher.from('exams').update({ opens_at: minutes(-120), closes_at: minutes(-60) }).eq('id', id);
  const { error } = await teacher.from('exam_reopens').insert({ exam_id: id, student_id: studentId, reason: 'Se fue la luz' });
  expect(error).toBeNull();
  const r = await callFn(student, 'exam-start', { examId: id });
  expect(r.status).toBe(200);
  expect(r.body.attemptId).not.toBe(s.body.attemptId);
  const { data } = await teacher.from('exam_attempts').select('id, voided_at').eq('exam_id', id).order('started_at');
  expect(data!.map((a) => a.voided_at !== null)).toEqual([true, false]);
  const { data: reopen } = await teacher.from('exam_reopens').select('used_at').eq('exam_id', id).single();
  expect(reopen!.used_at).not.toBeNull();
});

test('un registro con tiempos que retroceden se rechaza', async () => {
  const id = await newExam();
  const s = await callFn(student, 'exam-start', { examId: id });
  const r = await callFn(student, 'exam-submit', { attemptId: s.body.attemptId, keyLog: [['a', 500], ['s', 100]], leftWindow: [], final: true });
  expect(r).toMatchObject({ status: 400, body: { error: 'El registro de pulsaciones no es válido' } });
});
