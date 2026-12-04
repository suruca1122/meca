# Generador de supuestos de contabilidad (PGC): diseño

**IES Rey Don García · Departamento de Administración**
Fecha: 4 de diciembre de 2026 · Estado: borrador, pendiente de aprobación
Nombre provisional: **Conta-Rey** **[propuesta]**

Las decisiones marcadas con **[propuesta]** las ha tomado quien redacta y la persona responsable del proyecto puede cambiarlas. El resto lo ha decidido ella en la conversación.

> Este documento vive provisionalmente en el repositorio de Meca-Rey. La aplicación es **totalmente independiente** de Meca-Rey (apartado 2) y tendrá su propio repositorio.

---

## 1. Para qué sirve

Una aplicación web que **genera supuestos contables aleatorios según el Plan General de Contabilidad, con su solución completa** (asientos, libro diario, libro mayor, balance de comprobación y cuentas anuales). El alumno introduce su respuesta y el programa la corrige y explica los errores.

Tiene tres usos, decididos por la responsable:

1. **Práctica del alumno**, en clase y en casa, con corrección inmediata.
2. **Evaluación continua:** el profesor ve el progreso de cada alumno a lo largo del curso.
3. **Evaluación:** tareas y exámenes con nota.

### Módulos en los que se usará
| Curso | Módulo |
|---|---|
| 1.º Grado Medio | Técnica Contable |
| 2.º Grado Medio | Tratamiento de la Documentación Contable |
| 1.º Grado Superior | Proceso Integral de la Actividad Comercial (PIAC) |
| 2.º Grado Superior | Contabilidad y Fiscalidad |

### Qué se considera un éxito
- Los alumnos hacen muchos más supuestos de los que el profesor podría preparar y corregir a mano.
- El profesor tiene **toda la información relevante para adaptar la enseñanza al ritmo de cada alumno** (apartado 8), sin corregir a mano.
- Varios profesores lo usan a la vez, **cada uno con su forma de evaluar** (apartado 6).

### Qué no es
- No es un curso de teoría ni sustituye al libro: es práctica guiada y corregida.
- No es un programa de contabilidad para empresas (tipo ContaPlus): solo sirve para aprender.
- No sustituye a la plataforma de notas del centro: exporta las notas a Excel.

### Lo que lo convertiría en un fracaso aunque funcione
- Que la solución que da el programa esté **mal contablemente**. Un solo asiento incorrecto le quita la confianza al profesor. Por eso el motor contable lleva pruebas automáticas por cada tipo de operación (apartado 11).
- Que la nota de tareas y exámenes se pueda manipular desde el navegador del alumno.
- Que corrija como erróneo algo que es correcto (por ejemplo, porque las líneas estén en otro orden).
- Que su mantenimiento cueste dinero o exija a alguien con conocimientos de informática.
- Que salgan del centro más datos personales de los necesarios.

---

## 2. Independiente de Meca-Rey

Decidido por la responsable: **todo independiente**. Su propia dirección web, su propia base de datos, sus propias cuentas de administrador, profesor y alumno, y sus propios grupos. No comparte nada con Meca-Rey.

Se construye con la **misma tecnología** (apartado 10) y se **copian** (no se comparten) las piezas que ya funcionan en Meca-Rey: el alta de usuarios con usuario y clave sin correo, los permisos en la base de datos, la corrección de exámenes en el servidor, los cursos escolares y la exportación a Excel. **[propuesta]**

---

## 3. Usuarios, permisos y estructura

Igual que en Meca-Rey **[propuesta]**:

| | Administrador | Profesor | Alumno |
|---|---|---|---|
| Quién crea la cuenta | Se crea al instalar | El administrador | El profesor de su grupo (o el administrador) |
| Ve | Todo | Solo sus grupos | Solo lo suyo |
| Puede cambiar | Todo; valores por defecto del centro; profesores; cursos escolares | Sus grupos: alumnos, temas abiertos, tareas, exámenes, configuración de la corrección, sus supuestos | Su clave y su tema visual |

- Nadie se registra por su cuenta. Los usuarios entran con **usuario y clave, sin correo**.
- Un profesor puede tener varios grupos de módulos distintos.
- El administrador puede cambiar el profesor de un grupo (sustituciones) y es el único que borra datos, siempre con confirmación.
- Registro de cambios: quién y cuándo cambia una nota, reabre un examen, cambia la configuración de corrección o borra datos.

