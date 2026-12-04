# Meca-Rey · Plan 4: Panel del profesor, «En clase ahora» y exportación a Excel — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El profesor sabe cómo va cada alumno.
- El panel del grupo tiene tarjetas de resumen, una tabla con el estado de cada alumno y una ficha lateral (boceto 3).
- Cada alumno tiene una ficha completa: evolución, teclas que más falla, historial de prácticas y exámenes, exámenes corregidos y cambio de clave.
- «En clase ahora» muestra en directo qué hace cada alumno, con avisos (boceto 4).
- Las notas de la evaluación y el resumen de práctica se exportan a Excel (.xlsx).
- El profesor pone las fechas de las evaluaciones, para que el programa sepa cuál es la evaluación actual.

**Architecture:**
- Los cálculos del panel son funciones puras en `src/teacher/stats.ts` y `src/live/alerts.ts`, probadas con datos inyectados. Las pantallas solo cargan datos y pintan.
- Para el seguimiento en vivo se usa Supabase Realtime con un **canal privado por grupo**, `live:<groupId>`, protegido con reglas por fila sobre `realtime.messages`:
  - el profesor del grupo y el administrador reciben;
  - los alumnos del grupo solo envían su estado y ven la presencia, no los mensajes de sus compañeros.
  El profesor «se hace presente» en el canal. El alumno solo envía mensajes mientras hay alguien presente. Los mensajes en vivo no se guardan.
- El .xlsx se genera en el navegador con un escritor propio y mínimo: ZIP sin compresión + XML de hoja de cálculo. No hay dependencias nuevas.
- La «última conexión» es una columna nueva, `profiles.last_seen_at`, que actualiza la función `touch_last_seen()`.

**Tech Stack:** el de los planes 1–3. Sin dependencias nuevas.

**Spec:** `docs/superpowers/specs/2026-12-03-meca-rey-design.md`, apartados 3 (fechas de las evaluaciones), 7, 7.1 y 10.2–10.3. Bocetos 3 (panel del grupo) y 4 (en clase ahora) en `bocetos/Meca-Rey-bocetos.pdf`, páginas 4 y 5.

## Decisiones de este plan (la responsable puede cambiarlas)

1. **Periodo de las medidas.** Mejor PPM, porcentaje de errores, tiempo practicado y ejercicios se calculan sobre las prácticas de la **evaluación actual**: la que incluye hoy según sus fechas. Si ninguna la incluye, la de número más bajo sin terminar. Si esa evaluación no tiene fechas, se usa todo el curso.
2. **Estados del alumno**, por orden de prioridad (sale el primero que se cumple):
   - «Falta examen»: en algún examen ya cerrado de la evaluación actual figura como «No presentado», sin nota a mano.
   - «No practica»: no practica desde hace 7 días o más, o no ha practicado nunca.
   - «Estancado»: su mejor PPM de los últimos 14 días no supera su mejor PPM de antes de esos 14 días. Solo se aplica si tiene prácticas de antes.
   - «Al día»: en el resto de casos.
3. **Tarjetas de resumen:**
   - «Media del examen»: la del último examen de la evaluación que ya ha abierto, con el número de presentados.
   - «Aprobados»: alumnos con 5 o más en ese examen, sobre el total de presentados.
   - «PPM media»: la media de la mejor PPM de cada alumno que ha practicado en la evaluación. Debajo, la diferencia con la evaluación anterior, si la hay.
   - «Sin practicar 7 días»: número de alumnos.
4. **Columna «Examen»:** la nota del alumno en ese último examen: «—» si no lo ha hecho y «No presentado» si figura así. **Columna «Lección»:** «8 / 20».
5. **Última conexión:** se apunta al entrar en el programa y luego como mucho una vez cada 5 minutos mientras está abierto. Se muestra como «hoy», «ayer», «hace N días» o «nunca».
6. **En clase ahora:**
   - El alumno envía su estado **cada 10 s**, y además al empezar y al terminar un ejercicio. Solo lo hace mientras un profesor o el administrador tiene abierta la vista del grupo.
   - **«En pausa»:** más de 60 s sin pulsar una tecla. **«Sin conectar»:** ningún mensaje en 30 s; se muestra la última conexión.
   - **«Minutos escribiendo de verdad»:** suma de los intervalos entre teclas de 10 s o menos.
   - **La sesión del alumno** empieza al abrir el programa y termina al cerrarlo o tras 30 minutos sin actividad.
   - Si el profesor entra a mitad de clase, los ejercicios de hoy y la gráfica se reconstruyen con las prácticas guardadas hoy.
   - **Avisos:**
     - sin escribir desde hace 3 minutos o más, estando conectado;
     - precisión del ejercicio en curso por debajo del 90 %, tras 50 pulsaciones;
     - 3 o más intentos hoy del mismo ejercicio sin superarlo;
     - ritmo bajando: media de los últimos 10 minutos 10 PPM o más por debajo de la de los primeros 10 minutos de la sesión;
     - en examen: ha salido de la ventana o le queda 1 minuto o menos;
     - en positivo: nuevo récord personal o lección superada hoy.
