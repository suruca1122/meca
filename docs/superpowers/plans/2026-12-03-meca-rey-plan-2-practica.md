# Meca-Rey · Plan 2: Práctica (lecciones, pantalla de escritura y guardado) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El alumno practica de verdad.
- Recorre 20 lecciones que van añadiendo teclas.
- Escribe en una pantalla que colorea el texto, enseña el teclado español con los dedos y mide en directo PPM, precisión, errores, tiempo y nota estimada.
- Cada práctica terminada se guarda.
- El profesor sube textos propios para practicar, desbloquea lecciones y ve por qué lección va cada alumno.

**Architecture:**
- El motor de escritura es una función pura (estado + tecla → estado nuevo) y la pantalla solo lo dibuja.
- Las lecciones son datos estáticos en TypeScript, versionados con el código. Una prueba garantiza que cada lección solo usa las teclas enseñadas hasta ese momento.
- El cálculo de la nota vive en `supabase/functions/_shared/grade.ts`, como `accounts.ts`, para que el plan 3 lo use también en el servidor.
- La práctica no cuenta para la nota oficial, así que el navegador calcula y envía sus resultados. Aun así, la base de datos:
  - asigna sola el grupo y el curso a cada práctica;
  - calcula las PPM y la precisión con columnas generadas;
  - rechaza valores imposibles.

**Tech Stack:** el del plan 1 (React 19, TypeScript, Vite 8, Vitest 5, Testing Library, Supabase, pgTAP, Playwright), más `@fontsource/jetbrains-mono` 5 para el texto que se escribe.

**Spec:** `docs/superpowers/specs/2026-12-03-meca-rey-design.md`, apartado 4 (y 5.1–5.2 para la nota estimada). Bocetos 1 (Alumno · Inicio) y 2 (Zona de escritura) en `bocetos/Meca-Rey-bocetos.pdf`.

## Decisiones de este plan (la responsable puede cambiarlas)

1. **Cuándo se supera una lección:** cuando cada uno de sus ejercicios se ha terminado al menos una vez con un 90 % de precisión o más (la cifra es la de la spec). La lección 1 está siempre abierta. La lección n+1 se abre al superar la n o si el profesor la desbloquea.
2. **Desbloqueo del profesor:** «abrir hasta la lección n» (un número por alumno), no lección a lección. Abrir no marca nada como superado.
3. **Qué cuenta como pulsación:**
   - Cada carácter escrito cuenta, también los que luego se borran, y un salto de línea (Intro) cuenta como uno.
   - La tecla de borrar, las mayúsculas y las teclas muertas no cuentan.
   - PPM = pulsaciones ÷ minutos desde la primera pulsación hasta la última.
   - Precisión = pulsaciones correctas ÷ pulsaciones.
4. **Nota estimada mientras no exista la configuración del grupo** (llega en el plan 3): se usan los valores por defecto de la spec (5.1), con el nivel del grupo y la evaluación en curso. La evaluación en curso es la que tiene fechas que incluyen hoy; si ninguna, la 1ª.
5. **Solo se guardan los ejercicios terminados.** Si se sale a medias, se avisa antes de perder lo escrito. Si al terminar no hay conexión, el resultado se guarda en el navegador y se envía en cuanto se pueda.
6. **Refuerzo:**
   - Se toman las teclas con 2 o más fallos en las últimas 30 prácticas del alumno, como mucho las 5 más falladas.
   - Con ellas se genera un ejercicio de unas 250 pulsaciones, con palabras que contienen esas teclas.
   - Con menos de 2 teclas así, aparece el aviso: «Aún no hay datos suficientes: practica unas lecciones».
7. **Textos propios:** el profesor marca para cada texto «Práctica», «Examen» o ambos, y si lo comparte con el departamento. En este plan los alumnos ven los textos de práctica de su profesor actual. El uso en exámenes llega en el plan 3.

## Global Constraints

- Toda la interfaz en español de España; decimales con coma (6,4); fechas `dd/mm/aaaa` en hora de Madrid.
- PPM = **pulsaciones** por minuto. Una letra con tilde o una mayúscula es una sola pulsación.
- Se compara el carácter escrito (`event.key`), nunca la tecla física. Las teclas muertas (`event.key === 'Dead'`) no hacen nada; el carácter compuesto llega en la pulsación siguiente.
- Teclado físico de distribución española (España). No se adapta a móvil.
- Umbral para superar un ejercicio: `PASS_ACCURACY = 0.9`.
- Textos de las lecciones: en español, tono profesional y adecuado a FP, sin errores, y solo con caracteres que se escriben con un teclado español (`TYPEABLE`, tarea 3).
- Cada tabla nueva lleva **permisos explícitos**: Supabase ya no da por defecto permisos de lectura y escritura sobre las tablas nuevas a los usuarios con sesión (ver `20261203000005_explicit_grants.sql`). `anon` no recibe nada.
- Nunca se borra nada automáticamente. Este plan no añade ningún borrado de datos de alumnos.
- Funciones de datos con el cliente de Supabase como último parámetro opcional (`db: SupabaseClient = supabase`), como en `src/data/*.ts`.
- La marca "Meca-Rey" y "IES Rey Don García · Departamento de Administración" en todas las pantallas (la pantalla de escritura incluida, en el pie).

## Review Focus

1. **Tildes, mayúsculas y AltGr en Windows.** Escribir `á` con tecla muerta, `@` o `€` con AltGr (llega con `ctrlKey` y `altKey` a la vez) y `Ñ` con mayúsculas debe contar como un acierto de una sola pulsación, y no ignorarse como si fuera un atajo. Pruebas en la tarea 2.
2. **Textos con saltos de línea, comillas tipográficas o tabuladores pegados por el profesor.** Se normalizan al guardar (comillas rectas, tabulador → espacio, `\r\n` → `\n`, sin espacios al final de línea). Si quedan caracteres que no se pueden escribir con un teclado español, se avisa antes de guardar. Pruebas en las tareas 3 y 8.
3. **Se corta la conexión justo al terminar un ejercicio.** El resultado no se pierde: queda pendiente en el navegador y se envía al volver. Pruebas en la tarea 5.
4. **Un alumno intenta guardar resultados falsos o de otro.** No puede elegir el grupo ni la persona, las PPM las calcula la base de datos y los valores imposibles se rechazan. Pruebas en la tarea 4.
5. **El grupo cambia de profesor (sustitución).** El alumno pasa a ver los textos de práctica del profesor nuevo, y el nuevo ve el progreso del alumno. Pruebas en la tarea 4.

