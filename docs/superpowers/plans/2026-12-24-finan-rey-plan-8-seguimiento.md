# Finan-Rey · Plan 8: seguimiento del profesorado — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El profesorado sigue la práctica financiera de su grupo:
- un panel del grupo y una ficha por estudiante con ejercicios por bloque, nota media, precisión y pistas;
- prácticas que se abren casilla a casilla;
- «En clase ahora» con el ejercicio y las casillas de cada estudiante;
- un mapa de errores nuevo;
- el Excel con estos datos.

**Architecture:**
- Hoy el panel (`GroupOverview`), la ficha (`StudentPage`), «En clase ahora» (`LivePage`) y el Excel (`exportGroup`) son los de mecanografía heredados de meca-rey: leen `practice_results` (PPM, lecciones).
  - Este plan los cambia para que lean `exercise_practice`, la práctica de ejercicios del plan 2.
  - Los resultados de exámenes y tareas los lee de `exam_attempts`, del plan 7.
- La práctica guarda desde ahora lo que escribió el alumno y los ajustes del grupo (spec 10.2). Así una práctica se vuelve a generar y se enseña corregida con el `CorrectedExam` del plan 7.
- Dos módulos puros:
  - `src/teacher/practiceStats.ts`: cifras de un estudiante y del grupo;
  - `src/teacher/errorMap.ts`: qué casillas y qué fallos típicos falla más el grupo en cada ejercicio.
- «En clase ahora» conserva el canal y la presencia de meca-rey (`openLiveChannel`, `LiveProvider`). Cambia lo que se envía (`LiveStatus`) y cómo se enseña.

**Tech Stack:** React 19, TypeScript, Vite, Vitest + Testing Library, Supabase (Postgres, RLS, pgTAP, Realtime), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-finan-rey-design.md`, apartados 8, 10.2 y 12 (paso 7).

**Planes anteriores:**
- plan 2: catálogo (`findEntry`, `CATALOG`, `BLOCKS`), `GroupSettings`, `exercise_practice`, `ExerciseView`, `PracticeScreen`;
- plan 7: `exam_attempts` con `draw` y `results`, `ExerciseOutcome`, `CorrectedExam({ attempt })`, `gradeDrawn`, `publicExercise`, `examResults`, `loadEvaluationExams`.

**Hoja de ruta:** después de este plan vienen la motivación (spec 7), los minijuegos y la limpieza de lo que queda de mecanografía (lecciones, textos, `practice_results`, PPM).

## Global Constraints

- Interfaz en español de España, con lenguaje inclusivo (alumnado, profesorado, Administración).
- Colores (spec 9): azul oscuro `#0F2A4D`, azul `#1B5EAB`, fondo `#F3F5F8`, dorado `#E3B341`. El verde solo marca casilla correcta; el rojo, casilla mal o importe negativo.
- El motor (`_shared/finan/`) no usa `Math.random`, `Date.now` ni el entorno. Sus archivos se importan con extensión `.ts`.
- **Exámenes y tareas en curso:** «En clase ahora» no enseña casillas bien o mal, solo cuántas lleva rellenas. El navegador del alumnado no tiene la solución.
- **Nota oculta:** nada de este plan enseña al alumnado una nota de examen o tarea que el profesorado no haya hecho visible.
- **Permisos:** el profesorado solo ve a su grupo y la Administración a todos. Las tablas ya lo cumplen con `can_see_profile` y `teaches_group`; no se abren permisos nuevos.
- Lo que se lee de la base de datos se pide por páginas de 1000 filas, el límite de Supabase.
- Sin referencias a libros de texto. Sin servicios de pago. Nunca la clave `service_role` en el navegador.

## Decisiones de este plan (las toma quien lo escribe; la responsable puede cambiarlas)

1. **Qué guarda una práctica nueva:**
   - lo que escribió el alumno, `exercise_practice.answers` (texto por casilla);
   - los ajustes del grupo con los que se generó, `exercise_practice.settings`.
   - Las prácticas anteriores a este plan no tienen esos datos: salen en la lista, pero no se pueden abrir.