7. **Exportar a Excel**, desde el panel del grupo. Genera un archivo con dos hojas:
   - **«Notas»:** las de la evaluación elegida, una fila por alumno, una columna por examen y la nota final.
   - **«Práctica»:** alumno, usuario, lección, mejor PPM, % de errores, minutos practicados, ejercicios, última práctica y estado.
   El archivo se llama `Meca-Rey <número de grupo> <Nª evaluación>.xlsx`.
8. **Fechas de las evaluaciones:** se ponen en «Configuración de la nota», en la pestaña de cada evaluación («Empieza» y «Termina»). Si se pisan con otra evaluación, sale un aviso, pero se puede guardar. La base de datos exige que «Termina» no sea anterior a «Empieza».
9. **Suplantación dentro del grupo:** Realtime no dice quién envió cada mensaje. Un alumno con conocimientos técnicos podría enviar un estado falso con el nombre de un compañero de **su** grupo. No podría leer los mensajes de nadie ni entrar en otro grupo. Como los mensajes en vivo no se guardan ni cuentan para nada, se acepta. Evitarlo exigiría pasar cada mensaje por una función del servidor, que gasta mucho más del plan gratuito.
10. **Se deja para más adelante (plan 5):** trofeos, avatar y objetivos en la ficha del alumno, y la «nota estimada» de los minijuegos. Los enlaces «Objetivos y premios» y «Ajustes del grupo» del boceto se añadirán entonces.

## Global Constraints

- Toda la interfaz en español de España. Decimales con coma (6,4); fechas `dd/mm/aaaa` y horas `hh:mm` en hora de Madrid.
- PPM = pulsaciones por minuto. Las notas estimadas usan `gradeExercise` con la configuración de la evaluación actual del grupo.
- Seguridad (apartado 10.2): el alumno ve solo lo suyo, el profesor solo sus grupos y el administrador todo. **Un alumno no puede recibir el estado en vivo de sus compañeros.**
- Límites del plan gratuito (10.3): ningún mensaje en vivo si nadie mira, un mensaje cada 10 s por alumno como máximo (más uno al empezar y otro al terminar cada ejercicio), y nada guardado.
- Toda tabla o función nueva lleva permisos explícitos: `revoke` a anon, authenticated y service_role, y después `grant`, como en los planes 2 y 3.
- Las funciones del servidor no tienen dependencias. La web no gana dependencias.
- Estados indicados también con texto, no solo con color (apartado 8).

## Review Focus

1. **El profesor entra a mitad de clase o recarga la página.** Las tarjetas muestran los ejercicios de hoy y la sesión reconstruidos con lo guardado, sin ceros falsos. Prueba en la tarea 8.
2. **Un alumno con dos pestañas abiertas, o al que se le corta la conexión.** Sale una sola tarjeta (manda el último mensaje recibido de ese alumno) y pasa a «Sin conectar» a los 30 s. Pruebas en la tarea 8.
3. **Un alumno que nunca ha practicado o un grupo sin exámenes.** Se ven guiones y textos claros, nunca `NaN`, `Infinity` ni «undefined». Pruebas en las tareas 2 y 3.
4. **Nombres con tildes, eñes, comas, comillas o `&` en el Excel.** El archivo se abre en Excel y LibreOffice con los nombres intactos (UTF-8 y XML escapado). Pruebas en las tareas 5 y 9.
5. **Un alumno intenta espiar el canal en vivo:** recibir los mensajes de su grupo o entrar en el canal de otro grupo. Las reglas lo impiden. Además, el profesor ignora los mensajes de alumnos que no son de su grupo. Pruebas en las tareas 6 y 8. La suplantación dentro del grupo se acepta (decisión 9).