---

### Task 1: Cálculo de la nota y valores por defecto (compartido web/servidor)

**Files:**
- Create: `supabase/functions/_shared/grade.ts`
- Modify: `tsconfig.app.json` (incluir `supabase/functions/_shared/grade.ts`)
- Test: `tests/unit/grade.test.ts`

**Interfaces:**
- Produces:
  - `type GradeConfig = { minPpm: number[]; allowedErrors: number[]; penalty: number }`. Los arrays tienen 10 posiciones (índice 0 = nota 1).
  - `type GradeResult = { grade: number; ppmGrade: number; step: number; allowed: number; excess: number }`.
    - `step` es la nota entera alcanzada por pulsaciones (1–10).
    - `grade` y `ppmGrade` van redondeados a 2 decimales.
  - `gradeExercise(ppm: number, errors: number, cfg: GradeConfig): GradeResult`, con la fórmula del apartado 5.2.
  - `DEFAULT_MIN_PPM: Record<'basica'|'medio'|'superior', [number[], number[], number[]]>`: las 9 filas de la tabla de 5.1, copiadas tal cual.
  - `DEFAULT_ALLOWED_ERRORS = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3]` y `DEFAULT_PENALTY = 0.5`.
  - `defaultConfig(level, ordinal: number): GradeConfig`. Un `ordinal` mayor que 3 usa la 3ª.
  - `formatGrade(n: number): string` → `"6,4"`, `"5,67"`, `"10"`. Como mucho 2 decimales, coma decimal y sin ceros sobrantes.

- [ ] **Step 1: Escribe las pruebas que fallan** en `tests/unit/grade.test.ts`:
  - `'ejemplo de la responsable: 104 PPM entre 100 (6) y 110 (7) da 6,4 por pulsaciones'`: con `minPpm` cuyo 6 = 100 y 7 = 110, `gradeExercise(104, 0, cfg).ppmGrade === 6.4`.
  - `'ejemplo de la responsable con errores: 9 errores, el 6 admite 7, resta 0,5 → 5,4'` → `grade === 5.4`, `step === 6`, `allowed === 7`, `excess === 2`.
  - `'ejemplo completo de la spec: Medio 2ª, 145 PPM y 9 errores → 5,67'`: con `defaultConfig('medio', 2)` → `ppmGrade === 6.67`, `grade === 5.67`.
  - `'por debajo del 1 la nota es 1 y se permiten los errores del 1'`: Básica 1ª, 10 PPM y 12 errores → `grade === 1` y `allowed === 12`.
  - `'desde el escalón del 10 la nota es 10 y se permiten los del 10'`: Básica 1ª, 150 PPM y 3 errores → `grade === 10`; con 5 errores → `grade === 9`.
  - `'la nota nunca baja de 1'`: Medio 1ª, 45 PPM y 40 errores → `grade === 1`.
  - `'las tablas por defecto son progresivas'`: para cada nivel y evaluación, `minPpm` es estrictamente creciente. Para cada nota, Básica < Medio < Superior en la misma evaluación, y 1ª < 2ª < 3ª en el mismo nivel.
  - `'formatGrade usa coma y quita ceros'`: `6.4 → '6,4'`, `5.67 → '5,67'`, `10 → '10'`, `7.5 → '7,5'`.
- [ ] **Step 2: Ejecútalas.** `npx vitest run tests/unit/grade.test.ts` → FAIL (no existe el módulo).
- [ ] **Step 3: Implementa `grade.ts`.** Sin importar nada, como `accounts.ts`, para que lo pueda usar Deno. Redondea con `Math.round(x * 100) / 100` solo al final. `ppmGrade` y `excess` salen de los valores sin redondear.
- [ ] **Step 4: Ejecútalas.** → PASS. Ejecuta también `npm test` y `npx tsc -b` → sin errores.
- [ ] **Step 5: Haz commit.** `git add supabase/functions/_shared/grade.ts tests/unit/grade.test.ts tsconfig.app.json && git commit -m "Cálculo de la nota y valores por defecto del centro"`

### Task 2: Motor de escritura (puro)

**Files:**
- Create: `src/practice/engine.ts`
- Test: `tests/unit/engine.test.ts`

**Interfaces:**
- Produces:
  - `type KeyInput = { key: string; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean; at: number }`. `at` son milisegundos (`performance.now()` en la web).
  - `type TypingState = { target: string; typed: string; marks: ('ok' | 'error')[]; keystrokes: number; errors: number; keyErrors: Record<string, number>; firstAt: number | null; lastAt: number | null; finished: boolean; allowBackspace: boolean }`.
    - `marks[i]` dice si el carácter i escrito (el que queda en pantalla) está bien.
    - `keyErrors` cuenta los fallos por carácter **esperado** (el espacio es `' '` y el salto de línea `'\n'`).
  - `createSession(target: string, opts?: { allowBackspace?: boolean }): TypingState`. `allowBackspace` vale `true` por defecto; el plan 3 lo pone a `false` en los exámenes.
  - `isTypingKey(e: KeyInput): boolean`.
  - `applyKey(s: TypingState, e: KeyInput): TypingState`, sin modificar `s`.
  - `stats(s: TypingState, now: number): { ppm: number; accuracy: number; errors: number; elapsedMs: number; progress: number }`.
    - Mientras no ha terminado, `elapsedMs = now − firstAt`; al terminar, `lastAt − firstAt`.
    - `ppm = keystrokes × 60000 / elapsedMs`, con un decimal (0 si `elapsedMs < 1000`).
    - `accuracy = (keystrokes − errors) / keystrokes`, o 1 si no hay pulsaciones.
    - `progress = typed.length / target.length`.

