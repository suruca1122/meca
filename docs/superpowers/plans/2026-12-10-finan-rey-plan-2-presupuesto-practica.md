# Finan-Rey · Plan 2: presupuesto de tesorería y pantalla de práctica — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El alumnado de un grupo OAGT practica el presupuesto de tesorería en tres niveles (paso a paso, guiado, como en el examen), con corrección con arrastre, explicación del error y «Ver cómo se calcula»; el profesorado abre ejercicios y ajusta su grupo, y la Administración fija los valores del centro por módulo.

**Architecture:** Los generadores viven en el motor compartido (`supabase/functions/_shared/finan/`), sin dependencias, para que el servidor pueda regenerar cualquier ejercicio a partir de su semilla en el plan 4. Un ejercicio es una hoja de casillas del plan 1 más su presentación (enunciado, tablas) y su ayuda (pista, cálculo con los números del alumno, fallos típicos). La web pinta cualquier ejercicio con una sola pantalla de práctica. Los ajustes son un JSON validado en TypeScript, copiado de los valores del módulo al crear el grupo.

**Tech Stack:** React 19, TypeScript, Vite, Vitest + Testing Library, Supabase (Postgres, RLS, pgTAP), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-finan-rey-design.md` (apartados 2, 3.1, 3.6, 3.7, 4, 4.1, 5, 9). Plan anterior: `docs/superpowers/plans/2026-12-10-finan-rey-plan-1-repo-motor.md` (motor: `money.ts`, `rng.ts`, `dates.ts`, `sheet.ts`).

**Hoja de ruta:** este es el plan 2 de 9 (ver plan 1). Fuera de este plan, y por eso ocultas en la navegación pero sin borrar: lecciones de mecanografía, textos propios, juegos, exámenes, nota, objetivos, avatar, trofeos y «En clase ahora». Cada plan posterior las sustituye o las borra. La calculadora en pantalla llega en el plan 3, con las potencias de capitalización.

## Global Constraints

- Interfaz en español de España, con lenguaje inclusivo (alumnado, profesorado, Administración).
- Marca «Finan-Rey»; «IES Rey Don García · Departamento de Administración» se mantiene.
- Colores (spec, apartado 9): azul oscuro `#0F2A4D`, azul `#1B5EAB`, fondo `#F3F5F8`, dorado `#E3B341`. El verde solo indica casilla correcta y el rojo, casilla mal o saldo negativo.
- Importes siempre en céntimos enteros; redondeo al céntimo, el medio céntimo hacia arriba (`roundCents`). Tolerancia ±1 céntimo.
- Saldos negativos con signo menos («-3.000,00»), y en rojo.
- El motor no usa `Math.random`, `Date.now` ni el entorno: misma semilla y mismos ajustes → mismo ejercicio. Archivos de `_shared/finan/` sin dependencias, importándose con extensión `.ts`.
- Criterio (spec 3.6): nombres de filas habituales del presupuesto de tesorería; nos separamos de ellos solo cuando es mejor para aprender. Sin referencias a libros de texto ni ejemplos copiados.
- IVA (spec 3.1): el alumnado lo calcula sobre ventas y compras; liquidación trimestral por defecto (pago en el mes siguiente al cierre del trimestre; si sale a compensar, 0 y se arrastra). Mensual como opción.
- Nóminas (spec 3.1): neto cada mes; Seguridad Social (empresa + trabajador) el mes siguiente; IRPF cada trimestre, en el mes siguiente al cierre.
- Situaciones (spec 3.1): saldo final negativo → «Necesidad de financiación»; si no, flujo neto negativo → «Déficit cubierto con excedentes anteriores»; si no → «Excedente».
- Niveles (spec 3.6): en «Como en el examen» no hay pistas, explicaciones ni «Ver cómo se calcula».
- Grupos: código «OAGT 1», «OAGT 2»… numerados por curso y módulo.
- Sin servicios de pago.

## Review Focus

1. **Respuesta que coincide con un fallo típico y también con la correcta** (p. ej. 50 % al contado y 50 % aplazado: invertir los porcentajes da lo mismo): nunca se muestra explicación en una casilla bien. Prueba en la tarea 3.
2. **Ajustes guardados con claves que faltan, desconocidas o fuera de rango** (JSON antiguo, ejercicio retirado del catálogo, 40 meses): se leen con los valores por defecto y no rompen la pantalla. Prueba en la tarea 2.
3. **Terminar con casillas vacías o borradas a medias** (espacios, «-», texto): cuentan como vacías, no como mal, y no rompen la nota. Prueba en la tarea 8.
4. **El generador debe dar al menos un mes de cada situación** cuando las situaciones están activas, sin dejar de ser determinista. Prueba en la tarea 5.
5. **Un profesor que intenta abrir ejercicios en un grupo ajeno, o un alumno que intenta escribir ajustes:** la base de datos lo rechaza. Prueba en la tarea 2.

---

### Task 1: Módulo del grupo y código «OAGT 1»

**Files:**
- Create: `supabase/migrations/20261212000001_modules.sql`
- Modify: `src/lib/format.ts` (tipo `Module`, nombres, `groupCode`)
- Modify: `src/data/groups.ts` (campo `module`, crear con módulo, ordenar por módulo)
- Modify: `src/teacher/CreateGroupDialog.tsx`, `src/ui/GroupChip.tsx`, y donde se muestre el código del grupo (`grep -rn "levelShort\|shortLevel\|groupLabel" src`)
- Test: `supabase/tests/database/11_modules.test.sql`, `tests/unit/format.test.ts` (crear o ampliar), `tests/unit/CreateGroupDialog.test.tsx` (crear)

**Interfaces:**
- Produces (SQL): tipo `public.module_t` = `'oagt' | 'piac' | 'gf'`; columna `groups.module module_t not null default 'oagt'`; numeración por `(school_year_id, module)`.
- Produces (TS, `src/lib/format.ts`): `type Module = 'oagt' | 'piac' | 'gf'`; `MODULES: Module[]`; `AVAILABLE_MODULES: Module[] = ['oagt']`; `moduleName(m): string` («Operaciones Auxiliares de Gestión de Tesorería (2.º GM)», «Proceso Integral de la Actividad Comercial (1.º GS)», «Gestión Financiera (2.º GS)»); `moduleShort(m)` («OAGT», «PIAC», «GF»); `groupCode(g: { module: Module; number: number }): string` → «OAGT 1».
- Produces (TS, `src/data/groups.ts`): `Group.module: Module`; `createGroup(input: { module: Module; name: string; teacherId: string; schoolYearId?: string })`.

Decisión: la columna `level` y la tabla `group_counters` de meca-rey se quedan (las usa la nota de mecanografía hasta el plan 4), con `level` por defecto `'medio'`. Se quita la restricción única `(school_year_id, level, number)` y se pone `(school_year_id, module, number)`.

- [ ] **Step 1: Escribir la prueba pgTAP**

`11_modules.test.sql` con el mismo arranque que `09_group_unlocks.test.sql` (truncar, usuarios, curso). Comprobaciones:
- `insert into groups (school_year_id, name, teacher_id)` sin módulo ni nivel → `module = 'oagt'`, `number = 1`; el segundo grupo OAGT del curso → `number = 2`.
- Un grupo `module = 'piac'` en el mismo curso → `number = 1` (numeración propia por módulo).
- Otro curso → OAGT vuelve a empezar en 1.
- Insertar `module = 'xyz'` → `throws_ok … '22P02'`.

