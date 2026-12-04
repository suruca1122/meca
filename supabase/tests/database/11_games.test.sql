begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

truncate public.game_results, public.practice_results, public.audit_log, public.enrollments, public.evaluations, public.groups,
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

set local role authenticated;

-- Lucía (grupo A)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select lives_ok($$ insert into public.game_results (game, score, level, duration_s, accuracy) values ('rain', 120, 0, 60, 0.95) $$,
  'la alumna guarda una partida');
select is((select group_id::text from public.game_results), '00000000-0000-0000-0000-00000000d00a', 'el grupo lo pone la base de datos');
select throws_ok($$ insert into public.game_results (student_id, game, score, duration_s, accuracy)
  values ('00000000-0000-0000-0000-0000000000c2', 'rain', 1, 60, 1) $$, '42501', null, 'no guarda partidas de otro');
select throws_ok($$ insert into public.game_results (game, score, duration_s, accuracy) values ('rain', 1, 3, 1) $$,
  '23514', null, 'una partida dura 5 s como mínimo');
select throws_ok($$ insert into public.game_results (game, score, duration_s, accuracy) values ('rain', 99999, 10, 1) $$,
  '23514', null, 'puntuación imposible para la duración');
select throws_ok($$ insert into public.game_results (game, score, duration_s, accuracy) values ('ghost', 2000, 600, 1) $$,
  '23514', null, 'el fantasma no pasa de 1500 PPM');
select throws_ok($$ insert into public.game_results (game, score, duration_s, accuracy) values ('tetris', 1, 60, 1) $$,
  '23514', null, 'solo los cinco juegos');
select throws_ok($$ update public.game_results set score = 9000 $$, '42501', null, 'no puede cambiar su puntuación');

-- Iker (grupo A)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
select lives_ok($$ insert into public.game_results (game, score, level, duration_s, accuracy) values ('rain', 80, 0, 60, 0.9) $$, 'Iker juega');
select is((select count(*)::int from public.game_results), 1, 'solo ve sus propias partidas en la tabla');
select results_eq($$ select short_name, best, is_me from public.game_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01') order by best desc $$,
  $$ values ('Lucía G.', 120, false), ('Iker P.', 80, true) $$, 'en el top ve a sus compañeros con la comparación por defecto');

-- Profesora A
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select is((select count(*)::int from public.game_results), 2, 'la profesora ve las partidas de su grupo');
select throws_ok($$ insert into public.game_results (game, score, duration_s, accuracy) values ('rain', 1, 60, 1) $$,
  '42501', null, 'la profesora no guarda partidas');
select lives_ok($$ insert into public.group_settings (group_id, comparison) values ('00000000-0000-0000-0000-00000000d00a', 'none') $$, 'quita la comparación');
select is((select count(*)::int from public.game_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01')), 2, 'y sigue viendo el top completo');

-- Iker sin comparación
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
select results_eq($$ select short_name from public.game_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01') $$, $$ values ('Iker P.') $$,
  'sin comparación solo se ve a sí mismo');

-- Profesor B y Nora (grupo B)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000bb","role":"authenticated"}', true);
select is((select count(*)::int from public.game_results), 0, 'otro profesor no ve las partidas');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select is((select count(*)::int from public.game_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01')), 0, 'un alumno de otro grupo no ve el top');

reset role;
set local role anon;
select throws_ok($$ select * from public.game_results $$, '42501', null, 'sin sesión, nada');

select * from finish();
rollback;
