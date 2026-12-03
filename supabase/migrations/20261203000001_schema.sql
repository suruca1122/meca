-- Meca-Rey · Esquema base: perfiles, cursos, grupos numerados, evaluaciones, matrícula y registro de cambios.

create type public.level_t as enum ('basica', 'medio', 'superior');
create type public.role_t as enum ('admin', 'teacher', 'student');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  role public.role_t not null,
  username text not null unique,
  full_name text not null check (length(trim(full_name)) between 1 and 120),
  theme text not null default 'auto' check (theme in ('auto', 'claro', 'oscuro', 'neon')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.school_years (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 20),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now()
);
create unique index school_years_one_active on public.school_years ((true)) where status = 'active';

create table public.group_counters (
  school_year_id uuid not null references public.school_years (id) on delete cascade,
  level public.level_t not null,
  last_number int not null default 0,
  primary key (school_year_id, level)
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  school_year_id uuid not null references public.school_years (id),
  level public.level_t not null,
  number int not null,
  name text not null check (length(trim(name)) between 1 and 80),
  teacher_id uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (school_year_id, level, number)
);
create index groups_teacher_idx on public.groups (teacher_id);

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  ordinal int not null,
  name text not null,
  starts_on date,
  ends_on date,
  unique (group_id, ordinal)
);

create table public.enrollments (
  student_id uuid not null references public.profiles (id),
  group_id uuid not null references public.groups (id),
  school_year_id uuid not null references public.school_years (id),
  created_at timestamptz not null default now(),
  primary key (student_id, school_year_id)
);
create index enrollments_group_idx on public.enrollments (group_id);

create table public.audit_log (
  id bigserial primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Número de grupo: atómico y sin reutilizar números (ni siquiera de grupos borrados).
create function public.assign_group_number() returns trigger language plpgsql as $$
begin
  insert into public.group_counters as c (school_year_id, level, last_number)
  values (new.school_year_id, new.level, 1)
  on conflict (school_year_id, level) do update set last_number = c.last_number + 1
  returning last_number into new.number;
  return new;
end $$;
create trigger groups_assign_number before insert on public.groups
  for each row execute function public.assign_group_number();

-- Tres evaluaciones por defecto en cada grupo nuevo.
create function public.create_default_evaluations() returns trigger language plpgsql as $$
begin
  insert into public.evaluations (group_id, ordinal, name)
  select new.id, n, n || 'ª evaluación' from generate_series(1, 3) as n;
  return new;
end $$;
create trigger groups_default_evaluations after insert on public.groups
  for each row execute function public.create_default_evaluations();

-- La matrícula toma el curso del grupo (así se garantiza un grupo por curso).
create function public.set_enrollment_year() returns trigger language plpgsql as $$
begin
  select school_year_id into new.school_year_id from public.groups where id = new.group_id;
  return new;
end $$;
create trigger enrollments_set_year before insert or update of group_id on public.enrollments
  for each row execute function public.set_enrollment_year();