- [ ] **Step 1: Escribe las pruebas que fallan:**
  - `'escribir el texto entero sin fallos lo termina con precisión 1'`: target `'asdf ñlkj'`; `finished === true`, `keystrokes === 9`, `errors === 0`.
  - `'un fallo cuenta como error del carácter esperado y queda marcado'`: target `'sala'` y se teclea `s`, `e` → `marks === ['ok','error']`, `errors === 1`, `keyErrors === { a: 1 }`.
  - `'borrar quita el último carácter pero el error sigue contando'`: tras `s`, `e`, `Backspace`, `a`, `l`, `a` → `typed === 'sala'`, `finished === true`, `errors === 1`, `keystrokes === 5`.
  - `'sin permiso para borrar, Backspace no hace nada'`.
  - `'las teclas muertas, Shift, CapsLock y Tab no cuentan'`: `Dead`, `Shift`, `CapsLock` y `Tab` dejan el estado igual.
  - `'una letra con tilde compuesta con tecla muerta es una pulsación correcta'`: target `'á'`; `Dead` y luego `á` → `keystrokes === 1`, `errors === 0`.
  - `'AltGr en Windows (ctrl+alt) escribe @ y €'`: target `'@€'`; `{key:'@', ctrlKey:true, altKey:true}` y `{key:'€', ctrlKey:true, altKey:true}` → terminado y sin errores.
  - `'los atajos con Ctrl o Cmd no escriben'`: `{key:'c', ctrlKey:true}` y `{key:'v', metaKey:true}` → sin cambios.
  - `'Intro escribe el salto de línea'`: target `'a\nb'`; `a`, `Enter`, `b` → terminado y sin errores.
  - `'después de terminar no se aceptan más teclas'`.
  - `'PPM y tiempo: 10 pulsaciones en 6 segundos son 100 PPM'`: `at` de 0 a 6000 → `stats(...).ppm === 100`.
  - `'el reloj empieza con la primera pulsación'`: `firstAt` es el `at` de la primera tecla que escribe, no el de `createSession`.
- [ ] **Step 2: Ejecútalas.** `npx vitest run tests/unit/engine.test.ts` → FAIL.
- [ ] **Step 3: Implementa `engine.ts`.**
  - `isTypingKey` acepta `Enter`, `Backspace` y cualquier `key` de un solo carácter (con `[...key].length === 1`).
  - Rechaza las teclas con `metaKey`, y las que tienen `ctrlKey` sin `altKey`.
  - `Enter` escribe `'\n'`.
- [ ] **Step 4: Ejecútalas.** → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Motor de escritura: pulsaciones, errores, PPM y precisión"` (con los archivos de la tarea).

### Task 3: Lecciones de serie, caracteres escribibles y normalización de textos

**Files:**
- Create: `src/practice/chars.ts`, `src/practice/lessons.ts`, `src/practice/words.ts`
- Test: `tests/unit/lessons.test.ts`, `tests/unit/chars.test.ts`

**Interfaces:**
- Produces:
  - En `chars.ts`:
    - `TYPEABLE: Set<string>`: todo lo que se escribe con un teclado español:
      - letras `a–z`, `ñ`, `ç` y sus mayúsculas;
      - vocales con `´ ` ` ¨ ^`, en minúscula y mayúscula;
      - dígitos, espacio y `'\n'`;
      - y los signos `º ª \ ! | " @ · # $ ~ % & ¬ / ( ) = ' ? ¡ ¿ [ ] { } ^ ` ´ ¨ * + < > , ; . : - _ €`.
    - `normalizeText(raw: string): string`:
      - `\r\n` y `\r` pasan a `\n`;
      - el tabulador pasa a espacio;
      - `“ ” « »` pasan a `"`, y `‘ ’` a `'`;
      - `–` y `—` pasan a `-`, y `…` a `...`;
      - el espacio duro pasa a espacio normal;
      - se quitan los espacios al final de cada línea;
      - más de una línea en blanco seguida queda en una sola;
      - se recortan los extremos.
    - `untypableChars(text: string): string[]`: los caracteres distintos que no están en `TYPEABLE`, en orden de aparición.
  - En `lessons.ts`:
    - `type Exercise = { title: string; text: string }` y `type Lesson = { number: number; title: string; description: string; newKeys: string; exercises: Exercise[] }`.
    - `LESSONS: Lesson[]`, con 20 lecciones cuyos temas y orden son los del apartado 4.1 de la spec.
    - `allowedChars(n: number): Set<string>`: el espacio más las teclas nuevas de las lecciones 1..n. En las lecciones 10 a 20 vale `TYPEABLE`.
    - `PASS_ACCURACY = 0.9`.
  - En `words.ts`: `WORDS: string[]`, con unas 400 palabras corrientes en español (minúsculas, con tildes donde toque) del vocabulario de oficina y de la vida diaria, para el refuerzo.

`newKeys` por lección. Las lecciones 5 y 6 añaden las mayúsculas y las tildes de todas las letras ya enseñadas.

| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|
| `asdfjklñ` | `gh` | `qwertyuiop` | `zxcvbnm` | mayúsculas de las anteriores | `áéíóúü` y sus mayúsculas | `,.;:¿?¡!"-` y `'\n'` | `0123456789` | `@€%/` |

- [ ] **Step 1: Escribe las pruebas que fallan:**
  - En `lessons.test.ts`:
    - `'hay 20 lecciones numeradas del 1 al 20, cada una con 3 a 6 ejercicios'`.
    - `'cada ejercicio usa solo las teclas enseñadas hasta su lección'`: para cada carácter `c` de cada texto, `allowedChars(n).has(c)`. Si falla, el mensaje dice lección, ejercicio y carácter.
    - `'todos los textos son escribibles, sin espacios dobles ni al final de línea, y no empiezan ni terminan en espacio'`: `untypableChars(text)` vacío y `normalizeText(text) === text`.
    - `'longitud: de 60 a 250 caracteres hasta la lección 9, de 150 a 900 desde la 10'`.
    - `'la dificultad de los textos reales crece'`: la longitud media de los ejercicios de la lección 20 es mayor que la de la 10.
  - En `chars.test.ts`:
    - `'normalizeText arregla lo que se pega desde Word'`: `'“Hola”\t—dijo…  \r\n\r\n\r\nFin '` → `'"Hola" -dijo...\n\nFin'`.
    - `'untypableChars señala lo que no está en un teclado español'`: `'Precio: 5 £ o 6 ¥ ✓'` → `['£', '¥', '✓']`.
    - `'las vocales con tilde, diéresis y AltGr son escribibles'`: `'ÁÉÍÓÚÜñÑç@€#'` → `[]`.
