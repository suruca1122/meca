begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

truncate public.competitions, public.avatars, public.audit_log, public.enrollments, public.evaluations, public.groups,
  public.group_counters, public.school_years, public.profiles cascade;
delete from auth.users;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000aa', 'profa@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000bb', 'profb@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'c1@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c3', 'c3@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c4', 'c4@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin', 'admin', 'Admin'),
  ('00000000-0000-0000-0000-0000000000aa', 'teacher', 'profa', 'Profe A'),
  ('00000000-0000-0000-0000-0000000000bb', 'teacher', 'profb', 'Profe B'),
  ('00000000-0000-0000-0000-0000000000c1', 'student', 'lucia', 'Lucía García'),
  ('00000000-0000-0000-0000-0000000000c2', 'student', 'iker', 'Iker Pardo'),
  ('00000000-0000-0000-0000-0000000000c3', 'student', 'nora', 'Nora Vidal'),
  ('00000000-0000-0000-0000-0000000000c4', 'student', 'saul', 'Saúl Ruiz');
insert into public.school_years (id, name) values ('00000000-0000-0000-0000-00000000c001', '2026-27');
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo A', '00000000-0000-0000-0000-0000000000aa'),
  ('00000000-0000-0000-0000-00000000d00b', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo B', '00000000-0000-0000-0000-0000000000bb');
insert into public.enrollments (student_id, group_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c4', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-00000000d00b');
insert into public.competitions (id, name, screen_code, created_by) values
  ('00000000-0000-0000-0000-0000000000e0', 'Liga del centro', 'ADMN22', '00000000-0000-0000-0000-0000000000ad');

set local role authenticated;

-- Profe A
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select lives_ok($$ insert into public.competitions (id, name, screen_code) values ('00000000-0000-0000-0000-0000000000e1', 'Carrera de 1º', 'PRWF22') $$,
  'un docente crea su competición');
select is((select created_by from public.competitions where id = '00000000-0000-0000-0000-0000000000e1'),
  '00000000-0000-0000-0000-0000000000aa'::uuid, 'queda a su nombre');
select throws_ok($$ insert into public.competitions (name, screen_code, created_by) values ('Ajena', 'PRWF33', '00000000-0000-0000-0000-0000000000bb') $$,
  '42501', null, 'no la crea a nombre de otra persona');
select lives_ok($$ insert into public.competition_groups (competition_id, group_id, centre_label)
  values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000d00a', 'Grupo A') $$, 'añade su grupo');
select throws_ok($$ insert into public.competition_groups (competition_id, group_id, centre_label)
  values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000d00b', 'Grupo B') $$, '42501', null, 'no añade un grupo ajeno');
select lives_ok($$ insert into public.competition_members (competition_id, student_id) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c2') $$, 'inscribe a su alumnado');
select throws_ok($$ insert into public.competition_members (competition_id, student_id) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c3') $$, '42501', null, 'no inscribe a estudiantes de otro grupo');
select lives_ok($$ insert into public.competition_rounds (id, competition_id, position, name, duration_s, source, lesson_number, exercise_number, body)
  values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 1, 'Ronda 1', 60, 'lesson', 1, 1, 'asdf jklñ') $$,
  'crea una ronda');
select lives_ok($$ insert into public.competition_entries (round_id, student_id) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c2') $$, 'apunta a sus inscritos');
select throws_ok($$ insert into public.competition_entries (round_id, student_id) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c4') $$, '42501', null, 'no apunta a quien no está inscrito');
select lives_ok($$ update public.competition_entries set disqualified_reason = 'Prueba' where student_id = '00000000-0000-0000-0000-0000000000c2' $$,
  'descalifica en su ronda');
select is((select count(*)::int from public.competition_entries where disqualified_reason is not null), 1, 'la descalificación queda guardada');
select lives_ok($$ update public.competitions set name = 'Carrera final', finished_at = now() where id = '00000000-0000-0000-0000-0000000000e1' $$,
  'renombra y termina la suya');
select is((select string_agg(name, ',') from public.competitions), 'Carrera final', 'solo ve la suya, no la de Administración');
update public.competitions set name = 'Cambiada' where id = '00000000-0000-0000-0000-0000000000e0';
select is((select count(*)::int from public.competition_rounds), 1, 've sus rondas');

-- Profe B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000bb","role":"authenticated"}', true);
select is((select count(*)::int from public.competitions), 0, 'otro docente no ve competiciones ajenas');
select is((select count(*)::int from public.competition_entries), 0, 'ni sus participantes');

-- Administración
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
select is((select count(*)::int from public.competitions), 2, 'Administración ve todas');
select is((select name from public.competitions where id = '00000000-0000-0000-0000-0000000000e0'), 'Liga del centro',
  'el docente no ha podido cambiar la de Administración');

select * from finish();
rollback;
