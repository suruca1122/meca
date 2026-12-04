# Meca-Rey · Plan 3: Configuración de la nota, exámenes y notas — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Los exámenes cuentan de verdad.
- El administrador fija los valores de la nota del centro y puede aplicarlos a grupos ya creados.
- Cada profesor ajusta la nota de su grupo por evaluación, con un simulador.
- El profesor crea exámenes y ve los resultados: corrige notas a mano, reabre exámenes y ve cada examen corregido.
- El alumno hace sus exámenes con el reloj del servidor y ve sus notas.

**Architecture:**
- La configuración de la nota vive en la base de datos:
  - `grade_defaults`: los valores del centro, una fila por nivel y evaluación;
  - columnas nuevas en `evaluations`: la copia de cada grupo.
  Un disparador copia los valores del centro en cada evaluación nueva.
- El motor de escritura pasa a `supabase/functions/_shared/engine.ts`, como `grade.ts`, para que el servidor corrija los exámenes con el mismo código que la web. `src/practice/engine.ts` lo reexporta.
- Dos funciones del servidor nuevas:
  - `exam-start` registra la hora de inicio y devuelve el texto, que el alumno no puede leer antes.
  - `exam-submit` recibe el registro de pulsaciones (guardado automático y entrega), recorta lo que pase de la hora límite según el reloj del servidor y calcula pulsaciones, errores y PPM.
  El alumno no puede escribir en las tablas de intentos.
- La nota de cada examen se calcula con `gradeExercise` (de `grade.ts`) a partir de las PPM y los errores que guardó el servidor, y de la configuración **actual** de la evaluación. La nota de la evaluación se calcula con `evaluationGrade` (función pura nueva en `grade.ts`).

**Tech Stack:** el de los planes 1 y 2. Sin dependencias nuevas.

**Spec:** `docs/superpowers/specs/2026-12-03-meca-rey-design.md`, apartados 5.1–5.4 y 10.2 («Exámenes a prueba de manipulación»). Bocetos 5 (configuración de la nota del grupo) y 7 (valores del centro) en `bocetos/Meca-Rey-bocetos.pdf`.

## Decisiones de este plan (la responsable puede cambiarlas)

1. **La nota sigue a la configuración actual.** Si el profesor cambia la tabla después de un examen, las notas de ese examen se recalculan con la tabla nueva. Lo que no cambia nunca es lo que midió el servidor (pulsaciones, errores, tiempo y PPM).
2. **PPM del examen:** pulsaciones ÷ minutos entre la primera y la última pulsación, igual que en la práctica. Solo cuentan las pulsaciones dentro del tiempo máximo, medido por el servidor desde que empezó el examen.
3. **Franja del examen:** el alumno puede **empezar** entre la apertura y el cierre, y desde que empieza tiene el tiempo máximo completo, aunque se pase del cierre. Las horas se introducen en hora de Madrid.
4. **Guardado automático:** durante el examen, lo escrito se envía al servidor cada 15 s y al salir de la ventana. Si el alumno cierra el navegador o se va la luz, al acabar su tiempo cuenta lo último que llegó al servidor. El profesor puede reabrirle el examen.
5. **Reabrir:**
   - Reabrir da a ese alumno un intento nuevo que puede empezar en cualquier momento, aunque la franja ya haya cerrado.
   - El intento anterior no se borra: queda anulado y visible para el profesor.
   - Sirve también para el alumno que no se presentó.
6. **Notas a mano:** el profesor puede poner una nota a mano a cualquier alumno en un examen, con un motivo obligatorio. Sirve también para el «No presentado» (por ejemplo, un 1). La nota a mano manda sobre la calculada y queda en el registro de cambios.
7. **No presentado:** no cuenta para la nota de la evaluación hasta que el profesor le reabra el examen o le ponga una nota a mano.
8. **Métodos para la nota de la evaluación:** media, mejor nota, última nota (la del examen que se abrió más tarde) y media ponderada. En la ponderada, si los pesos de los exámenes que cuentan no suman 100, se reparten en proporción.
9. **Borrar teclas en los exámenes:** no se permite por defecto. Si el profesor lo permite, un carácter borrado cuenta igualmente como pulsación, igual que en la práctica.
10. **El texto del examen se copia al crearlo.** Si después se edita o se borra el texto propio, o cambia la lección, el examen no cambia.
11. **El profesor decide en cada examen si los alumnos ven la nota** (decisión de la responsable).
    - Casilla «Los alumnos ven su nota» al crear el examen, desmarcada por defecto. Así el profesor revisa antes de enseñarla.
    - Se puede cambiar en cualquier momento desde los resultados del examen, con el botón «Mostrar la nota a los alumnos» u «Ocultar la nota a los alumnos».
    - Mientras está oculta, el alumno solo ve «Examen entregado. Tu profesor/a te dirá la nota.».
    - **Se protege en la base de datos, no solo en la pantalla.** Si la nota está oculta, el alumno no puede leer sus PPM ni sus errores, ni las notas a mano. Si pudiera leerlos, podría calcular la nota con la tabla de la evaluación.
    - El alumno no ve la nota de la evaluación: eso lo decide el profesor en el plan 4.
12. **Aplicar los valores del centro a grupos ya creados:** se sustituye la tabla y la resta por error de cada evaluación del grupo, pero no el método de la nota de la evaluación. El aviso al profesor es una línea en el registro de cambios. Los avisos visibles llegan con el panel del plan 4.
13. **Comprobación de progresividad** (avisa, no impide guardar):
    - Dentro de una evaluación, cada nota pide más PPM que la anterior y no perdona más errores que la anterior.
    - En la pantalla del administrador, además, cada evaluación pide más que la anterior en cada nota, y cada nivel más que el inferior.
