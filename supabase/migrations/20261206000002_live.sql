-- Meca-Rey · Canal «En clase ahora»: un canal privado de Realtime por grupo, «live:<id del grupo>».
-- El alumno envía su estado (broadcast) y su presencia; solo el profesor del grupo y el administrador lo reciben.
-- Los alumnos solo reciben la presencia (para saber si el profesor está mirando), nunca el estado de un compañero.

create function public.live_group(topic text) returns uuid
language sql immutable set search_path = public as $$
  select case when topic ~ '^live:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then substr(topic, 6)::uuid end
$$;
revoke execute on function public.live_group(text) from public, anon;
grant execute on function public.live_group(text) to authenticated;

-- Recibir
create policy live_select on realtime.messages for select to authenticated using (
  public.live_group(realtime.topic()) is not null and (
    public.is_admin()
    or public.teaches_group(public.live_group(realtime.topic()))
    or (realtime.messages.extension = 'presence' and public.in_group(public.live_group(realtime.topic())))
  )
);

-- Enviar
create policy live_insert on realtime.messages for insert to authenticated with check (
  public.live_group(realtime.topic()) is not null and (
    public.is_admin()
    or (realtime.messages.extension = 'presence' and public.teaches_group(public.live_group(realtime.topic())))
    or (realtime.messages.extension in ('broadcast', 'presence') and public.in_group(public.live_group(realtime.topic())))
  )
);
