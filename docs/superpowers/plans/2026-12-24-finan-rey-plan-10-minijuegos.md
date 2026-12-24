# Finan-Rey, plan 10: minijuegos y limpieza de la mecanografía — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Los tres minijuegos financieros de la spec («¿Cuántos días?», «Interés exprés», «Cazador de errores»), con XP calculada en el servidor y tope diario del profesorado, y quitar del todo el código y las tablas de mecanografía heredados de meca-rey.

**Architecture:** Cada minijuego es una **ronda** de preguntas generada con una semilla por código compartido (`supabase/functions/_shared/finan/games/`), como los ejercicios. El navegador juega la ronda y manda la semilla y las respuestas a una función nueva, `game-submit`, que vuelve a generar la ronda, la corrige, calcula la XP con el tope diario y guarda la partida en `game_rounds` (sin permiso de insertar desde el navegador). Después se borra el código de mecanografía y, con una migración que se para si hay datos, sus tablas.

**Tech Stack:** React 19 + TypeScript + Vite, Vitest, Supabase (PostgreSQL, RLS, pgTAP, Edge Functions en Deno), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-finan-rey-design.md`, apartados 3.7 (tope diario en los valores del centro), 7.1, 7.3, 7.4, 7.5, 10.2 («se elimina lo exclusivo de mecanografía») y 12 (paso 9).

## Global Constraints

- Textos en español correcto con lenguaje inclusivo («tu profesor/a», «el alumnado»). Ninguna referencia a libros ni editoriales; ejemplos propios.
- «Los minijuegos también dan experiencia, pero **menos que los ejercicios y con un tope diario** que fija el profesorado.»
- «**La experiencia se calcula en el servidor** a partir de lo guardado, para que no se pueda inflar desde el navegador.»
- «Los minijuegos solo usan los bloques que el profesorado ha abierto.»
- La competición «**solo compara la mejora** semanal…, nunca la nota absoluta»: los minijuegos **no** tienen ranking del grupo, solo el récord propio.
- **Decisión de la responsable:** en «¿Cuántos días?» se cuentan siempre **días naturales** (como en los ejercicios); el año comercial o civil solo cambia el divisor (360 o 365) en «Interés exprés».
- **Decisión de la responsable:** las tablas de mecanografía se **borran** en producción, pero la migración comprueba antes que están vacías y, si alguna tiene datos, se para sin borrar nada.
- Días de Madrid (no UTC) para el tope diario, la racha y las fechas de los retos.
- La clave `service_role` nunca va al navegador.
- Las semillas van de 0 a 2³² − 1 (las da `newSeed()` del navegador).

## Review Focus

1. **Una ronda falseada desde el navegador** (otro juego, un juego que el grupo no tiene abierto, más o menos respuestas que preguntas, respuestas enormes, dos pestañas a la vez cerca del tope): el servidor corrige con lo escrito, rechaza lo cerrado y lo mal formado, y la XP del día nunca pasa del tope. Pruebas en la tarea 3.
2. **Un grupo sin bloques abiertos, o un enlace directo a un juego que no está abierto:** la página explica qué bloque abre cada juego y el juego no se puede empezar. Pruebas en la tarea 4.
3. **Año civil, año comercial y «ambos»; años bisiestos:** «Interés exprés» usa el divisor que enseña en la pregunta; «¿Cuántos días?» cuenta bien un intervalo con 29 de febrero. Pruebas en la tarea 1.
4. **Un error plantado que no se nota** (el valor falso coincide con el correcto, o la casilla no se ve en la tabla): la casilla mal siempre está en la tabla y su valor difiere del correcto en al menos 1 €. Pruebas en la tarea 1.
5. **Borrar las tablas de mecanografía con datos dentro:** la migración se para y no borra nada; sin `cascade`, nada que siga en uso se borra a escondidas. Pruebas en la tarea 7.

---

## Mapa de archivos

- `supabase/functions/_shared/finan/games/` (nuevo): `types.ts`, `dias.ts`, `interes.ts`, `cazador.ts`, `index.ts`.
- `supabase/functions/_shared/finan/madrid.ts` (nuevo): `madridMidnight`, sacado de `practice-submit`.
- `supabase/functions/_shared/finan/settings.ts`: `gamesDailyXp` y `sameGeneration`.
- `supabase/functions/game-submit/index.ts` (nuevo).
- `src/finan/cellText.ts` (nuevo): el texto de una casilla, sacado de `ExerciseView`.
- `src/data/gameRounds.ts` (nuevo).
- `src/games/` (se vacía y se rehace): `GameScreen.tsx`, `DiasGame.tsx`, `InteresGame.tsx`, `CazadorGame.tsx`.
- `src/student/GamesPage.tsx` y `GamePage.tsx` (se reescriben).
- Se borran: `src/practice/`, los juegos de teclear y los `typing*`; detalle en la tarea 6.

---

### Task 1: Motor de las rondas

**Files:**
- Create: `supabase/functions/_shared/finan/games/{types,dias,interes,cazador,index}.ts`, `src/finan/cellText.ts`
- Modify: `src/finan/ExerciseView.tsx` (usa `cellText`)
- Test: `tests/unit/finan/games.test.ts`, `tests/unit/finan/cellText.test.ts`

**Interfaces:**
- Produces:
  - `type GameId = 'dias' | 'interes' | 'cazador'`; `GAME_IDS: GameId[]`; `GAME_VERSION = 1`.
  - `GAMES: Record<GameId, { title: string; description: string; blocks: BlockId[]; size: number; timeS: number[] }>`:
    - `dias`: «¿Cuántos días?», «Escribe los días que hay entre dos fechas. Cada vez hay menos tiempo.», bloques `capitalizacion` y `cuentas`, 10 preguntas, `timeS` `[20, 18, 17, 15, 14, 12, 11, 10, 9, 8]`.
    - `interes`: «Interés exprés», «Calcula el interés simple antes de que se acabe el tiempo.», bloque `capitalizacion`, 6 preguntas, `timeS` `[60, 55, 50, 45, 40, 35]`.
    - `cazador`: «Cazador de errores», «Encuentra la casilla que está mal en el cuadro.», bloques `presupuesto`, `cuentas` y `prestamos`, 3 preguntas, `timeS` `[120, 120, 120]`.
  - `availableGames(settings: GroupSettings): GameId[]`:
    - `dias` y `interes`: si hay algún ejercicio abierto de uno de sus bloques.
    - `cazador`: si está abierto alguno de `CAZADOR_SOURCES`.
  - `CAZADOR_SOURCES = ['presupuesto.completo', 'presupuesto.guiado', 'cuentas.corriente', 'cuentas.corriente.guiado', 'cuentas.credito', 'cuentas.credito.guiado', 'prestamos.cuadro', 'prestamos.cuadro.guiado']`.
  - Las preguntas:
    - `type DiasQuestion = { kind: 'dias'; from: IsoDate; to: IsoDate; answer: number }`.
    - `type InteresQuestion = { kind: 'interes'; capital: Cents; ratePct: number; time: { unit: 'dias' | 'meses' | 'anios'; n: number }; basis: YearBasis; answer: Cents }`.
    - `type CazadorQuestion = { kind: 'cazador'; exercise: Exercise; values: Record<string, number>; wrongId: string; message: string | null }`.
    - `type Question = DiasQuestion | InteresQuestion | CazadorQuestion`.
  - `generateRound(game: GameId, seed: number, settings: GroupSettings): Question[]`.
    - Con la misma semilla y ajustes, siempre la misma ronda.
    - Lanza `Error('Juego no disponible')` si el juego no está en `availableGames(settings)`.
  - `gradeRound(game, seed, settings, answers: string[]): { results: boolean[]; correct: number; total: number }`. Una respuesta vacía o que falta cuenta como fallo.
  - `roundXp(correct: number, total: number): number` = `correct + (correct === total ? 3 : 0)`. Máximo por ronda: 13, 9 y 6, menos que un ejercicio guiado perfecto.
  - `cellText(spec: Pick<CellSpec, 'kind' | 'options'>, value: number): string`. Lo mismo que hoy pinta `ExerciseView` con «Ver solución».
- Reglas de cada juego:
  - **dias:**
    - `from` entre el 1-1 y el 31-12 de un año al azar entre 2025 y 2028;
    - `to` = `from` + 5 a 200 días;
    - `answer = daysBetween(from, to)` (días naturales).
    - La respuesta se lee con `parseInteger`.
  - **interes:**
    - capital de 1.000 a 50.000 € de 100 en 100; tipo anual de 1 a 12 % de 0,25 en 0,25;
    - tiempo: `dias` (30–360), `meses` (1–24) o `anios` (1–5), elegido al azar;
    - `basis`: 360 si el grupo tiene `comercial`, 365 si `civil`; con `ambos`, al azar en cada pregunta;
    - `answer = roundCents(capital × tipo/100 × t)`, con `t` = n/basis, n/12 o n;
    - acierta si `parseAmount(respuesta)` difiere como mucho 1 céntimo.
  - **cazador:**
    - genera con la semilla de la pregunta un ejercicio de una fuente abierta al azar; `values` = `solveSheet`;
    - elige una casilla **calculada** (`deps.length > 0`), de importe, que se vea en `exercise.tables`;
    - el valor falso sale de un `help[id].mistakes[].compute` que difiera del correcto en ≥ 100 céntimos; `message` es el de ese error;
    - si la casilla no tiene errores típicos, el valor es el correcto ± 5 % (mínimo 1 €) y `message` es `null`;
    - acierta si la respuesta es exactamente `wrongId`.
  - La semilla de cada pregunta sale de `createRng(seed)`: una ronda es reproducible entera.

- [ ] **Step 1: Escribir las pruebas** (`tests/unit/finan/games.test.ts`).
  - `generateRound` es determinista: misma semilla → misma ronda; otra semilla → otra.
  - El tamaño de cada ronda es `GAMES[game].size`.
  - **dias:**
    - `gradeRound('dias', s, set, ronda.map(q => String(q.answer)))` da todo bien;
    - del `2028-02-27` al `2028-03-02` son 4 (bisiesto): prueba directa de la función de una pregunta, `diasAnswer(from, to)`, exportada;
    - una respuesta vacía es un fallo.
  - **interes:**
    - con `yearBasis: 'civil'` todas las preguntas en días tienen `basis: 365`, y con `comercial`, 360;
    - con `ambos` salen las dos en 200 semillas;
    - 10.000 € al 6 % durante 90 días en base 360 → `15000` céntimos;
    - «150,01» acierta, «150,02» falla.
  - **cazador:**
    - en 200 semillas por fuente abierta, `wrongId` está en alguna fila de `exercise.tables`;
    - `|values[wrongId] − verdad| ≥ 100`;
    - el resto de `values` es la verdad.
  - `availableGames`:
    - con nada abierto → `[]`;
    - con solo `capitalizacion.dias` abierto → `['dias', 'interes']`;
    - con solo `prestamos.cuadro` → `['cazador']`;
    - `generateRound` de un juego no disponible lanza error.
  - `roundXp(10, 10) === 13`, `roundXp(7, 10) === 7`, `roundXp(0, 3) === 0`.
  - `tests/unit/finan/cellText.test.ts`: importe «1.234,56», tipo con `formatRate`, fecha «15/03», opción por su texto.
- [ ] **Step 2: Ejecutar** `npx vitest run tests/unit/finan/games.test.ts tests/unit/finan/cellText.test.ts` → FAIL (no existen).
- [ ] **Step 3: Implementar** los módulos de `games/` y `cellText`, y cambiar `ExerciseView` para que lo use.
- [ ] **Step 4: Ejecutar** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Minijuegos: motor de las rondas"`

