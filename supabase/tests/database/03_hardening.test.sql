begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

truncate public.audit_log, public.enrollments, public.evaluations, public.groups, public.group_counters, public.school_years, public.profiles cascade;
delete from auth.users;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000aa', 'pa@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000bb', 'pb@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000be', 'pbaja@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'ax@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c2', 'ay@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000f1', 'malo@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name, active) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin', 'admin', 'Admin', true),
  ('00000000-0000-0000-0000-0000000000aa', 'teacher', 'profa', 'Profe A', true),
  ('00000000-0000-0000-0000-0000000000bb', 'teacher', 'profb', 'Profe B', true),
  ('00000000-0000-0000-0000-0000000000be', 'teacher', 'pbaja', 'Profe de baja', false),
  ('00000000-0000-0000-0000-0000000000c1', 'student', 'alux', 'Alumno X', true),
  ('00000000-0000-0000-0000-0000000000c2', 'student', 'aluy', 'Alumno Y', true);
insert into public.school_years (id, name) values ('00000000-0000-0000-0000-00000000c001', '2026-27');
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo A', '00000000-0000-0000-0000-0000000000aa'),
  ('00000000-0000-0000-0000-00000000d0a2', '00000000-0000-0000-0000-00000000c001', 'superior', 'Grupo A2', '00000000-0000-0000-0000-0000000000aa'),
  ('00000000-0000-0000-0000-00000000d00b', '00000000-0000-0000-0000-00000000c001', 'basica', 'Grupo B', '00000000-0000-0000-0000-0000000000bb');
insert into public.enrollments (student_id, group_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00b');

-- Reglas que antes solo estaban en la pantalla
select throws_ok(
  $$ insert into public.profiles (id, role, username, full_name) values ('00000000-0000-0000-0000-0000000000f1', 'student', 'Con Espacios', 'Malo') $$,
  '23514', null, 'la base de datos rechaza usuarios con formato no válido');
select throws_ok(
  $$ insert into public.groups (school_year_id, level, name, teacher_id) values ('00000000-0000-0000-0000-00000000c001', 'medio', 'Sin profe', '00000000-0000-0000-0000-0000000000be') $$,
  'P0001', null, 'un profesor de baja no puede ser responsable de un grupo nuevo');

-- Como administrador
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
select throws_ok(
  $$ update public.groups set teacher_id = '00000000-0000-0000-0000-0000000000be' where id = '00000000-0000-0000-0000-00000000d00b' $$,
  'P0001', null, 'el admin no puede pasar un grupo a un profesor de baja');
select lives_ok(
  $$ delete from public.groups where id = '00000000-0000-0000-0000-00000000d0a2' $$,
  'el admin borra un grupo vacío');
select results_eq(
  $$ select action, details->>'name' from public.audit_log where entity_id = '00000000-0000-0000-0000-00000000d0a2' $$,
  $$ values ('group.deleted', 'Grupo A2') $$,
  'el borrado de un grupo queda registrado');
select is(public.group_teacher_name('00000000-0000-0000-0000-00000000d00b'), 'Profe B', 'el admin ve el nombre del profesor');

-- Como profesor A: el grupo de una evaluación no se puede cambiar
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d0a3', '00000000-0000-0000-0000-00000000c001', 'superior', 'Grupo A3', '00000000-0000-0000-0000-0000000000aa');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select throws_ok(
  $$ update public.evaluations set group_id = '00000000-0000-0000-0000-00000000d0a3'
     where group_id = '00000000-0000-0000-0000-00000000d00a' $$,
  'P0001', null, 'no se puede mover una evaluación a otro grupo');
select is(public.group_teacher_name('00000000-0000-0000-0000-00000000d00b'), null, 'A no ve el profesor de un grupo ajeno');

-- Como alumno X: ve el nombre de su profesor, pero no su perfil
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select is_empty($$ select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000aa' $$, 'X no lee el perfil de su profesor (usuario, tema…)');
select is(public.group_teacher_name('00000000-0000-0000-0000-00000000d00a'), 'Profe A', 'X ve el nombre de su profesor');
select is(public.group_teacher_name('00000000-0000-0000-0000-00000000d00b'), null, 'X no ve el profesor de otro grupo');
select isnt_empty($$ select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000c1' $$, 'X sigue viendo su propio perfil');

select * from finish();
rollback;
