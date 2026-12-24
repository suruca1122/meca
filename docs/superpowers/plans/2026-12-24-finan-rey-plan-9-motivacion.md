# Finan-Rey · Plan 9: motivación — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El alumnado tiene motivación con temática financiera:
- experiencia (XP) calculada en el servidor;
- cinco ascensos, de Ahorrador/a a Director/a financiero/a;
- un avatar que crece de la hucha al rascacielos del banco;
- 30 trofeos de la práctica;
- la mejor marca por bloque y la barra de ahorro;
- los retos del profesorado;
- una competición opcional que solo compara la mejora.

**Architecture:**
- **El servidor corrige y da la experiencia.** Hoy el navegador guarda la práctica directamente en `exercise_practice`, con la nota que él mismo calcula. Desde este plan:
  - el navegador llama a una función nueva, `practice-submit`;
  - esa función vuelve a generar el ejercicio con la semilla y los ajustes del grupo, lo corrige con el mismo motor (`gradeSheet`, `diagnose`) y guarda la fila con su XP;
  - el alumnado pierde el permiso de insertar en la tabla.
- La fórmula de la XP vive en el motor compartido (`_shared/finan/xp.ts`): la usan la función y las pruebas.
- **Lo demás se calcula en el navegador** con lo guardado, como en meca-rey: ascenso, racha, trofeos, marcas, barra de ahorro y retos. Son funciones puras en `src/motivation/`.
  - Lo que suman ya viene corregido por el servidor, así que nadie puede inflarlo más que en su propia pantalla.
- Se reescriben los módulos de motivación heredados de meca-rey: `summary.ts`, `trophies.ts`, `avatar.ts`, `goals.ts` y `celebrate.ts`.
  - Hoy hablan de PPM, lecciones, piloto y coches; pasan a hablar de ejercicios, casillas y del banco.

**Tech Stack:** React 19, TypeScript, Vite, Vitest + Testing Library, Supabase (Postgres, RLS, pgTAP, Edge Functions en Deno), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-finan-rey-design.md`, apartados 7.1 a 7.4 y 12 (paso 8).

**Planes anteriores:**
- plan 2: catálogo (`findEntry`, `CATALOG`, `BLOCKS`), `GroupSettings` (`open`), `exercise_practice`, `ExerciseView`, `PracticeScreen`;
- plan 7: `exam-submit` (patrón de función que regenera y corrige), `listMyExams` (la nota solo llega si es visible);
- plan 8: `exercise_practice.answers` y `settings`, `listPracticeOfStudents`, `StudentPage`, `practiceStats`.

**Hoja de ruta:**
- Después vienen los minijuegos financieros (spec 7.5), que darán XP con un tope diario fijado por el profesorado.
- Luego, la limpieza de lo que queda de mecanografía.

## Global Constraints

- Interfaz en español de España, con lenguaje inclusivo (alumnado, profesorado, Administración). Los ascensos se nombran en femenino o masculino según el avatar; sin indicar, con «/a» («Cajero/a»).
- Colores (spec 9): azul oscuro `#0F2A4D`, azul `#1B5EAB`, fondo `#F3F5F8`, dorado `#E3B341`. El verde solo marca casilla correcta; el rojo, casilla mal o importe negativo. La barra de ahorro y la XP van en dorado.
- El motor (`_shared/finan/`) no usa `Math.random`, `Date.now` ni el entorno. Sus archivos se importan con extensión `.ts`.
- **Nota oculta:** ningún trofeo ni celebración enseña o deja deducir una nota de examen o tarea que el profesorado no haya hecho visible. Los trofeos de examen solo usan `MyExam.grade`, que ya llega a `null` si no es visible.
- **Competición:** desactivada por defecto. Si se activa, solo compara la mejora semanal, nunca la nota absoluta, y enseña al resto solo el nombre y la inicial del apellido.
- **Permisos:** el profesorado solo ve a su grupo y la Administración a todos. Nunca la clave `service_role` en el navegador.
- Lo que se lee de la base de datos se pide por páginas de 1000 filas.
- Sin referencias a libros de texto. Sin servicios de pago.

## Decisiones de este plan (las toma quien lo escribe; la responsable puede cambiarlas)

1. **XP de un ejercicio** (spec 7.1), `practiceXp`:
   - 2 XP por casilla `ok` y 1 por casilla `carried`;
   - +10 si no hay ninguna casilla `wrong` ni `empty` (ejercicio perfecto);
   - por nivel: «Paso a paso» × 0,5, «Guiado» × 1, «Como en el examen» × 1,5;
   - cada pista o «Ver cómo se calcula» quita un 20 %: × máx(0; 1 − 0,2 × (pistas + cálculos));
   - «Ver solución» deja la XP en 0;
   - se redondea al entero.
   - **Tope:** desde la 6.ª práctica del mismo ejercicio en el mismo día de Madrid, esa práctica da 0 XP. Así no se sube repitiendo el ejercicio más fácil.
2. **Corrección en el servidor** con la función `practice-submit`:
   - El navegador manda el ejercicio, la semilla, lo escrito, las pistas, los cálculos, si vio la solución y el tiempo.
   - El servidor pone el nivel, la versión, las casillas, los puntos, la nota, los fallos típicos, los ajustes del grupo y la XP.
   - Rechaza un ejercicio que el grupo no tiene abierto.
   - Las prácticas anteriores a este plan reciben su XP con la misma fórmula, sin tope, en la migración.
