# Competiciones del profesorado — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada docente crea y dirige competiciones solo con el alumnado de sus grupos, y solo ve las suyas.

**Architecture:** Mismas tablas y páginas. Una migración añade reglas de permisos para el papel docente basadas en
`competitions.created_by`; la función `competition-start` admite a quien creó la competición; las páginas de
Administración se reutilizan en `/profesor/competiciones` con un modo docente (sin campo «Centro»: la etiqueta es
el nombre del grupo).

**Tech Stack:** Supabase (Postgres RLS, pgTAP, Deno edge functions), React 19 + TS, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-22-competiciones-profesorado-design.md`

## Global Constraints
- Las reglas de Administración no cambian; el alumnado no nota nada.
- Docente = `my_role() = 'teacher'`; «sus grupos» = `teaches_group(group_id)`.
- Un docente no ve competiciones que no haya creado él/ella.
- Etiqueta de grupo en competiciones de docente: `centre_label` = nombre del grupo, recortado a 80 caracteres.
- Textos en español, lenguaje inclusivo (palabras neutras; nunca «@» ni «x»).
- Migración nueva `supabase/migrations/20261222000002_teacher_competitions.sql`; no se edita la de 2026-12-12.

## Review Focus
- Un docente que fuerza por API el `group_id` de un grupo ajeno, o inscribe a estudiante de otro grupo → rechazado.
- Un docente que intenta leer, renombrar, terminar o dar la salida a una competición de Administración → no la ve / 403.
- Un docente que intenta insertar una competición con `created_by` de otra persona → rechazado.
- Administración sigue creando competiciones entre centros con cualquier grupo y editando el centro.
- Estudiante quitado de inscritos tras crear la ronda: las reglas de participantes no deben romper «Repetir ronda».

---

### Task 1: Permisos en la base de datos

**Files:**
- Create: `supabase/migrations/20261222000002_teacher_competitions.sql`
- Create: `supabase/tests/database/16_teacher_competitions.test.sql`
- Modify: `supabase/tests/database/14_competitions.test.sql` (la aserción «un docente no crea competiciones» pasa a
  comprobar que no puede crear una a nombre de otra persona)

**Interfaces:**
- Produces: `public.owns_competition(cid uuid) returns boolean` (security definer, docente activo y `created_by = auth.uid()`).
  Políticas `*_teacher` en las cinco tablas.

- [ ] **Step 1: pgTAP** `16_teacher_competitions.test.sql` con dos docentes (A con Grupo A, B con Grupo B) y una
  competición de Administración. Aserciones: A crea competición (`created_by` = A); A no crea con `created_by` = B;
  A añade Grupo A; A no añade Grupo B (42501); A inscribe a estudiante de Grupo A; no inscribe a estudiante de Grupo B;
  A crea ronda y apunta participantes inscritos; no apunta a quien no está inscrito; A descalifica; A renombra y
  termina la suya; A ve 1 competición (no la de Administración); B ve 0; A no actualiza la de Administración (0 filas);
  Administración ve las 2.
- [ ] **Step 2:** `npx supabase test db` → FAIL en las nuevas.
- [ ] **Step 3:** migración: `owns_competition`; políticas para docente:
  `competitions` (all: `my_role()='teacher' and created_by = auth.uid()`), `competition_groups`
  (`owns_competition(competition_id) and teaches_group(group_id)`), `competition_members`
  (using `owns_competition`, check además estudiante matriculado en el curso activo en un grupo de esa competición),
  `competition_rounds` (`owns_competition`), `competition_entries` (select/delete/update por ronda propia; insert además
  inscrito en la competición). Grants y `revoke ... from public, anon` como en la migración de 2026-12-12.
- [ ] **Step 4:** `npx supabase db reset && npx supabase test db` → PASS todo.
- [ ] **Step 5: Commit.**

### Task 2: La salida la da también el docente propietario

**Files:**
- Modify: `supabase/functions/competition-start/index.ts`
- Test: `tests/integration/competitions.test.ts`

- [ ] **Step 1:** prueba de integración «un docente da la salida de su competición y no de la de Administración»:
  docente crea competición con su grupo, inscribe y crea ronda con 2 participantes → `start` 200; la misma llamada
  sobre una ronda de Administración → 403.
- [ ] **Step 2:** `npm run test:integration -- competitions` → FAIL (403 en la suya).
- [ ] **Step 3:** la función acepta `role === 'teacher'` solo si `competitions.created_by === caller.id` de la ronda.
- [ ] **Step 4:** integración → PASS.
- [ ] **Step 5: Commit.**

### Task 3: Páginas en modo docente

**Files:**
- Modify: `src/App.tsx` (rutas `/profesor/competiciones` y `/profesor/competiciones/:id`, papel `teacher`)
- Modify: `src/admin/CompetitionsPage.tsx`, `src/admin/CompetitionPage.tsx`, `src/data/competitions.ts`,
  `src/teacher/TeacherPage.tsx` (enlace «Competiciones» junto a «Mis textos»)
- Test: `tests/unit/CompetitionsPage.test.tsx`, `tests/unit/CompetitionPage.test.tsx`

**Interfaces:**
- `CompetitionsPage` y `CompetitionPage` reciben `teacherMode?: boolean` (por defecto false); la base de enlaces es
  `/profesor/competiciones` o `/admin/competiciones`, y el enlace de vuelta «← Mi zona» (`/profesor`) o «← Administración».
- `Competition.createdByName: string` (de `profiles` vía `created_by`); la lista de Administración lo muestra.

- [ ] **Step 1:** unitarias: en modo docente la lista enlaza a `/profesor/competiciones/<id>` y el texto habla de «tus
  grupos»; en la página no hay campo «Centro», el título es «Grupos», y al guardar se manda `centreLabel` = nombre del
  grupo; en Administración la lista muestra «creada por <nombre>».
- [ ] **Step 2:** `npm test -- Competition` → FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npm test`, `npx tsc -b`, `npm run lint` → PASS.
- [ ] **Step 5: Commit.**

### Task 4: Comprobación completa
- [ ] `npm test`, `npm run test:integration`, `npx supabase test db`, `npm run e2e -- --trace off competition`.
- [ ] Comprobación a mano en local: un docente crea una competición, solo ve sus grupos, da la salida y la pantalla
  muestra el grupo bajo cada nombre.
