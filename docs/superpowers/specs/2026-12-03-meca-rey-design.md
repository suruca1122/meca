# Meca-Rey: diseño del programa de mecanografía

**IES Rey Don García · Departamento de Administración**
Fecha: 3 de diciembre de 2026 · Estado: borrador para aprobación
Bocetos: `bocetos/Meca-Rey-bocetos.pdf` y https://claude.ai/artifact/LiNaYQsxxK8cMqjGFGm5f3

Las decisiones marcadas con **[propuesta]** las ha tomado quien redacta y la persona responsable del proyecto puede cambiarlas. El resto lo ha decidido ella en la conversación.

---

## 1. Para qué sirve

Meca-Rey es una aplicación web para enseñar mecanografía a alumnos de FP Básica, Grado Medio y Grado Superior del departamento. Tiene dos objetivos:

1. **Motivar a los alumnos para que practiquen**, en el aula y en casa. Para eso hay un avatar, minijuegos, una "carrera" hacia el objetivo de la evaluación, trofeos y celebraciones cuando consiguen algo.
2. **Dar al profesor una evaluación fiable y un seguimiento completo** de cada alumno. La nota oficial del instituto sale solo de exámenes que el profesor marca como tales y se calcula con reglas que configura él.

### Qué se considera un éxito
- Los alumnos practican por su cuenta, no solo cuando se les obliga.
- El profesor saca la nota de mecanografía de cada evaluación directamente del programa y la exporta a Excel.
- El profesor detecta pronto a quien no practica o se ha estancado.
- Varios profesores lo usan a la vez sin ver los grupos de los demás. El administrador lo ve y lo gestiona todo.

### Qué no es (objetivos descartados)
- No es un curso con vídeos ni teoría: es práctica guiada.
- No sustituye a la plataforma de notas del centro: Meca-Rey exporta las notas y alguien las pasa.
- No es para teclados de móvil o tablet. Se practica con un teclado físico de distribución española (España). El panel del profesor sí debe poder consultarse desde el móvil.

### Lo que lo convertiría en un fracaso aunque funcione
- Que los alumnos más lentos se sientan humillados. Por eso el ranking de velocidad es opcional y, por defecto, solo se muestra el ranking de mejora.
- Que la nota del examen se pueda manipular desde el navegador del alumno.
- Que se pierdan datos de alumnos, o que salgan del centro más datos personales de los necesarios.
- Que su mantenimiento cueste dinero o exija a alguien con conocimientos de informática.

---

## 2. Usuarios y permisos

Hay tres papeles. Nadie se registra por su cuenta: todas las cuentas las crea alguien con un papel superior.

| | Administrador | Profesor | Alumno |
|---|---|---|---|
| Quién crea la cuenta | Se crea al instalar el programa | El administrador | El profesor de su grupo (o el administrador) |
| Cómo entra | Usuario y clave | Usuario y clave que le da el administrador | Usuario y clave que le da el profesor |
| Ve | Todo el centro | Solo sus grupos y sus alumnos | Solo lo suyo y lo que permita su profesor (ranking, compañeros en la carrera) |
| Puede cambiar | Todo lo que puede cambiar un profesor, en cualquier grupo, y además lo indicado en el apartado 2.1 | Todo lo de sus grupos (apartado 2.2) | Su avatar, su tema visual y su clave **[propuesta]** |

### 2.1 Administrador
- Da de alta, edita y da de baja a profesores. Les asigna la clave y puede restablecerla.
- Puede entrar en el panel de cualquier profesor y ver exactamente lo mismo que él.
- Puede hacer en cualquier grupo todo lo que hace un profesor: dar de alta alumnos, cambiar claves, crear y reabrir exámenes, cambiar la configuración de la nota, poner objetivos…
- **Puede asumir un grupo** (gestionarlo él mismo) o **cambiar el profesor de un grupo**, por ejemplo cuando llega un sustituto. El grupo pasa entero, con alumnos, notas, exámenes e historial. El profesor anterior deja de verlo hasta que el administrador se lo devuelva.
- Crea el curso escolar nuevo y archiva el anterior (apartado 9).
- **Fija los valores por defecto de la nota de todo el centro** para cada nivel y evaluación: pulsaciones mínimas y errores sin restar de cada nota, y la resta por error (apartado 5.1).
- **Es el único que puede borrar datos**, y siempre por orden suya y con confirmación. Nunca se borra nada automáticamente.
- Puede haber más de un administrador **[propuesta]**.