### Task 2: Tope diario en los ajustes

**Files:**
- Create: `supabase/functions/_shared/finan/madrid.ts`
- Modify:
  - `supabase/functions/_shared/finan/settings.ts`
  - `src/finan/SettingsEditor.tsx`
  - `supabase/functions/practice-submit/index.ts`: usa `sameGeneration` y `madridMidnight` compartidos.
- Test:
  - `tests/unit/finan/settings.test.ts`
  - `tests/unit/finan/madrid.test.ts`
  - `tests/unit/SettingsEditor.test.tsx`
  - `tests/integration/practiceSubmit.test.ts`

**Interfaces:**
- Produces:
  - `GroupSettings.gamesDailyXp: number`: entero de 0 a 200, por defecto 30; fuera de rango o no numérico → 30 al leer.
  - `sameGeneration(sent: unknown, current: GroupSettings): boolean`: compara todo menos `open` y `gamesDailyXp`.
  - `madridMidnight(now: Date): string`: ISO UTC de las 00:00 de Madrid del día de `now`.

- [ ] **Step 1: Escribir las pruebas.**
  - `parseSettings({})` → `gamesDailyXp: 30`; `{ gamesDailyXp: 0 }` → 0; `250`, `-1`, `'20'` y `7.5` → 30.
  - `sameGeneration`:
    - solo cambia `gamesDailyXp` → `true`;
    - solo cambia `open` → `true`;
    - cambia `carriedWeight` → `false`;
    - `null` → `false`.
  - `madridMidnight`:
    - `2027-01-15T23:30:00Z` → `2027-01-15T23:00:00.000Z` (ya es 16 en Madrid);
    - `2027-07-15T21:30:00Z` → `2027-07-14T22:00:00.000Z`;
    - el 28-3-2027 (cambio de hora) → `2027-03-27T23:00:00.000Z`.
  - `SettingsEditor`: apartado «Minijuegos» con «Tope diario de XP de los minijuegos», que vale 30 y manda `gamesDailyXp: 50` al guardar; con 300, el mensaje «El tope tiene que estar entre 0 y 200».
  - Integración: un `practice-submit` con los ajustes iguales salvo `gamesDailyXp` se guarda (200).
