-- Meca-Rey · Plan 3: valores de la nota del centro y configuración de cada evaluación (apartado 5.1).

create table public.grade_defaults (
  level public.level_t not null,
  ordinal int not null check (ordinal between 1 and 3),
  min_ppm int[] not null,
  allowed_errors int[] not null,
  penalty numeric(4,2) not null,
  updated_at timestamptz not null default now(),
  primary key (level, ordinal),
  constraint grade_defaults_min_ppm check (cardinality(min_ppm) = 10 and 1 <= all (min_ppm) and 1500 >= all (min_ppm)),
  constraint grade_defaults_errors check (cardinality(allowed_errors) = 10 and 0 <= all (allowed_errors) and 100 >= all (allowed_errors)),
  constraint grade_defaults_penalty check (penalty between 0 and 10)
);

insert into public.grade_defaults (level, ordinal, min_ppm, allowed_errors, penalty)
select v.level::public.level_t, v.ordinal, v.min_ppm, '{12,11,10,9,8,7,6,5,4,3}', 0.5
from (values
  ('basica', 1, '{30,40,45,50,60,70,75,85,90,100}'::int[]),
  ('basica', 2, '{40,50,60,65,75,85,95,100,110,120}'::int[]),
  ('basica', 3, '{50,60,70,80,90,100,110,120,130,140}'::int[]),
  ('medio', 1, '{40,50,60,70,80,90,100,110,120,130}'::int[]),
  ('medio', 2, '{60,75,90,105,120,135,150,170,185,200}'::int[]),
  ('medio', 3, '{80,95,110,125,140,155,170,190,205,220}'::int[]),
  ('superior', 1, '{60,70,85,100,110,120,135,145,160,170}'::int[]),
  ('superior', 2, '{80,100,115,130,150,170,185,205,220,240}'::int[]),
  ('superior', 3, '{100,120,140,160,180,200,220,240,260,280}'::int[])
) as v(level, ordinal, min_ppm);

create function public.touch_grade_defaults() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger grade_defaults_touch before update on public.grade_defaults
  for each row execute function public.touch_grade_defaults();

-- Configuración de cada evaluación de cada grupo (copia de los valores del centro).
alter table public.evaluations
  add column min_ppm int[],
  add column allowed_errors int[],
  add column penalty numeric(4,2),
  add column method text not null default 'mean' check (method in ('mean', 'best', 'last', 'weighted')),
  add column customized boolean not null default false;

update public.evaluations e set min_ppm = d.min_ppm, allowed_errors = d.allowed_errors, penalty = d.penalty
from public.groups g, public.grade_defaults d
where g.id = e.group_id and d.level = g.level and d.ordinal = least(greatest(e.ordinal, 1), 3);

alter table public.evaluations
  alter column min_ppm set not null,
  alter column allowed_errors set not null,
  alter column penalty set not null,
  add constraint evaluations_min_ppm check (cardinality(min_ppm) = 10 and 1 <= all (min_ppm) and 1500 >= all (min_ppm)),
  add constraint evaluations_errors check (cardinality(allowed_errors) = 10 and 0 <= all (allowed_errors) and 100 >= all (allowed_errors)),
  add constraint evaluations_penalty check (penalty between 0 and 10);

create function public.copy_grade_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.min_ppm is null then
    select d.min_ppm, d.allowed_errors, d.penalty into new.min_ppm, new.allowed_errors, new.penalty
    from public.groups g join public.grade_defaults d on d.level = g.level and d.ordinal = least(greatest(new.ordinal, 1), 3)
    where g.id = new.group_id;
  end if;
  return new;
end $$;
create trigger evaluations_copy_defaults before insert on public.evaluations
  for each row execute function public.copy_grade_defaults();

-- Un cambio de la tabla hecho por un profesor marca la evaluación como «cambiada por el profesor».
-- Las RPC de abajo avisan con meca.applying_defaults para no marcarla.
create function public.mark_customized() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('meca.applying_defaults', true), '') <> 'on'
     and public.my_role() = 'teacher'
     and (new.min_ppm is distinct from old.min_ppm or new.allowed_errors is distinct from old.allowed_errors
          or new.penalty is distinct from old.penalty) then
    new.customized := true;
  end if;
  return new;
end $$;
create trigger evaluations_mark_customized before update on public.evaluations
  for each row execute function public.mark_customized();

create function public.reset_evaluation_to_defaults(eid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  select group_id into gid from public.evaluations where id = eid;
  if gid is null or not (public.is_admin() or public.teaches_group(gid)) then
    raise exception 'No tienes permiso para hacer esto' using errcode = '42501';
  end if;
  perform set_config('meca.applying_defaults', 'on', true);
  update public.evaluations e set min_ppm = d.min_ppm, allowed_errors = d.allowed_errors, penalty = d.penalty, customized = false
  from public.groups g, public.grade_defaults d
  where e.id = eid and g.id = e.group_id and d.level = g.level and d.ordinal = least(greatest(e.ordinal, 1), 3);
  perform set_config('meca.applying_defaults', '', true);
  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), 'evaluation.reset', 'evaluation', eid, jsonb_build_object('group_id', gid));
end $$;

create function public.apply_defaults_to_groups(gids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'No tienes permiso para hacer esto' using errcode = '42501';
  end if;
  perform set_config('meca.applying_defaults', 'on', true);
  update public.evaluations e set min_ppm = d.min_ppm, allowed_errors = d.allowed_errors, penalty = d.penalty, customized = false
  from public.groups g, public.grade_defaults d
  where g.id = e.group_id and g.id = any (gids) and d.level = g.level and d.ordinal = least(greatest(e.ordinal, 1), 3);
  perform set_config('meca.applying_defaults', '', true);
  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  select auth.uid(), 'grade_defaults.applied', 'group', g.id, jsonb_build_object('teacher_id', g.teacher_id, 'level', g.level)
  from public.groups g where g.id = any (gids);
end $$;

-- Reglas por fila y permisos explícitos
alter table public.grade_defaults enable row level security;
create policy grade_defaults_select on public.grade_defaults for select to authenticated using (public.my_role() is not null);
create policy grade_defaults_update on public.grade_defaults for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.grade_defaults from anon, authenticated, service_role;
grant select, update on public.grade_defaults to authenticated;
grant select, insert, update, delete on public.grade_defaults to service_role;
revoke all on function public.reset_evaluation_to_defaults(uuid), public.apply_defaults_to_groups(uuid[]) from public, anon;
grant execute on function public.reset_evaluation_to_defaults(uuid), public.apply_defaults_to_groups(uuid[]) to authenticated;