---

### Task 1: Fechas de las evaluaciones y última conexión

**Files:**
- Create: `supabase/migrations/20261206000001_panel.sql`, `supabase/tests/database/08_panel.test.sql`, `src/data/presence.ts`
- Modify: `src/data/grading.ts` (`saveEvaluationConfig` guarda también `startsOn` y `endsOn`), `src/teacher/GradeConfigPage.tsx`, `src/auth/AuthProvider.tsx`, `supabase/tests/database/04_grants.test.sql`
- Test: `tests/unit/GradeConfigPage.test.tsx` (ampliar)

**Interfaces:**
- Produces:
  - Columna `profiles.last_seen_at timestamptz`.
  - RPC `touch_last_seen()`, security definer: pone `now()` en la fila propia si pasaron más de 60 s desde la última vez.
  - Restricción `evaluations_dates_check`: `ends_on >= starts_on`, si las dos fechas están puestas.
  - `touchLastSeen(db?): Promise<void>` en `src/data/presence.ts`. No lanza error si falla.
  - `saveEvaluationConfig(id, { config, method, startsOn: string | null, endsOn: string | null })`.
  - Función pura `overlapWarnings(evals: {name, startsOn, endsOn}[]): string[]`, con el mensaje «La 1ª evaluación y la 2ª evaluación se pisan».

- [ ] **Step 1: Escribe las pruebas que fallan.**
  - pgTAP `08_panel.test.sql`:
    - `touch_last_seen` actualiza solo la fila propia;
    - un alumno no puede escribir `last_seen_at` de otro por la API;
    - la restricción de fechas rechaza «Termina» anterior a «Empieza».
  - Unitarias: `'guarda las fechas de la evaluación'` y `'avisa si dos evaluaciones se pisan'`.
- [ ] **Step 2: Ejecútalas** (`npm run test:db`, `npm test`) → FAIL.
- [ ] **Step 3: Implementa.** `AuthProvider` llama a `touchLastSeen` al tener sesión y cada 5 minutos mientras siga abierta.
- [ ] **Step 4: Ejecútalas** → PASS. Ejecuta también `npm run build`.
- [ ] **Step 5: Haz commit.** `git commit -m "Fechas de las evaluaciones y última conexión"`

### Task 2: Medidas del panel (funciones puras)

**Files:**
- Create: `src/teacher/stats.ts`
- Test: `tests/unit/stats.test.ts`

**Interfaces:**
- Consumes: `PracticeResult`, `StudentExamRow`, `EvaluationConfig`, `currentEvaluation` y `gradeExercise`.
- Produces:
  - `type Period = { from: string | null; to: string | null }`; `evaluationPeriod(ev: EvaluationConfig): Period`.
  - `type StudentStats = { bestPpm: number | null; errorRate: number | null; practiceMs: number; exercises: number; lastPracticeAt: string | null }`; `studentStats(results: PracticeResult[], period: Period): StudentStats`.
    `errorRate` = errores ÷ pulsaciones; es null si no hay pulsaciones.
  - `type StudentState = 'up_to_date' | 'stalled' | 'not_practising' | 'missing_exam'`; `studentState({ results, examRows, now }): StudentState`, según la decisión 2.
  - `STATE_LABELS: Record<StudentState, string>`: «Al día», «Estancado», «No practica», «Falta examen».
  - `lastExam(exams: Exam[], now: number): Exam | null`: el que abrió más tarde entre los ya abiertos.
  - `groupSummary({ rows: StudentExamRow[] | null, stats: StudentStats[], previousBest: (number | null)[], now }): { examMean: number | null; presented: number; passed: number; ppmMean: number | null; ppmDelta: number | null; idle7: number }`.
  - `lastSeenLabel(iso: string | null, now: number): string`: «hoy», «ayer», «hace 3 días» o «nunca».

