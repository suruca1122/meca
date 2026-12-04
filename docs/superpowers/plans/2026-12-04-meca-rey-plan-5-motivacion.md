# Meca-Rey · Plan 5: Motivación — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El alumno tiene motivos para practicar más: XP y nivel de piloto, racha, la carrera hacia el 10, unos 30 trofeos, objetivos del profesor con premio, avatar de piloto personalizable, celebraciones y ranking de mejora (boceto 1). El profesor pone objetivos y decide la comparación.

**Architecture:**
- Todo lo que se puede calcular a partir de las prácticas es **función pura** en `src/motivation/` (XP, nivel, racha, trofeos, carrera, progreso de objetivos, piezas desbloqueadas), probada con datos inyectados. No se guarda XP ni trofeos: se recalculan. Así no hay nada que desincronizar ni que el alumno pueda inflar escribiendo en la base de datos.
- Lo único nuevo que se guarda: ajustes de comparación del grupo (`group_settings`), objetivos (`goals`) y el avatar de cada alumno (`avatars`).
- Ranking y coches de compañeros: el alumno no puede leer prácticas ajenas (RLS). Una función `security definer` `group_board(gid, since, week_start)` devuelve **solo** lo que el ajuste del grupo permite: nombre corto («Iker P.»), PPM para el ranking y, si se ven los coches, los mejores resultados (PPM, errores) para calcular su posición en la carrera.
- Celebraciones: confeti con CSS y aplausos sintetizados con Web Audio (sin archivos). Se respeta `prefers-reduced-motion` y el alumno puede quitar el sonido.

**Tech Stack:** el de los planes 1–4. Sin dependencias nuevas.

**Spec:** `docs/superpowers/specs/2026-12-03-meca-rey-design.md`, apartados 2 (permisos), 6 (motivación) y 7 (ficha: trofeos, objetivos, avatar). Boceto 1 (inicio del alumno) en `bocetos/Meca-Rey-bocetos.pdf`, página 2. Minijuegos: plan 6 (no entran aquí).

## Decisiones de este plan (la responsable puede cambiarlas)

1. **XP por práctica** = minutos de la práctica × 10 (máximo 30 minutos por práctica) × factor de precisión (≥ 98 %: 1,5; ≥ 95 %: 1,2; ≥ 90 %: 1; menos: 0,5), redondeado, **+ 50** si bate su mejor PPM (desde su segunda práctica). Más los XP de premios de objetivos cumplidos.
2. **Nivel:** el nivel *n* pide `500 + 250·(n−1)` XP para pasar al siguiente (nivel 7 → 2.000, como el boceto). Se empieza en nivel 1.
3. **Racha:** días seguidos (hora de Madrid) con al menos una práctica. Si hoy aún no ha practicado, la racha de ayer sigue viva hasta medianoche.
4. **La carrera:** posición = mejor nota estimada (`gradeExercise`) de sus prácticas de la evaluación actual con la configuración de su grupo; banderas en 5 y 10. Texto: «Vas por el 6,2 · ¡ya has pasado el 5!» / «Vas por el 3,8 · te faltan 1,2 para el 5». Debajo: «Tu posición se calcula con tu mejor práctica: 138 PPM · 4 errores (el 6 admite 7 sin restar). Los exámenes son los que cuentan para la nota.»
5. **Comparación**, por defecto **ranking de mejora semanal**; coches de compañeros **ocultos** por defecto. Mejora semanal = mejor PPM desde el lunes (Madrid) − mejor PPM anterior a ese lunes en el curso. Solo entran alumnos con práctica esta semana y alguna anterior; se ordena de más a menos; los 5 primeros y el propio alumno. Ranking de PPM = mejor PPM de la evaluación actual.
6. **Objetivos** de tres tipos: «Practicar N minutos» entre dos fechas, «Llegar a N PPM» antes de una fecha, «Terminar las lecciones 1–N». Premio: XP, un trofeo con nombre propio, o una pieza de avatar. Cumplido = alcanzado antes del final del día de la fecha límite (Madrid). Los objetivos vencidos y no cumplidos se ven como «No conseguido».
7. **Trofeos:** 30, de la lista de la Task 1 (más los de objetivos del profesor, que se suman aparte). «Aprobado» solo cuenta exámenes cuya nota el profesor ha mostrado.
8. **Avatar:** casco y coche dibujados en SVG propio. Partes: color del casco, color del coche, visera, pegatina, accesorio y estela. Cada pieza se desbloquea por nivel, por trofeo o por premio de objetivo (catálogo en la Task 5). El servidor guarda la elección; la comprobación de que la pieza está desbloqueada es solo del navegador (es cosmético).
9. **Nombres cortos** en ranking y carrera: nombre + inicial del primer apellido («Iker P.»). Nunca el nombre de usuario.

