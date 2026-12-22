begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

truncate public.competitions, public.avatars, public.audit_log, public.enrollments, public.evaluations, public.groups,
  public.group_counters, public.school_years, public.profiles cascade;
delete from auth.users;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000aa', 'profa@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'c1@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c3', 'c3@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin', 'admin', 'Admin'),
  ('00000000-0000-0000-0000-0000000000aa', 'teacher', 'profa', 'Profe A'),
  ('00000000-0000-0000-0000-0000000000c1', 'student', 'lucia', 'Lucía García López'),
  ('00000000-0000-0000-0000-0000000000c2', 'student', 'iker', 'Iker Pardo'),
  ('00000000-0000-0000-0000-0000000000c3', 'student', 'nora', 'Nora Vidal');
insert into public.school_years (id, name) values ('00000000-0000-0000-0000-00000000c001', '2026-27');
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo A', '00000000-0000-0000-0000-0000000000aa');
insert into public.enrollments (student_id, group_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000d00a'),
  ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-00000000d00a');
insert into public.avatars (student_id, config) values ('00000000-0000-0000-0000-0000000000c1', '{"color":"c-verde"}');

set local role authenticated;

-- Administración
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
select lives_ok($$ insert into public.competitions (id, name, screen_code) values ('00000000-0000-0000-0000-0000000000e1', 'Liga', 'ABCD23') $$,
  'Administración crea una competición');
select throws_ok($$ insert into public.competitions (name, screen_code) values ('Mal', 'ABCD0O') $$, '23514', null, 'código con caracteres ambiguos');
select lives_ok($$ insert into public.competition_groups (competition_id, group_id, centre_label)
  values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000d00a', 'Centro A') $$, 'añade un grupo con su centro');
select lives_ok($$ insert into public.competition_members (competition_id, student_id) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c2'),
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c3') $$, 'inscribe');
select lives_ok($$ insert into public.competition_rounds (id, competition_id, position, name, duration_s, source, lesson_number, exercise_number, body)
  values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 1, 'Ronda 1', 180, 'lesson', 1, 1, 'asdf jklñ') $$, 'crea una ronda');
select throws_ok($$ insert into public.competition_rounds (competition_id, position, name, duration_s, source, body)
  values ('00000000-0000-0000-0000-0000000000e1', 2, 'Ronda 2', 90, 'lesson', 'asdf') $$, '23514', null, 'solo 1, 2, 3 o 5 minutos');
select lives_ok($$ insert into public.competition_entries (round_id, student_id) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c2') $$, 'apunta participantes a la ronda');
select throws_ok($$ update public.competition_entries set net_ppm = 999 $$, '42501', null, 'nadie escribe resultados desde la web');
select throws_ok($$ update public.competition_rounds set starts_at = now() $$, '42501', null, 'la salida solo la da el servidor');
select lives_ok($$ update public.competition_entries set disqualified_reason = 'Prueba' where student_id = '00000000-0000-0000-0000-0000000000c2' $$,
  'Administración puede descalificar');
update public.competition_entries set disqualified_reason = null;

-- Docente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select throws_ok($$ insert into public.competitions (name, screen_code, created_by) values ('Mía', 'ZZZZ22', '00000000-0000-0000-0000-0000000000ad') $$,
  '42501', null, 'un docente no crea competiciones a nombre de otra persona');
select is((select count(*)::int from public.competitions), 0, 'un docente no ve competiciones');

-- Lucía (participa)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select is((select count(*)::int from public.competition_rounds), 1, 've la ronda en la que participa');
select is((select count(*)::int from public.competition_entries), 1, 'solo ve su propia entrada');
select is((select name from public.competitions), 'Liga', 've el nombre de su competición');

-- Nora (inscrita, pero no corre esta ronda)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select is((select count(*)::int from public.competition_rounds), 0, 'no ve rondas en las que no corre');

-- Salida dada (como el servidor)
reset role;
update public.competition_rounds set starts_at = now() + interval '10 seconds', ends_at = now() + interval '190 seconds';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
select throws_ok($$ update public.competition_rounds set body = 'otro' $$, 'P0001', null, 'no se cambia el texto tras la salida');
select throws_ok($$ insert into public.competition_entries (round_id, student_id) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c3') $$, 'P0001', null, 'no se apunta a nadie tras la salida');
select lives_ok($$ update public.competition_rounds set name = 'Final' $$, 'el nombre sí se puede cambiar');

-- Pantalla pública
set local role anon;
select is(public.competition_board('ZZZZZZ'), null, 'un código que no existe no devuelve nada');
select is(public.competition_board('ABCD23') #>> '{round,name}', 'Final', 'la pantalla muestra la ronda');
select is(jsonb_array_length(public.competition_board('ABCD23') #> '{round,riders}'), 2, 'con sus dos participantes');
select ok(public.competition_board('ABCD23')::text !~* '"(student_id|studentId|username|full_name|id)":|[0-9a-f]{8}-[0-9a-f]{4}-',
  'sin ids, usuarios ni nombres completos');
select is((select count(*)::int from jsonb_path_query(public.competition_board('ABCD23'),
  '$.round.riders[*] ? (@.shortName == "Lucía G." && @.centre == "Centro A" && @.status == "absent")')), 1,
  'nombre corto, centro y estado');

-- Al terminar, la pantalla recibe las filas de cada ronda corrida
reset role;
update public.competitions set finished_at = now();
set local role anon;
select is((public.competition_board('ABCD23') ->> 'finished')::boolean, true, 'la competición consta como terminada');
select is(jsonb_array_length(public.competition_board('ABCD23') -> 'final'), 2, 'con las filas de la clasificación final');

select * from finish();
rollback;
