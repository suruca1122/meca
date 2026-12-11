# Competición entre grupos y centros — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Administración organiza competiciones de una o varias rondas, entre grupos de varios centros. La salida es con cuenta atrás sincronizada y hay una pantalla pública con coches de fórmula uno que avanzan según las PPM netas.

**Architecture:** Se sigue el patrón de los exámenes:
- Tablas nuevas con RLS. Administración escribe la configuración directamente; los resultados solo los escribe el servidor.
- Dos funciones Edge: `competition-start` (salida) y `competition-play` (entrar y guardar). Reaplican el registro de pulsaciones con `measureExam`.
- Una consulta `competition_board(code)`, `security definer`, para la pantalla pública sin sesión.
- La lógica pura (PPM netas, clasificación, empates, resultado final, atajos de participantes, código de pantalla) vive en `supabase/functions/_shared/competition.ts`. La comparten la web (`@shared/competition`) y Deno.
- No se usa el tiempo real: los puestos guardan cada 2 s y las pantallas consultan cada 2 s.

**Tech Stack:** React 19 + TypeScript + Vite, Supabase (Postgres + RLS, funciones Edge con Deno), Vitest (unit e integración), pgTAP (`supabase test db`), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-11-competicion-design.md`

## Global Constraints

- Toda la interfaz va en español, con lenguaje inclusivo: palabras neutras o colectivas primero; «/a» solo si no hay otra forma; nunca «@» ni «x».
- PPM netas = `(pulsaciones − 5 × errores) × 60 000 / tiempo`, con mínimo 0 y redondeadas a entero.
  - Durante la carrera, el tiempo es el que ha pasado desde `starts_at`, con el reloj del servidor.
  - Al final, es `duration_s × 1000`.
- Desempate: más precisión → menos errores → mismo puesto.
- Duraciones permitidas: 60, 120, 180 y 300 s; 180 por defecto.
- Participantes por ronda: de 2 a 50. Inscritos: sin límite.
- Salida: `starts_at = ahora del servidor + 10 s`. «Anular salida» solo antes de `starts_at`. Solo una ronda en curso por competición.
- Código de pantalla: 6 caracteres de `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, único.
- La pantalla pública solo muestra nombre corto (nombre e inicial del apellido), centro, avatar y cifras de la carrera. Nada de ids, usuario, apellidos completos, grupo, notas ni salidas de la ventana.
- No se crean XP, trofeos, prácticas, objetivos ni notas. No se aplica la precisión mínima del grupo.
- Guardado del puesto cada 2 s. Consulta de la pantalla cada 2 s en carrera; cada 1 s si faltan menos de 60 s para la salida; cada 5 s en el resto de casos.
- Pista: el 100 % es `max(PPM netas del primero, 100)`. Hasta 12 participantes, un carril cada uno; con más, carriles para los 10 primeros y una lista para el resto.
- Coche: `VehicleShape` con `level={12}`, que siempre dibuja la fórmula uno.
- Todo dentro de la capa gratuita: sin canales de tiempo real para la competición.
- No se incluye ningún identificador de modelo en el código ni en los commits. Los commits terminan con las dos líneas de atribución de la sesión.

## Review Focus

1. **Reloj del navegador desfasado.** Con el reloj local adelantado o atrasado varios minutos, la cuenta atrás y el bloqueo de teclas deben seguir la hora del servidor. Lo prueba la tarea 7.
2. **Registro manipulado.** Un registro con tiempos posteriores a `ends_at` o con PPM inventadas no cambia el resultado: el servidor recalcula y corta. Lo prueba la tarea 3.
3. **Fuga de datos en la consulta pública.** `competition_board` con un código inválido o de otra competición no devuelve nada. Nunca devuelve ids, usuario ni nombre completo. Lo prueba la tarea 2.
4. **Recarga o llegada tarde.** Quien recarga recupera su registro y el reloj no se reinicia. Quien llega tarde cuenta desde `starts_at`. Lo prueban las tareas 3 y 7.
5. **Dos rondas a la vez, o una ronda editada después de la salida.** El servidor rechaza la salida si hay otra ronda en curso. La RLS impide cambiar el texto, la duración o los participantes de una ronda con `starts_at` puesto. Lo prueban las tareas 2 y 3.

---

### Task 1: Lógica pura de la competición

