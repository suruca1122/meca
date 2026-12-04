begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

truncate public.practice_results, public.audit_log, public.enrollments, public.evaluations, public.groups,
  public.group_counters, public.school_years, public.profiles cascade;
delete from auth.users;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000aa', 'profa@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000bb', 'profb@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'c1@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c3', 'c3@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin', 'admin', 'Admin'),
  ('00000000-0000-0000-0000-0000000000aa', 'teacher', 'profa', 'Profe A'),
  ('00000000-0000-0000-0000-0000000000bb', 'teacher', 'profb', 'Profe B'),
  ('00000000-0000-0000-0000-0000000000c1', 'student', 'lucia', 'Lucía García López'),
  ('00000000-0000-0000-0000-0000000000c2', 'student', 'iker', 'Iker Pardo'),
  ('00000000-0000-0000-0000-0000000000c3', 'student', 'nora', 'Nora Vidal');
insert into public.school_years (id, name) values ('00000000-0000-0000-0000-00000000c001', '2026-27');
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo A', '00000000-0000-0000-0000-0000000000aa'),
  ('00000000-0000-0000-0000-00000000d00b', '00000000-0000-0000-0000-00000000c001', 'basica', 'Grupo B', '00000000-0000-0000-0000-0000000000bb');
insert into public.enrollments (student_id, group_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-00000000d00b');
-- Prácticas: Lucía 100 PPM antes del lunes y 130 después; Iker 90 y 95.
insert into public.practice_results (student_id, group_id, school_year_id, source, title, started_at, duration_ms, keystrokes, errors, created_at) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'reinforcement', 'x', '2026-11-25', 60000, 100, 2, '2026-11-25T10:00:00Z'),
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'reinforcement', 'x', '2026-12-02', 60000, 130, 4, '2026-12-02T10:00:00Z'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'reinforcement', 'x', '2026-11-25', 60000, 90, 1, '2026-11-25T10:00:00Z'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'reinforcement', 'x', '2026-12-02', 60000, 95, 1, '2026-12-02T10:00:00Z');

set local role authenticated;

-- Profesora A
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select lives_ok($$ insert into public.group_settings (group_id, comparison) values ('00000000-0000-0000-0000-00000000d00a', 'none') $$,
  'la profesora guarda los ajustes de su grupo');
select lives_ok($$ insert into public.goals (group_id, title, kind, target, starts_on, due_on, reward_kind, reward_value)
  values ('00000000-0000-0000-0000-00000000d00a', 'Practicar 2 horas', 'minutes', 120, '2026-12-01', '2026-12-07', 'xp', '200') $$,
  'y crea un objetivo');
select throws_ok($$ insert into public.goals (group_id, title, kind, target, starts_on, due_on, reward_kind, reward_value)
  values ('00000000-0000-0000-0000-00000000d00a', 'Lecciones', 'lessons', 21, '2026-12-01', '2026-12-07', 'xp', '200') $$,
  '23514', null, 'no hay lección 21');
select throws_ok($$ insert into public.goals (group_id, title, kind, target, starts_on, due_on, reward_kind, reward_value)
  values ('00000000-0000-0000-0000-00000000d00a', 'Al revés', 'ppm', 150, '2026-12-07', '2026-12-01', 'xp', '200') $$,
  '23514', null, 'la fecha límite no puede ser anterior al inicio');
select is((select count(*)::int from public.group_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01', '2026-11-30')), 2,
  'la profesora ve a todos sus alumnos en el tablero aunque no haya comparación');

-- Profesor B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000bb","role":"authenticated"}', true);
select throws_ok($$ insert into public.goals (group_id, title, kind, target, starts_on, due_on, reward_kind, reward_value)
  values ('00000000-0000-0000-0000-00000000d00a', 'x', 'ppm', 150, '2026-12-01', '2026-12-07', 'xp', '1') $$,
  '42501', null, 'otro profesor no pone objetivos en un grupo ajeno');
select is((select count(*)::int from public.goals), 0, 'ni los ve');
select is((select count(*)::int from public.group_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01', '2026-11-30')), 0,
  'ni ve el tablero del grupo ajeno');

-- Lucía (alumna del grupo A)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select is((select comparison from public.group_settings), 'none', 'la alumna lee los ajustes de su grupo');
select is((select count(*)::int from public.goals), 1, 'y los objetivos');
update public.goals set target = 1;
select throws_ok($$ insert into public.group_settings (group_id) values ('00000000-0000-0000-0000-00000000d00b') $$,
  '42501', null, 'no puede cambiar ajustes');
select results_eq($$ select short_name, is_me from public.group_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01', '2026-11-30') $$,
  $$ values ('Lucía G.', true) $$, 'sin comparación ni coches solo se ve a sí misma');
select lives_ok($$ insert into public.avatars (config) values ('{"helmet":"azul"}') $$, 'guarda su avatar');
select throws_ok($$ insert into public.avatars (student_id, config) values ('00000000-0000-0000-0000-0000000000c2', '{}') $$,
  '42501', null, 'no puede guardar el avatar de otro');

-- La profesora activa el ranking de mejora
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select is((select target from public.goals), 120, 'la alumna no pudo cambiar el objetivo');
update public.group_settings set comparison = 'improvement';
select is((select config->>'helmet' from public.avatars where student_id = '00000000-0000-0000-0000-0000000000c1'), 'azul',
  'la profesora ve el avatar de su alumna');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select results_eq($$ select short_name, ranking_value, results is null from public.group_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01', '2026-11-30') order by short_name $$,
  $$ values ('Iker P.', 5.0, true), ('Lucía G.', 30.0, false) $$, 'ranking de mejora: ve a sus compañeros pero no sus resultados');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
update public.group_settings set comparison = 'ppm', show_cars = true;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select results_eq($$ select short_name, ranking_value, results from public.group_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01', '2026-11-30') order by short_name $$,
  $$ values ('Iker P.', 95.0, '[[95.0, 1], [90.0, 1]]'::jsonb), ('Lucía G.', 130.0, '[[130.0, 4], [100.0, 2]]'::jsonb) $$,
  'ranking de PPM y coches: ve los mejores resultados de sus compañeros');

-- Nora (otro grupo)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select is((select count(*)::int from public.group_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01', '2026-11-30')), 0,
  'una alumna de otro grupo no ve nada');

reset role;
set local role anon;
select throws_ok($$ select * from public.goals $$, '42501', null, 'sin sesión no hay acceso');

select * from finish();
rollback;