### 2.2 Profesor
- Puede tener varios grupos, y de niveles distintos (por ejemplo, uno de FP Básica y otro de Grado Medio).
- Crea sus grupos eligiendo el nivel entre los tres fijos: **FP Básica, Grado Medio, Grado Superior**.
- Da de alta a sus alumnos en el grupo y genera la clave de cada uno, que luego les entrega. Puede restablecerla.
- Configura la nota, los exámenes, los objetivos y premios, y el tipo de comparación entre alumnos de su grupo.
- Sube textos propios.
- Ve el seguimiento completo de sus alumnos y lo exporta.

### 2.3 Alumno
- Pertenece a **un solo grupo** en cada curso escolar.
- Practica, juega a los minijuegos, personaliza el avatar, consulta sus trofeos y hace los exámenes cuando están abiertos.

### 2.4 Registro de cambios
Queda registrado quién y cuándo **cambia una nota, reabre un examen, cambia la configuración de la nota, cambia el profesor de un grupo o borra datos**. El administrador puede consultar ese registro. Sirve para atender reclamaciones. **[propuesta]**

---

## 3. Estructura

```
Curso escolar (2026-27)
└── Grupo "Medio 1" (nombre: "1º GM Gestión Administrativa") — nivel: Grado Medio — profesora: Carmen Navarro — creado el 15/09/2026
    ├── Alumnos
    ├── Evaluaciones (1ª, 2ª, 3ª), cada una con:
    │   ├── fechas de inicio y fin
    │   ├── configuración de la nota (apartado 5)
    │   └── exámenes
    ├── Objetivos y premios
    └── Ajustes del grupo (comparación entre alumnos, etc.)
```

- **Puede haber varios grupos de cada nivel**, de uno o de varios profesores.
- **Cada grupo tiene un número** que se asigna solo al crearlo, por orden dentro de su nivel y curso: Básica 1, Básica 2, Medio 1, Medio 2, Superior 1… **[propuesta]**. El número no cambia aunque el grupo pase a otro profesor (sustituciones), y no se reutiliza dentro del curso aunque se borre un grupo.
- **Cada grupo está ligado a un profesor**, que lo crea. El administrador puede cambiarlo (apartado 2.1). El cambio de profesor queda en el registro de cambios con su fecha.
- **Cada grupo guarda y muestra su fecha de creación.** Número, nivel, nombre, profesor y fecha de creación aparecen juntos en el panel del profesor (menú "Mis grupos" y cabecera del grupo) y en el panel del administrador, que tiene además una tabla con todos los grupos del curso (ver boceto 6).
- El nombre del grupo es libre (por ejemplo "1º GM Gestión Administrativa") y sirve para reconocerlo; el número es lo que lo identifica sin confusión.
- **Las tres evaluaciones vienen creadas por defecto en cada grupo**, y el profesor solo pone las fechas. Se puede cambiar el número de evaluaciones **[propuesta]**.
- **Los niveles son fijos** y sirven para tres cosas: etiquetar el grupo, dar unos objetivos y una tabla de nota por defecto distintos para cada nivel, y filtrar en el panel del administrador.
- **Todos los niveles comparten la misma progresión de lecciones**, porque un alumno de Grado Superior puede no haber mecanografiado nunca. Lo que cambia entre niveles son los objetivos y la tabla de nota.

---

## 4. Práctica, lecciones y textos

### 4.1 Lecciones de serie
El programa trae una progresión de unas **20 lecciones** **[propuesta]**, que van añadiendo teclas poco a poco:

1. Fila guía (`a s d f` / `j k l ñ`)
2. Fila guía completa (con `g` y `h`)
3. Fila superior
4. Fila inferior
5. Mayúsculas (con las dos teclas de mayúsculas)
6. Tildes y diéresis
7. Signos de puntuación y `¿ ¡`
8. Números
9. Símbolos habituales en oficina (`@ € % / -`)
10. a 20. Textos reales de dificultad creciente: palabras, frases, correos, cartas comerciales, noticias y textos técnicos de administración.

Cada lección tiene varios ejercicios. Los textos están en español y tienen un tono profesional, adecuado a FP. Para pasar a la siguiente lección hay que superar un mínimo de precisión, por ejemplo el 90 % **[propuesta]**. El profesor puede desbloquear lecciones a un alumno.

### 4.2 Textos propios del profesor
El profesor puede pegar un texto, darle un título y usarlo como ejercicio de práctica, como texto de examen o para las dos cosas. Los textos propios solo los ven sus grupos. **[propuesta]**: puede compartirlos con los demás profesores del departamento.

### 4.3 La pantalla de escritura
Ver el boceto 2.
- El texto se colorea a medida que se escribe: verde si está bien, rojo si está mal, y la siguiente letra resaltada.
- Debajo hay un teclado español en pantalla, con un color para cada dedo, la siguiente tecla iluminada y una indicación del dedo que debe usarse.
- Arriba se ven en directo las PPM, la precisión, los errores (con los que aún no penalizan), el tiempo y la nota estimada.
- El teclado y la ayuda de dedos se pueden ocultar, y en los exámenes se ocultan siempre **[propuesta]**.

### 4.4 Medidas
- **PPM = pulsaciones por minuto.** Es la unidad de todo el programa: pantallas, tablas de nota, objetivos, trofeos y rankings.
  - Se cuenta cada carácter escrito, incluidos los espacios, como una pulsación. Una letra con tilde o una mayúscula cuenta como una sola pulsación, aunque se pulsen dos teclas, para que la medida no dependa de cuántas tildes tenga el texto. **[propuesta]**
  - Son pulsaciones brutas (todo lo escrito ÷ minutos). Los errores no se descuentan de las PPM porque ya penalizan en la nota. **[propuesta]**
- **Error:** cada carácter escrito que no coincide con el esperado.
- **Precisión:** caracteres correctos ÷ caracteres escritos.
- En práctica, el alumno puede corregir con la tecla de borrar. Los errores corregidos cuentan igual como errores. **[propuesta]**
- Las PPM se calculan sobre el tiempo realmente empleado: si el alumno termina el texto antes de que acabe el tiempo, el ejercicio acaba ahí. **[propuesta]**
- Por cada tecla se guarda cuántas veces se ha fallado. Con eso se dibuja el mapa de calor del profesor y se generan ejercicios de refuerzo con las teclas más falladas.

---

## 5. La nota

### 5.1 Configuración (por grupo y por evaluación)
El profesor fija, para cada evaluación de cada grupo:
- **Tabla de PPM mínimas para cada nota del 1 al 10.** Ejemplo (Grado Medio, 2ª evaluación): 1 → 60, 5 → 120, 10 → 200 PPM. Las tablas por defecto de cada nivel están más abajo.
- **Errores sin restar para cada nota del 1 al 10.** Cuanto más alta es la nota, menos errores se perdonan. Ejemplo: 1 → 12, 2 → 11, 3 → 10, 4 → 9, 5 → 8, 6 → 7, 7 → 6, 8 → 5, 9 → 4, 10 → 3.
- **Resta por cada error de más,** en puntos de nota. Ejemplo: 0,5.
- **Cómo se calcula la nota de la evaluación** cuando hay varios exámenes. Puede elegir entre: media, mejor nota, última nota o media ponderada (con el peso de cada examen).

