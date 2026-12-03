-- Meca-Rey · Correcciones menores tras la revisión del plan 1.

-- 1. El formato del usuario también lo exige la base de datos, no solo la pantalla.
alter table public.profiles
  add constraint profiles_username_format check (username ~ '^[a-z0-9._-]{3,30}$');

-- 2. El responsable de un grupo debe ser un profesor (o el administrador) con la cuenta activa.
--    Solo se comprueba al crear el grupo o al cambiar de responsable: si un profesor se da de baja,
--    sus grupos siguen existiendo hasta que el administrador los reasigne.
create or replace function public.guard_group() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.teacher_id <> old.teacher_id then
    if not exists (select 1 from public.profiles where id = new.teacher_id and role in ('teacher', 'admin')) then
      raise exception 'El grupo debe tener como responsable a un profesor o al administrador';
    end if;
    if not exists (select 1 from public.profiles where id = new.teacher_id and active) then
      raise exception 'El responsable del grupo tiene la cuenta de baja';
    end if;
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

-- 3. Borrar un grupo (solo el administrador puede) queda registrado.
create function public.log_group_deleted() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), 'group.deleted', 'group', old.id,
          jsonb_build_object('name', old.name, 'level', old.level, 'number', old.number,
                             'teacher_id', old.teacher_id, 'school_year_id', old.school_year_id));
  return old;
end $$;
create trigger groups_log_delete after delete on public.groups
  for each row execute function public.log_group_deleted();

-- 4. Una evaluación no se puede mover a otro grupo.
create function public.guard_evaluation() returns trigger
language plpgsql as $$
begin
  if new.group_id <> old.group_id then
    raise exception 'Una evaluación no se puede mover a otro grupo';
  end if;
  return new;
end $$;
create trigger evaluations_guard before update on public.evaluations
  for each row execute function public.guard_evaluation();

-- 5. El alumno ya no lee el perfil de su profesor (usuario, tema, estado): solo su nombre.
create or replace function public.can_see_profile(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select pid = auth.uid()
      or public.is_admin()
      or (public.my_role() is not null and
           -- profesor → alumnos de sus grupos
           exists (select 1 from public.enrollments e join public.groups g on g.id = e.group_id
                   where e.student_id = pid and g.teacher_id = auth.uid()))
$$;

-- Nombre del profesor de un grupo, para quien puede ver ese grupo (admin, su profesor o sus alumnos).
create function public.group_teacher_name(gid uuid) returns text
language sql stable security definer set search_path = public as $$
  select p.full_name
  from public.groups g join public.profiles p on p.id = g.teacher_id
  where g.id = gid
    and (public.is_admin() or (g.teacher_id = auth.uid() and public.my_role() is not null) or public.in_group(gid))
$$;
revoke execute on function public.group_teacher_name(uuid) from anon, public;
grant execute on function public.group_teacher_name(uuid) to authenticated;
