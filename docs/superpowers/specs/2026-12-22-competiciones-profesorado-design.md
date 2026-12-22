# Competiciones del profesorado — diseño breve

**Fecha:** 2026-12-22 · **Base:** diseño `2026-12-11-competicion` (competiciones de Administración)

## Intención
Que cada docente pueda montar una carrera de mecanografía con el alumnado de **sus** grupos cuando le venga bien,
sin depender de Administración.

## Qué se acordó
- El profesorado tiene «Competiciones» en su zona, con la misma página que Administración: grupos, inscritos,
  rondas, dar la salida y anularla, repetir, descalificar, CSV, terminar y pantalla pública.
- Solo puede añadir **sus grupos** (los que tiene a su cargo). El servidor rechaza cualquier otro, aunque se fuerce.
- Cada docente ve **solo sus competiciones**. No ve las de Administración ni las de otras personas, aunque incluyan
  a sus grupos (respuesta de la persona usuaria: «basta con que vea solo las suyas»).
- Administración sigue viendo y gestionando todas; en su lista aparece quién creó cada una. Sigue montando
  competiciones entre centros como hasta ahora.
- En las competiciones de un docente desaparece el campo «Centro»: en la pantalla, bajo cada nombre, sale el grupo.
- Para el alumnado no cambia nada.

## No objetivos
- Competiciones mixtas entre docentes, o docentes que ven las de Administración.
- Cambios en la carrera, la puntuación o la pantalla más allá de la etiqueta de grupo.

## Enfoque (decisión de quien construye)
**Mismas tablas y páginas, con permisos por propietario.** Alternativas descartadas: duplicar páginas para el
profesorado (doble mantenimiento) o hacerlo todo por funciones del servidor (mucho más código para lo mismo que ya
resuelven los permisos de la base de datos, igual que en exámenes).

- **Base de datos (migración nueva):** reglas para el papel docente: competiciones con `created_by` propio; grupos
  solo si son suyos (`teaches_group`); inscritos solo de los grupos de esa competición; rondas y participantes solo
  de sus competiciones. Las reglas de Administración no cambian.
- **Función `competition-start`:** admite también a quien creó la competición si es docente.
- **Etiqueta de grupo:** en competiciones de docente, `centre_label` se guarda con el nombre del grupo, así la
  pantalla y las tablas lo muestran sin tocar la pantalla pública.
- **Web:** rutas `/profesor/competiciones` y `/profesor/competiciones/:id` con las páginas actuales (enlaces según
  el papel), enlace «Competiciones» en la zona del profesorado junto a «Mis textos», y nombre de quien la creó en la
  lista de Administración.

## Comprobación
pgTAP de permisos (docente: crea, solo sus grupos, solo su alumnado, no ve las ajenas), integración de la salida
por docente, unitarias de las páginas en modo docente y la suite completa.