14. **Se deja para más adelante:** copiar la configuración de otro grupo. Es una [propuesta] de la spec, y de momento se puede copiar a mano.

## Global Constraints

- Toda la interfaz en español de España; decimales con coma (6,4); fechas `dd/mm/aaaa` y horas `hh:mm` en hora de Madrid (`Europe/Madrid`).
- PPM = **pulsaciones** por minuto. Las notas se guardan y se calculan con dos decimales; nunca bajan de 1 ni suben de 10 (`gradeExercise`).
- **El reloj y la medida de los exámenes son del servidor.**
  - El navegador nunca escribe en `exam_attempts`, y la tabla de textos de examen no la lee el alumno.
  - Las horas de inicio y límite las pone la base de datos (`now()`).
- Se compara el carácter escrito (`event.key`), nunca la tecla física (motor de `_shared/engine.ts`).
- `supabase/functions/_shared/engine.ts` y `grade.ts` no importan nada: los usan Vite y Deno.
- Cada tabla nueva lleva **permisos explícitos** (ver `20261203000005_explicit_grants.sql`); `anon` no recibe nada.
- Nunca se borra nada automáticamente. Un examen solo se puede borrar a mano y si nadie lo ha empezado. Los intentos y las notas a mano no se borran nunca.
- Funciones de datos con el cliente de Supabase como último parámetro opcional (`db: SupabaseClient = supabase`).
- La marca «Meca-Rey» y «IES Rey Don García · Departamento de Administración» en todas las pantallas, la del examen incluida.
- Las funciones del servidor siguen el patrón de `set-active`: `serviceClient()`, `getCaller()`, `json()`, mensajes de error en español y sin dependencias.

## Review Focus

1. **Se cierra el navegador a mitad de examen.** Al pasar la hora límite, el intento cuenta como entregado con lo último guardado. No se queda «en curso» para siempre. Pruebas en las tareas 1 y 4.
2. **Un alumno manipula el reloj o el registro:**
   - pulsaciones con tiempos posteriores al límite;
   - tiempos que no avanzan o que retroceden;
   - más tiempo del que ha pasado según el servidor;
   - entregar dos veces;
   - empezar fuera de la franja o un examen de otro grupo.
   El servidor recorta, rechaza o ignora en cada caso. Pruebas en las tareas 1 y 4.
3. **Franja en hora de Madrid con cambio de hora.** Una franja «29/03/2027 10:00–11:00» introducida en Madrid abre a las 08:00 UTC (horario de verano). Pruebas en la tarea 5.
4. **El profesor cambia la tabla después del examen, o los pesos no suman 100.** Las notas se recalculan con la tabla nueva y los pesos se reparten en proporción. Pruebas en la tarea 1.
5. **No presentado y reabrir después del cierre.** El ausente no cuenta en la media. Tras reabrirle el examen puede hacerlo aunque la franja haya cerrado, y su intento anterior queda anulado. Pruebas en las tareas 1 y 4.

---

### Task 1: Motor compartido, nota de la evaluación y corrección de exámenes

**Files:**
- Create: `supabase/functions/_shared/engine.ts` (contenido actual de `src/practice/engine.ts`), `supabase/functions/_shared/exam.ts`
- Modify:
  - `src/practice/engine.ts`: queda en `export * from '@shared/engine';`.
  - `supabase/functions/_shared/grade.ts`.
  - `tsconfig.app.json`: añadir `engine.ts` y `exam.ts` al `include`.
- Test: `tests/unit/evaluation-grade.test.ts`, `tests/unit/progressive.test.ts`, `tests/unit/exam-replay.test.ts` (y las pruebas del motor siguen pasando sin tocarlas)

**Interfaces:**
- Produces, en `grade.ts`:
  - `type EvalMethod = 'mean' | 'best' | 'last' | 'weighted'`.
  - `type ExamGrade = { grade: number | null; weight: number; opensAt: string }`. `null` = no presentado.
  - `evaluationGrade(exams: ExamGrade[], method: EvalMethod): number | null`. Ignora los `null` y devuelve `null` si no queda ninguno. «Última» es la del `opensAt` mayor. Redondea a 2 decimales.
  - `progressionWarnings(cfg: GradeConfig): string[]`. Devuelve uno de estos mensajes por cada fallo:
    - «La nota N pide las mismas PPM o menos que la nota N-1»;
    - «La nota N perdona más errores que la nota N-1».
  - `crossWarnings(rows: { label: string; cfg: GradeConfig }[]): string[]`. Avisa cuando, en alguna nota, una fila no pide más PPM que la anterior. Mensaje: «<label> pide menos o igual que <label anterior> en la nota N».
- Produces, en `exam.ts`:
  - `type KeyLog = [key: string, t: number][]`, con `t` en ms desde el inicio del examen.
  - `type ExamMeasure = { keystrokes: number; errors: number; durationMs: number; ppm: number; typed: string; marks: ('ok' | 'error')[]; finished: boolean }`.
  - `validateLog(log: unknown): KeyLog | null`. Es `null` si:
    - no es un array, o tiene más de 50 000 entradas;
    - alguna clave no es Enter, Backspace o un solo carácter;
    - algún `t` no es un entero ≥ 0, o es menor que el anterior.
  - `measureExam(text: string, log: KeyLog, opts: { allowBackspace: boolean; limitMs: number }): ExamMeasure`.
    - Aplica el motor solo a las entradas con `t ≤ limitMs`.
    - `durationMs` = max(1000, último t − primer t). `ppm` con un decimal.
    - Sin pulsaciones: `keystrokes` 0, `ppm` 0 y `durationMs` 0.