- [ ] **Step 2: Ejecútalas** → FAIL.
- [ ] **Step 3: Escribe `chars.ts` y `words.ts`.**
- [ ] **Step 4: Escribe `lessons.ts`.**
  - Las lecciones 1–4 son ejercicios de teclas, sílabas y palabras posibles con esas letras, por ejemplo `"asdf ñlkj fdsa jklñ"` o `"sala falda"` desde la 1.
  - Las lecciones 10–20 siguen la progresión de la spec: palabras, frases, correos, cartas comerciales, noticias y textos técnicos de administración. Ejemplo de correo:
    > Estimada Sra. García:
    > Le confirmamos la reunión del jueves a las 10:00 en la sala 2.
  - Los textos reales incluyen saltos de línea donde los tendría el documento.
- [ ] **Step 5: Ejecútalas.** → PASS.
- [ ] **Step 6: Haz commit.** `git commit -m "Veinte lecciones de serie y normalización de textos"`

### Task 4: Base de datos: prácticas, desbloqueos y textos propios

**Files:**
- Create: `supabase/migrations/20261204000001_practice.sql`
- Test: `supabase/tests/database/05_practice.test.sql`
- Modify: `supabase/tests/database/04_grants.test.sql`: añade las tablas nuevas, sube el `plan()` y cambia el nombre de la prueba de `group_counters`, como se dice en los permisos de abajo.

**Interfaces:**
- Produces (en `public`):
  - `custom_texts`, con estas columnas:
    - `id uuid pk default gen_random_uuid()`;
    - `owner_id uuid not null references profiles default auth.uid()`;
    - `title text check (length(trim(title)) between 1 and 120)`;
    - `body text check (length(body) between 1 and 5000)`;
    - `for_practice bool not null default true` y `for_exam bool not null default false`, con `check (for_practice or for_exam)`;
    - `shared bool not null default false`;
    - `created_at` y `updated_at timestamptz default now()`.
  - `lesson_unlocks(student_id uuid pk references profiles, up_to int not null check (up_to between 2 and 20), unlocked_by uuid not null default auth.uid() references profiles, updated_at timestamptz default now())`.
  - `practice_results`, con estas columnas:
    - `id uuid pk default gen_random_uuid()`;
    - `student_id uuid not null references profiles default auth.uid()`;
    - `group_id uuid not null references groups` y `school_year_id uuid not null references school_years`, que pone el disparador;
    - `source text not null check (source in ('lesson','custom','reinforcement'))`;
    - `lesson_number int check (lesson_number between 1 and 20)` y `exercise_number int check (exercise_number between 1 and 10)`;
    - `custom_text_id uuid references custom_texts on delete set null`;
    - `title text not null check (length(title) between 1 and 200)`;
    - `started_at timestamptz not null`;
    - `duration_ms int not null check (duration_ms between 1000 and 10800000)`;
    - `keystrokes int not null check (keystrokes between 1 and 100000)`;
    - `errors int not null check (errors between 0 and keystrokes)`;
    - `ppm numeric(6,1) generated always as (round(keystrokes * 60000.0 / duration_ms, 1)) stored`, con `check (ppm <= 1500)`;
    - `accuracy numeric(5,4) generated always as (round((keystrokes - errors)::numeric / keystrokes, 4)) stored`;
    - `key_errors jsonb not null default '{}'`, con `check (jsonb_typeof(key_errors) = 'object')`;
    - `created_at timestamptz default now()`.

    Además lleva estas comprobaciones de conjunto:
    - `check ((source = 'lesson') = (lesson_number is not null and exercise_number is not null))`;
    - `check (source <> 'custom' or custom_text_id is not null)`, para que una práctica con un texto propio siempre diga qué texto es. Después puede quedar a `null` si el texto se borra.

    Índice `(student_id, created_at desc)`.
  - Disparadores:
    - `set_practice_group`, antes de insertar en `practice_results` y `security definer`.
      - Ignora el `group_id` y el `school_year_id` que lleguen.
      - Los toma de la matrícula del alumno en el curso `active`.
      - Si no hay ninguna, lanza la excepción `'No estás en ningún grupo este curso'`.
    - `touch_custom_text`, antes de actualizar: pone `updated_at = now()`.
    - `set_unlocked_by`, antes de insertar o actualizar en `lesson_unlocks`, también `security definer`.
      - Pone `unlocked_by = auth.uid()` y `updated_at = now()`, sin hacer caso de lo que llegue.
      - Si `auth.uid()` es nulo, porque lo llama la clave maestra, deja el `unlocked_by` recibido.
  - `create function public.group_teacher_of_me() returns uuid`, `stable security definer`: el `teacher_id` del grupo del alumno en el curso activo.
  - Políticas (RLS activado en las tres tablas):

| Tabla | select | insert | update | delete |
|---|---|---|---|---|
| practice_results | `can_see_profile(student_id)` | `student_id = auth.uid() and my_role() = 'student'` | — | — |
| lesson_unlocks | `can_see_profile(student_id)` | admin, o `my_role() = 'teacher' and can_see_profile(student_id)` | igual que insert | — |
| custom_texts | dueño; admin; `shared and my_role() = 'teacher'`; `for_practice and my_role() = 'student' and owner_id = group_teacher_of_me()` | `my_role() in ('teacher','admin') and owner_id = auth.uid()` | dueño o admin | dueño o admin |

  - Permisos:
    - `authenticated`:
      - `select, insert` en `practice_results`;
      - `select, insert, update` en `lesson_unlocks`;
      - `select, insert, update, delete` en `custom_texts`.
      - Ejecutar `group_teacher_of_me()`.
    - `service_role`: `select, insert, update, delete` en las tres.
    - `anon`: nada.
    - `can_see_profile()` ya da permiso al alumno sobre sí mismo, al profesor sobre sus alumnos y al admin sobre todos (migración `…000004`).
    - En `04_grants.test.sql` las tablas nuevas siguen el mismo patrón:
      - `table_privs_are` para `authenticated` con los permisos de arriba;
      - `anon` sin permisos en las tres;
      - `service_role` con `SELECT, INSERT, UPDATE, DELETE` en las tres.

      La prueba de `group_counters` se llama `'contadores: nada'` y sigue pasando: no la toques salvo el plan. El `plan()` sube en 9, de 19 a 28.

