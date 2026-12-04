begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

-- Permisos de tabla exactos para los usuarios con sesión (las reglas por fila deciden después qué filas).
select table_privs_are('public', 'profiles', 'authenticated', array['SELECT', 'UPDATE'], 'perfiles: leer y cambiar (admin)');
select table_privs_are('public', 'school_years', 'authenticated', array['SELECT', 'INSERT', 'UPDATE'], 'cursos');
select table_privs_are('public', 'groups', 'authenticated', array['SELECT', 'INSERT', 'UPDATE', 'DELETE'], 'grupos');
select table_privs_are('public', 'evaluations', 'authenticated', array['SELECT', 'UPDATE'], 'evaluaciones');
select table_privs_are('public', 'enrollments', 'authenticated', array['SELECT', 'UPDATE', 'DELETE'], 'matrículas');
select table_privs_are('public', 'audit_log', 'authenticated', array['SELECT'], 'registro: solo leer (admin)');
select table_privs_are('public', 'group_counters', 'authenticated', array[]::text[], 'contadores: nada');
select table_privs_are('public', 'practice_results', 'authenticated', array['SELECT', 'INSERT'], 'prácticas: leer y guardar');
select table_privs_are('public', 'lesson_unlocks', 'authenticated', array['SELECT', 'INSERT', 'UPDATE'], 'desbloqueos');
select table_privs_are('public', 'custom_texts', 'authenticated', array['SELECT', 'INSERT', 'UPDATE', 'DELETE'], 'textos propios');
select table_privs_are('public', 'grade_defaults', 'authenticated', array['SELECT', 'UPDATE'], 'valores del centro: leer y cambiar (admin)');

-- Las visitas sin sesión no tocan ninguna tabla.
select table_privs_are('public', t, 'anon', array[]::text[], 'anon sin permisos en ' || t)
from unnest(array['profiles', 'school_years', 'groups', 'evaluations', 'enrollments', 'audit_log', 'group_counters', 'practice_results', 'lesson_unlocks', 'custom_texts', 'grade_defaults']) t;

-- Las funciones del servidor (clave maestra) leen y escriben en las tablas que usan.
select table_privs_are('public', t, 'service_role', array['SELECT', 'INSERT', 'UPDATE', 'DELETE'], 'servidor en ' || t)
from unnest(array['profiles', 'school_years', 'groups', 'enrollments', 'practice_results', 'lesson_unlocks', 'custom_texts', 'grade_defaults']) t;
select ok(has_function_privilege('authenticated', 'public.set_my_theme(text)', 'execute'), 'los usuarios pueden guardar su tema');

select * from finish();
rollback;
