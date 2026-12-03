import { beforeAll, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { callFn, ensureYear, seedAdmin, signIn } from './helpers';

let admin: SupabaseClient;
let yearId: string;
let carmen: SupabaseClient;
let carmenId: string;
let groupId: string;
let studentId: string;
let studentPassword: string;

beforeAll(async () => {
  const a = await seedAdmin();
  admin = await signIn(a.username, a.password);
  yearId = await ensureYear();
});

test('el admin da de alta a un profesor y este puede entrar', async () => {
  const r = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Carmen Navarro', username: ' CNavarro ' });
  expect(r.status).toBe(200);
  expect(r.body.username).toBe('cnavarro');
  expect(r.body.password).toHaveLength(8);
  carmenId = r.body.userId;
  carmen = await signIn('CNavarro', r.body.password);
});

test('un usuario no válido da el mensaje de la regla', async () => {
  const r = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'X', username: 'a b' });
  expect(r.status).toBe(400);
  expect(r.body.error).toBe('Entre 3 y 30 caracteres: letras sin tilde, números, punto, guion o guion bajo.');
});

test('la clave de un profesor debe tener al menos 8 caracteres', async () => {
  const r = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Corta Clave', username: 'cortaclave', password: 'abc' });
  expect(r.status).toBe(400);
  expect(r.body.error).toBe('La clave debe tener al menos 8 caracteres');
});

test('un profesor no puede dar de alta profesores', async () => {
  const r = await callFn(carmen, 'create-user', { role: 'teacher', fullName: 'Otro Profe', username: 'otroprofe' });
  expect(r.status).toBe(403);
  expect(r.body.error).toBe('No tienes permiso para hacer esto');
});

test('el profesor crea un grupo y da de alta a un alumno', async () => {
  const { data: g, error } = await carmen
    .from('groups').insert({ school_year_id: yearId, level: 'medio', name: '1º GM Gestión Administrativa', teacher_id: carmenId })
    .select('id, number').single();
  expect(error).toBeNull();
  groupId = g!.id;
  const r = await callFn(carmen, 'create-user', { role: 'student', fullName: 'Lucía García', username: 'lgarcia', groupId });
  expect(r.status).toBe(200);
  studentId = r.body.userId;
  studentPassword = r.body.password;
  const { data: enr } = await carmen.from('enrollments').select('group_id').eq('student_id', studentId);
  expect(enr).toEqual([{ group_id: groupId }]);
  await signIn('lgarcia', studentPassword);
});

test('un usuario repetido devuelve 409', async () => {
  const r = await callFn(carmen, 'create-user', { role: 'student', fullName: 'Lucía García', username: 'LGarcía', groupId });
  expect(r.status).toBe(409);
  expect(r.body.error).toBe('Ese usuario ya existe');
});

test('un profesor no puede dar de alta alumnos en el grupo de otro', async () => {
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Javier Echeverría', username: 'jecheverria', password: 'clave-segura' });
  const javier = await signIn('jecheverria', 'clave-segura');
  expect(t.status).toBe(200);
  const r = await callFn(javier, 'create-user', { role: 'student', fullName: 'Intruso', username: 'intruso', groupId });
  expect(r.status).toBe(403);
});

test('un alumno siempre se da de alta en un grupo', async () => {
  const r = await callFn(admin, 'create-user', { role: 'student', fullName: 'Sin Grupo', username: 'singrupo' });
  expect(r.status).toBe(400);
  expect(r.body.error).toBe('Falta el grupo del alumno');
});

test('el profesor restablece la clave de su alumno', async () => {
  const r = await callFn(carmen, 'reset-password', { userId: studentId });
  expect(r.status).toBe(200);
  await signIn('lgarcia', r.body.password);
  await expect(signIn('lgarcia', studentPassword)).rejects.toThrow();
});

test('el profesor no puede restablecer la clave de un profesor', async () => {
  const r = await callFn(carmen, 'reset-password', { userId: carmenId });
  expect(r.status).toBe(403);
});

test('dar de baja a un profesor impide entrar y el admin sigue viendo sus grupos', async () => {
  const pw = (await callFn(admin, 'reset-password', { userId: carmenId })).body.password;
  const off = await callFn(admin, 'set-active', { userId: carmenId, active: false });
  expect(off.status).toBe(200);
  expect(off.body.active).toBe(false);
  await expect(signIn('cnavarro', pw)).rejects.toThrow(/banned/i);
  const { data } = await admin.from('groups').select('id').eq('teacher_id', carmenId);
  expect(data!.length).toBe(1);
  const on = await callFn(admin, 'set-active', { userId: carmenId, active: true });
  expect(on.body.active).toBe(true);
  await signIn('cnavarro', pw);
});

test('una cuenta que no existe da 404 al administrador, no un error del servidor', async () => {
  const nadie = '00000000-0000-4000-8000-000000000999';
  const r1 = await callFn(admin, 'reset-password', { userId: nadie });
  expect(r1).toEqual({ status: 404, body: { error: 'Esa cuenta no existe' } });
  const r2 = await callFn(admin, 'set-active', { userId: nadie, active: false });
  expect(r2).toEqual({ status: 404, body: { error: 'Esa cuenta no existe' } });
});
