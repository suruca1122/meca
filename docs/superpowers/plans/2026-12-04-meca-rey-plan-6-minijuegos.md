# Minijuegos (Plan 6) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cinco minijuegos de mecanografía que guardan partidas, dan XP y trofeos y muestran un top del grupo, sin tocar la nota ni la carrera.

**Architecture:** Tabla `game_results` (grupo y curso los pone el disparador de prácticas) y función `game_board`. Cada juego es un reductor puro (`start`, `tick(dt)`, `key(ch)`) probado con unidades, dentro de un marco común `GameShell` (inicio, pausa, final, guardado, celebración, estado en vivo). XP y trofeos de juegos se recalculan en el cliente con las partidas, como en el Plan 5.

**Tech Stack:** React 19 + TypeScript, Supabase (Postgres RLS, pgTAP), Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-minijuegos-design.md` (y la general `2026-12-03-meca-rey-design.md`, apartado 6).

## Global Constraints

- Interfaz en español. Nombres exactos de los juegos: «Lluvia de palabras», «Defiende la base», «Duelo contra el fantasma», «La oficina», «Letra a letra». Ids: `rain`, `defense`, `ghost`, `office`, `letters`.
- Menú del alumno: «Juegos» → `/alumno/juegos`; cada juego en `/alumno/juegos/<id>`.
- Palabras y letras: solo caracteres de las lecciones abiertas (estado distinto de `locked` en `lessonProgress(results, unlockedUpTo)`). Sin mayúsculas en palabras. Si hay menos de 20 palabras, se completa con grupos de 2–4 letras.
- «La oficina» exige la lección 8 abierta («Se abre con la lección 8»); documentos con @ € % / solo con la 9.
- XP: 5 por minuto (máx. 25 por partida) + 20 por récord del juego (no en la primera partida); máximo 100 XP de juegos por día de Madrid.
- Trofeos nuevos: `g5` «Los cinco juegos» («Has jugado a los cinco juegos»), `rain300` «Diluvio» («300 puntos en Lluvia de palabras»), `wave5` «Invencible» («Oleada 5 en Defiende la base»). Total 33.
- Top 5 por juego en la evaluación actual, solo si la comparación del grupo no es `none` (personal y staff siempre).
- Los juegos no cuentan para nota, carrera, PPM de práctica, «tiempo practicado» ni estados del panel.
- «Esc» pausa; pantalla final con «Jugar otra vez» y «Volver a los juegos».
- Migración aplicada al proyecto alojado y web republicada al final.

## Review Focus

1. Alumno sin prácticas (solo lección 1 abierta) → todos los juegos menos «La oficina» se pueden jugar (palabras de la fila guía + grupos de letras). Prueba unitaria de `gameWords`.
2. Partidas de varios días y más de 100 XP en un día → el tope es por día de Madrid (partida a las 23:30Z cuenta en el día siguiente). Prueba de `gamesXp`.
3. Un alumno de otro grupo o con comparación `none` no ve puntuaciones ajenas (pgTAP de `game_board`).
4. Puntuación imposible o duración fuera de rango → rechazada por la base de datos (pgTAP).
5. Salir del juego a mitad (navegar fuera o «Volver») → no se guarda partida ni salta la celebración; una partida de menos de 5 s no se guarda (prueba de `GameShell`).

---

### Task 1: Tabla `game_results` y `game_board`

**Files:**
- Create: `supabase/migrations/20261209000001_games.sql`, `supabase/tests/database/11_games.test.sql`

**Interfaces:**
- Produces: `public.game_results (id uuid pk default gen_random_uuid(), student_id uuid not null default auth.uid() → profiles, group_id uuid not null → groups, school_year_id uuid not null → school_years, game text check in ('rain','defense','ghost','office','letters'), score int check 0..100000, level int not null default 0 check 0..1000, duration_s int check 5..1800, accuracy numeric(4,3) check 0..1, created_at timestamptz default now())`, checks `score <= duration_s * 60` y `game <> 'ghost' or score <= 1500`. Disparador `before insert` con `public.set_practice_group()`.
- Produces: `public.game_board(gid uuid, since timestamptz) returns table (game text, student_id uuid, short_name text, is_me boolean, best int)` — top 5 por juego (mejor puntuación de cada alumno desde `since`, partidas de ese grupo), mismo nombre corto y reglas de visibilidad que `group_board` (staff siempre; alumno del grupo si `comparison <> 'none'`; su propia fila siempre).

- [ ] **Step 1: pgTAP** con el montaje de `10_motivation` (profa/Grupo A con alumnos X e Y, profb/Grupo B con Z): X inserta partida lives_ok y `group_id` = A; X inserta con `student_id` de Y → `42501`; profa inserta → falla; `duration_s 3` → `23514`; `score 99999, duration_s 10` → `23514`; ghost score 2000 → `23514`; update de X → 0 filas; Y ve 0 filas de X en la tabla, profa sí, profb no; `game_board` como Y con comparación por defecto ve a X; con `comparison = 'none'` solo ve su fila; como Z (otro grupo) 0 filas; como profa ve a ambos; anon sin permiso.
- [ ] **Step 2:** `npm run test:db` → FAIL.
- [ ] **Step 3:** Migración: tabla, disparador, RLS (select `student_id = auth.uid() or is_admin() or teaches_group(group_id)`; insert `student_id = auth.uid() and my_role() = 'student'`; delete `is_admin()`), índice `(group_id, game, score desc)`, función y permisos explícitos como en `20261208000001_motivation.sql`.
- [ ] **Step 4:** `npx supabase db reset && npm run test:db` → PASS.
- [ ] **Step 5:** Commit «Tabla de partidas de minijuegos».

### Task 2: Datos, palabras, XP y trofeos de juegos

**Files:**
- Create: `src/data/games.ts`, `src/games/catalog.ts`, `src/games/words.ts`, `src/motivation/gamesXp.ts`
- Modify: `src/motivation/trophies.ts`, `src/motivation/summary.ts`, `src/student/context.ts`, `tests/unit/studentCtx.ts`
- Test: `tests/unit/games/words.test.ts`, `tests/unit/motivation/gamesXp.test.ts`, `tests/unit/motivation/trophies.test.ts`, `tests/integration/games.test.ts`

**Interfaces:**
- `src/data/games.ts`: `GameId = 'rain'|'defense'|'ghost'|'office'|'letters'`; `GameResult = { id; studentId; game: GameId; score; level; durationS; accuracy; createdAt }`; `NewGame = Pick<GameResult,'game'|'score'|'level'|'durationS'|'accuracy'>`; `saveGame(g, db?) → Promise<GameResult>`; `listMyGames(db?)`; `listGames(studentIds: string[], db?)`; `GameBoardRow = { game; studentId; shortName; isMe; best }`; `gameBoard(groupId, since, db?)`.
- `src/games/catalog.ts`: `GAMES: { id: GameId; name; description; minLesson: number }[]` (office `minLesson: 8`, resto 1).
- `src/games/words.ts`: `openChars(lessons: LessonStatus[]): Set<string>` (newKeys de lecciones no cerradas, en minúscula salvo las de la lección 5, más espacio); `gameWords(chars): string[]` (de `WORDS`, solo minúsculas con caracteres abiertos; completa hasta 20 con grupos de 2–4 letras deterministas); `gameLetters(chars): string[]` (sin espacio ni salto); `officeDocs(chars): string[]` (plantillas fijas tipo «Factura 245 de mayo», «Pedido de 30 sillas», «Recibí 150 €»; filtradas por caracteres abiertos); `phrase(words, rng, length=120)`; `rng(seed)` (reutiliza el generador de `reinforcement.ts`, exportándolo como `seededRandom`).
- `src/motivation/gamesXp.ts`: `gameXp(g, previousBest)`; `gamesXp(games, todayCap=100) → number` (por orden de fecha, tope por `madridDay`); `bestScores(games) → Partial<Record<GameId, number>>`.
- `TrophyCtx` añade `games?: GameResult[]` (por defecto `[]`); `MotivationCtx` añade `games`; `motivationOf` suma `gamesXp(games)` al bonus; `pilotLevel(results, goals, unlockedUpTo, today, games = [])`.
- `StudentContext` añade `games: GameResult[]` y `gameBoard: GameBoardRow[]` (con `since` de la evaluación).

- [ ] **Step 1: Tests.**
  - `gameWords(openChars(lecciones con solo la 1 abierta))`: ≥ 20 entradas, todas con letras de `asdfjklñ`, incluye «sala» y «falda».
  - Con la 6 abierta incluye palabras con tilde («día»); sin ella, no.
  - `officeDocs` con la 8 abierta: no vacío, ninguno con «€»; con la 9, alguno con «€».
  - `gameXp({durationS: 120},null) === 10`; `gameXp({durationS: 600},null) === 25`; récord +20.
  - `gamesXp`: 6 partidas de 10 min el 2026-12-03 (Madrid) = 100; 5 el 2026-12-03 a mediodía + 1 a las `2026-12-03T23:30:00Z` (ya 4 en Madrid) = 125.
  - trofeos: `g5` con una partida de cada juego; `rain300`; `wave5` con `level: 5` en defense.
  - integración: alumno guarda partida; `listMyGames` la devuelve; compañero ve su fila en `gameBoard`; profesor la ve con `listGames`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test`, `npm run test:integration` → PASS.