2. **Precisión** = casillas bien (`ok` o `carried`) / casillas comprobadas (`ok` + `carried` + `wrong`). Las vacías no cuentan.
3. **Pistas** = pistas + «Ver cómo se calcula». Las soluciones vistas se cuentan aparte.
4. **Estado del estudiante** en el panel, con las mismas etiquetas de ahora:
   - «Falta examen»: no se presentó al último examen o no entregó la última tarea cerrada;
   - «No practica»: sin prácticas en 7 días;
   - «Estancado»: al menos 5 prácticas y media de las 5 últimas por debajo de 5;
   - «Al día»: en otro caso.
   - Si se cumplen varios, gana el primero de la lista.
5. **Mapa de errores:**
   - cuenta como fallo una casilla `wrong`; las vacías no cuentan;
   - el porcentaje es de los intentos en que esa casilla existía;
   - un intento es una práctica o un ejercicio de un examen o tarea;
   - se puede ver todo, solo la práctica o solo exámenes y tareas;
   - por cada ejercicio salen las 8 casillas que más se fallan, solo las de al menos un fallo, y todos los fallos típicos que han aparecido;
   - con menos de 5 intentos sale el aviso «Pocos datos».
6. **«En clase ahora»:**
   - el estado en vivo trae el ejercicio actual y sus casillas (bien, mal, rellenas, total, según lo último comprobado);
   - la lista de ejercicios de hoy sale de lo guardado en `exercise_practice`, refrescado cada minuto, no del canal.
7. **Mecanografía:**
   - el panel deja de enseñar lecciones y PPM, y quita el botón de abrir lecciones al grupo;
   - la ficha quita la evolución de PPM y el mapa de teclas;
   - las pantallas de mecanografía que siguen existiendo (lecciones, textos, juegos) solo dicen al canal `{ kind: 'other' }`;
   - sus archivos se borran en el plan de limpieza.
8. **Menú del grupo:** «Estudiantes», «Bloques y ajustes», «Nota y exámenes», «En clase ahora», «Mapa de errores», «Ajustes del grupo».

## Review Focus

1. **Prácticas antiguas** (`answers` o `settings` a `null`, guardadas antes de este plan):
   - la ficha las lista con «No se puede abrir: es anterior a que se guardara lo escrito»;
   - el mapa de errores sí las cuenta;
   - nada se rompe. Pruebas en las tareas 3 y 6.
2. **Un ejercicio que ya no está en el catálogo o ha cambiado de versión:**
   - la ficha y el mapa enseñan su `exerciseId` como título y no se rompen;
   - al abrirlo, sale «El ejercicio ha cambiado desde entonces» si la versión no coincide;
   - pruebas en las tareas 3 y 6.
3. **Grupo sin estudiantes o sin prácticas:** el panel, la ficha, el mapa y el Excel muestran su texto de vacío o solo las cabeceras. Pruebas en las tareas 4, 5, 6 y 7.
4. **Más de 1000 prácticas en el grupo:** `listPracticeOfStudents` pide todas las páginas y las cifras salen bien. Prueba en la tarea 1.
5. **Un estado en vivo raro** (de un navegador con la versión de mecanografía, o con campos de menos):
   - `isLiveStatus` lo rechaza y la página sigue;
   - en un examen nunca se envían casillas bien o mal;
   - prueba en la tarea 5.

---

### Task 1: La práctica guarda lo escrito y el profesorado la lee

**Files:**
- Create: `supabase/migrations/20261226000001_finan_practice_answers.sql`, `supabase/tests/database/18_finan_practice_answers.test.sql`
- Modify: `src/data/exercisePractice.ts`, `src/finan/ExerciseView.tsx` (el registro lleva `answers`), `src/finan/PracticeScreen.tsx` (pasa `settings` al guardar)
- Test: `tests/unit/exercisePractice.test.ts` (nuevo), `tests/unit/ExerciseView.test.tsx`, `tests/unit/PracticeScreen.test.tsx`

