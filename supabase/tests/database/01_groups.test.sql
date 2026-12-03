begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- Parte de una base vacía (todo se deshace con el rollback final).
truncate public.audit_log, public.enrollments, public.evaluations, public.groups, public.group_counters, public.school_years, public.profiles cascade;
delete from auth.users;

-- Usuarios de prueba
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'prof@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000b1', 'alum@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name) values
  ('00000000-0000-0000-0000-0000000000a1', 'teacher', 'prof', 'Profe Uno'),
  ('00000000-0000-0000-0000-0000000000b1', 'student', 'alum', 'Alumno Uno');
insert into public.school_years (id, name) values ('00000000-0000-0000-0000-00000000c001', '2026-27');

-- Numeración por nivel
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000c001', 'medio', 'M uno', '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-00000000d002', '00000000-0000-0000-0000-00000000c001', 'medio', 'M dos', '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-00000000d003', '00000000-0000-0000-0000-00000000c001', 'basica', 'B uno', '00000000-0000-0000-0000-0000000000a1');

select is((select number from public.groups where id = '00000000-0000-0000-0000-00000000d001'), 1, 'primer grupo medio es el 1');
select is((select number from public.groups where id = '00000000-0000-0000-0000-00000000d002'), 2, 'segundo grupo medio es el 2');
select is((select number from public.groups where id = '00000000-0000-0000-0000-00000000d003'), 1, 'primer grupo básica es el 1');

delete from public.groups where id = '00000000-0000-0000-0000-00000000d002';
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d004', '00000000-0000-0000-0000-00000000c001', 'medio', 'M tres', '00000000-0000-0000-0000-0000000000a1');
select is((select number from public.groups where id = '00000000-0000-0000-0000-00000000d004'), 3, 'no se reutiliza el número de un grupo borrado');

-- Evaluaciones por defecto
select is((select count(*)::int from public.evaluations where group_id = '00000000-0000-0000-0000-00000000d001'), 3, 'tres evaluaciones por defecto');
select results_eq(
  $$ select ordinal, name from public.evaluations where group_id = '00000000-0000-0000-0000-00000000d001' order by ordinal $$,
  $$ values (1, '1ª evaluación'), (2, '2ª evaluación'), (3, '3ª evaluación') $$,
  'evaluaciones con ordinal y nombre');
select isnt((select created_at from public.groups where id = '00000000-0000-0000-0000-00000000d001'), null, 'fecha de creación guardada');

-- Matrícula: un grupo por curso
insert into public.enrollments (student_id, group_id) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000d001');
select is((select school_year_id from public.enrollments where student_id = '00000000-0000-0000-0000-0000000000b1'),
  '00000000-0000-0000-0000-00000000c001'::uuid, 'la matrícula toma el curso del grupo');
select throws_ok(
  $$ insert into public.enrollments (student_id, group_id) values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000d003') $$,
  '23505', null, 'un alumno solo puede estar en un grupo por curso');

-- Un solo curso activo
select throws_ok($$ insert into public.school_years (name) values ('2027-28') $$, '23505', null, 'solo un curso activo');
select lives_ok($$ insert into public.school_years (name, status) values ('2025-26', 'archived') $$, 'cursos archivados sin límite');

-- Nombre de grupo válido
select throws_ok(
  $$ insert into public.groups (school_year_id, level, name, teacher_id) values ('00000000-0000-0000-0000-00000000c001', 'medio', '', '00000000-0000-0000-0000-0000000000a1') $$,
  '23514', null, 'el nombre del grupo no puede estar vacío');

select * from finish();
rollback;
