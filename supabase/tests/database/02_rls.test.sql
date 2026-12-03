begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- Parte de una base vacía (todo se deshace con el rollback final).
truncate public.audit_log, public.enrollments, public.evaluations, public.groups, public.group_counters, public.school_years, public.profiles cascade;
delete from auth.users;

-- Personas: admin, profesores A y B, alumnos X (grupo de A) e Y (grupo de B)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000aa', 'pa@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000bb', 'pb@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'ax@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c2', 'ay@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000a0', 'admin2@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name, active) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin', 'admin', 'Admin', true),
  ('00000000-0000-0000-0000-0000000000aa', 'teacher', 'pa', 'Profe A', true),
  ('00000000-0000-0000-0000-0000000000bb', 'teacher', 'pb', 'Profe B', true),
  ('00000000-0000-0000-0000-0000000000c1', 'student', 'ax', 'Alumno X', true),
  ('00000000-0000-0000-0000-0000000000c2', 'student', 'ay', 'Alumno Y', true),
  ('00000000-0000-0000-0000-0000000000a0', 'admin', 'admin2', 'Admin de baja', false);
insert into public.school_years (id, name) values ('00000000-0000-0000-0000-00000000c001', '2026-27');
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo A', '00000000-0000-0000-0000-0000000000aa'),
  ('00000000-0000-0000-0000-00000000d00b', '00000000-0000-0000-0000-00000000c001', 'basica', 'Grupo B', '00000000-0000-0000-0000-0000000000bb');
insert into public.enrollments (student_id, group_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00b');

-- Como profesor A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select is((select count(*)::int from public.groups), 1, 'A ve un grupo');
select is_empty($$ select 1 from public.groups where id = '00000000-0000-0000-0000-00000000d00b' $$, 'A no ve el grupo de B');
select isnt_empty($$ select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000c1' $$, 'A ve el perfil de su alumno X');
select is_empty($$ select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000c2' $$, 'A no ve el perfil de Y');
select is((select count(*)::int from public.evaluations), 3, 'A ve las evaluaciones de su grupo');
select throws_ok(
  $$ insert into public.groups (school_year_id, level, name, teacher_id) values ('00000000-0000-0000-0000-00000000c001', 'medio', 'Ajeno', '00000000-0000-0000-0000-0000000000bb') $$,
  '42501', null, 'A no puede crear grupos para B');
select lives_ok(
  $$ insert into public.groups (school_year_id, level, name, teacher_id) values ('00000000-0000-0000-0000-00000000c001', 'superior', 'Propio', '00000000-0000-0000-0000-0000000000aa') $$,
  'A puede crear su propio grupo');
select throws_ok(
  $$ update public.groups set teacher_id = '00000000-0000-0000-0000-0000000000bb' where id = '00000000-0000-0000-0000-00000000d00a' $$,
  'P0001', 'Solo el administrador puede cambiar el profesor de un grupo', 'A no puede cambiar el profesor');
select is_empty($$ select 1 from public.audit_log $$, 'A no ve el registro de cambios');

-- Como alumno X
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select results_eq($$ select name from public.groups $$, $$ values ('Grupo A') $$, 'X solo ve su grupo');
select isnt_empty($$ select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000aa' $$, 'X ve el nombre de su profesor');
select is_empty($$ select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000c2' $$, 'X no ve a otros alumnos');
select throws_ok(
  $$ insert into public.groups (school_year_id, level, name, teacher_id) values ('00000000-0000-0000-0000-00000000c001', 'medio', 'X', '00000000-0000-0000-0000-0000000000aa') $$,
  '42501', null, 'X no puede crear grupos');
select lives_ok($$ select public.set_my_theme('neon') $$, 'X cambia su tema');
select throws_ok($$ select public.set_my_theme('rosa') $$, '23514', null, 'tema no válido');

-- Como admin
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
update public.groups set teacher_id = '00000000-0000-0000-0000-0000000000bb' where id = '00000000-0000-0000-0000-00000000d00a';
select is((select count(*)::int from public.audit_log where action = 'group.teacher_changed'), 1, 'el cambio de profesor queda registrado');

-- A ya no ve el grupo; B sí, y a X
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select is_empty($$ select 1 from public.groups where id = '00000000-0000-0000-0000-00000000d00a' $$, 'A deja de ver el grupo');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000bb","role":"authenticated"}', true);
select isnt_empty($$ select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000c1' $$, 'B ve a X');

-- Admin de baja no es admin
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a0","role":"authenticated"}', true);
select is(public.is_admin(), false, 'un admin de baja no tiene permisos');

-- Una cuenta de Auth sin perfil no ve nada, ni siquiera los cursos
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000ee', 'sinperfil@usuarios.mecarey.invalid');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ee","role":"authenticated"}', true);
select is_empty($$ select 1 from public.school_years $$, 'una cuenta sin perfil no ve los cursos');

reset role;
select is((select theme from public.profiles where id = '00000000-0000-0000-0000-0000000000c1'), 'neon', 'el tema de X se ha guardado');

select * from finish();
rollback;