**Files:**
- Create: `supabase/functions/_shared/competition.ts`
- Test: `tests/unit/competition.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const DURATIONS_S = [60, 120, 180, 300] as const;
  export const MIN_RIDERS = 2, MAX_RIDERS = 50, START_DELAY_MS = 10_000, SAVE_MS = 2_000;
  export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  export function newScreenCode(random: () => number = Math.random): string; // 6 caracteres
  export function repeatText(text: string, minChars: number): string; // une copias con ' ' hasta llegar a minChars
  export const RACE_TEXT_MIN_CHARS = 1500 * 5;     // 5 min a 300 PPM
  export function netPpm(keystrokes: number, errors: number, elapsedMs: number): number;
  export function accuracyOf(keystrokes: number, errors: number): number; // 1 si 0 pulsaciones
  export type RoundPhase = 'ready' | 'countdown' | 'racing' | 'finished';
  export function roundPhase(r: { startsAt: string | null; endsAt: string | null }, serverNow: number): RoundPhase;
  export type Score = { studentId: string; netPpm: number; accuracy: number; errors: number; disqualified?: boolean };
  export type Ranked<T extends Score> = T & { position: number };
  export function rank<T extends Score>(rows: T[]): Ranked<T>[]; // sin descalificados
  export type Scoring = 'last_round' | 'best';
  export function finalStanding<T extends Score>(rounds: { position: number; entries: T[] }[], scoring: Scoring): Ranked<T>[];
  export function topN<T extends Score>(rows: T[], n: number): string[];   // studentIds
  export function notYetRun(members: string[], rounds: { entries: { studentId: string }[] }[]): string[];
  ```

- [ ] **Step 1: Write the failing tests** in `tests/unit/competition.test.ts`:
  - `netPpm(300, 2, 60_000) === 290`; `netPpm(10, 5, 60_000) === 0`; `netPpm(100, 0, 0) === 0`.
  - `accuracyOf(0, 0) === 1`; `accuracyOf(100, 5) === 0.95`.
  - `repeatText('asdf', 12) === 'asdf asdf asdf'` and its length is ≥ 12; `repeatText('', 10) === ''`.
  - `newScreenCode(() => 0) === 'AAAAAA'`; 200 codes always match `/^[A-HJ-NP-Z2-9]{6}$/`.
  - `roundPhase`:
    - `ready` with `startsAt` null;
    - `countdown` when `now < startsAt`;
    - `racing` when `startsAt ≤ now < endsAt`;
    - `finished` when `now ≥ endsAt`.
  - `rank`:
    - with nets [200, 210, 200], where the two at 200 have accuracy 0.98 and 0.95 → positions 1, 2, 3 in the order 210, 200 (0.98), 200 (0.95);
    - with two entries equal in net, accuracy and errors → both position 2 and the next one is 4;
    - a disqualified entry does not appear.
  - `finalStanding`:
    - `last_round` returns the ranking of the round with the highest `position`;
    - `best` keeps each person's best net across rounds and ranks it (A: 150 then 180 → 180).
  - `topN(rows, 2)` returns the ids of the first two by ranking; with a tie on position 2, the tied ones are included.
  - `notYetRun(['a','b','c'], [{ entries: [{studentId:'a'}] }])` → `['b','c']`.

- [ ] **Step 2: Run them to see them fail**
  Run: `npx vitest run tests/unit/competition.test.ts`
  Expected: FAIL (`Cannot find module '@shared/competition'`)

- [ ] **Step 3: Implement** `supabase/functions/_shared/competition.ts` with no imports, so it works in both Vite and Deno.
  - `netPpm` uses the constant 5 and cites `src/practice/quality.ts` in a comment.
  - `rank` sorts by net desc, accuracy desc, errors asc. Equal entries share a position (1, 2, 2, 4).

- [ ] **Step 4: Run them to see them pass**
  Run: `npx vitest run tests/unit/competition.test.ts`
  Expected: PASS

- [ ] **Step 5: Commit**
  `git add supabase/functions/_shared/competition.ts tests/unit/competition.test.ts && git commit -m "feat(competicion): lógica pura de puntuación y rondas"`

---

### Task 2: Tablas, RLS y consulta pública

**Files:**
- Create: `supabase/migrations/20261212000001_competitions.sql`
- Test: `supabase/tests/database/14_competitions.test.sql`

**Interfaces:**
- Produces (columns used by later tasks):
  - `competitions(id uuid pk, name text not null, screen_code text unique not null check (screen_code ~ '^[A-HJ-NP-Z2-9]{6}$'), scoring text not null default 'last_round' check in ('last_round','best'), finished_at timestamptz, created_by uuid, created_at timestamptz default now())`
  - `competition_groups(competition_id fk cascade, group_id fk, centre_label text not null default 'IES Rey Don García', pk(competition_id, group_id))`
  - `competition_members(competition_id fk cascade, student_id fk profiles, pk(competition_id, student_id))`
  - `competition_rounds(id uuid pk, competition_id fk cascade, position int not null, name text not null, duration_s int not null check in (60,120,180,300), source text check in ('lesson','custom'), lesson_number int, exercise_number int, custom_text_id uuid, body text not null, allow_backspace bool not null default false, starts_at timestamptz, ends_at timestamptz, unique(competition_id, position))`
  - `competition_entries(round_id fk cascade, student_id fk profiles, joined_at, saved_at, key_log jsonb, keystrokes int default 0, errors int default 0, net_ppm int default 0, ppm numeric default 0, accuracy numeric default 1, left_window jsonb default '[]', submitted_at, disqualified_reason text, pk(round_id, student_id))`
  - `function public.competition_board(code text) returns jsonb`, `security definer`, executable by `anon` and `authenticated`. It returns `null` if the code does not exist. Otherwise:
    ```json
    { "serverNow": "...", "name": "...", "finished": false, "centres": ["..."],
      "round": { "name": "Ronda 1", "number": 1, "total": 2, "startsAt": null, "endsAt": null, "durationS": 180,
                 "riders": [ { "key": 1, "shortName": "Lucía G.", "centre": "...", "avatar": {...}|null,
                               "netPpm": 0, "accuracy": 1, "errors": 0, "status": "absent|waiting|typing|done" } ] },
      "final": null | [ { "key": 1, "shortName": "...", "centre": "...", "avatar": ..., "netPpm": 0, "accuracy": 1, "errors": 0 } ] }
    ```
    - The round shown is the one in progress; if there is none, the last one with `starts_at` null; if there is none of those either, the last one.
    - `key` is a sequential number per row and never a uuid. Disqualified people are left out.
    - `status`:
      - `absent`: no `joined_at`;
      - `done`: `submitted_at`, or `now ≥ ends_at` with `joined_at`;
      - `typing`: `keystrokes > 0`;
      - `waiting`: otherwise.
    - `final` is only sent when `finished_at` is set. It holds the rows of every round, with a `round` field, so the client can apply `finalStanding`.
    - `centre` is the `centre_label` of the group the person is enrolled in for the active school year, among the competition's groups.