3. **XP total** = XP de las prácticas + XP de los retos cumplidos. Los juegos de mecanografía dejan de dar XP; los minijuegos nuevos la darán en el plan siguiente.
4. **Ascensos y fases del avatar** (tabla del spec 7.2):

   | Ascenso | XP | Fase |
   |---|---|---|
   | Ahorrador / Ahorradora | 0 | 1. La hucha |
   | Cajero / Cajera | 300 | 2. La caja fuerte |
   | Gestor / Gestora de cuentas | 900 | 3. La sucursal bancaria |
   | Analista financiero / financiera | 2.000 | 3. La sucursal bancaria (se abren más mejoras) |
   | Director financiero / Directora financiera | 4.000 | 4. El rascacielos del banco |

5. **Avatar:**
   - cuatro partes: «Chica o chico» (solo para el nombre del ascenso), «Color», «Mejora» y «Pegatina»;
   - las mejoras son de una fase y solo se dibujan en ella;
   - las piezas se abren por XP, por trofeo o como premio de un reto (lista en la tarea 5).
6. **Trofeos:** 30, con la lista exacta de la tarea 3. Los premios de los retos son aparte.
7. **Mejor marca por bloque:** la mejor nota de práctica en cada bloque, en todo el curso.
8. **Barra de ahorro** (sustituye a la carrera):
   - toma el bloque de la última práctica y la media de las 5 últimas notas de ese bloque, de 0 a 10;
   - sin prácticas, no sale.
9. **Retos del profesorado:**
   - tres tipos: «Hacer N ejercicios», «N ejercicios perfectos» y «Ganar N XP»;
   - opcionalmente, solo los de un bloque;
   - cuentan las prácticas entre las fechas del reto;
   - premios como en meca-rey: XP (1 a 500), un trofeo con nombre o una pieza del avatar.
   - Los objetivos antiguos de mecanografía (minutos, PPM, lecciones) no se borran, pero ya no salen.
10. **Competición** (spec 7.4):
    - en «Ajustes del grupo» se elige entre «Sin comparación» (por defecto) y «Mejora semanal»;
    - la mejora semanal compara esta semana (desde el lunes, hora de Madrid) con la anterior: casillas bien y precisión;
    - se ordena por la mejora de casillas bien;
    - desaparecen el ranking por PPM y los coches de los compañeros; los grupos que tenían PPM pasan a «Sin comparación».
11. **Celebraciones** al terminar un ejercicio, en este orden: «+N XP», fase nueva, ascenso, trofeos nuevos y retos cumplidos.
12. **Menú del alumnado:** «Inicio», «Exámenes y tareas», «Trofeos», «Mi avatar».
13. **Ficha del estudiante (profesorado):** el apartado «Motivación» enseña ascenso, XP, racha, trofeos y mejor marca por bloque. Deja de enseñar nivel de piloto y PPM.

## Review Focus

1. **Una práctica falseada desde el navegador** (nota 10 con todo mal, un ejercicio cerrado, casillas inventadas, `answers` enorme):
   - `practice-submit` corrige con lo escrito e ignora la nota que le manden;
   - rechaza lo cerrado y lo mal formado;
   - un `insert` directo en `exercise_practice` falla.
   - Pruebas en la tarea 1.
2. **Alumnado sin prácticas, sin grupo o con un avatar antiguo de coche:**
   - el inicio, la página de trofeos y la de avatar no se rompen;
   - el avatar sale con las piezas por defecto.
   - Pruebas en las tareas 2, 5 y 6.
3. **Nota de examen oculta:**
   - los trofeos «Examen superado» y «Matrícula» no se ganan con una nota que el alumnado no ve;
   - pruebas en la tarea 3.
4. **Competición desactivada:**
   - un estudiante no recibe filas de sus compañeros desde `improvement_board`;
   - con «Mejora semanal», solo nombre e inicial;
   - prueba pgTAP en la tarea 7.
5. **Cambio de día y de semana en Madrid:**
   - el tope de 5 prácticas por día, la racha y la mejora semanal usan días de Madrid, no UTC;
   - una práctica a las 00:30 de Madrid cuenta en el día nuevo;
   - pruebas en las tareas 1, 2 y 7.

---

### Task 1: XP en el servidor

**Files:**
- Create:
  - `supabase/functions/_shared/finan/xp.ts`
  - `supabase/functions/practice-submit/index.ts`
  - `supabase/migrations/20261227000001_finan_practice_xp.sql`
  - `supabase/tests/database/19_finan_practice_xp.test.sql`
  - `tests/integration/practiceSubmit.test.ts`
- Modify:
  - `src/data/exercisePractice.ts`
  - `src/finan/PracticeScreen.tsx` (usa lo que devuelve el servidor)
- Test:
  - `tests/unit/practiceXp.test.ts` (nuevo)
  - `tests/unit/exercisePractice.test.ts`
  - `tests/unit/PracticeScreen.test.tsx`

