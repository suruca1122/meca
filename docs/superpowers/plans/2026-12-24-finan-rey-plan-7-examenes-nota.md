# Finan-Rey · Plan 7: exámenes, tareas y nota — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El profesorado pone exámenes y tareas con ejercicios financieros del catálogo. El servidor los genera con una semilla por alumno (o una para todo el grupo), los guarda y los corrige con arrastre. La nota de la evaluación sale de exámenes y tareas.

**Architecture:**
- Los exámenes de mecanografía heredados de meca-rey se sustituyen. Se reutilizan:
  - las tablas `exams`, `exam_attempts`, `exam_reopens` y `exam_grade_overrides`, con columnas nuevas;
  - las funciones `exam-start` y `exam-submit`, reescritas.
- Un módulo puro, `_shared/finan/assessment.ts`:
  - sortea los ejercicios;
  - prepara la versión que ve el alumnado, sin semilla ni soluciones;
  - corrige con `gradeSheet` y `diagnose`, igual que la práctica;
  - calcula la nota ponderada.
- La tarea es un examen con `kind = 'task'`: sin límite de tiempo y con la fecha límite como hora de cierre.

**Tech Stack:** React 19, TypeScript, Vite, Vitest + Testing Library, Supabase (Postgres, RLS, pgTAP, Edge Functions en Deno), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-finan-rey-design.md`, apartados 3.6, 5.2, 5.4, 6, 6.1, 10.2 y 12.

**Planes anteriores:**
- plan 2: catálogo (`catalog.ts`, `findEntry`), `GroupSettings` y `parseSettings`, `exercise_practice`, la pantalla de práctica (`ExerciseView`, `SheetTable`, `Statement`);
- plan 3 (heredado de meca-rey): exámenes de mecanografía, reaperturas, notas a mano y métodos de la evaluación;
- planes 4 a 6: los bloques. Todos los ejercicios del catálogo con `level: 'examen'` sirven para exámenes y tareas.

**Hoja de ruta:** después de este plan, seguimiento (ficha, «En clase ahora», mapa de errores y Excel) y la limpieza de lo que queda de mecanografía (lecciones, textos, PPM).

## Global Constraints

- Interfaz en español de España, con lenguaje inclusivo (alumnado, profesorado, Administración).
- Colores (spec 9): azul oscuro `#0F2A4D`, azul `#1B5EAB`, fondo `#F3F5F8`, dorado `#E3B341`. El verde solo marca casilla correcta; el rojo, casilla mal o importe negativo.
- El motor (`_shared/finan/`) no usa `Math.random`, `Date.now` ni el entorno. Sus archivos se importan con extensión `.ts` y sirven igual en la web y en Deno. Las semillas nuevas salen de `newSeed()` (`rng.ts`, con `crypto`) y solo en el servidor.
- **El navegador del alumnado nunca recibe la semilla ni la solución de un examen o tarea sin entregar** (spec 6). Recibe el enunciado, las tablas y la lista de casillas (`id`, `kind`, `options`, `label`).
  - La semilla no está en ninguna fila que el alumnado pueda leer antes de entregar o de que pase la hora límite.
  - Esto incluye la semilla común de «el mismo ejercicio para todo el grupo».
- **Nivel:** exámenes y tareas usan solo entradas del catálogo con `level: 'examen'` (spec 3.6). En examen y tarea no hay comprobar, pistas, «Ver cómo se calcula» ni solución. La calculadora en pantalla sí está.
- **Corrección:**
  - con arrastre, con las mismas reglas que la práctica: `gradeSheet(sheet, answers, { carriedWeight })`;
  - `carriedWeight` es el del grupo, copiado al crear el examen y cambiable en cada examen (spec 5.4), en porcentaje: 0–100 %, por defecto 100 %;
  - nota del ejercicio = `gradeSheet(...).grade`;
  - nota del examen = media ponderada por el peso de cada ejercicio, redondeada a 2 decimales. Con todos los pesos a 0, la media simple;
  - lo vacío cuenta 0.
- **Los ajustes del grupo** (`GroupSettings`: año comercial o civil, variantes, `carriedWeight`) se copian en el examen al crearlo, en `exams.settings`. Si luego cambian los del grupo, el examen no cambia.
- **Un solo intento.** El profesorado puede reabrirlo (tabla `exam_reopens`, ya existe):
  - con semilla por alumno, el intento reabierto trae ejercicios nuevos;
  - con semilla común, el mismo.
- **Reloj del servidor**, como en meca-rey:
  - examen: hora límite = inicio + `time_limit_s`, sin pasar de `closes_at`;
  - tarea: hora límite = `closes_at` (fecha límite), sin límite de tiempo;
  - `GRACE_MS = 30_000` tras la hora límite. Pasado el margen se corrige lo último guardado a tiempo.
- **Guardar es corregir:** cada guardado vuelve a generar y corregir, y guarda la nota y los resultados. Así un intento que nadie entrega tiene nota al pasar la hora límite.
- **Para ver un examen antiguo no hace falta el generador** (spec 10.2). El intento guarda la vista del ejercicio (enunciado y tablas) y los resultados casilla a casilla (estado, valor esperado, fallo típico). La versión del generador se guarda con cada ejercicio.
- **Nota visible:** por defecto el alumnado no ve la nota de exámenes ni tareas (`exams.show_grade default false`); solo si el profesorado lo marca (decidido por la responsable).
- **Nota de la evaluación:** `evaluationGrade` (ya existe, métodos media, mejor, última y ponderada), con exámenes y tareas juntos. Los no presentados y no entregados no cuentan, como ahora.
  - Las notas a mano van de 0 a 10, con motivo, en el registro de cambios.