- [ ] **Step 1: Escribe la prueba pgTAP que falla.** Mismo arranque que `03_hardening.test.sql`: `truncate` dentro de la transacción y usuarios con `set_config('request.jwt.claims', …)`. Comprueba:
  - El alumno X guarda una práctica de lección con `group_id` falso: la fila queda con el grupo real de X, y `ppm` vale `round(keystrokes*60000/duration)`. Por ejemplo, 300 pulsaciones en 120000 ms dan `150.0`.
  - X no puede guardar una práctica con `student_id` de Y (`42501`).
  - Un profesor no puede guardar prácticas (`42501`).
  - `duration_ms = 500` o `errors > keystrokes` fallan (`23514`).
  - 100000 pulsaciones en 1000 ms (`ppm` > 1500) fallan (`23514`).
  - `source = 'lesson'` sin `lesson_number` falla (`23514`).
  - `source = 'custom'` sin `custom_text_id` falla (`23514`).
  - Un alumno sin matrícula en el curso activo recibe `'No estás en ningún grupo este curso'` (`P0001`).
  - X ve sus prácticas y no las de Y. El profesor A ve las de X y no las de Y. El admin ve las de todos.
  - Nadie puede actualizar ni borrar prácticas (0 filas afectadas o `42501`).
  - A abre hasta la lección 5 a X: `unlocked_by` es A aunque mande otro id. Si luego A sube `up_to` a 8, `unlocked_by` sigue siendo A.
  - A no puede desbloquear a Y. X no puede desbloquearse a sí mismo.
  - A crea un texto de práctica y otro solo de examen: X ve solo el de práctica; Y no ve ninguno.
  - Un texto `shared` de A lo ve el profesor B pero no lo puede cambiar.
  - El admin pasa el grupo de X a B: X deja de ver los textos de A y ve los de práctica de B, y B ve las prácticas de X.
  - Un texto con `for_practice = false and for_exam = false` falla (`23514`).
- [ ] **Step 2: Ejecútala.** `npm run test:db` → FAIL.
- [ ] **Step 3: Escribe la migración** con las tablas, los disparadores, las políticas y los permisos de arriba.
- [ ] **Step 4: Ejecútala.** `npx supabase db reset && npm run test:db` → PASS en todos los archivos (01 a 05).
- [ ] **Step 5: Haz commit.** `git commit -m "Tablas de prácticas, desbloqueos y textos propios con sus permisos"`

### Task 5: Capa de datos: guardar prácticas, progreso y refuerzo

**Files:**
- Create: `src/data/practice.ts`, `src/data/texts.ts`, `src/practice/progress.ts`, `src/practice/reinforcement.ts`
- Test: `tests/unit/progress.test.ts`, `tests/unit/reinforcement.test.ts`, `tests/unit/pending.test.ts`, `tests/integration/practice.test.ts`

**Interfaces:**
- Consumes:
  - `LESSONS` y `PASS_ACCURACY` (tarea 3); `WORDS` (tarea 3).
  - Las tablas de la tarea 4.
- Produces:
  - En `src/data/practice.ts`:
    - `type NewPractice = { source: 'lesson'|'custom'|'reinforcement'; lessonNumber?: number; exerciseNumber?: number; customTextId?: string; title: string; startedAt: string; durationMs: number; keystrokes: number; errors: number; keyErrors: Record<string, number> }`.
    - `type PracticeResult = NewPractice & { id: string; studentId: string; ppm: number; accuracy: number; createdAt: string }`.
    - `savePractice(p: NewPractice, db?): Promise<'saved' | 'pending'>`.
      - Si la inserción falla por red (el error de Supabase cumple `/fetch|network|load failed/i`), guarda `p` en `localStorage['meca.pending']` (array JSON) y devuelve `'pending'`.
      - Cualquier otro error se lanza.
    - `flushPending(db?): Promise<number>`.
      - Reintenta los pendientes y quita los que se guardan; devuelve cuántos ha guardado.
      - Un pendiente rechazado por la base de datos (no por red) se descarta con `console.warn`, para no reintentarlo siempre.
    - `listMyResults(limit: number, db?): Promise<PracticeResult[]>`, de la persona con sesión y los más recientes primero.
    - `listResultsOfStudents(studentIds: string[], db?): Promise<PracticeResult[]>`, para el profesor.
    - `getUnlock(studentId: string, db?): Promise<number>`: `up_to`, o 1 si no hay fila.
    - `listUnlocks(studentIds: string[], db?): Promise<Record<string, number>>`.
    - `setUnlock(studentId: string, upTo: number, db?): Promise<void>`, con upsert.
  - En `src/data/texts.ts`:
    - `type CustomText = { id: string; ownerId: string; ownerName: string; title: string; body: string; forPractice: boolean; forExam: boolean; shared: boolean; updatedAt: string }`.
    - `listTexts(db?): Promise<CustomText[]>`: los que la persona puede ver. `ownerName` sale de `group_teacher_name` o del perfil si es visible; si no se ve, `''`.
    - `saveText(t: { id?: string; title: string; body: string; forPractice: boolean; forExam: boolean; shared: boolean }, db?): Promise<CustomText>`. Aplica `normalizeText` al cuerpo y recorta el título.
    - `deleteText(id: string, db?): Promise<void>`. El profesor borra su propio texto, a petición suya y no de forma automática. Las prácticas hechas con él se conservan, con `custom_text_id` a nulo.
  - En `src/practice/progress.ts`:
    - `type LessonStatus = { number: number; state: 'locked' | 'open' | 'passed'; passedExercises: number[]; bestAccuracy: number | null }`.
    - `lessonProgress(results: Pick<PracticeResult,'source'|'lessonNumber'|'exerciseNumber'|'accuracy'>[], unlockedUpTo: number): LessonStatus[]` (20 elementos).
    - `currentLesson(statuses: LessonStatus[]): number`: la primera lección abierta y no superada, o 20 si están todas.
  - En `src/practice/reinforcement.ts`:
    - `weakKeys(results: Pick<PracticeResult,'keyErrors'>[], max = 5): string[]`: suma los últimos resultados, se queda con las teclas que tienen 2 fallos o más, las ordena por fallos (y por orden alfabético si empatan) y quita el espacio y `'\n'`.
    - `buildReinforcement(keys: string[], words: string[], seed: number, length = 250): string`:
      - palabras de `words` que contienen alguna de `keys`, separadas por un espacio;
      - longitud entre `length − 20` y `length + 20`;
      - elegidas con un generador pseudoaleatorio con semilla, para que la prueba sea determinista.