**Dos niveles de configuración:**
1. **Valores por defecto del centro.** Los fija el **administrador** para cada nivel (FP Básica, Grado Medio, Grado Superior) y cada evaluación (1ª, 2ª, 3ª): las pulsaciones mínimas y los errores sin restar de cada nota del 1 al 10, y la resta por error **[propuesta]**. Ver el boceto 7: muestra las tres evaluaciones de un nivel a la vez, avisa si algo deja de ser progresivo y permite aplicar los valores a grupos ya existentes.
2. **Configuración del grupo.** Al crear un grupo, este recibe una **copia** de los valores por defecto de su nivel. El profesor puede cambiarlos y guardarlos, pero **los cambios solo afectan a su grupo**.

- Si el administrador cambia más tarde los valores por defecto, **los grupos ya creados no cambian**. Los nuevos valores se aplican a los grupos que se creen después. El administrador puede aplicarlos expresamente a los grupos que elija, y en ese caso se sustituye lo que tuvieran. **[propuesta]**
- El profesor tiene un botón para **volver a los valores del centro** en su grupo **[propuesta]**.

**Valores con los que viene el programa** (el administrador puede cambiarlos). **Todo es progresivo:** en cada evaluación, FP Básica pide menos pulsaciones que Grado Medio, y Grado Medio menos que Grado Superior. Dentro de cada nivel, la 1ª evaluación pide menos que la 2ª, y la 2ª menos que la 3ª.

Pulsaciones por minuto mínimas por defecto para cada nota:

| Nivel | Evaluación | 1 | 2 | 3 | 4 | **5** | 6 | 7 | 8 | 9 | **10** |
|---|---|---|---|---|---|---|---|---|---|---|---|
| FP Básica | 1ª | 30 | 40 | 45 | 50 | **60** | 70 | 75 | 85 | 90 | **100** |
| FP Básica | 2ª | 40 | 50 | 60 | 65 | **75** | 85 | 95 | 100 | 110 | **120** |
| FP Básica | 3ª | 50 | 60 | 70 | 80 | **90** | 100 | 110 | 120 | 130 | **140** |
| Grado Medio | 1ª | 40 | 50 | 60 | 70 | **80** | 90 | 100 | 110 | 120 | **130** |
| Grado Medio | 2ª | 60 | 75 | 90 | 105 | **120** | 135 | 150 | 170 | 185 | **200** |
| Grado Medio | 3ª | 80 | 95 | 110 | 125 | **140** | 155 | 170 | 190 | 205 | **220** |
| Grado Superior | 1ª | 60 | 70 | 85 | 100 | **110** | 120 | 135 | 145 | 160 | **170** |
| Grado Superior | 2ª | 80 | 100 | 115 | 130 | **150** | 170 | 185 | 205 | 220 | **240** |
| Grado Superior | 3ª | 100 | 120 | 140 | 160 | **180** | 200 | 220 | 240 | 260 | **280** |

Errores sin restar con los que viene el programa, iguales en todos los niveles y evaluaciones hasta que el administrador los cambie **[propuesta]**: 1 → 12, 2 → 11, 3 → 10, 4 → 9, 5 → 8, 6 → 7, 7 → 6, 8 → 5, 9 → 4, 10 → 3.

Las cifras concretas son una **[propuesta]**: las ha calculado quien redacta a partir de la regla de progresión, el administrador puede cambiarlas para todo el centro y cada profesor puede ajustarlas en su grupo. Al guardar, el programa avisa (sin impedirlo) si una tabla deja de ser progresiva: por ejemplo, si una nota pide menos pulsaciones que la anterior. **[propuesta]** También puede copiar la configuración de otra evaluación u otro grupo **[propuesta]**.

### 5.2 Cálculo de la nota de un ejercicio

```
si PPM < PPM_mín(1):   nota_ppm = 1
si PPM ≥ PPM_mín(10):  nota_ppm = 10
si no:                 n = la nota más alta con PPM_mín(n) ≤ PPM
                       nota_ppm = n + (PPM − PPM_mín(n)) / (PPM_mín(n+1) − PPM_mín(n))
permitidos = errores sin restar de la nota n alcanzada por pulsaciones
             (por debajo del escalón del 1: los del 1; desde el escalón del 10: los del 10)
exceso    = max(0, errores − permitidos)
nota      = max(1, nota_ppm − exceso × resta)
```