```
Curso escolar (2026-27)
└── Grupo "1.º GM-A" — módulo: Técnica Contable — profesor: …
    ├── Alumnos
    ├── Evaluaciones (1.ª, 2.ª, 3.ª) con fechas
    ├── Temas abiertos (apartado 5.2)
    ├── Configuración de corrección (apartado 6)
    ├── Tareas y exámenes
    └── Biblioteca de supuestos del profesor (compartida entre sus grupos)
```

- **Cada grupo está ligado a uno de los cuatro módulos.** El módulo decide qué tipos de operación hay disponibles (apartado 4.2).
- Cursos escolares, archivado y paso de alumnos de curso: igual que en Meca-Rey **[propuesta]**.
- Datos personales mínimos: nombre y apellidos, usuario y clave.

---

## 4. El motor contable

Es la pieza central. Se escribe **una sola vez** en TypeScript y funciona tanto en el navegador como en el servidor (apartado 10). Hace cinco cosas:

1. **Genera** un supuesto aleatorio a partir de una semilla y unos parámetros (módulo, tipos de operación, longitud).
2. **Resuelve** el supuesto: asientos, libro diario, libro mayor, balance de comprobación y cuentas anuales.
3. **Presenta** el enunciado en texto o en documentos (apartado 4.4).
4. **Corrige** la respuesta del alumno con la configuración del profesor (apartado 6).
5. **Explica** cada error y clasifica su tipo (apartado 7).

**La misma semilla y los mismos parámetros dan siempre el mismo supuesto.** Así el servidor puede regenerar la solución sin guardarla en el navegador, y un supuesto se puede repetir exactamente. **[propuesta]**

### 4.1 Simulación de una empresa

El generador no inventa operaciones sueltas: **simula una empresa ficticia a lo largo del ejercicio**. **[propuesta]**

- La empresa tiene nombre, forma jurídica (empresario individual, S.L., S.A.), actividad y un balance de situación inicial coherente.
- Las operaciones se generan en orden cronológico y respetan el estado de la empresa: no se cobra una venta que no existe, se amortiza el inmovilizado que se compró, no se paga con un banco sin saldo, un efecto que se descuenta es uno que se recibió…
- Clientes, proveedores, trabajadores, bancos y productos tienen nombres ficticios. **Nunca nombres de empresas o personas reales.**
- Las cifras son "redondas" y verosímiles para el nivel: más sencillas en 1.º GM, más realistas en 2.º GS.
- Al cierre, la regularización y las cuentas anuales salen de todo lo anterior y cuadran siempre.

### 4.2 Catálogo de tipos de operación

Cada tipo de operación tiene: generador de datos, asiento(s) de solución, explicación, tema al que pertenece y **módulo en el que aparece por primera vez**. Los módulos superiores incluyen siempre los anteriores.

Reparto **[propuesta]** (la responsable puede corregirlo según las programaciones del departamento):

| Módulo | Temas que añade |
|---|---|
| **Técnica Contable (1.º GM)** | Asiento de apertura / capital inicial; compras y ventas con IVA; descuentos comerciales y por pronto pago; devoluciones; transportes y envases; anticipos; cobros y pagos (caja, banco, clientes, proveedores); gastos corrientes (suministros, alquiler, reparaciones, servicios profesionales con IRPF); liquidación trimestral de IVA; regularización y cierre sencillos |
| **Tratamiento de la Documentación Contable (2.º GM)** | Nóminas y Seguridad Social; efectos comerciales (giro, descuento, gestión de cobro, impagos); compra y venta de inmovilizado; amortizaciones; préstamos y pólizas de crédito; deterioro de créditos comerciales; periodificaciones sencillas; ciclo contable completo con cierre |
| **PIAC (1.º GS)** | Lo de 2.º GM con supuestos más largos y operaciones de comercio: importaciones y exportaciones, adquisiciones intracomunitarias, existencias y variación de existencias |
| **Contabilidad y Fiscalidad (2.º GS)** | Periodificaciones completas; provisiones; deterioros de inmovilizado y existencias; inmovilizado completo (subvenciones, arrendamiento financiero, permutas); inversiones financieras; operaciones societarias (ampliaciones, reparto de resultado); Impuesto sobre Sociedades; IVA al cierre (prorrata sencilla); cuentas anuales completas |

