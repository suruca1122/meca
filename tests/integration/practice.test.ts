import { beforeAll, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createGroup } from '../../src/data/groups';
import { getGroupUnlock, getUnlock, listMyResults, listResultsOfStudents, savePractice, setGroupUnlock, setUnlock } from '../../src/data/practice';
import { loadStudentContext } from '../../src/student/context';
import { listTexts, saveText } from '../../src/data/texts';
import { adminClient, callFn, ensureYear, seedAdmin, signIn } from './helpers';

let teacher: SupabaseClient;
let student: SupabaseClient;
let studentId: string;
let groupId: string;
let suffix: number;

beforeAll(async () => {
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  await ensureYear();
  suffix = Date.now() % 100000;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Rosa Prado', username: `rprado${suffix}`, password: 'clave-segura' });
  teacher = await signIn(`rprado${suffix}`, 'clave-segura');
  const g = await createGroup({ level: 'medio', name: 'Práctica', teacherId: t.body.userId }, teacher);
  const s = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Iker Sanz', username: `isanz${suffix}`, groupId: g.id });
  studentId = s.body.userId;
  groupId = g.id;
  student = await signIn(`isanz${suffix}`, s.body.password);
});

test('el alumno guarda una práctica y la base de datos calcula PPM y precisión', async () => {
  const r = await savePractice({
    source: 'lesson', lessonNumber: 1, exerciseNumber: 1, title: 'Dedos en su sitio', startedAt: new Date().toISOString(),
    durationMs: 120000, keystrokes: 300, errors: 6, keyErrors: { a: 6 },
  }, student);
  expect(r).toBe('saved');
  const [mine] = await listMyResults(5, student);
  expect(mine.ppm).toBe(150);
  expect(mine.accuracy).toBe(0.98);
  expect(mine.lessonNumber).toBe(1);
  expect(mine.keyErrors).toEqual({ a: 6 });
});

test('el profesor ve las prácticas de su alumno y abre lecciones', async () => {
  const results = await listResultsOfStudents([studentId], teacher);
  expect(results).toHaveLength(1);
  expect(await getUnlock(studentId, student)).toBe(1);
  await setUnlock(studentId, 5, teacher);
  expect(await getUnlock(studentId, student)).toBe(5);
});

test('el alumno ve los textos de práctica de su profesor y no los de examen', async () => {
  await saveText({ title: 'Para practicar', body: 'Texto de práctica.', forPractice: true, forExam: false, shared: false }, teacher);
  await saveText({ title: 'Solo examen', body: 'Texto de examen.', forPractice: false, forExam: true, shared: false }, teacher);
  const texts = await listTexts(student);
  expect(texts.map((t) => t.title)).toEqual(['Para practicar']);
  expect(texts[0].ownerName).toBe('Rosa Prado');
});

test('saveText normaliza el cuerpo pegado', async () => {
  const t = await saveText({ title: '  Pegado  ', body: 'Hola\t“mundo”  ', forPractice: true, forExam: false, shared: false }, teacher);
  expect(t.body).toBe('Hola "mundo"');
  expect(t.title).toBe('Pegado');
});

test('más de 1000 prácticas: el alumno y el profesor las reciben todas', async () => {
  const rows = Array.from({ length: 1100 }, (_, i) => ({
    student_id: studentId, source: 'lesson', lesson_number: 1, exercise_number: 1, title: `Masiva ${i}`,
    started_at: new Date().toISOString(), duration_ms: 60000, keystrokes: 100, errors: 0, key_errors: {},
  }));
  const { error } = await adminClient().from('practice_results').insert(rows);
  expect(error).toBeNull();
  const theirs = await listResultsOfStudents([studentId], teacher);
  expect(theirs.length).toBeGreaterThan(1100);
  const mine = await listMyResults(Infinity, student);
  expect(mine.length).toBe(theirs.length);
});

test('el profesor abre bloques al grupo y vale también para un alumno dado de alta después', async () => {
  expect(await getGroupUnlock(groupId, student)).toBe(1);
  await setGroupUnlock(groupId, 4, teacher);
  await setGroupUnlock(groupId, 6, teacher);
  expect(await getGroupUnlock(groupId, student)).toBe(6);
  const s2 = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Nora Vidal', username: `nvidal${suffix}`, groupId });
  const late = await signIn(`nvidal${suffix}`, s2.body.password);
  expect((await loadStudentContext(late)).unlockedUpTo).toBe(6);
  await expect(setGroupUnlock(groupId, 9, late)).rejects.toBeTruthy();
});