- [ ] **Step 5:** Commit «Datos, palabras, XP y trofeos de los minijuegos».

### Task 3: Página de juegos, marco común y «Letra a letra»

**Files:**
- Create: `src/student/GamesPage.tsx`, `src/games/GameShell.tsx`, `src/games/letters.ts`, `src/games/LettersGame.tsx`, `src/student/GamePage.tsx`
- Modify: `src/App.tsx` (rutas `/alumno/juegos` y `/alumno/juegos/:game`), `src/student/StudentNav.tsx` («Juegos» entre «Inicio» y «Trofeos»), `src/live/types.ts` (`{ kind: 'game'; title: string }`), `src/index.css`
- Test: `tests/unit/games/letters.test.ts`, `tests/unit/GamesPage.test.tsx`, `tests/unit/GameShell.test.tsx`

**Interfaces:**
- Modelo de juego común (`src/games/types.ts`): `GameModel<S> = { start(seed: number): S; tick(s: S, dtMs: number): S; key(s: S, ch: string): S; over(s: S): boolean; score(s: S): number; level(s: S): number; accuracy(s: S): number }`.
- `letters.ts`: `lettersGame(letters: string[]): GameModel<LettersState>`; empieza con 2000 ms por letra, baja 5 % cada acierto hasta 600 ms; 3 fallos y acaba; puntos = aciertos.
- `GameShell({ game: GameId; ctx: StudentContext; model; render: (s) => ReactNode; save?: (g: NewGame) => Promise<GameResult> })`: pantalla «Pulsa una tecla para empezar»; bucle con `requestAnimationFrame` (inyectable para pruebas: prop `frame?`); «Esc» pausa/sigue («Pausa · pulsa Esc para seguir»); al acabar, si duró ≥ 5 s guarda, muestra «Puntuación», «Tu récord», «+N XP» y celebra (trofeos/nivel con `achievementsOf`, más «¡Nuevo récord en <juego>: N puntos!»). `useLiveActivity({ kind: 'game', title: nombre })`; cada tecla llama `live.key()`.
- `GamesPage`: tarjeta por juego (`role="article"`, nombre accesible = nombre del juego) con descripción, «Tu récord: N» o «Aún no has jugado», top 5 («(tú)») si procede, botón-enlace «Jugar»; «La oficina» sin enlace y con «Se abre con la lección 8» si no está abierta.