## Global Constraints

- Interfaz en español, sin errores; textos fijos copiados de este plan.
- Nada de esto cambia la nota oficial ni el panel de notas.
- Sin dependencias nuevas; sin archivos de sonido ni imágenes externas.
- Accesible: todo con teclado, estados también con texto, gráficos con `aria-label`, animaciones desactivadas con `prefers-reduced-motion`.
- Funciona en los temas claro, oscuro, neón y alto contraste (variables CSS existentes).
- Migraciones con permisos explícitos (`revoke all … grant …`) como las anteriores; aplicadas al proyecto alojado al final.

## Review Focus

1. Alumno sin prácticas, sin grupo o sin evaluación con fechas → la pantalla de inicio no falla y muestra estados vacíos («Todavía no has practicado…»).
2. Compañero de otro grupo o alumno con comparación «sin comparación» → `group_board` no devuelve datos ajenos (pgTAP).
3. Prácticas pendientes de subir (sin conexión) y cambio de día a medianoche de Madrid → racha y XP cuentan por día de Madrid (pruebas con fechas UTC en el límite).
4. Alumno dado de baja o profesor que cambia de grupo → objetivos y ajustes siguen al grupo, no al profesor (RLS por `teaches_group`).
5. Una práctica que bate récord y da trofeo y sube de nivel a la vez → una sola celebración con todo listado, no tres seguidas.

---

### Task 1: Motor de motivación (funciones puras)

**Files:**
- Create: `src/motivation/xp.ts`, `src/motivation/streak.ts`, `src/motivation/trophies.ts`, `src/motivation/race.ts`
- Test: `tests/unit/motivation/xp.test.ts`, `streak.test.ts`, `trophies.test.ts`, `race.test.ts`

**Interfaces:**
- Produces:
  - `practiceXp(r: PracticeResult, previousBest: number | null): number`
  - `totalXp(results: PracticeResult[], bonusXp?: number): number` (ordena por `createdAt` y aplica el récord en orden)
  - `levelOf(xp: number): { level: number; into: number; need: number }`
  - `streakDays(results: Pick<PracticeResult,'createdAt'>[], today: string /* YYYY-MM-DD Madrid */): number`
  - `type TrophyCtx = { results: PracticeResult[]; lessons: LessonStatus[]; exams: MyExam[]; today: string }`
  - `type Trophy = { id: string; name: string; description: string; icon: 'check'|'flame'|'bolt'|'target'|'star'|'clock'|'book'|'flag' }`
  - `TROPHIES: Trophy[]` (30) y `earnedTrophies(ctx: TrophyCtx): Set<string>`
  - `raceStanding(results: PracticeResult[], config: GradeConfig, period: Period): { grade: number; best: PracticeResult } | null`
- Consumes: `lessonProgress` (`src/practice/progress.ts`), `gradeExercise` (`@shared/grade`), `Period`/`inPeriod` (`src/teacher/stats.ts`), `madridDay` o equivalente de `src/lib/madrid.ts`.