**Interfaces:**
- Produces:
  - En `_shared/finan/xp.ts`:
    - `practiceXp(p: { level: Level; cells: Record<string, CellStatus>; hints: number; calcs: number; solutionShown: boolean }): number`, con la decisión 1 sin el tope;
    - `isPerfect(cells: Record<string, CellStatus>): boolean`: hay al menos una casilla y ninguna es `wrong` ni `empty`;
    - `DAILY_REPEATS = 5`.
  - Columna `exercise_practice.xp int not null default 0 check (xp >= 0)`.
  - Los usuarios `authenticated` pierden `insert` y la política `exercise_practice_insert`.
  - Función `practice-submit`:
    - recibe `{ exerciseId, seed, answers, hints, calcs, solutionShown, durationMs }`;
    - responde `200 { id, xp, grade, points, total, cells, mistakes, createdAt }`.
  - `savePractice(r: PracticeRecord, db?): Promise<{ xp: number }>` llama a `practice-submit`.
  - `SavedPractice` gana `xp: number`.

- [ ] **Step 1: Escribir las pruebas.**
  - `practiceXp.test.ts`:
    - 4 casillas `ok`, nivel guiado, sin ayudas → 2·4 + 10 = 18;
    - 3 `ok` + 1 `carried` + 1 `wrong`, examen → round((6 + 1) × 1,5) = 11;
    - perfecto de 2 casillas, paso a paso → round(14 × 0,5) = 7;
    - 18 XP con 2 pistas y 1 cálculo → round(18 × 0,4) = 7;
    - con 5 ayudas → 0;
    - `solutionShown` → 0;
    - `isPerfect({})` → `false`; con una `empty` → `false`.
  - pgTAP `19`:
    - una alumna no puede hacer `insert` en `exercise_practice` (`42501`);
    - una fila guardada antes de la migración con `cells` `{"a":"ok","b":"ok"}`, nivel `guiado` y sin ayudas tiene `xp = 14`;
      - la prueba inserta como `service_role` y comprueba la expresión de recálculo de la migración, expuesta como `public.practice_xp_backfill(level, cells, hints, calcs, solution_shown)`;
    - la misma fila con `solution_shown` → 0.
  - `practiceSubmit.test.ts` (integración, con `functions serve`):
    - con lo escrito bien, la fila guardada tiene las casillas `ok`, la nota 10 y la XP de `practiceXp`, aunque el cuerpo traiga `grade: 0`;
    - lo escrito mal da casillas `wrong`, aunque el cuerpo diga que está bien;
    - un ejercicio que el grupo no tiene abierto → 403 «Este ejercicio no está abierto»;
    - `answers` que no es un objeto de textos, o de más de 64 KB → 400 «Las respuestas no son válidas»;
    - la 6.ª práctica del mismo ejercicio en el día da `xp: 0`; la 5.ª no;
    - un profesor que llama → 403.
  - `exercisePractice.test.ts`: `savePractice` llama a `functions.invoke('practice-submit', { body })` con `exerciseId`, `seed`, `answers`, `hints`, `calcs`, `solutionShown` y `durationMs`, y devuelve `{ xp }`.
  - `PracticeScreen.test.tsx`: tras guardar sale «Resultado guardado · +18 XP».
- [ ] **Step 2: Ejecutar** `npx vitest run tests/unit/practiceXp.test.ts tests/unit/exercisePractice.test.ts tests/unit/PracticeScreen.test.tsx` → FAIL (no existe `xp.ts`).
- [ ] **Step 3: Implementar.**
  - Migración:
    - añade la columna;
    - crea `practice_xp_backfill`, la fórmula de la decisión 1 en SQL, y la aplica a todas las filas;
    - quita el permiso de insertar.
  - `practice-submit` sigue el patrón de `exam-submit`:
    - `getCaller`: alumno activo;
    - grupo del curso activo por `enrollments`;
    - ajustes con `parseSettings` de `group_exercise_settings`;
    - `findEntry` y comprobar que está en `open`;
    - genera con la semilla, entera de 0 a 2³¹ − 1;
    - `gradeSheet(sheet, answers, { carriedWeight })`, y los fallos típicos con `diagnose` como `ExerciseView.record`;
    - cuenta las prácticas de hoy (Madrid) de ese ejercicio;
    - inserta con `student_id` del que llama.
  - Límites: `hints` y `calcs` enteros de 0 a 1000; `durationMs` de 1000 a 10 800 000.
- [ ] **Step 4: Ejecutar** `npm test`, `npx supabase test db` y `npm run test:integration` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Motivación: la experiencia se calcula en el servidor"`

### Task 2: Ascensos, racha, marcas y barra de ahorro

**Files:**
- Create: `src/motivation/ranks.ts`
- Modify:
  - `src/motivation/summary.ts` (reescrito)
  - `src/motivation/streak.ts` (sin cambios de interfaz; se reutiliza)
- Test: `tests/unit/motivation/ranks.test.ts` y `tests/unit/motivation/summary.test.ts` (nuevos)
- Delete: `tests/unit/motivation/xp.test.ts`, `race.test.ts`, `gamesXp.test.ts` y `minAccuracy.test.ts`, con los módulos que prueban, si nadie más los importa