- **La nota nunca baja de 1 ni sube de 10.**
- Se guarda con dos decimales y se muestra con coma decimal (6,5).
- **Entre dos notas, la nota es proporcional a las PPM.** Ejemplo de la responsable: si 100 PPM es un 6 y 110 PPM es un 7, con 104 PPM la nota es 6,4.
- **Los errores que no restan dependen de la nota alcanzada por pulsaciones.** Cuando la nota cae entre dos escalones, se usan los errores de la nota inferior: con 6,4 se aplican los del 6. **[propuesta]**
- Ejemplo completo con las tablas anteriores y 0,5 de resta: 145 PPM y 9 errores → nota_ppm = 6 + 10/15 = 6,67; el 6 admite 7 errores, así que exceso = 2; nota = 6,67 − 1 = **5,67**.
- Ejemplo de la responsable: 104 PPM (6,4 por pulsaciones) y 9 errores, con un 6 que admite 7 → exceso = 2 → nota = 6,4 − 1 = **5,4**.
- La pantalla de configuración incluye un **simulador**: el profesor escribe unas PPM y unos errores y ve la nota resultante (boceto 5).

### 5.3 Qué cuenta para la nota del instituto
- **Solo los exámenes.** La práctica libre nunca cuenta.
- La nota de la evaluación se calcula a partir de los exámenes con el método elegido.
- Un alumno que no hace un examen aparece como **"No presentado"**. No cuenta en la media hasta que el profesor decida: reabrirle el examen o ponerle a mano un 1 **[propuesta]**.
- El profesor puede corregir una nota a mano, indicando el motivo. Queda en el registro de cambios.

### 5.4 Exámenes
- El profesor crea un examen eligiendo **el texto** (de serie o propio), **el tiempo máximo**, **cuándo está disponible** (fecha y franja horaria) y, si la nota es ponderada, **su peso**.
- El profesor decide en cada examen si se permite corregir con la tecla de borrar. Por defecto, **no** se permite. **[propuesta]**
- **Un solo intento por alumno.** Si algo falla (se va la luz, se cierra el navegador), el profesor puede reabrírselo a ese alumno.
- Al acabarse el tiempo, el examen se entrega solo con lo escrito hasta ese momento.
- En los exámenes se bloquea copiar y pegar y no hay teclado de ayuda. Si el alumno sale de la ventana, queda registrado y el profesor lo ve.
- **El reloj y la nota los controla el servidor, no el navegador del alumno**, para que no se puedan manipular (apartado 10).
- El profesor puede ver cada examen corregido: el texto escrito con los errores marcados.

---

## 6. Motivación

Todo esto funciona con la práctica libre y no influye en la nota oficial.

- **Avatar:** un piloto de carreras con casco y coche personalizables (colores, accesorios, pegatinas, estelas). Las piezas se desbloquean subiendo de nivel o ganando premios. Estilo juvenil, nada infantil.
- **Experiencia (XP) y nivel de piloto:** cada práctica da XP según el tiempo, la precisión y si mejora su marca personal. Así se premia también al que practica mucho aunque aún no llegue al objetivo.
- **La carrera:** una pista del 0 al 10 con banderas en el 5 (aprobado) y en el 10 (meta). El coche del alumno avanza según la **nota estimada de su mejor práctica** en la evaluación actual, calculada con la configuración de nota del profesor. Si el profesor lo permite, se ven los coches de los compañeros.
- **Trofeos automáticos:** por ejemplo, completar la fila guía, cinco días seguidos practicando, primera vez a 125 PPM, una lección sin errores o aprobar un examen. Unos 30 trofeos **[propuesta]**.
- **Objetivos del profesor:** el profesor crea objetivos para su grupo, con fecha límite y premio (una pieza de avatar, un trofeo o XP). Por ejemplo, "practicar 2 horas esta semana" o "llegar a 150 PPM antes del 1 de marzo".
- **Racha de días practicando.**
- **Celebraciones:** animación, confeti y un sonido de aplausos que se puede desactivar, al conseguir un trofeo, cumplir un objetivo o batir una marca.
- **Minijuegos**, que usan solo las teclas ya aprendidas:
  1. *Lluvia de palabras*: hay que escribir las palabras antes de que toquen el suelo.
  2. *Contrarreloj*: una frase, un minuto.
  3. *Defiende la base*: cada palabra acertada derriba a un invasor.