- [ ] **Step 2: Ejecutarla y verla fallar**

Run: `npx supabase start` (la primera vez descarga las imágenes) y `npm run test:db`
Expected: FAIL en `11_modules` (no existe `module`). Si Docker o la descarga no están disponibles, anótalo en el informe y sigue: la tarea la revisa el controlador.

- [ ] **Step 3: Escribir la migración**

Crea `module_t`, añade `groups.module`, pone `level` con valor por defecto `'medio'`, crea `module_counters (school_year_id, module, last_number)` y sustituye la función que numera grupos (la del esquema base, que usa `group_counters`) por una que numere por `(school_year_id, new.module)`. Rellena `module = 'oagt'` en los grupos existentes y recalcula sus números por orden de `created_at`. Permisos de `module_counters` como `group_counters` (ver `20261203000005_explicit_grants.sql`).

- [ ] **Step 4: Ejecutar las pruebas de la base de datos**

Run: `npm run test:db`
Expected: PASS, también las anteriores (01–10). Si alguna anterior falla por la numeración, ajusta la prueba vieja solo si comprobaba el número por nivel, y dilo en el informe.

- [ ] **Step 5: Pruebas de `format.ts` y del diálogo**

```ts
expect(groupCode({ module: 'oagt', number: 1 })).toBe('OAGT 1');
expect(moduleName('oagt')).toBe('Operaciones Auxiliares de Gestión de Tesorería (2.º GM)');
expect(AVAILABLE_MODULES).toEqual(['oagt']);
```
`CreateGroupDialog.test.tsx`: el diálogo muestra el módulo (con un solo módulo disponible, como texto, no desplegable) y la pista «El número (OAGT 1, OAGT 2…) se asigna solo»; al crear llama a `createGroup` con `module: 'oagt'`.

- [ ] **Step 6: Implementar y cambiar la interfaz**

Sustituye en la interfaz el código por nivel («Medio 2») por `groupCode(g)`. `GroupChip` usa `moduleShort`. El color del chip usa las variables `--lv-medio-*` hasta la tarea 10.

- [ ] **Step 7: Ejecutar todo y hacer commit**

Run: `npm test && npm run lint && npm run build`
Expected: PASS (ajusta las pruebas que esperaban «Medio 1»).

```bash
git add -A && git commit -m "Grupos: módulo y código OAGT 1"
```

---

### Task 2: Ajustes de ejercicios del grupo y valores del centro

**Files:**
- Create: `supabase/functions/_shared/finan/settings.ts`
- Create: `supabase/migrations/20261212000002_exercise_settings.sql`
- Create: `src/data/exerciseSettings.ts`
- Modify: `src/exercises/core.ts` (reexportar `settings.ts`)
- Test: `tests/unit/finan/settings.test.ts`, `supabase/tests/database/12_exercise_settings.test.sql`

**Interfaces:**
- Produces (`settings.ts`):
  - `type BudgetItem = 'aplazados' | 'suministros' | 'leasing' | 'inmovilizado' | 'prestamo' | 'subvencion' | 'iva' | 'nominas' | 'sociedades'`; `BUDGET_ITEMS: BudgetItem[]` en ese orden.
  - `type GroupSettings = { open: string[]; yearBasis: 'comercial' | 'civil' | 'ambos'; carriedWeight: number; budget: { months: number; items: BudgetItem[]; taxes: 'calcula' | 'dados'; vat: 'trimestral' | 'mensual'; situations: boolean } }`
  - `DEFAULT_SETTINGS: GroupSettings` = `{ open: [], yearBasis: 'comercial', carriedWeight: 1, budget: { months: 6, items: BUDGET_ITEMS, taxes: 'calcula', vat: 'trimestral', situations: true } }`
  - `parseSettings(raw: unknown, knownIds?: readonly string[]): GroupSettings` — nunca lanza; rellena lo que falte con `DEFAULT_SETTINGS`; `months` entero entre 3 y 12 (fuera de rango → 6); `carriedWeight` entre 0 y 1 (fuera → 1); quita de `open` lo que no sea texto o, si se pasa `knownIds`, lo que no esté en él; quita de `items` lo desconocido; `open` sin repetidos.
- Produces (SQL): `module_exercise_defaults (module module_t primary key, settings jsonb not null default '{}', updated_at)`, con una fila por módulo; `group_exercise_settings (group_id uuid primary key references groups on delete cascade, settings jsonb not null default '{}', updated_by uuid default auth.uid(), updated_at)`; disparador tras insertar un grupo que copia los ajustes de su módulo; relleno de los grupos existentes.
- Produces (`src/data/exerciseSettings.ts`): `getGroupSettings(groupId): Promise<GroupSettings>`, `saveGroupSettings(groupId, s: GroupSettings): Promise<void>`, `getModuleDefaults(m: Module): Promise<GroupSettings>`, `saveModuleDefaults(m: Module, s: GroupSettings): Promise<void>`. Las lecturas pasan por `parseSettings` con los ids de `CATALOG` (tarea 3) — hasta entonces, sin `knownIds`.

Nombre: `group_settings` ya existe (motivación de meca-rey); por eso estas tablas se llaman `*_exercise_*`.

- [ ] **Step 1: Pruebas de `parseSettings`**

```ts
expect(parseSettings(undefined)).toEqual(DEFAULT_SETTINGS);
expect(parseSettings({ budget: { months: 40 } }).budget.months).toBe(6);
expect(parseSettings({ budget: { months: 12 } }).budget.months).toBe(12);
expect(parseSettings({ carriedWeight: 0.5 }).carriedWeight).toBe(0.5);
expect(parseSettings({ carriedWeight: 7 }).carriedWeight).toBe(1);
expect(parseSettings({ open: ['a', 'a', 3, 'x'] }, ['a']).open).toEqual(['a']);
expect(parseSettings({ budget: { items: ['iva', 'cohetes'] } }).budget.items).toEqual(['iva']);
expect(parseSettings('basura')).toEqual(DEFAULT_SETTINGS);
```

- [ ] **Step 2: Ver que fallan, implementar `settings.ts`, ver que pasan**

Run: `npx vitest run tests/unit/finan/settings.test.ts`

- [ ] **Step 3: Prueba pgTAP `12_exercise_settings.test.sql`**

- Hay 3 filas en `module_exercise_defaults`.
- La Administración cambia los de `oagt` a `{"open":["x"]}`; un grupo OAGT creado después tiene `{"open":["x"]}`; uno creado antes no cambia.
- El profesor del grupo actualiza sus ajustes (`lives_ok`); otro profesor no (`update` afecta 0 filas, o `throws_ok '42501'`, según la política: compruébalo con `results_eq` sobre el valor guardado).
- El alumno del grupo lee los ajustes de su grupo; no puede actualizarlos; no lee los de otro grupo.
- Un profesor no puede cambiar `module_exercise_defaults`.

- [ ] **Step 4: Migración y verla pasar**

RLS: `module_exercise_defaults` — lee cualquier usuario con sesión; solo `is_admin()` actualiza; nadie inserta ni borra desde el cliente. `group_exercise_settings` — leen `is_admin()`, `teaches_group(group_id)` e `in_group(group_id)`; actualizan `is_admin()` o profesor que `teaches_group`; las filas las crea el disparador (`security definer`). Permisos explícitos como en `20261207000001_group_unlocks.sql`. `updated_by` y `updated_at` los pone un disparador `before update`.