- [ ] **Step 1: Escribe las pruebas unitarias que fallan:**
  - `progress.test.ts`:
    - `'sin prácticas solo está abierta la lección 1'`.
    - `'superar todos los ejercicios de la lección 1 con 90 % abre la 2'`: un resultado con `accuracy` 0,9 por cada ejercicio de `LESSONS[0]`.
    - `'un ejercicio con 89 % no cuenta como superado'`.
    - `'el profesor abre hasta la 5: 1–5 abiertas, 6 cerrada, ninguna superada'`.
    - `'currentLesson devuelve la primera abierta sin superar'`.
  - `reinforcement.test.ts`:
    - `'weakKeys suma fallos y se queda con las 5 peores con 2 o más'`.
    - `'buildReinforcement solo usa palabras con esas teclas y es determinista'`: misma semilla, mismo texto; longitud entre 230 y 270; cada palabra contiene alguna tecla.
    - `'con menos de 2 teclas débiles weakKeys devuelve menos de 2'`: la pantalla mostrará el aviso.
  - `pending.test.ts`: con un cliente falso cuyo `from().insert()` devuelve `{ error: { message: 'Failed to fetch' } }` y `localStorage` de jsdom:
    - `'sin conexión el resultado queda pendiente'`: devuelve `'pending'` y hay 1 elemento en `meca.pending`.
    - `'flushPending envía y vacía la cola cuando vuelve la conexión'`.
    - `'un rechazo de la base de datos se descarta y no bloquea la cola'`.
- [ ] **Step 2: Escribe las pruebas de integración que fallan** (`tests/integration/practice.test.ts`, con `seedAdmin`, `ensureYear`, `callFn` y `signIn` de `helpers.ts`):
  - `'el alumno guarda una práctica y la base de datos calcula PPM y precisión'`: 300 pulsaciones, 6 errores y 120000 ms → `ppm === 150` y `accuracy === 0.98`.
  - `'el profesor ve las prácticas de su alumno y abre lecciones'`: después, `getUnlock` como alumno devuelve 5.
  - `'el alumno ve los textos de práctica de su profesor y no los de examen'`.
  - `'saveText normaliza el cuerpo pegado'`: `'Hola\t“mundo”  '` se guarda como `'Hola "mundo"'`.
- [ ] **Step 3: Ejecútalas.** `npx vitest run tests/unit/progress.test.ts tests/unit/reinforcement.test.ts tests/unit/pending.test.ts` y `npm run test:integration` → FAIL.
- [ ] **Step 4: Implementa los cuatro módulos.** Los nombres de columna en la base de datos van en snake_case; se convierten al tipo en camelCase en una función `toResult(row)`.
- [ ] **Step 5: Ejecútalas.** → PASS, y también `npm test`.
- [ ] **Step 6: Haz commit.** `git commit -m "Datos de práctica: guardado con cola sin conexión, progreso de lecciones y refuerzo"`

### Task 6: Pantalla de escritura

**Files:**
- Create:
  - `src/practice/keyboard.ts`
  - `src/practice/Keyboard.tsx`, `src/practice/TextView.tsx`, `src/practice/StatsBar.tsx`, `src/practice/TypingScreen.tsx`, `src/practice/ResultPanel.tsx`
  - `src/practice/useTyping.ts`
  - `src/practice/estimate.ts`
- Modify: `src/main.tsx` (importa `@fontsource/jetbrains-mono/400.css` y `600.css`), `package.json` (añade `@fontsource/jetbrains-mono`), `src/index.css`
- Test: `tests/unit/keyboard.test.ts`, `tests/unit/TypingScreen.test.tsx`, `tests/unit/estimate.test.ts`

**Interfaces:**
- Consumes:
  - De la tarea 2: `createSession`, `applyKey`, `stats` e `isTypingKey`.
  - De la tarea 1: `gradeExercise`, `defaultConfig` y `formatGrade`.
- Produces:
  - En `keyboard.ts`:
    - `type Finger = 'meñique-izq' | 'anular-izq' | 'corazón-izq' | 'índice-izq' | 'pulgar' | 'índice-der' | 'corazón-der' | 'anular-der' | 'meñique-der'`.
    - `ROWS: { key: string; label: string; finger: Finger; width?: number }[][]`: el teclado español ISO de 5 filas, con `º 1…0 ' ¡`, `q…p \` +`, `a…ñ ´ ç`, `< z…m , . -` y la barra espaciadora, más Mayús, Intro y Borrar.
    - `keyFor(char: string): { keys: string[]; finger: Finger; fingerName: string }`: qué tecla o teclas hay que pulsar y con qué dedo.
      - `'A'` → `['Mayús derecha', 'a']`; usa la Mayús del lado contrario al de la letra (`'L'` → `['Mayús izquierda', 'l']`).
      - `'á'` → `['´', 'a']`.
      - `'@'` → `['AltGr', '2']`.
      - `'\n'` → `['Intro']`.
      - `' '` → `['Espacio']` con el pulgar.
      - `fingerName` es el texto que se enseña, por ejemplo `'índice izquierdo'`.
  - `estimate.ts`: `currentConfig(level, evaluations: { ordinal: number; startsOn: string | null; endsOn: string | null }[], today: string): GradeConfig`, con la decisión 4 del plan.
  - `TypingScreen` (componente). Props:
    - `title: string` y `subtitle: string`;
    - `text: string`;
    - `gradeConfig: GradeConfig`;
    - `allowBackspace?: boolean`;
    - `onFinish: (r: { startedAt: string; durationMs: number; keystrokes: number; errors: number; keyErrors: Record<string, number> }) => void`.

    Lo que hace:
    - Escucha `keydown` en un contenedor enfocable con `role="application"` y `aria-label="Zona de escritura"`, que se enfoca al montar.
    - Con `isTypingKey`, llama a `preventDefault()` para que el espacio no desplace la página.
    - Bloquea pegar (`onPaste` con `preventDefault`).
    - Avisa con `beforeunload` si hay algo escrito y no se ha terminado.
  - `StatsBar` muestra, cada 250 ms, estos valores con estas etiquetas:
    - «PPM ahora»;
    - «Precisión» como «95 %»;
    - «errores» con la línea «2 de 8 sin restar (los del 5)»;
    - «Tiempo» en `m:ss`;
    - «Nota estimada» con `formatGrade`.
  - `TextView`:
    - Colorea lo escrito: correcto con la clase `ok`; error con la clase `error`, subrayado además de rojo.
    - La siguiente letra lleva la clase `next`. El espacio erróneo se ve como `·` y el salto de línea como `↵`.
    - Usa JetBrains Mono.
  - `Keyboard`:
    - Pinta `ROWS` con un color por dedo (variables CSS `--finger-*`, que deben verse bien en los cuatro temas) y la tecla siguiente iluminada.
    - Debajo pone «Siguiente tecla: Mayús + A · usa el meñique derecho».
    - Se oculta con el botón «Ocultar teclado» / «Mostrar teclado». La elección se recuerda en `localStorage['meca.keyboard']`.
  - `ResultPanel`: muestra PPM, precisión, errores, tiempo y nota estimada, más los botones que le pasa la pantalla. Si `accuracy < 0.9`, además pone «Necesitas un 90 % de precisión para superar este ejercicio».