- **Comparación entre alumnos:** la decide el profesor para cada grupo, con estas opciones:
  - sin comparación;
  - ranking de PPM;
  - ranking de mejora semanal (opción por defecto).

  Además decide si los coches de los compañeros aparecen en la carrera.

---

## 7. Seguimiento del profesor

Ver el boceto 3.

**Vista del grupo:**
- Tarjetas de resumen: media del último examen, número de aprobados, PPM media y alumnos sin practicar en 7 días.
- Tabla de alumnos con: nota de examen, mejor PPM, porcentaje de errores, tiempo practicado, lección por la que va, última conexión y estado ("Al día", "Estancado", "No practica", "Falta examen").
  - "Estancado": sin mejorar su mejor PPM en 2 semanas **[propuesta]**.
  - "No practica": 7 días sin practicar **[propuesta]**.
- **Exportar a Excel** las notas de la evaluación, una fila por alumno y una columna por examen, más la nota final. **[propuesta]**: exportar también el resumen de práctica.

**Ficha de cada alumno:**
- Gráfica de evolución de PPM y errores.
- Mapa de calor de las teclas que más falla.
- Historial de prácticas y exámenes, con fecha, duración, PPM, errores, precisión y lección.
- Exámenes corregidos.
- Trofeos, objetivos cumplidos y avatar.
- Cambiar la clave del alumno.

### 7.1 En clase ahora (seguimiento en vivo)

Ver el boceto 4. Una vista del panel del profesor (y del administrador) que muestra en directo qué hace cada alumno del grupo y cómo le está yendo en la sesión de hoy. Sirve igual en el aula que cuando practican en casa.

**Resumen arriba:** conectados / total, escribiendo ahora, en minijuego, en pausa y PPM media del grupo en este momento.

**Una tarjeta por alumno**, con:
- Estado: Escribiendo, Minijuego, Examen, En pausa (más de 60 s sin pulsar una tecla **[propuesta]**) o Sin conectar (con la última conexión).
- Qué está haciendo: lección y ejercicio ("Lección 8 · Ejercicio 3 de 5"), minijuego o examen, y la barra de progreso del ejercicio.
- PPM ahora, comparadas con su mejor marca (▲ si la supera, ▼ si va claramente por debajo).
- Precisión y nota estimada con la tabla de la evaluación actual (orientativa, no cuenta).
- Resumen de la sesión: minutos conectado, minutos escribiendo de verdad y ejercicios hechos hoy.
- Un aviso cuando hay algo que mirar.

**Avisos [propuesta]** (arriba de la vista y en la tarjeta; se pueden filtrar con "Necesitan atención"):
- Sin escribir desde hace 3 minutos o más.
- Precisión por debajo de la necesaria para pasar de lección, o varios intentos sin superarla.
- Ritmo bajando: 10 PPM o más por debajo de su inicio de sesión en los últimos 10 minutos.
- En examen: ha salido de la ventana del examen, o tiempo que le queda.
- En positivo: nuevo récord personal o lección superada (para poder felicitarle).

**Al pulsar un alumno**, ficha de la sesión:
- Tiempo de sesión y tiempo escribiendo, PPM ahora y mejor marca, precisión, ejercicios de hoy y progreso del ejercicio actual.
- Gráfica de PPM minuto a minuto de la sesión, con la línea de su mejor marca.
- Ejercicios de hoy, con PPM y errores de cada uno.
- Teclas que más falla hoy.
- Enlace a su ficha completa (apartado 7).