Run: `npm run test:db`
Expected: PASS.

- [ ] **Step 5: Capa de datos y commit**

Prueba unitaria de `exerciseSettings.ts` con el cliente simulado del proyecto (como `tests/unit/db.test.ts`): `getGroupSettings` devuelve `DEFAULT_SETTINGS` si la fila trae `{}`.

Run: `npm test && npm run lint && npm run build`

```bash
git add -A && git commit -m "Ajustes de ejercicios por grupo y valores del centro por módulo"
```

---

### Task 3: Modelo de ejercicio, ayuda y catálogo

**Files:**
- Modify: `supabase/functions/_shared/finan/sheet.ts` (exportar `readAnswer`, `tolerance` y `studentGetter`)
- Create: `supabase/functions/_shared/finan/exercise.ts`
- Create: `supabase/functions/_shared/finan/catalog.ts`
- Modify: `src/exercises/core.ts`
- Test: `tests/unit/finan/exercise.test.ts`, `tests/unit/finan/catalog.test.ts`

**Interfaces:**
- Consumes: `Sheet`, `CellSpec`, `gradeSheet`, `solveSheet` (plan 1); `GroupSettings` (tarea 2); `formatAmount` (plan 1).
- Produces (`sheet.ts`): `readAnswer(kind: CellKind, text: string): number | null`; `tolerance(kind: CellKind): number`; `studentGetter(sheet: Sheet, answers: Record<string, string>): (id: string) => number` — la respuesta legible del alumno o, si falta, la verdadera (igual que dentro de `gradeSheet`, que pasa a usarla).
- Produces (`exercise.ts`):
  - `type Level = 'paso' | 'guiado' | 'examen'`
  - `type StatementBlock = { kind: 'text'; text: string } | { kind: 'table'; caption?: string; columns: string[]; rows: { label: string; values: string[] }[] }`
  - `type LayoutCell = { cell: string } | { given: string } | { blank: true }` (`given` ya formateado)
  - `type LayoutRow = { label: string; cells: LayoutCell[]; strong?: boolean }`
  - `type LayoutTable = { caption?: string; columns: string[]; rows: LayoutRow[] }`
  - `type Mistake = { id: string; message: string; compute: (get: (id: string) => number) => number }`
  - `type CellHelp = { label: string; hint?: string; show?: (get: (id: string) => number) => string; mistakes?: Mistake[] }`
  - `type Exercise = { exerciseId: string; level: Level; seed: number; version: number; title: string; statement: StatementBlock[]; tables: LayoutTable[]; sheet: Sheet; help: Record<string, CellHelp> }`
  - `diagnose(ex: Exercise, answers: Record<string, string>, cellId: string): Mistake | null` — `null` si la casilla está vacía o es `ok`/`carried` según `gradeSheet`; si no, el primer fallo de `help[cellId].mistakes` cuyo `compute(studentGetter(...))` coincide con la respuesta dentro de `tolerance(kind)` y **no** coincide con el valor correcto de la casilla con esos mismos valores. Un `compute` que lanza o da un no finito no coincide. Los `get` de los fallos solo pueden leer las `deps` de la casilla (usa el mismo guardián que `sheet.ts`).
  - `showCalc(ex: Exercise, answers: Record<string, string>, cellId: string): string | null` — `help[cellId].show(studentGetter(...))` o `null`.
  - `allowsHelp(level: Level): boolean` — `false` solo para `'examen'`.
- Produces (`catalog.ts`):
  - `type BlockId = 'presupuesto' | 'capitalizacion' | 'cuentas' | 'rentas' | 'prestamos'`
  - `BLOCKS: { id: BlockId; title: string; ready: boolean }[]` — títulos del spec 3; solo `presupuesto` con `ready: true`.
  - `type CatalogEntry = { id: string; block: BlockId; level: Level; title: string; description: string; generate: (seed: number, settings: GroupSettings) => Exercise }`
  - `CATALOG: CatalogEntry[]` (vacío aquí; lo llenan las tareas 4–6), `CATALOG_IDS: string[]`, `findEntry(id: string): CatalogEntry | undefined`, `openEntries(settings: GroupSettings): CatalogEntry[]` (en el orden de `CATALOG`).

- [ ] **Step 1: Pruebas de `exercise.ts`**

Ejercicio de prueba escrito en el propio test: casillas `ventas` (importe, sin deps, 1.000,00 €) y `cobro` (importe, deps `['ventas']`, `compute = 40 % de ventas + 60 % de 800,00`, ayuda con dos fallos: `solo-contado` = 40 % de `ventas`; `todo` = `ventas`).
- `diagnose` con `cobro: '400'` y `ventas: '1000'` → id `solo-contado`.
- `diagnose` con `cobro: '880'` (correcta) → `null`.
- `diagnose` con `cobro: '123'` → `null` (ningún fallo coincide).
- `diagnose` con `cobro: ''` → `null`.
- **Coincidencia con la correcta:** una casilla cuyo fallo da el mismo número que la solución (50/50 con porcentajes invertidos) → con la respuesta correcta, `null`.
- Con `ventas: '2000'` (mal) y `cobro: '800'`: el fallo `solo-contado` se calcula con los valores del alumno (40 % de 2.000) → `solo-contado`.
- `showCalc` devuelve el texto de `show` con el `ventas` del alumno.
- `allowsHelp('examen') === false`, `allowsHelp('guiado') === true`.

- [ ] **Step 2: Pruebas de `catalog.ts`**

`BLOCKS` tiene 5 bloques y solo `presupuesto` está listo; `findEntry('nada')` es `undefined`; `openEntries({ ...DEFAULT_SETTINGS, open: [] })` es `[]`.

- [ ] **Step 3: Ver que fallan, implementar, ver que pasan, y que las pruebas de `sheet` siguen en verde**

Run: `npx vitest run tests/unit/finan`

- [ ] **Step 4: Commit**

Run: `npm test && npm run lint && npm run build`

```bash
git add -A && git commit -m "Motor: ejercicio con ayuda, explicación del error y catálogo"
```

---

### Task 4: Presupuesto · escenario y cuadro «Como en el examen»

**Files:**
- Create: `supabase/functions/_shared/finan/budget/scenario.ts`
- Create: `supabase/functions/_shared/finan/budget/sheet.ts`
- Create: `supabase/functions/_shared/finan/budget/text.ts` (enunciado y nombres de meses)
- Modify: `supabase/functions/_shared/finan/catalog.ts` (entrada `presupuesto.completo`)
- Modify: `tsconfig.app.json` (`include` de `supabase/functions/_shared/finan/budget/*.ts`)
- Test: `tests/unit/finan/budget.test.ts`

