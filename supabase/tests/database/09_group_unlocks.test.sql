begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

truncate public.audit_log, public.enrollments, public.evaluations, public.groups, public.group_counters,
  public.school_years, public.profiles cascade;
delete from auth.users;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000aa', 'profa@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000bb', 'profb@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'alux@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin', 'admin', 'Admin'),
  ('00000000-0000-0000-0000-0000000000aa', 'teacher', 'profa', 'Profe A'),
  ('00000000-0000-0000-0000-0000000000bb', 'teacher', 'profb', 'Profe B'),
  ('00000000-0000-0000-0000-0000000000c1', 'student', 'alux', 'Alumno X');
insert into public.school_years (id, name) values ('00000000-0000-0000-0000-00000000c001', '2026-27');
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo A', '00000000-0000-0000-0000-0000000000aa'),
  ('00000000-0000-0000-0000-00000000d00b', '00000000-0000-0000-0000-00000000c001', 'basica', 'Grupo B', '00000000-0000-0000-0000-0000000000bb');
insert into public.enrollments (student_id, group_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a');

set local role authenticated;

-- Profesora A
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select lives_ok($$ insert into public.group_unlocks (group_id, up_to) values ('00000000-0000-0000-0000-00000000d00a', 3) $$,
  'la profesora abre bloques a su grupo');
select is((select unlocked_by::text from public.group_unlocks where group_id = '00000000-0000-0000-0000-00000000d00a'),
  '00000000-0000-0000-0000-0000000000aa', 'queda quién lo abrió');
select lives_ok($$ update public.group_unlocks set up_to = 5 where group_id = '00000000-0000-0000-0000-00000000d00a' $$,
  'y puede abrir más');
select throws_ok($$ update public.group_unlocks set up_to = 21 where group_id = '00000000-0000-0000-0000-00000000d00a' $$,
  '23514', null, 'no hay bloque 21');
select throws_ok($$ insert into public.group_unlocks (group_id, up_to) values ('00000000-0000-0000-0000-00000000d00b', 3) $$,
  '42501', null, 'no puede abrir bloques a un grupo ajeno');

-- Profesor B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000bb","role":"authenticated"}', true);
select is((select count(*)::int from public.group_unlocks where group_id = '00000000-0000-0000-0000-00000000d00a'), 0,
  'otro profesor no ve lo abierto en un grupo ajeno');

-- Alumno X
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select is((select up_to from public.group_unlocks where group_id = '00000000-0000-0000-0000-00000000d00a'), 5,
  'el alumno ve lo abierto en su grupo');
update public.group_unlocks set up_to = 20 where group_id = '00000000-0000-0000-0000-00000000d00a';
select throws_ok($$ insert into public.group_unlocks (group_id, up_to) values ('00000000-0000-0000-0000-00000000d00b', 3) $$,
  '42501', null, 'el alumno no puede abrir bloques');

-- Admin
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
select is((select up_to from public.group_unlocks where group_id = '00000000-0000-0000-0000-00000000d00a'), 5,
  'el alumno no pudo cambiarlo');
select lives_ok($$ insert into public.group_unlocks (group_id, up_to) values ('00000000-0000-0000-0000-00000000d00b', 4) $$,
  'el administrador abre bloques a cualquier grupo');

reset role;
set local role anon;
select throws_ok($$ select * from public.group_unlocks $$, '42501', null, 'sin sesión no hay acceso');

select * from finish();
rollback;