- [ ] **Step 1: Escribe las pruebas que fallan:**
  - `'mide solo las prácticas del periodo'`.
  - `'sin prácticas: guiones y no practica'`: valores null, estado `not_practising`, ningún NaN.
  - `'estancado si no mejora en 14 días'` y `'no estancado si no tiene prácticas anteriores'`.
  - `'falta examen gana a los demás estados'`.
  - `'resumen del grupo con el último examen'`: media 5,6 con 23 presentados, como en el boceto, usando datos de prueba con esos valores.
  - `'última conexión en palabras'`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.**
- [ ] **Step 4: Ejecútalas.** → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Medidas del panel del profesor"`

### Task 3: Panel del grupo (boceto 3)

**Files:**
- Create: `src/teacher/GroupOverview.tsx`, `src/teacher/StudentAside.tsx`, `src/teacher/PpmChart.tsx`, `src/teacher/GroupNav.tsx`
- Modify: `src/teacher/TeacherPage.tsx`, `src/teacher/StudentsTable.tsx`, `src/practice/Keyboard.tsx` (prop `heat?: Record<string, number>`), `src/index.css`
- Test: `tests/unit/GroupOverview.test.tsx`, `tests/unit/PpmChart.test.tsx`

**Interfaces:**
- Consumes: la tarea 2, `listResultsOfStudents`, `listExams`, `examResults`, `listEvaluations` y `profiles.last_seen_at`. `listStudents` devuelve ahora también `lastSeenAt`.
- Produces:
  - **Cabecera:** «24 alumnos · 2ª evaluación (hasta el 20 de marzo)». Botones «Exportar a Excel» (tarea 5) y «+ Añadir alumno».
  - **Cuatro tarjetas:** «Media del examen», «Aprobados», «PPM media» y «Sin practicar 7 días».
  - **Tabla:** columnas «Alumno» (con «Últ. conexión: …»), «Examen», «Mejor PPM», «Errores», «Práctica», «Lección», «Estado» y acciones. Las acciones de ahora («Abrir lecciones», cambiar clave, dar de baja) siguen ahí.
  - **Ficha lateral** (`StudentAside`) al pulsar una fila:
    - nombre, usuario y «Cambiar clave»;
    - «Evolución (últimas 10 prácticas)» con `PpmChart` (PPM y errores) y una línea discontinua «Aprobado (N PPM)»;
    - «Teclas que más falla»: el teclado con `heat`;
    - «Exámenes de la evaluación», con la nota o «Pendiente»;
    - el enlace «Ver examen corregido e historial completo →» a `/profesor/alumno/:studentId`.
  - **`GroupNav`** bajo «Mis grupos»: «En clase ahora», «Alumnos y progreso», «Exámenes» (va a la configuración de la nota, donde están), «Configuración de la nota» y «Textos propios».
  - `PpmChart({ points: { label: string; ppm: number; errors: number }[], target?: number })`: SVG accesible con `role="img"` y `aria-label` que resume los datos. **Antes de escribirlo, carga la skill `dataviz`.**

- [ ] **Step 1: Escribe las pruebas que fallan** (con datos inyectados por props `load`):
  - `'muestra tarjetas y estados del boceto'`.
  - `'alumno sin prácticas muestra guiones'`.
  - `'al pulsar un alumno se abre su ficha lateral'`.
  - `'PpmChart resume los datos en su etiqueta'`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.**
- [ ] **Step 4: Ejecútalas.** `npm test`, `npm run build` y `npm run test:integration` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Panel del grupo con resumen, estados y ficha lateral"`

### Task 4: Ficha completa del alumno

**Files:**
- Create: `src/teacher/StudentPage.tsx`
- Modify: `src/App.tsx` (ruta `/profesor/alumno/:studentId` para profesor y administrador)
- Test: `tests/unit/StudentPage.test.tsx`

**Interfaces:**
- Consumes: las tareas 2 y 3, `examResults`, `CorrectedExam` y `AccountActions`.
- Produces:
  - Cabecera con el nombre, el grupo, «Últ. conexión» y las acciones de cuenta.
  - Gráfica de toda la evaluación actual (`PpmChart`).
  - Mapa de calor de teclas de la evaluación.
  - **«Historial»:** prácticas y exámenes mezclados por fecha, con fecha, tipo, lección o título, duración, PPM, errores y precisión. Se muestran 50 y hay un botón «Ver más».
  - **«Exámenes corregidos»:** cada examen con su nota y «Ver examen», que abre `CorrectedExam`.
  - Si el alumno no es de un grupo del profesor, «Ese alumno no existe o no es de tus grupos».

