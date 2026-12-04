# Abrir bloques al grupo — diseño corto

**Fecha:** 2026-12-04 · **Tamaño:** cambio pequeño · **Aprobado por el usuario:** sí («Sí, adelante»)

## Intención

El profesor quiere adelantar a toda la clase a un bloque de lecciones (por ejemplo, abrir «2 · Fila guía
completa») aunque los alumnos no hayan superado el anterior, sin tener que hacerlo alumno por alumno.
Hoy solo existe «Abrir lecciones» por alumno (`lesson_unlocks`, «abrir hasta la lección N»).

## Objetivos

- Botón **«Abrir bloques al grupo»** en el panel del grupo, encima de la tabla de alumnos.
- Diálogo «Abrir bloques al grupo <código>»: «Ahora el grupo tiene abierto hasta: N · título» y un
  desplegable «Abrir hasta el bloque» con **solo los bloques posteriores** al abierto; botones «Cancelar» y «Abrir».
  Si ya están abiertos los 20, lo dice y no hay desplegable.
- Lo abierto se guarda **en el grupo**: vale para los alumnos actuales y para los que se den de alta después.
- Cada alumno tiene abierto `max(desbloqueo del grupo, desbloqueo propio)`. Superar una lección sigue
  abriendo la siguiente.
- La columna «Lección» del panel y las pantallas del alumno (inicio y práctica) usan ese máximo.

## No objetivos

- Cerrar lecciones (el usuario dijo que no hace falta). La interfaz no permite bajar; la base de datos tampoco
  lo impide (lo bajaría solo una llamada directa, y no borra progreso).
- Abrir un bloque suelto dejando cerrados los anteriores (opción B, descartada).
- Cambios en textos propios: ya existen («Mis textos», casillas «Para practicar» / «Para exámenes»).

## Enfoques

1. **Tabla nueva `group_unlocks (group_id, up_to)` y máximo en el cliente** — elegido: cubre a los alumnos
   que se den de alta después y no duplica filas.
2. Escribir `lesson_unlocks` para cada alumno del grupo — descartado: los alumnos nuevos no lo recibirían y
   pisaría desbloqueos personales mayores.
3. Columna en `groups` — descartado: `groups` tiene un disparador de guarda para el profesor y mezclaría
   permisos.

## Permisos

- Leer: administrador, profesor del grupo y alumnos del grupo.
- Crear o cambiar: administrador y profesor del grupo. `unlocked_by` y `updated_at` los pone un disparador
  (reutiliza `set_unlocked_by`).

## Queda al constructor

Nombres de funciones y estilos, siguiendo los patrones de `lesson_unlocks` / `UnlockDialog`.
