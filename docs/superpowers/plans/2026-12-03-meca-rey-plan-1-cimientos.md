# Meca-Rey · Plan 1: Cimientos (cuentas, permisos, cursos y grupos) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar funcionando la base de Meca-Rey. El administrador entra y da de alta profesores. El profesor crea grupos numerados (Básica 1, Medio 2…) y da de alta alumnos con su clave. El alumno entra y ve su pantalla de inicio provisional. Todo protegido por papel en la base de datos.

**Architecture:**
- Aplicación de una sola página (React + TypeScript + Vite) que habla directamente con Supabase (PostgreSQL + Auth) usando la clave pública.
- La seguridad está en la base de datos: Row Level Security, más disparadores para la numeración de grupos, las evaluaciones por defecto y el registro de cambios.
- Las operaciones que necesitan la clave maestra (crear cuentas, restablecer claves, dar de baja) se hacen en Supabase Edge Functions. Comparten utilidades puras con la web.

**Tech Stack:**
- Node 22, TypeScript, React 19, React Router 8, Vite 8, Vitest 5 y Testing Library.
- `@supabase/supabase-js` 2, CLI `supabase` 3 (como dependencia de desarrollo), pgTAP (`supabase test db`) y Playwright, ya instalado en el sistema.

**Spec:** `docs/superpowers/specs/2026-12-03-meca-rey-design.md` (aprobado el 3/12/2026). Bocetos: `bocetos/Meca-Rey-bocetos.pdf`.

## Hoja de ruta (un plan por fase)

La spec abarca varios subsistemas. Se construye en 8 planes, cada uno con software que funciona por sí mismo, siguiendo el apartado 12 de la spec. Cada plan se escribe cuando el anterior está terminado, para partir del código real.

| Plan | Contenido | Apartados de la spec |
|---|---|---|
| **1 · Cimientos** (este) | Proyecto, cuentas con usuario y clave, papeles, permisos, cursos, grupos numerados, alumnos, temas y marca | 2, 3, 8 (base), 9 (datos mínimos), 10.2 |
| 2 · Práctica | Lecciones de serie, pantalla de escritura, medidas (PPM, errores, precisión), guardado de prácticas y textos propios | 4 |
| 3 · Nota y exámenes | Valores del centro y del grupo, cálculo de la nota, simulador, exámenes corregidos en el servidor, nota de la evaluación | 5 |
| 4 · Seguimiento | Panel del grupo, ficha del alumno, "En clase ahora" en vivo, exportar a Excel | 7, 10.3 |
| 5 · Motivación | XP, avatar, carrera, trofeos, objetivos y premios, celebraciones y ranking | 6 |
| 6 · Minijuegos | Lluvia de palabras, Contrarreloj, Defiende la base | 6 |
| 7 · Administración avanzada | Asumir grupos, archivar el curso, pasar alumnos de curso, borrado por orden, registro de cambios, "Exportar todo" | 2.1, 2.4, 9 |
| 8 · Acabado | Alto contraste, letra grande, fuente para dislexia y repaso de accesibilidad | 8 |

## Global Constraints

- Toda la interfaz va en español de España. Fechas `dd/mm/aaaa` en hora de Madrid. Decimales con coma.
- La marca "Meca-Rey" y "IES Rey Don García · Departamento de Administración" aparecen en la cabecera o el pie de todas las pantallas.
- Los niveles son fijos: `basica` → "FP Básica", `medio` → "Grado Medio", `superior` → "Grado Superior".
- Código de grupo = nombre corto del nivel + número: "Básica 1", "Medio 2", "Superior 3".
- Nadie se registra por su cuenta:
  - el administrador crea profesores;
  - el profesor (o el administrador) crea alumnos;
  - el primer administrador se crea al instalar.