**Interfaces:**
- Produces:
  - columnas `exercise_practice.answers jsonb null` y `exercise_practice.settings jsonb null`. Las dos tienen que ser objeto, con `pg_column_size(answers) <= 65536`;
  - `PracticeRecord` gana `answers: Record<string, string>` y `settings: GroupSettings`;
  - `SavedPractice` gana `studentId: string`, `answers: Record<string, string> | null` y `settings: GroupSettings | null`. `settings` se pasa por `parseSettings` cuando no es `null`;
  - `listPracticeOfStudents(ids: string[], range?: { since?: string; until?: string }, db?): Promise<SavedPractice[]>`:
    - devuelve las prácticas de esos estudiantes, de la más nueva a la más antigua;
    - `since` incluido y `until` excluido, en ISO;
    - pide páginas de 1000 con `.range()` hasta que una llega con menos de 1000;
    - con `ids` vacío devuelve `[]` sin consultar.

- [ ] **Step 1: Escribir las pruebas.**
  - pgTAP `18`:
    - una alumna inserta su práctica con `answers` `{"f":"4,45"}` y `settings`;
    - `answers` como array falla con `23514`;
    - el profesor del grupo lee `answers`; el de otro grupo no ve la fila.
  - `exercisePractice.test.ts`:
    - con un cliente falso que devuelve 1000 filas en la primera página y 3 en la segunda, salen 1003 y se pidieron `range(0, 999)` y `range(1000, 1999)`;
    - con `[]` no se llama al cliente;
    - `savePractice` manda `answers` y `settings`.
  - `ExerciseView.test.tsx`: al terminar, `onFinish` recibe `answers` con lo escrito.
  - `PracticeScreen.test.tsx`: `save` recibe los `settings` del grupo.
- [ ] **Step 2: Ejecutar** `npx supabase test db` y `npx vitest run tests/unit/exercisePractice.test.ts tests/unit/ExerciseView.test.tsx tests/unit/PracticeScreen.test.tsx` → FAIL.
- [ ] **Step 3: Implementar.** La migración solo añade columnas y comprobaciones; los permisos no cambian.
- [ ] **Step 4: Ejecutar** `npx supabase db reset`, `npx supabase test db` y `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Seguimiento: la práctica guarda lo escrito"`

### Task 2: Cifras de la práctica (módulo puro)

**Files:**
- Create: `src/teacher/practiceStats.ts`
- Test: `tests/unit/practiceStats.test.ts`

**Interfaces:**
- Consumes: `SavedPractice` (tarea 1), `BLOCKS` y `findEntry` del catálogo, `StudentExamRow` y `Exam` (plan 7), `Period` e `inPeriod` (`src/teacher/stats.ts`).
- Produces:
  - `type PracticeFigures = { exercises: number; meanGrade: number | null; accuracy: number | null; hints: number; solutions: number; minutes: number; lastAt: string | null }`;
  - `figures(records: SavedPractice[]): PracticeFigures`:
    - `accuracy` según la decisión 2, de 0 a 1;
    - `meanGrade` redondeado a 2 decimales;
    - `minutes` = suma de `durationMs` redondeada al minuto;
  - `byBlock(records: SavedPractice[]): { block: BlockId; name: string; figures: PracticeFigures }[]`:
    - en el orden de `BLOCKS`, solo los bloques con prácticas;
    - un `exerciseId` que no está en el catálogo va a un bloque «Otros» al final;
  - `practiceState({ records, examRows, now }: { records: SavedPractice[]; examRows: StudentExamRow[]; now: number }): StudentState`, según la decisión 4. `StudentState` y `STATE_LABELS` siguen en `stats.ts`;
  - `practiceSummary({ figures, lastRows, now }): { examMean: number | null; passed: number; presented: number; practiceMean: number | null; idle7: number }`, con `figures: PracticeFigures[]` (una por estudiante) y `lastRows: StudentExamRow[] | null`.
  - `stats.ts` pierde `studentStats`, `studentState` y `groupSummary`, las de PPM, cuando dejen de usarse (tarea 4).

