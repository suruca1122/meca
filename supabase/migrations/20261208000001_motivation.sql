-- Meca-Rey · Motivación (plan 5): ajustes de comparación del grupo, objetivos del profesor,
-- avatar del alumno y tablero del grupo (ranking y coches de compañeros).
-- XP, nivel, racha y trofeos no se guardan: el navegador los calcula con las prácticas.

create table public.group_settings (
  group_id uuid primary key references public.groups (id) on delete cascade,
  comparison text not null default 'improvement' check (comparison in ('none', 'ppm', 'improvement')),
  show_cars boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  kind text not null check (kind in ('minutes', 'ppm', 'lessons')),
  target int not null check (target > 0),
  starts_on date not null,
  due_on date not null,
  reward_kind text not null check (reward_kind in ('xp', 'trophy', 'piece')),
  reward_value text not null check (length(trim(reward_value)) between 1 and 60),
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  check (due_on >= starts_on),
  check (kind <> 'lessons' or target <= 20)
);
create index goals_group on public.goals (group_id);

create table public.avatars (
  student_id uuid primary key default auth.uid() references public.profiles (id),
  config jsonb not null check (jsonb_typeof(config) = 'object'),
  updated_at timestamptz not null default now()
);

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger group_settings_touch before update on public.group_settings for each row execute function public.touch_updated_at();
create trigger avatars_touch before update on public.avatars for each row execute function public.touch_updated_at();

alter table public.group_settings enable row level security;
alter table public.goals enable row level security;
alter table public.avatars enable row level security;

create policy group_settings_select on public.group_settings for select to authenticated
  using (public.is_admin() or public.teaches_group(group_id) or public.in_group(group_id));
create policy group_settings_insert on public.group_settings for insert to authenticated
  with check (public.is_admin() or (public.my_role() = 'teacher' and public.teaches_group(group_id)));
create policy group_settings_update on public.group_settings for update to authenticated
  using (public.is_admin() or (public.my_role() = 'teacher' and public.teaches_group(group_id)))
  with check (public.is_admin() or (public.my_role() = 'teacher' and public.teaches_group(group_id)));

create policy goals_select on public.goals for select to authenticated
  using (public.is_admin() or public.teaches_group(group_id) or public.in_group(group_id));
create policy goals_insert on public.goals for insert to authenticated
  with check (public.is_admin() or (public.my_role() = 'teacher' and public.teaches_group(group_id)));
create policy goals_update on public.goals for update to authenticated
  using (public.is_admin() or (public.my_role() = 'teacher' and public.teaches_group(group_id)))
  with check (public.is_admin() or (public.my_role() = 'teacher' and public.teaches_group(group_id)));
create policy goals_delete on public.goals for delete to authenticated
  using (public.is_admin() or (public.my_role() = 'teacher' and public.teaches_group(group_id)));

create policy avatars_select on public.avatars for select to authenticated
  using (public.can_see_profile(student_id));
create policy avatars_insert on public.avatars for insert to authenticated
  with check (student_id = auth.uid() and public.my_role() = 'student');
create policy avatars_update on public.avatars for update to authenticated
  using (student_id = auth.uid() and public.my_role() = 'student')
  with check (student_id = auth.uid() and public.my_role() = 'student');

-- Tablero del grupo: lo justo para el ranking y los coches de la carrera, según los ajustes del grupo.
-- Un alumno solo ve a sus compañeros si el profesor activa la comparación o los coches.
create function public.group_board(gid uuid, since timestamptz, week_start timestamptz)
returns table (student_id uuid, short_name text, is_me boolean, ranking_value numeric, results jsonb)
language plpgsql stable security definer set search_path = public as $$
declare
  staff boolean := public.is_admin() or public.teaches_group(gid);
  member boolean := public.in_group(gid) and public.my_role() = 'student';
  cmp text;
  cars boolean;
begin
  if not (staff or member) then
    return;
  end if;
  select coalesce(s.comparison, 'improvement'), coalesce(s.show_cars, false) into cmp, cars
  from (select 1) x left join public.group_settings s on s.group_id = gid;
  return query
  select p.id,
         split_part(trim(p.full_name), ' ', 1)
           || case when split_part(trim(p.full_name), ' ', 2) <> ''
                   then ' ' || left(split_part(trim(p.full_name), ' ', 2), 1) || '.' else '' end,
         p.id = auth.uid(),
         case cmp
           when 'ppm' then (select max(r.ppm) from public.practice_results r
                            where r.student_id = p.id and r.group_id = gid and r.created_at >= since)
           when 'improvement' then (select max(r.ppm) from public.practice_results r
                                    where r.student_id = p.id and r.group_id = gid and r.created_at >= week_start)
                                 - (select max(r.ppm) from public.practice_results r
                                    where r.student_id = p.id and r.group_id = gid and r.created_at < week_start)
         end,
         case when cars or staff or p.id = auth.uid() then
           (select coalesce(jsonb_agg(jsonb_build_array(t.ppm, t.errors)), '[]'::jsonb) from (
              select r.ppm, r.errors from public.practice_results r
              where r.student_id = p.id and r.group_id = gid and r.created_at >= since
              order by r.ppm desc limit 20) t)
         end
  from public.enrollments e
  join public.profiles p on p.id = e.student_id
  where e.group_id = gid and p.active and p.role = 'student'
    and (staff or p.id = auth.uid() or cmp <> 'none' or cars);
end $$;

-- Permisos explícitos (ver 20261203000005_explicit_grants.sql)
revoke all on public.group_settings, public.goals, public.avatars from anon, authenticated, service_role;
grant select, insert, update on public.group_settings to authenticated;
grant select, insert, update, delete on public.goals to authenticated;
grant select, insert, update on public.avatars to authenticated;
grant select, insert, update, delete on public.group_settings, public.goals, public.avatars to service_role;
revoke execute on function public.group_board(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.group_board(uuid, timestamptz, timestamptz) to authenticated;
revoke execute on function public.touch_updated_at() from public, anon;
