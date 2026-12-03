-- Meca-Rey · Permisos por papel (Row Level Security) y registro de cambios.

-- Funciones auxiliares (security definer: leen sin pasar por RLS y evitan recursión).
create function public.my_role() returns public.role_t
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

create function public.teaches_group(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() is not null
     and exists (select 1 from public.groups where id = gid and teacher_id = auth.uid())
$$;

create function public.in_group(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() is not null
     and exists (select 1 from public.enrollments where group_id = gid and student_id = auth.uid())
$$;

create function public.can_see_profile(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select pid = auth.uid()
      or public.is_admin()
      or (public.my_role() is not null and (
           -- profesor → alumnos de sus grupos
           exists (select 1 from public.enrollments e join public.groups g on g.id = e.group_id
                   where e.student_id = pid and g.teacher_id = auth.uid())
           -- alumno → profesor de su grupo
        or exists (select 1 from public.enrollments e join public.groups g on g.id = e.group_id
                   where e.student_id = auth.uid() and g.teacher_id = pid)))
$$;

create function public.set_my_theme(theme text) returns void
language sql security definer set search_path = public as $$
  update public.profiles set theme = set_my_theme.theme where id = auth.uid()
$$;

-- Los disparadores que escriben en tablas protegidas se ejecutan con permisos propios.
alter function public.assign_group_number() security definer set search_path = public;
alter function public.create_default_evaluations() security definer set search_path = public;
alter function public.set_enrollment_year() security definer set search_path = public;

-- Reglas de cambio de grupos y registro del cambio de profesor.
create function public.guard_group() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.profiles where id = new.teacher_id and role in ('teacher', 'admin')) then
    raise exception 'El grupo debe tener como responsable a un profesor o al administrador';
  end if;
  if tg_op = 'UPDATE' then
    if new.level <> old.level or new.number <> old.number or new.school_year_id <> old.school_year_id then
      raise exception 'No se puede cambiar el nivel, el número ni el curso de un grupo';
    end if;
    if new.teacher_id <> old.teacher_id then
      if not public.is_admin() then
        raise exception 'Solo el administrador puede cambiar el profesor de un grupo';
      end if;
      insert into public.audit_log (actor_id, action, entity, entity_id, details)
      values (auth.uid(), 'group.teacher_changed', 'group', new.id,
              jsonb_build_object('from', old.teacher_id, 'to', new.teacher_id));
    end if;
  end if;
  return new;
end $$;
create trigger groups_guard before insert or update on public.groups
  for each row execute function public.guard_group();

-- Activar RLS
alter table public.profiles enable row level security;
alter table public.school_years enable row level security;
alter table public.group_counters enable row level security;
alter table public.groups enable row level security;
alter table public.evaluations enable row level security;
alter table public.enrollments enable row level security;
alter table public.audit_log enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated using (public.can_see_profile(id));
create policy profiles_update on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- school_years
create policy years_select on public.school_years for select to authenticated using (auth.uid() is not null);
create policy years_insert on public.school_years for insert to authenticated with check (public.is_admin());
create policy years_update on public.school_years for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- groups
create policy groups_select on public.groups for select to authenticated
  using (public.is_admin() or (teacher_id = auth.uid() and public.my_role() is not null) or public.in_group(id));
create policy groups_insert on public.groups for insert to authenticated
  with check (public.is_admin() or (
    public.my_role() = 'teacher' and teacher_id = auth.uid()
    and exists (select 1 from public.school_years y where y.id = school_year_id and y.status = 'active')));
create policy groups_update on public.groups for update to authenticated
  using (public.is_admin() or public.teaches_group(id))
  with check (public.is_admin() or teacher_id = auth.uid());
create policy groups_delete on public.groups for delete to authenticated using (public.is_admin());

-- evaluations
create policy evaluations_select on public.evaluations for select to authenticated
  using (public.is_admin() or public.teaches_group(group_id) or public.in_group(group_id));
create policy evaluations_update on public.evaluations for update to authenticated
  using (public.is_admin() or public.teaches_group(group_id))
  with check (public.is_admin() or public.teaches_group(group_id));

-- enrollments
create policy enrollments_select on public.enrollments for select to authenticated
  using (public.is_admin() or public.teaches_group(group_id) or (student_id = auth.uid() and public.my_role() is not null));
create policy enrollments_update on public.enrollments for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy enrollments_delete on public.enrollments for delete to authenticated using (public.is_admin());

-- audit_log
create policy audit_select on public.audit_log for select to authenticated using (public.is_admin());

-- Nada se escribe directamente en contadores ni en el registro.
revoke insert, update, delete on public.group_counters, public.audit_log from anon, authenticated;
revoke all on all tables in schema public from anon;