- [ ] **Step 1: Escribe las pruebas que fallan:**
  - `keyboard.test.ts`:
    - `'cada carácter de TYPEABLE tiene tecla y dedo'`.
    - `'mayúscula con la Mayús contraria'`: `keyFor('A').keys` es `['Mayús derecha', 'a']`; `keyFor('L').keys` es `['Mayús izquierda', 'l']`.
    - `'tilde con tecla muerta'`: `keyFor('é').keys` es `['´', 'e']`.
    - `'AltGr para @ y €'`.
  - `estimate.test.ts`:
    - `'sin fechas usa la 1ª evaluación del nivel'`.
    - `'usa la evaluación cuyas fechas incluyen hoy'`.
  - `TypingScreen.test.tsx` (con `fireEvent.keyDown` en `getByRole('application')`, texto `'sala'` y config `defaultConfig('medio',1)`):
    - `'colorea aciertos y errores y marca la siguiente letra'`.
    - `'llama a onFinish con las pulsaciones al terminar el texto'`.
    - `'ocultar el teclado se recuerda'`: tras pulsar «Ocultar teclado» y volver a montar, el teclado no está y el botón dice «Mostrar teclado».
    - `'Ctrl+V no escribe y pegar no hace nada'`.
- [ ] **Step 2: Ejecútalas** → FAIL.
- [ ] **Step 3: Instala la fuente.** `npm install @fontsource/jetbrains-mono@5`
- [ ] **Step 4: Implementa los componentes.** Usa como referencia de aspecto el boceto 2 (`bocetos/Meca-Rey-bocetos.pdf`, página 3): barra de medidas arriba, texto grande en el centro y teclado debajo. `useTyping` envuelve el motor con `useReducer` y un `setInterval` de 250 ms para el reloj.
- [ ] **Step 5: Ejecútalas.** → PASS, y `npm test` y `npm run build`.
- [ ] **Step 6: Haz commit.** `git commit -m "Pantalla de escritura con teclado español, dedos y medidas en directo"`

### Task 7: Inicio del alumno, lecciones, textos y refuerzo

**Files:**
- Create: `src/student/LessonMap.tsx`, `src/student/PracticePage.tsx`, `src/student/RecentResults.tsx`
- Modify: `src/student/StudentHome.tsx`, `src/App.tsx`
- Test: `tests/unit/LessonMap.test.tsx`, `tests/unit/PracticePage.test.tsx`

**Interfaces:**
- Consumes:
  - De la tarea 5: `lessonProgress`, `currentLesson`, `listMyResults`, `getUnlock`, `savePractice`, `flushPending`, `listTexts`, `weakKeys` y `buildReinforcement`.
  - `TypingScreen` y `ResultPanel` (tarea 6), y `currentConfig` (tarea 6).
  - `listGroups` y `getActiveYear`.
- Produces:
  - Rutas (con `RequireRole roles={['student']}`):
    - `/alumno` (inicio);
    - `/alumno/leccion/:lesson/:exercise`;
    - `/alumno/texto/:textId`;
    - `/alumno/refuerzo`.
  - `PracticePage`:
    - Carga el ejercicio según la ruta, la configuración de nota estimada (el grupo con sus evaluaciones y `currentConfig`) y el estado de la lección.
    - Si la lección está cerrada, muestra «Esta lección aún está cerrada» y un enlace al inicio.
    - Al terminar llama a `savePractice`:
      - si devuelve `'saved'`, enseña `ResultPanel`;
      - si devuelve `'pending'`, enseña además «Sin conexión: tu resultado se enviará en cuanto vuelva».
    - Botones al terminar: «Repetir», «Siguiente ejercicio» (o «Siguiente lección» si era el último) y «Volver al inicio».
    - Si con esta práctica se supera la lección, muestra «¡Lección N superada!».
  - `StudentHome`:
    - Saludo, grupo y profesor (como ahora).
    - Botón principal «Seguir practicando · Lección N».
    - `LessonMap`: 20 tarjetas con número, título y estado. El estado se dice con texto y con icono: «Superada ✓», «Abierta» o «Cerrada 🔒». Las abiertas son enlaces al primer ejercicio sin superar.
    - «Textos de tu profesor/a» (`listTexts` filtrados por `forPractice`), con un enlace a cada uno.
    - Tarjeta «Refuerzo» con las teclas débiles, o el aviso de la decisión 6.
    - «Tus últimas prácticas»: las últimas 5, con fecha, título, PPM y precisión.
    - Al montar llama a `flushPending()`.

- [ ] **Step 1: Escribe las pruebas que fallan:**
  - `LessonMap.test.tsx`:
    - `'muestra el estado de cada lección con texto, no solo color'`: con estados de ejemplo, el texto «Superada» aparece una vez, «Cerrada» 18 veces, etc.
    - `'las lecciones cerradas no son enlaces'`.
  - `PracticePage.test.tsx`: inyecta las funciones de datos como props opcionales, con valores reales por defecto, como hace `AddStudentDialog`.
    - `'terminar un ejercicio guarda la práctica con su lección y ejercicio'`: `savePractice` recibe `{ source:'lesson', lessonNumber:1, exerciseNumber:1, keystrokes: <longitud del texto> }`.
    - `'sin conexión avisa de que se enviará después'`.
    - `'una lección cerrada no deja practicar'`.
- [ ] **Step 2: Ejecútalas** → FAIL.
- [ ] **Step 3: Implementa las páginas y las rutas.** Aspecto según el boceto 1, sin la parte de motivación (avatar, XP, carrera, trofeos, minijuegos y ranking llegan en los planes 5 y 6). En esta versión, el menú del alumno solo tiene «Inicio».
- [ ] **Step 4: Ejecútalas.** → PASS, y `npm test` y `npm run build`.
- [ ] **Step 5: Haz commit.** `git commit -m "Inicio del alumno con mapa de lecciones, textos del profesor y refuerzo"`

