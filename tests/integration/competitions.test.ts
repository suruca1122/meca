import { beforeAll, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { newScreenCode } from '../../supabase/functions/_shared/competition';
import { listEntries } from '../../src/data/competitions';
import { adminClient, callFn, ensureYear, seedAdmin, signIn } from './helpers';

let admin: SupabaseClient;
let teacher: SupabaseClient;
let ana: SupabaseClient;
let bea: SupabaseClient;
let cris: SupabaseClient;
const ids: Record<string, string> = {};
let competitionId: string;
let groupId: string;

const service = () => adminClient();

async function newRound(position: number, opts: { duration?: number; riders?: string[]; body?: string } = {}) {
  const { data, error } = await admin.from('competition_rounds').insert({
    competition_id: competitionId, position, name: `Ronda ${position}`, duration_s: opts.duration ?? 60, source: 'lesson',
    lesson_number: 1, exercise_number: 1, body: opts.body ?? 'asdf jklñ asdf jklñ',
  }).select('id').single();
  if (error) throw error;
  const riders = opts.riders ?? [ids.ana, ids.bea];
  if (riders.length) {
    const e = await admin.from('competition_entries').insert(riders.map((s) => ({ round_id: data.id, student_id: s })));
    if (e.error) throw e.error;
  }
  return data.id as string;
}

/** Simula que la salida se dio hace `agoMs` (para no esperar en la prueba). */
async function startedAgo(roundId: string, agoMs: number, durationS = 60) {
  const startsAt = Date.now() - agoMs;
  const { error } = await service().from('competition_rounds')
    .update({ starts_at: new Date(startsAt).toISOString(), ends_at: new Date(startsAt + durationS * 1000).toISOString() }).eq('id', roundId);
  if (error) throw error;
}

let position = 0;
const nextPos = () => ++position;

beforeAll(async () => {
  const a = await seedAdmin();
  admin = await signIn(a.username, a.password);
  await ensureYear();
  const sfx = Date.now() % 100000;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Marta Ríos', username: `mrios${sfx}`, password: 'clave-segura' });
  teacher = await signIn(`mrios${sfx}`, 'clave-segura');
  const year = (await service().from('school_years').select('id').eq('status', 'active').single()).data!.id;
  const g = (await teacher.from('groups').insert({ school_year_id: year, level: 'medio', name: 'Liga', teacher_id: t.body.userId }).select('id').single()).data!;
  for (const [key, name] of [['ana', 'Ana Paz'], ['bea', 'Bea Luna'], ['cris', 'Cris Mar']] as const) {
    const s = await callFn(teacher, 'create-user', { role: 'student', fullName: name, username: `${key}${sfx}`, groupId: g.id });
    ids[key] = s.body.userId;
    const c = await signIn(`${key}${sfx}`, s.body.password);
    if (key === 'ana') ana = c; else if (key === 'bea') bea = c; else cris = c;
  }
  const c = await admin.from('competitions').insert({ name: 'Liga de prueba', screen_code: newScreenCode() })
    .select('id').single();
  if (c.error) throw c.error;
  competitionId = c.data.id;
  groupId = g.id;
  await admin.from('competition_groups').insert({ competition_id: competitionId, group_id: g.id, centre_label: 'Centro A' });
});

test('solo Administración da la salida, con 2 participantes como mínimo', async () => {
  const one = await newRound(nextPos(), { riders: [ids.ana] });
  expect((await callFn(teacher, 'competition-start', { roundId: one, action: 'start' })).status).toBe(403);
  expect((await callFn(admin, 'competition-start', { roundId: one, action: 'start' })).status).toBe(400);
  await admin.from('competition_rounds').delete().eq('id', one);
});

test('un docente da la salida en su competición, con su grupo, y no en la de Administración', async () => {
  const c = await teacher.from('competitions').insert({ name: 'Carrera de clase', screen_code: newScreenCode() }).select('id').single();
  if (c.error) throw c.error;
  const steps = [
    await teacher.from('competition_groups').insert({ competition_id: c.data.id, group_id: groupId, centre_label: 'Liga' }),
    await teacher.from('competition_members').insert([ids.ana, ids.bea].map((s) => ({ competition_id: c.data.id, student_id: s }))),
  ];
  for (const st of steps) if (st.error) throw st.error;
  const r = await teacher.from('competition_rounds').insert({
    competition_id: c.data.id, position: 1, name: 'Ronda 1', duration_s: 60, source: 'lesson', lesson_number: 1, exercise_number: 1, body: 'asdf jklñ',
  }).select('id').single();
  if (r.error) throw r.error;
  const e = await teacher.from('competition_entries').insert([ids.ana, ids.bea].map((s) => ({ round_id: r.data.id, student_id: s })));
  if (e.error) throw e.error;
  const mine = await callFn(teacher, 'competition-start', { roundId: r.data.id, action: 'start' });
  expect(mine.status).toBe(200);
  expect((await callFn(teacher, 'competition-start', { roundId: r.data.id, action: 'cancel' })).status).toBe(200);
  const theirs = await newRound(nextPos());
  expect((await callFn(teacher, 'competition-start', { roundId: theirs, action: 'start' })).status).toBe(403);
  await admin.from('competition_rounds').delete().eq('id', theirs);
  await service().from('competitions').delete().eq('id', c.data.id);
});

test('la salida es 10 s después, se puede anular antes y no se solapan rondas', async () => {
  const r1 = await newRound(nextPos());
  const r2 = await newRound(nextPos());
  const s = await callFn(admin, 'competition-start', { roundId: r1, action: 'start' });
  expect(s.status).toBe(200);
  expect(Math.abs(Date.parse(s.body.startsAt) - Date.parse(s.body.serverNow) - 10_000)).toBeLessThan(1500);
  expect(Date.parse(s.body.endsAt) - Date.parse(s.body.startsAt)).toBe(60_000);
  expect(await callFn(admin, 'competition-start', { roundId: r2, action: 'start' })).toMatchObject({ status: 409, body: { error: 'Ya hay otra ronda en curso' } });
  expect(await callFn(admin, 'competition-start', { roundId: r1, action: 'start' })).toMatchObject({ status: 409, body: { error: 'Esta ronda ya ha empezado' } });
  expect((await callFn(admin, 'competition-start', { roundId: r1, action: 'cancel' })).status).toBe(200);
  expect((await service().from('competition_rounds').select('starts_at').eq('id', r1).single()).data!.starts_at).toBeNull();
  await startedAgo(r1, 5000);
  expect(await callFn(admin, 'competition-start', { roundId: r1, action: 'cancel' })).toMatchObject({ status: 409, body: { error: 'La salida ya se ha dado' } });
  await startedAgo(r1, 200_000);
  await admin.from('competition_rounds').delete().eq('id', r2);
});

test('entrar: solo participantes, y el texto llega con la salida', async () => {
  const r = await newRound(nextPos());
  expect((await callFn(cris, 'competition-play', { roundId: r, action: 'join' })).status).toBe(403);
  const before = await callFn(ana, 'competition-play', { roundId: r, action: 'join' });
  expect(before).toMatchObject({ status: 200, body: { text: null, startsAt: null, name: `Ronda ${position}`, competitionName: 'Liga de prueba', submitted: false, position: null } });
  expect((await service().from('competition_entries').select('joined_at').eq('round_id', r).eq('student_id', ids.ana).single()).data!.joined_at).not.toBeNull();
  await startedAgo(r, 1000);
  const after = await callFn(ana, 'competition-play', { roundId: r, action: 'join' });
  expect(after.body.text).toBe('asdf jklñ asdf jklñ');
  await startedAgo(r, 200_000);
});

test('guardar: el servidor mide, ignora cifras inventadas y lo que pase de la hora de fin', async () => {
  const r = await newRound(nextPos());
  expect((await callFn(ana, 'competition-play', { roundId: r, action: 'save', keyLog: [], leftWindow: [] })).status).toBe(409);
  await startedAgo(r, 30_000);
  const log = [['a', 1000], ['s', 2000], ['x', 3000], ['f', 4000], ['j', 61_000]];
  const s = await callFn(ana, 'competition-play', { roundId: r, action: 'save', keyLog: log, leftWindow: [1500], netPpm: 999 });
  expect(s.status).toBe(200);
  expect(s.body).toMatchObject({ submitted: false, keystrokes: 4, errors: 1 });
  expect(s.body.netPpm).toBe(0); // (4 − 5) × 60 000 / 30 000 → 0
  const again = await callFn(ana, 'competition-play', { roundId: r, action: 'join' });
  expect(again.body.keyLog).toEqual(log);
  expect(again.body.leftWindow).toEqual([1500]);
  await startedAgo(r, 200_000);
});

test('al pasar la hora de fin se entrega con la duración completa y da el puesto', async () => {
  const r = await newRound(nextPos(), { body: 'asdf asdf asdf asdf asdf asdf asdf asdf' });
  await startedAgo(r, 61_000);
  const keys = (s: string) => [...s].map((k, i) => [k, 1000 + i * 200]);
  const a = await callFn(ana, 'competition-play', { roundId: r, action: 'save', keyLog: keys('asdf asdf asdf asdf'), leftWindow: [] });
  expect(a.body).toMatchObject({ submitted: true, keystrokes: 19, errors: 0, netPpm: 19 });
  const b = await callFn(bea, 'competition-play', { roundId: r, action: 'save', keyLog: keys('asdf asdf'), leftWindow: [] });
  expect(b.body.submitted).toBe(true);
  expect((await callFn(ana, 'competition-play', { roundId: r, action: 'save', keyLog: [], leftWindow: [] }))).toMatchObject({ status: 409, body: { error: 'Ya está entregada' } });
  expect((await callFn(ana, 'competition-play', { roundId: r, action: 'join' })).body.position).toBeNull();
  await startedAgo(r, 92_000);
  expect((await callFn(ana, 'competition-play', { roundId: r, action: 'join' })).body.position).toBe(1);
  expect((await callFn(bea, 'competition-play', { roundId: r, action: 'join' })).body.position).toBe(2);
});

test('al volver a entrar tras entregar, la persona recibe sus cifras; antes de entregar, no', async () => {
  const r = await newRound(nextPos(), { body: 'asdf asdf asdf asdf asdf asdf asdf asdf' });
  expect((await callFn(ana, 'competition-play', { roundId: r, action: 'join' })).body.mine).toBeNull();
  await startedAgo(r, 61_000);
  const keys = (s: string) => [...s].map((k, i) => [k, 1000 + i * 200]);
  await callFn(ana, 'competition-play', { roundId: r, action: 'save', keyLog: keys('asdf asdf asdf asdx'), leftWindow: [] });
  const j = await callFn(ana, 'competition-play', { roundId: r, action: 'join' });
  expect(j.body.mine).toEqual({ netPpm: 14, keystrokes: 19, errors: 1, accuracy: expect.closeTo(18 / 19, 5) });
});

test('quien deja de guardar a medias cuenta sobre la duración completa, no sobre lo que escribió', async () => {
  const r = await newRound(nextPos(), { body: 'asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf' });
  await startedAgo(r, 20_000);
  const keys = (s: string) => [...s].map((k, i) => [k, 500 + i * 400]);
  // Ana escribe 20 pulsaciones en 20 s y cierra el navegador: 60 PPM netas en ese momento
  const a = await callFn(ana, 'competition-play', { roundId: r, action: 'save', keyLog: keys('asdf asdf asdf asdf '), leftWindow: [] });
  expect(a.body).toMatchObject({ submitted: false, netPpm: 60 });
  // Bea aguanta el minuto entero y entrega 30 pulsaciones: 30 PPM netas
  await startedAgo(r, 61_000);
  const b = await callFn(bea, 'competition-play', { roundId: r, action: 'save', keyLog: keys('asdf asdf asdf asdf asdf asdf '), leftWindow: [] });
  expect(b.body).toMatchObject({ submitted: true, netPpm: 30 });
  await startedAgo(r, 92_000);
  const rows = await listEntries(r, admin);
  expect(rows.find((e) => e.studentId === ids.ana)).toMatchObject({ netPpm: 20 });
  const joinAna = await callFn(ana, 'competition-play', { roundId: r, action: 'join' });
  expect(joinAna.body).toMatchObject({ submitted: true, position: 2 });
  expect((await callFn(bea, 'competition-play', { roundId: r, action: 'join' })).body.position).toBe(1);
});

test('la competición no crea prácticas, partidas ni XP', async () => {
  const p = await service().from('practice_results').select('id').in('student_id', [ids.ana, ids.bea]);
  const g = await service().from('game_results').select('id').in('student_id', [ids.ana, ids.bea]);
  expect(p.data).toEqual([]);
  expect(g.data).toEqual([]);
});