- [ ] **Step 1: Write the failing pgTAP test** in `14_competitions.test.sql`, following the pattern of `07_exams.test.sql`:
  - the tables exist with RLS enabled;
  - admin can insert into `competitions` and `competition_rounds`;
  - a teacher cannot insert into `competitions`;
  - a student only sees `competition_rounds` where they have an entry, and only their own entries;
  - `authenticated` cannot `update` `keystrokes` or `net_ppm` (column grant);
  - admin can update `disqualified_reason`;
  - updating `body`, `duration_s` or `allow_backspace` on a round with `starts_at` set fails;
  - inserting or deleting entries of a round with `starts_at` set fails;
  - `competition_board('ZZZZZZ')` is null;
  - the board, called as `anon`, has no key named `student_id`, `username`, `full_name` or `id` anywhere (check with `jsonb_path_query`).

- [ ] **Step 2: Run it to see it fail**
  Run: `npx supabase test db`
  Expected: FAIL in `14_competitions.test.sql` (the relation does not exist)

- [ ] **Step 3: Write the migration.**
  - Tables and RLS:
    - admin: full control over configuration;
    - student: `select` on rounds where they have an entry, and on their own entries;
    - nobody else.
  - Triggers:
    - `before update` on `competition_rounds` blocks changes to `body`, `duration_s`, `allow_backspace`, `source`, `lesson_number`, `exercise_number` or `custom_text_id` when `old.starts_at` is not null. Only `starts_at`, `ends_at` and `name` may change.
    - `before insert or delete` on `competition_entries` blocks changes when the round already has `starts_at`, unless the role is `service_role`.
  - Explicit grants, following `20261203000005_explicit_grants.sql`:
    - entries: `select`, `insert`, `delete` and `update (disqualified_reason)` to `authenticated`;
    - everything to `service_role`;
    - `revoke` from `anon`.
  - `competition_board`: the `short_name` expression copied from `20261209000001_games.sql`; `revoke execute ... from public`; `grant execute ... to anon, authenticated`.

- [ ] **Step 4: Run it to see it pass, and check the earlier tests still pass**
  Run: `npx supabase db reset && npx supabase test db`
  Expected: PASS (every file, including `04_grants.test.sql`; if it lists all tables, add the new ones there)

- [ ] **Step 5: Commit**
  `git add supabase/migrations/20261212000001_competitions.sql supabase/tests/database/ && git commit -m "feat(competicion): tablas, RLS y pantalla pública"`

---

### Task 3: Funciones de servidor `competition-start` y `competition-play`

**Files:**
- Create: `supabase/functions/competition-start/index.ts`
- Create: `supabase/functions/competition-play/index.ts`
- Create: `supabase/functions/_shared/competitions-server.ts` (columns and row types)
- Test: `tests/integration/competitions.test.ts`