- **Desaparece** (spec 6.1):
  - la nota por pulsaciones: `grade_defaults`, `min_ppm`, `allowed_errors`, `penalty` y `customized` de `evaluations`, y sus RPC;
  - el simulador, la página de la Administración «Nota» (`/admin/nota`) y la reproducción de pulsaciones de los exámenes.
- Sin referencias a libros de texto. Sin servicios de pago. Nunca la clave `service_role` en el navegador.

## Decisiones de este plan (las toma quien lo escribe; la responsable puede cambiarlas)

1. **Una tabla para exámenes y tareas**, `exams.kind in ('exam', 'task')`. Comparten reaperturas, notas a mano, permisos y nota de la evaluación.
2. **Lo que se borra:**
   - Finan-Rey nunca ha usado exámenes de mecanografía. La migración borra los que haya, con sus intentos, reaperturas y notas a mano, y la tabla `exam_texts`. Antes de aplicarla en producción se pregunta a la responsable.
   - La página «Textos» y las lecciones se quedan hasta el plan de limpieza.
3. **Semilla común** en una tabla aparte, `exam_secrets (exam_id, seed)`, que solo leen profesorado y Administración. `exams` la lee el alumnado de su grupo.
4. **Semillas por alumno:** `exam-start` las sortea con `newSeed()` al crear el intento y las guarda en `exam_attempts.draw`.
   - El alumnado solo lee su intento una vez entregado o pasada la hora límite, y solo si el examen enseña la nota.
   - Antes recibe la vista sin semilla desde `exam-start`.
5. **Semilla común:** el ejercicio k del examen usa `seedFor(base, k) = ((base + k · 0x9E3779B1) mod 2³²) || 1`, la misma para todo el grupo.
6. **Tiempo:** examen de 5 a 240 minutos. Tarea sin tiempo, entre `opens_at` (desde cuándo se puede hacer) y `closes_at` (fecha límite).
7. **Pesos:** cada línea del examen (tipo de ejercicio × cuántos) tiene un peso de 0 a 100 para cada uno de sus ejercicios; por defecto 1. El peso del examen o la tarea en la evaluación es el `exams.weight` que ya existe.
8. **Guardado automático** cada 20 s y al salir de una casilla si han pasado 5 s desde el último. En la tarea, además, un botón «Guardar y seguir otro día».
9. **Calculadora:** + − × ÷, paréntesis, potencia `^` y coma decimal, con resultado en formato español. Es imprescindible para (1 + i)ⁿ. No usa `eval`.

## Review Focus

1. **La semilla no llega al alumnado antes de tiempo.**
   - Por `exams` (no hay semilla), por `exam_secrets` (sin acceso) y por `exam_attempts` (sin acceso hasta entregar o pasar la hora límite).
   - Tampoco en la respuesta de `exam-start`.
   - Un alumno de otro grupo no ve nada.
   - Pruebas en las tareas 1 y 3.
2. **Un intento que nadie entrega** (pestaña cerrada en un examen, tarea a medias): pasada la hora límite cuenta como entregado, con la nota de lo último guardado. Si no llegó a empezarse, sale «No presentado» (examen) o «No entregada» (tarea). Pruebas en las tareas 3 y 5.
3. **Respuestas malformadas o enormes** (otro número de ejercicios, una casilla que no existe, textos de más de 40 caracteres, más de 64 KB):
   - se rechazan con 400 sin guardar y sin romper el intento;
   - un examen con un `exerciseId` que ya no está en el catálogo da un error claro en `exam-start`;
   - prueba en la tarea 3.
4. **Reabrir:**
   - con semilla por alumno, ejercicios nuevos; con semilla común, el mismo;
   - el intento anterior queda anulado y no cuenta en la nota;
   - prueba en la tarea 3.
5. **Notas límite:**
   - un examen en blanco da 0, no «sin nota»;
   - pesos a 0, la media simple;
   - una nota a mano de 0 se acepta;
   - un examen con el 50 % de arrastre puntúa las casillas con arrastre a la mitad;
   - pruebas en las tareas 1 y 2.

---

### Task 1: Base de datos de exámenes y tareas

**Files:**
- Create: `supabase/migrations/20261224000001_finan_exams.sql`
- Create: `supabase/tests/database/17_finan_exams.test.sql`
- Modify: `supabase/tests/database/04_grants.test.sql`, `06_grade_config.test.sql`, `07_exams.test.sql`. Lo que comprueban de columnas y tablas borradas pasa a la prueba nueva o se quita. `06` se queda solo con `method`.