Trofeos (id · nombre · condición):
- Lecciones: `l3` «Fila guía» lecciones 1–3 superadas · `l4` «Todas las filas» 1–4 · `l6` «Mayúsculas y tildes» 1–6 · `l9` «Números y símbolos» 1–9 · `l12` «Frases» 1–12 · `l16` «Correos y cartas» 1–16 · `l20` «Todas las lecciones» 1–20 · `perfect` «Sin fallos» un ejercicio de lección con 0 errores · `perfect5` «Mano firme» 5 ejercicios con 0 errores.
- Velocidad (mejor PPM): `p100` «100 PPM» · `p125` «125 PPM» · `p150` «Velocista» · `p175` «175 PPM» · `p200` «Rayo» 200 · `p250` «Supersónico» 250.
- Constancia: `s3` «Racha de 3» · `s5` «Racha de 5» · `s10` «Racha de 10» · `s20` «Racha de 20» (mejor racha histórica, no solo la actual).
- Tiempo total: `t1h` «Primera hora» · `t5h` «5 horas» · `t10h` «10 horas» · `t25h` «25 horas».
- Volumen: `n1` «Primera práctica» · `n50` «50 ejercicios» · `n200` «200 ejercicios».
- Precisión: `a98` «Precisión 98» 10 prácticas seguidas ≥ 98 %.
- Textos y refuerzo: `text` «Lector» primera práctica con un texto del profesor · `reinf` «Refuerzo» 5 prácticas de refuerzo.
- Exámenes: `exam5` «Aprobado» 5 o más en un examen con nota visible.

- [ ] **Step 1: Tests.** Valores exactos:
  - `practiceXp({durationMs: 120000, accuracy: 0.99}, null) === 30`; con `accuracy 0.96` → 24; `0.92` → 20; `0.80` → 10; 60 min a 0.99 → 450 (tope 30 min); con `ppm 140`, `previousBest 130` → +50.
  - `levelOf(0)` → `{level 1, into 0, need 500}`; `levelOf(500)` → nivel 2, need 750; `levelOf(8840)` → `{level 7, into 1340, need 2000}`.
  - `streakDays`: prácticas el 02 y 03 de diciembre, hoy 04 sin práctica → 2; con práctica hoy → 3; hueco el 02 → 1; práctica a las 23:30 UTC del 03 cuenta como día 04 de Madrid (CET +1).
  - `earnedTrophies`: lecciones 1–3 superadas → contiene `l3` y no `l4`; mejor PPM 151 → `p150` sí, `p175` no; examen con `grade 4.9` → sin `exam5`; `grade null` (oculta) → sin `exam5`; 10 seguidas ≥ 0,98 → `a98`. `TROPHIES.length === 30`, ids únicos.
  - `raceStanding`: con config por defecto medio 2ª evaluación, resultados (138 PPM, 4 err) y (150 PPM, 12 err) → elige el de mayor `grade`; fuera del periodo no cuenta; sin resultados → `null`.
- [ ] **Step 2:** `npx vitest run tests/unit/motivation` → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** PASS.
- [ ] **Step 5: Commit** «Motor de motivación: XP, nivel, racha, trofeos y carrera».

### Task 2: Base de datos: ajustes, objetivos, avatar y `group_board`

**Files:**
- Create: `supabase/migrations/20261208000001_motivation.sql`, `supabase/tests/database/10_motivation.test.sql`