**Interfaces:**
- Consumes: `createRng` (plan 1), `Sheet`, `Exercise`, `GroupSettings`, `roundCents`, `formatAmount`.
- Produces (`scenario.ts`):
  - `type BudgetScenario = { company: string; startMonth: 0 | 3 | 6 | 9; months: number; initialBalance: Cents; sales: Cents[]; salesCashPct: number; purchases: Cents[]; purchasesCashPct: number; supplies: Cents[] | null; leasing: Cents | null; asset: { month: number; amount: Cents } | null; loan: { month: number; amount: Cents; installment: Cents } | null; grant: { month: number; amount: Cents } | null; corporateTax: { month: number; amount: Cents } | null; vat: { pct: number; pending: Cents; mode: 'trimestral' | 'mensual' } | null; payroll: { gross: Cents; ssCompanyPct: number; ssWorkerPct: number; irpfPct: number; pendingSS: Cents; pendingIrpf: Cents } | null; given: { wages: Cents[]; ss: Cents[]; vat: Cents[]; irpf: Cents[] } | null }`
  - Convenios: `sales`, `purchases` y `supplies` tienen `months + 1` posiciones; la 0 es el mes anterior al presupuesto. Los meses del presupuesto son 0…`months-1`; `asset.month`, `loan.month` (ingreso; cuotas desde el mes siguiente), `grant.month` y `corporateTax.month` son de ese rango. `given` (impuestos y nóminas dados ya en euros) excluye `vat` y `payroll`.
  - `generateScenario(seed: number, settings: GroupSettings): BudgetScenario`
- Produces (`sheet.ts`): `type BudgetRow = 'cobros' | 'prestamo' | 'subvencion' | 'entradas' | 'compras' | 'suministros' | 'leasing' | 'inmovilizado' | 'cuotaPrestamo' | 'sueldos' | 'seguridadSocial' | 'iva' | 'sociedades' | 'irpf' | 'salidas' | 'neto' | 'saldoInicial' | 'saldoFinal'`; ids de casilla `${row}.${m}` y `${row}.T` (TOTAL); `buildBudgetExercise(s: BudgetScenario, level: Level, opts: { situations: boolean; seed: number }): Exercise`; `rowsOf(s: BudgetScenario): BudgetRow[]` (solo las filas de las partidas presentes, en el orden de `BudgetRow`).
- Produces (catálogo): `presupuesto.completo` — nivel `examen`, título «Presupuesto de tesorería completo».

Reglas del cuadro (spec 3.1):
- Cobros del mes m = `roundCents(pct % de ventas(m) con IVA)` + (`roundCents(ventas(m−1) con IVA)` − `roundCents(pct % de ventas(m−1) con IVA)`). Sin IVA, el mismo cálculo sin el IVA. Pagos de compras igual con su porcentaje. Suministros: los del mes anterior, sin IVA.
- IVA trimestral: en el mes 0 se paga `vat.pending`. En el mes que sigue al cierre de cada trimestre natural se paga Σ(repercutido − soportado) del trimestre, más lo que quedara a compensar; si sale negativo, 0 y se arrastra. Repercutido = `roundCents(ventas(m) · pct %)`, soportado = `roundCents(compras(m) · pct %)`. Con `mode: 'mensual'`, igual, mes a mes.
- Nóminas: `ssW = roundCents(gross · ssWorkerPct %)`, `irpf = roundCents(gross · irpfPct %)`, `ssC = roundCents(gross · ssCompanyPct %)`. Sueldos = `gross − ssW − irpf` cada mes. Seguridad Social = `pendingSS` en el mes 0 y `ssC + ssW` después. IRPF = `pendingIrpf` en el mes 0, `3 · irpf` en el mes que sigue al cierre de cada trimestre, 0 en el resto. Como `startMonth` siempre abre trimestre, los meses 3, 6 y 9 del presupuesto son los de pago.
- Totales: cada fila con `.T` = suma de sus meses, salvo `saldoInicial.T` = `saldoInicial.0` y `saldoFinal.T` = `saldoFinal.(months-1)`.
- `saldoInicial.0` = `initialBalance` (casilla que copia el alumno); `saldoInicial.m` depende de `saldoFinal.(m−1)`. Orden de las casillas en la hoja: mes a mes, para que las dependencias vayan siempre antes.
- Generación: `startMonth` ∈ {0, 3, 6, 9}; importes en múltiplos de 100 € (ventas 8.000–40.000; compras 40–70 % de las ventas; suministros 300–1.500; leasing 200–900; inmovilizado 5.000–30.000; préstamo 50–100 % del inmovilizado, en su mes, con cuota de préstamo/24 redondeada a 10 €; subvención 2.000–10.000; sociedades 1.000–5.000; bruto 3.000–12.000; saldo inicial 2.000–20.000). Porcentajes al contado ∈ {30, 40, 50, 60}; IVA 21 %; Seguridad Social de la empresa 30 %, del trabajador 6,35 %; IRPF ∈ {10, 12, 15}. Solo aparecen las partidas de `settings.budget.items`; sin `aplazados`, todo al contado (pct 100). `taxes: 'dados'` → `vat` y `payroll` a `null` y `given` relleno. Nombres de empresa inventados: una lista fija de 8, como «Cerámicas Valtierra, S. L.».

- [ ] **Step 1: Prueba con un ejemplo propio de un año completo (modo «dados»)**

Escenario escrito a mano en la prueba, con una empresa ficticia (importes en céntimos, `startMonth: 0`, `months: 12`, `initialBalance: 1500000`):
- `sales` = [200.000, 240.000, 260.000, 250.000, 230.000, 180.000, 150.000, 90.000, 50.000, 210.000, 380.000, 350.000, 300.000] €, `salesCashPct: 30`;
- `purchases` = [50.000, 60.000, 64.000, 62.000, 56.000, 44.000, 36.000, 22.000, 12.000, 52.000, 94.000, 88.000, 74.000] €, `purchasesCashPct: 60`;
- `supplies` = [16.000, 19.000, 21.000, 20.000, 18.000, 15.000, 12.000, 7.000, 4.000, 17.000, 30.000, 28.000, 24.000] €;
- `leasing` 1.500; `asset` julio (m = 6) 450.000; `loan` m = 6, 300.000, cuota 9.000; `grant` m = 9, 40.000; `corporateTax` m = 6, 30.000; `vat` y `payroll` `null`;
- `given.wages` = 70.000 cada mes y 140.000 en junio y diciembre; `given.ss` = 20.000 cada mes; `given.vat` = [38, 0, 0, 41, 0, 0, 9, 0, 0, 6, 0, 0] miles; `given.irpf` = [11, 0, 0, 11, 0, 0, 22, 0, 0, 11, 0, 0] miles.

```ts
const t = solveSheet(buildBudgetExercise(sella, 'examen', { situations: false, seed: 1 }).sheet);
const col = (row: string) => Array.from({ length: 12 }, (_, m) => t[`${row}.${m}`] / 100);
expect(col('cobros')).toEqual([212000, 246000, 257000, 244000, 215000, 171000, 132000, 78000, 98000, 261000, 371000, 335000]);
expect(t['cobros.T']).toBe(262000000);
expect(t['compras.T']).toBe(65440000);
expect(t['suministros.T']).toBe(20700000);
expect(col('saldoFinal')).toEqual([14500, 87600, 169300, 191400, 248100, 203400, -6700, -52200, -94700, -5400, 144700, 201600]);
expect(t['entradas.T']).toBe(296000000);
expect(t['salidas.T']).toBe(277340000);
expect(t['saldoInicial.T']).toBe(1500000);
expect(t['saldoFinal.T']).toBe(20160000);
```

- [ ] **Step 2: Prueba en modo «calcula» (IVA trimestral y nóminas de pyme)**

