# Nombres sin apellidos, trofeos de PPM netas y coche naranja — diseño corto

**Fecha:** 2026-12-04 · **Tamaño:** cambio pequeño · **Aprobado por el usuario:** sí (respuestas a las dudas)

## Protección de datos al dar de alta alumnos
- El campo pasa de «Nombre y apellidos» a «Nombre». Mensaje fijo: solo el nombre, sin apellidos; si hay dos con el
  mismo nombre en el grupo, la inicial del apellido («Lucía G.»).
- Aviso (no bloquea) si escriben más de una palabra que no sea una inicial: puede ser un nombre compuesto.
- Aviso si ya hay en el grupo un alumno con ese mismo nombre (decisión del constructor).
- Usuario sugerido para «Lucía G.»: `luciag` (antes salía `lg1`).
- Los ya dados de alta: botón «Cambiar nombre» (profesor para sus alumnos; administrador para todos). El usuario de
  entrada no cambia. Función `rename_account(pid, new_name)` en la base de datos con los mismos permisos que «Dar de
  baja». El alta de profesores no cambia.

## Trofeos de PPM netas
- 75, 100, 125 y 150 PPM netas (33 → 37 trofeos). Solo prácticas que llegan a la precisión mínima.
- Nombres (constructor): «Limpio 75», «Limpio 100», «Limpio 125», «Limpio 150».

## Coche naranja
- «Coche amarillo» pasa a «Coche naranja» (#F76707, distinto del dorado #E8B10C y del casco naranja). Se mantiene el
  identificador guardado, así quien lo tenga puesto pasa a verlo naranja sin migrar datos.

## Enfoques
1. Función en la base de datos para renombrar — elegido: una sola sentencia con permisos comprobados, sin otra
   función Edge.
2. Nueva función Edge `rename-user` — descartado: más código y despliegue para lo mismo.