**Interfaces:**
- Consumes: `SavedPractice` con `xp` (tarea 1), `findEntry`, `BLOCKS`.
- Produces:
  - En `ranks.ts`:
    - `type Phase = 'hucha' | 'caja' | 'sucursal' | 'rascacielos'`;
    - `type Body = 'chica' | 'chico' | 'neutro'`;
    - `RANKS: { id: string; xp: number; phase: Phase; names: Record<Body, string> }[]`, con los cinco de la decisión 4:
      - ids `ahorrador`, `cajero`, `gestor`, `analista`, `director`;
      - `names.neutro`: «Ahorrador/a», «Cajero/a», «Gestor/a de cuentas», «Analista financiero/a», «Director/a financiero/a»;
    - `PHASE_NAMES: Record<Phase, string>` = «La hucha», «La caja fuerte», «La sucursal bancaria», «El rascacielos del banco»;
    - `rankOf(xp: number): { rank: (typeof RANKS)[number]; index: number; next: (typeof RANKS)[number] | null; toNext: number | null }`.
  - En `summary.ts`:
    - `type MotivationInput = { practice: SavedPractice[]; exams: MyExam[]; goals: Goal[]; open: string[]; today: string }`;
    - `type Motivation = { xp: number; rank: ReturnType<typeof rankOf>; streak: number; best: { block: BlockId | 'otros'; name: string; grade: number }[]; savings: { block: BlockId | 'otros'; name: string; value: number } | null; trophies: Set<string>; goals: GoalProgress[]; goalTrophies: string[]; pieces: Set<string> }`;
    - `motivationOf(input: MotivationInput): Motivation`:
      - `xp` = suma de `practice[].xp` + XP de retos cumplidos;
      - `best`, en el orden de `BLOCKS`, solo los bloques con prácticas;
      - `trophies`, `goals` y `pieces` vienen de las tareas 3, 4 y 5. Hasta entonces, conjuntos y listas vacías, que esas tareas rellenan.

- [ ] **Step 1: Escribir las pruebas.**
  - `ranks.test.ts`:
    - `rankOf(0)` → Ahorrador/a, `toNext` 300;
    - `rankOf(299)` → Ahorrador/a, `toNext` 1;
    - `rankOf(300)` → Cajero/a;
    - `rankOf(2000)` → Analista con fase `sucursal`;
    - `rankOf(10000)` → Director/a financiero/a, `next` `null`, `toNext` `null`;
    - nombres de `cajero`: «Cajera», «Cajero», «Cajero/a».
  - `summary.test.ts`:
    - dos prácticas de 18 y 7 XP → `xp` 25;
    - `best` con presupuesto 9 y rentas 6, en el orden de `BLOCKS`;
    - `savings`: últimas prácticas de rentas 4, 6, 8, 10, 2 y una de presupuesto anterior → rentas, 6;
    - `savings` con una práctica de un ejercicio fuera del catálogo → bloque `otros`, «Otros»;
    - sin prácticas: `xp` 0, `best` [], `savings` `null`, racha 0;
    - racha con prácticas a las 23:50 y a las 00:30 (Madrid) de días seguidos → 2.
- [ ] **Step 2: Ejecutar** `npx vitest run tests/unit/motivation/ranks.test.ts tests/unit/motivation/summary.test.ts` → FAIL.
- [ ] **Step 3: Implementar.**
  - Los usos actuales de `motivationOf`, `pilotLevel` y `MotivationCtx` (inicio antiguo, `StudentPage`, `TrophiesPage`, `AvatarPage`, `celebrate.ts`) se adaptan o se dejan compilando con la interfaz nueva. Las tareas 3, 5, 6 y 8 los rehacen.
  - `race.ts`, `xp.ts` (el de PPM) y `gamesXp.ts` salen del cálculo; se borran si nadie los importa.
- [ ] **Step 4: Ejecutar** `npm test` y `npx tsc -p tsconfig.app.json --noEmit` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Motivación: ascensos, racha, marcas y barra de ahorro"`

### Task 3: Trofeos

**Files:**
- Modify:
  - `src/motivation/trophies.ts` (reescrito)
  - `src/student/TrophiesPage.tsx`
  - `src/student/TrophyBadge.tsx` (iconos nuevos)
  - `src/motivation/summary.ts` (rellena `trophies`)
- Test: `tests/unit/motivation/trophies.test.ts` (reescrito), `tests/unit/TrophiesPage.test.tsx` (nuevo)