- [ ] **Step 2: Ejecutar** las pruebas → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ejecutar** `npm test` y `npm run test:integration` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Minijuegos: tope diario de XP en los ajustes"`

### Task 3: Partidas en el servidor

**Files:**
- Create:
  - `supabase/migrations/20261228000001_finan_game_rounds.sql`
  - `supabase/functions/game-submit/index.ts`
  - `supabase/tests/database/22_finan_game_rounds.test.sql`
  - `tests/integration/gameSubmit.test.ts`
- Modify: `supabase/config.toml` (si las funciones se declaran ahí, como `practice-submit`)

**Interfaces:**
- Consumes: `generateRound`, `gradeRound`, `roundXp`, `availableGames`, `GAME_VERSION` (tarea 1); `sameGeneration`, `madridMidnight` (tarea 2).
- Produces:
  - Tabla `public.game_rounds`:
    - `id uuid pk`, `student_id uuid` (→ profiles), `group_id uuid` (→ groups), `school_year_id uuid` (→ school_years);
    - `game text check in ('dias','interes','cazador')`, `seed bigint check 0..4294967295`, `version int`;
    - `answers jsonb`, `correct int`, `total int` (check `0 <= correct <= total <= 20`);
    - `duration_ms int check 3000..1800000`, `xp int check >= 0`, `created_at timestamptz default now()`;
    - índice `(student_id, created_at)`.
  - RLS de `game_rounds`:
    - `select` para quien la jugó, el profesorado del grupo (`teaches_group`) y la Administración;
    - **ningún** `insert`, `update` ni `delete` para `authenticated` (`revoke`); solo `service_role`.
  - `POST game-submit`, con cuerpo `{ game, seed, answers: string[], durationMs, settings }`:
    - solo estudiante activo (403 `FORBIDDEN`);
    - 400 «Las respuestas no son válidas» si:
      - el juego no está en `GAME_IDS`;
      - la semilla no está en 0..2³²−1;
      - `answers` no es una lista de textos de como mucho 40 caracteres y del tamaño de la ronda;
      - `durationMs` está fuera de 3000..1800000;
    - sin matrícula este curso → 403 «No estás en ningún grupo este curso»;
    - juego no disponible con los ajustes del grupo → 403 «Este minijuego no está abierto»;
    - `!sameGeneration(settings, actuales)` → 409 «Tu profesor/a ha cambiado los ajustes. Vuelve a cargar el minijuego.»;
    - XP = `min(roundXp, max(0, tope − XP de minijuegos de hoy))`, con hoy contado desde `madridMidnight`;
    - responde `{ id, xp, correct, total, results, createdAt }`.