**Cómo funciona [propuesta]:**
- El programa del alumno manda un pequeño mensaje de estado cada 10 segundos mientras escribe, y además al empezar o terminar un ejercicio, al cambiar de lección y al pasar a "en pausa". Se usa Supabase Realtime (canal privado por grupo, protegido con los mismos permisos).
- **Solo se mandan mensajes mientras un profesor o el administrador tiene abierta la vista** de ese grupo. El alumno lo sabe por la presencia del profesor en el canal. Si nadie mira, no se gasta nada.
- Los mensajes en vivo no se guardan. Lo que se guarda en la base de datos es el resultado de cada ejercicio al terminarlo, como ya estaba previsto; con eso se reconstruye la sesión si el profesor entra a mitad de clase.
- Si se corta la conexión del alumno, su tarjeta pasa a "Sin conectar" a los 30 s.

---

## 8. Aspecto visual

- **Temas:** claro, oscuro, neón y alto contraste, y además un modo automático que sigue la configuración del ordenador. Cada usuario elige el suyo y se recuerda. Disponibles para alumnos, profesores y administrador.
- **Marca:** el nombre "Meca-Rey" y el texto "IES Rey Don García · Departamento de Administración" aparecen en la cabecera o el pie de todas las pantallas. Logotipo provisional: una "M" en un cuadrado de color. Se cambiará si el centro aporta un logotipo propio.
- **Tipografía:** Inter para la interfaz, Space Grotesk para los títulos y una monoespaciada para el texto que se escribe.
- **Accesibilidad:** contraste suficiente, todo manejable con teclado, estados indicados también con texto (no solo con color), y opción de letra grande. Hay opción de fuente para dislexia **[propuesta]**.
- La referencia de aspecto son los bocetos aprobados.

---

## 9. Cursos escolares y datos

- **Cada curso escolar es independiente.** Al crear el curso nuevo, el administrador archiva el anterior. Lo archivado se puede consultar y exportar, pero no modificar.
- **Pasar alumnos de curso:** el profesor (o el administrador) puede pasar a un alumno del curso anterior a un grupo del curso nuevo. Conserva su cuenta, avatar, trofeos, nivel de piloto e historial. Las notas antiguas se quedan en el curso archivado.
- **Borrado:** nunca es automático. El administrador puede borrar alumnos, grupos o cursos archivados, de forma individual o en bloque, tras una confirmación explícita. Queda en el registro de cambios.
- **Datos personales mínimos:** nombre y apellidos, usuario y clave. No se guarda correo, teléfono ni otros datos.
- **Copias de seguridad:** exportación completa a demanda por el administrador **[propuesta]**. Ver la limitación del plan gratuito en el apartado 10.

---

## 10. Cómo se construye

### 10.1 Enfoques considerados

| Enfoque | Ventajas | Inconvenientes |
|---|---|---|
| **A. Supabase (base de datos PostgreSQL y cuentas, servidor en Frankfurt) + web estática en Cloudflare Pages** ✅ elegido | Gratis; datos en la UE (RGPD); base de datos relacional, ideal para medias, notas y exportaciones; las reglas de seguridad se aplican en la base de datos | En el plan gratuito, el proyecto se pausa tras 7 días sin uso (por ejemplo en verano) y se reactiva con un clic sin perder datos; 500 MB de datos |
| B. Firebase | Gratis y sin pausas | Base de datos no relacional: el panel del profesor es más laborioso y consume las lecturas gratuitas |
| C. Servidor propio en una máquina gratuita | Control total | Alguien tiene que mantenerlo (seguridad, copias, caídas); no hay informático disponible |

La responsable eligió **A**.

### 10.2 Decisiones técnicas [propuesta]
- **Web:** aplicación de una sola página con React, TypeScript y Vite. Se publica como archivos estáticos en Cloudflare Pages, gratis.
- **Datos y cuentas:** Supabase con PostgreSQL y Auth.
  - Los usuarios entran con **usuario y clave, sin correo**. Internamente se crea en Supabase Auth una dirección ficticia derivada del usuario (por ejemplo `lgarcia@alumnos.mecarey.invalid`) que el usuario nunca ve.
  - Las cuentas las crean **funciones del servidor** (Supabase Edge Functions), que comprueban que quien las pide sea administrador, o profesor del grupo. La clave maestra de Supabase nunca llega al navegador.