- [ ] **Step 1: Escribir las pruebas**, con prácticas de ejemplo:
  - dos prácticas con notas 6 y 9 → `meanGrade` 7,5;
  - casillas `{a:'ok', b:'carried', c:'wrong', d:'empty'}` → `accuracy` 2/3;
  - `hints` 2 y `calcs` 1 → `hints` 3; una con `solutionShown` → `solutions` 1;
  - `byBlock`: rentas y presupuesto, en el orden de `BLOCKS`; un `exerciseId` desconocido → «Otros»;
  - `practiceState`:
    - sin prácticas en 8 días → `not_practising`;
    - 5 prácticas de media 4 → `stalled`;
    - ausente en el último examen cerrado → `missing_exam`, aunque también esté estancado;
  - `figures([])` → todo `null` o `0`.
- [ ] **Step 2: Ejecutar** `npx vitest run tests/unit/practiceStats.test.ts` → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutar** la prueba → PASS.
- [ ] **Step 5: Commit** `git commit -m "Seguimiento: cifras de la práctica"`

### Task 3: Abrir una práctica corregida

**Files:**
- Create: `src/teacher/practiceView.ts`, `src/teacher/PracticeDialog.tsx`
- Test: `tests/unit/practiceView.test.ts`, `tests/unit/PracticeDialog.test.tsx`

**Interfaces:**
- Consumes: `publicExercise`, `gradeDrawn` y `DrawnExercise` (plan 7), `CorrectedExam({ attempt })` (plan 7), `SavedPractice` (tarea 1).
- Produces:
  - `practiceAsAttempt(p: SavedPractice): { attempt: Pick<Attempt, 'draw' | 'answers' | 'results' | 'grade'>; versionChanged: boolean } | null`:
    - `null` si faltan `answers` o `settings`, o si el ejercicio ya no está en el catálogo;
    - si no, genera con `findEntry(p.exerciseId).generate(p.seed, p.settings)` y arma un `DrawnExercise` con peso 1;
    - corrige con `gradeDrawn([d], [p.answers], p.settings, p.settings.carriedWeight)`;
    - `versionChanged` = la versión generada no es `p.version`;
  - `PracticeDialog({ practice, studentName, onClose })`:
    - título: «<título del ejercicio> · <nombre>»; si el ejercicio no está en el catálogo, `exerciseId`;
    - dentro, `CorrectedExam`;
    - con `null`: «No se puede abrir: es anterior a que se guardara lo escrito.» Si el ejercicio ya no existe: «Este ejercicio ya no está en el catálogo.»;
    - con `versionChanged`: «El ejercicio ha cambiado desde entonces: puede no coincidir con lo que vio.»

- [ ] **Step 1: Escribir las pruebas:**
  - una práctica de `rentas.actual` con `f` mal → la casilla sale con `cell-wrong` y «Solución: …»;
  - `answers: null` → el texto de práctica antigua;
  - `exerciseId: 'no.existe'` → «Este ejercicio ya no está en el catálogo.»;
  - `version: 0` → el aviso de cambio.
- [ ] **Step 2: Ejecutar** esas pruebas → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Seguimiento: abrir una práctica corregida"`

### Task 4: Panel del grupo y ficha del estudiante

**Files:**
- Modify:
  - `src/teacher/GroupOverview.tsx`, `src/teacher/StudentsTable.tsx`, `src/teacher/StudentAside.tsx`;
  - `src/teacher/StudentPage.tsx`;
  - `src/teacher/stats.ts`: quita las funciones de PPM que ya nadie usa.