**Interfaces:**
- Produces:
  - `group_settings (group_id pk → groups on delete cascade, comparison text not null default 'improvement' check in ('none','ppm','improvement'), show_cars boolean not null default false, updated_at)`. RLS: leer admin / profesor del grupo / alumnos del grupo; crear y cambiar admin / profesor del grupo.
  - `goals (id uuid pk, group_id → groups on delete cascade, title text 1..120, kind text check in ('minutes','ppm','lessons'), target int > 0, starts_on date not null, due_on date not null check (due_on >= starts_on), reward_kind text check in ('xp','trophy','piece'), reward_value text not null 1..60, created_by default auth.uid(), created_at)`. `kind='lessons'` → target 1..20. RLS: leer como `group_settings`; crear, cambiar y borrar admin / profesor del grupo.
  - `avatars (student_id pk default auth.uid() → profiles, config jsonb not null, updated_at)`. RLS: leer el propio alumno, su profesor (`can_see_profile`) y admin; crear y cambiar solo el propio alumno (`student_id = auth.uid() and my_role()='student'`).
  - `group_board(gid uuid, since timestamptz, week_start timestamptz) returns table (student_id uuid, short_name text, is_me boolean, ranking_value numeric, results jsonb)`, `security definer`:
    - Acceso: admin, profesor del grupo o alumno del grupo; si no, 0 filas.
    - `short_name` = primera palabra de `full_name` + inicial de la segunda + «.».
    - `ranking_value`: según `comparison`: `'ppm'` → mejor PPM desde `since`; `'improvement'` → mejor PPM desde `week_start` − mejor PPM antes de `week_start` (null si falta alguna); `'none'` → null.
    - `results`: si `show_cars` (o quien llama es profesor/admin), los 20 mejores `[ppm, errors]` desde `since` ordenados por PPM; si no, null.
    - Para un alumno, las filas de compañeros solo salen si `comparison <> 'none'` o `show_cars`; su propia fila sale siempre. Solo alumnos activos matriculados en el grupo.
- [ ] **Step 1: pgTAP** (montaje como `09_group_unlocks`, más prácticas sembradas como `service_role`/superusuario): profa crea ajustes y objetivo en su grupo; profb no (42501); alumno lee ajustes y objetivos de su grupo y no puede escribirlos; alumno guarda su avatar y no el de otro; profesor lee el avatar de su alumno; `group_board` como alumno con `'none'` y sin coches → 1 fila (la suya); con `'improvement'` → filas de compañeros con `results` null y `ranking_value` correcto; con `show_cars` → `results` con pares; alumno de otro grupo → 0 filas; `kind='lessons', target 21` → 23514.
- [ ] **Step 2:** `npm run test:db` → FAIL.
- [ ] **Step 3: Migración.**
- [ ] **Step 4:** `npx supabase db reset && npm run test:db` → PASS.
- [ ] **Step 5: Commit** «Base de datos de la motivación».

### Task 3: Capa de datos y contexto del alumno

**Files:**
- Create: `src/data/motivation.ts`; Test: `tests/integration/motivation.test.ts`
- Modify: `src/student/context.ts` (añade `settings`, `goals`, `avatar`, `evaluation` actual y `board`)

**Interfaces:**
- Produces:
  - `type GroupSettings = { comparison: 'none'|'ppm'|'improvement'; showCars: boolean }`; `getGroupSettings(groupId, db?)` (por defecto `{improvement, false}`), `saveGroupSettings(groupId, s, db?)`.
  - `type Goal = { id; groupId; title; kind: 'minutes'|'ppm'|'lessons'; target; startsOn; dueOn; rewardKind: 'xp'|'trophy'|'piece'; rewardValue }`; `listGoals(groupId, db?)`, `saveGoal(g, db?)`, `deleteGoal(id, db?)`.
  - `type AvatarConfig = { helmet: string; car: string; visor: string; sticker: string; accessory: string; trail: string }`; `getAvatar(studentId, db?) → AvatarConfig | null`, `saveAvatar(cfg, db?)`.
  - `type BoardRow = { studentId; shortName; isMe; rankingValue: number | null; results: [number, number][] | null }`; `groupBoard(groupId, since: string, weekStart: string, db?)`.
  - `StudentContext` gana `settings: GroupSettings; goals: Goal[]; avatar: AvatarConfig | null; period: Period; board: BoardRow[]`.
- [ ] **Step 1: Integración:** profesor guarda ajustes y un objetivo; el alumno los lee en `loadStudentContext`; el alumno guarda y lee su avatar; `groupBoard` con dos alumnos y ranking de mejora devuelve los dos nombres cortos y `isMe` correcto.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** `npm run test:integration` y `npm test` PASS.
- [ ] **Step 5: Commit** «Datos de la motivación».

