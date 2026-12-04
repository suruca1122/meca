# Abrir bloques al grupo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El profesor abre bloques de lecciones a todo su grupo de una vez, también para los alumnos que se den de alta después.

**Architecture:** Tabla nueva `group_unlocks (group_id pk, up_to)` con RLS. El cliente calcula lo abierto de cada alumno como `max(grupo, propio)` y se lo pasa a `lessonProgress`, que no cambia. Un diálogo nuevo en el panel del grupo.

**Tech Stack:** React 19 + TypeScript, Supabase (Postgres RLS, pgTAP), Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-abrir-bloques-al-grupo-design.md`

## Global Constraints

- Toda la interfaz en español; textos exactos: botón «Abrir bloques al grupo»; título «Abrir bloques al grupo <código>» (código con `groupCode(level, number)`, p. ej. «Medio 1»); «Ahora el grupo tiene abierto hasta: <n> · <título>»; campo «Abrir hasta el bloque»; botones «Cancelar» y «Abrir»; con los 20 abiertos: «El grupo ya tiene abiertos todos los bloques.»
- La interfaz solo ofrece bloques posteriores al abierto del grupo (nunca cerrar).
- Sin grupo desbloqueado, el valor es 1.
- Migración aplicada también al proyecto alojado (`scripts/supabase-apply.mjs`) y web republicada al final.

## Review Focus

1. Alumno dado de alta después de abrir el bloque → lo ve abierto (lo cubre la tabla por grupo; prueba de integración con alumno nuevo).
2. Alumno con desbloqueo propio mayor que el del grupo → se queda con el suyo (prueba unitaria de `effectiveUnlock` y de la columna «Lección»).
3. Profesor de otro grupo intenta abrir o leer → rechazado (pgTAP).
4. Alumno intenta escribir el desbloqueo de su grupo → rechazado (pgTAP).
5. Grupo con los 20 abiertos → el diálogo no ofrece desplegable ni «Abrir» (prueba unitaria).

---

### Task 1: Tabla `group_unlocks` con permisos

**Files:**
- Create: `supabase/migrations/20261207000001_group_unlocks.sql`
- Create: `supabase/tests/database/09_group_unlocks.test.sql`
- Modify: `supabase/tests/database/05_practice.test.sql` y otros pgTAP que hacen `truncate ... public.groups ... cascade` solo si fallan (el `cascade` debería bastar).

**Interfaces:**
- Produces: tabla `public.group_unlocks (group_id uuid pk → groups on delete cascade, up_to int check 2..20, unlocked_by uuid default auth.uid() → profiles, updated_at timestamptz default now())`; disparador con `public.set_unlocked_by()`.

- [ ] **Step 1: Test pgTAP** `09_group_unlocks.test.sql` con el mismo montaje de `05_practice` (admin, profa con Grupo A, profb con Grupo B, alumno X en A). Aserciones:
  - profa `insert (group_id A, up_to 3)` lives_ok; `unlocked_by` = profa.
  - profa `upsert`/update a 5 lives_ok; profb insert en A → `42501`; profb `select` de A → 0 filas.
  - alumno X `select up_to` de A = 5; alumno X insert/update en A → `42501` / 0 filas cambiadas.
  - admin update en A lives_ok; `up_to 21` → `23514`; anon sin permiso (`42501`).
- [ ] **Step 2:** `npm run test:db` → FAIL (la tabla no existe).
- [ ] **Step 3: Migración.** Políticas: select `is_admin() or teaches_group(group_id) or in_group(group_id)`; insert y update (using y with check) `is_admin() or (my_role() = 'teacher' and teaches_group(group_id))`. Permisos explícitos como en `20261204000001_practice.sql`: `revoke all ... from anon, authenticated, service_role; grant select, insert, update to authenticated; grant select, insert, update, delete to service_role`.
- [ ] **Step 4:** `npx supabase db reset && npm run test:db` → PASS.
- [ ] **Step 5: Commit** «Tabla de bloques abiertos por grupo».

### Task 2: Datos y lo abierto de cada alumno

**Files:**
- Modify: `src/data/practice.ts`, `src/practice/progress.ts`, `src/student/context.ts`, `src/teacher/GroupOverview.tsx`
- Test: `tests/unit/progress.test.ts` (o el existente de progress), `tests/unit/GroupOverview.test.tsx`, `tests/integration/practice.test.ts`

**Interfaces:**
- Produces:
  - `getGroupUnlock(groupId: string, db?): Promise<number>` (1 si no hay fila)
  - `setGroupUnlock(groupId: string, upTo: number, db?): Promise<void>` (upsert `onConflict: 'group_id'`)
  - `effectiveUnlock(own: number, group: number): number` en `progress.ts` = `Math.max`
  - `OverviewData.groupUnlock: number`

- [ ] **Step 1: Tests.**
  - unit: `effectiveUnlock(1, 4) === 4`, `effectiveUnlock(7, 4) === 7`.
  - GroupOverview: con `unlocks: { oscar: 1 }` y `groupUnlock: 3`, Óscar (sin prácticas) muestra «3 / 20» en «Lección»; un alumno con propio 8 sigue con su lección.
  - integración: profesor `setGroupUnlock(g.id, 4)`; el alumno lee `getGroupUnlock(g.id) === 4`; un alumno creado después también lo lee 4 y `loadStudentContext(alumnoNuevo).unlockedUpTo === 4`.
- [ ] **Step 2:** ejecutar → FAIL.
- [ ] **Step 3: Implementar.** `loadStudentContext`: `unlockedUpTo = effectiveUnlock(propio, group ? await getGroupUnlock(group.id) : 1)` (en el mismo `Promise.all`). `loadOverview` carga `getGroupUnlock(group.id)`; la fila usa `effectiveUnlock(data.unlocks[s.id] ?? 1, data.groupUnlock)`.
- [ ] **Step 4:** `npm test` y `npm run test:integration` → PASS.
- [ ] **Step 5: Commit** «Lo abierto al grupo cuenta para cada alumno».

### Task 3: Diálogo «Abrir bloques al grupo»

**Files:**
- Create: `src/teacher/GroupUnlockDialog.tsx`; Test: `tests/unit/GroupUnlockDialog.test.tsx`
- Modify: `src/teacher/GroupOverview.tsx` (botón encima de la tabla, junto a la cabecera de la tabla; al terminar, recarga), `tests/unit/GroupOverview.test.tsx`

**Interfaces:**
- Consumes: `setGroupUnlock`, `OverviewData.groupUnlock`.
- Produces: `GroupUnlockDialog({ group: Group; current: number; setGroupUnlock?: (groupId, upTo) => Promise<void>; onClose; onDone })`.

- [ ] **Step 1: Tests.**
  - con `current=1`: título «Abrir bloques al grupo Medio 1», texto «Ahora el grupo tiene abierto hasta: 1 · Fila guía», el desplegable «Abrir hasta el bloque» tiene 19 opciones empezando por «2 · Fila guía completa»; elegir 4 y «Abrir» → `setGroupUnlock('g1', 4)` y `onDone`.
  - con `current=5`: la primera opción es «6 · …».
  - con `current=20`: «El grupo ya tiene abiertos todos los bloques.» y sin botón «Abrir».
  - error del servidor → mensaje en español (`toSpanishError`) y no llama a `onDone`.
  - GroupOverview: el botón «Abrir bloques al grupo» abre el diálogo.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implementar** siguiendo `UnlockDialog.tsx` (estado `busy`, `error`, `Dialog`).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** «Botón para abrir bloques a todo el grupo».

### Task 4: e2e, guía y publicación

**Files:**
- Modify: `tests/e2e/panel.spec.ts` (o nuevo caso en `practice.spec.ts`), `docs/instalacion.md` (sección 4 quater: un párrafo sobre «Abrir bloques al grupo»)

- [ ] **Step 1: e2e:** el profesor abre hasta el bloque 3 al grupo; el alumno entra en «Practicar» y ve la lección 3 abierta sin haber hecho la 1 ni la 2.
- [ ] **Step 2:** `npm run e2e -- --trace off`, `npm test`, `npm run test:db`, `npm run test:integration`, `npm run build` → todo PASS.
- [ ] **Step 3:** guía; commit «Prueba de extremo a extremo y guía de bloques al grupo».
- [ ] **Step 4:** aplicar la migración al proyecto alojado (`--dry-run` primero) y republicar la web con `./scripts/deploy-cloudflare.sh`; comprobar `modified_on`.