- Test: `tests/unit/GroupOverview.test.tsx`, `tests/unit/StudentPage.test.tsx`, `tests/unit/StudentsTable.test.tsx`, `tests/unit/stats.test.ts` (se adaptan)

**Interfaces:**
- Consumes: tareas 1–3; `loadEvaluationExams`, `examResults`, `ABSENT_LABEL` (plan 7).
- Produces:
  - `OverviewData` cambia `results: PracticeResult[]` por `practice: SavedPractice[]`, que trae las de la evaluación actual con `listPracticeOfStudents`, y pierde `unlocks` y `groupUnlock`;
  - `OverviewRow` = `{ student, figures: PracticeFigures, exam: string, state: StudentState, lastSeen: string }`;
  - `StudentData.results` pasa a `practice: SavedPractice[]`.
- Panel:
  - KPI: «Media del último examen», «Aprobados», «Media de la práctica», «Sin practicar 7 días»;
  - tabla: «Estudiante», «Último examen», «Ejercicios», «Nota media», «Precisión» (en %, sin decimales), «Pistas», «Última práctica», «Estado»;
  - sin estudiantes: «Este grupo aún no tiene estudiantes.»
- `StudentAside` (lateral al elegir un estudiante): «Por bloque» (bloque, ejercicios, nota media) y los exámenes y tareas de la evaluación, como ahora.
- Ficha (`StudentPage`):
  - **«Por bloque»:** tabla con «Bloque», «Ejercicios», «Nota media», «Precisión», «Pistas», «Soluciones vistas»; sin prácticas, «Todavía no ha practicado en esta evaluación.»;
  - **«Últimas prácticas»:** tabla con «Fecha», «Ejercicio», «Nivel» («Paso a paso», «Guiado», «Como en el examen»), «Nota», «Casillas bien» («7 de 9») y «Pistas»;
    - un botón «Ver» abre `PracticeDialog`;
    - 50 filas y «Ver más», como ahora;
  - **«Exámenes y tareas»:** como ahora;
  - **Motivación:** como ahora;
  - fuera, la evolución de PPM y el mapa de teclas.

- [ ] **Step 1: Adaptar y escribir las pruebas:**
  - el panel con dos estudiantes: la fila de Lucía sale con «2», «7,5», «67 %», «3» y «Al día»; Marcos, sin prácticas desde hace 8 días, «No practica»;
  - el KPI «Media de la práctica» sale «7,5»;
  - la ficha: «Por bloque» con «Rentas financieras» y «Presupuesto de tesorería» en ese orden;
  - «Ver» en una práctica abre el diálogo con «Solución:»;
  - una práctica antigua sale en la lista y su «Ver» enseña el texto de práctica antigua;
  - no hay «PPM» en ninguna de las dos páginas.
- [ ] **Step 2: Ejecutar** esas pruebas → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutar** `npm test` → PASS; `npx tsc -p tsconfig.app.json --noEmit` limpio.
- [ ] **Step 5: Commit** `git commit -m "Seguimiento: panel del grupo y ficha"`

### Task 5: «En clase ahora»

**Files:**
- Modify:
  - `src/live/types.ts`, `src/live/session.ts`, `src/live/alerts.ts`;
  - `src/teacher/liveView.ts`, `src/teacher/LiveCard.tsx`, `src/teacher/LiveSheet.tsx`, `src/teacher/LivePage.tsx`;
  - quien envía el estado: `src/finan/ExerciseView.tsx`, `src/finan/PracticeScreen.tsx`, `src/student/ExamPage.tsx`, `src/student/StudentHome.tsx`;
  - `src/practice/TypingScreen.tsx`, `src/student/PracticePage.tsx`, `src/student/GamePage.tsx` (solo `{ kind: 'other' }`);
  - `src/teacher/GroupNav.tsx`.
- Test: `tests/unit/liveSession.test.ts`, `tests/unit/liveAlerts.test.ts`, `tests/unit/liveView.test.ts`, `tests/unit/LivePage.test.tsx`, `tests/unit/LiveProvider.test.tsx` (se adaptan), `tests/integration/live.test.ts` (se adapta)

