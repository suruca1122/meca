-- Meca-Rey · Endurecimiento tras la revisión: solo las cuentas con perfil activo ven los cursos.
drop policy years_select on public.school_years;
create policy years_select on public.school_years for select to authenticated using (public.my_role() is not null);

-- Primer usuario libre a partir de una base (lgarcia, lgarcia2, lgarcia3…), mirando todo el centro.
-- Solo para profesores y administradores. No revela nombres ni papeles: solo devuelve un usuario libre.
create function public.free_username(base text) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  candidate text := base;
  n int := 1;
begin
  if coalesce(public.my_role() in ('admin', 'teacher'), false) is not true then
    raise exception 'No tienes permiso para hacer esto' using errcode = '42501';
  end if;
  if base !~ '^[a-z0-9._-]{1,28}$' then
    raise exception 'Usuario base no válido' using errcode = '22023';
  end if;
  while exists (select 1 from public.profiles where username = candidate)
     or exists (select 1 from auth.users where email = candidate || '@usuarios.mecarey.invalid') loop
    n := n + 1;
    candidate := base || n;
  end loop;
  return candidate;
end $$;
revoke execute on function public.free_username(text) from anon, public;
grant execute on function public.free_username(text) to authenticated;