- Se entra con **usuario y clave, sin correo**. En Auth se usa la dirección ficticia `<usuario>@usuarios.mecarey.invalid`, que el usuario nunca ve.
- **Datos personales mínimos:** nombre y apellidos, usuario y clave. No se guarda correo, teléfono ni nada más.
- La clave maestra (`service_role`) nunca llega al navegador. La web solo recibe `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- Nunca se borra nada automáticamente. En este plan no hay ninguna función de borrado: dar de baja desactiva la cuenta y no la borra.
- Un alumno pertenece a **un solo grupo por curso escolar**.
- Plan gratuito de Supabase con proyecto en Frankfurt (`eu-central-1`), y Cloudflare Pages. Sin servicios de pago.
- Temas: `claro`, `oscuro`, `neon` y `auto` (sigue al sistema). El de alto contraste llega en el plan 8. Los colores salen del objeto `THEMES` de los bocetos (`Admin.dc.html` del lienzo).
- Tipografías: Inter (interfaz), Space Grotesk (títulos) y una monoespaciada (texto que se escribe, desde el plan 2).

## Review Focus

1. **Usuarios con tildes, mayúsculas o espacios**, como "Lucía García" o " LGarcia ". La sugerencia y el alta normalizan a `lgarcia`, y entrar escribiendo "LGarcia" funciona. Pruebas en la tarea 2 y la tarea 6.
2. **Dos alumnos que se llaman igual.** La sugerencia de usuario añade un número (`lgarcia2`). Un usuario repetido devuelve "Ese usuario ya existe" y no un error genérico. Pruebas en la tarea 5.
3. **Profesor dado de baja que intenta entrar.** Ve "Esta cuenta está dada de baja. Habla con el administrador." Sus grupos y alumnos siguen visibles para el administrador. Pruebas en la tarea 5 y la tarea 6.
4. **Dos grupos del mismo nivel creados a la vez, o creados después de borrar uno.** Los números son únicos y no se reutilizan. Prueba en la tarea 3.
5. **El administrador cambia el profesor de un grupo.** El profesor anterior deja de verlo al instante y el nuevo ve los alumnos. Queda en el registro de cambios. Pruebas en la tarea 4.

---

## Estructura de archivos

```
package.json, vite.config.ts, tsconfig.json, index.html, .env.example, playwright.config.ts
src/
  main.tsx, App.tsx                 rutas y proveedores
  lib/format.ts                     niveles, código de grupo y fechas
  lib/supabase.ts                   cliente Supabase (clave pública)
  lib/errors.ts                     traducción de errores a mensajes en español
  auth/AuthProvider.tsx             sesión, perfil y papel
  auth/LoginPage.tsx
  auth/RequireRole.tsx              protección de rutas por papel
  theme/themes.ts                   paleta por tema (variables CSS)
  theme/ThemeProvider.tsx, ThemeSwitcher.tsx
  ui/AppShell.tsx                   cabecera y pie con la marca
  ui/Dialog.tsx, ui/PasswordReveal.tsx
  data/years.ts, data/groups.ts, data/people.ts   acceso a datos tipado
  admin/AdminPage.tsx, admin/TeachersTable.tsx, admin/AllGroupsTable.tsx, admin/CreateTeacherDialog.tsx, admin/ChangeTeacherDialog.tsx
  teacher/TeacherPage.tsx, teacher/MyGroupsNav.tsx, teacher/CreateGroupDialog.tsx, teacher/GroupHeader.tsx, teacher/StudentsTable.tsx, teacher/AddStudentDialog.tsx
  student/StudentHome.tsx
supabase/
  config.toml
  migrations/20261203000001_schema.sql
  migrations/20261203000002_rls.sql
  functions/_shared/accounts.ts     utilidades puras compartidas con la web (sin APIs de Deno)
  functions/_shared/auth.ts         cliente con service_role y comprobación de quién llama
  functions/create-user/index.ts, functions/reset-password/index.ts, functions/set-active/index.ts
  tests/database/01_groups.test.sql, 02_rls.test.sql
scripts/create-admin.ts             alta del primer administrador al instalar
tests/unit/…, tests/integration/…, tests/e2e/smoke.spec.ts
docs/instalacion.md
```

---

### Task 1: Proyecto base y utilidades de formato

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.gitignore`, `.env.example`, `src/main.tsx`, `src/lib/format.ts`
- Test: `tests/unit/format.test.ts`

**Interfaces:**
- Produces:
  - `type Level = 'basica' | 'medio' | 'superior'`
  - `LEVELS: Level[]` (en ese orden)
  - `levelName(l: Level): string`
  - `levelShort(l: Level): string` ('Básica' | 'Medio' | 'Superior')
  - `groupCode(l: Level, n: number): string`
  - `formatDate(iso: string): string`
  - Alias de Vite y TS: `@shared` → `supabase/functions/_shared`

- [ ] **Step 1: Crea el proyecto.**
  - Con `npm create vite@latest . -- --template react-ts`.
  - Añade `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `react-router`, `@supabase/supabase-js` y `supabase` (dev).
  - Scripts:
    - `dev`, `build`, `test` (`vitest run tests/unit`);
    - `test:db` (`supabase test db`);
    - `test:integration` (`vitest run tests/integration`);
    - `e2e` (`playwright test --trace off`).
  - `.env.example`:
    ```
    VITE_SUPABASE_URL=
    VITE_SUPABASE_ANON_KEY=
    ```
  - `.gitignore` incluye `.env*` salvo `.env.example`.
- [ ] **Step 2: Escribe la prueba que falla.**

```ts
import { levelName, levelShort, groupCode, formatDate, LEVELS } from '../../src/lib/format';
test('niveles y códigos de grupo', () => {
  expect(LEVELS).toEqual(['basica', 'medio', 'superior']);
  expect(levelName('basica')).toBe('FP Básica');
  expect(levelName('superior')).toBe('Grado Superior');
  expect(levelShort('medio')).toBe('Medio');
  expect(groupCode('medio', 2)).toBe('Medio 2');
  expect(groupCode('basica', 1)).toBe('Básica 1');
});
test('fecha en formato español y hora de Madrid', () => {
  expect(formatDate('2026-09-15T08:00:00Z')).toBe('15/09/2026');
  expect(formatDate('2026-10-05T23:30:00Z')).toBe('06/10/2026'); // ya es día 6 en Madrid
});
```

- [ ] **Step 3: Ejecútala.** `npm test` → falla con «Cannot find module».
- [ ] **Step 4: Implementa `src/lib/format.ts`.** `formatDate` usa `Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric' })`.
- [ ] **Step 5: Ejecútala.** `npm test` → PASS. `npm run build` → sin errores.
- [ ] **Step 6: Haz commit.** `git add -A && git commit -m "Proyecto base y utilidades de formato"`

