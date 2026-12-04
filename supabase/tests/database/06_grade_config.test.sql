begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

truncate public.practice_results, public.lesson_unlocks, public.custom_texts, public.audit_log, public.enrollments,
  public.evaluations, public.groups, public.group_counters, public.school_years, public.profiles cascade;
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

create temp table ids as select
  (select id from public.evaluations where group_id = '00000000-0000-0000-0000-00000000d00a' and ordinal = 2) as a2,
  (select id from public.evaluations where group_id = '00000000-0000-0000-0000-00000000d00b' and ordinal = 1) as b1;
grant select on ids to authenticated;

-- 1-2. Un grupo nuevo recibe los valores del centro
select is((select min_ppm from public.evaluations where id = (select a2 from ids)),
  array[60,75,90,105,120,135,150,170,185,200], 'la 2ª de Grado Medio recibe la tabla del centro');
select is((select (penalty, method, customized)::text from public.evaluations where id = (select a2 from ids)),
  '(0.50,mean,f)', 'resta 0,5, método media y sin cambios del profesor');

set local role authenticated;

-- 3-5. La profesora A cambia su tabla, no la del grupo B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
update public.evaluations set min_ppm = array[65,75,90,105,120,135,150,170,185,200] where id = (select a2 from ids);
select is((select (min_ppm[1], customized)::text from public.evaluations where id = (select a2 from ids)), '(65,t)',
  'la profesora cambia su tabla y queda marcada como cambiada');
update public.evaluations set min_ppm = array[1,2,3,4,5,6,7,8,9,10] where id = (select b1 from ids);
reset role;
select is((select min_ppm[1] from public.evaluations where id = (select b1 from ids)), 30, 'no cambia la evaluación de otro grupo');
set local role authenticated;

-- 6-7. El alumno lee la configuración de su evaluación pero no la cambia
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select is((select min_ppm[1] from public.evaluations where id = (select a2 from ids)), 65, 'el alumno lee la tabla de su grupo');
update public.evaluations set min_ppm = array[1,2,3,4,5,6,7,8,9,10] where id = (select a2 from ids);
reset role;
select is((select min_ppm[1] from public.evaluations where id = (select a2 from ids)), 65, 'el alumno no cambia la tabla');
set local role authenticated;

-- 8-10. Volver a los valores del centro
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000bb","role":"authenticated"}', true);
select throws_ok(format('select public.reset_evaluation_to_defaults(%L)', (select a2 from ids)), '42501', null,
  'otro profesor no puede restablecer la evaluación');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select public.reset_evaluation_to_defaults((select a2 from ids));
reset role;
select is((select (min_ppm[1], customized)::text from public.evaluations where id = (select a2 from ids)), '(60,f)',
  'restablecer devuelve los valores del centro');
select is((select count(*)::int from public.audit_log where action = 'evaluation.reset'), 1, 'restablecer queda en el registro');
set local role authenticated;

-- 11-12. Solo el administrador cambia los valores del centro
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
update public.grade_defaults set penalty = 1 where level = 'medio' and ordinal = 2;
select is((select penalty from public.grade_defaults where level = 'medio' and ordinal = 2), 0.50::numeric, 'un profesor no cambia los valores del centro');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
update public.grade_defaults set penalty = 1, min_ppm = array[61,75,90,105,120,135,150,170,185,200] where level = 'medio' and ordinal = 2;
select is((select penalty from public.grade_defaults where level = 'medio' and ordinal = 2), 1.00::numeric, 'el administrador sí');

-- 13. El administrador cambiando una evaluación no la marca como cambiada por el profesor
update public.evaluations set penalty = 0.75 where id = (select b1 from ids);
select is((select customized from public.evaluations where id = (select b1 from ids)), false, 'un cambio del administrador no marca la evaluación');

-- 14-16. Aplicar los valores del centro a grupos ya creados
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
update public.evaluations set min_ppm = array[66,75,90,105,120,135,150,170,185,200] where id = (select a2 from ids);
select throws_ok($$select public.apply_defaults_to_groups(array['00000000-0000-0000-0000-00000000d00a']::uuid[])$$, '42501', null,
  'un profesor no puede aplicar los valores del centro');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
select public.apply_defaults_to_groups(array['00000000-0000-0000-0000-00000000d00a']::uuid[]);
reset role;
select is((select (min_ppm[1], penalty, customized)::text from public.evaluations where id = (select a2 from ids)), '(61,1.00,f)',
  'el grupo recibe los valores nuevos del centro');
select is((select details->>'teacher_id' from public.audit_log where action = 'grade_defaults.applied'),
  '00000000-0000-0000-0000-0000000000aa', 'queda en el registro con el profesor del grupo');

-- 17. Un grupo creado después recibe los valores nuevos
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d00c', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo C', '00000000-0000-0000-0000-0000000000aa');
select is((select min_ppm[1] from public.evaluations where group_id = '00000000-0000-0000-0000-00000000d00c' and ordinal = 2), 61,
  'un grupo nuevo recibe los valores actuales del centro');

-- 18. Las tablas deben tener 10 valores
select throws_ok(format('update public.evaluations set min_ppm = array[1,2,3,4,5,6,7,8,9] where id = %L', (select a2 from ids)),
  '23514', null, 'una tabla de 9 valores se rechaza');

select * from finish();
rollback;