- **Seguridad en la base de datos (Row Level Security):** cada consulta solo devuelve lo que el papel permite.
  - El alumno ve solo lo suyo.
  - El profesor ve solo sus grupos.
  - El administrador lo ve todo.
- **Exámenes a prueba de manipulación:**
  - Al empezar, el servidor registra la hora de inicio.
  - Al entregar, el navegador envía lo escrito y el registro de pulsaciones, y una función del servidor calcula las PPM, los errores y la nota con la configuración guardada.
  - Si se entrega fuera de tiempo, solo cuenta lo escrito hasta la hora límite según el servidor.
- **Práctica:** se calcula en el navegador y se guarda al terminar cada ejercicio, porque no cuenta para la nota.
- **Exportar a Excel:** se genera el archivo .xlsx en el navegador.
- **Teclado:** se compara el carácter escrito (`event.key`), no la tecla física. Así las tildes con tecla muerta funcionan bien.
- **Repositorio:** `suruca1122/meca`. Pruebas automáticas al menos para el cálculo de la nota, los permisos (RLS) y la corrección de exámenes.

### 10.3 Límites del plan gratuito
- Calculado para unos **150 alumnos y 5 profesores por curso**; cabe con mucho margen.
- **Pausa por inactividad:** si nadie entra en 7 días, Supabase pausa el proyecto. El administrador lo reactiva desde el panel de Supabase. Se dejarán instrucciones paso a paso.
- **Seguimiento en vivo:** el plan gratuito permite 200 conexiones a la vez y 2 millones de mensajes de Realtime al mes. Una clase de 30 alumnos con el profesor mirando gasta unos 11.000 mensajes por hora (unos 22.000 contando la entrega al profesor). Con 5 profesores mirando unas 15 horas a la semana cada uno salen unos 1,3 millones al mes: cabe, pero es el límite más ajustado. Si se acercara, se manda cada 20 s en vez de cada 10 s. Si se llega al límite, Supabase no cobra: deja de entregar mensajes en vivo hasta el mes siguiente, y el resto del programa sigue funcionando.
- **El plan gratuito no incluye copias de seguridad automáticas descargables.** Por eso el administrador tendrá un botón de **"Exportar todo"** y se recomendará usarlo al final de cada evaluación **[propuesta]**.

---

## 11. Qué queda en manos de quien lo programa
- La organización interna del código, las tablas exactas y los nombres.
- El diseño fino de los minijuegos, del avatar y de las animaciones, siguiendo los bocetos.
- La redacción de los textos de las lecciones, siempre en español, con tono profesional y sin errores.
- La lista concreta de trofeos y piezas de avatar.
- Las instrucciones de instalación y mantenimiento para el administrador.

## 12. Orden de construcción sugerido
1. Cuentas, papeles y permisos (administrador, profesor, alumno), grupos y cursos.
2. Lecciones, pantalla de escritura y guardado de prácticas.
3. Configuración de la nota, exámenes y cálculo de notas en el servidor.
4. Panel del profesor, vista "En clase ahora" y exportación a Excel.
5. Motivación: XP, avatar, carrera, trofeos, objetivos, celebraciones y ranking.
6. Minijuegos.
7. Panel del administrador: sustituciones, archivado, borrado y registro de cambios.
8. Temas visuales y accesibilidad completos (aunque desde el principio se construye con temas).

## 13. Preguntas pendientes para la responsable
1. ~~¿PPM son pulsaciones o palabras?~~ **Resuelto: pulsaciones por minuto.**
2. ~~Errores máximos por nota~~ **Resuelto:** cada nota del 1 al 10 tiene sus propios errores sin restar, que disminuyen al subir de nota; los errores de más restan (opción A).
3. ~~Valores por defecto por nivel~~ **Resuelto:** todo es progresivo por nivel y por evaluación (tabla del apartado 5.1).