**Interfaces:**
- Produces (tablas):
  - `exams`:
    - `kind text not null default 'exam' check (kind in ('exam','task'))`;
    - `items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 10)`;
    - `settings jsonb not null check (jsonb_typeof(settings) = 'object')`;
    - `same_seed boolean not null default false`;
    - `time_limit_s int null`, con `check ((kind = 'exam') = (time_limit_s is not null))` y `check (time_limit_s is null or time_limit_s between 300 and 14400)`;
    - se quedan `title`, `evaluation_id`, `group_id`, `opens_at`, `closes_at`, `weight`, `show_grade`, `created_by`, `created_at`.
  - `exam_secrets (exam_id uuid primary key references exams on delete cascade, seed bigint not null check (seed between 1 and 4294967295))`.
  - `exam_attempts`:
    - `draw jsonb not null default '[]'`: `[{exerciseId, seed, version, weight, view}]`;
    - `answers jsonb not null default '[]'`: `[{cellId: text}]`, uno por ejercicio;
    - `results jsonb not null default '[]'`: `[{exerciseId, points, total, grade, cells: {id: {status, expected}}, mistakes: string[]}]`;
    - `grade numeric(4,2) null check (grade between 0 and 10)`;
    - `saved_at timestamptz`;
    - se quedan `id`, `exam_id`, `student_id`, `group_id`, `started_at`, `deadline`, `submitted_at`, `left_window`, `voided_at`, `voided_by`.
  - `exam_grade_overrides.grade`: `check (grade between 0 and 10)`.
  - `evaluations`: solo `method` de la nota.
  - `public.attempt_visible(a exam_attempts) returns boolean`: `submitted_at is not null or deadline < now()`.
  - `my_exam_status(uuid[])` devuelve además `grade` (null salvo intento visible y `show_grade`).

- [ ] **Step 1: Escribir la prueba pgTAP** `17_finan_exams.test.sql` con estas comprobaciones (helpers de las pruebas existentes para crear Administración, docente, grupo, alumno y alumna de otro grupo):
  1. `has_table('exam_secrets')`, `hasnt_table('exam_texts')`, `hasnt_table('grade_defaults')`, `hasnt_column('evaluations','min_ppm')`, `hasnt_column('exam_attempts','key_log')`, `has_column('exam_attempts','draw')`.
  2. El docente inserta un examen (`kind 'exam'`, `time_limit_s 3600`, un ítem `{"exerciseId":"rentas.actual","count":2,"weight":1}`) y una tarea (`kind 'task'`, `time_limit_s null`): `lives_ok`. Un examen sin tiempo o una tarea con tiempo: `throws_ok` (23514). `items` vacío: `throws_ok`.
  3. El docente inserta y lee `exam_secrets` de su examen; el alumno del grupo lee el examen (`results_eq` con 1 fila) pero no su secreto (0 filas), y no puede insertarlo (`throws_ok` 42501).
  4. Con un intento insertado como `service_role` (`deadline` dentro de una hora, sin entregar, `draw` con una semilla) y `show_grade = true`: el alumno lee 0 filas de `exam_attempts`. Tras `submitted_at = now()`: 1 fila. Con `show_grade = false`: 0 filas. El alumno no puede actualizar su intento (0 filas cambiadas o 42501).
  5. Intento sin entregar con `deadline` en el pasado y `show_grade = true`: el alumno lo lee.
  6. Nota a mano de 0 con motivo: `lives_ok`; de 10,5: `throws_ok`.
  7. `my_exam_status`: el alumno recibe su estado con `grade` null mientras no se puede ver, y la nota cuando sí.

- [ ] **Step 2: Ejecutar** `npx supabase test db` → FAIL en `17_finan_exams` (no existen la tabla ni las columnas).

- [ ] **Step 3: Escribir la migración.**
  - Orden:
    1. borra en este orden `exam_grade_overrides`, `exam_reopens`, `exam_attempts` y `exams`; después borra `exam_texts`;
    2. quita las columnas de mecanografía (`source`, `lesson_number`, `exercise_number`, `custom_text_id`, `allow_backspace`; en intentos, `key_log`, `typed`, `keystrokes`, `errors`, `duration_ms`, `ppm`) y sus checks;
    3. añade lo de Interfaces;
    4. quita la nota por pulsaciones: `grade_defaults`, sus disparadores, `copy_grade_defaults`, `mark_customized`, `reset_evaluation_to_defaults`, `apply_defaults_to_groups` y las columnas de `evaluations`.
  - Reglas por fila:
    - `exam_secrets`: select, insert y delete para `is_admin() or teaches_group(exam_group(exam_id))`;
    - `exam_attempts_select`: el alumnado, con `student_id = auth.uid() and exam_grade_visible(exam_id) and attempt_visible(...)`.
  - Permisos explícitos como en `20261203000005_explicit_grants.sql`.
  - `my_exam_status` se rehace con `grade`.

- [ ] **Step 4: Ejecutar** `npx supabase db reset && npx supabase test db` → PASS (todas las pruebas, también las retocadas).

- [ ] **Step 5: Commit** `git commit -m "Exámenes y tareas: base de datos"`

### Task 2: Sorteo, vista y corrección (módulo puro)

**Files:**
- Create: `supabase/functions/_shared/finan/assessment.ts`
- Test: `tests/unit/finan/assessment.test.ts`