**Interfaces:**
- Produces:
  ```ts
  type LiveActivity =
    | { kind: 'home' }
    | { kind: 'exercise'; exerciseId: string; title: string; level: Level }
    | { kind: 'exam'; examKind: 'exam' | 'task'; title: string; remainingS: number | null; leftWindow: number }
    | { kind: 'other' };
  type LiveCells = { ok: number; wrong: number; filled: number; total: number };
  type LiveStatus = { v: 2; studentId: string; at: number; activity: LiveActivity; cells: LiveCells | null; lastInputAt: number | null; sessionStartedAt: number };
  ```
  - En un examen o una tarea, `cells.ok` y `cells.wrong` van siempre a 0.
  - Sesión: `setActivity(a)`, `input()`, `cells(c: LiveCells)`, `snapshot(studentId)` y `subscribe(cb)`.
    - Las salidas de la ventana van en la actividad del examen.
    - Al cambiar de ejercicio, `cells` vuelve a `null`.
    - La sesión se reinicia tras 30 minutos sin actividad, como ahora.
  - `isLiveStatus(x)`: exige `v === 2` y todos los campos con su tipo.
  - `cardState(status, now)` da `'working' | 'exam' | 'paused' | 'offline'`:
    - `offline`: sin estado en 30 s;
    - `paused`: sin escribir en 60 s;
    - etiquetas: «Trabajando», «En examen», «En pausa», «Desconectado».
  - `liveAlerts(status, ctx: { now: number; today: SavedPractice[] })`, en este orden:
    - malo: «Ha salido de la ventana N veces» (examen);
    - aviso: «Sin escribir desde hace N minutos» (3 o más);
    - aviso: «Lleva N casillas mal» (3 o más);
    - aviso: «Ha visto la solución» (la última práctica de hoy, si fue hace menos de 5 minutos);
    - bueno: «¡Ejercicio perfecto!» (la última práctica de hoy con nota 10, hace menos de 5 minutos).
  - `LiveCard`:
    - nombre, estado y actividad («Valor actual de una renta · Guiado», «Examen: Rentas · quedan 12:30», «En el inicio»);
    - casillas: «5 bien · 2 mal · 7 de 12 rellenas»; en examen o tarea, solo «7 de 12 rellenas»;
    - hoy: «3 ejercicios · media 7,5».
  - `LiveSheet` (al pulsar una tarjeta): las prácticas de hoy con hora, ejercicio, nivel, nota y pistas. Cada una se abre con `PracticeDialog`.
  - `LiveData`: `{ group, students, today: SavedPractice[] }`. Hoy, desde las 00:00 de Madrid, refrescado cada 60 s.
  - Menú del grupo con «En clase ahora» → `/profesor/grupo/:groupId/en-clase` (la ruta ya existe).

- [ ] **Step 1: Adaptar y escribir las pruebas:**
  - sesión:
    - `setActivity` de un ejercicio y `cells({ ok: 2, wrong: 1, filled: 3, total: 9 })` → el `snapshot` las lleva;
    - otro ejercicio → `cells` a `null`;
  - `isLiveStatus` rechaza el estado de mecanografía (sin `v`) y uno con `cells: 'x'`;
  - un examen con `cells` `{ ok: 2, … }` → la tarjeta no enseña «bien» ni «mal»;
  - alertas: cada una con su caso, y el orden;
  - `LivePage`:
    - dos estudiantes, uno trabajando y otro sin estado → «Trabajando» y «Desconectado»;
    - el filtro «Necesitan atención» deja solo a quien tiene alertas malas o de aviso;
  - `tests/integration/live.test.ts`: los mismos casos de canal y permisos, con el estado nuevo.
