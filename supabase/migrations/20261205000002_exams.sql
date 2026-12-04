-- Meca-Rey · Plan 3: exámenes (apartado 5.4). El reloj y la medida son del servidor: los intentos solo los
-- escriben las funciones exam-start y exam-submit (clave maestra); el alumno no lee el texto antes de empezar.

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.evaluations (id),
  group_id uuid not null references public.groups (id),
  title text not null check (length(trim(title)) between 1 and 120),
  source text not null check (source in ('lesson', 'custom')),
  lesson_number int check (lesson_number between 1 and 20),
  exercise_number int check (exercise_number between 1 and 10),
  custom_text_id uuid references public.custom_texts (id) on delete set null,
  time_limit_s int not null check (time_limit_s between 30 and 3600),
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  weight numeric(5,2) not null default 0 check (weight between 0 and 100),
  allow_backspace boolean not null default false,
  show_grade boolean not null default false,
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  check (closes_at > opens_at),
  check ((source = 'lesson') = (lesson_number is not null and exercise_number is not null))
);
create index exams_group_idx on public.exams (group_id);
create index exams_evaluation_idx on public.exams (evaluation_id);

-- Texto copiado al crear el examen: si luego cambia el texto propio o la lección, el examen no cambia.
create table public.exam_texts (
  exam_id uuid primary key references public.exams (id) on delete cascade,
  body text not null check (length(body) between 1 and 20000)
);

create table public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id),
  student_id uuid not null references public.profiles (id),
  group_id uuid not null references public.groups (id),
  started_at timestamptz not null default now(),
  deadline timestamptz not null,
  submitted_at timestamptz,
  key_log jsonb not null default '[]'::jsonb check (jsonb_typeof(key_log) = 'array'),
  typed text not null default '',
  keystrokes int not null default 0 check (keystrokes >= 0),
  errors int not null default 0 check (errors >= 0 and errors <= keystrokes),
  duration_ms int not null default 0 check (duration_ms >= 0),
  ppm numeric(9,1) not null default 0,
  left_window jsonb not null default '[]'::jsonb check (jsonb_typeof(left_window) = 'array'),
  voided_at timestamptz,
  voided_by uuid references public.profiles (id)
);
create unique index exam_attempts_one_valid on public.exam_attempts (exam_id, student_id) where voided_at is null;
create index exam_attempts_student_idx on public.exam_attempts (student_id);

create table public.exam_reopens (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id),
  student_id uuid not null references public.profiles (id),
  reopened_by uuid default auth.uid() references public.profiles (id),
  reason text not null check (length(trim(reason)) between 1 and 300),
  created_at timestamptz not null default now(),
  used_at timestamptz
);
create index exam_reopens_idx on public.exam_reopens (exam_id, student_id);

create table public.exam_grade_overrides (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id),
  student_id uuid not null references public.profiles (id),
  grade numeric(4,2) not null check (grade between 1 and 10),
  reason text not null check (length(trim(reason)) between 1 and 300),
  set_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);
create index exam_grade_overrides_idx on public.exam_grade_overrides (exam_id, student_id);

-- Funciones auxiliares (security definer: leen sin pasar por las reglas por fila)
create function public.exam_group(eid uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select group_id from public.exams where id = eid
$$;

create function public.exam_grade_visible(eid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select show_grade from public.exams where id = eid), false)
$$;

create function public.exam_started(eid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.exam_attempts where exam_id = eid)
$$;

-- Si el alumno ya hizo un examen, aunque la nota esté oculta (sin medidas).
create function public.my_exam_status(exam_ids uuid[])
returns table (exam_id uuid, started_at timestamptz, deadline timestamptz, submitted_at timestamptz, voided boolean)
language sql stable security definer set search_path = public as $$
  select a.exam_id, a.started_at, a.deadline, a.submitted_at, a.voided_at is not null
  from public.exam_attempts a
  where a.student_id = auth.uid() and a.exam_id = any (exam_ids)
  order by a.started_at
$$;

-- Disparadores
create function public.set_exam_group() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select group_id into new.group_id from public.evaluations where id = new.evaluation_id;
  if tg_op = 'INSERT' and auth.uid() is not null then
    new.created_by := auth.uid();
  end if;
  return new;
end $$;
create trigger exams_set_group before insert or update of evaluation_id on public.exams
  for each row execute function public.set_exam_group();

