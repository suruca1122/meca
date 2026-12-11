# Competición entre grupos y centros — diseño

**Fecha:** 2026-12-11 · **Tamaño:** proyecto · **Spec general:** `2026-12-03-meca-rey-design.md`.

## Intención

El departamento va a organizar una competición de mecanografía entre grupos y centros. Queremos que:

- el alumnado compita en igualdad de condiciones: mismo texto, mismo tiempo y salida a la vez;
- gane quien escriba más rápido con menos fallos;
- el público vea en una pantalla grande, en directo, en qué posición va cada participante.

Se usará de dos formas, y las dos tienen que funcionar:

1. **Todo en una sala:** un proyector para el público.
2. **Cada centro desde su aula:** cada aula proyecta la misma pantalla.

En ambos casos la salida se da con una cuenta atrás en todas las pantallas a la vez.

## Decisiones del usuario

- Se hace una **competición aparte** (opción 1), no un examen especial ni una clasificación solo al final.
- Compiten **entre 2 y 50 personas** a la vez.
- En la pantalla del público, cada participante aparece con la **versión de coche de carreras** de su avatar (la fórmula uno).
- La salida se da con una **cuenta atrás** en la pantalla o pantallas.
- Puede haber **una ronda o varias**; lo decide Administración en cada competición.

## Objetivos, lo que no se hace y lo que sería un fracaso

**Objetivos**
- Administración crea una competición, elige los participantes y da la salida.
- Cuenta atrás sincronizada en todas las pantallas y en todos los puestos.
- Pantalla pública con coches que avanzan según las PPM netas, con un retraso de 2–3 s como mucho.
- Clasificación final calculada por el servidor y descargable.

**Lo que no se hace (por ahora)**
- No hay inscripción abierta: solo compiten cuentas que ya existen en Meca-Rey.
- No hay chat, apuestas, sonido ni retransmisión por vídeo.

**Sería un fracaso si**
- La clasificación se pudiera falsear desde el navegador (enviando PPM inventadas).
- Un ordenador con el reloj mal empezara antes o después que el resto.
- La pantalla pública mostrara datos personales: usuario, apellidos completos o notas.
- La competición tocara notas, evaluaciones, XP, trofeos u objetivos.
- Se superara la capa gratuita de Supabase o de Cloudflare.

## Enfoques considerados

1. **Competición nueva y aparte (elegida).** Tiene sus propias tablas y pantallas, pero reutiliza la pantalla de escritura, el motor que mide los exámenes en el servidor y la fórmula de PPM netas. No toca notas.
2. **Un examen especial para varios grupos.** Los exámenes están ligados a un grupo, a una evaluación y a la nota. La cuenta atrás y la pantalla pública habría que hacerlas igual, así que el ahorro era pequeño y el riesgo de mezclarlo con las notas, real.
3. **Sin directo, solo clasificación al final.** No cumple lo principal: que el público vea las posiciones durante la prueba.

## Cómo funciona

### Quién organiza
- **Administración** (rol `admin`) crea, edita, da la salida y borra competiciones. *(Decisión mía: es quien coordina entre centros. Si hiciera falta que un docente organice, se puede ampliar después.)*
- El alumnado de otros centros entra con cuentas normales de Meca-Rey. *(Decisión mía:)* se da una cuenta de docente a cada responsable de centro y esa persona crea su grupo y su alumnado, como ya se hace hoy.

### Crear una competición (`/admin/competiciones`)
- Campo de la competición: **Nombre.**
- **Grupos:** se añaden grupos de cualquier docente. Al añadir un grupo se escribe el nombre del **centro** que se mostrará; por defecto, «IES Rey Don García».
- **Inscritos:** todo el alumnado activo de esos grupos. Se pueden desmarcar personas; no hay límite de inscritos.
- Al guardar se genera un **código de pantalla** de 6 caracteres (letras sin ambigüedad, sin O/0 ni I/1) y el enlace `/pantalla/<código>`.

### Rondas
- Una competición tiene **una o varias rondas**, en orden («Ronda 1», «Ronda 2», «Final»…). Administración las añade cuando quiere, también con la competición ya empezada. Al crear la competición se crea la ronda 1.
- Cada ronda tiene:
  - **Nombre:** «Ronda N» por defecto, editable (por ejemplo «Semifinal» o «Final»).
  - **Duración:** 1, 2, 3 o 5 minutos; 3 por defecto.
  - **Texto:** una lección de serie o un texto propio marcado «para exámenes», el mismo selector que en «Nuevo examen». Cada ronda puede tener un texto distinto.
  - **Permitir borrar:** desmarcado por defecto.
  - **Participantes:** de 2 a 50, elegidos entre los inscritos. Con más de 50 no deja guardar y lo explica, y propone repartirlos en varias rondas.
- Para elegir los participantes de una ronda hay atajos:
  - **«Todos los inscritos»** (si son 50 o menos).
  - **«Los N primeros de la ronda…»**, eligiendo la ronda y N. Sirve para eliminatorias y finales.
  - **«Los que no han corrido todavía»**, para repartir a mucha gente en varias tandas.
  - Marcar o desmarcar a mano.
