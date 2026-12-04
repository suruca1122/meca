import { afterEach, beforeAll, expect, test } from 'vitest';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { createGroup } from '../../src/data/groups';
import { openLiveChannel } from '../../src/live/channel';
import { openStudentLive } from '../../src/live/LiveProvider';
import { createLiveSession } from '../../src/live/session';
import { callFn, ensureYear, seedAdmin, signIn } from './helpers';

type Who = { db: SupabaseClient; id: string };
let admin: Who, teacherA: Who, teacherB: Who, s1: Who, s2: Who, s3: Who;
let groupA: string, groupB: string;
const opened: { db: SupabaseClient; ch: RealtimeChannel }[] = [];

async function who(db: SupabaseClient): Promise<Who> {
  const { data } = await db.auth.getUser();
  await db.realtime.setAuth();
  return { db, id: data.user!.id };
}

beforeAll(async () => {
  const sfx = String(Date.now() % 100000);
  const a = await seedAdmin();
  admin = await who(await signIn(a.username, a.password));
  await ensureYear();
  await callFn(admin.db, 'create-user', { role: 'teacher', fullName: 'Profe A', username: `profea${sfx}`, password: 'clave-segura' });
  await callFn(admin.db, 'create-user', { role: 'teacher', fullName: 'Profe B', username: `profeb${sfx}`, password: 'clave-segura' });
  teacherA = await who(await signIn(`profea${sfx}`, 'clave-segura'));
  teacherB = await who(await signIn(`profeb${sfx}`, 'clave-segura'));
  groupA = (await createGroup({ level: 'medio', name: 'Vivo A', teacherId: teacherA.id }, teacherA.db)).id;
  groupB = (await createGroup({ level: 'medio', name: 'Vivo B', teacherId: teacherB.id }, teacherB.db)).id;
  const student = async (t: Who, g: string, u: string) => {
    const r = await callFn(t.db, 'create-user', { role: 'student', fullName: u, username: `${u}${sfx}`, groupId: g });
    return who(await signIn(`${u}${sfx}`, r.body.password));
  };
  s1 = await student(teacherA, groupA, 'vivouno');
  s2 = await student(teacherA, groupA, 'vivodos');
  s3 = await student(teacherB, groupB, 'vivotres');
});

// Un cliente reutiliza el canal si el nombre coincide: hay que cerrarlos entre pruebas.
afterEach(async () => {
  for (const { db, ch } of opened.splice(0)) await db.removeChannel(ch);
});

/** Se une al canal y espera a saber si entró. */
function join(w: Who, groupId: string): Promise<{ ch: RealtimeChannel; status: string; got: unknown[] }> {
  const ch = openLiveChannel(w.db, groupId, w.id);
  opened.push({ db: w.db, ch });
  const got: unknown[] = [];
  ch.on('broadcast', { event: 'status' }, ({ payload }) => got.push(payload));
  return new Promise((resolve) => {
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') resolve({ ch, status, got });
    });
  });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until(cond: () => boolean, ms = 5000) {
  const end = Date.now() + ms;
  while (!cond() && Date.now() < end) await wait(100);
  return cond();
}

test('el profesor recibe el estado de su alumno', async () => {
  const t = await join(teacherA, groupA);
  expect(t.status).toBe('SUBSCRIBED');
  const s = await join(s1, groupA);
  expect(s.status).toBe('SUBSCRIBED');
  await s.ch.send({ type: 'broadcast', event: 'status', payload: { studentId: s1.id, hola: 1 } });
  expect(await until(() => t.got.length > 0)).toBe(true);
  expect(t.got[0]).toMatchObject({ studentId: s1.id });
});

test('un alumno no recibe el estado de un compañero', async () => {
  const t = await join(teacherA, groupA);
  const other = await join(s2, groupA);
  expect(other.status).toBe('SUBSCRIBED');
  const s = await join(s1, groupA);
  await s.ch.send({ type: 'broadcast', event: 'status', payload: { studentId: s1.id, n: 2 } });
  expect(await until(() => t.got.some((p) => (p as { n?: number }).n === 2))).toBe(true);
  await wait(500);
  expect(other.got).toEqual([]);
});

test('un alumno no puede unirse al canal de otro grupo', async () => {
  const t = await join(teacherA, groupA);
  const intruder = await join(s3, groupA);
  expect(intruder.status).not.toBe('SUBSCRIBED');
  await intruder.ch.send({ type: 'broadcast', event: 'status', payload: { studentId: s3.id, n: 3 } }).catch(() => {});
  await wait(1500);
  expect(t.got.some((p) => (p as { n?: number }).n === 3)).toBe(false);
});

test('un profesor no recibe el canal de un grupo ajeno; el administrador sí', async () => {
  const b = await join(teacherB, groupA);
  expect(b.status).not.toBe('SUBSCRIBED');
  const ad = await join(admin, groupA);
  expect(ad.status).toBe('SUBSCRIBED');
  const s = await join(s1, groupA);
  await s.ch.send({ type: 'broadcast', event: 'status', payload: { studentId: s1.id, n: 4 } });
  expect(await until(() => ad.got.some((p) => (p as { n?: number }).n === 4))).toBe(true);
});

test('un alumno ve la presencia del profesor', async () => {
  const t = await join(teacherA, groupA);
  await t.ch.track({ role: 'teacher' });
  const s = await join(s1, groupA);
  expect(await until(() => Object.keys(s.ch.presenceState()).includes(teacherA.id))).toBe(true);
});

test('un compañero que se une sin «private» no recibe el estado', async () => {
  const t = await join(teacherA, groupA);
  const sneaky = s2.db.channel(`live:${groupA}`, { config: { private: false } });
  opened.push({ db: s2.db, ch: sneaky });
  const got: unknown[] = [];
  sneaky.on('broadcast', { event: 'status' }, ({ payload }) => got.push(payload));
  await new Promise<void>((r) => sneaky.subscribe((st) => { if (st !== 'CLOSED') r(); }));
  const s = await join(s1, groupA);
  await s.ch.send({ type: 'broadcast', event: 'status', payload: { studentId: s1.id, n: 6 } });
  expect(await until(() => t.got.some((p) => (p as { n?: number }).n === 6))).toBe(true);
  await wait(800);
  expect(got).toEqual([]);
});

test('openStudentLive nota al profesor mirando y le llega el estado', async () => {
  const t = await join(teacherA, groupA);
  await t.ch.track({ role: 'watcher' });
  const conn = openStudentLive(s1.id, s1.db);
  let watchers = 0;
  conn.onWatchers((n) => { watchers = n; });
  try {
    expect(await until(() => watchers === 1, 8000)).toBe(true);
    conn.send(createLiveSession().snapshot(s1.id));
    expect(await until(() => t.got.some((p) => (p as { studentId?: string }).studentId === s1.id))).toBe(true);
    expect(await until(() => Object.values(t.ch.presenceState<{ role?: string }>()).flat().some((p) => p.role === 'student'))).toBe(true);
  } finally {
    conn.close();
  }
});