### Task 4: Objetivos: progreso y premios (funciones puras)

**Files:**
- Create: `src/motivation/goals.ts`; Test: `tests/unit/motivation/goals.test.ts`

**Interfaces:**
- Produces:
  - `type GoalProgress = { goal: Goal; value: number; target: number; done: boolean; expired: boolean; label: string }`
  - `goalProgress(goal: Goal, results: PracticeResult[], lessons: LessonStatus[], today: string): GoalProgress`
  - `goalRewards(progress: GoalProgress[]): { xp: number; trophies: string[]; pieces: string[] }` (solo los `done`)
- Etiquetas exactas: minutos → «1 h 25 min / 2 h» (con `formatDuration`); PPM → «138 / 150 PPM»; lecciones → «7 / 10». Premio: «Premio: 200 XP» · «Premio: Trofeo «Velocista»» · «Premio: <nombre de la pieza> para tu avatar».
- [ ] **Step 1: Tests**: minutos solo cuentan prácticas entre `startsOn` y `dueOn` (Madrid, ambos incluidos); PPM alcanzado tras `dueOn` no cuenta; lecciones 1–10 con 7 superadas → «7 / 10», no `done`; vencido sin cumplir → `expired: true`; `goalRewards` suma XP de los cumplidos.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5: Commit** «Progreso y premios de los objetivos».

### Task 5: Avatar de piloto

**Files:**
- Create: `src/motivation/avatar.ts` (catálogo y desbloqueos), `src/student/AvatarView.tsx` (SVG), `src/student/AvatarPage.tsx` (ruta `/alumno/avatar`)
- Modify: `src/App.tsx`
- Test: `tests/unit/motivation/avatar.test.ts`, `tests/unit/AvatarPage.test.tsx`

**Interfaces:**
- Produces:
  - `type Piece = { id: string; part: keyof AvatarConfig; name: string; value: string; unlock: { level: number } | { trophy: string } | { goal: true } }`
  - `PIECES: Piece[]`, `DEFAULT_AVATAR: AvatarConfig`, `unlockedPieces(level: number, trophies: Set<string>, goalPieces: string[]): Set<string>`, `pieceLabel(p: Piece): string` («Nivel 3», «Trofeo «Racha de 5»», «Premio de tu profesor»).
  - `AvatarView({ config, size?, title? })`: SVG con `role="img"` y `aria-label` «Avatar: casco <color>, coche <color>…».
- Catálogo mínimo: 8 colores de casco y 8 de coche (2 libres, el resto por niveles 2–12), 3 viseras, 6 pegatinas (rayo, estrella, número 7, llama, bandera, corona), 4 accesorios (ninguno, alerón, gafas, antena), 5 estelas (ninguna, humo, chispas, fuego, arcoíris). Las de premio de objetivo (`goal: true`): estela «Estela de fuego», pegatina «Corona».
- Página: vista previa grande, una fila por parte con botones `aria-pressed`; bloqueadas deshabilitadas con su `pieceLabel`; «Guardar avatar» → `saveAvatar` y mensaje «Avatar guardado.».
- [ ] **Step 1: Tests**: nivel 1 sin trofeos → solo piezas libres; nivel 5 → colores hasta nivel 5; pieza de objetivo solo si está en `goalPieces`; la página no deja elegir una pieza bloqueada y guarda la elegida.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5: Commit** «Avatar de piloto personalizable».

### Task 6: Inicio del alumno (boceto 1) y página de trofeos

**Files:**
- Create: `src/student/PilotCard.tsx`, `src/student/RaceCard.tsx`, `src/student/GoalsCard.tsx`, `src/student/RankingCard.tsx`, `src/student/TrophiesCard.tsx`, `src/student/TrophiesPage.tsx` (ruta `/alumno/trofeos`), `src/student/StudentNav.tsx`
- Modify: `src/student/StudentHome.tsx`, `src/App.tsx`, `src/index.css`
- Test: `tests/unit/StudentHome.test.tsx` (nuevo), `tests/unit/RaceCard.test.tsx`, `tests/unit/RankingCard.test.tsx`

