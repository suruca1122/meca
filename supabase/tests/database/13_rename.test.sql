begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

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
select lives_ok($$ select public.rename_account('00000000-0000-0000-0000-0000000000c1', '  Lucía G. ') $$, 'la profesora renombra a su alumna');
select is((select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000000c1'), 'Lucía G.', 'sin espacios de sobra');
select is((select username from public.profiles where id = '00000000-0000-0000-0000-0000000000c1'), 'lucia', 'el usuario no cambia');
select throws_ok($$ select public.rename_account('00000000-0000-0000-0000-0000000000c3', 'Nora') $$, '42501', null, 'no a alumnos de otro grupo');
select throws_ok($$ select public.rename_account('00000000-0000-0000-0000-0000000000bb', 'Profe') $$, '42501', null, 'ni a otro profesor');
select throws_ok($$ select public.rename_account('00000000-0000-0000-0000-0000000000c2', '   ') $$, '22023', null, 'el nombre no puede quedar vacío');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
select lives_ok($$ select public.rename_account('00000000-0000-0000-0000-0000000000bb', 'Profe Bea') $$, 'el administrador renombra a cualquiera');
reset role;
select is((select count(*)::int from public.audit_log where action = 'rename'), 2, 'queda registrado');

select * from finish();
rollback;