- [ ] **Step 2: Ejecutar** esas pruebas → FAIL.
- [ ] **Step 3: Implementar.**
  - `ExerciseView`:
    - avisa a la sesión al escribir (`input()`);
    - al comprobar o terminar, cuenta las casillas marcadas y manda `cells()`.
  - `PracticeScreen` pone la actividad del ejercicio. `ExamPage` pone la del examen, actualizada cada 10 s y al salir de la ventana.
  - `StudentHome` pone `{ kind: 'home' }`.
- [ ] **Step 4: Ejecutar** `npm test` → PASS.
  - Arrancar Supabase local **con Realtime**: `npx supabase start -x logflare,vector,studio,imgproxy,storage-api,mailpit,postgres-meta,supavisor`.
  - Después, `npm run test:integration` → PASS, `live.test.ts` incluido.
- [ ] **Step 5: Commit** `git commit -m "Seguimiento: En clase ahora"`

### Task 6: Mapa de errores

**Files:**
- Create: `src/teacher/errorMap.ts`, `src/teacher/ErrorMapPage.tsx`
- Modify: `src/App.tsx` (ruta `/profesor/grupo/:groupId/errores`), `src/teacher/GroupNav.tsx` («Mapa de errores»)
- Test: `tests/unit/errorMap.test.ts`, `tests/unit/ErrorMapPage.test.tsx`, `tests/unit/GroupSettingsPage.test.tsx` (el menú)

**Interfaces:**
- Consumes: `SavedPractice` y `listPracticeOfStudents` (tarea 1); `Exam`, `StudentExamRow` y `loadEvaluationExams` (plan 7); `findEntry`, `BLOCKS`, `DEFAULT_SETTINGS`.
- Produces:
  - `type Try = { exerciseId: string; source: 'practice' | 'exam'; cells: Record<string, CellStatus>; mistakes: string[]; seed: number; settings: GroupSettings | null }`;
  - `triesFromPractice(p: SavedPractice[]): Try[]`;
  - `triesFromAttempts(exams: Exam[], examRows: Record<string, StudentExamRow[]>): Try[]`:
    - un intento por cada `draw[k]` con `results[k]`, con los `settings` de su examen;
    - los anulados (`voidedAt`) no cuentan;
  - `type ExerciseErrors = { exerciseId: string; title: string; block: BlockId | 'otros'; tries: number; few: boolean; cells: { id: string; label: string; pct: number }[]; mistakes: { id: string; message: string; pct: number }[] }`;
  - `errorMap(tries: Try[]): ExerciseErrors[]`:
    - aplica la decisión 5; `pct` es un entero de 0 a 100;
    - ordena por bloque (orden de `BLOCKS`) y luego por orden del catálogo;
    - etiquetas y frases: genera el ejercicio con la semilla y los ajustes del intento más reciente (`DEFAULT_SETTINGS` si no tiene) y lee `help[id].label` y `help[*].mistakes`;
    - si un id no aparece, prueba con hasta 5 intentos más; si sigue sin aparecer, enseña el id;
    - un ejercicio fuera del catálogo sale con su `exerciseId` como título y bloque «otros».
  - `ErrorMapPage`:
    - título «Mapa de errores · <grupo>»; una pestaña por evaluación (la actual, elegida) y «Todo», «Práctica», «Exámenes y tareas»;
    - por bloque, una tarjeta por ejercicio:
      - cabecera: «<título> · N intentos», y «Pocos datos» si hay menos de 5;
      - tabla «Casilla» / «Fallan», con «60 %»;
      - lista «Fallos típicos»: «40 % · “Has dividido entre 360…”»;
    - sin intentos: «Todavía no hay prácticas ni exámenes en esta evaluación.»

- [ ] **Step 1: Escribir las pruebas:**
  - 5 intentos de `rentas.actual`, 3 con `f` mal → `f` al 60 %; las vacías no suben el porcentaje;
  - un fallo típico en 2 de 5 → 40 % con su frase;
  - un intento de examen anulado no cuenta;
  - con 4 intentos, `few: true`;
  - `no.existe` → título `no.existe`, bloque `otros`, al final;
  - una práctica antigua, sin `settings`, cuenta igual;
  - la página: «Práctica» deja fuera los exámenes; el texto de vacío; el menú tiene «Mapa de errores».
