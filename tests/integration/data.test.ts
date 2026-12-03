import { beforeAll, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createGroup, listGroups } from '../../src/data/groups';
import { listTeachers } from '../../src/data/people';
import { callFn, ensureYear, seedAdmin, signIn } from './helpers';

let admin: SupabaseClient;
let ana: SupabaseClient;
let anaId: string;
let pedro: SupabaseClient;
let pedroId: string;

beforeAll(async () => {
  const a = await seedAdmin();
  admin = await signIn(a.username, a.password);
  await ensureYear();
  const t1 = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Ana Ruiz', username: 'aruiz.data', password: 'clave-segura' });
  const t2 = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Pedro Sanz', username: 'psanz.data', password: 'clave-segura' });
  anaId = t1.body.userId;
  pedroId = t2.body.userId;
  ana = await signIn('aruiz.data', 'clave-segura');
  pedro = await signIn('psanz.data', 'clave-segura');
});

test('createGroup numera por nivel', async () => {
  const g1 = await createGroup({ level: 'superior', name: 'Primero', teacherId: anaId }, ana);
  const g2 = await createGroup({ level: 'superior', name: 'Segundo', teacherId: anaId }, ana);
  expect(g2.number).toBe(g1.number + 1);
  expect(g1.teacherName).toBe('Ana Ruiz');
  expect(g1.createdAt).toBeTruthy();
  const g3 = await createGroup({ level: 'basica', name: 'De Pedro', teacherId: pedroId }, pedro);
  await callFn(pedro, 'create-user', { role: 'student', fullName: 'Alumno Uno', username: 'alumno.uno.data', groupId: g3.id });
});

test('el admin ve todos los grupos con profesor y número de alumnos', async () => {
  const all = await listGroups({}, admin);
  const dePedro = all.find((g) => g.name === 'De Pedro')!;
  expect(dePedro.teacherName).toBe('Pedro Sanz');
  expect(dePedro.studentCount).toBe(1);
  const levels = all.map((g) => g.level);
  expect(levels.indexOf('basica')).toBeLessThan(levels.lastIndexOf('superior'));
});

test('el profesor solo ve los suyos', async () => {
  const mine = await listGroups({ teacherId: anaId }, ana);
  expect(mine.map((g) => g.name)).toEqual(['Primero', 'Segundo']);
  const all = await listGroups({}, ana);
  expect(all.every((g) => g.teacherId === anaId)).toBe(true);
});

test('listTeachers devuelve profesores con sus grupos', async () => {
  const teachers = await listTeachers(admin);
  const p = teachers.find((t) => t.username === 'psanz.data')!;
  expect(p.groups.map((g) => g.name)).toEqual(['De Pedro']);
  expect(p.active).toBe(true);
});