- [ ] **Step 1: Escribe las pruebas que fallan:**
  - `'historial mezcla prácticas y exámenes por fecha'`.
  - `'ver examen corregido'`.
  - `'alumno ajeno muestra aviso'`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.**
- [ ] **Step 4: Ejecútalas.** `npm test` y `npm run build` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Ficha completa del alumno"`

### Task 5: Exportar a Excel

**Files:**
- Create: `src/lib/xlsx.ts`, `src/teacher/exportGroup.ts`
- Modify: `src/teacher/GroupOverview.tsx` (botón «Exportar a Excel», con un diálogo para elegir la evaluación)
- Test: `tests/unit/xlsx.test.ts`, `tests/unit/exportGroup.test.ts`

**Interfaces:**
- Produces:
  - `type Cell = string | number | null`; `type Sheet = { name: string; rows: Cell[][] }`.
  - `xlsx(sheets: Sheet[]): Uint8Array`, en ZIP sin compresión. Contiene `[Content_Types].xml`, `_rels/.rels`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels`, `xl/styles.xml` y `xl/worksheets/sheetN.xml`. Las cadenas van inline (`t="inlineStr"`), los números como números y la primera fila en negrita.
  - `crc32(bytes: Uint8Array): number`.
  - `downloadXlsx(name: string, sheets: Sheet[]): void`, que usa `Blob`, `URL.createObjectURL` y `<a download>`.
  - `groupWorkbook({ group, evaluation, method, students, exams, results, stats, lessons, states }): Sheet[]`, con las hojas «Notas» y «Práctica» de la decisión 7.

- [ ] **Step 1: Escribe las pruebas que fallan:**
  - `'crc32 de "123456789" es 0xCBF43926'`.
  - `'el zip se puede leer y trae las hojas'`: un lector mínimo en la prueba recorre el directorio central y comprueba los nombres de archivo y que el XML de la hoja contiene «Ana Ruiz».
  - `'escapa & < > y comillas, y conserva ñ y tildes'`.
  - `'las notas usan coma decimal solo al mostrar: en Excel van como números'`.
  - `'hojas Notas y Práctica con sus columnas'`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.**
- [ ] **Step 4: Ejecútalas.** → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "Exportar notas y práctica a Excel"`

### Task 6: Canal en vivo protegido

**Files:**
- Create: `supabase/migrations/20261206000002_live.sql`, `src/live/channel.ts`
- Modify: `supabase/config.jsonc`, si hace falta para canales privados en local
- Test: `tests/integration/live.test.ts`, `supabase/tests/database/08_panel.test.sql` (ampliar)

**Interfaces:**
- Produces:
  - Reglas en `realtime.messages`, con `realtime.topic() = 'live:' || <group_id>`:
    - **select** (recibir): el administrador, el profesor del grupo, o un alumno del grupo solo si `extension = 'presence'`;
    - **insert** (enviar): el administrador, el profesor del grupo (presencia), o un alumno del grupo con `extension in ('broadcast','presence')`.
  - Función `live_group(topic text): uuid`, que extrae el grupo del nombre del canal; null si no tiene el formato.
  - `liveTopic(groupId) = 'live:' + groupId`; `openLiveChannel(db, groupId)`, que devuelve un canal con `config: { private: true, broadcast: { self: false }, presence: { key: <userId> } }`.
  - Evento de broadcast `status`, con la carga `LiveStatus` (tarea 7).

- [ ] **Step 1: Escribe las pruebas de integración que fallan**, contra el Realtime local:
  - `'el profesor recibe el estado de su alumno'`.
  - `'un alumno no recibe el estado de un compañero'`.
  - `'un alumno no puede unirse al canal de otro grupo'`.
  - `'un profesor no recibe el canal de un grupo ajeno; el administrador sí'`.
  - `'un alumno ve la presencia del profesor'`.
- [ ] **Step 2: Ejecútalas** (`npm run test:integration`) → FAIL.
- [ ] **Step 3: Implementa.** Si un cliente que se une **sin** `private` sigue recibiendo, activa en local los canales solo privados y anota la decisión. En la tarea 9 se activará también en Supabase.
- [ ] **Step 4: Ejecútalas** → PASS. Ejecuta también `npm run test:db`.
- [ ] **Step 5: Haz commit.** `git commit -m "Canal en vivo privado por grupo"`