Escenario: `startMonth: 0`, `months: 4`, saldo inicial 5.000,00; ventas [10.000, 12.000, 8.000, 15.000, 9.000] al 40 %; compras [6.000, 7.000, 5.000, 8.000, 6.000] al 50 %; suministros [800, 900, 700, 1.000, 600]; IVA 21 % trimestral con 2.100,00 pendiente; nómina bruta 4.000,00, empresa 30 %, trabajador 6,35 %, IRPF 12 %, Seguridad Social pendiente 1.454,00, IRPF pendiente 1.440,00; el resto, `null`. Esperado (en céntimos):

```ts
expect(col('cobros')).toEqual([1306800, 1258400, 1306800, 1524600]);
expect(col('compras')).toEqual([786500, 726000, 786500, 847000]);
expect(col('suministros')).toEqual([80000, 90000, 70000, 100000]);
expect(col('sueldos')).toEqual([326600, 326600, 326600, 326600]);
expect(col('seguridadSocial')).toEqual([145400, 145400, 145400, 145400]);
expect(col('irpf')).toEqual([144000, 0, 0, 144000]);
expect(col('iva')).toEqual([210000, 0, 0, 315000]);
expect(col('neto')).toEqual([-385700, -29600, -21700, -353400]);
expect(col('saldoFinal')).toEqual([114300, 84700, 63000, -290400]);
```
(aquí `col` devuelve céntimos). Y un caso de IVA a compensar: si el soportado del trimestre supera al repercutido, la casilla del pago es 0 y la diferencia se descuenta en el trimestre siguiente.

- [ ] **Step 3: Pruebas del generador**

- Misma semilla y ajustes → `generateScenario` igual (`toEqual`); semillas distintas → algún dato distinto.
- `months` sigue a `settings.budget.months` (3, 6 y 12).
- Con `items: ['nominas']` y sin `aplazados`: no hay filas `prestamo`, `iva`, … y los porcentajes al contado son 100.
- Con `taxes: 'dados'`: `vat` y `payroll` son `null` y `given` tiene `months` posiciones.
- Las casillas de la hoja cumplen las reglas del plan 1 (`solveSheet` no lanza) para 200 semillas seguidas.

- [ ] **Step 4: Implementar y ver pasar; registrar `presupuesto.completo` en el catálogo**

El enunciado (`text.ts`) tiene un párrafo por departamento y una tabla de datos por mes («Ventas mensuales», «Compras de materiales»…), con el mes anterior incluido. Las tablas del cuadro llevan los nombres de fila habituales: «Cobros de ventas», «Ingresos préstamo concedido», «Cobro subvención de capital», «Flujo de entrada o cobros», «Compras de materiales», «Suministros», «Cuota leasing», «Adquisición de inmovilizado», «Cuota de préstamo», «Sueldos y salarios», «Seguridad Social», «IVA a pagar a Hacienda», «Impuesto sobre sociedades», «IRPF trabajadores», «Flujo de salida o pagos», «Flujo neto del período», «Saldo inicial de tesorería», «Saldo final de tesorería». Las de totales y saldos van en `strong`.

Run: `npx vitest run tests/unit/finan/budget.test.ts`

- [ ] **Step 5: Commit**

Run: `npm test && npm run lint && npm run build`

```bash
git add -A && git commit -m "Presupuesto de tesorería: escenario y cuadro completo"
```

---

### Task 5: Presupuesto · nivel guiado, situaciones y fallos típicos

**Files:**
- Modify: `supabase/functions/_shared/finan/budget/sheet.ts`
- Create: `supabase/functions/_shared/finan/budget/help.ts` (pistas, «Ver cómo se calcula» y fallos típicos)
- Create: `supabase/functions/_shared/finan/budget/situations.ts`
- Modify: `supabase/functions/_shared/finan/budget/scenario.ts` (reintentos para las situaciones)
- Modify: `supabase/functions/_shared/finan/catalog.ts` (entrada `presupuesto.guiado`)
- Test: `tests/unit/finan/budget-guided.test.ts`

**Interfaces:**
- Consumes: tareas 3 y 4.
- Produces (`situations.ts`): `SITUATIONS = ['Excedente', 'Déficit cubierto con excedentes anteriores', 'Necesidad de financiación']`; `situationOf(neto: Cents, saldoFinal: Cents): 0 | 1 | 2` (regla de las Global Constraints); `MEASURES: string[]` = [«Invertir el excedente en un depósito o un activo que se convierta fácilmente en dinero», «Devolver la financiación utilizada», «No hace falta financiación: se cubre con los excedentes anteriores», «Cuenta de crédito», «Descuento, factoring o confirming», «Ampliar el plazo de pago a proveedores», «Préstamo a corto plazo», «Descubierto bancario»]; `adequateMeasures(situation): number[]` → 0: [0, 1]; 1: [2]; 2: [3, 4, 5, 6]. El descubierto (7) nunca es adecuado.
- Produces (hoja):
  - Nivel `guiado`: una tabla «Cálculos auxiliares» antes del cuadro, con las filas presentes de `cobrosContado`, `cobrosAplazado`, `comprasContado`, `comprasAplazado`, `ivaRepercutido`, `ivaSoportado`, `ssTrabajador`, `irpfRetenido`, `ssEmpresa`. Las casillas del cuadro dependen de ellas (`cobros.m` = `cobrosContado.m` + `cobrosAplazado.m`; `sueldos.m` = bruto − `ssTrabajador.m` − `irpfRetenido.m`; `seguridadSocial.m` (m > 0) = `ssEmpresa.(m−1)` + `ssTrabajador.(m−1)`; `irpf` en el mes de pago = suma de `irpfRetenido` del trimestre; `iva` en el mes de pago = Σ(`ivaRepercutido` − `ivaSoportado`) del trimestre más lo que quedara a compensar). Así el arrastre sigue el número del alumno.
  - Con `situations: true`, en los dos niveles: tabla «Situación y medida» con las casillas `situacion.m` (`choice`, opciones `SITUATIONS`, deps `neto.m` y `saldoFinal.m`, `compute = situationOf(...)` con los valores que lea) y `medida.m` (`choice`, opciones `MEASURES`, deps `neto.m` y `saldoFinal.m`, `accepts` = la respuesta está en `adequateMeasures(situationOf(...))`, `compute` = la primera adecuada).
  - `help` para cada casilla: `label` («Cobros de ventas · marzo»); `hint` (una frase por fila, p. ej. «Se cobra el 40 % de las ventas del mes y el 60 % de las del mes anterior, IVA incluido»); `show` (la cuenta con los números del alumno, p. ej. «40 % × 14.520,00 + (12.100,00 − 40 % × 12.100,00) = 13.068,00»); `mistakes` (lista de abajo). En nivel `examen` también se rellena `mistakes` (para el mapa de errores del plan 5), aunque la pantalla no los enseña.
- `generateScenario`, con `settings.budget.situations`, reintenta con el mismo `rng` (sin semilla nueva) hasta 20 veces hasta que el cuadro tenga al menos un mes de «Necesidad de financiación» y uno de «Excedente»; si no lo consigue, se queda con el último.