- [ ] **Step 1: Escribe las pruebas que fallan.**
  - `evaluation-grade.test.ts`:
    - `'media ignora los no presentados'`: [6, null, 8] → 7.
    - `'mejor nota'`: [5,5; 7,25] → 7,25.
    - `'última es la del examen que abre más tarde, no la del orden de la lista'`.
    - `'ponderada reparte los pesos en proporción si no suman 100'`: notas 4 y 8 con pesos 30 y 30 → 6. Con pesos 30 y 70 → 6,8.
    - `'todos no presentados → null'`.
  - `progressive.test.ts`:
    - `'la tabla por defecto de cada nivel y evaluación no da avisos'`: recorre las 9 de `DEFAULT_MIN_PPM`.
    - `'avisa si una nota pide menos PPM que la anterior'`: minPpm[5] = 100 < minPpm[4] = 120 → contiene «La nota 6 pide las mismas PPM o menos que la nota 5».
    - `'avisa si una nota perdona más errores'`.
    - `'crossWarnings avisa si la 2ª evaluación pide menos que la 1ª'`.
  - `exam-replay.test.ts`:
    - `'mide pulsaciones, errores y PPM'`: texto `'asdf'`, log `[['a',0],['s',1000],['x',2000],['f',3000]]` → keystrokes 4, errors 1, durationMs 3000, ppm 80.
    - `'ignora las pulsaciones después del límite'`: limitMs 2000 → keystrokes 3.
    - `'sin borrar, Backspace no hace nada'`.
    - `'validateLog rechaza tiempos que retroceden, claves largas y no arrays'`.
    - `'sin pulsaciones: 0 PPM'`.
- [ ] **Step 2: Ejecútalas.** `npx vitest run tests/unit/evaluation-grade.test.ts tests/unit/progressive.test.ts tests/unit/exam-replay.test.ts` → FAIL.
- [ ] **Step 3: Mueve el motor e implementa** `evaluationGrade`, `progressionWarnings`, `crossWarnings`, `validateLog` y `measureExam`.
- [ ] **Step 4: Ejecuta las pruebas.** `npm test` → PASS, también las 12 del motor. `npm run build` → sin errores.
- [ ] **Step 5: Haz commit.** `git commit -m "Motor compartido con el servidor, nota de la evaluación y corrección de exámenes"`

### Task 2: Base de datos de la configuración de la nota

**Files:**
- Create: `supabase/migrations/20261205000001_grade_config.sql`, `supabase/tests/database/06_grade_config.test.sql`
- Modify: `supabase/tests/database/04_grants.test.sql`

**Interfaces:**
- Produces:
  - Tabla `grade_defaults`:
    - columnas `level level_t`, `ordinal int` (1–3), `min_ppm int[]`, `allowed_errors int[]`, `penalty numeric(4,2)` y `updated_at`;
    - clave primaria `(level, ordinal)`;
    - checks: los dos arrays con 10 valores; PPM entre 1 y 1500; errores entre 0 y 100; penalty entre 0 y 10;
    - sembrada con las 9 filas de la spec (5.1), con errores `{12,11,10,9,8,7,6,5,4,3}` y penalty 0,5.
  - Columnas nuevas en `evaluations`, con los mismos checks que `grade_defaults`:
    - `min_ppm int[]`, `allowed_errors int[]`, `penalty numeric(4,2)`;
    - `method text`: `'mean' | 'best' | 'last' | 'weighted'`, por defecto `'mean'`;
    - `customized boolean` (por defecto `false`).
  - Disparadores sobre `evaluations`:
    - `copy_grade_defaults` (before insert): rellena la configuración desde `grade_defaults` según el nivel del grupo y el ordinal (> 3 usa el 3).
    - `mark_customized` (before update): pone `customized = true` cuando un profesor (no el administrador ni la clave maestra) cambia `min_ppm`, `allowed_errors` o `penalty`.
  - Relleno de las evaluaciones ya existentes desde `grade_defaults`, dejando `customized = false`.
  - RPC `reset_evaluation_to_defaults(eid uuid)`: solo el profesor del grupo o el administrador. Copia los valores del centro, pone `customized = false` y escribe `'evaluation.reset'` en `audit_log`.
  - RPC `apply_defaults_to_groups(gids uuid[])`: solo el administrador. Copia en todas las evaluaciones de esos grupos, pone `customized = false` y escribe `'grade_defaults.applied'` por grupo, con el profesor en `details`.
  - Permisos:
    - `grade_defaults`: select para `authenticated`; update solo para el administrador (política); todo para `service_role`.
    - `evaluations` sigue con select y update.
    - Execute de las dos RPC para `authenticated`.

- [ ] **Step 1: Escribe las pruebas pgTAP que fallan** (`06_grade_config.test.sql`):
  - Un grupo nuevo de Grado Medio recibe en su 2ª evaluación `{60,75,90,105,120,135,150,170,185,200}` y penalty 0,5.
  - El profesor cambia la tabla de su evaluación → `customized = true`.
  - El profesor no puede cambiar la evaluación de otro grupo (0 filas).
  - El alumno lee la configuración de su evaluación, pero no puede cambiarla.
  - `reset_evaluation_to_defaults` devuelve los valores del centro y `customized = false`. Un profesor ajeno recibe 42501.
  - Un profesor no puede cambiar `grade_defaults`; el administrador sí.
  - `apply_defaults_to_groups` por un profesor → 42501. Por el administrador → copia y deja `'grade_defaults.applied'` en el registro.
  - Un array de 9 valores se rechaza (23514).
