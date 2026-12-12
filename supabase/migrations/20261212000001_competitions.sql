-- Competición entre grupos y centros (diseño 2026-12-11-competicion).
-- Administración configura; los resultados solo los escribe el servidor; la pantalla pública lee con un código.

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  screen_code text not null unique check (screen_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  scoring text not null default 'last_round' check (scoring in ('last_round', 'best')),
  finished_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.competition_groups (
  competition_id uuid not null references public.competitions (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  centre_label text not null default 'IES Rey Don García' check (length(trim(centre_label)) between 1 and 80),
  primary key (competition_id, group_id)
);

create table public.competition_members (
  competition_id uuid not null references public.competitions (id) on delete cascade,
  student_id uuid not null references public.profiles (id),
  primary key (competition_id, student_id)
);

create table public.competition_rounds (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  position int not null check (position >= 1),
  name text not null check (length(trim(name)) between 1 and 60),
  duration_s int not null default 180 check (duration_s in (60, 120, 180, 300)),
  source text not null check (source in ('lesson', 'custom')),
  lesson_number int,
  exercise_number int,
  custom_text_id uuid references public.custom_texts (id) on delete set null,
  body text not null check (length(body) between 1 and 20000),
  allow_backspace boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  unique (competition_id, position)
);

create table public.competition_entries (
  round_id uuid not null references public.competition_rounds (id) on delete cascade,
  student_id uuid not null references public.profiles (id),
  joined_at timestamptz,
  saved_at timestamptz,
  key_log jsonb,
  keystrokes int not null default 0,
  errors int not null default 0,
  net_ppm int not null default 0,
  ppm numeric not null default 0,
  accuracy numeric not null default 1,
  left_window jsonb not null default '[]',
  submitted_at timestamptz,
  disqualified_reason text check (disqualified_reason is null or length(trim(disqualified_reason)) between 1 and 200),
  primary key (round_id, student_id)
);
create index competition_entries_student_idx on public.competition_entries (student_id);

-- Tras la salida, la ronda solo admite cambiar el nombre (y las horas, que pone el servidor).
create function public.competition_round_locked() returns trigger
language plpgsql set search_path = public as $$
begin
  if old.starts_at is not null and (
       new.body is distinct from old.body or new.duration_s is distinct from old.duration_s
    or new.allow_backspace is distinct from old.allow_backspace or new.source is distinct from old.source
    or new.lesson_number is distinct from old.lesson_number or new.exercise_number is distinct from old.exercise_number
    or new.custom_text_id is distinct from old.custom_text_id or new.position is distinct from old.position) then
    raise exception 'La ronda ya ha empezado: solo se puede cambiar el nombre';
  end if;
  return new;
end $$;
create trigger competition_rounds_locked before update on public.competition_rounds
  for each row execute function public.competition_round_locked();

create function public.competition_entries_locked() returns trigger
language plpgsql set search_path = public as $$
declare started boolean;
begin
  if current_user in ('service_role', 'postgres', 'supabase_admin') then
    return coalesce(new, old);
  end if;
  select r.starts_at is not null into started from public.competition_rounds r where r.id = coalesce(new.round_id, old.round_id);
  if coalesce(started, false) then
    raise exception 'La ronda ya ha empezado: no se pueden cambiar sus participantes';
  end if;
  return coalesce(new, old);
end $$;
create trigger competition_entries_locked before insert or delete on public.competition_entries
  for each row execute function public.competition_entries_locked();

-- ¿Corre la persona que llama alguna ronda de esta competición / esta ronda?
create function public.runs_round(rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.competition_entries e where e.round_id = rid and e.student_id = auth.uid())
$$;
create function public.runs_competition(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.competition_entries e join public.competition_rounds r on r.id = e.round_id
                 where r.competition_id = cid and e.student_id = auth.uid())
$$;

alter table public.competitions enable row level security;
alter table public.competition_groups enable row level security;
alter table public.competition_members enable row level security;
alter table public.competition_rounds enable row level security;
alter table public.competition_entries enable row level security;

create policy competitions_select on public.competitions for select to authenticated
  using (public.is_admin() or public.runs_competition(id));
create policy competitions_admin on public.competitions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy competition_groups_admin on public.competition_groups for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy competition_members_admin on public.competition_members for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy competition_rounds_select on public.competition_rounds for select to authenticated
  using (public.is_admin() or public.runs_round(id));
create policy competition_rounds_admin on public.competition_rounds for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy competition_entries_select on public.competition_entries for select to authenticated
  using (public.is_admin() or student_id = auth.uid());
create policy competition_entries_admin on public.competition_entries for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Permisos explícitos (ver 20261203000005_explicit_grants.sql)
revoke all on public.competitions, public.competition_groups, public.competition_members, public.competition_rounds,
  public.competition_entries from anon, authenticated, service_role;
grant select, insert, delete on public.competitions to authenticated;
grant update (name, scoring, finished_at) on public.competitions to authenticated;
grant select, insert, update, delete on public.competition_groups, public.competition_members to authenticated;
grant select, delete on public.competition_rounds to authenticated;
grant insert (id, competition_id, position, name, duration_s, source, lesson_number, exercise_number, custom_text_id, body, allow_backspace)
  on public.competition_rounds to authenticated;
grant update (name, duration_s, source, lesson_number, exercise_number, custom_text_id, body, allow_backspace)
  on public.competition_rounds to authenticated;
grant select, delete on public.competition_entries to authenticated;
grant insert (round_id, student_id) on public.competition_entries to authenticated;
grant update (disqualified_reason) on public.competition_entries to authenticated;
grant select, insert, update, delete on public.competitions, public.competition_groups, public.competition_members,
  public.competition_rounds, public.competition_entries to service_role;
revoke execute on function public.runs_round(uuid), public.runs_competition(uuid) from public, anon;
grant execute on function public.runs_round(uuid), public.runs_competition(uuid) to authenticated;

-- Pasado el margen de entrega, quien no entregó (cerró el navegador o se quedó sin conexión) cuenta sobre la duración
-- completa de la ronda, igual que quien entrega. Lo llaman la pantalla, el servidor y Administración antes de leer resultados.
create function public.competition_close(comp uuid) returns void
language sql security definer set search_path = public as $$
  update public.competition_entries e
     set net_ppm = greatest(0, round((e.keystrokes - 5 * e.errors) * 60.0 / r.duration_s)),
         ppm = case when e.keystrokes = 0 then 0 else round(e.keystrokes * 60.0 / r.duration_s, 1) end,
         submitted_at = r.ends_at
    from public.competition_rounds r
   where r.id = e.round_id and r.competition_id = comp and e.submitted_at is null
     and r.ends_at is not null and r.ends_at + interval '30 seconds' < now();
$$;
revoke execute on function public.competition_close(uuid) from public, anon;
grant execute on function public.competition_close(uuid) to authenticated, service_role;

-- Pantalla pública: solo nombre corto, centro, avatar y cifras de la carrera. Sin ids ni datos personales.
create function public.competition_board(code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  c public.competitions;
  r public.competition_rounds;
  n_rounds int;
  t timestamptz := now();
  riders jsonb;
  fin jsonb := null;
begin
  select * into c from public.competitions where screen_code = upper(trim(code));
  if not found then
    return null;
  end if;
  perform public.competition_close(c.id);
  select count(*) into n_rounds from public.competition_rounds where competition_id = c.id;
  -- La ronda en curso (cuenta atrás o carrera); si no hay, la próxima preparada; si no, la última.
  select * into r from public.competition_rounds
  where competition_id = c.id and starts_at is not null and t < ends_at order by position limit 1;
  if not found then
    select * into r from public.competition_rounds where competition_id = c.id and starts_at is null order by position limit 1;
  end if;
  if not found then
    select * into r from public.competition_rounds where competition_id = c.id order by position desc limit 1;
  end if;

  if r.id is not null then
    select coalesce(jsonb_agg(x.j order by x.ord), '[]'::jsonb) into riders from (
      select row_number() over (order by e.net_ppm desc, p.full_name) as ord,
             jsonb_build_object(
               'key', row_number() over (order by p.full_name, e.student_id),
               'shortName', split_part(trim(p.full_name), ' ', 1)
                 || case when split_part(trim(p.full_name), ' ', 2) <> ''
                         then ' ' || left(split_part(trim(p.full_name), ' ', 2), 1) || '.' else '' end,
               'centre', coalesce(cg.centre_label, ''),
               'avatar', a.config,
               'netPpm', e.net_ppm, 'accuracy', e.accuracy, 'errors', e.errors,
               'status', case when e.joined_at is null then 'absent'
                              when e.submitted_at is not null or (r.ends_at is not null and t >= r.ends_at) then 'done'
                              when e.keystrokes > 0 then 'typing' else 'waiting' end) as j
      from public.competition_entries e
      join public.profiles p on p.id = e.student_id
      left join public.avatars a on a.student_id = e.student_id
      left join lateral (
        select g.centre_label from public.enrollments en
        join public.school_years y on y.id = en.school_year_id and y.status = 'active'
        join public.competition_groups g on g.group_id = en.group_id and g.competition_id = c.id
        where en.student_id = e.student_id limit 1) cg on true
      where e.round_id = r.id and e.disqualified_reason is null
    ) x;
  end if;

  if c.finished_at is not null then
    select coalesce(jsonb_agg(x.j || jsonb_build_object('key', x.k)), '[]'::jsonb) into fin from (
    select dense_rank() over (order by p.full_name, e.student_id) as k, jsonb_build_object(
             'round', rr.position,
             'shortName', split_part(trim(p.full_name), ' ', 1)
               || case when split_part(trim(p.full_name), ' ', 2) <> ''
                       then ' ' || left(split_part(trim(p.full_name), ' ', 2), 1) || '.' else '' end,
             'centre', coalesce(cg.centre_label, ''),
             'avatar', a.config,
             'netPpm', e.net_ppm, 'accuracy', e.accuracy, 'errors', e.errors, 'status', 'done') as j
    from public.competition_entries e
    join public.competition_rounds rr on rr.id = e.round_id and rr.competition_id = c.id and rr.starts_at is not null
    join public.profiles p on p.id = e.student_id
    left join public.avatars a on a.student_id = e.student_id
    left join lateral (
      select g.centre_label from public.enrollments en
      join public.school_years y on y.id = en.school_year_id and y.status = 'active'
      join public.competition_groups g on g.group_id = en.group_id and g.competition_id = c.id
      where en.student_id = e.student_id limit 1) cg on true
    where e.disqualified_reason is null) x;
  end if;

  return jsonb_build_object(
    'serverNow', t, 'name', c.name, 'finished', c.finished_at is not null, 'scoring', c.scoring,
    'centres', (select coalesce(jsonb_agg(distinct g.centre_label), '[]'::jsonb) from public.competition_groups g where g.competition_id = c.id),
    'round', case when r.id is null then null else jsonb_build_object(
      'name', r.name, 'number', r.position, 'total', n_rounds, 'startsAt', r.starts_at, 'endsAt', r.ends_at,
      'durationS', r.duration_s, 'riders', riders) end,
    'final', fin);
end $$;
revoke execute on function public.competition_board(text) from public;
grant execute on function public.competition_board(text) to anon, authenticated;