Fallos típicos (`id` → mensaje):
- `cobros`: `cobro-solo-contado` → «Solo has puesto el cobro al contado: falta lo aplazado de las ventas del mes anterior»; `cobro-porcentajes-invertidos` → «Has cambiado los porcentajes: el {pct} % es lo que se cobra al contado»; `cobro-sin-iva` → «Los cobros se hacen por el total con IVA» (solo con IVA); `cobro-ventas-del-mes` → «Has puesto las ventas del mes, pero no se cobran enteras ese mes».
- `compras`: los mismos cuatro, con «pago» y «compras».
- `suministros`: `suministros-mismo-mes` → «Los suministros se pagan el mes siguiente».
- `sueldos`: `sueldo-bruto` → «Se paga el sueldo neto: al bruto hay que restarle la Seguridad Social del trabajador y el IRPF».
- `seguridadSocial`: `ss-mismo-mes` → «La Seguridad Social de un mes se paga el mes siguiente»; `ss-solo-empresa` → «Se ingresan la cuota de la empresa y la del trabajador».
- `irpf`: `irpf-mensual` → «Las retenciones de IRPF se ingresan cada trimestre, en el mes siguiente a su cierre».
- `iva`: `iva-mensual` → «El IVA se liquida cada trimestre, en el mes siguiente a su cierre» (solo en trimestral); `iva-signo` → «Se paga el IVA repercutido menos el soportado»; `iva-negativo` → «Si sale a compensar, este mes se paga 0 y la diferencia pasa al trimestre siguiente».
- `neto`: `neto-signo` → «El flujo neto es cobros menos pagos».
- `saldoFinal`: `saldo-sin-inicial` → «El saldo final es el saldo inicial más el flujo neto».
- `saldoInicial` (m > 0): `saldo-inicial-fijo` → «El saldo inicial de un mes es el saldo final del mes anterior».
- Totales de saldo: `total-saldo-sumado` → «En la columna TOTAL, el saldo inicial es el del primer mes y el final, el del último; no se suman».

- [ ] **Step 1: Pruebas**

Con el escenario «calcula» de la tarea 4:
- Nivel `guiado`: `solveSheet` da los mismos `saldoFinal.m` que en `examen`, y `cobrosContado.0 = 580800`, `cobrosAplazado.0 = 726000`, `ssTrabajador.0 = 25400`, `irpfRetenido.0 = 48000`, `ssEmpresa.0 = 120000`, `ivaRepercutido.0 = 252000`, `ivaSoportado.0 = 147000`.
- **Arrastre por las auxiliares:** con `cobrosAplazado.0 = '7000'` (mal) y `cobros.0 = '12808'` (= 5.808 + 7.000), `gradeSheet` da `cobrosAplazado.0` `wrong` y `cobros.0` `carried`.
- Situaciones: `situacion.m` resuelto = [1, 1, 1, 2]; `medida.3 = '7'` (descubierto) → `wrong`; `medida.3 = '4'` → `ok`; si el alumno escribe `saldoFinal.3 = '500'` (positivo, mal) y `situacion.3 = '1'`, `situacion.3` es `carried`.
- `diagnose`:
  - `cobros.0 = '5808'` → `cobro-solo-contado`;
  - `cobros.0` con los porcentajes invertidos → `cobro-porcentajes-invertidos`;
  - `suministros.1 = '900'` → `suministros-mismo-mes`;
  - `sueldos.0 = '4000'` → `sueldo-bruto`;
  - `iva.1` con la liquidación del mes de enero → `iva-mensual`;
  - `saldoFinal.0 = '-3857'` → `saldo-sin-inicial`.
- `showCalc` en `cobros.0` contiene «5.808,00» y «7.260,00».
- Determinismo y reintentos: para 50 semillas con `situations: true`, cada cuadro tiene al menos un mes de situación 2 y uno de situación 0, o bien el registro de reintentos llegó a 20. Expón `generateScenario` con un tercer parámetro opcional `stats?: { tries: number }` solo para esta prueba.

- [ ] **Step 2: Ver fallar, implementar, ver pasar; registrar `presupuesto.guiado`**

Run: `npx vitest run tests/unit/finan`

- [ ] **Step 3: Commit**

Run: `npm test && npm run lint && npm run build`

```bash
git add -A && git commit -m "Presupuesto: nivel guiado, situaciones y explicación de fallos típicos"
```

---

### Task 6: Presupuesto · paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/budget/steps.ts`
- Modify: `supabase/functions/_shared/finan/catalog.ts`
- Test: `tests/unit/finan/budget-steps.test.ts`

**Interfaces:**
- Consumes: `generateScenario` (con `months` fijado por el ejercicio), las ayudas de la tarea 5, `buildBudgetExercise`.
- Produces: seis entradas de nivel `paso`, cada una con 3 o 4 meses y solo sus filas:
  - `presupuesto.cobros` — «Cobros de ventas»: datos de ventas y forma de cobro → fila `cobros` (4 meses).
  - `presupuesto.pagos` — «Pagos de compras y suministros»: filas `compras` y `suministros`.
  - `presupuesto.iva` — «Liquidación del IVA»: 3 meses de ventas y compras sin IVA → filas `ivaRepercutido` y `ivaSoportado` y una casilla `ivaLiquidacion` (el pago del mes siguiente; si sale negativo, 0).
  - `presupuesto.nomina` — «Nómina de una pyme»: bruto y porcentajes → `ssTrabajador`, `irpfRetenido`, `sueldoNeto`, `ssEmpresa`, `ssAPagar` (la del mes siguiente) e `irpfTrimestre` (3 meses).
  - `presupuesto.saldos` — «Flujo neto y saldos»: cobros y pagos totales de 4 meses dados → `neto`, `saldoInicial`, `saldoFinal`.
  - `presupuesto.situacion` — «¿Excedente o necesidad?»: flujo neto y saldo final de 6 meses dados → `situacion.m` y `medida.m` (ejercicio de identificar; sin deps).
- Cada uno usa los fallos típicos y los `show` de su fila de la tarea 5.

- [ ] **Step 1: Pruebas**

Para cada id: con 30 semillas, `solveSheet` no lanza, todas las casillas tienen `help[id].label`, y se generan solo las filas citadas. `presupuesto.iva` con un escenario donde el soportado del trimestre supera al repercutido → `ivaLiquidacion = 0`. `presupuesto.nomina` con bruto 4.000,00, 6,35 % y 12 % → `sueldoNeto = 326600`, `ssAPagar = 145400`, `irpfTrimestre = 144000`. `presupuesto.situacion` → cada `situacion.m` es `situationOf` de los datos del enunciado. El catálogo tiene 8 entradas de presupuesto: 6 `paso`, 1 `guiado` y 1 `examen`, en ese orden.

- [ ] **Step 2: Ver fallar, implementar, ver pasar**

Run: `npx vitest run tests/unit/finan`

- [ ] **Step 3: Commit**

Run: `npm test && npm run lint && npm run build`

```bash
git add -A && git commit -m "Presupuesto: ejercicios paso a paso"
```

---

### Task 7: Resultados de la práctica

**Files:**
- Create: `supabase/migrations/20261212000003_exercise_practice.sql`
- Create: `src/data/exercisePractice.ts`
- Test: `supabase/tests/database/13_exercise_practice.test.sql`, `tests/unit/exercisePractice.test.ts`