- El profesor elige el módulo del grupo y **abre los temas** según avanza el temario (apartado 5.2). Dentro de una tarea o examen puede marcar o desmarcar tipos de operación concretos.
- Tipos de IVA, retenciones de IRPF y cotizaciones a la Seguridad Social: tablas de datos con los valores vigentes, que el administrador puede actualizar sin tocar el código. Para nóminas se usan porcentajes simplificados propios de la enseñanza. **[propuesta]**

### 4.3 Cuadro de cuentas
- El programa trae el cuadro de cuentas del PGC con códigos de 3 dígitos y las subcuentas habituales de 4 o más dígitos (4000 Proveedores, 4300 Clientes, 5720 Bancos…).
- Las cuentas personales se pueden desglosar por tercero (4000.001 Proveedor X) si el profesor lo exige. **[propuesta]**
- **Pendiente: ¿PGC general (Real Decreto 1514/2007), PGC de PYMES (Real Decreto 1515/2007) o ambos según el módulo?** Ver apartado 13.

### 4.4 Presentación del enunciado

Decidido por la responsable: **los dos formatos desde la primera versión**, y el profesor elige cuál usar.

- **Texto:** "El 15/03 compra mercaderías por 2.000 € más el 21 % de IVA, a pagar en 30 días".
- **Documentos:** el programa genera el documento que origina la operación, con sus datos, y el alumno tiene que interpretarlo: factura (y factura rectificativa), nómina, recibo, extracto bancario, letra de cambio y remesa, liquidación de descuento de efectos, cuadro de amortización del préstamo, contrato y modelo de IVA… **[propuesta]** para la lista concreta.
- **Por defecto:** documentos en Tratamiento de la Documentación Contable y texto en los demás módulos. **[propuesta]**
- Los documentos se dibujan en pantalla (HTML) con aspecto realista y se pueden imprimir. Llevan siempre datos ficticios.

---

## 5. Cómo practica el alumno

### 5.1 Tres formas de practicar
Decidido por la responsable (las tres):

- **Práctica libre:** el alumno pulsa "Nuevo supuesto" y le sale uno al azar dentro de los temas abiertos por su profesor. Tantos como quiera.
- **Práctica por temas:** el alumno elige un tema (amortizaciones, IVA…) y le salen supuestos cortos solo de ese tema.
- **Tareas:** el profesor manda un supuesto o un tipo de supuesto con fecha de entrega, a todo el grupo, a unos pocos alumnos o a uno solo (apartado 8.4).

**Para la evaluación continua solo cuentan las tareas.** La práctica libre y la práctica por temas aparecen en el progreso pero no tienen nota.

### 5.2 Temas abiertos
El profesor abre los temas a su grupo según avanza el temario, como en Meca-Rey se abren los bloques de práctica. Por defecto, al crear el grupo solo está abierto el primer tema del módulo. **[propuesta]**

### 5.3 Qué entrega el alumno
Decidido por la responsable: **el profesor elige en cada tarea, examen o grupo qué tiene que entregar el alumno.** Siempre el libro diario y, además, si el profesor lo pide:

- libro mayor;
- balance de comprobación;
- cuentas anuales (balance y cuenta de pérdidas y ganancias; en 2.º GS, además, estado de cambios en el patrimonio neto y memoria sencilla **[propuesta]**).

Lo que no se pida lo genera el programa **a partir de los asientos del alumno** y se muestra junto a la solución. En práctica libre el alumno elige qué partes quiere hacer. **[propuesta]**

### 5.4 Cómo se escribe cada parte [propuesta]

**Libro diario.** Cada asiento tiene fecha y líneas. En cada línea el alumno escribe el código de la cuenta; aparece el nombre según el cuadro de cuentas (con búsqueda por nombre: escribir "proveed" sugiere 400). Después escribe el importe en Debe o en Haber. No se puede guardar un asiento descuadrado (Debe ≠ Haber), porque eso es un error de tecleo, no contable.

```
Asiento 3 · 15/03
  600  Compras de mercaderías        2.000,00 │
  472  H.P. IVA soportado              420,00 │
                                              │ 2.420,00  400  Proveedores
```

**Libro mayor.** Una cuenta en T por cada cuenta usada en sus asientos. El alumno anota los movimientos y el saldo. El profesor puede pedir solo las sumas y el saldo de cada cuenta.

**Balance de comprobación.** Tabla con cuenta, sumas del Debe y del Haber y saldos deudores y acreedores. Las sumas totales tienen que cuadrar.