**Interfaces:**
- Consumes: Task 1 (`netPpm`, `accuracyOf`, `START_DELAY_MS`, `roundPhase`), Task 2 (tables). From existing code: `measureExam` and `validateLog` from `_shared/exam.ts`; `getCaller`, `json`, `readBody`, `serviceClient`, `FORBIDDEN`, `corsHeaders` from `_shared/auth.ts`; `UUID` and `GRACE_MS` from `_shared/exams-server.ts`.
- Produces:
  - `competition-start`, with body `{ roundId, action: 'start' | 'cancel' }`. Admin only.
    - `start` → `200 { startsAt, endsAt, serverNow }`.
      - `409 'Ya hay otra ronda en curso'` if a round of the same competition has `starts_at ≤ now < ends_at + GRACE_MS`, or is still in its countdown.
      - `409 'Esta ronda ya ha empezado'` if it already has `starts_at`.
      - `400` if it has fewer than 2 or more than 50 entries.
    - `cancel` → `200 {}` and sets `starts_at`/`ends_at` back to null, only when `now < starts_at`; otherwise `409 'La salida ya se ha dado'`.
  - `competition-play`, with body `{ roundId, action: 'join' }` or `{ roundId, action: 'save', keyLog, leftWindow }`. The caller must be an active student with an entry in that round.
    - `join` sets `joined_at` if it was null. It returns `200 { serverNow, startsAt, endsAt, durationS, name, competitionName, allowBackspace, text, keyLog, leftWindow, submitted, position }`. `position` is `null` until `now ≥ ends_at + GRACE_MS`; after that, it is the person's position in the round, computed with `rank` over every entry (`null` if disqualified). `text` is `null` while `startsAt` is null; there is no point revealing it before the start is given.
    - `save` returns `409` if the round has not started, and `409 'Ya está entregada'` if it was already submitted.
      - `elapsed = now − starts_at`; `limitMs = min(duration_s·1000, elapsed + 2000)`; `measureExam(body, log, { allowBackspace, limitMs })`.
      - `net = netPpm(m.keystrokes, m.errors, min(elapsed, duration_s·1000))`. It stores keystrokes, errors, `net_ppm`, ppm, accuracy, `left_window`, `saved_at`.
      - If `now ≥ ends_at`, it sets `submitted_at` and uses `duration_s·1000` as the time for the net.
      - From `ends_at + GRACE_MS` on, it accepts nothing new and submits what was last saved.
      - It returns `200 { submitted, netPpm, accuracy, errors, keystrokes }`.
  - Clock origin for the log: milliseconds since `starts_at`.

- [ ] **Step 1: Write the failing integration test** in `tests/integration/competitions.test.ts`. Setup: admin, two groups from different teachers, three students; competition, members, round with `body: 'asdf jklñ'` and entries for two of them, all inserted by admin with PostgREST. Cases:
  - `competition-start` as a teacher → 403; as admin with one entry → 400; with two → 200, and `startsAt − serverNow ≈ 10 000 ms` (±1500).
  - `cancel` straight after → 200 and `starts_at` null. Starting again → 200. Starting a second round while the first is in its countdown → 409.
  - A student not in the round: `join` → 403. A participant: `join` before the start → `text: null`; after the start → the text.
  - `save` with keys at `t > duration` → those keys do not count.
  - `save` after setting `starts_at` 61 s in the past with `duration_s 60` → `submitted: true`, and the net is computed over 60 000 ms.
  - Inventing the counts: send `netPpm: 999` in the body → it is ignored.
  - A later `save` → 409.
  - `join` again after a `save` returns the `keyLog` that was saved.
  - `join` with `ends_at` 31 s in the past → `position` 1 or 2, matching `rank`.
  - No row in `practice_results` or `game_results` for those students.
  To control the clock, the test sets `starts_at`/`ends_at` with `adminClient()` (service role) in the past or future, like `exams.test.ts` does with deadlines.

- [ ] **Step 2: Run it to see it fail**
  Run: `npx vitest run -c vitest.integration.config.ts tests/integration/competitions.test.ts`
  Expected: FAIL (function not found, 404)

- [ ] **Step 3: Implement both functions**, copying the structure of `exam-start` and `exam-submit`: CORS, `getCaller`, validation with `UUID` and `validateLog`, `db.selectOne`/`db.update`.

- [ ] **Step 4: Restart the functions and run the test to see it pass**
  Run: `pkill -f "supabase functions serve"; (nohup npx supabase functions serve > /tmp/claude-0/fn.log 2>&1 &); sleep 5; npx vitest run -c vitest.integration.config.ts tests/integration/competitions.test.ts`
  Expected: PASS

- [ ] **Step 5: Commit**
  `git add supabase/functions/competition-start supabase/functions/competition-play supabase/functions/_shared/competitions-server.ts tests/integration/competitions.test.ts && git commit -m "feat(competicion): salida y guardado en el servidor"`

---

### Task 4: Capa de datos de la web

**Files:**
- Create: `src/data/competitions.ts`
- Test: `tests/integration/competitions-data.test.ts`