**Interfaces:**
- Produces (SQL): `exercise_practice (id uuid pk, student_id uuid not null default auth.uid() references profiles, group_id, school_year_id (los pone el disparador existente public.set_practice_group), exercise_id text not null (1–80 caracteres), level text not null check in ('paso','guiado','examen'), seed bigint not null, version int not null, points numeric(8,2) not null, total numeric(8,2) not null check (total > 0 and points between 0 and total), grade numeric(4,2) not null check (grade between 0 and 10), cells jsonb not null (objeto: id de casilla → 'ok' | 'carried' | 'wrong' | 'empty'), mistakes text[] not null default '{}', hints int not null default 0, calcs int not null default 0, solution_shown boolean not null default false, duration_ms int not null check (duration_ms between 1000 and 10800000), created_at timestamptz default now())`, índice `(student_id, created_at desc)`. RLS y permisos copiados de `practice_results` (lee quien `can_see_profile(student_id)`; inserta solo el propio alumno; nadie actualiza ni borra desde el cliente).
- Produces (TS): `type PracticeRecord = { exerciseId: string; level: Level; seed: number; version: number; points: number; total: number; grade: number; cells: Record<string, CellStatus>; mistakes: string[]; hints: number; calcs: number; solutionShown: boolean; durationMs: number }`; `savePractice(r: PracticeRecord): Promise<void>`; `listMyPractice(limit = 10): Promise<(PracticeRecord & { id: string; createdAt: string })[]>`.

- [ ] **Step 1: Prueba pgTAP**

El alumno guarda una práctica y el grupo y el curso los pone la base de datos; no puede guardar una a nombre de otro (`42501`); su profesor la lee; otro profesor no; `grade = 11` falla (`23514`); el alumno no puede borrarla.

- [ ] **Step 2: Migración, prueba de datos con el cliente simulado y verlas pasar**

Run: `npm run test:db && npx vitest run tests/unit/exercisePractice.test.ts`

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "Práctica: resultados de los ejercicios"
```

---

### Task 8: Pantalla de práctica

**Files:**
- Create: `src/finan/PracticeScreen.tsx` (página: ruta, ajustes, semilla, guardar)
- Create: `src/finan/ExerciseView.tsx` (enunciado, tablas, barra de botones, panel de ayuda; sin datos de red)
- Create: `src/finan/SheetTable.tsx`
- Create: `src/finan/Statement.tsx`
- Create: `src/finan/practice.css` (o en `src/index.css`, según el patrón del proyecto)
- Modify: `src/App.tsx` (ruta `/alumno/practica/:exerciseId`)
- Test: `tests/unit/ExerciseView.test.tsx`, `tests/unit/SheetTable.test.tsx`, `tests/unit/PracticeScreen.test.tsx`

**Interfaces:**
- Consumes: `Exercise`, `gradeSheet`, `diagnose`, `showCalc`, `allowsHelp`, `findEntry`, `newSeed`, `formatAmount`, `getGroupSettings`, `savePractice`, el contexto del alumno (`loadStudentContext` da su grupo).
- Produces:
  - `SheetTable({ table, answers, statuses, readOnly, onChange, onFocusCell, onEnter, solution? })` — una tabla HTML con cabecera de columnas; cada casilla `{cell}` es un `<input inputMode="decimal">` con `aria-label` = `help[id].label`; las `choice` son `<select>` con «—» vacío; las `{given}` son texto. Estados: `ok` verde, `carried` verde con borde discontinuo y título «Bien, con tu dato anterior», `wrong` rojo, `empty` sin marca. Un importe negativo (en la casilla o dado) se ve en rojo.
  - `ExerciseView({ exercise, carriedWeight, onFinish })` — estado de respuestas; botones:
    - **Comprobar**: corrige y marca las casillas con algo escrito; las vacías quedan sin marca.
    - **Pista** y **Ver cómo se calcula**: sobre la casilla con el foco; solo si `allowsHelp(level)`; cuentan `hints` y `calcs`.
    - **Terminar**: si hay casillas vacías, pide confirmación («Hay N casillas sin rellenar. ¿Terminar igualmente?»); corrige todo y llama a `onFinish`.
    - **Ver solución**: llena las casillas con la solución en gris y llama a `onFinish` con `solutionShown: true`.
  - Panel «Qué ha pasado»: si la casilla con el foco está `wrong` y `allowsHelp`, muestra `diagnose(...)?.message`; si no hay fallo típico, «Revisa esta casilla».
  - Intro en una casilla la comprueba sola y pasa a la siguiente.
  - `onFinish(r: Omit<PracticeRecord, 'durationMs'> )`; `mistakes` = los ids de `diagnose` de las casillas `wrong`.
  - Al terminar: nota con dos decimales («7,50»), casillas bien / con arrastre / mal / vacías, y botones «Otro igual» (misma entrada, semilla nueva) y «Volver».
  - `PracticeScreen`: lee `:exerciseId` y `?semilla=` (si no hay, `newSeed()`); si la entrada no existe o no está en `settings.open`, muestra «Este ejercicio no está abierto para tu grupo» y un enlace a Inicio; genera con `entry.generate(seed, settings)`; guarda con `savePractice` al terminar (con `durationMs` desde que se pintó, mínimo 1000); si falla el guardado, mensaje y botón «Reintentar».

- [ ] **Step 1: Pruebas de `SheetTable` y `ExerciseView`**

Con un ejercicio pequeño escrito en el test (2 meses de cobros y saldos):
- Escribir «4.728,42» y «4728,42» da lo mismo; « - » y «abc» se tratan como vacías al terminar (estado `empty`, sin rojo).
- Tras «Comprobar», una casilla bien tiene la clase de correcta y una mal la de error; una casilla en blanco no tiene ninguna.
- Un error en el primer mes y el resto coherente: las siguientes salen «con arrastre».
- En nivel `guiado`, foco en una casilla mal con un fallo típico → el panel muestra su mensaje; «Ver cómo se calcula» muestra el texto de `show`.
- En nivel `examen` no existen los botones «Pista» ni «Ver cómo se calcula» ni el panel.
- «Terminar» con 2 vacías pide confirmación; al aceptar llama a `onFinish` con `grade` y `cells` correctos.
- Un saldo negativo dado se pinta con la clase de negativo.

- [ ] **Step 2: Pruebas de `PracticeScreen`**

Con `findEntry`, ajustes y guardado simulados: ejercicio no abierto → mensaje y sin tabla; `?semilla=42` → la misma tabla en dos montajes; al terminar llama a `savePractice` con `exerciseId`, `seed: 42` y `level`.

- [ ] **Step 3: Ver fallar, implementar, ver pasar**

Run: `npx vitest run tests/unit/ExerciseView.test.tsx tests/unit/SheetTable.test.tsx tests/unit/PracticeScreen.test.tsx`

- [ ] **Step 4: Commit**

Run: `npm test && npm run lint && npm run build`

```bash
git add -A && git commit -m "Pantalla de práctica con corrección, pista y explicación del error"
```

---

### Task 9: Bloques y ajustes del grupo; valores del centro

**Files:**
- Create: `src/finan/SettingsEditor.tsx` (sin datos de red)
- Create: `src/teacher/BlocksPage.tsx` (ruta `/profesor/grupo/:groupId/bloques`)
- Create: `src/admin/ModuleDefaultsPage.tsx` (ruta `/admin/valores`)
- Modify: `src/App.tsx`, `src/teacher/GroupNav.tsx`, `src/admin/AdminPage.tsx` (enlace «Valores del centro»)
- Test: `tests/unit/SettingsEditor.test.tsx`, `tests/unit/BlocksPage.test.tsx`, `tests/unit/ModuleDefaultsPage.test.tsx`

**Interfaces:**
- Consumes: `BLOCKS`, `CATALOG`, `GroupSettings`, `BUDGET_ITEMS`, `getGroupSettings`/`saveGroupSettings`, `getModuleDefaults`/`saveModuleDefaults`, `moduleName`.
- Produces: `SettingsEditor({ value, onChange })`:
  - por bloque, una sección; los bloques con `ready: false` se ven atenuados con «Próximamente»;
  - dentro, tres grupos con el nombre del nivel («Paso a paso», «Guiado», «Como en el examen») y una casilla de marcar por entrada (título y descripción); botones «Abrir todo el bloque» y «Cerrar todo»;
  - «Opciones del presupuesto»: meses (3–12), partidas (`BUDGET_ITEMS` con sus nombres: «Cobros y pagos aplazados», «Suministros», «Leasing», «Compra de inmovilizado», «Préstamo», «Subvención», «IVA», «Nóminas y Seguridad Social», «Impuesto sobre sociedades»), impuestos y nóminas («Los calcula el alumnado» / «Dados ya calculados en euros (ejercicio más corto)»), IVA (trimestral / mensual), «Pedir situación y medida»;
  - «Corrección»: año comercial / civil / ambos; «Las casillas con arrastre puntúan» igual (100 %) o un porcentaje (0–100, se guarda como 0–1).
- `BlocksPage`: título «Bloques y ajustes · OAGT 1»; carga, edita, «Guardar» (mensaje «Guardado» o el error en español). `ModuleDefaultsPage`: elige el módulo (solo los de `AVAILABLE_MODULES`), mismo editor, aviso «Se copian a los grupos que se creen a partir de ahora; los grupos que ya existen no cambian».

- [ ] **Step 1: Pruebas**

- Marcar «Cobros de ventas» y guardar llama a `saveGroupSettings` con `open` que lo contiene.
- «Abrir todo el bloque» abre las 8 entradas del presupuesto; «Cerrar todo» las quita.
- Meses fuera de 3–12 no se pueden escribir (el campo se corrige al salir) y el valor guardado está en rango.
- Arrastre al 50 % guarda `carriedWeight: 0.5`.
- El bloque «Capitalización y descuento» muestra «Próximamente» y no tiene casillas.
- `ModuleDefaultsPage` muestra el aviso y guarda con `saveModuleDefaults('oagt', …)`.

- [ ] **Step 2: Ver fallar, implementar, ver pasar; enlazar las páginas**

`GroupNav` pasa a: «Estudiantes» (`/profesor/:groupId`), «Bloques y ajustes» (nueva), «Ajustes del grupo» (la existente). El resto de enlaces de mecanografía se quitan del menú (sus rutas siguen hasta que los planes 4–7 las sustituyan).

Run: `npm test && npm run lint && npm run build`

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "Profesorado: bloques y ajustes del grupo; Administración: valores del centro"
```

