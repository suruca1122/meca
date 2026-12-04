-- Minijuegos (plan 6): partidas guardadas y top por juego del grupo.

create table public.game_results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  school_year_id uuid not null references public.school_years (id),
  game text not null check (game in ('rain', 'defense', 'ghost', 'office', 'letters')),
  score int not null check (score between 0 and 100000),
  level int not null default 0 check (level between 0 and 1000),
  duration_s int not null check (duration_s between 5 and 1800),
  accuracy numeric(4, 3) not null check (accuracy between 0 and 1),
  created_at timestamptz not null default now(),
  check (score <= duration_s * 60),
  check (game <> 'ghost' or score <= 1500)
);
create index game_results_board on public.game_results (group_id, game, score desc);
create index game_results_student on public.game_results (student_id, created_at);

-- El grupo y el curso los pone el mismo disparador que en las prácticas.
create trigger game_results_set_group before insert on public.game_results
  for each row execute function public.set_practice_group();

alter table public.game_results enable row level security;
create policy games_select on public.game_results for select to authenticated
  using (student_id = auth.uid() or public.is_admin() or public.teaches_group(group_id));
create policy games_insert on public.game_results for insert to authenticated
  with check (student_id = auth.uid() and public.my_role() = 'student');
create policy games_delete on public.game_results for delete to authenticated
  using (public.is_admin());

create function public.game_board(gid uuid, since timestamptz)
returns table (game text, student_id uuid, short_name text, is_me boolean, best int)
language plpgsql stable security definer set search_path = public as $$
declare
  staff boolean := public.is_admin() or public.teaches_group(gid);
  member boolean := public.in_group(gid) and public.my_role() = 'student';
  cmp text;
begin
  if not (staff or member) then
    return;
  end if;
  select coalesce(s.comparison, 'improvement') into cmp
  from (select 1) x left join public.group_settings s on s.group_id = gid;
  return query
  select b.game, b.student_id, b.short_name, b.is_me, b.best from (
    select r.game, p.id as student_id,
           split_part(trim(p.full_name), ' ', 1)
             || case when split_part(trim(p.full_name), ' ', 2) <> ''
                     then ' ' || left(split_part(trim(p.full_name), ' ', 2), 1) || '.' else '' end as short_name,
           p.id = auth.uid() as is_me,
           max(r.score) as best,
           row_number() over (partition by r.game order by max(r.score) desc, p.full_name) as pos
    from public.game_results r
    join public.profiles p on p.id = r.student_id
    where r.group_id = gid and r.created_at >= since and p.active
      and (staff or p.id = auth.uid() or cmp <> 'none')
    group by r.game, p.id, p.full_name
  ) b
  where b.pos <= 5 or b.is_me
  order by b.game, b.best desc;
end $$;

-- Permisos explícitos (ver 20261203000005_explicit_grants.sql)
revoke all on public.game_results from anon, authenticated, service_role;
grant select, insert, delete on public.game_results to authenticated;
grant select, insert, update, delete on public.game_results to service_role;
revoke execute on function public.game_board(uuid, timestamptz) from public, anon;
grant execute on function public.game_board(uuid, timestamptz) to authenticated;