**Interfaces:**
- Consumes: `isPerfect` (tarea 1), `rankOf` (tarea 2), `bestStreak`, `findEntry`, `BLOCKS`.
- Produces:
  - `type TrophyIcon = 'star' | 'target' | 'coin' | 'flame' | 'block' | 'flag' | 'clock'`;
  - `TROPHIES: Trophy[]`, con los 30 de esta tabla y en este orden;
  - `earnedTrophies(c: { practice: SavedPractice[]; exams: MyExam[]; open: string[]; xp: number }): Set<string>`.

  | id | Nombre | Se gana con |
  |---|---|---|
  | `n1` | Primera práctica | 1 ejercicio terminado |
  | `n25` | 25 ejercicios | 25 terminados |
  | `n100` | 100 ejercicios | 100 terminados |
  | `n250` | 250 ejercicios | 250 terminados |
  | `perfect` | Cuadra al céntimo | 1 ejercicio perfecto (`isPerfect` y sin ver la solución) |
  | `perfect10` | Diez de diez | 10 perfectos |
  | `nohints` | Sin pistas | 10 perfectos de nivel guiado o examen, sin pistas ni cálculos |
  | `examlevel` | Como en el examen | 5 de nivel examen con 9 o más |
  | `budget` | Presupuesto cuadrado | `presupuesto.completo` perfecto |
  | `liq10` | 10 liquidaciones sin error | 10 perfectos entre `cuentas.corriente`, `cuentas.credito`, `cuentas.corriente.guiado` y `cuentas.credito.guiado` |
  | `prestamos` | Maestro de los préstamos | 3 perfectos entre `prestamos.cuadro` y `prestamos.cuadro.guiado` |
  | `interes` | Interés al día | 10 perfectos del bloque `capitalizacion` |
  | `rentista` | Rentista | 10 perfectos del bloque `rentas` |
  | `b-presupuesto` | Bloque completado: Presupuesto de tesorería | todos los ejercicios abiertos del bloque con 5 o más al menos una vez (con al menos uno abierto) |
  | `b-capitalizacion` | Bloque completado: Capitalización y descuento | igual |
  | `b-cuentas` | Bloque completado: Cuentas corrientes y de crédito | igual |
  | `b-rentas` | Bloque completado: Rentas financieras | igual |
  | `b-prestamos` | Bloque completado: Préstamos | igual |
  | `five` | Las cinco bases | al menos un ejercicio de cada uno de los cinco bloques |
  | `learn` | Aprende del error | 5 veces un ejercicio perfecto que antes se había hecho con alguna casilla mal |
  | `s3` | Racha de 3 | 3 días seguidos |
  | `s5` | Racha de 5 | 5 días seguidos |
  | `s10` | Racha de 10 | 10 días seguidos |
  | `s20` | Racha de 20 | 20 días seguidos |
  | `t5h` | 5 horas | 5 horas practicando (suma de `durationMs`) |
  | `mean7` | Notable | media de 7 o más en las 10 últimas prácticas (con al menos 10) |
  | `mean9` | Sobresaliente | media de 9 o más en las 10 últimas (con al menos 10) |
  | `exam5` | Examen superado | 5 o más en un examen o tarea con la nota visible |
  | `exam9` | Matrícula | 9 o más en un examen o tarea con la nota visible |
  | `top` | Rascacielos | llegar a Director/a financiero/a |

- [ ] **Step 1: Escribir las pruebas** (`trophies.test.ts`):
  - hay 30 trofeos y los ids no se repiten;
  - una práctica perfecta → `n1` y `perfect`; con `solutionShown` → solo `n1`;
  - `presupuesto.completo` perfecto → `budget`;
  - con `open` = `['rentas.actual']` y una de `rentas.actual` con 5 → `b-rentas`. Con `open` sin ningún ejercicio de rentas, no;
  - `learn`: `rentas.actual` con una `wrong` y después perfecto, 5 veces → sí; 4 → no;
  - `exam5` con `MyExam.grade` 6 → sí; con `grade: null` (oculta) → no;
  - `top` con `xp` 4000 → sí; 3999 → no;
  - `mean9` con 9 prácticas de 10 → no (faltan prácticas).
  - `TrophiesPage.test.tsx`: «Trofeos · 2 de 30»; un trofeo sin ganar sale con su condición y la clase de bloqueado.
- [ ] **Step 2: Ejecutar** `npx vitest run tests/unit/motivation/trophies.test.ts tests/unit/TrophiesPage.test.tsx` → FAIL.
- [ ] **Step 3: Implementar.** `TrophiesPage` carga las prácticas (`listMyPractice` de todas las páginas), los exámenes y los ajustes del grupo. Debajo de los automáticos salen los trofeos de los retos.
- [ ] **Step 4: Ejecutar** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Motivación: trofeos de la práctica"`

### Task 4: Retos del profesorado

**Files:**
- Create: `supabase/migrations/20261227000002_finan_goals.sql`, `supabase/tests/database/20_finan_goals.test.sql`
- Modify:
  - `src/data/motivation.ts` (`Goal`, `saveGoal`)
  - `src/motivation/goals.ts` (reescrito)
  - `src/teacher/GoalsPage.tsx`
  - `src/student/GoalsCard.tsx`
  - `src/teacher/GroupNav.tsx` («Retos», después de «Mapa de errores»)
- Test:
  - `tests/unit/motivation/goals.test.ts` (reescrito)
  - `tests/unit/GoalsPage.test.tsx`
  - `tests/unit/GroupSettingsPage.test.tsx` (el menú)

**Interfaces:**
- Produces:
  - En `goals`:
    - `kind` admite además `'exercises' | 'perfect' | 'xp'`;
    - columna `block text null`, que solo puede ser `null` o uno de los cinco ids de `BLOCKS`;
    - las filas antiguas siguen valiendo.
  - `type GoalKind = 'exercises' | 'perfect' | 'xp'`. Las filas con otro `kind` no llegan a la aplicación: `listGoals` las filtra.
  - `Goal` gana `block: BlockId | null`.
  - `goalProgress(goal: Goal, practice: SavedPractice[], today: string): GoalProgress`:
    - `GoalProgress = { goal; value; target; done; expired; label }`;
    - `label`: «3 / 10 ejercicios», «1 / 5 perfectos», «120 / 300 XP».
  - `goalRewards` no cambia.
  - Las piezas de premio salen de la tarea 5.