create function public.set_actor() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null then
    if tg_table_name = 'exam_reopens' then new.reopened_by := auth.uid(); else new.set_by := auth.uid(); end if;
  end if;
  return new;
end $$;
create trigger exam_reopens_actor before insert on public.exam_reopens for each row execute function public.set_actor();
create trigger exam_grade_overrides_actor before insert on public.exam_grade_overrides for each row execute function public.set_actor();

create function public.log_exam_action() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(),
          case when tg_table_name = 'exam_reopens' then 'exam.reopened' else 'exam.grade_overridden' end,
          'exam', new.exam_id,
          case when tg_table_name = 'exam_reopens'
               then jsonb_build_object('student_id', new.student_id, 'reason', new.reason)
               else jsonb_build_object('student_id', new.student_id, 'reason', new.reason, 'grade', (to_jsonb(new) ->> 'grade')::numeric)
          end);
  return new;
end $$;
create trigger exam_reopens_log after insert on public.exam_reopens for each row execute function public.log_exam_action();
create trigger exam_grade_overrides_log after insert on public.exam_grade_overrides for each row execute function public.log_exam_action();

-- Reglas por fila
alter table public.exams enable row level security;
alter table public.exam_texts enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.exam_reopens enable row level security;
alter table public.exam_grade_overrides enable row level security;

create policy exams_select on public.exams for select to authenticated
  using (public.is_admin() or public.teaches_group(group_id) or public.in_group(group_id));
create policy exams_insert on public.exams for insert to authenticated
  with check (public.is_admin() or public.teaches_group(group_id));
create policy exams_update on public.exams for update to authenticated
  using (public.is_admin() or public.teaches_group(group_id))
  with check (public.is_admin() or public.teaches_group(group_id));
create policy exams_delete on public.exams for delete to authenticated
  using ((public.is_admin() or public.teaches_group(group_id)) and not public.exam_started(id));

create policy exam_texts_select on public.exam_texts for select to authenticated
  using (public.is_admin() or public.teaches_group(public.exam_group(exam_id)));
create policy exam_texts_insert on public.exam_texts for insert to authenticated
  with check (public.is_admin() or public.teaches_group(public.exam_group(exam_id)));
create policy exam_texts_update on public.exam_texts for update to authenticated
  using ((public.is_admin() or public.teaches_group(public.exam_group(exam_id))) and not public.exam_started(exam_id))
  with check (public.is_admin() or public.teaches_group(public.exam_group(exam_id)));

create policy exam_attempts_select on public.exam_attempts for select to authenticated
  using (public.is_admin() or public.teaches_group(group_id)
         or (student_id = auth.uid() and public.my_role() is not null and public.exam_grade_visible(exam_id)));

create policy exam_reopens_select on public.exam_reopens for select to authenticated
  using (public.is_admin() or public.teaches_group(public.exam_group(exam_id))
         or (student_id = auth.uid() and public.my_role() is not null));
create policy exam_reopens_insert on public.exam_reopens for insert to authenticated
  with check (public.is_admin() or public.teaches_group(public.exam_group(exam_id)));

create policy exam_grade_overrides_select on public.exam_grade_overrides for select to authenticated
  using (public.is_admin() or public.teaches_group(public.exam_group(exam_id))
         or (student_id = auth.uid() and public.my_role() is not null and public.exam_grade_visible(exam_id)));
create policy exam_grade_overrides_insert on public.exam_grade_overrides for insert to authenticated
  with check (public.is_admin() or public.teaches_group(public.exam_group(exam_id)));

-- Permisos explícitos
revoke all on public.exams, public.exam_texts, public.exam_attempts, public.exam_reopens, public.exam_grade_overrides
  from anon, authenticated, service_role;
grant select, insert, update, delete on public.exams to authenticated;
grant select, insert, update on public.exam_texts to authenticated;
grant select on public.exam_attempts to authenticated;
grant select, insert on public.exam_reopens, public.exam_grade_overrides to authenticated;
grant select, insert, update, delete on public.exams, public.exam_texts, public.exam_attempts, public.exam_reopens,
  public.exam_grade_overrides to service_role;
revoke all on function public.exam_group(uuid), public.exam_grade_visible(uuid), public.exam_started(uuid),
  public.my_exam_status(uuid[]) from public, anon;
grant execute on function public.exam_group(uuid), public.exam_grade_visible(uuid), public.exam_started(uuid),
  public.my_exam_status(uuid[]) to authenticated, service_role;