**Cuentas anuales.** El modelo oficial (abreviado, normal o PYMES según el apartado 4.3) con sus partidas. El alumno escribe el importe de cada partida.

- Todo funciona con teclado: tabulador para pasar de casilla e Intro para añadir línea.
- Se guarda solo mientras se trabaja: si se cierra el navegador, al volver sigue donde estaba.
- Formato español: coma decimal y punto de miles; fechas dd/mm.

---

## 6. Corrección y nota

### 6.1 Criterios configurables
Decidido por la responsable: **cada profesor configura cómo corrige**, porque cada uno tiene su forma de evaluar. Dos niveles, como en Meca-Rey **[propuesta]**:

1. **Valores por defecto del centro**, que fija el administrador.
2. **Configuración del grupo**: al crear un grupo recibe una copia de los valores del centro. El profesor la cambia solo para su grupo y puede volver a los valores del centro. Una tarea o examen concreto puede tener su propia configuración.

Lo que se configura, con el valor por defecto **[propuesta]**:

| Criterio | Opciones | Por defecto |
|---|---|---|
| Cómo puntúa un asiento | Por líneas acertadas / asiento entero bien o mal | Por líneas |
| Línea con la cuenta bien y el importe mal | 0 %–100 % de la línea | 50 % |
| Nivel de cuenta exigido | 3 dígitos / subcuenta / subcuenta con tercero | 3 dígitos |
| Orden de los asientos | Importa / no importa dentro del mismo día / no importa | No importa dentro del mismo día |
| Fecha del asiento | Cuenta / no cuenta | No cuenta |
| Errores arrastrados (apartado 6.3) | Se perdonan / no se perdonan | Se perdonan |
| Peso de cada parte en la nota | % de diario, mayor, balance de comprobación y cuentas anuales | Según lo que se pida, repartido a partes iguales |
| Tolerancia en importes | 0 € / céntimos de redondeo | 0,01 € |
| Uso de pistas en tareas | Restan / no restan | No restan, pero quedan registradas |

### 6.2 Cómo se decide si una línea es correcta
- **El orden de las líneas dentro de un asiento nunca importa.**
- Se emparejan los asientos del alumno con los de la solución por su contenido, no por su posición. Así un asiento de más o de menos no desplaza todos los demás.
- Si el alumno parte un asiento en dos, o junta dos en uno, y el resultado es equivalente, se da por bueno. **[propuesta]**
- Si una operación admite varias soluciones correctas (por ejemplo, un anticipo que se puede tratar de dos formas válidas), el catálogo guarda todas y vale cualquiera.

### 6.3 Errores arrastrados
Si un error en un asiento contamina el mayor, el balance o las cuentas anuales, esas partes se corrigen comparándolas con lo que **deberían dar los propios asientos del alumno**, para no penalizar dos veces el mismo error (si el profesor lo tiene activado).

### 6.4 Nota
- Cada parte tiene una nota de 0 a 10 y la nota del supuesto es la media ponderada según el peso de cada parte. Se muestra con coma decimal.
- **Nota de evaluación continua:** media de las tareas de la evaluación. **[propuesta]**: el profesor elige entre media, media ponderada o descartar la peor.
- **Nota de exámenes:** como en Meca-Rey (media, mejor, última o ponderada).
- El profesor puede corregir una nota a mano indicando el motivo; queda en el registro de cambios.
- **Exportar a Excel** por evaluación: una fila por alumno, columnas de tareas, exámenes y notas finales.

### 6.5 Exámenes
Decidido por la responsable:
- El profesor elige en cada examen **el mismo supuesto para todos** o **uno distinto para cada alumno** (equivalente: mismas operaciones y dificultad, con otras cifras, fechas y empresa). **Por defecto, uno distinto para cada alumno.**
- Hora de inicio y tiempo límite. **El reloj y la nota los controla el servidor.**

Además **[propuesta]**, como en Meca-Rey:
- Un solo intento; el profesor puede reabrirlo a un alumno.
- Al acabar el tiempo se entrega solo con lo escrito.
- Sin pistas ni explicaciones hasta que el profesor publique las notas.
- Queda registrado si el alumno sale de la ventana.
- Se guarda lo escrito en el servidor cada poco, para no perder nada si se va la luz.

---

## 7. Qué ve el alumno al terminar [propuesta]