**Interfaces:**
- Consumes: Tasks 1, 3, 4, 5. `StudentHome` acepta `load?: () => Promise<StudentContext>` y `today?: string` para las pruebas.
- Copia exacta:
  - Ficha: «PILOTO · NIVEL 7», «¡Hola, Lucía!» (primer nombre), barra «Experiencia» «1.340 / 2.000 XP», tarjetas «6 días» / «Racha», «138» / «Mejor PPM», «96%» / «Precisión» (media de las últimas 10), botón «Personalizar avatar».
  - Carrera: «LA CARRERA · 2ª EVALUACIÓN», frase de la decisión 4, pista con marcas 0–10, «APROBADO» en el 5 y «META 10» en el 10, coche del alumno con su avatar; compañeros con sus iniciales si `showCars`. Sin prácticas: «Haz tu primera práctica para salir a la pista.» Botón «Seguir practicando · Lección N».
  - Objetivos: «Objetivos de tu profesor/a»; vacío: «Tu profesor/a todavía no ha puesto objetivos.»; cumplido: «¡Conseguido!»; vencido: «No conseguido».
  - Ranking: «Ranking de mejora» + «Esta semana» (o «Ranking de PPM» + «Esta evaluación»); fila propia «Lucía G. (tú)» resaltada; valor «+26 PPM»; nota «Se ordena por cuánto has mejorado tus PPM, no por quién es más rápido.»; con `'none'` la tarjeta no aparece.
  - Trofeos: «Trofeos», «9 de 32 conseguidos» (30 + los de objetivos con premio trofeo), los 6 últimos conseguidos y los 2 más cercanos bloqueados (candado + texto), enlace «Ver todos los trofeos».
  - Nav del alumno: «Inicio», «Trofeos», «Avatar», «Exámenes» (ancla a la tarjeta de exámenes del inicio).
- Las tarjetas existentes (exámenes, lecciones, textos, refuerzo, últimas prácticas) se quedan debajo.
- [ ] **Step 1: Tests** con contexto inyectado: los textos de arriba; alumno sin prácticas no falla y muestra los vacíos; `'none'` oculta el ranking; `showCars` pinta un coche por compañero con `aria-label` «Iker P.: 6,8»; ranking marca «(tú)».
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5: Commit** «Inicio del alumno con ficha de piloto, carrera, objetivos, ranking y trofeos».

### Task 7: Celebraciones

**Files:**
- Create: `src/motivation/celebrate.ts` (qué celebrar), `src/ui/Celebration.tsx` (confeti + aplausos), `src/ui/applause.ts`
- Modify: `src/student/PracticePage.tsx` (tras guardar), `src/practice/ResultPanel.tsx` si hace falta
- Test: `tests/unit/motivation/celebrate.test.ts`, `tests/unit/Celebration.test.tsx`

**Interfaces:**
- Produces:
  - `type Achievement = { kind: 'trophy'|'level'|'record'|'goal'; text: string }`
  - `achievementsOf(before: MotivationSnapshot, after: MotivationSnapshot): Achievement[]` con `type MotivationSnapshot = { trophies: Set<string>; level: number; bestPpm: number | null; goalsDone: Set<string> }` y `snapshotOf(ctx, results, today): MotivationSnapshot`.
  - Textos: «¡Trofeo nuevo: Racha de 5!», «¡Subes a nivel 8!», «¡Nuevo récord personal: 142 PPM!», «¡Objetivo cumplido: Practicar 2 horas esta semana!».
  - `Celebration({ achievements, onClose })`: diálogo con la lista, confeti (oculto con `prefers-reduced-motion`), casilla «Sonido de aplausos» guardada en `localStorage['meca.applause']` (por defecto activada); botón «Seguir».
  - `playApplause()`: ráfagas de ruido blanco filtrado con Web Audio, ~1,5 s; no hace nada si no hay `AudioContext`.