- [ ] **Step 1: Escribir las pruebas.**
  - pgTAP 22 (`plan(5)`):
    - una alumna no puede insertar en `game_rounds` (`42501`);
    - lee las suyas, no las de otro alumno;
    - su profesora las lee y un profesor de otro grupo no;
    - `correct > total` → `23514`.
  - `gameSubmit.test.ts`, con un grupo que tiene `capitalizacion.dias` abierto y tope 20:
    1. una ronda de `dias` toda bien → 200 con `correct: 10`, `xp: 13`, y la fila guardada con esa XP;
    2. la segunda ronda perfecta del día → `xp: 7`; la tercera → `xp: 0` (tope 20);
    3. una ronda con `correct` y `xp` en el cuerpo los ignora y corrige con lo escrito;
    4. `cazador` (no abierto) → 403 «Este minijuego no está abierto»;
    5. 9 respuestas en una ronda de 10 → 400; una respuesta de 41 caracteres → 400;
    6. ajustes con otro `yearBasis` → 409; con otro `gamesDailyXp` → 200;
    7. un profesor → 403.
- [ ] **Step 2: Ejecutar** `npx supabase test db` y `npx vitest run --config vitest.integration.config.ts tests/integration/gameSubmit.test.ts` → FAIL.
- [ ] **Step 3: Implementar** la migración y la función, copiando la forma de `practice-submit` (`getCaller`, `activeYearId`, `serviceClient`).
- [ ] **Step 4: Ejecutar** `npx supabase migration up`, después pgTAP y la integración → PASS.
- [ ] **Step 5: Commit** `git commit -m "Minijuegos: partidas corregidas en el servidor"`