- Las rondas se corren de una en una: solo puede haber una en curso. Cada ronda tiene su propia clasificación.
- **Resultado de la competición.** Administración elige cómo se decide, y puede cambiarlo hasta que termina la última ronda:
  - **«La última ronda decide»** (por defecto): la clasificación final es la de la última ronda, para eliminatorias con final.
  - **«La mejor marca de cada estudiante»**: para tandas o para dar varias oportunidades. Quien corre varias rondas se queda con sus mejores PPM netas.

### Estados de una ronda
`preparada` → `cuenta atrás` → `en carrera` → `terminada`.
- Mientras está `preparada`, Administración puede editarla.
- **«Dar la salida»:** el servidor guarda `starts_at = ahora + 10 s` y `ends_at = starts_at + duración`.
  - A partir de ahí el estado se deduce de la hora del servidor; no hace falta guardarlo.
  - No hay pausa. Hay un botón «Anular salida» que solo funciona antes de `starts_at`.
- **«Repetir ronda»** (solo en `terminada`): añade una ronda nueva con los mismos datos y participantes. La anterior se conserva.

### Sincronizar la salida
- Toda petición de estado devuelve `server_now`. Cada cliente calcula su desfase con el reloj del servidor (`server_now − hora local`, corrigiendo la mitad del tiempo de ida y vuelta) y pinta la cuenta atrás con la hora del servidor.
- El estado se consulta cada 1 s mientras falten menos de 60 s para la salida, y cada 5 s el resto del tiempo.
- La cuenta atrás es grande, «10 … 3, 2, 1, ¡YA!», y aparece igual en la pantalla pública y en los puestos.
- En los puestos, la zona de escritura no acepta teclas hasta `starts_at`, medido con la hora del servidor.

### Lo que ve el alumnado
- Si figura como participante en la próxima ronda (`preparada` o en cuenta atrás), su inicio muestra una tarjeta: «Competición: <nombre> · Entrar».
- **Sala de espera** (`/alumno/competicion/:id`): normas (un intento, sin copiar ni pegar, se registran las salidas de la ventana), «Esperando la salida…» y, cuando empieza, la cuenta atrás.
- **Carrera:**
  - Usa la misma pantalla de escritura que el examen, con el reloj «Quedan m:ss» y sus marcadores.
  - El texto se repite cuantas veces haga falta, así que nadie lo termina antes de tiempo.
  - Al llegar a `ends_at` se entrega sola. No hay botón «Entregar», para que nadie pierda tiempo por error.
- **Si se cierra o se recarga la página:** vuelve a la carrera con lo que ya llevaba (el registro guardado), pero el tiempo no se detiene.
- **Si llega tarde:** puede entrar mientras dure la carrera. Su tiempo cuenta desde `starts_at`, así que sale perdiendo.
- **Al acabar:** su puesto, sus PPM netas, PPM, errores y precisión, y «Volver al inicio».

### Pantalla del público (`/pantalla/<código>`)
- Se abre sin iniciar sesión, a pantalla completa (hay botón «Pantalla completa»), y está pensada para un proyector de 16:9.
- La pantalla sigue a la competición: un mismo código y un mismo enlace para todas las rondas. Muestra siempre la ronda en curso o, si no hay ninguna, la última preparada.
- **Antes de la salida:** nombre de la competición y de la ronda (por ejemplo «Ronda 2 de 3» o «Final»), número de participantes, centros, y «Esperando la salida».
- **Cuenta atrás:** cifras gigantes en el centro.
- **Carrera:**
  - Cabecera con el nombre y «Quedan m:ss».
  - **Carriles con coches de fórmula uno**: cada coche usa el avatar de su participante (color, casco, mejoras) con la fase forzada a fórmula uno, aunque su nivel sea menor.
  - **Hasta 12 participantes:** cada uno tiene su carril.
  - **Más de 12:** carriles para los 10 primeros y, debajo, una lista compacta en columnas con el resto («11. Nombre I. · Centro · 154»).
  - El coche avanza en horizontal según sus PPM netas. El 100 % de la pista es el máximo entre las PPM netas del primero y 100, para que no salgan disparados al principio.
  - En cada carril: puesto, nombre corto (nombre e inicial del apellido, como en el ranking), centro y PPM netas.
  - Los cambios de posición se animan de forma suave (0,6 s), así que los adelantamientos se ven.
  - Quien no se ha conectado aparece en gris, «sin conectar», y al final.
- **Al acabar una ronda:**
  - Podio de la ronda con los 3 primeros: coche grande, nombre, centro y PPM netas.
  - Debajo, la clasificación de la ronda.
  - La pantalla se queda así hasta que Administración prepara la siguiente ronda; entonces pasa sola a «Esperando la salida».
- **Al cerrar la competición** (botón de Administración «Terminar competición»): podio y clasificación final, según el criterio elegido.
- Muestra solo nombre corto, centro, avatar y cifras de la carrera. Nada de usuario, apellidos completos, grupo, notas ni salidas de la ventana.