### Task 2: Utilidades de cuentas compartidas

**Files:**
- Create: `supabase/functions/_shared/accounts.ts`
- Test: `tests/unit/accounts.test.ts`

**Interfaces:**
- Produces:
  - `normalizeUsername(raw: string): string`. Recorta, pasa a minúsculas y quita las tildes (ñ → n). No valida.
  - `isValidUsername(u: string): boolean`. Regla: `/^[a-z0-9._-]{3,30}$/`.
  - `suggestUsername(fullName: string, taken: Set<string>): string`
  - `usernameToEmail(u: string): string`
  - `generatePassword(length = 8): string`
  - `USERNAME_RULE_TEXT = 'Entre 3 y 30 caracteres: letras sin tilde, números, punto, guion o guion bajo.'`
  - `type Role = 'admin' | 'teacher' | 'student'`. La web y las funciones lo importan desde aquí.
  - El archivo no importa nada (debe funcionar en Deno y en Vite).

- [ ] **Step 1: Escribe la prueba que falla.**

```ts
import { normalizeUsername, isValidUsername, suggestUsername, usernameToEmail, generatePassword } from '@shared/accounts';
test('normaliza usuarios', () => {
  expect(normalizeUsername('  LGarcía ')).toBe('lgarcia');
  expect(normalizeUsername('Muñoz')).toBe('munoz');
  expect(isValidUsername('lgarcia')).toBe(true);
  expect(isValidUsername('l garcia')).toBe(false);
  expect(isValidUsername('lg')).toBe(false);
});
test('sugiere inicial + primer apellido y evita repetidos', () => {
  expect(suggestUsername('Lucía García Pérez', new Set())).toBe('lgarcia');
  expect(suggestUsername('Lucía García', new Set(['lgarcia']))).toBe('lgarcia2');
  expect(suggestUsername('Lucía García', new Set(['lgarcia', 'lgarcia2']))).toBe('lgarcia3');
  expect(suggestUsername('Íñigo', new Set())).toBe('inigo');
});
test('correo ficticio y clave', () => {
  expect(usernameToEmail('lgarcia')).toBe('lgarcia@usuarios.mecarey.invalid');
  const p = generatePassword();
  expect(p).toMatch(/^[abcdefghjkmnpqrstuvwxyz23456789]{8}$/);
  expect(generatePassword()).not.toBe(p);
});
```

- [ ] **Step 2: Ejecútala.** `npm test` → falla.
- [ ] **Step 3: Implementa.**
  - `suggestUsername` usa la primera letra del primer nombre más la primera palabra siguiente (el primer apellido), ambas normalizadas. Con una sola palabra, usa esa palabra. Si está cogido, añade 2, 3…
  - `generatePassword` usa `crypto.getRandomValues` con el alfabeto sin caracteres ambiguos `abcdefghjkmnpqrstuvwxyz23456789`.
- [ ] **Step 4: Ejecútala.** `npm test` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -am "Utilidades de cuentas compartidas"` (añade antes los archivos nuevos).

### Task 3: Esquema: cursos, grupos numerados, evaluaciones y matrícula

**Files:**
- Create: `supabase/config.toml` (con `npx supabase init`), `supabase/migrations/20261203000001_schema.sql`
- Test: `supabase/tests/database/01_groups.test.sql`

**Interfaces:**
- Produces (tablas en `public`):
  - `level_t` enum (`basica`, `medio`, `superior`) y `role_t` enum (`admin`, `teacher`, `student`).
  - `profiles(id uuid pk → auth.users on delete restrict, role role_t, username text unique, full_name text, theme text default 'auto' check in ('auto','claro','oscuro','neon'), active bool default true, created_at timestamptz default now())`.
  - `school_years(id uuid pk, name text unique, status text check in ('active','archived') default 'active', created_at)`. Índice único parcial: como mucho un curso `active`.
  - `group_counters(school_year_id, level, last_number int)`, con pk `(school_year_id, level)`.
  - `groups(id uuid pk, school_year_id → school_years, level level_t, number int, name text check (length between 1 and 80), teacher_id → profiles, created_at timestamptz default now(), unique (school_year_id, level, number))`.
  - `evaluations(id uuid pk, group_id → groups on delete cascade, ordinal int, name text, starts_on date null, ends_on date null, unique(group_id, ordinal))`.
  - `enrollments(student_id → profiles, group_id → groups, school_year_id → school_years, created_at)`, con pk `(student_id, school_year_id)`.
  - `audit_log(id bigserial, actor_id uuid, action text, entity text, entity_id uuid, details jsonb, created_at)`.
  - Disparadores: `assign_group_number` (antes de insertar en groups), `create_default_evaluations` (después de insertar en groups) y `set_enrollment_year` (antes de insertar o actualizar en enrollments; copia el `school_year_id` del grupo).

- [ ] **Step 1: Escribe la prueba pgTAP que falla.**
  - Crea con SQL directo dos usuarios en `auth.users` y sus `profiles` (un profesor y un alumno) y el curso `2026-27`.
  - Comprueba:
    - el primer grupo `medio` recibe `number = 1` y el segundo `number = 2`;
    - un grupo `basica` recibe `1`;
    - tras borrar el grupo `medio` 2 (como superusuario), el siguiente `medio` recibe `3`;
    - cada grupo nuevo tiene 3 evaluaciones, con `ordinal` 1, 2 y 3 y nombres "1ª evaluación", "2ª evaluación" y "3ª evaluación";
    - `created_at` no es nulo;
    - matricular al mismo alumno en dos grupos del mismo curso falla con `unique_violation` (`throws_ok(..., '23505')`);
    - crear un segundo curso `active` falla.
- [ ] **Step 2: Ejecútala.** Pasos:
  1. Arranca Docker si no está en marcha (`dockerd &`).
  2. `npx supabase start`.
  3. `npm run test:db` → falla, porque las tablas no existen.
- [ ] **Step 3: Escribe la migración.** La numeración debe ser atómica y no reutilizar números. Usa exactamente:

```sql
create function assign_group_number() returns trigger language plpgsql as $$
begin
  insert into group_counters as c (school_year_id, level, last_number)
  values (new.school_year_id, new.level, 1)
  on conflict (school_year_id, level) do update set last_number = c.last_number + 1
  returning last_number into new.number;
  return new;