### Task 7: El alumno envía su estado

**Files:**
- Create: `src/live/session.ts`, `src/live/LiveProvider.tsx`, `src/live/types.ts`
- Modify: `src/App.tsx` (rutas de alumno dentro de `LiveProvider`), `src/practice/TypingScreen.tsx` (prop `onProgress`), `src/student/PracticePage.tsx`, `src/student/ExamPage.tsx`
- Test: `tests/unit/liveSession.test.ts`, `tests/unit/LiveProvider.test.tsx`

**Interfaces:**
- Produces:
  - `type LiveActivity = { kind: 'home' } | { kind: 'lesson'; lesson: number; exercise: number; total: number } | { kind: 'text'; title: string } | { kind: 'reinforcement' } | { kind: 'exam'; title: string; remainingS: number; leftWindow: number }`.
  - `type LiveStatus = { studentId: string; at: number; activity: LiveActivity; progress: number; ppm: number | null; accuracy: number | null; errors: number; keystrokes: number; lastKeyAt: number | null; sessionStartedAt: number; activeMs: number; exercisesToday: { title: string; ppm: number; errors: number; passed: boolean; lesson?: number; exercise?: number; at: number }[]; ppmSamples: { at: number; ppm: number }[] }`.
    `ppmSamples` guarda una muestra por minuto, como mucho 60.
  - `createLiveSession(now: () => number)`, con:
    - `setActivity(a)`, `key(at)`, `progress({ ppm, accuracy, progress, errors, keystrokes })`, `exerciseDone(r)`;
    - `snapshot(studentId): LiveStatus`.
    - Mide `activeMs` sumando los intervalos entre teclas de 10 s o menos. Reinicia la sesión tras 30 minutos sin actividad.
  - `liveSession`: la instancia de la app.
  - `LiveProvider({ children, open? })`:
    - abre el canal del grupo del alumno y escucha la presencia;
    - mientras haya un `watcher` presente, envía `snapshot` cada 10 s y en cada `setActivity` o `exerciseDone`.
    - `open` se inyecta en las pruebas.
  - `useLiveActivity(a: LiveActivity)`: hook para las páginas.

- [ ] **Step 1: Escribe las pruebas que fallan:**
  - `'cuenta el tiempo escribiendo con huecos de 10 s o menos'`.
  - `'reinicia la sesión tras 30 minutos sin actividad'`.
  - `'una muestra de PPM por minuto, como mucho 60'`.
  - `'no envía nada si no hay profesor presente'`.
  - `'con profesor presente envía cada 10 s y al terminar un ejercicio'`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.** PracticePage y ExamPage informan de la actividad, las teclas, el progreso y los ejercicios terminados. El inicio del alumno informa de `home`.
