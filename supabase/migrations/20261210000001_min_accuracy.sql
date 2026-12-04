-- Precisión mínima por grupo: las prácticas por debajo no cuentan (diseño 2026-12-04-precision-minima).

alter table public.group_settings
  add column min_accuracy int not null default 90 check (min_accuracy between 80 and 98);

-- El tablero del grupo (ranking y coches) solo cuenta las prácticas que llegan al mínimo.
create or replace function public.group_board(gid uuid, since timestamptz, week_start timestamptz)
returns table (student_id uuid, short_name text, is_me boolean, ranking_value numeric, results jsonb)
language plpgsql stable security definer set search_path = public as $$
declare
  staff boolean := public.is_admin() or public.teaches_group(gid);
  member boolean := public.in_group(gid) and public.my_role() = 'student';
  cmp text;
  cars boolean;
  min_acc numeric;
begin
  if not (staff or member) then
    return;
  end if;
  select coalesce(s.comparison, 'improvement'), coalesce(s.show_cars, false), coalesce(s.min_accuracy, 90) / 100.0 into cmp, cars, min_acc
  from (select 1) x left join public.group_settings s on s.group_id = gid;
  return query
  select p.id,
         split_part(trim(p.full_name), ' ', 1)
           || case when split_part(trim(p.full_name), ' ', 2) <> ''
                   then ' ' || left(split_part(trim(p.full_name), ' ', 2), 1) || '.' else '' end,
         p.id = auth.uid(),
         case cmp
           when 'ppm' then (select max(r.ppm) from public.practice_results r
                            where r.student_id = p.id and r.group_id = gid and r.accuracy >= min_acc and r.created_at >= since)
           when 'improvement' then (select max(r.ppm) from public.practice_results r
                                    where r.student_id = p.id and r.group_id = gid and r.accuracy >= min_acc and r.created_at >= week_start)
                                 - (select max(r.ppm) from public.practice_results r
                                    where r.student_id = p.id and r.group_id = gid and r.accuracy >= min_acc and r.created_at < week_start)
         end,
         case when cars or staff or p.id = auth.uid() then
           (select coalesce(jsonb_agg(jsonb_build_array(t.ppm, t.errors)), '[]'::jsonb) from (
              select r.ppm, r.errors from public.practice_results r
              where r.student_id = p.id and r.group_id = gid and r.accuracy >= min_acc and r.created_at >= since
              order by r.ppm desc limit 20) t)
         end
  from public.enrollments e
  join public.profiles p on p.id = e.student_id
  where e.group_id = gid and p.active and p.role = 'student'
    and (staff or p.id = auth.uid() or cmp <> 'none' or cars);
end $$;