- [ ] **Step 1: Escribir las pruebas.**
  - `goals.test.ts`:
    - un reto de 3 ejercicios del 10 al 20 de febrero, con prácticas el 9, el 12 y el 20 (Madrid) → 2;
    - con `block: 'rentas'` solo cuentan las de rentas;
    - `perfect` cuenta solo los perfectos sin solución vista;
    - `xp` suma la XP de las prácticas dentro de las fechas;
    - `expired` si hoy es posterior a `dueOn` y no está hecho.
  - `GoalsPage.test.tsx`:
    - el formulario tiene «Tipo» con «Hacer ejercicios», «Ejercicios perfectos» y «Ganar XP», y «Bloque» con «Cualquiera» y los cinco bloques;
    - guardar manda `{ kind: 'perfect', target: 5, block: 'rentas' }`.
  - pgTAP `20`:
    - el profesor del grupo crea un reto `exercises` con `block` `rentas`;
    - `block` `'otro'` falla con `23514`;
    - un alumno no puede crear retos.
  - Menú del grupo: «… En clase ahora, Mapa de errores, Retos, Ajustes del grupo», con `href` `/profesor/grupo/g1/objetivos`, la ruta de meca-rey, que se mantiene.
- [ ] **Step 2: Ejecutar** las pruebas → FAIL.
- [ ] **Step 3: Implementar.** `summary.ts` rellena `goals` y `goalTrophies`, y suma la XP de los retos cumplidos.
- [ ] **Step 4: Ejecutar** `npm test` y `npx supabase test db` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Motivación: retos del profesorado"`

### Task 5: Avatar del banco

**Files:**
- Create: `src/student/BankAvatar.tsx` (sustituye a `AvatarView.tsx`, que se borra)
- Modify:
  - `src/motivation/avatar.ts` (reescrito)
  - `src/data/motivation.ts` (`AvatarConfig`)
  - `src/student/AvatarPage.tsx`
  - `src/motivation/summary.ts` (rellena `pieces`)
- Test: `tests/unit/motivation/avatar.test.ts` (reescrito), `tests/unit/AvatarPage.test.tsx`, `tests/unit/BankAvatar.test.tsx` (sustituye a `AvatarView.test.tsx`)

**Interfaces:**
- Consumes: `rankOf`, `Phase`, `Body` (tarea 2), `TROPHIES` (tarea 3).
- Produces:
  - `type AvatarConfig = { body: string; color: string; upgrade: string; sticker: string }`, con ids de piezas;
  - `type Part = keyof AvatarConfig`;
  - `PART_LABELS` = «Chica o chico», «Color», «Mejora», «Pegatina»;
  - `Unlock = { xp: number } | { trophy: string } | { goal: true }`;
  - `PIECES`, con esta lista:
    - **body:** `b-neutro` «Sin indicar», `b-chica` «Chica», `b-chico` «Chico», todas con xp 0;
    - **color:**
      - `c-azul` #1B5EAB (0), `c-rosa` #E64980 (0), `c-verde` #2F9E44 (100), `c-naranja` #F76707 (200), `c-morado` #7048E8 (400);
      - `c-turquesa` #12B886 (600), `c-granate` #862E2E (1200), `c-plata` #ADB5BD (1600), `c-noche` #0F2A4D (2500);
      - `c-dorado` #E3B341 (trofeo `perfect10`);
    - **upgrade:**
      - `u-ninguna` «Sin mejora» (0);
      - hucha: `u-monedas` «Monedas de oro» (50), `u-lazo` «Lazo de regalo» (150);
      - caja: `u-rueda` «Rueda de combinación» (300), `u-lingotes` «Lingotes» (600);
      - sucursal: `u-cajero` «Cajero automático» (900), `u-billetes` «Billetes» (1400), `u-rotulo` «Rótulo luminoso» (2000), `u-reloj` «Reloj de la fachada» (3000);
      - rascacielos: `u-bolsa` «Pantalla de bolsa» (4000), `u-helipuerto` «Helipuerto» (trofeo `top`);
    - **sticker:**
      - `s-ninguna` «Sin pegatina» (0), `s-ahorro` «Ahorro» (0), `s-centimo` «Cuadra al céntimo» (trofeo `perfect`);
      - `s-interes` «Interés compuesto» (trofeo `interes`), `s-inversion` «Inversión» (900), `s-racha` «En racha» (trofeo `s5`);
      - `s-magnate` «Magnate» (premio de reto), `s-matricula` «Matrícula» (premio de reto);
  - `DEFAULT_AVATAR = { body: 'b-neutro', color: 'c-azul', upgrade: 'u-ninguna', sticker: 's-ninguna' }`;
  - `unlockedPieces(xp: number, trophies: Set<string>, goalPieces: string[]): Set<string>`;
  - `resolveAvatar(cfg: unknown, unlocked?: Set<string>, phase?: Phase): AvatarConfig`:
    - lo que no existe, no está abierto o no es una mejora de esa fase vuelve a lo de por defecto;
    - un avatar antiguo de coche sale entero por defecto;
  - `nextUnlock(xp: number): { text: string; xp: number } | null`:
    - un ascenso o una fase nueva ganan a una pieza con la misma XP;
    - textos: «Siguiente: Cajero/a y la caja fuerte con 300 XP», «Siguiente: lingotes con 600 XP»;
  - `<BankAvatar config={AvatarConfig} phase={Phase} size?={number} />`:
    - SVG con `role="img"` y `aria-label` «Tu avatar: la caja fuerte, color verde, con lingotes»;
    - un dibujo por fase, pintado con el color y con la mejora y la pegatina encima.