end $$;
```

- [ ] **Step 4: Ejecútala.** `npx supabase db reset && npm run test:db` → PASS.
- [ ] **Step 5: Haz commit.** `git add supabase && git commit -m "Esquema de cursos, grupos numerados, evaluaciones y matrícula"`

### Task 4: Permisos (RLS) y registro de cambios

**Files:**
- Create: `supabase/migrations/20261203000002_rls.sql`
- Test: `supabase/tests/database/02_rls.test.sql`

**Interfaces:**
- Consumes: las tablas de la tarea 3.
- Produces:
  - Funciones `security definer stable`:
    - `my_role() returns role_t`;
    - `is_admin() returns bool` (exige además que la cuenta esté `active`);
    - `teaches_group(gid uuid) returns bool`;
    - `in_group(gid uuid) returns bool` (el alumno está matriculado).
  - RPC `set_my_theme(theme text) returns void`.
  - Disparador `guard_group_teacher` (antes de actualizar en groups).
  - Acciones de `audit_log`: `'group.teacher_changed'` con `details = {from, to}`.
  - Políticas:

| Tabla | select | insert | update | delete |
|---|---|---|---|---|
| profiles | uno mismo; admin; profesor → alumnos de sus grupos; alumno → profesor de su grupo | — (lo hace la Edge Function) | admin | — |
| school_years | cualquier usuario con sesión | admin | admin | — |
| groups | admin; `teacher_id = auth.uid()`; alumno matriculado | admin; profesor con `teacher_id = auth.uid()` y curso `active` | admin; profesor dueño | admin |
| evaluations | quien ve el grupo | — (disparador) | admin; profesor dueño | — |
| enrollments | admin; profesor del grupo; el propio alumno | — (lo hace la Edge Function) | admin | admin |
| audit_log | admin | — (solo disparadores `security definer`) | — | — |

- [ ] **Step 1: Escribe la prueba pgTAP que falla.**
  - Crea admin, profesores A y B, alumno X (en un grupo de A) y alumno Y (en un grupo de B).
  - Cambia de papel con `set local role authenticated; set local request.jwt.claims = '{"sub":"<id>","role":"authenticated"}'`.
  - Comprueba:
    - A ve 1 grupo y B ve 1 grupo; A no ve el grupo de B (`is_empty`);
    - A ve el perfil de X pero no el de Y;
    - X ve su grupo, su perfil y el nombre de A, pero no el grupo de B;
    - X no puede insertar grupos (`throws_ok`, `42501`);
    - A no puede crear un grupo con `teacher_id = B`;
    - A no puede cambiar `teacher_id` de su grupo (`throws_ok`, mensaje "Solo el administrador puede cambiar el profesor de un grupo");
    - el admin cambia el profesor del grupo de A a B: después A ya no lo ve, B ve el grupo y a X, y existe una fila en `audit_log` con `action = 'group.teacher_changed'`;
    - con un admin con `active = false`, `is_admin()` devuelve falso;
    - `set_my_theme('neon')` cambia solo el tema propio, y `set_my_theme('rosa')` falla.
- [ ] **Step 2: Ejecútala.** `npm run test:db` → falla.
- [ ] **Step 3: Escribe la migración.**
  - Activa RLS en todas las tablas de la tarea 3.
  - `guard_group_teacher` lanza `raise exception 'Solo el administrador puede cambiar el profesor de un grupo'` cuando cambia `teacher_id` y `not is_admin()`. Si no, inserta la fila de auditoría.
  - Revoca `insert/update/delete` de `group_counters` y `audit_log` para `authenticated` y `anon`.
- [ ] **Step 4: Ejecútala.** `npx supabase db reset && npm run test:db` → PASS (tareas 3 y 4).
- [ ] **Step 5: Haz commit.** `git commit -m "Permisos por papel y registro de cambios"` (con los archivos nuevos añadidos).

### Task 5: Funciones del servidor para cuentas y alta del primer administrador

**Files:**
- Create: `supabase/functions/_shared/auth.ts`, `supabase/functions/create-user/index.ts`, `supabase/functions/reset-password/index.ts`, `supabase/functions/set-active/index.ts`, `scripts/create-admin.ts`
- Test: `tests/integration/accounts.test.ts`, `tests/integration/helpers.ts`

**Interfaces:**
- Consumes: `normalizeUsername`, `isValidUsername`, `usernameToEmail`, `generatePassword` y `USERNAME_RULE_TEXT` (tarea 2); las tablas (tarea 3).
- Produces (HTTP POST con `Authorization: Bearer <jwt de quien llama>`, cuerpo JSON y respuesta JSON):
  - `create-user`: `{ role: 'teacher'|'student', fullName: string, username: string, password?: string, groupId?: string }` → `200 { userId, username, password }`.
    - Si falta `password`, se genera una.
    - Para profesores, la clave dada debe tener 8 caracteres o más.
    - El alumno exige `groupId` y se matricula en ese grupo.
  - `reset-password`: `{ userId }` → `200 { password }`.
  - `set-active`: `{ userId, active: boolean }` → `200 { active }`. Usa `auth.admin.updateUserById(id, { ban_duration: active ? 'none' : '876000h' })` y actualiza `profiles.active`.
  - Errores: `{ error: string }` con estos mensajes exactos:
    - 400: `USERNAME_RULE_TEXT`.
    - 400: "La clave debe tener al menos 8 caracteres".
    - 403: "No tienes permiso para hacer esto".
    - 409: "Ese usuario ya existe".
    - 409: "Este alumno ya está en un grupo este curso".
  - Permisos:
    - crear o reactivar profesores, y cambiar la clave de un profesor: solo admin;
    - crear alumnos y restablecer su clave: admin, o el profesor que da clase en `groupId` o en el grupo del alumno en el curso activo;
    - `set-active` sobre alumnos: admin o su profesor.
    - Quien llama debe tener `active = true`.
  - `_shared/auth.ts`: `serviceClient()` y `getCaller(req): Promise<{ id: string; role: Role; active: boolean } | null>`.
  - `scripts/create-admin.ts`: `npx tsx scripts/create-admin.ts <usuario> "<Nombre Apellidos>"`. Lee `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` del entorno, crea el administrador e imprime la clave generada.
  - `tests/integration/helpers.ts`:
    - `adminClient()` (service_role, solo para preparar pruebas);
    - `signIn(username, password): Promise<SupabaseClient>`;
    - `callFn(client, name, body): Promise<{ status: number; body: any }>`;
    - `seedAdmin(): Promise<{ username, password }>`.

- [ ] **Step 1: Escribe las pruebas de integración que fallan** contra la pila local. La URL y las claves salen de `npx supabase status -o env`. Casos:
  - un admin crea al profesor "Carmen Navarro" con usuario " CNavarro ": devuelve `username: 'cnavarro'` y una clave de 8 caracteres, y `signIn('cnavarro', clave)` funciona;
  - el profesor intenta crear otro profesor → 403;
  - el profesor crea un grupo (insert directo con su cliente) y da de alta a "Lucía García" en él → 200, y la matrícula existe;
  - repetir el usuario `lgarcia` → 409 "Ese usuario ya existe";
  - el profesor B intenta crear un alumno en el grupo de A → 403;
  - matricular el mismo alumno otra vez en el mismo curso → 409;
  - `reset-password` del alumno por su profesor → la nueva clave funciona y la antigua falla;
  - `set-active false` sobre el profesor por el admin → `signIn` falla con un error cuyo mensaje contiene "banned";
  - el admin sigue viendo los grupos de ese profesor;
  - `set-active true` → vuelve a entrar.
- [ ] **Step 2: Ejecútalas.** `npx supabase functions serve` en segundo plano y después `npm run test:integration` → falla (404 en las funciones).
- [ ] **Step 3: Implementa las tres funciones y `create-admin.ts`.**
  - Las funciones son Deno; importan `npm:@supabase/supabase-js@2` y `../_shared/accounts.ts`.
  - El alta de usuario crea el usuario en Auth con `email_confirm: true`, inserta `profiles` y, si es alumno, `enrollments`.
  - Si falla un paso posterior, borra el usuario de Auth recién creado. Esa reversión es la única excepción a "no borrar" y solo afecta a una cuenta que no llegó a existir.
- [ ] **Step 4: Ejecútalas.** `npm run test:integration` → PASS.
- [ ] **Step 5: Haz commit.** `git add -A && git commit -m "Funciones de cuentas y alta del primer administrador"`

### Task 6: Sesión, entrada, rutas por papel, temas y marca

**Files:**
- Create: `src/lib/supabase.ts`, `src/lib/errors.ts`, `src/auth/AuthProvider.tsx`, `src/auth/LoginPage.tsx`, `src/auth/RequireRole.tsx`, `src/theme/themes.ts`, `src/theme/ThemeProvider.tsx`, `src/theme/ThemeSwitcher.tsx`, `src/ui/AppShell.tsx`, `src/App.tsx`
- Test: `tests/unit/errors.test.ts`, `tests/unit/LoginPage.test.tsx`, `tests/unit/RequireRole.test.tsx`

**Interfaces:**
- Consumes: `normalizeUsername` y `usernameToEmail` (tarea 2), y `set_my_theme` (tarea 4).
- Produces:
  - `supabase` (cliente único).
  - `toSpanishError(e: unknown): string`.
  - `useAuth(): { session, profile: Profile | null, loading: boolean, signIn(username, password): Promise<void>, signOut(): Promise<void> }`, con `type Profile = { id; role: 'admin'|'teacher'|'student'; username; fullName; theme: ThemeId; active }`.
  - `<RequireRole roles={Role[]}>`.
  - `type ThemeId = 'auto'|'claro'|'oscuro'|'neon'`, `THEMES: Record<'claro'|'oscuro'|'neon', Palette>` y `useTheme(): { theme, setTheme }`.
  - `<AppShell title subtitle?>`.
  - Rutas:
    - `/entrar`;
    - `/admin` (admin);
    - `/profesor` (teacher y admin);
    - `/alumno` (student);
    - `/` redirige según el papel.

- [ ] **Step 1: Escribe las pruebas que fallan.**

```ts
// errors.test.ts
expect(toSpanishError({ message: 'Invalid login credentials' })).toBe('Usuario o clave incorrectos');
expect(toSpanishError({ message: 'User is banned' })).toBe('Esta cuenta está dada de baja. Habla con el administrador.');
expect(toSpanishError({ message: 'Failed to fetch' })).toBe('No hay conexión con el servidor. Inténtalo de nuevo.');
expect(toSpanishError({ message: 'cualquier otra cosa' })).toBe('Ha ocurrido un error. Inténtalo de nuevo.');
```

  - `LoginPage.test.tsx` (con `signIn` simulado):
    - escribe " LGarcia " y "clave": se llama a `signIn` con `'LGarcia'` tal cual, y la normalización se hace dentro de `signIn`;
    - si `signIn` rechaza con "Invalid login credentials", aparece el texto "Usuario o clave incorrectos" en un `role="alert"`;
    - se ven "Meca-Rey" y "IES Rey Don García · Departamento de Administración".
  - `RequireRole.test.tsx`: con un perfil `student`, entrar en una ruta `roles={['admin']}` redirige a `/alumno`. Sin sesión, redirige a `/entrar`.
- [ ] **Step 2: Ejecútalas.** `npm test` → falla.
- [ ] **Step 3: Implementa.**
  - `signIn` hace `supabase.auth.signInWithPassword({ email: usernameToEmail(normalizeUsername(u)), password })` y después lee `profiles` del usuario.
  - `ThemeProvider` aplica la paleta como variables CSS en `:root` (`--bg`, `--surface`, `--text`, `--muted`, `--border`, `--accent`, `--on-accent`, `--ok`, `--warn`, `--err`…). `auto` usa `matchMedia('(prefers-color-scheme: dark)')`.
  - El tema se guarda con `set_my_theme` y, antes de entrar, en `localStorage`.
  - `AppShell` muestra el logotipo provisional (una "M" en un cuadrado de color), "Meca-Rey", el subtítulo de la marca, el selector de tema y el botón "Salir".
- [ ] **Step 4: Ejecútalas.** `npm test` → PASS.
- [ ] **Step 5: Haz commit.** `git add -A && git commit -m "Entrada con usuario y clave, rutas por papel y temas"`

### Task 7: Panel del administrador: profesores, curso y todos los grupos

**Files:**
- Create: `src/data/years.ts`, `src/data/groups.ts`, `src/data/people.ts`, `src/ui/Dialog.tsx`, `src/ui/PasswordReveal.tsx`, `src/admin/AdminPage.tsx`, `src/admin/TeachersTable.tsx`, `src/admin/AllGroupsTable.tsx`, `src/admin/CreateTeacherDialog.tsx`, `src/admin/ChangeTeacherDialog.tsx`
- Test: `tests/unit/AllGroupsTable.test.tsx`, `tests/unit/PasswordReveal.test.tsx`, `tests/integration/data.test.ts`

**Interfaces:**
- Consumes: `groupCode`, `levelName` y `formatDate` (tarea 1); las funciones de la tarea 5.
- Produces:
  - `type Group = { id; schoolYearId; level: Level; number: number; name: string; teacherId: string; teacherName: string; createdAt: string; studentCount: number }`.
  - `getActiveYear(): Promise<{ id; name } | null>` y `createYear(name: string)`.
  - `listGroups(opts: { teacherId?: string }): Promise<Group[]>`, ordenados por nivel (`LEVELS`) y número.
  - `createGroup({ level, name, teacherId }): Promise<Group>` y `changeGroupTeacher(groupId, teacherId): Promise<void>`.
  - `type Person = { id; username; fullName; active: boolean }`.
  - `listTeachers(): Promise<(Person & { groups: Group[] })[]>` y `listStudents(groupId): Promise<Person[]>`.
  - `createAccount(input): Promise<{ userId; username; password }>`, `resetPassword(userId): Promise<string>` y `setActive(userId, active)`. Las tres invocan las funciones con `supabase.functions.invoke` y lanzan `Error(body.error)`.
  - `<PasswordReveal username password />` muestra usuario y clave con "Copiar" e "Imprimir ficha", y el aviso "Apúntala ahora: no se volverá a mostrar."

- [ ] **Step 1: Escribe las pruebas que fallan.**
  - `AllGroupsTable.test.tsx`: con dos grupos (Medio 1 de Carmen Navarro creado el `2026-09-15T08:00:00Z` con 24 alumnos, y Básica 1), muestra:
    - las columnas "Grupo", "Nombre", "Profesor", "Alumnos" y "Fecha de creación";
    - "Básica 1" antes que "Medio 1";
    - "15/09/2026" y "24".
    Pulsar "Cambiar profesor" en Medio 1 llama a `onChangeTeacher` con el id del grupo.
  - `PasswordReveal.test.tsx`: muestra el usuario, la clave y el aviso. "Copiar" llama a `navigator.clipboard.writeText` con `Usuario: lgarcia\nClave: abcd2345`.
  - `data.test.ts` (integración):
    - `createGroup` como profesor devuelve `number` 1 y luego 2 para `medio`;
    - `listGroups()` como admin devuelve los grupos con `teacherName` y `studentCount` correctos;
    - `listGroups({ teacherId })` como profesor solo devuelve los suyos.
- [ ] **Step 2: Ejecútalas.** `npm test && npm run test:integration` → falla.
- [ ] **Step 3: Implementa la página `/admin` siguiendo el boceto 6.**
  - **Tarjetas:** profesores, grupos (con el desglose "2 Básica · 2 Medio · 3 Superior") y alumnos.
  - **Tabla "Profesores":**
    - nombre y usuario;
    - etiquetas de sus grupos con el código, coloreadas por nivel;
    - número de alumnos y estado ("Activo" / "De baja").
  - **Panel del profesor seleccionado:**
    - sus grupos, cada uno con su código, nombre, alumnos y "Creado el dd/mm/aaaa";
    - "Ver su panel completo" → `/profesor?como=<id>`;
    - "Restablecer clave", que muestra `PasswordReveal`;
    - "Dar de baja" / "Reactivar", con confirmación.
  - **"+ Dar de alta profesor":**
    - pide nombre y usuario, con el usuario sugerido por `suggestUsername`;
    - la clave es opcional (si no se da, se genera);
    - muestra `PasswordReveal`.
  - **Tabla "Todos los grupos · curso <nombre>":**
    - el texto "El número se asigna solo al crear el grupo, por orden dentro de cada nivel, y no cambia aunque cambie el profesor.";
    - "Cambiar profesor" abre un selector de profesores activos (incluido el propio admin, para asumir el grupo) y confirma con "El grupo pasará entero a <nombre>. <anterior> dejará de verlo.".
  - **Sin curso activo:** en lugar de lo anterior, una tarjeta "Crea el curso escolar para empezar" con el campo prellenado "2026-27".
- [ ] **Step 4: Ejecútalas.** `npm test && npm run test:integration` → PASS.
- [ ] **Step 5: Haz commit.** `git add -A && git commit -m "Panel del administrador: profesores, curso y grupos"`

### Task 8: Panel del profesor: mis grupos, crear grupo y alumnos

**Files:**
- Create: `src/teacher/TeacherPage.tsx`, `src/teacher/MyGroupsNav.tsx`, `src/teacher/CreateGroupDialog.tsx`, `src/teacher/GroupHeader.tsx`, `src/teacher/StudentsTable.tsx`, `src/teacher/AddStudentDialog.tsx`
- Test: `tests/unit/GroupHeader.test.tsx`, `tests/unit/MyGroupsNav.test.tsx`, `tests/unit/AddStudentDialog.test.tsx`

**Interfaces:**
- Consumes: el módulo `data/*` (tarea 7), `suggestUsername` (tarea 2) y `PasswordReveal` (tarea 7).
- Produces:
  - Ruta `/profesor/:groupId?`.
  - Con `?como=<teacherId>`, solo si quien mira es admin, muestra el panel de ese profesor con la banda "Estás viendo el panel de <nombre> como administrador".

- [ ] **Step 1: Escribe las pruebas que fallan.**
  - `GroupHeader`: con Medio 1, "1º GM Gestión Administrativa", Carmen Navarro, `2026-09-15` y 24 alumnos, muestra:
    - "Grupo Medio 1 · Grado Medio · Profesor/a: Carmen Navarro · creado el 15/09/2026";
    - un `h1` "1º GM Gestión Administrativa";
    - "24 alumnos".
  - `MyGroupsNav`: cada grupo muestra el código en negrita, el nombre y "Creado el dd/mm/aaaa". El grupo activo tiene `aria-current="page"`. Hay un enlace "+ Crear grupo".
  - `AddStudentDialog`:
    - al escribir "Lucía García" con `taken = {'lgarcia'}`, el campo de usuario se rellena con "lgarcia2" (el profesor puede editarlo);
    - al enviar, se llama a `createAccount({ role: 'student', fullName: 'Lucía García', username: 'lgarcia2', groupId })`;
    - después se ve `PasswordReveal`;
    - un 409 muestra "Ese usuario ya existe" en un `role="alert"`, y el diálogo sigue abierto.
- [ ] **Step 2: Ejecútalas.** `npm test` → falla.
- [ ] **Step 3: Implementa la página siguiendo el boceto 3, solo con la parte de este plan.**
  - **Barra lateral "Mis grupos":** `MyGroupsNav` y "+ Crear grupo".
  - **Crear grupo:** pide el nivel (tres botones, "FP Básica / Grado Medio / Grado Superior") y un nombre libre de 1 a 80 caracteres. Al crearlo se navega al grupo y se muestra el código asignado ("Se ha creado el grupo Medio 2").
  - **Contenido del grupo:**
    - `GroupHeader`;
    - "+ Añadir alumno";
    - `StudentsTable` con nombre, usuario y estado, más "Restablecer clave" y "Dar de baja" / "Reactivar" por fila.
  - **Sin grupos:** mensaje "Todavía no tienes grupos. Crea el primero para dar de alta a tus alumnos."
  - **Lo que llega en planes posteriores:** las entradas de menú de práctica, nota, exámenes, seguimiento y "En clase ahora" no se muestran hasta su plan (YAGNI).
- [ ] **Step 4: Ejecútalas.** `npm test` → PASS.
- [ ] **Step 5: Haz commit.** `git add -A && git commit -m "Panel del profesor: grupos y alumnos"`

### Task 9: Inicio provisional del alumno, prueba de extremo a extremo e instalación

**Files:**
- Create: `src/student/StudentHome.tsx`, `playwright.config.ts`, `tests/e2e/smoke.spec.ts`, `docs/instalacion.md`, `public/_redirects`
- Modify: `docs/superpowers/specs/2026-12-03-meca-rey-design.md:4` (estado → "Aprobado el 3/12/2026")

**Interfaces:**
- Consumes: todo lo anterior.
- Produces: `StudentHome` muestra:
  - "Hola, <nombre>";
  - "Grupo <código> · <nombre del grupo> · Profesor/a: <nombre>";
  - el selector de tema;
  - el aviso "Las lecciones llegan muy pronto."

- [ ] **Step 1: Escribe la prueba de extremo a extremo que falla.** `tests/e2e/smoke.spec.ts`, contra `npm run dev` y la pila local, preparada con `seedAdmin()`:
  1. El admin entra y crea el curso 2026-27.
  2. Da de alta a "Carmen Navarro" y lee la clave de `PasswordReveal`.
  3. Sale. Carmen entra como "CNavarro" y crea el grupo "1º GM Gestión Administrativa" en Grado Medio.
  4. Ve "Grupo Medio 1" y "creado el <fecha de hoy>".
  5. Añade a "Lucía García" y lee la clave.
  6. Sale. Lucía entra y ve "Hola, Lucía García" y "Grupo Medio 1".
  7. Lucía va a `/admin` y acaba en `/alumno`.
  8. Lucía elige el tema "Oscuro", recarga y el tema sigue siendo oscuro.
- [ ] **Step 2: Ejecútala.** `npm run e2e` → falla (no existe `StudentHome`).
- [ ] **Step 3: Implementa `StudentHome`.**
  - Añade `public/_redirects` con `/* /index.html 200` (rutas de una sola página en Cloudflare Pages).
  - Escribe `docs/instalacion.md` para una persona sin conocimientos de informática, paso a paso:
    1. crear el proyecto de Supabase en Frankfurt;
    2. aplicar las migraciones (`npx supabase link`, `npx supabase db push`);
    3. desplegar las funciones (`npx supabase functions deploy`);
    4. crear el primer administrador con `scripts/create-admin.ts`;
    5. crear el proyecto en Cloudflare Pages conectado al repositorio (comando `npm run build`, carpeta `dist`, variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`);
    6. reactivar el proyecto si Supabase lo pausa tras 7 días sin uso.
  - Cambia el estado de la spec a aprobado.
- [ ] **Step 4: Verifica todo.**
  - `npm test && npm run test:db && npm run test:integration && npm run e2e && npm run build` → todo PASS y la compilación sin errores.
- [ ] **Step 5: Haz commit.** `git add -A && git commit -m "Inicio del alumno, prueba completa e instrucciones de instalación"`

---

## Qué NO incluye este plan (llega después)

- Lecciones y escritura (plan 2).
- Nota y exámenes (plan 3).
- Seguimiento y vivo (plan 4).
- Motivación (plan 5).
- Minijuegos (plan 6).
- Archivar curso, pasar alumnos de curso, borrar y consultar el registro de cambios desde la web (plan 7). El registro ya se rellena desde este plan.
- Alto contraste y opciones de accesibilidad (plan 8).
