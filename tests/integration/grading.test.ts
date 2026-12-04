import { beforeAll, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { defaultConfig } from '@shared/grade';
import { applyDefaultsToGroups, listDefaults, listEvaluations, resetEvaluation, saveDefaults, saveEvaluationConfig } from '../../src/data/grading';
import { createExam, getExamText, listMyExams, setShowGrade } from '../../src/data/exams';
import { adminClient, callFn, ensureYear, seedAdmin, signIn } from './helpers';

let admin: SupabaseClient;
let teacher: SupabaseClient;
let student: SupabaseClient;
let groupId: string;

beforeAll(async () => {
  const a = await seedAdmin();
  admin = await signIn(a.username, a.password);
  await ensureYear();
  const sfx = Date.now() % 100000;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Nuria Vega', username: `nvega${sfx}`, password: 'clave-segura' });
  teacher = await signIn(`nvega${sfx}`, 'clave-segura');
  const year = (await adminClient().from('school_years').select('id').eq('status', 'active').single()).data!.id;
  groupId = (await teacher.from('groups').insert({ school_year_id: year, level: 'superior', name: 'Nota', teacher_id: t.body.userId }).select('id').single()).data!.id;
  const s = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Hugo Paz', username: `hpaz${sfx}`, groupId });
  student = await signIn(`hpaz${sfx}`, s.body.password);
});

test('el profesor guarda la tabla de una evaluación y la recupera marcada como cambiada', async () => {
  const [first] = await listEvaluations(groupId, teacher);
  expect(first.config).toEqual(defaultConfig('superior', 1));
  expect(first).toMatchObject({ ordinal: 1, method: 'mean', customized: false });
  const config = { ...first.config, minPpm: [65, ...first.config.minPpm.slice(1)], penalty: 0.25 };
  await saveEvaluationConfig(first.id, { config, method: 'weighted' }, teacher);
  const [again] = await listEvaluations(groupId, teacher);
  expect(again).toMatchObject({ config, method: 'weighted', customized: true });
  await resetEvaluation(first.id, teacher);
  const [reset] = await listEvaluations(groupId, teacher);
  expect(reset).toMatchObject({ config: defaultConfig('superior', 1), customized: false, method: 'weighted' });
});

test('el administrador guarda los valores del centro y los aplica a un grupo', async () => {
  const before = await listDefaults('superior', admin);
  expect(before[1]).toEqual(defaultConfig('superior', 2));
  const changed = before.map((c) => ({ ...c, penalty: 0.75 }));
  await saveDefaults('superior', changed, admin);
  try {
    expect((await listDefaults('superior', admin))[0].penalty).toBe(0.75);
    await applyDefaultsToGroups([groupId], admin);
    const evals = await listEvaluations(groupId, teacher);
    expect(evals.map((e) => e.config.penalty)).toEqual([0.75, 0.75, 0.75]);
  } finally {
    await saveDefaults('superior', before, admin);
  }
});

test('createExam guarda el texto, que el alumno no puede leer, y la nota solo se ve si el profesor la muestra', async () => {
  const [first] = await listEvaluations(groupId, teacher);
  const exam = await createExam({
    evaluationId: first.id, title: 'Carta', source: 'lesson', lessonNumber: 1, exerciseNumber: 1, timeLimitS: 120,
    opensAt: new Date(Date.now() - 60000).toISOString(), closesAt: new Date(Date.now() + 3600000).toISOString(),
    weight: 0, allowBackspace: false, showGrade: false, body: 'asdf',
  }, teacher);
  expect(await getExamText(exam.id, teacher)).toBe('asdf');
  expect(await getExamText(exam.id, student)).toBeNull();

  const start = await callFn(student, 'exam-start', { examId: exam.id });
  await callFn(student, 'exam-submit', { attemptId: start.body.attemptId, keyLog: [['a', 0], ['s', 500], ['d', 1000], ['f', 1500]], leftWindow: [], final: true });
  let [mine] = await listMyExams(student);
  expect(mine).toMatchObject({ status: 'submitted', grade: null });
  await setShowGrade(exam.id, true, teacher);
  [mine] = await listMyExams(student);
  expect(mine).toMatchObject({ status: 'submitted', grade: 9 }); // 160 PPM en Superior 1ª = 9
});