- [ ] **Step 1: Tests.**
  - `letters`: con `start(1)` la letra está en el alfabeto dado; tecla correcta suma 1 y cambia de letra; 3 fallos → `over`; `tick` más allá del tiempo cuenta como fallo.
  - `GameShell` con un modelo falso y `frame` manual: tecla inicia; «Esc» pausa (los `tick` no avanzan); al acabar con 6 s guarda una vez con `{game, score, level, durationS: 6, accuracy}` y muestra «+N XP»; con 3 s no guarda; con récord muestra «¡Nuevo récord en Letra a letra: 7 puntos!».
  - `GamesPage`: cinco tarjetas; récord propio; top con «(tú)»; con `comparison: 'none'` no hay top; sin lección 8, «Se abre con la lección 8» y sin enlace «Jugar» en «La oficina».
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar (estética de pista y piloto; letra grande en el centro, barra de tiempo).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit «Página de juegos y Letra a letra».

### Task 4: «Lluvia de palabras»

**Files:** Create `src/games/rain.ts`, `src/games/RainGame.tsx`; Modify `src/student/GamePage.tsx`; Test `tests/unit/games/rain.test.ts`

**Interfaces:** `rainGame(words: string[]): GameModel<RainState>`; `RainState.drops: { id; word; y: number /*0..1*/ }[]`, `typed: string`, `lives: 3`. Aparece una palabra cada 2,2 s (baja 4 % por palabra hasta 0,8 s); velocidad inicial 0,08/s, +3 % por palabra. Lo escrito apunta a la gota más baja cuya palabra empieza por lo escrito; tecla que no encaja con ninguna = error y se borra lo escrito; palabra completa → desaparece y suma su longitud; gota en `y ≥ 1` → pierde una vida.

- [ ] **Step 1: Tests:** palabra completa suma su longitud; tecla errónea cuenta error y limpia; gota al suelo quita vida; 3 vidas → `over`; con dos gotas que empiezan igual, apunta a la más baja.
- [ ] **Step 2:** FAIL. **Step 3:** implementar (gotas como conos/cartelitos que caen sobre la pista; lo escrito resaltado). **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit «Lluvia de palabras».

### Task 5: «Defiende la base»

**Files:** Create `src/games/defense.ts`, `src/games/DefenseGame.tsx`; Modify `GamePage.tsx`; Test `tests/unit/games/defense.test.ts`