**Interfaces:**
- Consumes: `findEntry`, `CatalogEntry` (`catalog.ts`), `gradeSheet`, `solveSheet` (`sheet.ts`), `diagnose`, `Exercise`, `CellKind` (`exercise.ts`), `GroupSettings` (`settings.ts`), `newSeed` (`rng.ts`).
- Produces:
  ```ts
  export type ExamItem = { exerciseId: string; count: number; weight: number };
  export type PublicCell = { id: string; kind: CellKind; options?: string[]; label: string };
  export type PublicExercise = Pick<Exercise, 'exerciseId' | 'level' | 'title' | 'statement' | 'tables'> & { cells: PublicCell[] };
  export type DrawnExercise = { exerciseId: string; seed: number; version: number; weight: number; view: PublicExercise };
  export type CellOutcome = { status: CellStatus; expected: number };
  export type ExerciseOutcome = { exerciseId: string; points: number; total: number; grade: number; cells: Record<string, CellOutcome>; mistakes: string[] };
  export type Answers = Record<string, string>[];
  export const MAX_ANSWER_LENGTH = 40;
  export const MAX_ANSWERS_BYTES = 65_536;
  export function validateItems(items: unknown): ExamItem[] | null;          // 1–10 líneas, count 1–10, weight 0–100, entrada de nivel 'examen' del catálogo
  export function seedFor(base: number, k: number): number;
  export function drawExercises(items: ExamItem[], settings: GroupSettings, seeds: number[]): DrawnExercise[]; // seeds.length = total de ejercicios
  export function publicExercise(ex: Exercise): PublicExercise;
  export function validateAnswers(drawn: Pick<DrawnExercise, 'view'>[], answers: unknown): Answers | null;
  export function gradeDrawn(drawn: DrawnExercise[], answers: Answers, settings: GroupSettings, carriedWeight: number): { results: ExerciseOutcome[]; grade: number };
  export function weightedGrade(parts: { grade: number; weight: number }[]): number;
  ```
  `carriedWeight` es tanto por uno (0–1), el de `GroupSettings`.

- [ ] **Step 1: Escribir las pruebas**:
  - `validateItems`:
    - acepta `[{ exerciseId: 'rentas.actual', count: 2, weight: 1 }]`;
    - rechaza un id de nivel guiado (`'rentas.actual.guiado'`), uno inexistente, `count` 0 u 11, `weight` −1 o 101, 11 líneas y lo que no es array.
  - `seedFor(5, 0) === 5`; `seedFor(0xffffffff, 1) === ((0xffffffff + 0x9E3779B1) >>> 0)`; nunca 0 (`seedFor(0, 0) === 1`).
  - `drawExercises`:
    - con `[{rentas.actual ×2, peso 1}, {capitalizacion.simple ×1, peso 3}]` y semillas `[11, 12, 13]` da 3 ejercicios en ese orden;
    - cada uno con su semilla, la versión del generador y el peso de su línea;
    - con `view.exerciseId` igual al de la entrada.
  - `publicExercise`:
    - `JSON.stringify(view)` no contiene `"seed"`, `"compute"`, `"hint"` ni `"show"`;
    - las casillas son las de la hoja, en el mismo orden, con `label` de la ayuda y `options` en las de elegir;
    - `JSON.parse(JSON.stringify(view))` es igual a `view` (se puede guardar en jsonb).
  - `validateAnswers`:
    - acepta `[{}, {f: '4,4518'}, {}]` para 3 ejercicios;
    - rechaza 2 objetos para 3, una casilla que no existe, un valor que no es texto, un texto de 41 caracteres y un JSON de más de 64 KB.
  - `gradeDrawn`:
    - con las respuestas sacadas de `solveSheet` (formateadas con `formatAmount`, `formatRate` o `String`), todas las notas 10 y la del examen 10;
    - con respuestas vacías, notas 0 y examen 0 (no `null`);
    - las casillas mal llevan su fallo típico en `mistakes` (el de `diagnose`);
    - `expected` es la solución.
  - Arrastre a la mitad, con la primera semilla de `rentas.actual` cuyas casillas son `['f', 'V0']`:
    - el factor se escribe mal, `formatRate(truth.f + 0,5)`, y `V0` coherente con él, `formatAmount(roundCents(r.term · (truth.f + 0,5)))`, con `r = generateAnnuity(seed, settings, 'actual')`;
    - con `carriedWeight` 0,5 la nota es 2,5 (V₀ pesa 1 y vale la mitad: 0,5 / 2 · 10);
    - con 1, es 5;
    - y coincide con `gradeSheet` sobre el ejercicio regenerado.
  - `weightedGrade`: `[{10,1},{5,3}]` → 6,25; `[{10,0},{4,0}]` → 7; `[{7,2}]` → 7.

- [ ] **Step 2: Ejecutar** `npx vitest run tests/unit/finan/assessment.test.ts` → FAIL (el módulo no existe).

- [ ] **Step 3: Implementar** `assessment.ts`.
  - `drawExercises` llama a `entry.generate(seed, settings)` y a `publicExercise`.
  - `gradeDrawn` vuelve a generar con la semilla guardada:
    - si la versión del generador no coincide con la guardada, corrige igual y lo anota en el resultado como `versionChanged: true`;
    - aplica `gradeSheet` con `{ carriedWeight }`;
    - `mistakes` = ids de `diagnose` de las casillas `wrong`, sin repetir.
  - `weightedGrade` redondea con `round2` de `_shared/grade.ts`.

- [ ] **Step 4: Ejecutar** `npx vitest run tests/unit/finan` → PASS.

