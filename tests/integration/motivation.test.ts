import { beforeAll, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createGroup } from '../../src/data/groups';
import { getAvatar, getGroupSettings, groupBoard, listGoals, saveAvatar, saveGoal, saveGroupSettings, deleteGoal } from '../../src/data/motivation';
import { savePractice } from '../../src/data/practice';
import { loadStudentContext } from '../../src/student/context';
import { callFn, ensureYear, seedAdmin, signIn } from './helpers';

let teacher: SupabaseClient;
let ana: SupabaseClient;
let anaId: string;
let groupId: string;

beforeAll(async () => {
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  await ensureYear();
  const suffix = Date.now() % 100000;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Marta Gil', username: `mgil${suffix}`, password: 'clave-segura' });
  teacher = await signIn(`mgil${suffix}`, 'clave-segura');
  const g = await createGroup({ level: 'medio', name: 'Motivación', teacherId: t.body.userId }, teacher);
  groupId = g.id;
  const s1 = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Ana Ruiz Gómez', username: `aruiz${suffix}`, groupId });
  anaId = s1.body.userId;
  ana = await signIn(`aruiz${suffix}`, s1.body.password);
  const s2 = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Pablo Sanz', username: `psanz${suffix}`, groupId });
  const pablo = await signIn(`psanz${suffix}`, s2.body.password);
  const p = { source: 'reinforcement' as const, title: 'x', startedAt: new Date().toISOString(), durationMs: 60000, keystrokes: 120, errors: 1, keyErrors: {} };
  await savePractice(p, ana);
  await savePractice({ ...p, keystrokes: 100 }, pablo);
});

test('ajustes por defecto y guardados por el profesor', async () => {
  expect(await getGroupSettings(groupId, ana)).toEqual({ comparison: 'improvement', showCars: false, minAccuracy: 0.9, lessonMinPpm: null });
  await saveGroupSettings(groupId, { comparison: 'ppm', showCars: true, minAccuracy: 0.85, lessonMinPpm: 60 }, teacher);
  expect(await getGroupSettings(groupId, ana)).toEqual({ comparison: 'ppm', showCars: true, minAccuracy: 0.85, lessonMinPpm: 60 });
});

test('objetivos: el profesor los crea, edita y borra; el alumno los ve', async () => {
  const g = await saveGoal({ groupId, title: 'Practicar 1 hora', kind: 'minutes', target: 60, startsOn: '2026-12-01', dueOn: '2026-12-31', rewardKind: 'xp', rewardValue: '200' }, teacher);
  await saveGoal({ ...g, title: 'Practicar una hora' }, teacher);
  const seen = await listGoals(groupId, ana);
  expect(seen.map((x) => x.title)).toEqual(['Practicar una hora']);
  expect(seen[0]).toMatchObject({ kind: 'minutes', target: 60, rewardKind: 'xp', rewardValue: '200' });
  const extra = await saveGoal({ groupId, title: 'Borrar', kind: 'ppm', target: 150, startsOn: '2026-12-01', dueOn: '2026-12-31', rewardKind: 'trophy', rewardValue: 'Velocista' }, teacher);
  await deleteGoal(extra.id, teacher);
  expect(await listGoals(groupId, teacher)).toHaveLength(1);
});

test('el alumno guarda su avatar y su profesor lo ve', async () => {
  expect(await getAvatar(anaId, ana)).toBeNull();
  const cfg = { helmet: 'h-azul', car: 'c-rojo', visor: 'v-clara', sticker: 's-ninguna', accessory: 'a-ninguno', trail: 't-ninguna' };
  await saveAvatar(cfg, ana);
  await saveAvatar({ ...cfg, car: 'c-verde' }, ana);
  expect((await getAvatar(anaId, teacher))?.car).toBe('c-verde');
});

test('tablero del grupo y contexto del alumno', async () => {
  const board = await groupBoard(groupId, '2026-09-01T00:00:00Z', '2026-09-07T00:00:00Z', ana);
  expect(board.map((r) => [r.shortName, r.isMe]).sort()).toEqual([['Ana R.', true], ['Pablo S.', false]]);
  expect(board.find((r) => r.isMe)!.results).toEqual([[120, 1]]);
  const ctx = await loadStudentContext(ana);
  expect(ctx.settings.comparison).toBe('ppm');
  expect(ctx.goals).toHaveLength(1);
  expect(ctx.avatar?.car).toBe('c-verde');
  expect(ctx.board).toHaveLength(2);
  expect(ctx.evaluationName).toBe('1ª evaluación');
});
