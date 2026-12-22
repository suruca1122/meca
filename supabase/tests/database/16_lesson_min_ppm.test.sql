begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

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

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select lives_ok($$ insert into public.group_settings (group_id, comparison, show_cars) values ('00000000-0000-0000-0000-00000000d00a', 'ppm', true) $$, 'ajustes sin tocar la velocidad');
select is((select lesson_min_ppm from public.group_settings), null, 'por defecto, la del 5 de la evaluación (null)');
select lives_ok($$ update public.group_settings set lesson_min_ppm = 60 where group_id = '00000000-0000-0000-0000-00000000d00a' $$, 'la profesora pone un número fijo');
select lives_ok($$ update public.group_settings set lesson_min_ppm = 0 where group_id = '00000000-0000-0000-0000-00000000d00a' $$, 'o sin mínimo');
select throws_ok($$ update public.group_settings set lesson_min_ppm = 401 where group_id = '00000000-0000-0000-0000-00000000d00a' $$, '23514', null, 'no por encima de 400');
select throws_ok($$ update public.group_settings set lesson_min_ppm = -1 where group_id = '00000000-0000-0000-0000-00000000d00a' $$, '23514', null, 'ni negativa');

select * from finish();
rollback;