- [ ] **Step 5: Commit** `git commit -m "Exámenes: sorteo, vista sin solución y corrección"`

### Task 3: Funciones `exam-start` y `exam-submit`

**Files:**
- Modify: `supabase/functions/exam-start/index.ts`, `supabase/functions/exam-submit/index.ts`, `supabase/functions/_shared/exams-server.ts`
- Delete: `supabase/functions/_shared/exam.ts` (reproducción de pulsaciones) y `tests/unit/exam-replay.test.ts`
- Test: `tests/integration/exams.test.ts` (se reescribe entero)

**Interfaces:**
- Consumes: Task 1 (tablas), Task 2 (`validateItems`, `seedFor`, `drawExercises`, `validateAnswers`, `gradeDrawn`, `weightedGrade`), `parseSettings`, `newSeed`.
- Produces:
  - `exam-start`:
    - entrada `{ examId }`;
    - responde 200 con `{ attemptId, kind, title, deadline, serverNow, exercises: PublicExercise[], answers: Answers, leftWindow }`.
  - `exam-submit`:
    - entrada `{ attemptId, answers, leftWindow, final }`;
    - responde 200 con `{ submitted, savedAt, gradeVisible: false }`, o con `{ submitted, savedAt, gradeVisible: true, grade, results: { grade }[] }` cuando el examen enseña la nota y el intento ya cuenta como entregado.
  - Errores, con estos textos exactos:
    - 403 «Este examen aún no está abierto» / «Este examen ya está cerrado»;
    - 409 «Ya has hecho este examen» / «Este examen ya está entregado»;
    - 400 «Las respuestas no son válidas»;
    - 500 «Este examen tiene un ejercicio que ya no existe».
    - En la tarea, el texto dice «tarea» en lugar de «examen»: «Esta tarea ya está entregada».

- [ ] **Step 1: Reescribir las pruebas de integración** (`helpers.ts`, como ahora). Crean examen y tarea con `items` de `rentas.actual` y `capitalizacion.simple` y `settings = DEFAULT_SETTINGS`. Pruebas:
  1. Al empezar:
     - recibe `exercises` (3), `answers` vacías y `deadline`, que es inicio + tiempo, sin pasar de `closes_at`;
     - la respuesta (`JSON.stringify`) no contiene `"seed"` ni ningún valor de `solveSheet` del ejercicio regenerado con la semilla de `draw`, que se lee como admin.
  2. Antes de abrir y después de cerrar, 403 con su texto.
  3. Al empezar otra vez, continúa el intento: mismo `attemptId`, mismas respuestas guardadas y mismo `deadline`.
  4. Guardar con respuestas correctas:
     - devuelve `submitted: false`;
     - deja en la fila `grade` 10 y `results` con 3 notas;
     - `final: true` entrega y, con `show_grade`, devuelve la nota 10.
  5. Sin `show_grade`, la entrega devuelve `gradeVisible: false` y nada más.
  6. Después de entregar, otro guardado da 409; empezar otra vez, 409 «Ya has hecho este examen».
  7. Respuestas con 2 ejercicios para 3, una casilla inventada o un texto de 41 caracteres: 400. La fila no cambia.
  8. Pasada la hora límite y el margen (se adelanta `deadline` como admin), un guardado entrega lo que había y no lo nuevo.
  9. Tarea:
     - `deadline` es `closes_at`;
     - se guarda, se vuelve a empezar al día siguiente (simulado: otra llamada) y continúa;
     - `final` entrega.
  10. Reabrir con semilla por alumno: el intento anterior queda anulado y las semillas nuevas son distintas. Con `same_seed` y `exam_secrets` (seed 777), dos alumnos reciben la misma vista, y la semilla del primer ejercicio es `seedFor(777, 0)`.
  11. Un alumno de otro grupo, 403. Entregar el intento de otra persona, 403.
  12. Un examen con un id que ya no está en el catálogo (insertado como admin): 500 con su texto.

- [ ] **Step 2: Ejecutar** `npx supabase functions serve` en segundo plano y `npm run test:integration -- exams` → FAIL.

- [ ] **Step 3: Reescribir las funciones.**
  - `exam-start` mantiene la lógica de reapertura e inscripción que ya tiene.
  - Al crear el intento:
    - `validateItems` sobre `exams.items`;
    - semillas: `same_seed` → `seedFor(exam_secrets.seed, k)`; si no, `newSeed()` por ejercicio;
    - `drawExercises` con `parseSettings(exams.settings)`;
    - guarda `draw`.
  - Responde con `draw.map((d) => d.view)` y nada más del sorteo.
  - `exam-submit`:
    - `validateAnswers`;
    - fuera del margen, usa las respuestas guardadas;
    - `gradeDrawn` con `settings.carriedWeight`;
    - guarda `answers`, `results`, `grade`, `saved_at` y `left_window`, y `submitted_at` si es final o tarde;
    - con `update ... where submitted_at is null`, como ahora.
  - `EXAM_COLS` y `ATTEMPT_COLS` en `exams-server.ts` con las columnas nuevas.

- [ ] **Step 4: Ejecutar** `npm run test:integration -- exams` → PASS. Ejecutar `npm test` → PASS, una vez borrado `exam-replay.test.ts`.

- [ ] **Step 5: Commit** `git commit -m "Exámenes: el servidor sortea, guarda y corrige"`