- [ ] **Step 2: Ejecutar** esas pruebas → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutar** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Seguimiento: mapa de errores"`

### Task 7: Excel

**Files:**
- Modify: `src/teacher/exportGroup.ts`, `src/teacher/GroupOverview.tsx` (le pasa los datos nuevos)
- Test: `tests/unit/exportGroup.test.ts`

**Interfaces:**
- Consumes: tareas 2 y 6.
- Produces: `groupWorkbook({ evaluation, students, exams, examRows, practice, errors })`:
  - `practice: { student: Person; figures: PracticeFigures; blocks: Record<string, number>; state: StudentState }[]`;
  - `errors: ExerciseErrors[]`;
  - tres hojas:
    1. **«Notas»:** como ahora.
    2. **«Práctica»:**
       - columnas «Estudiante», «Usuario», «Ejercicios», «Nota media», «% casillas bien», «Pistas», «Soluciones vistas», «Minutos», «Última práctica» y «Estado»;
       - después, una columna por bloque de `BLOCKS` con el número de ejercicios;
       - los números van como números y el porcentaje con un decimal.
    3. **«Errores»:**
       - columnas «Bloque», «Ejercicio», «Intentos», «Casilla o fallo típico» y «%»;
       - una fila por casilla y otra por fallo típico de cada ejercicio, de todo (práctica, exámenes y tareas).

- [ ] **Step 1: Adaptar y escribir las pruebas:**
  - las cabeceras de las tres hojas;
  - la fila de Lucía: `[…, 2, 7.5, 66.7, 3, 0, 12, '20/2/2027', 'Al día', 0, 0, 0, 2, 0]`, con presupuesto, capitalización, cuentas, rentas y préstamos en ese orden;
  - «Errores» con la fila `['Rentas financieras', 'Valor actual de una renta', 5, 'Factor de la renta', 60]`;
  - un grupo sin estudiantes da solo las cabeceras.
- [ ] **Step 2: Ejecutar** la prueba → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutar** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Seguimiento: Excel"`

### Task 8: Extremo a extremo, guía y comprobación final

**Files:**
- Create: `tests/e2e/seguimiento.spec.ts`
- Modify: `docs/instalacion.md`
  - el apartado de seguimiento dice lo nuevo (panel, ficha, «En clase ahora», mapa de errores, Excel) y quita PPM, lecciones y teclas;
  - recuerda que «En clase ahora» necesita Realtime.

- [ ] **Step 1: Escribir la prueba e2e**, siguiendo `tests/e2e/rentas.spec.ts`:
  1. El profesor abre «Valor actual de una renta, guiado».
  2. La alumna lo hace con una casilla mal y lo termina.
  3. El profesor abre el panel: la fila de la alumna tiene «1» ejercicio.
  4. Abre su ficha y «Ver»: la casilla sale en rojo con «Solución:».
  5. Abre «Mapa de errores»: esa casilla sale con «100 %».
- [ ] **Step 2: Ejecutar** `npm run e2e` (Supabase local con Realtime y `functions serve`) → PASS.
- [ ] **Step 3: Ejecutar todo:** `npm test && npm run lint && npm run build && npx supabase test db && npm run test:integration` → PASS.
- [ ] **Step 4: Commit** `git commit -m "Seguimiento: prueba de extremo a extremo y guía"`

Después de fusionar en `main` (con permiso de la responsable):
1. aplicar la migración en producción con `scripts/supabase-apply.mjs`, en el entorno «finan-rey» y con `NODE_USE_ENV_PROXY=1`. Solo añade columnas, no borra nada;
2. volver a publicar la web.

No hay funciones del servidor nuevas.