- [ ] **Step 1: Escribir las pruebas.**
  - `avatar.test.ts`:
    - con 0 XP están abiertas `b-*`, `c-azul`, `c-rosa`, `u-ninguna`, `s-ninguna` y `s-ahorro`;
    - `u-lingotes` con 600 XP sí y con 599 no;
    - `resolveAvatar` con una configuración de coche (`{ helmet: 'h-azul', car: 'c-azul' }`) → `DEFAULT_AVATAR`;
    - `resolveAvatar` con `u-lingotes` en fase `sucursal` → `u-ninguna`;
    - `nextUnlock(0)` → «Siguiente: monedas de oro con 50 XP»;
    - `nextUnlock(250)` → «Siguiente: Cajero/a y la caja fuerte con 300 XP»;
    - `nextUnlock(5000)` → `null`, si ya no queda nada por XP.
  - `AvatarPage.test.tsx`:
    - el título dice «Tu avatar · Cajera», con body `chica` y 300 XP;
    - las mejoras de otras fases no salen;
    - una pieza cerrada dice «Con 600 XP», «Trofeo «Diez de diez»» o «Premio de tu profesor/a»;
    - guardar llama a `saveAvatar` con la configuración.
  - `BankAvatar.test.tsx`: en fase `caja`, con `c-verde` y `u-lingotes`, la etiqueta es «Tu avatar: la caja fuerte, color verde, con lingotes».
- [ ] **Step 2: Ejecutar** las pruebas → FAIL.
- [ ] **Step 3: Implementar** el dibujo con formas sencillas: una hucha con ranura, una caja fuerte con puerta, una sucursal con columnas y un rascacielos con ventanas. Colores del spec 9 para lo que no es el color elegido.
- [ ] **Step 4: Ejecutar** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Motivación: avatar de la hucha al rascacielos"`

### Task 6: Inicio del alumnado y celebraciones

**Files:**
- Create: `src/student/MotivationCard.tsx`
- Modify:
  - `src/student/StudentHome.tsx`
  - `src/student/StudentNav.tsx`
  - `src/motivation/celebrate.ts` (reescrito)
  - `src/finan/PracticeScreen.tsx`
  - `src/student/GoalsCard.tsx`
- Delete, si nadie más los importa: `src/student/PilotCard.tsx`, `src/student/RaceCard.tsx`
- Test:
  - `tests/unit/StudentHome.test.tsx`
  - `tests/unit/motivation/celebrate.test.ts` (reescrito)
  - `tests/unit/PracticeScreen.test.tsx`
  - `tests/unit/StudentNav.test.tsx` (nuevo, si no existe)

**Interfaces:**
- Consumes: `motivationOf` (tareas 2 a 5), `BankAvatar`, `savePractice` → `{ xp }` (tarea 1).
- Produces:
  - `HomeData` gana `motivation: Motivation`, `avatar: AvatarConfig | null` y `body: Body`;
  - `loadHome` pide todas las prácticas, los exámenes, los retos y el avatar;
  - `<MotivationCard motivation avatar body />` enseña:
    - el avatar;
    - el ascenso, con la XP y una barra «X XP para <siguiente>»;
    - «Racha: N días»;
    - la barra de ahorro, «Barra de ahorro · Rentas financieras: 6,0»;
    - «Tu mejor marca», con una línea por bloque;
    - enlaces a «Trofeos (N de 30)» y «Mi avatar».
  - `type Achievement = { kind: 'xp' | 'phase' | 'rank' | 'trophy' | 'goal'; text: string }`;
  - `achievementsOf(before: Motivation, after: Motivation, gained: number, body: Body): Achievement[]`, en el orden de la decisión 11. Textos:
    - «+18 XP»;
    - «¡Tu hucha se convierte en caja fuerte!»;
    - «¡Asciendes a Cajera!»;
    - «¡Trofeo nuevo: Cuadra al céntimo!»;
    - «¡Reto cumplido: <título>!».
  - `PracticeScreen`:
    - al cargar, también carga la motivación;
    - tras guardar, calcula la de después con la práctica nueva y la XP del servidor;
    - enseña los logros en una lista con `role="status"`.

- [ ] **Step 1: Escribir las pruebas.**
  - `celebrate.test.ts`:
    - de 290 a 308 XP con body `chica` → «+18 XP», «¡Tu hucha se convierte en caja fuerte!», «¡Asciendes a Cajera!»;
    - de 900 a 2000: ascenso sin fase nueva;
    - 0 XP ganada → sin «+0 XP».
  - `StudentHome.test.tsx`:
    - con prácticas sale la tarjeta con «Ahorrador/a», «Racha: 1 día», la barra de ahorro y la mejor marca;
    - sin prácticas, «Haz tu primer ejercicio para empezar a ahorrar experiencia.» y sin barra de ahorro;
    - sin grupo no sale la tarjeta.
  - `PracticeScreen.test.tsx`: un perfecto que cruza los 300 XP enseña «¡Asciendes a Cajero/a!» y «¡Trofeo nuevo: Cuadra al céntimo!».
  - `StudentNav`: «Inicio», «Exámenes y tareas», «Trofeos», «Mi avatar».
- [ ] **Step 2: Ejecutar** las pruebas → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutar** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Motivación: inicio del alumnado y celebraciones"`

### Task 7: Competición de mejora semanal

