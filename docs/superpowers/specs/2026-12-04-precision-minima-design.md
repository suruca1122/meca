# Precisión mínima, PPM netas y avisos de prácticas anómalas — diseño

**Fecha:** 2026-12-04 · **Tamaño:** cambio mediano · **Aprobado por el usuario:** sí («Sí a las dos, adelante con tu propuesta» + PPM netas y avisos)

## Intención

Un alumno aporreó el teclado: 743 PPM fallando casi todo, y consiguió trofeos sin mérito. Las prácticas sin
precisión no deben contar, el alumno debe entender por qué y el profesor debe ver todas las prácticas y enterarse
de las anómalas.

## Decidido con el usuario

- **Precisión mínima por grupo**, 90 % por defecto, la cambia el profesor en «Ajustes del grupo». El mismo valor
  sirve para superar un ejercicio de lección y para que la práctica cuente.
- Una práctica por debajo del mínimo **se guarda** pero **no cuenta** para: PPM (mejor marca, carrera, ranking),
  trofeos, XP, racha, objetivos (también los de minutos), lecciones superadas ni estadísticas del panel del profesor.
- Al acabar, mensaje al alumno que lo explica.
- **PPM netas** como medida que combina rapidez y precisión, sin quitar las demás.
- El profesor ve **todas** las prácticas y un **aviso en rojo** si una práctica tiene velocidad y falta de precisión
  anómalas.
- Los exámenes no cambian (su nota ya descuenta errores). Los minijuegos no cambian.

## Decisiones del constructor (revisables)

- Margen de la precisión mínima: **80 %–98 %**, de 1 en 1. En «Ajustes del grupo», aviso: «Subir el mínimo puede
  quitar trofeos y récords ya conseguidos». Como todo se recalcula, el cambio afecta también a las prácticas pasadas.
- **PPM netas = (pulsaciones − 5 × errores) / minutos**, nunca menos de 0 (cada error resta una palabra de 5
  pulsaciones, como el «net WPM» habitual). Se muestran en directo, en el resultado, en las últimas prácticas del
  alumno y en el historial y la ficha del profesor.
- **Práctica anómala:** 250 PPM o más con menos del 70 % de precisión, o 600 PPM o más con cualquier precisión.
  Avisos en rojo: en el historial de la ficha del alumno (fila marcada «Revisar»), un recuadro en la ficha
  («N prácticas anómalas en esta evaluación…»), una etiqueta «Revisar prácticas» en la tabla del grupo y un aviso
  en rojo en «En clase ahora» mientras escribe así (tras 50 pulsaciones).
- Mensaje al acabar por debajo del mínimo: «Esta práctica no cuenta: no suma PPM, trofeos ni XP[ y no supera el
  ejercicio]. Tu precisión ha sido del 34 % y necesitas al menos un 90 %. Escribe con calma: la velocidad llega sola.»
- En «Tus últimas prácticas» del alumno, las que no cuentan llevan «No cuenta».

## Enfoques

1. **Filtrar en el cálculo** (una función `counts(r, min)` usada por motivación, lecciones y estadísticas; la base
   de datos filtra el ranking con el ajuste del grupo) — elegido: se aplica también al pasado y no borra nada.
2. Rechazar o borrar las prácticas al guardarlas — descartado: el profesor dejaría de verlas.
3. Guardar una marca «cuenta» en cada práctica — descartado: cambiar el mínimo no actualizaría las antiguas.

## Datos

- `group_settings.min_accuracy int not null default 90 check (between 80 and 98)`.
- `group_board` cuenta solo prácticas con `accuracy >= min_accuracy / 100.0`.
