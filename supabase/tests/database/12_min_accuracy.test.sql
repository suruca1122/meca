begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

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
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'reinforcement', 'x', '2026-12-03', 60000, 743, 669, '2026-12-03T10:00:00Z'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'reinforcement', 'x', '2026-11-25', 60000, 90, 1, '2026-11-25T10:00:00Z'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'reinforcement', 'x', '2026-12-02', 60000, 95, 1, '2026-12-02T10:00:00Z');


set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select lives_ok($$ insert into public.group_settings (group_id, comparison, show_cars) values ('00000000-0000-0000-0000-00000000d00a', 'ppm', true) $$, 'ajustes con el mínimo por defecto');
select is((select min_accuracy from public.group_settings), 90, 'el mínimo por defecto es 90');
select results_eq($$ select short_name, ranking_value from public.group_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01', '2026-11-30') order by ranking_value desc $$,
  $$ values ('Lucía G.', 130::numeric), ('Iker P.', 95::numeric) $$, 'la práctica de 743 PPM con poca precisión no cuenta en el ranking');
select is((select jsonb_array_length(results) from public.group_board('00000000-0000-0000-0000-00000000d00a', '2026-09-01', '2026-11-30') where short_name = 'Lucía G.'), 2,
  'ni en los coches de la carrera');
select lives_ok($$ update public.group_settings set min_accuracy = 80 where group_id = '00000000-0000-0000-0000-00000000d00a' $$, 'la profesora cambia el mínimo');
select throws_ok($$ update public.group_settings set min_accuracy = 79 where group_id = '00000000-0000-0000-0000-00000000d00a' $$, '23514', null, 'no por debajo de 80');
select throws_ok($$ update public.group_settings set min_accuracy = 99 where group_id = '00000000-0000-0000-0000-00000000d00a' $$, '23514', null, 'ni por encima de 98');

select * from finish();
rollback;