### Task 8: Profesor: textos propios, lección de cada alumno y desbloqueo

**Files:**
- Create: `src/teacher/TextsPage.tsx`, `src/teacher/TextDialog.tsx`, `src/teacher/UnlockDialog.tsx`
- Modify: `src/teacher/StudentsTable.tsx`, `src/teacher/TeacherPage.tsx`, `src/App.tsx`
- Test: `tests/unit/TextDialog.test.tsx`, `tests/unit/UnlockDialog.test.tsx`, `tests/unit/StudentsTable.test.tsx`

**Interfaces:**
- Consumes:
  - De la tarea 5: `listTexts`, `saveText`, `deleteText`, `listResultsOfStudents`, `listUnlocks` y `setUnlock`, más `lessonProgress` y `currentLesson`.
  - De la tarea 3: `normalizeText` y `untypableChars`.
- Produces:
  - Ruta `/profesor/textos` (para profesores y admin), con un enlace «Mis textos» en el menú del profesor.
  - `TextsPage`:
    - Arriba, «Mis textos»: título, uso («Práctica», «Examen» o «Práctica y examen»), «Compartido» y fecha. Cada fila tiene los botones «Editar» y «Borrar»; el borrado se confirma con «¿Borrar el texto "…"? Las prácticas ya hechas se conservan.».
    - Debajo, «Compartidos por otros profesores», solo de lectura, con el nombre del autor si se conoce.
  - `TextDialog`:
    - Campos «Título» y «Texto»; casillas «Para practicar», «Para exámenes» y «Compartir con el departamento».
    - Debajo del texto, el número de caracteres y una vista previa normalizada.
    - Si `untypableChars` no está vacío, muestra un aviso con los caracteres: «Estos caracteres no se pueden escribir con un teclado español: £ ✓. Cámbialos antes de guardar.». No deja guardar.
  - `StudentsTable`: columna nueva «Lección», con `currentLesson` de cada alumno, y acción nueva «Abrir lecciones», que abre `UnlockDialog`.
  - `UnlockDialog`:
    - Un selector «Abrir hasta la lección» (2–20) que dice el título de cada lección.
    - Texto de ayuda: «El alumno podrá practicar esas lecciones. No cuenta como superadas.».
    - Botón «Abrir».

- [ ] **Step 1: Escribe las pruebas que fallan:**
  - `TextDialog.test.tsx`:
    - `'avisa y no deja guardar con caracteres no escribibles'`.
    - `'guarda el texto normalizado con sus opciones'`: `save` recibe `{ title, body: <normalizado>, forPractice: true, forExam: false, shared: false }`.
    - `'hay que marcar al menos un uso'`: con las dos casillas desmarcadas, el botón está desactivado y aparece «Marca al menos un uso».
  - `UnlockDialog.test.tsx`: `'abre hasta la lección elegida'`, con `setUnlock` llamado con `(studentId, 7)`.
  - `StudentsTable.test.tsx`: `'muestra la lección por la que va cada alumno'`.
- [ ] **Step 2: Ejecútalas** → FAIL.
- [ ] **Step 3: Implementa los componentes**, con los mismos patrones de `Dialog`, `AddStudentDialog` y `AccountActions`.
- [ ] **Step 4: Ejecútalas.** → PASS, y `npm test` y `npm run build`.
- [ ] **Step 5: Haz commit.** `git commit -m "Textos propios del profesor, lección de cada alumno y desbloqueo"`

### Task 9: Prueba de extremo a extremo, publicación y guía

**Files:**
- Create: `tests/e2e/practice.spec.ts`, `scripts/supabase-apply.mjs`
- Modify: `docs/instalacion.md`

**Interfaces:**
- Consumes: todo lo anterior.
- Produces: `scripts/supabase-apply.mjs <project-ref>`.
  - Lee `supabase_migrations.schema_migrations` del proyecto mediante `POST https://api.supabase.com/v1/projects/<ref>/database/query`.
  - Aplica en orden los archivos de `supabase/migrations/` que falten y registra cada versión.
  - Necesita `SUPABASE_ACCESS_TOKEN`. Si falta, termina con el mensaje «Falta SUPABASE_ACCESS_TOKEN».
  - Con `--dry-run`, solo lista lo que aplicaría.

- [ ] **Step 1: Escribe la prueba e2e que falla.** Recorrido:
  1. El profesor crea un texto de práctica «Correo de prueba».
  2. El alumno entra y ve «Seguir practicando · Lección 1».
  3. Escribe el primer ejercicio con `page.keyboard.type(texto)`, que termina con `'\n'` → `Enter` si lo hay. Ve «PPM» y «100 %».
  4. Vuelve al inicio y ve la práctica en «Tus últimas prácticas».
  5. Abre «Correo de prueba» y ve su título en la pantalla de escritura.
  6. El profesor ve «1» en la columna «Lección» y abre hasta la lección 4.
  7. El alumno ve la lección 4 «Abierta».
- [ ] **Step 2: Ejecútala.** `npm run e2e` → FAIL hasta que todo esté conectado; arregla lo que falte en las tareas anteriores.
- [ ] **Step 3: Pasa la batería completa.** `npm test`, `npm run test:db`, `npm run test:integration`, `npm run e2e` y `npm run build` → todo PASS.
- [ ] **Step 4: Escribe y ejecuta `scripts/supabase-apply.mjs`.**
  1. Escribe el script.
  2. Ejecuta `node scripts/supabase-apply.mjs jzxglevxpbibuqryjcqn --dry-run`: debe listar solo `20261204000001_practice`.
  3. Ejecútalo sin `--dry-run`.
  4. Comprueba en el proyecto con `information_schema.role_table_grants` que las tres tablas nuevas tienen los permisos de la tarea 4.
- [ ] **Step 5: Publica la web.** `./scripts/deploy-cloudflare.sh`, con `CLOUDFLARE_ACCOUNT_ID=9fc04676d22bbe3148d9bd215ce473cf`. El token lo inyecta el entorno.
- [ ] **Step 6: Actualiza `docs/instalacion.md`.** Añade cómo aplicar migraciones nuevas con `scripts/supabase-apply.mjs`.
- [ ] **Step 7: Haz commit y súbelo.** `git commit -m "Prueba de extremo a extremo de la práctica, aplicación de migraciones y publicación"` y `git push`.