- [ ] **Step 2: Ejecútalas.** `npx supabase db reset && npm run test:db` → FAIL.
- [ ] **Step 3: Escribe la migración.** Las RPC con `security definer set search_path = public`.
- [ ] **Step 4: Ejecútalas.** `npx supabase db reset && npm run test:db` → PASS. Añade a `04_grants` la fila de `grade_defaults` (`authenticated`: SELECT, UPDATE; `anon`: nada).
- [ ] **Step 5: Haz commit.** `git commit -m "Valores de la nota del centro y configuración de cada evaluación"`

### Task 3: Base de datos de los exámenes

**Files:**
- Create: `supabase/migrations/20261205000002_exams.sql`, `supabase/tests/database/07_exams.test.sql`
- Modify: `supabase/tests/database/04_grants.test.sql`

**Interfaces:**
- Produces:
  - `exams`:
    - `id`; `evaluation_id` (fk); `group_id`, que pone un disparador desde la evaluación;
    - `title text` (1–120); `source text`: `'lesson' | 'custom'`; `lesson_number`, `exercise_number` y `custom_text_id` (nulos según `source`);
    - `time_limit_s int` (30–3600); `opens_at` y `closes_at timestamptz` (`closes_at > opens_at`);
    - `weight numeric(5,2)` (0–100, por defecto 0); `allow_backspace boolean` (por defecto `false`); `show_grade boolean` (por defecto `false`);
    - `created_by` (por defecto `auth.uid()`) y `created_at`.
  - `exam_texts (exam_id pk fk on delete cascade, body text 1–20000)`: el texto copiado. Solo lo leen el profesor del grupo y el administrador.
  - `exam_attempts`:
    - `id`, `exam_id`, `student_id`, `group_id`;
    - `started_at` y `deadline timestamptz`, puestos por el servidor;
    - `submitted_at`; `key_log jsonb` (por defecto `'[]'`); `typed text`;
    - `keystrokes`, `errors` y `duration_ms int`; `ppm numeric(9,1)`;
    - `left_window jsonb` (array de ms); `voided_at` y `voided_by`.
    - Índice único parcial `(exam_id, student_id) where voided_at is null`.
  - `exam_reopens (id, exam_id, student_id, reopened_by default auth.uid(), reason text 1–300, created_at, used_at)`.
  - `exam_grade_overrides (id, exam_id, student_id, grade numeric(4,2) 1–10, reason text 1–300, set_by default auth.uid(), created_at)`. Cuenta la última de cada alumno.
  - Políticas:
    - `exams`: select para el profesor del grupo, el administrador y los alumnos del grupo. Insert y update para el profesor del grupo y el administrador. Delete para los mismos, solo si no hay intentos (por eso el examen no lleva `on delete cascade` hacia los intentos).
    - `exam_attempts`: select para el profesor del grupo y el administrador. El propio alumno solo lo lee **si el examen tiene `show_grade`**. Para saber si ya hizo un examen con la nota oculta, usa la RPC `my_exam_status(exam_ids uuid[])` (security definer), que devuelve `(exam_id, started_at, deadline, submitted_at, voided)` sin medidas. **Sin insert ni update para `authenticated`**: solo `service_role`.
    - `exam_reopens`: insert y select para el profesor del grupo y el administrador; select también para el propio alumno.
    - `exam_grade_overrides`: insert y select para el profesor del grupo y el administrador. El propio alumno solo lo lee si el examen tiene `show_grade`.
  - Disparadores:
    - `exams_set_group`;
    - `log_grade_override` → `audit_log` `'exam.grade_overridden'`, con nota, motivo y alumno;
    - `log_reopen` → `'exam.reopened'`.
  - Permisos explícitos:
    - `authenticated`: exams S,I,U,D; exam_texts S,I,U; exam_attempts S; exam_reopens S,I; exam_grade_overrides S,I.
    - `service_role`: todo.

- [ ] **Step 1: Escribe las pruebas pgTAP que fallan** (`07_exams.test.sql`):
  - El profesor crea un examen en su evaluación y `group_id` se rellena solo.
  - El profesor no crea exámenes en la evaluación de otro grupo (42501).
  - El alumno ve el examen de su grupo, pero no su `exam_texts` (0 filas).
  - El alumno no puede insertar en `exam_attempts` (42501).
  - Con un intento en curso no se puede borrar el examen.
  - No puede haber dos intentos no anulados del mismo alumno.
  - La nota a mano queda en el registro con su motivo, y no se admite un motivo vacío.
  - Con `show_grade = false` el alumno no ve su intento (0 filas) ni su nota a mano, pero `my_exam_status` sí le dice que lo entregó. Con `show_grade = true` ve su intento.
  - El alumno de otro grupo no ve el examen.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Escribe la migración.**
- [ ] **Step 4: Ejecútalas.** `npx supabase db reset && npm run test:db` → PASS, con `04_grants` ampliado.
- [ ] **Step 5: Haz commit.** `git commit -m "Tablas de exámenes, intentos, reaperturas y notas a mano"`

### Task 4: Funciones del servidor `exam-start` y `exam-submit`

**Files:**
- Create: `supabase/functions/exam-start/index.ts`, `supabase/functions/exam-submit/index.ts`, `tests/integration/exams.test.ts`

