-- Competiciones del profesorado (diseño 2026-12-22-competiciones-profesorado).
-- Cada docente crea y dirige las suyas, solo con sus grupos y su alumnado, y solo ve las suyas.
-- Las reglas de Administración (20261212000001_competitions.sql) no cambian: estas se suman a ellas.

-- ¿Es la persona que llama el docente que creó esta competición / la competición de esta ronda?
create function public.owns_competition(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'teacher', false)
     and exists (select 1 from public.competitions where id = cid and created_by = auth.uid())
$$;
create function public.owns_round(rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.competition_rounds r where r.id = rid and public.owns_competition(r.competition_id))
$$;

-- ¿Está la persona matriculada este curso en uno de los grupos de la competición?
create function public.competition_group_student(cid uuid, sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.enrollments e
    join public.school_years y on y.id = e.school_year_id and y.status = 'active'
    join public.competition_groups g on g.group_id = e.group_id and g.competition_id = cid
    where e.student_id = sid)
$$;

-- ¿Está la persona inscrita en la competición de esta ronda?
create function public.round_member(rid uuid, sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.competition_rounds r
    join public.competition_members m on m.competition_id = r.competition_id and m.student_id = sid
    where r.id = rid)
$$;

revoke execute on function public.owns_competition(uuid), public.owns_round(uuid),
  public.competition_group_student(uuid, uuid), public.round_member(uuid, uuid) from public, anon;
grant execute on function public.owns_competition(uuid), public.owns_round(uuid),
  public.competition_group_student(uuid, uuid), public.round_member(uuid, uuid) to authenticated;

create policy competitions_teacher on public.competitions for all to authenticated
  using (public.my_role() = 'teacher' and created_by = auth.uid())
  with check (public.my_role() = 'teacher' and created_by = auth.uid());

create policy competition_groups_teacher on public.competition_groups for all to authenticated
  using (public.owns_competition(competition_id))
  with check (public.owns_competition(competition_id) and public.teaches_group(group_id));

create policy competition_members_teacher on public.competition_members for all to authenticated
  using (public.owns_competition(competition_id))
  with check (public.owns_competition(competition_id) and public.competition_group_student(competition_id, student_id));

create policy competition_rounds_teacher on public.competition_rounds for all to authenticated
  using (public.owns_competition(competition_id))
  with check (public.owns_competition(competition_id));

create policy competition_entries_teacher on public.competition_entries for all to authenticated
  using (public.owns_round(round_id))
  with check (public.owns_round(round_id) and public.round_member(round_id, student_id));