- [ ] **Step 1: Tests**: récord + trofeo + nivel a la vez → 3 logros en un solo diálogo; primera práctica no cuenta como récord; sin logros no se abre; la casilla desmarcada no llama a `playApplause` (inyectado).
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5: Commit** «Celebraciones con confeti y aplausos».

### Task 8: Profesor: objetivos y ajustes del grupo

**Files:**
- Create: `src/teacher/GoalsPage.tsx` (ruta `/profesor/grupo/:groupId/objetivos`), `src/teacher/GoalDialog.tsx`, `src/teacher/GroupSettingsPage.tsx` (ruta `/profesor/grupo/:groupId/ajustes`)
- Modify: `src/teacher/GroupNav.tsx` (enlaces «Objetivos y premios» y «Ajustes del grupo», tras «Configuración de la nota»), `src/App.tsx`, `src/teacher/StudentAside.tsx` y `src/teacher/StudentPage.tsx` («Piloto · nivel N», avatar pequeño, trofeos conseguidos y objetivos cumplidos)
- Test: `tests/unit/GoalsPage.test.tsx`, `tests/unit/GoalDialog.test.tsx`, `tests/unit/GroupSettingsPage.test.tsx`

**Interfaces:**
- Consumes: Tasks 3 y 4.
- Objetivos: lista con título, tipo, fechas, premio y «Lo han conseguido: 12 / 24»; al desplegar, una fila por alumno con su progreso. «+ Nuevo objetivo» abre `GoalDialog` con «Título», «Tipo» (Practicar minutos / Llegar a PPM / Terminar lecciones), «Meta», «Desde», «Hasta», «Premio» (XP / Trofeo / Pieza de avatar) y su valor (XP: número; trofeo: nombre; pieza: lista de piezas `goal: true`). Validación: fechas en orden, meta > 0, lecciones ≤ 20. Editar y «Borrar» (con confirmación «¿Borrar el objetivo «…»? Los alumnos dejarán de verlo.»).
- Ajustes: «Comparación entre alumnos»: radios «Sin comparación», «Ranking de PPM», «Ranking de mejora semanal (recomendado)»; casilla «Mostrar los coches de los compañeros en la carrera»; «Guardar» → «Ajustes guardados.».
- [ ] **Step 1: Tests**: crear objetivo llama a `saveGoal` con los campos; validación de fechas muestra «La fecha de fin no puede ser anterior a la de inicio.»; ajustes guarda `{comparison:'ppm', showCars:true}`; GroupNav incluye los dos enlaces.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5: Commit** «Objetivos y ajustes del grupo para el profesor».

### Task 9: Extremo a extremo, guía y publicación

**Files:**
- Create: `tests/e2e/motivation.spec.ts`
- Modify: `docs/instalacion.md` (sección «4 quinquies. Motivación»: XP, trofeos, carrera, objetivos, comparación; que no cuenta para la nota)

- [ ] **Step 1: e2e:** profesora pone ranking de mejora y coches visibles y un objetivo «Practicar 1 minuto» con premio «Estela de fuego»; el alumno practica un ejercicio → celebración con «¡Trofeo nuevo: Primera práctica!» y «¡Objetivo cumplido: …!»; en el inicio ve nivel, racha «1 día», el coche en la pista y el objetivo «¡Conseguido!»; en «Avatar» elige «Estela de fuego» y guarda; la profesora ve en la ficha «Piloto · nivel 1» y el objetivo cumplido.
- [ ] **Step 2:** `npm test`, `npm run test:db`, `npm run test:integration`, `npm run e2e`, `npm run build` → PASS.
- [ ] **Step 3:** guía; commit «Prueba de extremo a extremo de la motivación y guía».
- [ ] **Step 4:** migración al proyecto alojado (`--dry-run` primero) y web republicada; comprobar `modified_on`.