**Files:**
- Create: `supabase/migrations/20261227000003_finan_improvement.sql`, `supabase/tests/database/21_finan_improvement.test.sql`
- Modify:
  - `src/data/motivation.ts` (`Comparison`, `GroupSettings`, `improvementBoard`)
  - `src/teacher/GroupSettingsPage.tsx`
  - `src/student/RankingCard.tsx`
  - `src/student/StudentHome.tsx`
- Test:
  - `tests/unit/GroupSettingsPage.test.tsx`
  - `tests/unit/RankingCard.test.tsx` (reescrito)
  - `tests/unit/StudentHome.test.tsx`

**Interfaces:**
- Produces:
  - Migración:
    - `group_settings.comparison` admite `'none' | 'improvement'`, por defecto `'none'`;
    - las filas con `'ppm'` pasan a `'none'`;
    - `show_cars` y `min_accuracy` se quedan, sin uso.
  - `improvement_board(gid uuid, week_start timestamptz)`:
    - devuelve `(student_id, short_name, is_me, ok_now, ok_before, acc_now, acc_before)`;
    - `security definer`;
    - personal del grupo o Administración: todos;
    - alumno del grupo: todos si `comparison = 'improvement'`, solo él si no;
    - `ok_*` = casillas `ok` o `carried` de la semana (`now`: desde `week_start`; `before`: los 7 días anteriores);
    - `acc_*` = bien / (bien + mal), o `null`;
    - `short_name` como en `group_board`.
  - `type Comparison = 'none' | 'improvement'`;
  - `GroupSettings = { comparison: Comparison }`;
  - `improvementBoard(groupId, weekStart, db?): Promise<ImprovementRow[]>`;
  - `<RankingCard rows={ImprovementRow[]} />`:
    - título «Mejora de la semana»;
    - las 5 primeras por `ok_now − ok_before` y, si no está entre ellas, la fila propia;
    - cada fila: nombre, «+12 casillas bien», «precisión +8 puntos».

- [ ] **Step 1: Escribir las pruebas.**
  - pgTAP `21`:
    - con `comparison` por defecto, una alumna solo recibe su fila;
    - con `'improvement'` recibe las de su grupo, con `short_name` «Lucía G.»;
    - un alumno de otro grupo no recibe nada;
    - una práctica a las 23:30 UTC del domingo (00:30 del lunes en Madrid) cuenta en la semana nueva;
    - `'ppm'` ya no se admite (`23514`).
  - `GroupSettingsPage.test.tsx`:
    - solo «Sin comparación» y «Mejora semanal (casillas bien y precisión)»;
    - ya no hay «Coches de los compañeros» ni «Precisión mínima»;
    - guardar manda `{ comparison: 'improvement' }`.
  - `RankingCard.test.tsx`: el orden por mejora, la fila propia marcada y «precisión +8 puntos».
  - `StudentHome.test.tsx`: con `'none'` no sale la tarjeta de mejora.
- [ ] **Step 2: Ejecutar** las pruebas → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutar** `npm test` y `npx supabase test db` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Motivación: competición de mejora semanal"`

### Task 8: Ficha del profesorado, extremo a extremo y guía

**Files:**
- Create: `tests/e2e/motivacion.spec.ts`
- Modify:
  - `src/teacher/StudentPage.tsx` (apartado «Motivación»)
  - `docs/instalacion.md` (apartado de motivación)
  - `tests/e2e/motivation.spec.ts` (el de mecanografía, que se borra)
- Test: `tests/unit/StudentPage.test.tsx`

**Interfaces:**
- Consumes: `motivationOf`, `BankAvatar`, `TROPHIES`.

- [ ] **Step 1: Escribir las pruebas.**
  - `StudentPage.test.tsx`: el apartado «Motivación» dice «Cajera · 320 XP», «Racha: 2 días», «Trofeos: 3 de 30» y la mejor marca por bloque; no dice PPM ni piloto.
  - `motivacion.spec.ts`:
    1. el profesor abre «Valor actual de una renta, guiado» y crea el reto «Dos rentas» (2 ejercicios, bloque rentas, premio 50 XP);
    2. la alumna lo hace bien: sale «+N XP» con la XP de `practiceXp` y «¡Trofeo nuevo: Cuadra al céntimo!»;
    3. lo hace otra vez: «¡Reto cumplido: Dos rentas!»;
    4. en el inicio sale la XP total (las dos prácticas + 50);
    5. en «Mi avatar» cambia el color y se guarda;
    6. el profesor ve en la ficha la misma XP.
- [ ] **Step 2: Ejecutar** `npm run e2e` (Supabase local y `functions serve`) → PASS.
- [ ] **Step 3: Escribir la guía.**
  - El apartado de motivación de `docs/instalacion.md` explica: XP y su tope, ascensos, avatar, trofeos, retos, barra de ahorro y competición.
  - Quita piloto, carrera, coches, PPM y precisión mínima.
  - Dice que hay una función del servidor nueva, `practice-submit`, que hay que desplegar.
- [ ] **Step 4: Ejecutar todo:** `npm test && npm run lint && npm run build && npx supabase test db && npm run test:integration` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Motivación: ficha, prueba de extremo a extremo y guía"`

Después de fusionar en `main` (con permiso de la responsable):
1. aplicar las tres migraciones en producción con `scripts/supabase-apply.mjs`;
   - la del permiso de insertar va **junto** con el paso 2: mientras la web nueva no esté publicada, la antigua no puede guardar prácticas;
2. desplegar la función `practice-submit` y volver a publicar la web, seguidos.
