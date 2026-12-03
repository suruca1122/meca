-- Meca-Rey · Permisos de tabla explícitos.
-- Los proyectos nuevos de Supabase ya no dan por defecto a los usuarios permiso para leer y escribir
-- las tablas nuevas (en local sí). Aquí se fijan exactamente los que hacen falta, igual en todas partes;
-- las reglas por fila (RLS) siguen decidiendo qué filas ve y cambia cada uno.
revoke all on public.profiles, public.school_years, public.groups, public.evaluations,
              public.enrollments, public.audit_log, public.group_counters
  from anon, authenticated, service_role;

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.school_years to authenticated;
grant select, insert, update, delete on public.groups to authenticated;
grant select, update on public.evaluations to authenticated;
grant select, update, delete on public.enrollments to authenticated;
grant select on public.audit_log to authenticated;

-- Las funciones del servidor usan la clave maestra (service_role).
grant select, insert, update, delete on public.profiles, public.school_years, public.groups,
  public.evaluations, public.enrollments, public.audit_log, public.group_counters to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Funciones que llaman los usuarios o que usan las reglas por fila.
grant execute on function public.set_my_theme(text), public.my_role(), public.is_admin(),
  public.teaches_group(uuid), public.in_group(uuid), public.can_see_profile(uuid) to authenticated;
