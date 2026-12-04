-- Cambiar el nombre de una cuenta (protección de datos: los alumnos van solo con su nombre).
-- Mismos permisos que «Dar de baja»: el administrador, a cualquiera; el profesor, a los alumnos de sus grupos.
-- El usuario de entrada no cambia.
create or replace function public.rename_account(pid uuid, new_name text) returns void
language plpgsql security definer set search_path = public as $$
declare
  me public.profiles;
  target public.profiles;
  clean text := regexp_replace(trim(coalesce(new_name, '')), '\s+', ' ', 'g');
begin
  select * into me from public.profiles where id = auth.uid();
  select * into target from public.profiles where id = pid;
  if me.id is null or not me.active or target.id is null then
    raise exception 'No puedes cambiar ese nombre' using errcode = '42501';
  end if;
  if not (me.role = 'admin' or (me.role = 'teacher' and target.role = 'student' and exists (
      select 1 from public.enrollments e join public.groups g on g.id = e.group_id
      where e.student_id = pid and g.teacher_id = me.id))) then
    raise exception 'No puedes cambiar ese nombre' using errcode = '42501';
  end if;
  if length(clean) not between 1 and 120 then
    raise exception 'El nombre tiene que tener entre 1 y 120 caracteres' using errcode = '22023';
  end if;
  update public.profiles set full_name = clean where id = pid;
  insert into public.audit_log (actor_id, action, entity, entity_id, details)
    values (me.id, 'rename', 'profile', pid, '{}'::jsonb); -- sin el nombre antiguo: puede llevar apellidos
end $$;

revoke all on function public.rename_account(uuid, text) from public, anon;
grant execute on function public.rename_account(uuid, text) to authenticated;
