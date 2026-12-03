begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

truncate public.practice_results, public.lesson_unlocks, public.custom_texts, public.audit_log, public.enrollments,
  public.evaluations, public.groups, public.group_counters, public.school_years, public.profiles cascade;
delete from auth.users;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000aa', 'profa@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000bb', 'profb@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'alux@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c2', 'aluy@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c3', 'aluz@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin', 'admin', 'Admin'),
  ('00000000-0000-0000-0000-0000000000aa', 'teacher', 'profa', 'Profe A'),
  ('00000000-0000-0000-0000-0000000000bb', 'teacher', 'profb', 'Profe B'),
  ('00000000-0000-0000-0000-0000000000c1', 'student', 'alux', 'Alumno X'),
  ('00000000-0000-0000-0000-0000000000c2', 'student', 'aluy', 'Alumno Y'),
  ('00000000-0000-0000-0000-0000000000c3', 'student', 'aluz', 'Alumno Z sin grupo');
insert into public.school_years (id, name) values ('00000000-0000-0000-0000-00000000c001', '2026-27');
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo A', '00000000-0000-0000-0000-0000000000aa'),
  ('00000000-0000-0000-0000-00000000d00b', '00000000-0000-0000-0000-00000000c001', 'basica', 'Grupo B', '00000000-0000-0000-0000-0000000000bb');