**Interfaces:** `defenseGame(words): GameModel<DefenseState>`; oleada n = 3 + 2n invasores con palabra, bajan a 0,05 + 0,01n por segundo, salen escalonados cada 1,5 s; escribir la palabra derriba al invasor (+10); oleada vacía → +50 y siguiente; invasor que llega a la base quita un escudo (3); `level` = oleada alcanzada.

- [ ] **Step 1: Tests:** derribo suma 10; terminar oleada suma 50 y `level` sube; escudo perdido al llegar; 0 escudos → `over`.
- [ ] **Step 2–4** como arriba (nave/robots estilizados y base con escudos).
- [ ] **Step 5:** Commit «Defiende la base».

### Task 6: «Duelo contra el fantasma»

**Files:** Create `src/games/ghost.ts`, `src/games/GhostGame.tsx`; Modify `GamePage.tsx`; Test `tests/unit/games/ghost.test.ts`

**Interfaces:** `ghostGame(text: string, ghostPpm: number): GameModel<GhostState>` usando el motor `createSession/applyKey` de `src/practice/engine` (sin retroceso); el fantasma avanza `ghostPpm/60` caracteres por segundo; acaba al terminar el texto; `score` = pulsaciones correctas por minuto redondeadas; `level` = 1 si gana al fantasma, 0 si no. `ghostPpmFor(games, results)`: récord del fantasma, si no la mejor PPM de práctica, si no 60. Texto: `phrase(gameWords(chars), rng, 120)`.

- [ ] **Step 1: Tests:** el fantasma recorre 60 caracteres en 60 s a 60 PPM; texto terminado → `over`; gana si acaba antes; `ghostPpmFor` con y sin datos.
- [ ] **Step 2–4** (dos coches en una pista horizontal; el fantasma semitransparente; el texto debajo con `TextView`).
- [ ] **Step 5:** Commit «Duelo contra el fantasma».

### Task 7: «La oficina»

**Files:** Create `src/games/office.ts`, `src/games/OfficeGame.tsx`; Modify `GamePage.tsx`; Test `tests/unit/games/office.test.ts`

**Interfaces:** `officeGame(docs: string[]): GameModel<OfficeState>`; llega un documento cada 6 s (−4 % por documento, mínimo 2,5 s) a una bandeja; se escribe el primero de la bandeja carácter a carácter (error no avanza y cuenta); terminado → sale y suma su longitud; 5 en la bandeja → `over`. `GamePage` muestra «Se abre con la lección 8» y no arranca si no está abierta.

- [ ] **Step 1: Tests:** documento escrito suma su longitud; error cuenta y no avanza; con 5 en la bandeja acaba; la ruta sin la lección 8 muestra el aviso.
- [ ] **Step 2–4** (bandeja de papeles apilados).
- [ ] **Step 5:** Commit «La oficina».

### Task 8: El profesor ve los juegos

**Files:** Modify `src/live/alerts.ts` (`cardState`: `game` si `activity.kind === 'game'` y no en pausa), `src/teacher/liveView.ts` (`activityText`: «Minijuego: <título>»), `src/teacher/StudentPage.tsx` (carga `listGames([id])`; sección «Motivación»: «Partidas: N · Tiempo jugando: X min» de la evaluación; nivel con juegos), `src/teacher/GroupOverview.tsx` (nivel del aside con juegos: `listGames(ids)`); Tests: `tests/unit/LivePage.test.tsx` o de `alerts`, `StudentPage.test.tsx`, `GroupOverview.test.tsx`

- [ ] **Step 1: Tests:** estado «Minijuego» y texto «Minijuego: Lluvia de palabras»; contador «En minijuego» 1; ficha con «Partidas: 2 · Tiempo jugando: 3 min».
- [ ] **Step 2–4.**
- [ ] **Step 5:** Commit «El profesor ve los minijuegos».

### Task 9: e2e, guía y publicación

**Files:** Create `tests/e2e/games.spec.ts`; Modify `docs/instalacion.md` (sección «4 sexies. Minijuegos»)

- [ ] **Step 1: e2e:** alumno entra en «Juegos», juega «Letra a letra» pulsando las letras que salen durante ≥ 6 s y luego falla 3 veces; ve la pantalla final con «+… XP» (cierra la celebración si sale); vuelve y ve «Tu récord»; la profesora ve «Partidas: 1» en su ficha.
- [ ] **Step 2:** `npm run e2e -- --trace off`, `npm test`, `npm run test:db`, `npm run test:integration`, `npm run build`, `npm run lint` → PASS.
- [ ] **Step 3:** guía; commit «Prueba de extremo a extremo de los minijuegos y guía».
- [ ] **Step 4:** migración al alojado (`--dry-run` primero) y `./scripts/deploy-cloudflare.sh`; comprobar `modified_on`.
