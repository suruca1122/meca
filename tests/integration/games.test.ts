import { beforeAll, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createGroup } from '../../src/data/groups';
import { gameBoard, listGames, listMyGames, saveGame } from '../../src/data/games';
import { loadStudentContext } from '../../src/student/context';
import { callFn, ensureYear, seedAdmin, signIn } from './helpers';

let teacher: SupabaseClient;
let ana: SupabaseClient;
let pablo: SupabaseClient;
let anaId: string;
let groupId: string;

beforeAll(async () => {
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  await ensureYear();
  const suffix = Date.now() % 100000;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Rosa Prieto', username: `rprieto${suffix}`, password: 'clave-segura' });
  teacher = await signIn(`rprieto${suffix}`, 'clave-segura');
  groupId = (await createGroup({ level: 'medio', name: 'Juegos', teacherId: t.body.userId }, teacher)).id;
  const s1 = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Ana Ruiz', username: `jruiz${suffix}`, groupId });
  anaId = s1.body.userId;
  ana = await signIn(`jruiz${suffix}`, s1.body.password);
  const s2 = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Pablo Sanz', username: `jsanz${suffix}`, groupId });
  pablo = await signIn(`jsanz${suffix}`, s2.body.password);
});

test('el alumno guarda partidas, sus compañeros las ven en el top y el profesor en su lista', async () => {
  const g = await saveGame({ game: 'rain', score: 140, level: 0, durationS: 75, accuracy: 0.96 }, ana);
  expect(g).toMatchObject({ game: 'rain', score: 140, durationS: 75, accuracy: 0.96, studentId: anaId });
  expect((await listMyGames(ana)).map((x) => x.score)).toEqual([140]);
  expect(await listMyGames(pablo)).toEqual([]);
  const board = await gameBoard(groupId, '2000-01-01T00:00:00Z', pablo);
  expect(board).toEqual([{ game: 'rain', studentId: anaId, shortName: 'Ana R.', isMe: false, best: 140 }]);
  expect((await listGames([anaId], teacher)).map((x) => x.game)).toEqual(['rain']);
  const ctx = await loadStudentContext(ana);
  expect(ctx.games).toHaveLength(1);
  expect(ctx.gameBoard[0]).toMatchObject({ isMe: true, best: 140 });
});