**Interfaces:**
- Consumes: `validateLog` y `measureExam` (tarea 1); tablas de la tarea 3; `getCaller`, `json`, `readBody`, `serviceClient` y `Db`.
- Produces:
  - `POST exam-start {examId}`:
    - Respuesta 200: `{ attemptId, text, deadline, serverNow, allowBackspace, title }`.
    - Solo un alumno activo matriculado en el grupo del examen.
    - Puede empezar si:
      - `opens_at ≤ now() ≤ closes_at` y no tiene intento no anulado; **o**
      - tiene una reapertura sin usar. Entonces se anula su intento anterior y la reapertura se marca usada.
    - Si ya tiene un intento en curso (sin entregar y antes del límite), devuelve **ese mismo intento** con lo que lleva guardado (`keyLog`) para continuar, sin reiniciar el reloj.
    - `deadline = now() + time_limit_s`.
    - Errores (403 / 409): «Este examen aún no está abierto», «Este examen ya está cerrado», «Ya has hecho este examen», «No tienes permiso para hacer esto».
  - `POST exam-submit {attemptId, keyLog, leftWindow, final}`:
    - Solo el dueño del intento, que no esté anulado ni entregado.
    - Calcula `limitMs = min(time_limit_s·1000, now() − started_at + 2000)`.
    - Guarda `key_log`, `typed`, `keystrokes`, `errors`, `duration_ms`, `ppm` y `left_window`.
    - Pone `submitted_at = now()` si `final` es `true` o si `now() > deadline + 30 s`.
    - Respuesta 200:
      - si el examen tiene `show_grade`: `{ submitted, gradeVisible: true, keystrokes, errors, ppm, grade }`, con `grade` calculada con la configuración actual de la evaluación;
      - si no: `{ submitted, gradeVisible: false }`, sin medidas.
    - Errores: 400 «El registro de pulsaciones no es válido», 409 «Este examen ya está entregado».
  - Regla de lectura, usada por la web en la tarea 5: un intento sin `submitted_at` cuyo `deadline` ya pasó **cuenta como entregado** con lo último guardado.

- [ ] **Step 1: Escribe las pruebas de integración que fallan** (`exams.test.ts`, mismo arranque que `practice.test.ts`; los exámenes se crean con el cliente de la profesora):
  - `'el alumno empieza un examen abierto y recibe el texto y la hora límite del servidor'`.
  - `'no puede empezar antes de que abra ni después de que cierre'`.
  - `'entrega: el servidor mide pulsaciones, errores y PPM y devuelve la nota'`.
  - `'las pulsaciones con tiempo mayor que el transcurrido según el servidor no cuentan'`: el log dice 600 000 ms a los 2 s → solo cuentan las de t ≤ ~4000.
  - `'no puede entregar dos veces'` → 409.
  - `'con la nota oculta, la entrega no devuelve medidas ni nota'`.
  - `'no puede empezar un examen de otro grupo'` → 403.
  - `'empezar otra vez continúa el mismo intento sin reiniciar el reloj'`.
  - `'con una reapertura puede repetirlo aunque haya cerrado, y el intento anterior queda anulado'`.
  - `'un registro con tiempos que retroceden se rechaza'` → 400.
- [ ] **Step 2: Ejecútalas** con las funciones servidas: `npm run test:integration` → FAIL.
- [ ] **Step 3: Implementa las dos funciones.**
- [ ] **Step 4: Ejecútalas.** `npm run test:integration` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Funciones del servidor para empezar y entregar exámenes"`

### Task 5: Capa de datos de nota y exámenes; nota estimada con la tabla del grupo

**Files:**
- Create: `src/data/grading.ts`, `src/data/exams.ts`, `src/lib/madrid.ts`
- Modify: `src/practice/estimate.ts`, `src/student/context.ts`
- Test: `tests/unit/madrid.test.ts`, `tests/unit/estimate.test.ts` (ampliado), `tests/unit/exam-status.test.ts`, `tests/integration/grading.test.ts`

**Interfaces:**
- Produces, en `madrid.ts`:
  - `madridToIso(date: 'aaaa-mm-dd', time: 'hh:mm'): string`.
  - `isoToMadrid(iso): { date, time }`.
  - `todayInMadrid(): string`.
- Produces, en `grading.ts`:
  - `type EvaluationConfig = { id, groupId, ordinal, name, startsOn, endsOn, config: GradeConfig, method: EvalMethod, customized: boolean }`.
  - `listEvaluations(groupId)`, `saveEvaluationConfig(id, { config, method })`, `resetEvaluation(id)`.
  - `listDefaults(level): GradeConfig[]` (3 evaluaciones), `saveDefaults(level, cfgs: GradeConfig[])`.
  - `applyDefaultsToGroups(groupIds)`.
- Produces, en `exams.ts`:
  - `type Exam = { id, evaluationId, groupId, title, source, lessonNumber?, exerciseNumber?, customTextId?, timeLimitS, opensAt, closesAt, weight, allowBackspace, showGrade }`.
  - `setShowGrade(examId, show: boolean)`.
  - `type NewExam = Omit<Exam, 'id' | 'groupId'> & { body: string }`.
  - `listExams({ groupId } | { evaluationId })`, `createExam(e: NewExam)` (inserta en `exams` y en `exam_texts`), `deleteExam(id)`, `getExamText(id)`.
  - `type StudentExamRow = { student: Person; attempt: Attempt | null; override: { grade, reason } | null; status: 'pending' | 'in_progress' | 'submitted' | 'absent'; grade: number | null }`.
  - `examResults(exam, students, cfg: GradeConfig): Promise<StudentExamRow[]>`, que se apoya en la función pura `examStatus(attempt, exam, now)`:
    - `'submitted'`: tiene `submitted_at`, o el `deadline` ya pasó.
    - `'in_progress'`: intento antes del `deadline`.
    - `'absent'`: sin intento y con la franja cerrada.
    - `'pending'`: sin intento y con la franja aún sin cerrar.
    - `grade`: la nota a mano si la hay; si no, `gradeExercise(ppm, errors, cfg)`; si el estado es `'absent'` o `'pending'`, `null`.
  - `reopenExam(examId, studentId, reason)`, `overrideGrade(examId, studentId, grade, reason)`.
  - `startExam(examId)`, `submitExam(attemptId, keyLog, leftWindow, final)`.
  - `listMyExams(): Promise<{ exam: Exam; status; grade: number | null }[]>`. El estado sale de `my_exam_status`; `grade` es `null` si el examen no tiene `showGrade`.