### Task 4: Pantallas de los minijuegos

**Files:**
- Create:
  - `src/data/gameRounds.ts`
  - `src/games/GameScreen.tsx`, `DiasGame.tsx`, `InteresGame.tsx`, `CazadorGame.tsx`
- Modify:
  - `src/student/GamesPage.tsx` y `src/student/GamePage.tsx` (se reescriben)
  - `src/student/StudentNav.tsx`
  - `src/finan/SheetTable.tsx` (modo elegir)
  - `src/live/types.ts`, `src/teacher/liveView.ts`
- Test:
  - `tests/unit/GamesPage.test.tsx`, `tests/unit/GamePage.test.tsx`, `tests/unit/CazadorGame.test.tsx`
  - `tests/unit/gameRounds.test.ts`
  - `tests/unit/StudentHome.test.tsx` (menú), `tests/unit/liveView.test.ts`

**Interfaces:**
- Consumes: tarea 1 (`GAMES`, `generateRound`, `availableGames`) y `game-submit` (tarea 3).
- Produces:
  - `type GameRound = { id: string; studentId: string; game: GameId; seed: number; correct: number; total: number; durationMs: number; xp: number; createdAt: string }`.
  - `submitRound(r: { game; seed; answers; durationMs; settings }): Promise<{ xp: number; correct: number; total: number; results: boolean[] }>`. Lanza `SaveRefused` (de `exercisePractice.ts`) con el texto del servidor en un 4xx.
  - `listMyRounds(): Promise<GameRound[]>` y `listRoundsOfStudents(ids: string[]): Promise<GameRound[]>`, paginadas de 1000 en 1000 como `listAllMyPractice`.
  - `SheetTable` gana `onPick?: (id: string) => void` y `picked?: string`:
    - con `onPick`, cada casilla de la hoja es un botón (`aria-label` = la etiqueta de la casilla) en lugar de un campo;
    - `picked` marca la elegida.
  - `LiveActivity` gana `{ kind: 'game'; game: GameId; title: string }`; `liveView` lo enseña como «Jugando a <título>».
  - Rutas `/alumno/juegos` y `/alumno/juegos/:game` (las mismas de ahora, con las páginas nuevas).
  - Menú del alumnado: «Inicio», «Exámenes y tareas», «Minijuegos», «Trofeos», «Mi avatar».
- Comportamiento:
  - **GamesPage**, título «Minijuegos». Una tarjeta por juego con título, descripción y:
    - si está abierto: «Récord: N de M» (o «Todavía no has jugado») y el enlace «Jugar»;
    - si no: «Se abre cuando tu profesor/a abra ejercicios de <bloques>» (con los títulos de `BLOCKS`), sin enlace.
  - **GamePage:**
    - un juego que no existe o que no está abierto → «Este minijuego no está abierto para tu grupo» y «Volver a Minijuegos»;
    - si está abierto: botón «Empezar» → semilla con `newSeed()`, una pregunta cada vez con cuenta atrás de `timeS[i]` segundos;
    - acabado el tiempo, la pregunta cuenta como fallo y pasa a la siguiente;
    - al final, «N de M bien», la XP del servidor («+N XP») y los logros (como en `PracticeScreen`: `achievementsOf` con `role="status"` y nombre «Logros»), y el botón «Otra ronda».
  - **Preguntas de cada juego:**
    - **DiasGame:** «¿Cuántos días hay del 3 de marzo de 2027 al 18 de junio de 2027?» (fechas con el año), campo «Días» y «Responder» (o Intro).
    - **InteresGame:** «10.000,00 € al 6,00 % anual durante 90 días (año de 360 días)», campo «Interés (€)».
      - Con `meses` o `anios`, el tiempo en esa unidad y sin año.
    - **CazadorGame:** las tablas del ejercicio con `values` en modo elegir y la instrucción «Toca la casilla que está mal».
      - Al elegir: «¡Bien visto!» o «No era esa: la casilla mal era <etiqueta>», y el `message` si lo hay.
      - Después, «Siguiente».

