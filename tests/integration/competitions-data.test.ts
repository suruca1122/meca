import { beforeAll, expect, test } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { RACE_TEXT_MIN_CHARS } from '../../supabase/functions/_shared/competition';
import {
  createCompetition, createRound, entriesCsv, getBoard, listCandidates, listEntries, listMembers, listRounds, setCompetitionGroups, setMembers,
  type Competition,
} from '../../src/data/competitions';
import { localEnv } from './env';
import { adminClient, callFn, ensureYear, seedAdmin, signIn } from './helpers';

let admin: SupabaseClient;
let comp: Competition;
const ids: string[] = [];
let groupA: string;
let groupB: string;

beforeAll(async () => {
  const a = await seedAdmin();
  admin = await signIn(a.username, a.password);
  await ensureYear();
  const sfx = Date.now() % 100000;
  const year = (await adminClient().from('school_years').select('id').eq('status', 'active').single()).data!.id;
  const groups: string[] = [];
  for (const [i, name] of ['Uno', 'Dos'].entries()) {
    const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: `Profe ${name}`, username: `cd${i}${sfx}`, password: 'clave-segura' });
    const teacher = await signIn(`cd${i}${sfx}`, 'clave-segura');
    const g = (await teacher.from('groups').insert({ school_year_id: year, level: 'medio', name: `Grupo ${name}`, teacher_id: t.body.userId }).select('id').single()).data!;
    groups.push(g.id);
    const s = await callFn(teacher, 'create-user', { role: 'student', fullName: `Alumna ${name} Ruiz`, username: `cds${i}${sfx}`, groupId: g.id });
    ids.push(s.body.userId);
  }
  [groupA, groupB] = groups;
  comp = await createCompetition('Liga datos', admin);
});

test('crea la competición con un código de pantalla válido', () => {
  expect(comp.screenCode).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  expect(comp.scoring).toBe('last_round');
});

test('grupos con su centro e inscritos', async () => {
  await setCompetitionGroups(comp.id, [{ groupId: groupA, centreLabel: 'Centro A' }, { groupId: groupB, centreLabel: 'Centro B' }], admin);
  const candidates = await listCandidates(comp.id, admin);
  expect(candidates.map((c) => [c.fullName, c.centre])).toEqual([['Alumna Dos Ruiz', 'Centro B'], ['Alumna Uno Ruiz', 'Centro A']]);
  await setMembers(comp.id, ids, admin);
  expect((await listMembers(comp.id, admin)).map((m) => m.groupName).sort()).toEqual(['Grupo Dos', 'Grupo Uno']);
});

test('una ronda admite de 2 a 50 participantes', async () => {
  const base = { name: 'Ronda 1', durationS: 180, source: 'lesson' as const, lessonNumber: 1, exerciseNumber: 1, body: 'asdf jklñ', allowBackspace: false };
  await expect(createRound(comp.id, { ...base, studentIds: Array.from({ length: 51 }, () => ids[0]) }, admin)).rejects.toThrow('Una ronda admite de 2 a 50 participantes');
  await expect(createRound(comp.id, { ...base, studentIds: [ids[0]] }, admin)).rejects.toThrow('Una ronda admite de 2 a 50 participantes');
  const r = await createRound(comp.id, { ...base, studentIds: ids }, admin);
  expect(r.position).toBe(1);
  expect((await listRounds(comp.id, admin)).length).toBe(1);
  const body = (await adminClient().from('competition_rounds').select('body').eq('id', r.id).single()).data!.body as string;
  expect(body.length).toBeGreaterThanOrEqual(RACE_TEXT_MIN_CHARS);
  const entries = await listEntries(r.id, admin);
  expect(entries.map((e) => e.centre).sort()).toEqual(['Centro A', 'Centro B']);
});

test('la pantalla se lee sin sesión', async () => {
  const { API_URL, ANON_KEY } = localEnv();
  const anon = createClient(API_URL, ANON_KEY, { auth: { persistSession: false } });
  const b = await getBoard(comp.screenCode, anon);
  expect(b?.round?.riders.map((r) => r.status)).toEqual(['absent', 'absent']);
  expect(b?.centres.sort()).toEqual(['Centro A', 'Centro B']);
  expect(await getBoard('ZZZZZZ', anon)).toBeNull();
});

test('CSV con cabecera en español', async () => {
  const r = (await listRounds(comp.id, admin))[0];
  const csv = entriesCsv((await listEntries(r.id, admin)).map((e) => ({ ...e, position: null })));
  expect(csv.startsWith('﻿Puesto;Nombre;Centro;Grupo;PPM netas;PPM;Errores;Precisión;Salidas de la ventana;Estado')).toBe(true);
  expect(csv.split('\n').length).toBe(3);
});