### Task 4: Nota de la evaluación sin pulsaciones

**Files:**
- Modify: `supabase/functions/_shared/grade.ts` (se quedan `round2`, `formatGrade`, `EvalMethod`, `ExamGrade`, `evaluationGrade`; se quitan `GradeConfig`, `gradeExercise`, `progressionWarnings`, `crossWarnings` y `Level` si solo los usaban ellos), `src/data/grading.ts`, `src/teacher/GradeConfigPage.tsx`, `src/App.tsx`, `src/student/context.ts`, `src/motivation/summary.ts` y lo que `tsc` señale por `gradeConfig`.
- Delete: `src/admin/GradeDefaultsPage.tsx`, `src/teacher/GradeSimulator.tsx`, `tests/unit/GradeSimulator.test.tsx` y el enlace a «Nota» del panel de Administración.
- Test: `tests/unit/GradeConfigPage.test.tsx` (se reescribe), `tests/unit/evaluation-grade.test.ts` (se queda; añadir uno)

**Interfaces:**
- Produces:
  - `EvaluationConfig = { id, groupId, ordinal, name, startsOn, endsOn, method }`;
  - `saveEvaluationConfig(id, { method, startsOn?, endsOn? })`;
  - `GradeConfigPage`: «Nota de la evaluación», con una tarjeta por evaluación (nombre, fechas, método en radios con `METHOD_NAMES`) y «Guardar»;
  - el texto de ayuda dice «Para la nota solo cuentan los exámenes y las tareas».

- [ ] **Step 1: Escribir las pruebas.**
  - `GradeConfigPage`:
    - enseña las 3 evaluaciones con su método;
    - al cambiar a «Media ponderada» y guardar, llama a `save(id, { method: 'weighted', startsOn, endsOn })`;
    - no hay ninguna tabla de PPM ni «Simulador».
  - `evaluation-grade`:
    - una nota 0 cuenta: `[{0,1},{10,1}]` con media → 5;
    - una nota `null` no cuenta.
- [ ] **Step 2: Ejecutar** `npx vitest run tests/unit/GradeConfigPage.test.tsx tests/unit/evaluation-grade.test.ts` → FAIL.
- [ ] **Step 3: Implementar.** Quitar la ruta `/admin/nota`. `npx tsc -p tsconfig.app.json --noEmit` limpio.
- [ ] **Step 4: Ejecutar** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Nota de la evaluación sin pulsaciones"`

### Task 5: Poner exámenes y tareas (profesorado)

**Files:**
- Modify: `src/data/exams.ts` (tipos y consultas nuevos; fuera `KeyLog`, `getExamText`, `source`, PPM), `src/teacher/ExamDialog.tsx`, `src/teacher/ExamsSection.tsx`, `src/teacher/stats.ts` (si usa PPM de exámenes)
- Test: `tests/unit/ExamDialog.test.tsx`, `tests/unit/exam-status.test.ts`, `tests/unit/stats.test.ts` (se adaptan)

**Interfaces:**
- Consumes: Task 2 (`ExamItem`, `validateItems`), `CATALOG`, `BLOCKS`, `GroupSettings`, `getGroupSettings`.
- Produces:
  ```ts
  export type ExamKind = 'exam' | 'task';
  export type Exam = { id; evaluationId; groupId; kind: ExamKind; title; items: ExamItem[]; settings: GroupSettings;
    sameSeed: boolean; timeLimitS: number | null; opensAt; closesAt; weight; showGrade };
  export type NewExam = Omit<Exam, 'id' | 'groupId'>;
  export async function createExam(e: NewExam, db?): Promise<string>; // si sameSeed, inserta también exam_secrets con newSeed()
  export type Attempt = { id; examId; studentId; startedAt; deadline; submittedAt; savedAt; grade: number | null;
    results: ExerciseOutcome[]; answers: Answers; draw: DrawnExercise[]; leftWindow: number[]; voidedAt };
  export type ExamStatus = 'pending' | 'in_progress' | 'submitted' | 'absent';
  export function studentExamRow(student, exam, attempts, overrides, reopens, now): StudentExamRow; // grade = override ?? attempt.grade (si cuenta como entregado)
  export const ABSENT_LABEL: Record<ExamKind, string> = { exam: 'No presentado', task: 'No entregada' };
  ```
- `ExamDialog` (título «Nuevo examen» o «Nueva tarea»):
  - **Tipo:** Examen / Tarea, en radios.
  - **Título.**
  - **Evaluación.**
  - **Ejercicios:** una lista agrupada por bloque con las entradas de nivel examen. Cada una lleva una casilla y, si se marca, «Cuántos» (1–10) y «Peso» (0–100, por defecto 1).
  - **Tiempo máximo (minutos):** solo en examen, de 5 a 240, por defecto 60.
  - **Fechas:** «Disponible desde» y «Hasta» (examen) o «Fecha límite» (tarea).
  - **Opciones:**
    - «El mismo ejercicio para todo el grupo»;
    - «Enseñar la nota al entregar», **sin marcar por defecto** (decidido por la responsable: el alumnado no ve la nota salvo que el profesorado lo marque);
    - «Las correctas por arrastre valen (%)», de 0 a 100, por defecto el del grupo × 100.
  - **Peso en la evaluación.**
  - `settings` se guarda como copia de los del grupo con ese `carriedWeight`.
  - Errores en `role="alert"`: «Elige al menos un ejercicio», «La fecha de cierre tiene que ser posterior a la de apertura», «El tiempo va de 5 a 240 minutos».