- [ ] **Step 1: Escribir las pruebas.**
  - GamesPage:
    - con solo `capitalizacion.dias` abierto: «Jugar» en «¿Cuántos días?» y en «Interés exprés»;
    - «Cazador de errores» sin enlace y con «Se abre cuando tu profesor/a abra ejercicios de Presupuesto de tesorería, Liquidación de cuentas corrientes y de crédito o Préstamos»;
    - con una partida de 8 de 10, «Récord: 8 de 10».
  - GamePage:
    - `/alumno/juegos/cazador` sin nada abierto → el aviso;
    - en `dias`, con `submit` simulado que devuelve `{ xp: 13, correct: 10, total: 10, results }`: responder las 10 preguntas con la respuesta correcta (sacada de `generateRound` con la semilla del test, inyectada por la prop `newSeed`) → «10 de 10 bien» y «+13 XP»;
    - con temporizadores falsos, dejar pasar 20 s en la primera pregunta la cuenta como fallo y pasa a la segunda;
    - un `SaveRefused` enseña su texto.
  - CazadorGame: elegir la casilla `wrongId` → «¡Bien visto!»; otra → «No era esa: …».
  - `gameRounds.test.ts`:
    - `submitRound` llama a `game-submit` con el cuerpo exacto;
    - un 403 → `SaveRefused`;
    - `listMyRounds` pide 2 páginas cuando la primera trae 1000 filas.
  - Menú: los 5 enlaces en ese orden.
  - liveView: `{ kind: 'game', game: 'dias', title: '¿Cuántos días?' }` → «Jugando a ¿Cuántos días?».
- [ ] **Step 2: Ejecutar** las pruebas → FAIL.
- [ ] **Step 3: Implementar.** Borra `src/games/*` de teclear y sus pruebas **en esta tarea solo si nada más los importa**; si no, quedan para la tarea 6.
- [ ] **Step 4: Ejecutar** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Minijuegos: pantallas de juego"`

### Task 5: Los minijuegos en la motivación

**Files:**
- Modify:
  - `src/motivation/summary.ts`, `trophies.ts`, `goals.ts`
  - `src/student/motivationData.ts`, `MotivationCard.tsx`
  - `src/teacher/StudentPage.tsx`
- Test:
  - `tests/unit/motivation/{summary,trophies,goals}.test.ts`
  - `tests/unit/StudentPage.test.tsx`, `tests/unit/StudentHome.test.tsx`, `tests/unit/TrophiesPage.test.tsx`

**Interfaces:**
- Consumes: `GameRound` y `listMyRounds`/`listRoundsOfStudents` (tarea 4).
- Produces:
  - `MotivationInput` gana `rounds: GameRound[]` (obligatorio; los que lo llaman pasan `[]` si no tienen).
  - `Motivation.xp` = XP de prácticas + XP de partidas + XP de premios de retos.
  - Reto `xp`: suma la XP de prácticas **y de partidas** entre sus fechas.
  - Retos `exercises` y `perfect`: no cuentan partidas.
  - La racha sigue siendo de días con ejercicios; las partidas no cuentan.
  - Trofeo nuevo `{ id: 'cazador', name: 'Cazador de errores', description: 'Encuentra 10 errores en «Cazador de errores»', icon: 'target' }`, después de `learn`:
    - se gana con la suma de `correct` de las partidas `cazador` ≥ 10;
    - `TROPHIES.length` pasa a 31.
  - `TrophyInput` gana `rounds: GameRound[]`.
  - Ficha del profesorado: «Minijuegos: N partidas en la <evaluación> · X XP».
  - `MotivationCard` gana el enlace «Minijuegos».