- Cada línea de su respuesta marcada en **verde** (bien), **rojo** (mal) o **gris** (falta), con el asiento correcto al lado. Los estados se indican también con texto o símbolo, no solo con color.
- Bajo cada asiento, una **explicación breve** de por qué se hace así ("El transporte de la compra es mayor valor de las mercaderías → va a la 600, no a la 624"). Se escriben una vez por tipo de operación y salen solas.
- La nota de cada parte y la total, con el desglose.
- En práctica puede pedir **una pista** antes de entregar (por ejemplo, "en este asiento interviene una cuenta del grupo 47"). El profesor ve que la ha pedido. En exámenes no hay pistas.
- En práctica puede ver la solución sin terminar; queda registrado.
- Botón "Otro igual": un supuesto equivalente con otras cifras para volver a intentarlo.

---

## 8. Progreso y seguimiento del profesor

Decidido por la responsable: **toda la información relevante para que el profesor pueda personalizar la enseñanza al ritmo de cada alumno.**

### 8.1 Vista del grupo
- Tarjetas de resumen: media de tareas, tareas pendientes de entrega, alumnos sin practicar en 7 días y tema con más errores del grupo.
- Tabla, un alumno por fila: tareas entregadas, nota media, supuestos practicados esta semana, tema más flojo, última conexión y estado ("Al día", "Estancado", "No practica", "Tareas atrasadas").

```
Grupo 1.º GM-A · Técnica Contable
Alumno         Tareas  Media  Práctica/sem  Peor tema    Estado
Ana López      5/6     7,8    12            Descuentos   Al día
Luis Pérez     3/6     4,1     1            IVA          ⚠ No practica
```

### 8.2 Ficha de cada alumno
- **Dominio por tema:** porcentaje de aciertos en cada tema y su **evolución en el tiempo** (mejora, estancado, empeora).
- **Tipo de error:** cuenta equivocada, importe mal calculado (por ejemplo, IVA o descuento), Debe y Haber cambiados, línea olvidada, asiento olvidado, error en el mayor o en el balance. Distingue al alumno que no entiende el concepto del que calcula mal.
- **Tiempo y esfuerzo:** tiempo por supuesto, supuestos abandonados, pistas pedidas y soluciones consultadas antes de terminar.
- **Historial** de supuestos (práctica, tareas y exámenes): el profesor abre cualquiera y ve la respuesta del alumno junto a la solución.
- **Recomendación automática:** "Luis: repasar IVA soportado y repercutido; cuatro fallos seguidos". El profesor la convierte en una tarea individual con un clic.

### 8.3 Errores típicos del grupo
"El 60 % confunde la 472 con la 477." Ordenados de más a menos frecuentes, para decidir qué repasar en clase.

### 8.4 Tareas personalizadas
El profesor puede mandar tareas a todo el grupo, a un subgrupo o a un alumno, con supuestos distintos según el nivel de cada uno.

### 8.5 Exportación
Notas por evaluación y resumen de progreso a Excel.

---

## 9. Biblioteca de supuestos del profesor

Decidido por la responsable:
- **Retocar un supuesto generado:** cambiar cifras, quitar o añadir operaciones, reescribir el enunciado. El programa recalcula la solución.
- **Escribir un supuesto desde cero:** el profesor elige operaciones del catálogo y rellena los datos. El programa calcula la solución y el profesor la revisa.
- Los supuestos se guardan en su biblioteca y se reutilizan en tareas y exámenes.
- **Fuera de la primera versión:** texto libre con la solución tecleada a mano, porque sin un tipo de operación detrás el programa no puede explicar errores ni medir aciertos por tema.

**[propuesta]**: el profesor puede compartir supuestos de su biblioteca con los demás profesores del departamento.

---

## 10. Cómo se construye

### 10.1 Enfoques considerados

| Enfoque | Ventajas | Inconvenientes |
|---|---|---|
| **A. Motor compartido entre navegador y servidor** (React + TypeScript + Supabase, como Meca-Rey) ✅ elegido | Un solo motor; corrección instantánea en práctica, también sin conexión; tareas y exámenes generados y corregidos en el servidor; reutiliza lo que ya funciona en Meca-Rey | En práctica libre, un alumno con conocimientos de informática podría encontrar la solución en el navegador (no importa: no tiene nota) |
| B. Todo en el servidor | Más blindado | Cada corrección tarda más, sin conexión no funciona, gasta más del plan gratuito |
| C. Otra tecnología (servidor propio en Python, etc.) | Control total | Hosting de pago y alguien que lo mantenga; no aprovecha nada de Meca-Rey |

