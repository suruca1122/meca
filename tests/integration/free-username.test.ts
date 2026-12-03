import { beforeAll, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createGroup } from '../../src/data/groups';
import { freeUsername } from '../../src/data/people';
import { callFn, ensureYear, seedAdmin, signIn } from './helpers';

let teacherB: SupabaseClient;
let student: SupabaseClient;

beforeAll(async () => {
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  await ensureYear();
  const ta = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Profe A', username: 'profe.a.fu', password: 'clave-segura' });
  await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Profe B', username: 'profe.b.fu', password: 'clave-segura' });
  const teacherA = await signIn('profe.a.fu', 'clave-segura');
  teacherB = await signIn('profe.b.fu', 'clave-segura');
  const g = await createGroup({ level: 'medio', name: 'Grupo de A', teacherId: ta.body.userId }, teacherA);
  const s = await callFn(teacherA, 'create-user', { role: 'student', fullName: 'Rocío Fuentes', username: 'rfuentes', groupId: g.id });
  student = await signIn('rfuentes', s.body.password);
});

test('la sugerencia tiene en cuenta a los alumnos de otros profesores', async () => {
  expect(await freeUsername('rfuentes', teacherB)).toBe('rfuentes2');
  expect(await freeUsername('nadie.asi', teacherB)).toBe('nadie.asi');
});

test('un alumno no puede consultar usuarios', async () => {
  await expect(freeUsername('rfuentes', student)).rejects.toThrow();
});