**Interfaces:**
- Consumes: Task 2 (tables and `competition_board`), Task 3 (functions). Existing: `invoke` from `src/data/people.ts`; `supabase` from `src/lib/supabase` (the same import the other `src/data/*.ts` files use).
- Produces (each function takes `db: SupabaseClient = supabase` as its last parameter):
  ```ts
  export type Competition = { id: string; name: string; screenCode: string; scoring: Scoring; finishedAt: string | null; createdAt: string };
  export type CompetitionGroup = { groupId: string; groupName: string; teacherName: string; centreLabel: string };
  export type Round = { id: string; competitionId: string; position: number; name: string; durationS: number; source: 'lesson' | 'custom';
    lessonNumber: number | null; exerciseNumber: number | null; customTextId: string | null; allowBackspace: boolean; startsAt: string | null; endsAt: string | null };
  export type Entry = { roundId: string; studentId: string; fullName: string; groupName: string; centre: string; joinedAt: string | null; savedAt: string | null;
    keystrokes: number; errors: number; netPpm: number; ppm: number; accuracy: number; leftWindow: number; submittedAt: string | null; disqualifiedReason: string | null };
  export type NewRound = { name: string; durationS: number; source: 'lesson' | 'custom'; lessonNumber?: number; exerciseNumber?: number; customTextId?: string;
    body: string; allowBackspace: boolean; studentIds: string[] };
  export async function listCompetitions(db?): Promise<Competition[]>;
  export async function createCompetition(name: string, db?): Promise<Competition>; // generates screen_code with newScreenCode; retries on 23505
  export async function renameCompetition(id: string, name: string, db?): Promise<void>;
  export async function setScoring(id: string, scoring: Scoring, db?): Promise<void>;
  export async function finishCompetition(id: string, db?): Promise<void>;
  export async function deleteCompetition(id: string, db?): Promise<void>;
  export async function listCompetitionGroups(id: string, db?): Promise<CompetitionGroup[]>;
  export async function setCompetitionGroups(id: string, groups: { groupId: string; centreLabel: string }[], db?): Promise<void>;
  export async function listMembers(id: string, db?): Promise<{ studentId: string; fullName: string; groupName: string; centre: string }[]>;
  export async function setMembers(id: string, studentIds: string[], db?): Promise<void>;
  export async function listRounds(id: string, db?): Promise<Round[]>;
  export async function createRound(competitionId: string, r: NewRound, db?): Promise<Round>; // body ← repeatText(r.body, RACE_TEXT_MIN_CHARS)
  export async function updateRound(roundId: string, r: NewRound, db?): Promise<void>;          // only before the start; replaces the entries
  export async function deleteRound(roundId: string, db?): Promise<void>;
  export async function listEntries(roundId: string, db?): Promise<Entry[]>;
  export async function disqualify(roundId: string, studentId: string, reason: string | null, db?): Promise<void>;
  export async function startRound(roundId: string, db?): Promise<{ startsAt: string; endsAt: string; serverNow: string }>;
  export async function cancelStart(roundId: string, db?): Promise<void>;
  export type MyRound = { round: Round; competitionName: string };
  export async function listMyRounds(db?): Promise<MyRound[]>; // rounds with an entry of mine and no submitted_at, ends_at null or in the future
  export type JoinedRound = { serverNow: string; startsAt: string | null; endsAt: string | null; durationS: number; name: string; competitionName: string;
    allowBackspace: boolean; text: string | null; keyLog: KeyLog; leftWindow: number[]; submitted: boolean; position: number | null };
  export async function joinRound(roundId: string, db?): Promise<JoinedRound>;
  export async function saveRound(roundId: string, keyLog: KeyLog, leftWindow: number[], db?): Promise<{ submitted: boolean; netPpm: number; accuracy: number; errors: number; keystrokes: number }>;
  export type BoardRider = { key: number; shortName: string; centre: string; avatar: AvatarConfig | null; netPpm: number; accuracy: number; errors: number; status: 'absent' | 'waiting' | 'typing' | 'done' };
  export type Board = { serverNow: string; name: string; finished: boolean; centres: string[];
    round: { name: string; number: number; total: number; startsAt: string | null; endsAt: string | null; durationS: number; riders: BoardRider[] } | null;
    final: (BoardRider & { round: number })[] | null };
  export async function getBoard(code: string, db?): Promise<Board | null>; // rpc('competition_board', { code })
  export function entriesCsv(rows: (Entry & { position: number | null })[]): string; // ';' separator, UTF-8 BOM, columns as in the spec
  ```
- The centre of each person is taken from `competition_groups.centre_label` through their enrolment in the active year.

- [ ] **Step 1: Write the failing test** (integration):
  - `createCompetition` → `screenCode` matches the alphabet;
  - `setCompetitionGroups` + `listMembers` return people with their centre;
  - `createRound` with 51 `studentIds` throws an error in Spanish ('Una ronda admite de 2 a 50 participantes'), checked before calling the DB;
  - `createRound` with 2 creates 2 entries, and the stored body is at least `RACE_TEXT_MIN_CHARS` long;
  - `getBoard` called anonymously, with `createClient(url, anonKey)`, returns the round and 2 riders with status `absent`;
  - `getBoard('ZZZZZZ')` → null;
  - `entriesCsv` starts with `'﻿Puesto;Nombre;Centro;Grupo;PPM netas;PPM;Errores;Precisión;Salidas de la ventana;Estado'`.

- [ ] **Step 2: Run it to see it fail**
  Run: `npx vitest run -c vitest.integration.config.ts tests/integration/competitions-data.test.ts`
  Expected: FAIL (module not found)

- [ ] **Step 3: Implement** `src/data/competitions.ts`. Errors go through `toSpanishError`, the same as the other data files.

- [ ] **Step 4: Run it to see it pass**
  Run: same command. Expected: PASS

- [ ] **Step 5: Commit**
  `git add src/data/competitions.ts tests/integration/competitions-data.test.ts && git commit -m "feat(competicion): capa de datos"`

---

### Task 5: Administración — competiciones, grupos, inscritos y rondas