- Modify: `currentConfig(evaluations: { ordinal, startsOn, endsOn, config }[], today)` devuelve la `config` de la evaluación en curso. `StudentContext` gana `exams`, el resultado de `listMyExams`.

- [ ] **Step 1: Escribe las pruebas que fallan.**
  - `madrid.test.ts`:
    - `madridToIso('2027-03-29','10:00')` → `'2027-03-29T08:00:00.000Z'`.
    - `madridToIso('2026-12-04','10:00')` → `'2026-12-04T09:00:00.000Z'`.
    - `isoToMadrid` es la inversa.
  - `exam-status.test.ts`: los cuatro estados, y `'la nota a mano manda sobre la calculada'`.
  - `estimate.test.ts`: `'usa la tabla guardada de la evaluación en curso'`.
  - `grading.test.ts` (integración):
    - El profesor guarda la tabla y la lee de vuelta con `customized = true`.
    - `resetEvaluation` la devuelve a los valores del centro.
    - El administrador guarda valores del centro, los aplica a un grupo y el grupo los recibe.
    - `createExam` guarda el texto y el alumno no puede leerlo con `getExamText`.
    - `listMyExams` no da la nota mientras `showGrade` es `false`, y sí cuando el profesor la muestra con `setShowGrade`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.** `madridToIso` sin dependencias: prueba los desfases +01:00 y +02:00 y se queda con el que, vuelto a Madrid con `Intl.DateTimeFormat`, da la misma fecha y hora.
- [ ] **Step 4: Ejecútalas.** `npm test` y `npm run test:integration` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Datos de la nota y de los exámenes, y nota estimada con la tabla del grupo"`

### Task 6: Profesor: configuración de la nota (boceto 5)

**Files:**
- Create: `src/teacher/GradeConfigPage.tsx`, `src/teacher/GradeTable.tsx`, `src/teacher/GradeSimulator.tsx`
- Modify: `src/App.tsx`, `src/teacher/GroupHeader.tsx`, `src/index.css`
- Test: `tests/unit/GradeSimulator.test.tsx`, `tests/unit/GradeConfigPage.test.tsx`

**Interfaces:**
- Consumes: `listEvaluations`, `saveEvaluationConfig`, `resetEvaluation`, `gradeExercise`, `formatGrade` y `progressionWarnings`.
- Produces:
  - Ruta `/profesor/grupo/:groupId/nota` (profesor y administrador). Enlace «Configuración de la nota» en `GroupHeader`.
  - `GradeConfigPage`:
    - Cabecera con «← <nombre del grupo>» y pestañas «1ª evaluación», «2ª evaluación» y «3ª evaluación». Se abre en la evaluación en curso.
    - Tarjetas 1–10 con «Pulsaciones/min» y «Errores sin restar».
    - «Resta por cada error de más» y «Nota de la evaluación», un selector con «Media», «Mejor nota», «Última nota» y «Media ponderada».
    - Los avisos de `progressionWarnings` en un `role="status"`.
    - Botones:
      - «Guardar configuración». Al guardar muestra «Configuración guardada».
      - «Volver a los valores del centro», con la confirmación «Se sustituirá la configuración de la Nª evaluación por la del centro.».
    - Si `customized` es `false`, la etiqueta «Con los valores del centro».
  - `GradeSimulator({ config })`:
    - Campos «PPM» y «Errores».
    - Muestra «Nota por PPM», «Errores de más (E − P permitidos = X × resta)» y «Nota final».
    - Debajo, «Con este resultado, el alumno aprobaría el examen.» o «…no aprobaría el examen.» (aprueba con 5 o más).
  - La tarjeta del escalón alcanzado por el simulador se resalta (`.grade-card.current`).

- [ ] **Step 1: Escribe las pruebas que fallan.**
  - `GradeSimulator.test.tsx`: `'145 PPM y 9 errores con la 2ª de Grado Medio dan 5,67'` (el ejemplo de la spec), y `'muestra si aprobaría'`.
  - `GradeConfigPage.test.tsx`, con datos inyectados:
    - `'guarda la tabla cambiada'`: `saveEvaluationConfig` recibe minPpm[0] = 65.
    - `'avisa si deja de ser progresiva'`.
    - `'volver a los valores del centro pide confirmación'`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.** Las funciones de datos se pasan como props opcionales con valor por defecto, como en `AddStudentDialog`.
- [ ] **Step 4: Ejecútalas.** `npm test` y `npm run build` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Configuración de la nota del grupo con simulador"`

### Task 7: Profesor: exámenes, resultados, corrección y reapertura

**Files:**
- Create: `src/teacher/ExamsSection.tsx`, `src/teacher/ExamDialog.tsx`, `src/teacher/ExamResultsPage.tsx`, `src/teacher/CorrectedExam.tsx`, `src/teacher/EvaluationGrades.tsx`
- Modify: `src/teacher/GradeConfigPage.tsx`, `src/App.tsx`
- Test: `tests/unit/ExamDialog.test.tsx`, `tests/unit/ExamResultsPage.test.tsx`, `tests/unit/EvaluationGrades.test.tsx`