- [ ] **Step 1: Escribir las pruebas.**
  - `summary`: 2 prácticas de 20 XP y una partida de 13 XP → `xp: 53`.
  - `goals`:
    - un reto `xp` de 30 con una práctica de 20 y una partida de 13 dentro de las fechas → cumplido;
    - un reto `exercises` no cuenta partidas.
  - `trophies`: 9 errores encontrados no dan `cazador`; 10 sí (rondas de `correct` 3, 3, 3 y 1).
  - Las pruebas que dicen «de 30» pasan a «de 31»: `TrophiesPage`, `StudentPage`, `StudentHome`.
  - `StudentPage`: con 2 partidas en la evaluación (13 y 7 XP) y una de una evaluación anterior → «Minijuegos: 2 partidas en la 2ª evaluación · 20 XP».
  - `StudentHome`: el enlace «Minijuegos» va a `/alumno/juegos`.
- [ ] **Step 2: Ejecutar** las pruebas → FAIL.
- [ ] **Step 3: Implementar.** `loadMyMotivation` carga `listMyRounds()`; `loadStudent` carga `listRoundsOfStudents([id])`; `GamePage` (tarea 4) pasa `rounds` a `achievementsOf`.
- [ ] **Step 4: Ejecutar** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Minijuegos: XP, retos y trofeo"`

### Task 6: Quitar el código de mecanografía

**Files:**
- Delete:
  - `src/practice/` entero, después de mover lo que se usa:
    - `formatTime` y `useExamClock` → `src/exams/clock.ts`;
    - `currentEvaluation` → `src/lib/evaluations.ts`.
  - `mondayOf` de `src/student/context.ts` → `src/motivation/streak.ts`, junto a `addDays`. Después se borra `context.ts`.
  - Del alumnado: `src/student/{PracticePage,LessonMap,RecentResults,AvatarView}.tsx`.
  - Del profesorado: `src/teacher/{TextsPage,TextDialog,UnlockDialog,GroupUnlockDialog,PpmChart}.tsx`.
  - Datos: `src/data/{practice,texts,games}.ts`.
  - Motivación heredada: `src/motivation/{typingAvatar,typingCelebrate,typingGoals,typingSummary,typingTrophies,xp,race,gamesXp}.ts`.
  - De la interfaz: `src/ui/Celebration.tsx` y `src/ui/applause.ts`, si solo los usa la mecanografía.
  - Del servidor: `supabase/functions/_shared/engine.ts`, si ninguna función lo importa.
  - Las pruebas unitarias, de integración y e2e de todo lo anterior (`tests/e2e/games.spec.ts`, `tests/e2e/practice.spec.ts` y las saltadas de mecanografía).
- Modify:
  - `src/App.tsx`: fuera `/profesor/textos`, `/alumno/leccion/...`, `/alumno/texto/...` y `/alumno/refuerzo`.
  - `src/teacher/TeacherPage.tsx`: fuera «Mis textos».
  - `src/teacher/StudentAside.tsx`: fuera `sumKeyErrors` y `PracticeResult`.
  - `src/student/TrophyBadge.tsx`: solo los iconos nuevos.
  - `src/data/motivation.ts`: fuera `TypingAvatarConfig`, `TypingGroupSettings`, `getTypingGroupSettings`, `groupBoard` y `BoardRow`.
  - `src/teacher/GroupNav.tsx`: quitar el comentario de la limpieza.
- Test: `npx tsc -p tsconfig.app.json --noEmit`, `npm test`, `npm run lint`, `npm run test:integration`.

**Interfaces:**
- Produces:
  - `src/exams/clock.ts`: `formatTime(s: number): string` y `useExamClock(...)`, con la misma firma de hoy.
  - `src/lib/evaluations.ts`: `currentEvaluation`, con la misma firma.
  - `mondayOf(today: string): string` en `src/motivation/streak.ts`.

- [ ] **Step 1: Mover los ayudantes** que usa el código vivo (lista de arriba), con sus pruebas, y cambiar los `import`. Ejecutar `npm test` → PASS.
- [ ] **Step 2: Borrar** la lista de arriba y las rutas.
  - Ejecutar `npx tsc -p tsconfig.app.json --noEmit`: cada error que quede es un `import` de un archivo vivo a uno borrado.
  - Si es un ayudante, muévelo como en el paso 1. Si es una pantalla de mecanografía, bórrala.
  - Lo que se mueva o se borre fuera de la lista lleva una línea en el libro de decisiones.
- [ ] **Step 3: Comprobar** que no queda nada:
  - `grep -rniE "ppm|pulsaciones|lecci[oó]n|mecanograf|typing|teclea" src tests` solo puede encontrar textos que no son de mecanografía; cada uno, revisado;
  - `npm test`, `npm run lint`, `npm run build` y `npm run test:integration` → PASS.