**Files:**
- Create: `src/admin/CompetitionsPage.tsx` (`/admin/competiciones`: list plus «+ Nueva competición»)
- Create: `src/admin/CompetitionPage.tsx` (`/admin/competiciones/:id`: setup and race control)
- Create: `src/admin/RoundDialog.tsx`
- Modify: `src/App.tsx` (2 routes with `RequireRole roles={['admin']}`), `src/admin/AdminPage.tsx` (a «Competiciones» link next to «Valores de la nota»)
- Test: `tests/unit/CompetitionsPage.test.tsx`, `tests/unit/RoundDialog.test.tsx`, `tests/unit/CompetitionPage.test.tsx`

**Interfaces:**
- Consumes: Task 4 (everything in `src/data/competitions.ts`), Task 1 (`DURATIONS_S`, `MIN_RIDERS`, `MAX_RIDERS`, `rank`, `finalStanding`, `topN`, `notYetRun`, `roundPhase`). Existing: `listGroups` (`src/data/groups.ts`), `listTexts` (`src/data/texts.ts`, exam texts only), `LESSONS`, `Dialog`, `AppShell`, `toSpanishError`. Load functions are injected through props with real defaults, as in `ExamPage`, so they can be tested without a DB.
- Produces: the routes `/admin/competiciones` and `/admin/competiciones/:id`.

`CompetitionPage` shows, in this order:
1. Header with the name (editable), the screen link `/pantalla/<código>`, a «Copiar enlace» button and the code in large type.
2. **Grupos y centros:** table of chosen groups with an editable «Centro» field and «Quitar»; «+ Añadir grupo» (selector of all groups in the active year).
3. **Inscritos:** list with a checkbox per person; «Guardar inscritos».
4. **Rondas:** one card per round with name, duration, text, number of participants and status.
   - Buttons by status: «Editar» and «Borrar» while it is ready; «Dar la salida» when no other round is in progress; «Anular salida» during the countdown; «Repetir ronda» when finished.
   - Under the round in progress or the last one finished, a live table polled every 2 s with `listEntries`: position (`rank`), full name, centre, group, PPM netas, PPM, errors, accuracy, window exits and status. It has «Descalificar» (dialog with the reason) and «Readmitir».
   - «+ Añadir ronda».
5. **Resultado:** radio buttons «La última ronda decide» and «La mejor marca de cada estudiante» (`setScoring`), the final table (`finalStanding`), «Descargar CSV» (one per round and one final), «Imprimir» (`window.print()`) and «Terminar competición» (with confirmation; disabled while a round is in progress).

