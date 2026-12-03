-- Meca-Rey · Plan 2: prácticas, desbloqueo de lecciones y textos propios del profesor.

-- Textos propios del profesor (apartado 4.2)
create table public.custom_texts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id),
  title text not null check (length(trim(title)) between 1 and 120),
  body text not null check (length(body) between 1 and 5000),
  for_practice boolean not null default true,
  for_exam boolean not null default false,
  shared boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (for_practice or for_exam)
);

-- «Abrir hasta la lección n» para un alumno
create table public.lesson_unlocks (
  student_id uuid primary key references public.profiles (id),
  up_to int not null check (up_to between 2 and 20),
  unlocked_by uuid not null default auth.uid() references public.profiles (id),
  updated_at timestamptz not null default now()
);

-- Resultado de cada ejercicio de práctica terminado (no cuenta para la nota oficial)
create table public.practice_results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.profiles (id),
  group_id uuid not null references public.groups (id),
  school_year_id uuid not null references public.school_years (id),
  source text not null check (source in ('lesson', 'custom', 'reinforcement')),
  lesson_number int check (lesson_number between 1 and 20),
  exercise_number int check (exercise_number between 1 and 10),
  custom_text_id uuid references public.custom_texts (id) on delete set null,
  title text not null check (length(title) between 1 and 200),
  started_at timestamptz not null,
  duration_ms int not null check (duration_ms between 1000 and 10800000),
  keystrokes int not null check (keystrokes between 1 and 100000),
  errors int not null check (errors >= 0 and errors <= keystrokes),
  ppm numeric(9, 1) generated always as (round(keystrokes * 60000.0 / duration_ms, 1)) stored check (ppm <= 1500),
  accuracy numeric(5, 4) generated always as (round((keystrokes - errors)::numeric / keystrokes, 4)) stored,
  key_errors jsonb not null default '{}'::jsonb check (jsonb_typeof(key_errors) = 'object'),
  created_at timestamptz not null default now(),
  check ((source = 'lesson') = (lesson_number is not null and exercise_number is not null)),
  check (source <> 'custom' or custom_text_id is not null)
);
create index practice_results_student_created on public.practice_results (student_id, created_at desc);

-- El grupo y el curso de una práctica los pone la base de datos, no el navegador.
create function public.set_practice_group() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Solo los alumnos guardan prácticas; a los demás los rechazan las reglas por fila.
  if not exists (select 1 from public.profiles where id = new.student_id and role = 'student') then
    return new;
  end if;
  select e.group_id, e.school_year_id into new.group_id, new.school_year_id
  from public.enrollments e join public.school_years y on y.id = e.school_year_id
  where e.student_id = new.student_id and y.status = 'active';
  if new.group_id is null then
    raise exception 'No estás en ningún grupo este curso';
  end if;
  return new;
end $$;
create trigger practice_set_group before insert on public.practice_results
  for each row execute function public.set_practice_group();

create function public.touch_custom_text() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger custom_texts_touch before update on public.custom_texts
  for each row execute function public.touch_custom_text();

create function public.set_unlocked_by() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.unlocked_by := auth.uid();
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger lesson_unlocks_set_by before insert or update on public.lesson_unlocks
  for each row execute function public.set_unlocked_by();

-- Profesor del grupo del alumno con sesión en el curso activo.
create function public.group_teacher_of_me() returns uuid
language sql stable security definer set search_path = public as $$
  select g.teacher_id
  from public.enrollments e
  join public.groups g on g.id = e.group_id
  join public.school_years y on y.id = e.school_year_id
  where e.student_id = auth.uid() and y.status = 'active'
$$;

alter table public.custom_texts enable row level security;
alter table public.lesson_unlocks enable row level security;
alter table public.practice_results enable row level security;

create policy practice_select on public.practice_results for select to authenticated
  using (public.can_see_profile(student_id));
create policy practice_insert on public.practice_results for insert to authenticated
  with check (student_id = auth.uid() and public.my_role() = 'student');

create policy unlocks_select on public.lesson_unlocks for select to authenticated
  using (public.can_see_profile(student_id));
create policy unlocks_insert on public.lesson_unlocks for insert to authenticated
  with check (public.is_admin() or (public.my_role() = 'teacher' and student_id <> auth.uid() and public.can_see_profile(student_id)));
create policy unlocks_update on public.lesson_unlocks for update to authenticated
  using (public.is_admin() or (public.my_role() = 'teacher' and student_id <> auth.uid() and public.can_see_profile(student_id)))
  with check (public.is_admin() or (public.my_role() = 'teacher' and student_id <> auth.uid() and public.can_see_profile(student_id)));

create policy texts_select on public.custom_texts for select to authenticated
  using ((owner_id = auth.uid() and public.my_role() is not null)
      or public.is_admin()
      or (shared and public.my_role() = 'teacher')
      or (for_practice and public.my_role() = 'student' and owner_id = public.group_teacher_of_me()));
create policy texts_insert on public.custom_texts for insert to authenticated
  with check (public.my_role() in ('teacher', 'admin') and owner_id = auth.uid());
create policy texts_update on public.custom_texts for update to authenticated
  using ((owner_id = auth.uid() and public.my_role() in ('teacher', 'admin')) or public.is_admin())
  with check ((owner_id = auth.uid() and public.my_role() in ('teacher', 'admin')) or public.is_admin());
create policy texts_delete on public.custom_texts for delete to authenticated
  using ((owner_id = auth.uid() and public.my_role() in ('teacher', 'admin')) or public.is_admin());

-- Permisos explícitos (ver 20261203000005_explicit_grants.sql)
revoke all on public.custom_texts, public.lesson_unlocks, public.practice_results from anon, authenticated, service_role;
grant select, insert on public.practice_results to authenticated;
grant select, insert, update on public.lesson_unlocks to authenticated;
grant select, insert, update, delete on public.custom_texts to authenticated;
grant select, insert, update, delete on public.custom_texts, public.lesson_unlocks, public.practice_results to service_role;
revoke execute on function public.group_teacher_of_me() from anon, public;
grant execute on function public.group_teacher_of_me() to authenticated;