La responsable eligió **A**.

### 10.2 Decisiones técnicas [propuesta]
- **Web:** React, TypeScript y Vite, publicada como archivos estáticos en Cloudflare Pages (gratis).
- **Datos y cuentas:** un proyecto de Supabase propio (PostgreSQL + Auth, servidor en la UE). Usuario y clave sin correo, como en Meca-Rey.
- **Permisos:** Row Level Security en la base de datos (el alumno ve lo suyo, el profesor sus grupos, el administrador todo).
- **Motor contable:** paquete TypeScript sin dependencias del navegador, que se usa tal cual en la web y en las Edge Functions de Supabase.
- **Práctica:** se genera y se corrige en el navegador; al terminar se guarda el resultado (respuesta, aciertos por tema, tipos de error, tiempo) para el seguimiento.
- **Tareas y exámenes:** el servidor elige la semilla y entrega al alumno solo el enunciado. Al entregar, una función del servidor regenera la solución a partir de la semilla y corrige con la configuración guardada. **La solución nunca llega al navegador antes de la entrega.**
- **Documentos:** componentes HTML imprimibles generados por el motor.
- **Excel:** el .xlsx se genera en el navegador.

### 10.3 Límites del plan gratuito
- Supabase permite **dos proyectos gratuitos activos por organización**. Si Meca-Rey ya ocupa uno, este ocupa el segundo (o se crea en otra organización).
- Pausa tras 7 días sin uso (por ejemplo, en verano): se reactiva con un clic sin perder datos.
- 500 MB de datos: suficiente guardando la semilla y la respuesta del alumno, no el supuesto entero.
- Sin copias automáticas descargables: botón "Exportar todo" para el administrador.

---

## 11. Pruebas
- **Cada tipo de operación tiene pruebas** con casos resueltos a mano (preferiblemente sacados de libros de texto o exámenes reales del departamento) que comprueban el asiento, el mayor, el balance y las cuentas anuales.
- Pruebas de propiedades sobre miles de supuestos aleatorios: todos los asientos cuadran, el balance de comprobación cuadra, el balance de situación cuadra (Activo = Patrimonio neto + Pasivo) y nunca hay saldos imposibles (caja negativa, etc.).
- Pruebas de corrección: una respuesta idéntica a la solución saca un 10 con cualquier configuración; las líneas desordenadas no restan; los errores arrastrados se perdonan cuando toca.
- Pruebas de permisos (RLS) y de que la solución de un examen no llega al navegador.

---

## 12. Orden de construcción sugerido [propuesta]
1. **Cimientos:** cuentas, papeles, permisos, grupos con módulo, cursos escolares (copiados de Meca-Rey).
2. **Motor contable, primera parte:** cuadro de cuentas, simulación de empresa y temas de Técnica Contable; enunciado en texto; libro diario; corrección y explicaciones. **Práctica libre y por temas.**
3. **Mayor, balance de comprobación y cuentas anuales**, con errores arrastrados.
4. **Configuración de corrección**, tareas y nota de evaluación continua.
5. **Seguimiento del profesor** completo y exportación a Excel.
6. **Exámenes** (mismo supuesto o uno por alumno, reloj en el servidor).
7. **Documentos** (factura, nómina, recibo, extracto…).
8. **Temas de 2.º GM, PIAC y 2.º GS**, uno a uno.
9. **Biblioteca del profesor:** retocar y crear supuestos.

Cada fase es usable por sí sola: tras la fase 2 los alumnos de 1.º GM ya pueden practicar.

---

## 13. Preguntas pendientes para la responsable
1. **¿PGC general, PGC de PYMES o según el módulo?** Cambia el cuadro de cuentas (por ejemplo, en PYMES no hay ciertas cuentas de instrumentos financieros) y el modelo de cuentas anuales.
2. **Nombre de la aplicación.** Provisional: Conta-Rey.
3. **Repositorio propio:** hay que crear uno nuevo para la aplicación.

## 14. Qué queda en manos de quien lo programa
- Organización interna del código, tablas y nombres.
- Redacción de enunciados, explicaciones y pistas, siempre en español correcto y con terminología del PGC.
- Diseño visual fino de pantallas y documentos.
- Lista concreta de documentos y de tipos de operación dentro de cada tema, siguiendo el apartado 4.2.
- Instrucciones de instalación y mantenimiento para el administrador.
