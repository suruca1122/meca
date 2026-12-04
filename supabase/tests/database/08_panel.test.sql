begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

truncate public.practice_results, public.lesson_unlocks, public.custom_texts, public.audit_log, public.enrollments,
  public.evaluations, public.groups, public.group_counters, public.school_years, public.profiles cascade;
delete from auth.users;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000aa', 'profa@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'alux@usuarios.mecarey.invalid'),
  ('00000000-0000-0000-0000-0000000000c2', 'aluy@usuarios.mecarey.invalid');
insert into public.profiles (id, role, username, full_name) values
  ('00000000-0000-0000-0000-0000000000aa', 'teacher', 'profa', 'Profe A'),
  ('00000000-0000-0000-0000-0000000000c1', 'student', 'alux', 'Alumno X'),
  ('00000000-0000-0000-0000-0000000000c2', 'student', 'aluy', 'Alumno Y');
insert into public.school_years (id, name) values ('00000000-0000-0000-0000-00000000c001', '2026-27');
insert into public.groups (id, school_year_id, level, name, teacher_id) values
  ('00000000-0000-0000-0000-00000000d00a', '00000000-0000-0000-0000-00000000c001', 'medio', 'Grupo A', '00000000-0000-0000-0000-0000000000aa');

-- 1. Al empezar nadie tiene última conexión
select is((select count(*)::int from public.profiles where last_seen_at is not null), 0, 'sin última conexión al principio');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);

-- 2-3. touch_last_seen apunta solo la fila propia
select lives_ok($$ select public.touch_last_seen() $$, 'el alumno apunta su conexión');
reset role;
select is((select array_agg(username order by username) from public.profiles where last_seen_at is not null), array['alux'],
  'solo cambia la fila de quien llama');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);

-- 4. No puede escribir la última conexión de otro por la API
update public.profiles set last_seen_at = now() where username = 'aluy';
reset role;
select is((select last_seen_at from public.profiles where username = 'aluy'), null, 'no cambia la de un compañero');

-- 5. Las fechas de una evaluación no pueden ir al revés
select throws_ok($$ update public.evaluations set starts_on = '2027-03-01', ends_on = '2027-01-01'
  where group_id = '00000000-0000-0000-0000-00000000d00a' and ordinal = 1 $$, '23514', null, 'termina antes de empezar: rechazado');
select lives_ok($$ update public.evaluations set starts_on = '2026-09-15', ends_on = '2026-12-20'
  where group_id = '00000000-0000-0000-0000-00000000d00a' and ordinal = 1 $$, 'fechas en orden: aceptadas');

-- Canal en vivo
select is(public.live_group('live:00000000-0000-0000-0000-00000000d00a'), '00000000-0000-0000-0000-00000000d00a'::uuid, 'live_group extrae el grupo');
select is(public.live_group('live:otra-cosa'), null, 'live_group: formato raro → null');
select policies_are('realtime', 'messages', array['live_select', 'live_insert'], 'reglas del canal en vivo');
select ok(not has_function_privilege('anon', 'public.live_group(text)', 'execute'), 'anon no ejecuta live_group');

select * from finish();
rollback;