- [ ] **Step 4: Commit** `git commit -m "Limpieza: fuera el código de mecanografía"`

### Task 7: Quitar las tablas de mecanografía

**Files:**
- Create: `supabase/migrations/20261228000002_drop_typing.sql`, `supabase/tests/database/23_drop_typing.test.sql`
- Delete o modify: los pgTAP que prueban tablas borradas.
  - `05_practice`, `09_group_unlocks`, `11_games` y `12_min_accuracy` se borran.
  - De `10_motivation` se quitan las partes de `group_board` y `show_cars`; se quedan las de retos y avatar.

**Interfaces:**
- Produces, la migración, en este orden:
  1. **Comprobación:** un bloque `do $$ … $$` que lanza la excepción «Hay datos de mecanografía en <tabla>: no se borra nada» si alguna de `practice_results`, `custom_texts`, `lesson_unlocks`, `group_unlocks` o `game_results` tiene filas. Toda la migración va en una transacción, así que no se borra nada.
  2. `drop function` de `group_board`, `game_board` y de cada función cuyo código use esas tablas.
     - Para encontrarlas: `select proname from pg_proc where prosrc ~ 'practice_results|custom_texts|lesson_unlocks|group_unlocks|game_results'`, en local.
     - El trigger `set_practice_group` solo se borra si ya nadie lo usa.
  3. `alter table public.exams drop column custom_text_id`.
  4. `alter table public.group_settings drop column show_cars, drop column min_accuracy`.
  5. `drop table` de las cinco tablas, **sin** `cascade`: si algo depende de ellas, la migración falla y se ve qué es.

- [ ] **Step 1: Escribir la prueba.** pgTAP 23 (`plan(4)`):
  - `hasnt_table` de las cinco tablas (una aserción por tabla agrupada con `ok(not exists …)`);
  - `hasnt_column('exams', 'custom_text_id')`;
  - `hasnt_column('group_settings', 'show_cars')`;
  - `has_table('game_rounds')`.
- [ ] **Step 2: Comprobar la parada con datos.** Antes de escribir la migración, inserta una fila en `custom_texts` con `psql` en local. Aplica la migración: debe fallar con «Hay datos de mecanografía en custom_texts» y la tabla seguir ahí. Borra la fila.
- [ ] **Step 3: Implementar** la migración y ajustar los pgTAP antiguos.
- [ ] **Step 4: Ejecutar** `npx supabase db reset`, `npx supabase test db`, `npm run test:integration` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Limpieza: fuera las tablas de mecanografía"`

### Task 8: Extremo a extremo, guía y comprobación final

**Files:**
- Create: `tests/e2e/minijuegos.spec.ts`
- Modify: `docs/instalacion.md`

- [ ] **Step 1: Escribir** `minijuegos.spec.ts`:
  1. el profesor abre «Días entre dos fechas» y pone el tope diario en 15;
  2. la alumna ve «Minijuegos» en el menú, con «Cazador de errores» cerrado;
  3. juega «¿Cuántos días?» con todas las respuestas bien (calculadas con `generateRound` y la semilla de la URL `?semilla=`, que `GamePage` acepta como `PracticeScreen`) → «10 de 10 bien» y «+13 XP»;
  4. otra ronda perfecta → «+2 XP» (tope 15);
  5. en el inicio, la XP total es 15;
  6. en «En clase ahora», mientras juega, el profesor ve «Jugando a ¿Cuántos días?».
- [ ] **Step 2: Ejecutar** `npm run e2e -- --trace off --reporter=line` → PASS (sin pruebas saltadas de mecanografía).
- [ ] **Step 3: Escribir la guía.**
  - En `docs/instalacion.md`, el apartado de motivación explica los tres minijuegos, qué bloque abre cada uno, su XP y el tope diario.
  - Se añade `game-submit` a las funciones que hay que desplegar.
  - Fuera cualquier resto de mecanografía.
  - Se dice que la migración de limpieza se para si hay datos antiguos.
- [ ] **Step 4: Ejecutar todo:** `npm test && npm run lint && npm run build && npx supabase test db && npm run test:integration` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Minijuegos: prueba de extremo a extremo y guía"`

Después de fusionar en `main` (con permiso de la responsable):
1. comprobar en producción con `--dry-run` que se aplicarían las dos migraciones;
2. aplicarlas;
3. desplegar `game-submit` y `practice-submit` (usa `sameGeneration` compartido);
4. volver a publicar la web.