- [ ] **Step 4: Ejecútalas.** `npm test` y `npm run build` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "El alumno envía su estado en vivo mientras el profesor mira"`

### Task 8: «En clase ahora» (boceto 4)

**Files:**
- Create: `src/live/alerts.ts`, `src/teacher/LivePage.tsx`, `src/teacher/LiveCard.tsx`, `src/teacher/LiveSheet.tsx`
- Modify: `src/App.tsx` (ruta `/profesor/grupo/:groupId/en-clase` para profesor y administrador), `src/index.css`
- Test: `tests/unit/liveAlerts.test.ts`, `tests/unit/LivePage.test.tsx`

**Interfaces:**
- Consumes: las tareas 2, 6 y 7, `listResultsOfStudents` (las de hoy) y `currentConfig`.
- Produces:
  - `type CardState = 'typing' | 'exam' | 'game' | 'paused' | 'offline'`; `cardState(status: LiveStatus | null, now: number): CardState`, según la decisión 6.
  - `liveAlerts(status, ctx: { now; bestPpm: number | null; passAccuracy: number }): { text: string; tone: 'warn' | 'good' }[]`. Textos:
    - «sin escribir desde hace N minutos»;
    - «precisión por debajo del 90 % para pasar de lección»;
    - «3er intento sin superarla»;
    - «ritmo bajando: −N PPM en los últimos 10 min»;
    - «ha salido de la ventana del examen»;
    - «le queda 1 minuto»;
    - «¡Nuevo récord personal!»;
    - «Supera su marca: N PPM»;
    - «Lección superada».
  - `mergeStatus(prev: Record<string, LiveStatus>, incoming: LiveStatus, studentIds: Set<string>)`: ignora los mensajes de alumnos que no son del grupo y se queda con el de `at` más reciente de cada alumno.
  - **`LivePage`:**
    - título «En clase ahora», con «EN VIVO · actualizado hace N s»;
    - filtros «Todos», «Necesitan atención» y «Sin conectar»;
    - cinco tarjetas de resumen: «Conectados», «Escribiendo ahora», «En minijuego», «En pausa» y «PPM media ahora»;
    - la franja «Avisos:»;
    - una `LiveCard` por alumno del grupo, también por los que no están conectados;
    - al pulsar una tarjeta, `LiveSheet`, con:
      - tiempo de sesión, escribiendo de verdad, PPM ahora (y mejor marca), precisión, ejercicios hoy y progreso del ejercicio;
      - «PPM en esta sesión, minuto a minuto», con la línea de «Su mejor marca»;
      - «Ejercicios de hoy»;
      - «Teclas que más falla hoy»;
      - el enlace a la ficha completa.
    - Sin mensajes, la sesión de hoy se reconstruye con las prácticas guardadas hoy.

- [ ] **Step 1: Escribe las pruebas que fallan:**
  - `liveAlerts`: un caso por cada aviso de la decisión 6, más `'sin avisos si todo va bien'`.
  - `cardState`: `'en pausa a los 61 s sin teclas'` y `'sin conectar a los 31 s sin mensajes'`.
  - `mergeStatus`: `'se queda con el más reciente'` y `'ignora a alumnos de otros grupos'`.
  - `LivePage`, con un canal falso inyectado:
    - `'muestra resumen y tarjetas al recibir estados'`;
    - `'filtro necesitan atención'`;
    - `'reconstruye la sesión con las prácticas de hoy'`;
    - `'al pulsar una tarjeta abre la ficha de la sesión'`.
- [ ] **Step 2: Ejecútalas.** → FAIL.
- [ ] **Step 3: Implementa.** La vista se hace presente con `{ role: 'watcher' }` y deja de estarlo al salir.
- [ ] **Step 4: Ejecútalas.** `npm test` y `npm run build` → PASS.
- [ ] **Step 5: Haz commit.** `git commit -m "En clase ahora: seguimiento en vivo con avisos"`

### Task 9: Prueba de extremo a extremo, publicación y guía

**Files:**
- Create: `tests/e2e/panel.spec.ts`
- Modify: `docs/instalacion.md`

- [ ] **Step 1: Escribe la prueba e2e** con dos navegadores (`browser.newContext()` para el profesor y otro para el alumno):
  1. La profesora pone las fechas de la 1ª evaluación.
  2. El alumno practica un ejercicio. La profesora ve en el panel su fila, con «Al día» y su mejor PPM, y abre la ficha lateral.
  3. La profesora abre «En clase ahora». El alumno empieza otro ejercicio y escribe. Su tarjeta pasa a «Escribiendo», con la lección y el ejercicio.
  4. La profesora exporta a Excel. Se comprueba el archivo descargado con un lector ZIP mínimo: el nombre del alumno aparece en la hoja «Práctica».
- [ ] **Step 2: Pasa la batería completa.** `npm test`, `npm run test:db`, `npm run test:integration`, `npm run e2e -- --trace off` y `npm run build` → todo PASS.
- [ ] **Step 3: Publica.**
  1. `supabase-apply --dry-run` debe listar las dos migraciones nuevas. Luego aplícalas.
  2. Comprueba los permisos y las reglas de `realtime.messages`.
  3. Consulta la configuración de Realtime con `GET /v1/projects/{ref}/config/realtime`. Si tiene una opción de canales solo privados, actívala. Si no, explícalo en la guía y anota la decisión.
  4. Vuelve a publicar la web.
- [ ] **Step 4: Actualiza `docs/instalacion.md`:**
  - qué es «En clase ahora» y cuánto gasta del plan gratuito;
  - cómo poner las fechas de las evaluaciones;
  - cómo exportar a Excel.
- [ ] **Step 5: Haz commit y súbelo.** `git commit -m "Prueba de extremo a extremo del panel y publicación"` y `git push`.
