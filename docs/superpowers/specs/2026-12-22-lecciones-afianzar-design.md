# Lecciones: afianzar antes de avanzar — diseño

## Por qué

El alumnado pasa de lección demasiado deprisa, sin haber afianzado la destreza. Hoy una lección de teclado (1–9) tiene
4 ejercicios de 70–100 caracteres y las de texto (10–20) tienen 3. Para superarla basta con hacer cada ejercicio una
vez con la precisión mínima del grupo; no se pide velocidad.

## Qué se decidió (docente)

- 8 ejercicios en todas las lecciones (1–9 y 10–20).
- Lo ya superado se respeta.
- Velocidad mínima para superar, que marca el profesorado; por defecto, la del 5 (aprobado).
- Enhorabuena al superar una lección.
- Consejos cuando una lección se resiste.

## Diseño

### 1. Ejercicios
- Se añaden al final de cada lección hasta llegar a 8 (36 nuevos en 1–9, 55 en 10–20). Los existentes no cambian, para
  que el historial, los exámenes y las competiciones sigan apuntando al mismo texto.
- Mismas reglas que hoy: solo las teclas enseñadas hasta la lección, 60–250 caracteres en 1–9 y 150–1100 en 10–20.
  Los nuevos suben de dificultad dentro de la lección (los últimos, más largos y variados).

### 2. Velocidad mínima
- Nuevo ajuste del grupo, en «Ajustes del grupo», junto a la precisión mínima: **Velocidad mínima para superar
  ejercicios**. Tres opciones: «La del 5 de la evaluación» (por defecto), un número fijo de PPM, o «Sin mínimo».
- Se mide en PPM (pulsaciones por minuto), la misma unidad que la tabla de la nota.
- Con «La del 5», cada práctica se compara con el 5 de la evaluación en la que se hizo. Así, lo superado en la 1ª no
  se pierde cuando en la 2ª sube el 5.
- Solo afecta a superar ejercicios de lección. Una práctica más lenta que el mínimo sigue contando para la
  XP, la racha, los trofeos y las estadísticas.
- Antes de empezar se ve lo que hace falta («Para superarlo: 90 % de precisión y 80 PPM»). Al acabar, si no se supera,
  se dice por qué (precisión, velocidad o las dos).
- Un número fijo, como la precisión, se aplica también a lo ya hecho (se recalcula), salvo lo respetado (punto 3).

### 3. Respetar lo superado
- Una lección superada con las reglas de antes (todos sus ejercicios originales con la precisión mínima, antes del
  día del cambio) sigue superada, aunque no tenga los ejercicios nuevos ni la velocidad.
- Los ejercicios hechos antes del cambio se cuentan sin exigir velocidad. Quien iba a medias en una lección solo tiene
  que hacer los que le faltan (ahora hasta 8), y estos sí con velocidad.
- Fecha del cambio: el día en que se publique (constante en el código, se fija al publicar).

### 4. Enhorabuena
- Al superar una lección: pantalla de enhorabuena con el nombre de la lección, la mejor PPM y la precisión de esa
  lección, lo que enseña la siguiente y un botón para empezarla.
- El profesorado ya recibe el aviso en «En clase ahora»; no cambia.

### 5. Consejos cuando se resiste
- Una lección «se resiste» cuando hay 5 intentos o más en ella sin superarla.
- Tras cada intento fallido se dice el motivo y un consejo corto según el motivo:
  precisión baja → ir más despacio, mirar la pantalla y no el teclado, volver a la fila guía;
  velocidad baja → repetir el ejercicio entero, ritmo constante, leer por palabras.
- Si se resiste, además: recuadro «Consejos para esta lección» en el resultado y en el mapa de lecciones, con
  consejos propios de la lección (posición de los dedos en 1–2, fila superior e inferior en 3–4, Mayús con la mano
  contraria en 5, tecla de tilde en 6, números en 8…), sus teclas más falladas en esa lección y un enlace al
  ejercicio de refuerzo con ellas.

## Repercusión
- Base de datos: una columna nueva en los ajustes del grupo. Nada más.
- No cambian: historial, notas, exámenes, competiciones, minijuegos (se siguen abriendo por lección).
- Trofeos y objetivos de lecciones: se mantienen para lo superado; los nuevos se consiguen con las reglas nuevas.
- Guía de instalación: se actualiza la sección de precisión mínima.

## Lo que queda a quien lo construye
- Redacción de los 91 textos nuevos.
- El aspecto exacto de la enhorabuena y del recuadro de consejos, siguiendo el estilo actual.