### Lo que ve Administración durante y después
- `/admin/competiciones/:id`: botones «Dar la salida» y «Anular salida», enlace a la pantalla con su código, y una tabla en directo.
  - La tabla tiene puesto, nombre completo, centro, grupo, PPM netas, PPM, errores, precisión, salidas de la ventana y estado (sin conectar / esperando / escribiendo / entregado).
- **Descargar clasificación** en CSV, de cada ronda y la final, con las mismas columnas, y un botón para **imprimir** el podio y la clasificación.
- **Descalificar** a una persona, con motivo: queda fuera de la clasificación y de la pantalla. Por ejemplo, si se ve que copia.

## Puntuación
- **PPM netas** con la fórmula que ya existe (`netPpm`): `(pulsaciones − 5 × errores) × 60 000 / tiempo`, con mínimo 0.
- **Durante la carrera:** el tiempo es el que ha pasado desde `starts_at`.
- **Al final:** es la duración completa, también para quien entró tarde.
- **Desempates:** primero más precisión, luego menos errores y, si siguen empatados, comparten puesto.
- No se aplica la precisión mínima del grupo: es una competición, no una práctica. *(Decisión mía.)*

## Datos y servidor

Se sigue el patrón de los exámenes.

**Tablas nuevas**
- `competitions`: id, name, screen_code (único), scoring (`last_round` o `best`), finished_at, created_by, created_at.
- `competition_groups`: competition_id, group_id, centre_label.
- `competition_members`: competition_id, student_id (los inscritos).
- `competition_rounds`: id, competition_id, position, name, duration_s, source (`lesson` o `custom`), lesson, exercise, text_id, text (el texto ya repetido, guardado al crear), allow_backspace, starts_at, ends_at.
- `competition_entries`: round_id, student_id, joined_at, key_log, keystrokes, errors, duration_ms, net_ppm, ppm, accuracy, left_window, submitted_at, disqualified_reason. Clave (round_id, student_id). Una fila por participante de la ronda, creada al guardar la ronda.

**Seguridad (RLS)**
- Administración lo ve y lo edita todo.
- Cada estudiante solo puede leer las rondas en las que participa y sus propias entradas.
- Nadie escribe resultados directamente: solo lo hacen las funciones de servidor.

**Funciones de servidor**
- `competition-start`: Administración da o anula la salida de una ronda. Rechaza la salida si ya hay otra ronda en curso.
- `competition-save`: el estudiante envía su registro de pulsaciones **cada 2 s**, con el ritmo de los exámenes pero más frecuente.
  - El servidor reaplica el registro con el mismo motor que `exam-submit` (`measureExam`).
  - Descarta lo que pase de `ends_at` según su reloj, con el mismo margen de latencia.
  - Guarda las cifras y entrega sola al pasar `ends_at`.
- **Consulta pública** `competition_board(code)` (`security definer`, permitida a anónimos):
  - devuelve `server_now`, la ronda que toca (nombre, número, estado y horas), el nombre de la competición y, por participante, nombre corto, centro, avatar, PPM netas, precisión, conectado o no, y entregado o no;
  - y, si la competición ha terminado, la clasificación final;
  - sin ids de usuario;
  - la pantalla la pide cada 2 s durante la carrera.

**Capa gratuita**
- No se usa el tiempo real de Supabase para la carrera: el progreso pasa por el servidor cada 2 s y las pantallas consultan cada 2 s.
- 50 participantes × 3 min ≈ 4 500 llamadas a funciones por carrera, y unas pocas consultas por segundo y pantalla. Eso queda muy por debajo de los límites gratuitos.

## Pruebas que importan
- La cuenta atrás y el bloqueo de teclas usan la hora del servidor aunque el reloj local esté desfasado ±5 min.
- El servidor rechaza pulsaciones posteriores a `ends_at`.
- Unas PPM inventadas en el cliente no cambian el resultado.
- La consulta pública no devuelve usuario, apellidos, grupo ni ids, y responde «no existe» con un código erróneo.
- Un estudiante no puede ver la entrada de otro ni una competición en la que no participa.
- Clasificación con empates.
- Varias rondas: «Los N primeros de la ronda…», «Los que no han corrido todavía», clasificación final con «La última ronda decide» y con «La mejor marca», y la pantalla pasando de una ronda a la siguiente.
- No deja dar la salida a una ronda si hay otra en curso.
- Entrar tarde.
- Recargar a mitad de carrera.
- Descalificar.
- No se puede guardar con más de 50 participantes ni con menos de 2.
- La competición no crea XP, trofeos, prácticas ni notas.
- Prueba de punta a punta: Administración da la salida, dos estudiantes escriben y la pantalla pública muestra la cuenta atrás, los coches y el podio.

## Lo que queda a criterio de quien lo construya
- Diseño exacto de la pista: colores, línea de meta, cuadros, banderas.
- Cuántas veces se repite el texto; que sobre de largo para 5 minutos a 300 PPM.
- El orden en que se cargan las pantallas y su tono visual, dentro de los temas Claro, Oscuro y Neón que ya existen.