insert into public.enrollments (student_id, group_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00b');

set local role authenticated;

-- Alumno Y guarda una práctica
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
insert into public.practice_results (source, lesson_number, exercise_number, title, started_at, duration_ms, keystrokes, errors)
values ('lesson', 1, 1, 'Dedos en su sitio', now(), 60000, 100, 2);

-- Alumno X
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select lives_ok(
  $$ insert into public.practice_results (group_id, source, lesson_number, exercise_number, title, started_at, duration_ms, keystrokes, errors, key_errors)
     values ('00000000-0000-0000-0000-00000000d00b', 'lesson', 1, 1, 'Dedos en su sitio', now(), 120000, 300, 6, '{"a":2,"ñ":4}') $$,
  'X guarda una práctica aunque mande un grupo falso');
select results_eq($$ select group_id::text, ppm::text, accuracy::text from public.practice_results where student_id = auth.uid() $$,
  $$ values ('00000000-0000-0000-0000-00000000d00a', '150.0', '0.9800') $$, 'la práctica queda en su grupo real con PPM y precisión calculadas');
select is((select school_year_id::text from public.practice_results where student_id = auth.uid()), '00000000-0000-0000-0000-00000000c001', 'y en el curso activo');
select throws_ok(
  $$ insert into public.practice_results (student_id, source, title, started_at, duration_ms, keystrokes, errors)
     values ('00000000-0000-0000-0000-0000000000c2', 'reinforcement', 'x', now(), 60000, 100, 0) $$,
  '42501', null, 'X no puede guardar prácticas a nombre de Y');
select throws_ok($$ insert into public.practice_results (source, title, started_at, duration_ms, keystrokes, errors) values ('reinforcement', 'x', now(), 500, 10, 0) $$,
  '23514', null, 'menos de un segundo no vale');
select throws_ok($$ insert into public.practice_results (source, title, started_at, duration_ms, keystrokes, errors) values ('reinforcement', 'x', now(), 60000, 10, 11) $$,
  '23514', null, 'más errores que pulsaciones no vale');
select throws_ok($$ insert into public.practice_results (source, title, started_at, duration_ms, keystrokes, errors) values ('reinforcement', 'x', now(), 3000, 100, 0) $$,
  '23514', null, 'más de 1500 PPM no vale');
select throws_ok($$ insert into public.practice_results (source, title, started_at, duration_ms, keystrokes, errors) values ('reinforcement', 'x', now(), 100000000, 100, 0) $$,
  '23514', null, 'más de tres horas no vale');
select throws_ok($$ insert into public.practice_results (source, title, started_at, duration_ms, keystrokes, errors) values ('lesson', 'x', now(), 60000, 100, 0) $$,
  '23514', null, 'una lección necesita número de lección y ejercicio');
select throws_ok($$ insert into public.practice_results (source, title, started_at, duration_ms, keystrokes, errors) values ('custom', 'x', now(), 60000, 100, 0) $$,
  '23514', null, 'un texto propio necesita su id');
select is((select count(*)::int from public.practice_results), 1, 'X solo ve su práctica, no la de Y');
select throws_ok($$ update public.practice_results set errors = 0 $$, '42501', null, 'X no puede cambiar sus prácticas');
select throws_ok($$ delete from public.practice_results $$, '42501', null, 'X no puede borrar sus prácticas');
select throws_ok($$ insert into public.lesson_unlocks (student_id, up_to) values ('00000000-0000-0000-0000-0000000000c1', 20) $$,
  '42501', null, 'X no puede desbloquearse lecciones');

-- Alumno Z, sin grupo este curso
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select throws_ok($$ insert into public.practice_results (source, title, started_at, duration_ms, keystrokes, errors) values ('reinforcement', 'x', now(), 60000, 100, 0) $$,
  'P0001', 'No estás en ningún grupo este curso', 'sin grupo no se guardan prácticas');

-- Profesor A
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select throws_ok($$ insert into public.practice_results (source, title, started_at, duration_ms, keystrokes, errors) values ('reinforcement', 'x', now(), 60000, 100, 0) $$,
  '42501', null, 'un profesor no guarda prácticas');
select results_eq($$ select student_id::text from public.practice_results $$, $$ values ('00000000-0000-0000-0000-0000000000c1') $$,
  'A ve las prácticas de X y no las de Y');
insert into public.lesson_unlocks (student_id, up_to, unlocked_by) values ('00000000-0000-0000-0000-0000000000c1', 5, '00000000-0000-0000-0000-0000000000bb');
select is((select unlocked_by::text from public.lesson_unlocks), '00000000-0000-0000-0000-0000000000aa', 'el desbloqueo queda a nombre de quien lo hace');
insert into public.lesson_unlocks (student_id, up_to) values ('00000000-0000-0000-0000-0000000000c1', 8)
  on conflict (student_id) do update set up_to = excluded.up_to;
select results_eq($$ select up_to, unlocked_by::text from public.lesson_unlocks $$, $$ values (8, '00000000-0000-0000-0000-0000000000aa') $$,
  'A sube el desbloqueo a la lección 8');
select throws_ok($$ insert into public.lesson_unlocks (student_id, up_to) values ('00000000-0000-0000-0000-0000000000c2', 5) $$,
  '42501', null, 'A no puede desbloquear lecciones a Y');
select lives_ok($$ insert into public.custom_texts (title, body, for_practice, for_exam, shared) values
  ('Práctica de A', 'Texto de práctica.', true, false, true),
  ('Examen de A', 'Texto de examen.', false, true, false) $$, 'A crea un texto de práctica y otro de examen');
select throws_ok($$ insert into public.custom_texts (title, body, for_practice, for_exam) values ('Nada', 'x', false, false) $$,
  '23514', null, 'un texto necesita al menos un uso');

-- Profesor B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000bb","role":"authenticated"}', true);
select results_eq($$ select title from public.custom_texts $$, $$ values ('Práctica de A') $$, 'B ve el texto compartido de A y no el privado');
select is_empty($$ update public.custom_texts set title = 'Cambiado' returning id $$, 'B no puede cambiar el texto de A');
insert into public.custom_texts (title, body) values ('Práctica de B', 'Texto de B.');

-- Alumnos
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select results_eq($$ select title from public.custom_texts $$, $$ values ('Práctica de A') $$, 'X ve solo el texto de práctica de su profesor');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
select results_eq($$ select title from public.custom_texts $$, $$ values ('Práctica de B') $$, 'Y no ve los textos de A');

-- El admin ve todo y pasa el grupo de X a B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
select is((select count(*)::int from public.practice_results), 2, 'el admin ve todas las prácticas');
update public.groups set teacher_id = '00000000-0000-0000-0000-0000000000bb' where id = '00000000-0000-0000-0000-00000000d00a';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select results_eq($$ select title from public.custom_texts $$, $$ values ('Práctica de B') $$, 'tras la sustitución X ve los textos de B');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000bb","role":"authenticated"}', true);
select is((select count(*)::int from public.practice_results), 2, 'y B ve las prácticas de X (y las de Y)');

select * from finish();
rollback;