`RoundDialog` (create or edit): name, duration (selector with 1, 2, 3, 5 minutes), text (lesson series + exercise / exam text, same as `ExamDialog`), «Permitir borrar», participants (members' checkboxes) and the shortcut buttons:
- «Todos los inscritos»;
- «Los N primeros de la ronda…» (N number + round selector);
- «Los que no han corrido todavía».

A live counter reads «N participantes (de 2 a 50)». «Guardar» is disabled outside 2–50.

- [ ] **Step 1: Write the failing tests:**
  - `CompetitionsPage` lists competitions, and «+ Nueva competición» calls `create` with the typed name and navigates to its page.
  - `RoundDialog`:
    - «Los 3 primeros de la ronda 1» ticks exactly the `topN` of the given entries;
    - «Los que no han corrido todavía» ticks the `notYetRun`;
    - with 51 ticked, «Guardar» is disabled and «51 participantes (de 2 a 50)» is shown;
    - saving calls `create` with the right `NewRound`, `durationS: 180` by default.
  - `CompetitionPage`:
    - with a round in its countdown, it shows «Anular salida» and the other rounds do not offer «Dar la salida»;
    - «Descalificar» asks for the reason and calls `disqualify`;
    - changing to «La mejor marca» calls `setScoring(id, 'best')`;
    - «Terminar competición» asks for confirmation and calls `finish`.

- [ ] **Step 2: Run them to see them fail**
  Run: `npx vitest run tests/unit/CompetitionsPage.test.tsx tests/unit/RoundDialog.test.tsx tests/unit/CompetitionPage.test.tsx`
  Expected: FAIL (modules not found)

- [ ] **Step 3: Implement** the three components and the routes, using the existing classes: `card`, `stack`, `section-head`, `btn`, `btn-primary`, `btn-danger`, `table-wrap`, `field`.

- [ ] **Step 4: Run them to see them pass, plus the whole suite**
  Run: `npm test && npx tsc -b && npm run lint`
  Expected: PASS, with no type or lint errors

- [ ] **Step 5: Commit**
  `git add src/admin src/App.tsx tests/unit && git commit -m "feat(competicion): gestión desde Administración"`

---

### Task 6: Pantalla del público

**Files:**
- Create: `src/competition/ScreenPage.tsx` (`/pantalla/:code`, outside `RequireRole` and without `AppShell`)
- Create: `src/competition/Track.tsx` (lanes and cars), `src/competition/Podium.tsx`, `src/competition/Countdown.tsx`
- Create: `src/competition/useServerClock.ts`
- Modify: `src/App.tsx` (public route), `src/index.css` (styles `.screen-*`, `.lane`, `.lane-car`, `.countdown-big`, `.podium`, `@media print`)
- Test: `tests/unit/useServerClock.test.ts`, `tests/unit/ScreenPage.test.tsx`

**Interfaces:**
- Consumes: Task 4 (`getBoard`, `Board`, `BoardRider`), Task 1 (`roundPhase`, `rank`, `finalStanding`). Existing: `VehicleShape` from `src/student/AvatarView.tsx` with `level={12}`; `DEFAULT_AVATAR` from `src/motivation/avatar.ts` when `avatar` is null.
- Produces:
  ```ts
  // useServerClock.ts
  export function skewFrom(serverNow: string, sentAt: number, receivedAt: number): number; // serverNow + rtt/2 − receivedAt
  export function useServerNow(skew: number, everyMs?: number): number;                  // Date.now() + skew, refreshed every everyMs (250 by default)
  export function pollDelay(phase: RoundPhase | 'none', msToStart: number | null): number; // racing/countdown→2000 (1000 if msToStart<60000), otherwise 5000
  // Countdown.tsx
  export default function Countdown({ msLeft }: { msLeft: number }): JSX.Element; // «10»…«1», «¡YA!» for 1 s after 0
  // Track.tsx
  export default function Track({ riders }: { riders: (BoardRider & { position: number })[] }): JSX.Element;
  // Podium.tsx
  export default function Podium({ rows, title }: { rows: (BoardRider & { position: number })[]; title: string }): JSX.Element;
  ```
- `ScreenPage` asks for `getBoard(code)` with the interval from `pollDelay` and recomputes the skew on each reply. It shows:
  - `null` → «Esa pantalla no existe».
  - Round `ready` → name of the competition and the round («Ronda 2 de 3»), number of participants, centres, «Esperando la salida».
  - `countdown` → `Countdown`.
  - `racing` → header «Quedan m:ss» + `Track`.
  - `finished` → `Podium` for the round + the round's table.
  - `final` present → `Podium` «Clasificación final» + the full table.
  - Always: a «Pantalla completa» button (`document.documentElement.requestFullscreen()`).
- `Track`:
  - with up to 12 riders, one `role="listitem"` lane each; with more, 10 lanes + an `ol.screen-rest` in columns with the rest;
  - each lane shows position, `shortName`, `centre` and `netPpm`; the car goes at `left: calc((100% − car width) × netPpm / max(top, 100))`;
  - CSS `transition: left .6s, transform .6s`, and order by `transform: translateY(position × lane height)` so overtakes are animated;
  - `absent` → grey with «sin conectar» and last.

- [ ] **Step 1: Write the failing tests:**
  - `skewFrom('2026-01-01T00:00:10.000Z', T, T+200)` with `T = Date.parse('2026-01-01T00:00:00.000Z')` → `9900`;
  - `pollDelay('countdown', 5000) === 1000`; `pollDelay('racing', null) === 2000`; `pollDelay('ready', null) === 5000`;
  - `ScreenPage` with an injected `load` that returns:
    - `null` → «Esa pantalla no existe»;
    - a round in the countdown with a server 5 min ahead of the local clock → shows the number of seconds counted on the server clock, not the local one;
    - 15 riders racing → 10 lanes and 5 items in the list;
    - no element contains a uuid (regex over `container.innerHTML`);
    - `final` → «Clasificación final» and the podium with the 3 best.

- [ ] **Step 2: Run them to see them fail**
  Run: `npx vitest run tests/unit/useServerClock.test.ts tests/unit/ScreenPage.test.tsx`
  Expected: FAIL

- [ ] **Step 3: Implement.** The screen works in all three themes. The look is the builder's call, within the spec: a wide track with a finish line, large type for a projector.

- [ ] **Step 4: Run them to see them pass, plus the whole suite**
  Run: `npm test && npx tsc -b && npm run lint`
  Expected: PASS

- [ ] **Step 5: Commit**
  `git add src/competition src/App.tsx src/index.css tests/unit && git commit -m "feat(competicion): pantalla del público"`

---

### Task 7: Alumnado — aviso, sala de espera, carrera y resultado

**Files:**
- Create: `src/student/CompetitionCard.tsx` (on the home page, above the exams)
- Create: `src/student/CompetitionPage.tsx` (`/alumno/competicion/:roundId`)
- Modify: `src/student/StudentHome.tsx`, `src/App.tsx` (route with `RequireRole roles={['student']}`)
- Test: `tests/unit/CompetitionCard.test.tsx`, `tests/unit/StudentCompetitionPage.test.tsx`

**Interfaces:**
- Consumes: Task 4 (`listMyRounds`, `joinRound`, `saveRound`, `JoinedRound`), Task 6 (`skewFrom`, `useServerNow`, `Countdown`), Task 1 (`SAVE_MS`, `roundPhase`). Existing: `TypingScreen` (props `clock`, `replay`, `onKey`, `allowBackspace`, `showKeyboard={false}`, `hideLiveGrade`), `formatTime`, and the window-exit tracking in `ExamPage.Running`, copied into this page.
- Produces: the route `/alumno/competicion/:roundId`.
- Behaviour:
  - `CompetitionCard`: if `listMyRounds()` returns something → a card with «Competición: <competitionName> · <round name>» and an «Entrar» link. It shows nothing when there is nothing.
  - `CompetitionPage`:
    1. Calls `joinRound` and re-polls it while `startsAt` is null, every 5 s, or every 1 s in the countdown.
    2. `ready` → rules + «Esperando la salida…».
    3. `countdown` → `Countdown` with `msLeft = startsAt − serverNow`. **`TypingScreen` is not mounted until `serverNow ≥ startsAt`**, so keys cannot be typed early.
    4. `racing` → «Quedan m:ss» + `TypingScreen`, with `clock = () => Date.now() + skew − Date.parse(startsAt)`, `replay` from the `keyLog` and `onKey` that appends `[key, ms]`. `saveRound` every `SAVE_MS` and on leaving the window. No «Entregar» button. On reaching `endsAt`, a final `saveRound`.
    5. When `submitted` → result screen: «Tu resultado», PPM netas, PPM, errors, accuracy and «Volver al inicio». It calls `joinRound` every 5 s until `position` arrives, and then shows «Has quedado en el puesto N» (meanwhile, «Calculando tu puesto…»).
  - On reload in the middle of the race, `joinRound` returns the `keyLog` and the screen continues.

- [ ] **Step 1: Write the failing tests:**
  - `CompetitionCard` with a round → link to `/alumno/competicion/<id>`; with none → renders nothing.
  - `CompetitionPage`, with injected `join`/`save`:
    - `startsAt` null → «Esperando la salida»;
    - `startsAt` 5 s ahead on the server clock, with the local clock 3 min behind → the countdown shows 5 and there is no `application` «Zona de escritura»;
    - advancing fake time past `startsAt` → the zone appears;
    - pressing keys and advancing 2 s → `save` is called with the log;
    - advancing past `endsAt` → final `save` and «Tu resultado»; when `join` returns `position: 3` → «Has quedado en el puesto 3»;
    - mounting with `keyLog` already holding 4 keys → it continues from there, through `replay`.

- [ ] **Step 2: Run them to see them fail**
  Run: `npx vitest run tests/unit/CompetitionCard.test.tsx tests/unit/StudentCompetitionPage.test.tsx`
  Expected: FAIL

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run them to see them pass, plus the whole suite**
  Run: `npm test && npx tsc -b && npm run lint`
  Expected: PASS

- [ ] **Step 5: Commit**
  `git add src/student src/App.tsx tests/unit && git commit -m "feat(competicion): aviso, sala de espera y carrera del alumnado"`

---

### Task 8: Prueba de punta a punta y documentación

**Files:**
- Create: `tests/e2e/competition.spec.ts`
- Modify: `docs/instalacion.md` (a short «Competiciones» section: how to create, give the start and project; the link `/pantalla/<código>`)

**Interfaces:**
- Consumes: everything above. Existing helpers: `seedAdmin`, `ensureYear`, `adminClient`, `callFn`, and the e2e `login` pattern from `tests/e2e/exams.spec.ts`.

- [ ] **Step 1: Write the e2e test:**
  - Setup: admin, two groups from different teachers, one student in each.
  - Admin: creates «Liga de prueba» in `/admin/competiciones`, adds both groups (centres «Centro A» and «Centro B»), saves the members, adds «Ronda 1» with lesson 1, exercise 1, 1 minute, «Todos los inscritos».
  - Public page (a third, anonymous page): `/pantalla/<código>` shows «Esperando la salida» and «Ronda 1 de 1».
  - Both students: they open the card «Competición: Liga de prueba» and see «Esperando la salida».
  - Admin: «Dar la salida». Everyone sees the countdown. Once it ends, each student types a few keys.
  - The screen shows 2 lanes, each with its centre and a «PPM netas» figure greater than 0.
  - To avoid waiting a minute: once the typing is done, the test moves `ends_at` into the past with `adminClient()`.
  - Then the screen shows the round podium and each student sees «Tu resultado».
  - Admin: «Repetir ronda» creates «Ronda 2» with the same participants. «Terminar competición» → the screen shows «Clasificación final».

- [ ] **Step 2: Run it**
  Run: `pkill -f "playwright test"; fuser -k 5199/tcp; npx playwright test tests/e2e/competition.spec.ts --trace off --reporter=line`
  Expected: PASS. If a step fails, it is a defect in Tasks 5–7: fix it with its own unit test first.

- [ ] **Step 3: Run the whole project suite**
  Run: `npm test && npx tsc -b && npm run lint && npx supabase test db && npm run test:integration && npm run e2e`
  Expected: everything PASS (the LivePage unit test is known to be flaky: rerun it once if it fails and note it)

- [ ] **Step 4: Commit**
  `git add tests/e2e/competition.spec.ts docs/instalacion.md && git commit -m "test(competicion): prueba de punta a punta y guía"`

---

**Out of this plan (needs the user's go-ahead):** merging into `main`, deploying to Cloudflare, applying the migration to the hosted DB and deploying the functions. The hosted deploy needs the migration (Supabase Management API) and `supabase functions deploy competition-start competition-play`.
