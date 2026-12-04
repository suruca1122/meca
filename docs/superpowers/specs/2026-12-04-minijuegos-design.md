# Minijuegos (Plan 6) — diseño

**Fecha:** 2026-12-04 · **Tamaño:** proyecto · **Spec general:** `2026-12-03-meca-rey-design.md`, apartado 6 («Minijuegos»).

## Intención

Que los alumnos quieran practicar también jugando, en clase (últimos minutos) y en casa. Los juegos usan
solo las teclas que el alumno ya tiene abiertas. Dan algo de XP y trofeos, pero **no cuentan para la nota ni
para la carrera**, y no deben sustituir a la práctica.

## Juegos (decididos por el usuario)

El usuario cambió la lista del diseño general: quita «Contrarreloj» y añade tres. Quedan cinco:

1. **Lluvia de palabras.** Caen palabras cada vez más rápido; 3 vidas, cada palabra que toca el suelo quita
   una. Puntos: letras acertadas de las palabras completadas.
2. **Defiende la base.** Oleadas de invasores, cada uno con una palabra; la base tiene 3 escudos. Puntos: 10 por
   invasor derribado + 50 por oleada superada. Se guarda también la oleada alcanzada.
3. **Duelo contra el fantasma.** Una frase hecha con palabras que el alumno sabe escribir. Un coche fantasma
   avanza a la velocidad del récord del alumno en este juego (si no hay récord, a su mejor PPM de práctica; si
   tampoco, a 60 PPM). Puntos: PPM netas (pulsaciones correctas por minuto). Gana si llega antes que el fantasma.
4. **La oficina.** Llegan a la bandeja documentos cortos de oficina («Factura nº 245», «Pedido de 30 sillas»,
   «Recibí 150 €»…) cada vez más deprisa; si se amontonan 5 sin escribir, se acaba. Puntos: letras acertadas.
   **Solo se abre con la lección 8 (números) abierta**; los documentos con @ € % / solo con la 9.
5. **Letra a letra.** Sale una letra suelta en grande y hay que pulsarla; cada vez hay menos tiempo. 3 fallos
   (tecla equivocada o tiempo agotado) y se acaba. Puntos: letras acertadas. Pensado para quien empieza.

Mientras juega, la zona de juego tiene el foco del teclado; «Esc» pausa. Al acabar: puntuación, récord, XP
ganada y botones «Jugar otra vez» y «Volver a los juegos».

## Lo que ve el alumno

- Menú «Juegos» → `/alumno/juegos`: cinco tarjetas con nombre, explicación de una línea, récord personal y,
  si el grupo no tiene «Sin comparación», el **top 5 del grupo** de la evaluación actual (nombre corto como en
  el ranking, «(tú)» en la suya). «La oficina» aparece cerrada con «Se abre con la lección 8» si no la tiene.
- Al batir un récord o ganar un trofeo, la celebración de siempre.

## Palabras

Lista de palabras en español (frecuentes y de oficina) en el código; cada juego usa las que solo tienen
caracteres de las lecciones abiertas (`effectiveUnlock`, incluido lo abierto al grupo). Si salen menos de 20,
se completa con grupos de 2–4 letras abiertas. Mayúsculas y tildes solo si su lección está abierta.

## Recompensas

- XP por partida: 5 por minuto jugado (máx. 25) + 20 si bate su récord en ese juego (no en la primera partida).
- **Máximo 100 XP al día** con juegos (día de Madrid).
- Trofeos nuevos (quedan 33): «Los cinco juegos» (haber jugado a los cinco), «Diluvio» (300 puntos en Lluvia de palabras),
  «Invencible» (llegar a la oleada 5 en Defiende la base).

## Lo que ve el profesor

- «En clase ahora»: estado «Minijuego» con el nombre del juego.
- Ficha del alumno, sección «Motivación»: partidas jugadas y tiempo jugando en la evaluación.
- No hay ajustes nuevos: el top usa el ajuste de comparación del grupo que ya existe.

## Enfoques

1. **Tabla `game_results` + función `game_board` + XP y trofeos calculados en el cliente** — elegido: sigue el
   patrón del Plan 5 (todo se recalcula a partir de lo guardado).
2. Guardar las partidas en `practice_results` — descartado: mezclaría juegos con PPM, carrera y nota.
3. Guardar solo el récord por juego — descartado: sin historial no se calcula la XP diaria ni el tiempo.

## Datos y permisos

- `game_results (id, student_id → profiles, group_id → groups, game text check in los 5, score int ≥ 0,
  level int (oleada; 0 si no aplica), duration_s int 5..1800, accuracy numeric 0..1, created_at)`.
- Límites por juego para rechazar puntuaciones imposibles (como máximo ~1500 pulsaciones por minuto de
  duración; en el fantasma, score ≤ 1500).
- Insertar: el propio alumno, en un grupo en el que está matriculado (`student_id = auth.uid()`). Leer: el
  propio alumno, el profesor del grupo y el administrador. Nadie actualiza; borra solo el administrador.
- `game_board(gid, since)` (security definer): para cada juego, el top 5 de mejores puntuaciones del grupo
  desde `since`, con nombre corto; a los alumnos solo si la comparación del grupo no es «none» (su propia fila
  siempre); al profesor y al administrador siempre.

## No objetivos

- Contrarreloj. Juegos multijugador en directo. Sonidos propios de los juegos (solo los aplausos de siempre).
- Que los juegos cuenten para nota, carrera, «tiempo practicado» o el estado del panel («Al día», etc.).

## Queda al constructor

Aspecto de cada juego (en la línea de pilotos y carreras), velocidades exactas y curva de dificultad, la lista
de palabras y documentos, nombres de funciones y estilos.
