-- Meca-Rey · Plan 4: última conexión (apartado 7) y fechas de las evaluaciones en orden (apartado 3).

alter table public.profiles add column last_seen_at timestamptz;

-- Apunta la conexión de quien llama, como mucho una vez por minuto. Solo la fila propia.
create function public.touch_last_seen() returns void
language sql security definer set search_path = public as $$
  update public.profiles set last_seen_at = now()
  where id = auth.uid() and (last_seen_at is null or last_seen_at < now() - interval '60 seconds')
$$;
revoke all on function public.touch_last_seen() from public, anon;
grant execute on function public.touch_last_seen() to authenticated;

alter table public.evaluations add constraint evaluations_dates_check
  check (starts_on is null or ends_on is null or ends_on >= starts_on);
