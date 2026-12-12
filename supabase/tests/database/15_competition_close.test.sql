begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

truncate public.competitions, public.avatars, public.audit_log, public.enrollments, public.evaluations, public.groups,
  public.group_counters, public.school_years, public.profiles cascade;
delete from auth.users;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'c1@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name) values
  ('00000000-0000-0000-0000-0000000000c1', 'student', 'lucia', 'Lucía García'),
  ('00000000-0000-0000-0000-0000000000c2', 'student', 'iker', 'Iker Pardo');
insert into public.competitions (id, name, screen_code) values ('00000000-0000-0000-0000-0000000000e1', 'Liga', 'CLSE23');
insert into public.competition_rounds (id, competition_id, position, name, duration_s, source, lesson_number, exercise_number, body)
  values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1', 1, 'Ronda 1', 60, 'lesson', 1, 1, 'asdf'),
         ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000e1', 2, 'Ronda 2', 60, 'lesson', 1, 1, 'asdf');
insert into public.competition_entries (round_id, student_id) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c2'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000c1');
-- Ronda 1 acabó hace 1 minuto. Lucía escribió 100 pulsaciones en 20 s y cerró el navegador: nunca entregó.
update public.competition_rounds set starts_at = now() - interval '2 minutes', ends_at = now() - interval '1 minute'
  where id = '00000000-0000-0000-0000-0000000000f1';
update public.competition_entries set keystrokes = 100, errors = 0, net_ppm = 300, ppm = 300, saved_at = now() - interval '100 seconds'
  where round_id = '00000000-0000-0000-0000-0000000000f1' and student_id = '00000000-0000-0000-0000-0000000000c1';
update public.competition_entries set keystrokes = 250, errors = 2, net_ppm = 240, ppm = 250, submitted_at = now() - interval '1 minute'
  where round_id = '00000000-0000-0000-0000-0000000000f1' and student_id = '00000000-0000-0000-0000-0000000000c2';
-- Ronda 2 acaba de terminar: aún dentro del margen de entrega.
update public.competition_rounds set starts_at = now() - interval '70 seconds', ends_at = now() - interval '10 seconds'
  where id = '00000000-0000-0000-0000-0000000000f2';
update public.competition_entries set keystrokes = 100, errors = 0, net_ppm = 120
  where round_id = '00000000-0000-0000-0000-0000000000f2';

set local role anon;
select throws_ok($$ select public.competition_close('00000000-0000-0000-0000-0000000000e1') $$, '42501', null,
  'sin sesión no se puede cerrar nada a mano');
select ok(public.competition_board('CLSE23') is not null, 'la pantalla pública se consulta');
reset role;

select is((select net_ppm from public.competition_entries where round_id = '00000000-0000-0000-0000-0000000000f1'
  and student_id = '00000000-0000-0000-0000-0000000000c1'), 100,
  'quien no entregó cuenta sobre la duración completa de la ronda');
select is((select submitted_at from public.competition_entries where round_id = '00000000-0000-0000-0000-0000000000f1'
  and student_id = '00000000-0000-0000-0000-0000000000c1'),
  (select ends_at from public.competition_rounds where id = '00000000-0000-0000-0000-0000000000f1'),
  'y queda entregada a la hora de fin');
select is((select net_ppm from public.competition_entries where round_id = '00000000-0000-0000-0000-0000000000f1'
  and student_id = '00000000-0000-0000-0000-0000000000c2'), 240, 'lo ya entregado no cambia');
select is((select net_ppm from public.competition_entries where round_id = '00000000-0000-0000-0000-0000000000f2'), 120,
  'dentro del margen de entrega no se cierra nada');

select * from finish();
rollback;