---

### Task 10: Inicio del alumnado, navegación y colores azules

**Files:**
- Create: `src/student/ExerciseMap.tsx` (bloques → niveles → ejercicios abiertos)
- Create: `src/student/PracticeHistory.tsx` (últimas 10 prácticas)
- Modify: `src/student/StudentHome.tsx`, `src/student/StudentNav.tsx`, `src/student/context.ts` (cargar `GroupSettings` del grupo)
- Modify: `src/theme/themes.ts` y los estilos que usen los colores verdes o morados de meca-rey como acento
- Test: `tests/unit/ExerciseMap.test.tsx`, `tests/unit/StudentHome.test.tsx` (sustituir las pruebas de lecciones), `tests/unit/themes.test.ts`

**Interfaces:**
- Consumes: `openEntries`, `BLOCKS`, `listMyPractice`, `getGroupSettings`, `groupCode`.
- Produces: `ExerciseMap({ settings })` — un apartado por bloque con algo abierto; dentro, los niveles en orden «Paso a paso», «Guiado», «Como en el examen»; cada ejercicio es un enlace a `/alumno/practica/<id>`. Sin nada abierto: «Tu profesor/a todavía no ha abierto ningún ejercicio». `PracticeHistory({ items })` — título del ejercicio (de `findEntry`), nivel, nota con dos decimales y fecha. `StudentHome`: saludo, código del grupo, `ExerciseMap` y `PracticeHistory`. Las tarjetas de mecanografía (carrera, lecciones, refuerzo, ranking, objetivos, trofeos) se quitan de Inicio. `StudentNav`: solo «Inicio» hasta el plan 6.
- Tema `claro`: `bg #F3F5F8`, `accent #1B5EAB`, `text #0F2A4D`, `accent2 #E3B341`, `ok` verde y `err` rojo como ahora; `oscuro` y `neon` con acento azul (no verde ni morado). El color de módulo (`--lv-*`) pasa a azul en los tres temas.

- [ ] **Step 1: Pruebas**

- `ExerciseMap` con `open: ['presupuesto.cobros', 'presupuesto.completo']`: aparece «Presupuesto de tesorería», los niveles «Paso a paso» y «Como en el examen» (no «Guiado») y dos enlaces con sus rutas.
- Sin nada abierto, el mensaje.
- `StudentHome` con un contexto simulado muestra «OAGT 1», el mapa y el historial; no muestra «Lección».
- `THEMES.claro.accent === '#1B5EAB'`, `THEMES.claro.bg === '#F3F5F8'`, y ningún acento de los tres temas es verde (comprueba el tono: el valor de rojo y azul no queda por debajo del verde en más de 40 en cada acento).

- [ ] **Step 2: Ver fallar, implementar, ver pasar**

Run: `npm test && npm run lint && npm run build`
Expected: PASS. Borra o actualiza las pruebas de Inicio que esperaban la carrera y las lecciones; las de los componentes de mecanografía que siguen existiendo se quedan.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "Inicio del alumnado con los ejercicios abiertos y colores azules"
```

---

### Task 11: Prueba de extremo a extremo

**Files:**
- Create: `tests/e2e/presupuesto.spec.ts`
- Modify: las pruebas e2e de meca-rey que pasen por pantallas ocultas en este plan: márcalas `test.skip` con el motivo «Mecanografía: se sustituye en el plan N» (no las borres).

**Interfaces:**
- Consumes: las ayudas de las pruebas e2e existentes (creación de usuarios y grupos, `tests/e2e/*.spec.ts`).

- [ ] **Step 1: Escribir la prueba**

Una profesora crea el grupo (código «OAGT 1»), abre «Cobros de ventas» y «Presupuesto de tesorería completo» en «Bloques y ajustes» y guarda. Un alumno del grupo entra: en Inicio ve los dos ejercicios. Abre «Cobros de ventas» con `?semilla=7`, escribe en la primera casilla un número que sea el fallo «solo contado» (calculado en la prueba con `findEntry('presupuesto.cobros')!.generate(7, ajustes)` y `help`) y comprueba que sale el mensaje del fallo; rellena el resto con la solución (`solveSheet`), termina y ve una nota. La profesora, en la ficha del alumno o en la base de datos, ve que hay una fila en `exercise_practice`.

- [ ] **Step 2: Ejecutarla**

Run: `npx supabase start && npm run e2e -- tests/e2e/presupuesto.spec.ts`
Expected: PASS. Si Docker o la descarga de imágenes no están disponibles en el entorno, anótalo en el informe con la salida del error.

- [ ] **Step 3: Ejecutar todo y commit**

Run: `npm test && npm run lint && npm run build && npm run e2e`

```bash
git add -A && git commit -m "Prueba de extremo a extremo del presupuesto de tesorería"
```