**Interfaces:**
- Consumes: la tarea 5 (`listExams`, `createExam`, `deleteExam`, `examResults`, `reopenExam`, `overrideGrade`, `getExamText`, `madridToIso`, `isoToMadrid`), `listTexts` (los propios y los compartidos marcados para examen), `LESSONS`, `evaluationGrade` y `formatGrade`.
- Produces:
  - `ExamsSection`, debajo de la configuración. Muestra «Exámenes de la Nª evaluación» y una tabla con «Examen», «Texto», «Tiempo máx.», «Disponible» y, si el método es ponderado, «Peso». Debajo:
    - el botón «+ Nuevo examen»;
    - la nota «Un intento por alumno · se bloquea copiar y pegar · el profesor puede reabrir un examen.».
    Cada fila enlaza a `/profesor/examen/:examId`.
  - `ExamDialog`:
    - Campos: «Título»; «Texto», que se elige entre «Lección de serie» (lección y ejercicio) y «Texto propio» (lista); «Tiempo máximo (minutos)»; «Día», «Desde» y «Hasta»; «Peso (%)», solo si el método es ponderado; y las casillas «Permitir borrar» y «Los alumnos ven su nota» (las dos desmarcadas).
    - Valida que «Hasta» sea posterior a «Desde» («La hora de cierre debe ser posterior a la de apertura»).
    - Guarda con `createExam`, copiando el texto elegido en `body`.
  - `ExamResultsPage` (profesor del grupo y administrador):
    - Título y datos del examen.
    - Una tabla de alumnos con «Alumno», «Estado» («Sin empezar», «Haciéndolo», «Entregado» o «No presentado»), «PPM», «Errores», «Salidas de la ventana», «Nota» (con «(a mano)» si es nota a mano) y unas acciones:
      - «Ver examen» → `CorrectedExam`: el texto escrito con los errores marcados (`.typing-text`, `span.error`) y debajo el texto original.
      - «Reabrir» → diálogo con «Motivo».
      - «Poner nota» → diálogo con «Nota» (1–10, admite coma) y «Motivo».
    - Las acciones piden confirmación y escriben en el registro gracias a los disparadores.
    - Botón «Mostrar la nota a los alumnos» / «Ocultar la nota a los alumnos» (`setShowGrade`), con el estado actual en texto: «Los alumnos ven su nota» o «Solo tú ves la nota».
    - Botón «Borrar examen», solo si nadie lo ha empezado.
  - `EvaluationGrades`, en la página de configuración debajo de los exámenes: «Notas de la Nª evaluación». Una fila por alumno, una columna por examen y la columna «Nota final» (`evaluationGrade` con el método elegido). Los no presentados aparecen como «No presentado».

- [ ] **Step 1: Escribe las pruebas que fallan.**
  - `ExamDialog.test.tsx`:
    - `'crea un examen con un ejercicio de lección y la franja en hora de Madrid'`: `createExam` recibe `opensAt` = `madridToIso(día, desde)`, `body` = el texto del ejercicio, `allowBackspace: false` y `showGrade: false`.
    - `'no deja cerrar antes de abrir'`.
  - `ExamResultsPage.test.tsx`:
    - `'muestra estados y notas, con la nota a mano marcada'`.
    - `'poner nota exige motivo'`.
    - `'reabrir llama a reopenExam con el motivo'`.
    - `'mostrar la nota llama a setShowGrade y cambia el texto del estado'`.
  - `EvaluationGrades.test.tsx`: `'la nota final usa el método y deja fuera al no presentado'`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.**
- [ ] **Step 4: Ejecútalas.** `npm test` y `npm run build` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Exámenes del profesor: creación, resultados, notas a mano y reapertura"`

### Task 8: Administrador: valores de la nota del centro (boceto 7)

**Files:**
- Create: `src/admin/GradeDefaultsPage.tsx`
- Modify: `src/App.tsx`, `src/admin/AdminPage.tsx` (enlace «Valores de la nota»), `src/data/groups.ts` (`listGroups` devuelve también si alguna evaluación tiene `customized`)
- Test: `tests/unit/GradeDefaultsPage.test.tsx`

**Interfaces:**
- Consumes: `listDefaults`, `saveDefaults`, `applyDefaultsToGroups`, `listGroups`, `DEFAULT_MIN_PPM`, `progressionWarnings` y `crossWarnings`.
- Produces: ruta `/admin/nota` (solo administrador) con:
  - Pestañas «FP Básica», «Grado Medio» y «Grado Superior».
  - La tabla de las tres evaluaciones: filas «Pulsaciones/min» y «Errores sin restar» por evaluación, y columnas 1–10.
  - «Resta por cada error de más», una por nivel, que se guarda igual en sus tres evaluaciones.
  - Botones «Restaurar valores del programa» (vuelve a `DEFAULT_MIN_PPM` sin guardar) y «Guardar para todo el centro».
  - La tarjeta de progresividad: «Todo es progresivo», o la lista de avisos dentro de un nivel, entre evaluaciones y frente al nivel inferior y al superior.
  - La tarjeta «Aplicar a grupos que ya existen»: los grupos del nivel en el curso activo, con la etiqueta «Cambiado por el profesor» o «Con los valores del centro», y el botón «Aplicar a N grupos». Al pulsarlo pide confirmación y muestra «Se han aplicado los valores a N grupos».

- [ ] **Step 1: Escribe las pruebas que fallan** (`GradeDefaultsPage.test.tsx`, con datos inyectados):
  - `'guarda las tres evaluaciones del nivel'`.
  - `'avisa si la 2ª evaluación pide menos que la 1ª'`.
  - `'aplica a los grupos marcados tras confirmar'`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.**
- [ ] **Step 4: Ejecútalas.** `npm test` y `npm run build` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Valores de la nota del centro para el administrador"`

### Task 9: Alumno: hacer un examen y ver sus notas