- `ExamsSection`:
  - lista exámenes y tareas de la evaluación con su tipo, fechas y «Ver resultados»;
  - botones «Nuevo examen» y «Nueva tarea»;
  - se puede borrar si nadie ha empezado, como ahora.

- [ ] **Step 1: Escribir las pruebas.**
  - `ExamDialog`:
    - marcar «Valor actual de una renta», poner 2 y peso 3, y 45 minutos → `create` recibe `{ kind: 'exam', items: [{ exerciseId: 'rentas.actual', count: 2, weight: 3 }], timeLimitS: 2700, settings: { ...grupo, carriedWeight: 1 } }`;
    - en tarea no hay tiempo y `timeLimitS` es `null`;
    - «Enseñar la nota al entregar» empieza sin marcar y, si no se toca, `showGrade` es `false`;
    - con 50 % de arrastre, `settings.carriedWeight` es 0,5;
    - sin ejercicios, el aviso y no se crea;
    - no aparece ninguna entrada guiada ni paso a paso.
  - `exam-status`:
    - intento sin entregar y hora límite pasada → `submitted` con la nota guardada;
    - tarea sin empezar y cerrada → `absent`, y `ABSENT_LABEL.task` es «No entregada»;
    - la nota a mano manda.
- [ ] **Step 2: Ejecutar** esas pruebas → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutar** `npm test` → PASS; `tsc` limpio.
- [ ] **Step 5: Commit** `git commit -m "Exámenes y tareas: el profesorado los pone"`

### Task 6: Hacer un examen o una tarea (alumnado)

**Files:**
- Create: `src/finan/Calculator.tsx`, `src/finan/calc.ts` (evaluador sin `eval`), `src/finan/ExamSheet.tsx`
- Modify: `src/finan/SheetTable.tsx` (acepta `{ sheet: { cells }, labels }` en lugar de un `Exercise` entero, para servir a práctica y examen), `src/student/ExamPage.tsx`, `src/student/ExamsPage.tsx`, `src/student/ExamsCard.tsx`, `src/data/exams.ts` (`startExam`, `saveExam`, `listMyExams` con `kind` y `grade`)
- Test: `tests/unit/calc.test.ts`, `tests/unit/Calculator.test.tsx`, `tests/unit/ExamPage.test.tsx`, `tests/unit/ExamsPage.test.tsx`, `tests/unit/ExamsCard.test.tsx`, `tests/unit/ExerciseView.test.tsx` (sigue pasando)

**Interfaces:**
- Consumes: Task 2 (`PublicExercise`, `Answers`), Task 3 (respuestas de las funciones), Task 5 (`Exam`, `ABSENT_LABEL`).
- Produces:
  - `evaluate(expr: string): number | null`. Español: coma decimal, `×` o `*`, `÷` o `/`, `^`, paréntesis, menos unario. Devuelve `null` si la expresión no es válida o el resultado no es finito.
  - `Calculator`: un cuadro con la expresión, el resultado en formato español (hasta 10 decimales, sin ceros de más) y el botón «Copiar resultado».
  - `ExamPage`:
    - título y, en el examen, «Quedan mm:ss» con el reloj del servidor (`serverNow`);
    - los ejercicios uno tras otro («Ejercicio 1 de 3») con `Statement` y `ExamSheet`;
    - botones «Calculadora» y «Entregar» (pide confirmación: «¿Entregar? Ya no podrás cambiar nada.»);
    - en la tarea, además, «Guardar y seguir otro día»;
    - guarda solo según la decisión 8, y al acabarse el tiempo entrega;
    - tras entregar, «Entregado.» y la nota si viene;
    - sin «Comprobar», «Pista», «Ver cómo se calcula» ni «Ver solución».
  - `ExamsPage` y `ExamsCard`: exámenes y tareas con su estado: «Próximamente», «Disponible», «En curso», «Entregado», «No presentado» / «No entregada». La tarea lleva «Fecha límite: …».

- [ ] **Step 1: Escribir las pruebas.**
  - `calc`:
    - `evaluate('2000*(1-1,04^-5)/0,04')` ≈ 8903,6444;
    - `evaluate('(1+0,05)^(1/4)-1')` ≈ 0,012272;
    - `evaluate('-2^2')` = −4;
    - `evaluate('3÷0')` = null;
    - `evaluate('2+')` = null;
    - `evaluate('alert(1)')` = null.
  - `Calculator`: escribir `1,5^2` da «2,25».
  - `ExamPage`, con `start` y `save` falsos:
    - pinta los 3 ejercicios y sus casillas por `label`;
    - no hay botón «Comprobar» ni «Pista»;
    - al cambiar una casilla y avanzar 20 s (`vi.useFakeTimers`), `save` recibe las respuestas con `final: false`;
    - al llegar a 0, `save` con `final: true`;
    - «Entregar» → confirmar → `final: true` y «Entregado.»;
    - en tarea no hay reloj y está «Guardar y seguir otro día».
  - `ExamsPage`: una tarea cerrada sin hacer sale «No entregada»; un examen, «No presentado».
