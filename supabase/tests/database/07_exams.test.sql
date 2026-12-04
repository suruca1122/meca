begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

truncate public.practice_results, public.lesson_unlocks, public.custom_texts, public.audit_log, public.enrollments,
  public.evaluations, public.groups, public.group_counters, public.school_years, public.profiles cascade;
delete from auth.users;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000aa', 'profa@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000bb', 'profb@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'alux@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c2', 'aluy@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name) values
  ('00000000-0000-0000-0000-0000000000aa', 'teacher', 'profa', 'Profe A'),
  ('00000000-0000-0000-0000-0000000000bb', 'teacher', 'profb', 'Profe B'),
  ('00000000-0000-0000-0000-0000000000c1', 'student', 'alux', 'Alumno X'),
  ('00000000-0000-0000-0000-0000000000c2', 'student', 'aluy', 'Alumno Y');
insert into public.school_years (id, name) values ('00000000-0000-0000-0000-00000000c001', '2026-27');
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo A', '00000000-0000-0000-0000-0000000000aa'),
  ('00000000-0000-0000-0000-00000000d00b', '00000000-0000-0000-0000-00000000c001', 'basica', 'Grupo B', '00000000-0000-0000-0000-0000000000bb');
insert into public.enrollments (student_id, group_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00b');

create temp table ids as select
  (select id from public.evaluations where group_id = '00000000-0000-0000-0000-00000000d00a' and ordinal = 1) as a1,
  (select id from public.evaluations where group_id = '00000000-0000-0000-0000-00000000d00b' and ordinal = 1) as b1;
grant select on ids to authenticated;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);

-- 1-2. La profesora A crea exámenes en su evaluación, no en la de otro grupo
insert into public.exams (id, evaluation_id, title, source, lesson_number, exercise_number, time_limit_s, opens_at, closes_at)
values ('00000000-0000-0000-0000-0000000e0001', (select a1 from ids), 'Examen 1', 'lesson', 1, 1, 120, now() - interval '1 hour', now() + interval '1 hour');
insert into public.exam_texts (exam_id, body) values ('00000000-0000-0000-0000-0000000e0001', 'asdf ñlkj');
insert into public.exams (id, evaluation_id, title, source, lesson_number, exercise_number, time_limit_s, opens_at, closes_at)
values ('00000000-0000-0000-0000-0000000e0002', (select a1 from ids), 'Examen sin empezar', 'lesson', 1, 2, 120, now(), now() + interval '1 hour');
select is((select group_id from public.exams where id = '00000000-0000-0000-0000-0000000e0001'),
  '00000000-0000-0000-0000-00000000d00a'::uuid, 'el examen toma el grupo de su evaluación');
select throws_ok(format($$insert into public.exams (evaluation_id, title, source, lesson_number, exercise_number, time_limit_s, opens_at, closes_at)
  values (%L, 'Ajeno', 'lesson', 1, 1, 120, now(), now() + interval '1 hour')$$, (select b1 from ids)), '42501', null,
  'no crea exámenes en la evaluación de otro grupo');

-- 3. La profesora lee el texto del examen
select is((select count(*)::int from public.exam_texts), 1, 'la profesora lee el texto del examen');

-- 4-6. El alumno X ve el examen de su grupo, pero no su texto, y no puede crear intentos
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select is((select count(*)::int from public.exams), 2, 'el alumno ve los exámenes de su grupo');
select is((select count(*)::int from public.exam_texts), 0, 'el alumno no lee el texto antes de empezar');
select throws_ok($$insert into public.exam_attempts (exam_id, student_id, group_id, started_at, deadline)
  values ('00000000-0000-0000-0000-0000000e0001', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a', now(), now())$$,
  '42501', null, 'el alumno no puede escribir intentos');

-- 7. El alumno de otro grupo no ve el examen
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
select is((select count(*)::int from public.exams), 0, 'el alumno de otro grupo no ve el examen');
select throws_ok($$insert into public.exam_reopens (exam_id, student_id, reason) values ('00000000-0000-0000-0000-0000000e0001', '00000000-0000-0000-0000-0000000000c2', 'x')$$,
  '42501', null, 'un alumno no puede reabrirse exámenes');

-- El servidor (clave maestra) registra un intento entregado del alumno X
reset role;
insert into public.exam_attempts (exam_id, student_id, group_id, started_at, deadline, submitted_at, keystrokes, errors, duration_ms, ppm, typed)
values ('00000000-0000-0000-0000-0000000e0001', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a',
        now() - interval '10 minutes', now() - interval '8 minutes', now() - interval '8 minutes', 9, 1, 30000, 18, 'asdf ñlkx');

-- 9. No puede haber dos intentos no anulados del mismo alumno
select throws_ok($$insert into public.exam_attempts (exam_id, student_id, group_id, started_at, deadline)
  values ('00000000-0000-0000-0000-0000000e0001', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a', now(), now())$$,
  '23505', null, 'un solo intento válido por alumno');
set local role authenticated;

-- 10-12. Con la nota oculta, el alumno no ve su intento ni su nota a mano, pero sabe que lo entregó
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
insert into public.exam_grade_overrides (exam_id, student_id, grade, reason)
values ('00000000-0000-0000-0000-0000000e0001', '00000000-0000-0000-0000-0000000000c1', 7.5, 'Revisado en clase');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select is((select count(*)::int from public.exam_attempts), 0, 'con la nota oculta, el alumno no ve sus medidas');
select is((select count(*)::int from public.exam_grade_overrides), 0, 'con la nota oculta, el alumno no ve la nota a mano');
select is((select (submitted_at is not null)::text || ',' || voided::text from public.my_exam_status(array['00000000-0000-0000-0000-0000000e0001']::uuid[])),
  'true,false', 'my_exam_status le dice que lo entregó');

-- 13. Con la nota visible, sí
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
update public.exams set show_grade = true where id = '00000000-0000-0000-0000-0000000e0001';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select is((select count(*)::int from public.exam_attempts) + (select count(*)::int from public.exam_grade_overrides), 2,
  'con la nota visible, el alumno ve su intento y su nota a mano');

-- 14-15. Notas a mano y reaperturas quedan en el registro; el motivo es obligatorio
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
insert into public.exam_reopens (exam_id, student_id, reason) values ('00000000-0000-0000-0000-0000000e0001', '00000000-0000-0000-0000-0000000000c1', 'Se fue la luz');
reset role;
select is((select string_agg(action || ':' || (details->>'reason'), ',' order by action) from public.audit_log where action like 'exam.%'),
  'exam.grade_overridden:Revisado en clase,exam.reopened:Se fue la luz', 'nota a mano y reapertura quedan en el registro con su motivo');
set local role authenticated;
select throws_ok($$insert into public.exam_grade_overrides (exam_id, student_id, grade, reason)
  values ('00000000-0000-0000-0000-0000000e0001', '00000000-0000-0000-0000-0000000000c1', 6, '  ')$$, '23514', null, 'el motivo no puede estar vacío');

-- 16-17. Solo se borra un examen que nadie ha empezado
delete from public.exams where id = '00000000-0000-0000-0000-0000000e0001';
select is((select count(*)::int from public.exams where id = '00000000-0000-0000-0000-0000000e0001'), 1, 'un examen empezado no se borra');
delete from public.exams where id = '00000000-0000-0000-0000-0000000e0002';
select is((select count(*)::int from public.exams where id = '00000000-0000-0000-0000-0000000e0002'), 0, 'un examen sin empezar sí se borra');

select * from finish();
rollback;