**Files:**
- Create: `src/student/ExamPage.tsx`, `src/student/ExamsCard.tsx`, `src/practice/useExamClock.ts`
- Modify: `src/student/StudentHome.tsx`, `src/App.tsx`, `src/practice/TypingScreen.tsx` (props `showKeyboard`, `onKey` y `hideLiveGrade`)
- Test: `tests/unit/ExamPage.test.tsx`, `tests/unit/useExamClock.test.ts`, `tests/unit/ExamsCard.test.tsx`

**Interfaces:**
- Consumes: `startExam`, `submitExam`, `listMyExams` (tarea 5) y `formatGrade`.
- Produces:
  - `ExamsCard`, en el inicio del alumno: «Exámenes». Muestra:
    - los disponibles ahora, con el botón «Empezar examen»;
    - los próximos, con día y franja;
    - los hechos, con su nota si el profesor la muestra, o «Entregado».
  - Ruta `/alumno/examen/:examId`. `ExamPage`:
    1. Primero, una pantalla de aviso con el título, el tiempo máximo, si se permite borrar y estas normas: «Tienes un solo intento.», «No se puede copiar ni pegar.», «Si sales de esta ventana, tu profesor lo verá.». Botón «Empezar».
    2. Al empezar: `startExam` y luego `TypingScreen` sin teclado de ayuda ni nota estimada, con el reloj «Te quedan m:ss».
    3. Cada 15 s y en `visibilitychange`/`blur`, `submitExam(final: false)`. Las salidas de la ventana se apuntan en ms desde el inicio.
    4. Al terminar el texto, al pulsar «Entregar» (con confirmación) o al llegar a 0, `submitExam(final: true)`.
    5. Después, «Examen entregado». Si `gradeVisible`, también PPM, errores y la nota; si no, «Tu profesor/a te dirá la nota.».
  - Si `startExam` devuelve un intento en curso, se reconstruye lo escrito reaplicando su `keyLog`.
  - `useExamClock(deadline, serverNow)`: segundos que quedan, corregidos con el desfase entre el reloj del servidor y el del navegador.

- [ ] **Step 1: Escribe las pruebas que fallan.**
  - `useExamClock.test.ts`: `'corrige el desfase con el reloj del servidor'`: el navegador va 60 s adelantado y siguen quedando 180 s.
  - `ExamPage.test.tsx`, con `startExam` y `submitExam` inyectados y temporizadores falsos:
    - `'muestra las normas y empieza al pulsar Empezar'`.
    - `'guarda cada 15 s sin entregar'`.
    - `'al llegar a 0 entrega lo escrito'`.
    - `'apunta las salidas de la ventana'`.
    - `'continúa un intento en curso con lo ya escrito'`.
    - `'tras entregar muestra la nota'`.
    - `'con la nota oculta, tras entregar no muestra nota'`.
  - `ExamsCard.test.tsx`: `'separa disponibles, próximos y hechos'`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.**
- [ ] **Step 4: Ejecútalas.** `npm test` y `npm run build` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Exámenes del alumno con reloj del servidor y guardado automático"`

### Task 10: Prueba de extremo a extremo, publicación y guía

**Files:**
- Create: `tests/e2e/exams.spec.ts`
- Modify: `docs/instalacion.md`

**Interfaces:**
- Consumes: todo lo anterior, y `scripts/supabase-apply.mjs` del plan 2.

- [ ] **Step 1: Escribe la prueba e2e que falla.** Mismo arranque y forma de escribir que `practice.spec.ts`. Recorrido:
  1. La profesora abre «Configuración de la nota», cambia la PPM del 5 en la 1ª evaluación y guarda.
  2. Crea un examen con la lección 1, ejercicio 1, abierto desde hace 1 minuto, con 2 minutos de tiempo.
  3. El alumno ve «Empezar examen», lo hace y entrega. Ve «Examen entregado» y «Tu profesor/a te dirá la nota.».
  4. La profesora ve «Entregado» y la nota, abre «Ver examen», le pone una nota a mano con motivo y ve «(a mano)». Pulsa «Mostrar la nota a los alumnos».
  5. El alumno ve la nota a mano en «Exámenes» de su inicio.
  6. El administrador abre «Valores de la nota» y ve «Cambiado por el profesor» junto al grupo.
- [ ] **Step 2: Ejecútala.** `npm run e2e -- --trace off` → FAIL hasta que todo esté conectado.
- [ ] **Step 3: Pasa la batería completa.** `npm test`, `npm run test:db`, `npm run test:integration`, `npm run e2e -- --trace off` y `npm run build` → todo PASS.
- [ ] **Step 4: Publica.**
  1. `node scripts/supabase-apply.mjs jzxglevxpbibuqryjcqn --dry-run`: debe listar las dos migraciones nuevas. Luego aplícalas.
  2. Comprueba los permisos de las tablas nuevas con `information_schema.role_table_grants`, y que las evaluaciones existentes tienen `min_ppm`.
  3. Despliega `exam-start` y `exam-submit` con `npx supabase functions deploy <f> --use-api --yes --project-ref jzxglevxpbibuqryjcqn`.
  4. Publica la web con `./scripts/deploy-cloudflare.sh` (`CLOUDFLARE_ACCOUNT_ID=9fc04676d22bbe3148d9bd215ce473cf`).
- [ ] **Step 5: Actualiza `docs/instalacion.md`.**
  - Añade las dos funciones nuevas al paso 3.
  - Añade un apartado para el administrador: «Antes de los primeros exámenes, revisa los valores de la nota del centro».
- [ ] **Step 6: Haz commit y súbelo.** `git commit -m "Prueba de extremo a extremo de los exámenes y publicación"` y `git push`.
