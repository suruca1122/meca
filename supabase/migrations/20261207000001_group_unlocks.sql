-- Meca-Rey · «Abrir bloques al grupo»: hasta qué lección tiene abierto todo un grupo.
-- Vale también para los alumnos que se den de alta después. Cada alumno tiene abierto
-- lo que llegue más lejos: lo del grupo o su desbloqueo propio (lesson_unlocks).
create table public.group_unlocks (
  group_id uuid primary key references public.groups (id) on delete cascade,
  up_to int not null check (up_to between 2 and 20),
  unlocked_by uuid not null default auth.uid() references public.profiles (id),
  updated_at timestamptz not null default now()
);

create trigger group_unlocks_set_by before insert or update on public.group_unlocks
  for each row execute function public.set_unlocked_by();

alter table public.group_unlocks enable row level security;

create policy group_unlocks_select on public.group_unlocks for select to authenticated
  using (public.is_admin() or public.teaches_group(group_id) or public.in_group(group_id));
create policy group_unlocks_insert on public.group_unlocks for insert to authenticated
  with check (public.is_admin() or (public.my_role() = 'teacher' and public.teaches_group(group_id)));
create policy group_unlocks_update on public.group_unlocks for update to authenticated
  using (public.is_admin() or (public.my_role() = 'teacher' and public.teaches_group(group_id)))
  with check (public.is_admin() or (public.my_role() = 'teacher' and public.teaches_group(group_id)));

-- Permisos explícitos (ver 20261203000005_explicit_grants.sql)
revoke all on public.group_unlocks from anon, authenticated, service_role;
grant select, insert, update on public.group_unlocks to authenticated;
grant select, insert, update, delete on public.group_unlocks to service_role;