- [ ] **Step 2: Ejecutar** esas pruebas → FAIL.
- [ ] **Step 3: Implementar.** `ExerciseView` pasa a `SheetTable` lo que necesita, sin cambiar su comportamiento.
- [ ] **Step 4: Ejecutar** `npm test` → PASS; `tsc` limpio.
- [ ] **Step 5: Commit** `git commit -m "Exámenes y tareas: el alumnado los hace"`

### Task 7: Resultados, examen corregido y nota de la evaluación (profesorado)

**Files:**
- Modify:
  - `src/teacher/ExamResultsPage.tsx`;
  - `src/teacher/CorrectedExam.tsx`, que pasa a enseñar los ejercicios guardados casilla a casilla;
  - `src/teacher/EvaluationGrades.tsx`;
  - `src/teacher/StudentPage.tsx` y `src/teacher/StudentAside.tsx` (lista de exámenes y tareas; «Ver examen» abre `CorrectedExam`);
  - `src/teacher/GroupOverview.tsx` y `src/teacher/exportGroup.ts`, si leen PPM de exámenes.
- Test: `tests/unit/ExamResultsPage.test.tsx`, `tests/unit/EvaluationGrades.test.tsx`, `tests/unit/StudentPage.test.tsx`, `tests/unit/GroupOverview.test.tsx`, `tests/unit/exportGroup.test.ts` (se adaptan), `tests/unit/CorrectedExam.test.tsx` (nuevo)

**Interfaces:**
- Consumes: Task 5 (`Exam`, `Attempt`, `StudentExamRow`, `ABSENT_LABEL`), Task 2 (`DrawnExercise`, `ExerciseOutcome`).
- Produces:
  - `CorrectedExam({ attempt })`:
    - por cada ejercicio, `Statement` de `draw[k].view` y `SheetTable` en solo lectura con las respuestas;
    - estados de `results[k].cells`, con los colores de la práctica;
    - debajo de cada casilla mal o vacía, «Solución: …», con `expected` en el formato de la casilla;
    - la nota de cada ejercicio y la del examen.
  - `ExamResultsPage`:
    - una fila por estudiante: estado, nota, nota a mano con motivo, «Reabrir» con motivo, «Ver corregido»;
    - las medias de la clase: presentados, aprobados y media.
  - `EvaluationGrades`: columnas de exámenes y tareas («Tarea: …» en la cabecera) y nota final con el método. «No presentado» y «No entregada» según el tipo.

- [ ] **Step 1: Escribir las pruebas.**
  - `CorrectedExam`, con un intento hecho con `drawExercises` y `gradeDrawn` sobre R1 de rentas, con `f: '4,6299'`:
    - la casilla `f` sale en rojo con «Solución: 4,4518»;
    - `V0` vacía sale con su solución;
    - nota del ejercicio «0,00».
  - `ExamResultsPage`:
    - un intento entregado con nota 6,25 sale «6,25»;
    - una nota a mano de 0 sale «0» con su motivo;
    - una tarea sin hacer y cerrada sale «No entregada».
  - `EvaluationGrades`: un examen 8 (peso 1) y una tarea 5 (peso 3), ponderada → 5,75.
- [ ] **Step 2: Ejecutar** esas pruebas → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutar** `npm test` → PASS; `tsc` limpio; `npm run lint` sin errores.
- [ ] **Step 5: Commit** `git commit -m "Exámenes y tareas: resultados, corregido y nota"`

### Task 8: Extremo a extremo, guía y comprobación final

**Files:**
- Modify:
  - `tests/e2e/exams.spec.ts`, que se reescribe;
  - `docs/instalacion.md`: las funciones de examen ya usan el catálogo, así que hay que volver a subirlas cada vez que cambie un generador; se quitan la nota por pulsaciones y «Nota» de la Administración; se explican exámenes y tareas.

- [ ] **Step 1: Escribir la prueba e2e**, siguiendo `tests/e2e/rentas.spec.ts`:
  1. El docente crea un examen de 30 minutos con «Valor actual de una renta» ×1 y «Capitalización simple» ×1, con la nota visible.
  2. La alumna lo abre: ve «Ejercicio 1 de 2», el reloj y la calculadora, y no ve «Comprobar».
  3. Escribe la solución de cada casilla. La solución se calcula en la prueba con `drawExercises` regenerando con la semilla, que la prueba lee como admin de `exam_attempts.draw`.
  4. Entrega y ve «10».
  5. El docente abre los resultados, ve «10» y abre el corregido, todo en verde.
  6. El docente pone una tarea, la alumna guarda a medias, sale y vuelve: sus respuestas siguen ahí.
- [ ] **Step 2: Ejecutar** `npm run e2e` (con Supabase local y `functions serve`) → PASS.
- [ ] **Step 3: Ejecutar todo:** `npm test && npm run lint && npm run build && npx supabase test db && npm run test:integration` → PASS.
- [ ] **Step 4: Commit** `git commit -m "Exámenes y tareas: prueba de extremo a extremo y guía"`

Después de fusionar en `main` (con permiso de la responsable):
1. aplicar la migración en producción (`npx supabase db push`, en el entorno «finan-rey»), avisando antes de que borra los exámenes de mecanografía;
2. subir `exam-start` y `exam-submit`;
3. volver a publicar la web en el entorno «meca».
