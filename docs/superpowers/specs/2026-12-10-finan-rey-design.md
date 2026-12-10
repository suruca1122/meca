# Finan-Rey: diseño del programa de prácticas financieras

**IES Rey Don García · Departamento de Administración**
Fecha: 10 de diciembre de 2026 · Estado: aprobado el 10/12/2026
Primera versión: **Operaciones Auxiliares de Gestión de Tesorería (2º GM)**
Bocetos: https://claude.ai/artifact/NZAL1B36bCmsfJPHhNGZ9x
Resumen del proyecto (en qué punto está cada cosa): https://claude.ai/artifact/XVRtmMfD89TU9h8GwtYAvi

Las decisiones marcadas con **[propuesta]** las ha tomado quien redacta, y la persona responsable del proyecto puede cambiarlas. El resto lo ha decidido ella en la conversación.

> Este documento se escribe en el repositorio de meca-rey porque Finan-Rey aún no tiene repositorio propio. Al crear el repositorio nuevo se copia a `docs/superpowers/specs/` de Finan-Rey.

---

## 1. Para qué sirve

Finan-Rey es una aplicación web para que el alumnado **practique cálculo financiero y de tesorería con ejercicios que se corrigen solos**. Es hermana de meca-rey: mismo funcionamiento de cuentas, grupos, exámenes, notas y motivación, pero los ejercicios son financieros en lugar de mecanográficos.

Resuelve tres problemas que la responsable ha descrito:

1. **Corregir es muy laborioso.** Finan-Rey corrige cada ejercicio casilla a casilla y calcula la nota de los exámenes.
2. **El alumnado tiene que practicar mucho.** Hay ejercicios ilimitados: cada uno se genera con datos nuevos, distintos para cada alumno.
3. **El alumnado se aburre enseguida.** Se conserva todo lo que ha funcionado en meca-rey (avatar, trofeos, minijuegos, ranking), con temática financiera.

### Qué se considera un éxito
- El alumnado practica por su cuenta, en clase y en casa, porque le resulta entretenido.
- El profesorado ya no corrige a mano ni las prácticas ni los exámenes de los cinco bloques de la primera versión.
- Las soluciones coinciden con las del material de clase: mismas fórmulas, mismo vocabulario y misma estructura de tablas.
- El profesorado ve enseguida en qué casillas o pasos falla más el grupo.

### Qué no es (objetivos descartados en la primera versión)
- No incluye PIAC (1º GS) ni Gestión Financiera (2º GS). Vendrán después, sobre el mismo motor (apartado 12).
- No es un curso con teoría ni vídeos. Como mucho, cada casilla puede mostrar una pista con la fórmula.
- No hay ejercicios escritos a mano por el profesorado: todos los genera el programa (apartado 4).
- No sustituye a la plataforma de notas del centro: exporta las notas a Excel.
- No comparte código ni base de datos con meca-rey. Es una copia independiente (apartado 10).

### Lo que lo convertiría en un fracaso aunque funcione
- **Que las soluciones no coincidan con las del libro** o con lo que se explica en clase. El alumnado perdería la confianza en el programa. Por eso cada tipo de ejercicio se comprueba con ejemplos resueltos del libro (apartado 10.4).
- Que un único error al principio de una tabla deje toda la tabla en rojo y el alumno no sepa dónde está el fallo (apartado 5.2, corrección con arrastre).
- Que la nota de un examen se pueda manipular desde el navegador del alumno.
- Que los ejercicios sean repetitivos y se aprendan de memoria.
- Que cueste dinero o exija conocimientos de informática para mantenerlo.

---

## 2. Usuarios, permisos, grupos y cursos

**Igual que en meca-rey** (diseño de meca-rey, apartados 2, 3 y 9): administrador, profesorado y alumnado; cuentas con usuario y clave sin correo; el profesorado solo ve sus grupos; el administrador lo ve todo, sustituye profesorado, archiva cursos y es el único que borra; registro de cambios para reclamaciones.

Cambios respecto a meca-rey:
- **Módulo del grupo, en lugar del nivel.** Al crear un grupo se elige el módulo. En la primera versión solo existe «Operaciones Auxiliares de Gestión de Tesorería (2º GM)». La lista está preparada para añadir después PIAC y Gestión Financiera. **[propuesta]**
- **Código del grupo por módulo**, como en conta-rey: «OAGT 1», «OAGT 2»… (en meca-rey, «Medio 1»). Cuando lleguen los otros módulos: «PIAC 1», «GF 1». **[propuesta: las siglas]**
- **Valores del centro por defecto** (idea tomada de conta-rey): la Administración fija para cada módulo qué bloques y variantes salen abiertos y los ajustes de corrección (año comercial o civil, valor del arrastre, tope diario de los minijuegos). Al crear un grupo recibe una copia; el profesorado la cambia en su grupo sin afectar a los demás.
- Desaparecen las tablas de pulsaciones mínimas y la «precisión mínima» de meca-rey.

---

## 3. Los cinco bloques de ejercicios

Cada bloque tiene **tipos de ejercicio**, y cada tipo tiene **variantes**. El profesorado decide, para cada grupo, qué niveles, tipos y variantes están abiertos (apartado 3.7). El alumnado solo ve lo abierto.

Ajustes comunes a todos los bloques, que elige el profesorado para cada grupo:
- **Año comercial (360 días), civil (365) o ambos.** Por defecto, comercial. Con «ambos», a cada ejercicio le toca uno al azar y el enunciado indica cuál usar. **Solo cambia el divisor: los días entre dos fechas se cuentan siempre reales** (sin contar el primero y contando el último). No se usan meses de 30 días. **[propuesta]**
- **Dos decimales** en todos los importes.

Para cada tipo se indica qué escribe el alumnado. Las casillas en blanco son las que se corrigen.

### 3.1 Bloque 1 · Gestión y control de la tesorería: presupuesto de tesorería

Modelo: el ejemplo de EMPRESA A del libro (tema 10, páginas 189–191), comprobado entero con el motor (saldo final de diciembre: 206.000 €).

**Enunciado:** como en el libro, los datos llegan de cada departamento **por el mes en que se producen** (devengo), con el saldo inicial de tesorería:
- **comercial:** ventas de cada mes, incluido el último mes del año anterior, y la forma de cobro («40 % al contado y el 60 % a 30 días»);
- **compras y producción:** compras de materiales y su forma de pago («50 % al contado y 50 % a 30 días»), suministros («se pagan el mes siguiente»), cuota de leasing, compra de inmovilizado, cuota de un préstamo;
- **recursos humanos:** sueldos y Seguridad Social (ver «Sueldos»);
- **Administraciones públicas:** IVA, impuesto sobre sociedades, IRPF (ver «IVA» y «Sueldos»);
- **otros cobros:** préstamo concedido, subvención de capital.

El alumnado aplica el **criterio de caja**: pasa cada partida al mes en que se cobra o se paga.

**Lo que rellena el alumnado:** la tabla del libro, con las filas ya puestas, un mes por columna y una columna de **TOTAL**:

```
                                   Enero    Febrero   …   TOTAL
Cobros de ventas                  [     ]  [      ]      [     ]
Ingresos préstamo concedido       [     ]  [      ]      [     ]
Cobro subvención de capital       [     ]  [      ]      [     ]
Flujo de entrada o cobros         [     ]  [      ]      [     ]
Compras de materiales             [     ]  [      ]      [     ]
Suministros                       [     ]  [      ]      [     ]
Cuota leasing / Adquisición de inmovilizado / Cuota de préstamo …
Sueldos y salarios / S.S. empresa / IVA a pagar a Hacienda / Impuesto sobre sociedades / IRPF trabajadores …
Flujo de salida o pagos           [     ]  [      ]      [     ]
Flujo neto del período            [     ]  [      ]      [     ]
Saldo inicial de tesorería        [     ]  [      ]      [     ]
Saldo final de tesorería          [     ]  [      ]      [     ]
```

Solo aparecen las filas de las partidas del ejercicio. En la columna TOTAL, el saldo inicial es el de enero y el saldo final el del último mes. Los saldos negativos se escriben con signo menos y se ven en rojo, como en el libro.

**IVA** (decidido por la responsable):
- El enunciado da las ventas y las compras **sin IVA** y el **porcentaje de IVA**. **El alumno calcula el IVA**, y los cobros y pagos se hacen por el total con IVA.
- **Liquidación trimestral por defecto**: en el mes siguiente al cierre de cada trimestre (abril, julio, octubre y enero) se paga, o se compensa, la diferencia entre el IVA repercutido y el soportado del trimestre. Si el presupuesto empieza a mitad de trimestre, el enunciado da el IVA acumulado de los meses anteriores. **[propuesta]**
- El profesorado puede cambiarla a **liquidación mensual**. **[propuesta]**
- Los cobros de ventas y los pagos de compras se escriben con IVA. La fila «IVA a pagar a Hacienda» recoge la liquidación del trimestre; si sale a compensar, se escribe 0 y la cantidad se arrastra al trimestre siguiente. **[propuesta]**

**Sueldos** (decidido por la responsable: «como lo hacen las pymes»):
- Cada mes se paga el **sueldo neto**.
- La **Seguridad Social** (cuota de la empresa más la del trabajador) se paga **el mes siguiente**.
- Las **retenciones de IRPF** se ingresan **cada trimestre**, en el mes siguiente al cierre del trimestre, como hacen las pymes con el modelo 111.
- En la tabla son las filas del libro: «Sueldos y salarios» (neto), «Seguridad Social» (empresa y trabajador, mes siguiente) e «IRPF trabajadores» (trimestral).
- La responsable ha confirmado este reparto (IRPF trimestral). El enunciado da el bruto, el porcentaje de Seguridad Social de la empresa y del trabajador y el porcentaje de IRPF, y el alumno calcula el neto. **[propuesta]**

**Después de la tabla** (apartado 3.2 del tema 10): cada mes se clasifica en una de tres situaciones, y para cada una se elige una medida de una lista cerrada:
- **Excedente** (flujo neto positivo): invertirlo en un instrumento que se convierta fácilmente en dinero, o devolver la financiación utilizada.
- **Déficit cubierto con excedentes anteriores** (flujo neto negativo y saldo final positivo): no hace falta financiación.
- **Necesidad de financiación** (saldo final negativo): cuenta de crédito; otra financiación bancaria a corto plazo (descuento, *factoring*, *confirming*); financiación de proveedores (ampliar plazos); préstamo a corto plazo si se prevé con tiempo. El **descubierto bancario** aparece en la lista como respuesta no adecuada, por su coste y mala imagen.

Se corrige que la clasificación sea la correcta y que la medida sea adecuada a la situación; cualquiera de las adecuadas vale. Cada clasificación y cada medida cuentan como una casilla, con el mismo peso que las de la tabla. **[propuesta]**

**Variantes que elige el profesorado:**
- número de meses: de 3 a 12; por defecto, 6. Con 12 es el ejercicio completo del libro; **[propuesta]**
- qué partidas pueden aparecer: cobros y pagos aplazados, suministros del mes siguiente, leasing, inmovilizado, préstamo (ingreso y cuotas), subvención, IVA, nóminas y Seguridad Social, impuesto sobre sociedades;
- **impuestos y nóminas:** calculados por el alumnado (por defecto, como decidió la responsable: ver «IVA» y «Sueldos») o **dados ya en euros por el área de tesorería, como en el libro**, para un ejercicio más corto;
- con o sin la pregunta de situaciones y medidas.

### 3.2 Bloque 2 · Capitalización y descuento

El profesorado decide qué se practica. Tipos:

| Tipo | Variantes que elige el profesorado |
|---|---|
| Capitalización simple | Qué se calcula: capital final, intereses, capital inicial, tipo de interés o tiempo. El tiempo en días, meses o años. Con o sin tantos equivalentes. |
| Capitalización compuesta | Qué se calcula: capital final, capital inicial, tipo o tiempo. Tantos equivalentes y TAE. Capitalización anual o fraccionada. |
| Descuento simple comercial | Qué se calcula: descuento, efectivo, nominal, tipo o tiempo. |
| Descuento simple racional | Las mismas incógnitas que el comercial. |
| Descuento compuesto comercial | Las mismas incógnitas. |
| Descuento compuesto racional | Las mismas incógnitas. |

**Lo que rellena el alumnado:** el resultado pedido y, cuando el libro lo resuelve en varios pasos, los resultados intermedios clave (por ejemplo, los días entre dos fechas, el tipo equivalente o los intereses antes del capital final). Así la corrección dice en qué paso se equivocó. **[propuesta]**

### 3.3 Bloque 3 · Liquidación de cuentas corrientes y de crédito (método hamburgués)

El profesorado elige si se practican cuentas corrientes a la vista, cuentas de crédito o ambas. Siempre por el **método hamburgués** y trabajando sobre la tabla de números comerciales del libro.

**Enunciado:** los movimientos de la cuenta durante un período de liquidación (fecha, concepto, importe y fecha valor), el saldo inicial y las condiciones: tipo de interés acreedor y deudor, comisiones y retención. En las cuentas de crédito, además, el límite, el tipo del excedido y la comisión de disponibilidad.

**Lo que rellena el alumnado**, fila a fila:

```
Fecha valor | Concepto | Debe | Haber | Saldo | D/H | Días | Números deudores | Números acreedores
```

Después, la liquidación:
- **Cuenta corriente:** suma de números, intereses acreedores, retención, intereses deudores, comisiones y saldo después de liquidar.
- **Cuenta de crédito:** además, números del dispuesto y del excedido, intereses de cada tramo, saldo medio no dispuesto y comisión de disponibilidad.

**Convenciones del libro** (ejemplos de las páginas 92–96, comprobados con el motor):
- Las filas se ordenan por **fecha valor**; con la misma fecha valor, en el orden del enunciado (días 0).
- **Días** de una fila = fecha valor de la siguiente − la suya. La liquidación tiene fecha valor el **día 1 del mes siguiente** (fecha de operación, el día 2), y la última fila cuenta los días hasta ella.
- **Números comerciales** = saldo en euros × días. Se escriben como importes («5.000», «18.090»).
- **Intereses** = suma de números ÷ divisor fijo (36.500 ÷ tipo, o 36.000 ÷ tipo con año comercial), redondeados al céntimo. Ejemplo: 63.940 ÷ (36.500 ÷ 0,5) = 0,88 €.
- **Retención** (19 %) solo sobre los intereses acreedores ya redondeados: 0,88 × 19 % = 0,17 €. Nunca sobre intereses deudores, excedidos ni comisiones.
- **Cuenta corriente:** comisión de mantenimiento fija al mes y **comisión de descubierto fija** (p. ej. 20 €) si hubo algún saldo deudor. Orden de las filas de liquidación: intereses acreedores, retención, comisión de mantenimiento, intereses deudores, comisión de descubierto.
- **Cuenta de crédito:** el saldo dispuesto se escribe en positivo. Números deudores = mín(saldo, límite) × días; números excedidos = (saldo − límite) × días. Saldo medio = suma de números deudores ÷ días del período (427.450 ÷ 31 = 13.788,71). Comisión de no disposición = (límite − saldo medio) × tipo ÷ 100. Comisión de excedidos fija si hubo excedido. Los gastos iniciales (estudio, notario) son un movimiento más.
- Saldo final comprobado: cuenta corriente −1.068,80 €; cuenta de crédito 20.313,79 €.
- **Erratas del libro (p. 96):** la hoja de cálculo da 6,13 € de intereses excedidos (usa 360 días) y no carga la comisión de excedidos (20.303,87 €). Finan-Rey sigue el texto: 6,05 € y 20.313,79 €.

**Variantes que elige el profesorado:**
- cuenta corriente o cuenta de crédito;
- **fecha valor:** dada en el enunciado (por defecto) o deducida por el alumnado a partir del relato, como en el libro (cheque de otra entidad, adeudos, devoluciones). En los dos casos el alumnado ordena las filas por fecha valor;
- número de movimientos: de 4 a 10;
- con o sin saldos deudores (números deudores);
- en las de crédito, con o sin excedido.

### 3.4 Bloque 4 · Rentas financieras

El profesorado decide qué tipos de renta se trabajan:
- **Pospagable o prepagable**;
- **inmediata, diferida o anticipada**;
- **temporal o perpetua**;
- **qué se calcula:** valor actual, valor final o el término (la cuota);
- **períodos anuales o fraccionados** (mensuales, trimestrales…), con tanto equivalente.

**Lo que rellena el alumnado:** el tanto del período (si es fraccionada), el factor o valor de la renta si el libro lo calcula aparte, y el resultado final. **[propuesta]**

Las rentas variables (en progresión geométrica o aritmética) quedan fuera de la primera versión, porque son más propias de Gestión Financiera de 2º GS. **[propuesta]**

### 3.5 Bloque 5 · Préstamos

Términos del libro (tema 9): **término amortizativo** (aⱼ, lo que se paga), **cuota de interés** (Iⱼ), **cuota de amortización o capital amortizado en el período** (Aⱼ), **total amortizado** (Mⱼ) y **capital vivo o pendiente** (Cⱼ). Finan-Rey usa estos nombres, nunca «cuota» a secas, para no confundir término y cuota de amortización.

El profesorado elige:
- **sistema de amortización:** francés (términos constantes), italiano (cuotas de amortización constantes), americano y simple (reembolso único de principal e intereses);
- **tipo de interés dado como** efectivo anual o nominal (TIN) con frecuencia k (mensual, trimestral, semestral). El alumnado pasa al efectivo del período: iₖ = (1 + i)^(1/k) − 1, o iₖ = jₖ / k;
- **carencia** (opción del profesorado, desactivada por defecto): total (no se paga nada y los intereses se suman al capital) o parcial (solo se pagan intereses), durante los períodos que se indiquen;
- **tipo variable:** cuadro hasta la revisión, capital vivo, nuevo tipo (euríbor + diferencial) y nuevo término para los pagos que quedan;
- **amortización anticipada:** sin ella, parcial manteniendo el plazo (cambia el término), parcial manteniendo el término (cambia el plazo) o total; con o sin comisión sobre el importe cancelado;
- **TAE y coste efectivo (CEA):** con comisiones iniciales (TAE) y además gastos a terceros (CEA). Se resuelve como el libro, con la función TASA de la hoja de cálculo o la calculadora; Finan-Rey solo corrige el resultado;
- **comparar ofertas:** tipo efectivo anual de cada una, o término de cada una;
- **número de períodos:** hasta 12 filas en el cuadro, para que se pueda hacer en clase. Con más pagos (p. ej. 60 mensualidades) se pide el cuadro hasta la revisión o hasta la anticipada. **[propuesta]**

**Lo que rellena el alumnado:** el tipo del período, el término (cuando hay que calcularlo) y el cuadro de amortización con la fila de totales:

```
Período (k) | Término amortizativo | Cuota de interés | Capital amortizado en el período | Total amortizado | Capital vivo o pendiente
```

Con amortización anticipada: el capital vivo en ese momento (por el cuadro o con Cⱼ = a · [1 − (1 + i)^−(n−j)] / i), la comisión y el importe pagado (50.000 + 2 % = 51.000 €), el nuevo capital vivo, el nuevo término o el nuevo plazo, y el cuadro desde ese período.

**Convenciones del libro** (ejemplos de las páginas 160–174, comprobados con el motor):
- El último término se ajusta para que el capital vivo quede en 0,00.
- Los cuadros del libro salen de una hoja de cálculo que no redondea entre filas. Quien rellena a mano redondea cada casilla y puede diferir en 1–3 céntimos al cabo de varias filas (EJEMPLO: 311.224,16 en el libro, 311.224,14 fila a fila). La corrección con arrastre compara cada fila con la anterior del propio alumno y con ±1 céntimo, así que valen las dos formas.
- Tipos del período: el libro escribe el tanto por uno con 9 decimales (0,007668183). Finan-Rey pide el tanto por ciento con 4 (0,7668 %) y acepta el término calculado con el exacto (2.718,88) o con el redondeado (2.718,86).
- La TAE, el CEA y los tipos efectivos anuales de una comparación son resultados finales: se piden con **2 decimales** en tanto por ciento, como el libro (11,35 %, 11,56 %, 13,72 %), con tolerancia ±0,005.
- Comprobados: francés 60.000 al 7,75 % en 3 años (23.177,06); italiano (24.650 / 23.100 / 21.550); americano (64.650); simple (75.059,05); EJEMPLO con anticipada (69.569,24 → 49.640,24); EJEMPLO y EJEMPLO (2.718,88 y 2.748,71); EJEMPLO (6.764,54 → 6.852,46); EJEMPLO (399.378,94 → 29.647,82); EJEMPLO (5.679,54; TAE 11,56 %; CEA 13,72 %).

### 3.6 Niveles de ayuda y ejercicios de identificar (decidido por la responsable)

Criterio general: **el libro es la referencia de nombres, fórmulas y redondeo**, para que el alumnado vea lo mismo en clase y en Finan-Rey; nos separamos de él cuando otra opción es mejor para aprender.

Cada bloque tiene **tres niveles**, que el profesorado abre por separado:
1. **Paso a paso:** ejercicios cortos de una sola destreza (solo la fila de cobros a partir de las ventas; solo una fila del método hamburgués; solo una fila del cuadro de amortización). Rápidos y repetibles.
2. **Guiado:** el ejercicio completo con los cálculos intermedios separados en casillas propias (en el presupuesto, cobro al contado y cobro aplazado en filas distintas, como en las tablas intermedias del libro). Con pistas.
3. **Como en el examen:** el cuadro tal cual, sin pistas ni explicaciones. Tareas y exámenes usan siempre este nivel.

**Tamaño por defecto, corto:** presupuesto de 6 meses, cuentas de unos 8 movimientos, cuadros de 4 a 6 períodos. El ejercicio largo del libro queda como opción.

**Ejercicios de identificar:** además de calcular, ejercicios rápidos de elegir (qué fórmula o sistema aplicar, qué fecha valor corresponde, en qué situación está un mes del presupuesto y qué financiación conviene). Van en el nivel paso a paso y en el minijuego «Cazador de errores».

### 3.7 Qué abre el profesorado

Funciona como «abrir bloques al grupo» de meca-rey:
- Una pantalla con los cinco bloques. Dentro de cada uno, sus niveles, tipos y variantes, con casillas para marcar.
- Lo marcado aparece al alumnado en su pantalla de práctica.
- Por defecto, todo cerrado; el profesorado abre lo que va explicando. **[propuesta]**

---

## 4. Cómo se generan los ejercicios

Cada tipo de ejercicio tiene un **generador**, una «receta» que:
1. **Se inventa los datos** dentro de rangos realistas: importes redondos o casi redondos, tipos de interés creíbles, fechas dentro del curso, nombres de empresas ficticias. Los rangos se eligen para que los resultados sean razonables: sin préstamos con cuotas negativas, sin tiempos de 0 días ni saldos absurdos.
2. **Calcula la solución completa** con las reglas del libro, guardando todos los pasos y casillas.
3. **Escribe el enunciado** en español, con el estilo del libro.

Cada ejercicio se genera a partir de una **semilla**, un número. Con la misma semilla y las mismas variantes se obtiene exactamente el mismo ejercicio. Así:
- se puede repetir un ejercicio;
- el profesorado puede volver a ver cualquier examen tal como lo vio el alumno;
- el servidor puede corregir un examen sin guardar la solución en el navegador.

Para que no se repitan ni se aprendan de memoria:
- los datos cambian siempre;
- el **enunciado** tiene varias redacciones y contextos (tienda, taller, despacho…) que se eligen al azar. **[propuesta]**

### 4.1 Redondeo

- Todos los **importes** se dan y se piden con **dos decimales**.
- **Cada importe que escribe el alumno se redondea al céntimo, y los cálculos siguientes usan el valor redondeado**, igual que en papel. Por ejemplo, los intereses de una fila del cuadro de amortización se calculan sobre el capital pendiente ya redondeado de la fila anterior.
- Los factores intermedios que no se escriben (como (1 + i)ⁿ) no se redondean.
- Redondeo «al más próximo; el medio céntimo, hacia arriba». **[propuesta]**
- Los **tipos de interés** que el alumno usa después (tantos equivalentes del período) se piden en tanto por ciento con **4 decimales**, porque con 2 se pierde demasiada precisión. Los que son resultado final (TAE, CEA, efectivo anual para comparar ofertas) se piden con **2 decimales**, como en el libro, con tolerancia ±0,005.
- **Los cálculos siguientes se dan por buenos tanto si el alumno usa el tipo exacto como si usa el que ha escrito redondeado.** La casilla se acepta si coincide, con la tolerancia del apartado 5.3, con cualquiera de las dos versiones. Así no se penaliza a quien trabaja con el valor de la memoria de la calculadora ni a quien copia el redondeado. **[propuesta]**
- Los **días** son números enteros.

---

## 5. La pantalla de práctica y la corrección

### 5.1 La pantalla de práctica

```
┌───────────────────────────────────────────────────────────────┐
│ Bloque 5 · Préstamos · Francés con amortización anticipada    │
├───────────────────────────────────────────────────────────────┤
│ ENUNCIADO                                                     │
│ La empresa Talleres Ebro, S. L. pide un préstamo de           │
│ 24.000,00 € a 6 años al 5 % anual...                          │
├───────────────────────────────────────────────────────────────┤
│ Cuota anual: [ 4.728,42 ] ✓                                   │
│                                                               │
│ Período | Cuota    | Intereses | Amortización | Pendiente     │
│    1    | 4.728,42 | 1.200,00  | 3.528,42     | 20.471,58     │
│    2    | [      ] | [       ] | [          ] | [         ]   │
│   ...                                                         │
├───────────────────────────────────────────────────────────────┤
│ [Comprobar]  [Pista]  [Ver solución]  [Ejercicio nuevo]       │
└───────────────────────────────────────────────────────────────┘
```

- **Casillas con formato español:** se escribe con coma decimal y el punto de los miles es opcional («4728,42» y «4.728,42» valen igual). Se acepta también el punto como decimal cuando no hay duda.
- **Comprobar:** en práctica, cada casilla se pone en verde o en rojo al comprobar. Se puede comprobar una casilla, una fila o todo. **[propuesta]**
- **Pista:** muestra la fórmula o el razonamiento de la casilla seleccionada, con la notación del libro. Usar pistas no impide aprobar el ejercicio, pero da menos experiencia. **[propuesta]**
- **Explicación del error** (decidido por la responsable): cuando una casilla está mal, Finan-Rey busca el **fallo típico** que da exactamente ese número y lo dice en una frase. Por ejemplo, «has dividido entre 360 y el ejercicio es de año civil», «te falta el 60 % de las ventas del mes anterior», «has contado el primer día», «has usado el tipo nominal sin pasarlo al mensual». Cada generador declara sus fallos típicos, cada uno como un cálculo alternativo con su frase. Si ninguno coincide, solo se marca en rojo.
- **Ver cómo se calcula:** en una casilla, muestra la fórmula con los números del propio alumno (los de las casillas de las que depende). Da menos experiencia, como la pista.
- En los niveles «Como en el examen», en tareas y en exámenes no hay pistas, explicaciones ni «Ver cómo se calcula».
- **Ver solución:** muestra la solución completa. El ejercicio queda como «visto», sin experiencia. **[propuesta]**
- **Calculadora en pantalla:** una calculadora sencilla con potencias, porque en clase se usa calculadora. El alumno también puede usar la suya. **[propuesta]**
- La práctica se corrige en el navegador y se guarda al terminar cada ejercicio, porque no cuenta para la nota (como en meca-rey).

### 5.2 Corrección con arrastre

Un error en una casilla no debe arrastrar todas las siguientes. Cuando una casilla depende de otras que el alumno ya ha escrito, **se corrige con los valores del propio alumno**. Ejemplos:
- En el presupuesto, si el saldo final de enero está mal, el saldo inicial de febrero se da por bueno si coincide con ese saldo final equivocado. El saldo final de febrero se corrige con sus propios totales.
- En el cuadro de amortización, si los intereses del período 2 están mal, el capital pendiente se corrige a partir de su cuota y sus intereses.
- En la cuenta corriente, los números comerciales de una fila se corrigen con el saldo y los días que ha escrito el alumno en esa fila.

La casilla del error original queda en rojo y las siguientes, si son coherentes, en verde. Así se ve el fallo exacto y solo se penaliza una vez.

**La corrección con arrastre se aplica en la práctica y también en los exámenes** (decidido por la responsable).

Los datos del enunciado nunca se corrigen con arrastre: si el alumno copia mal un dato, las casillas que lo usan están mal.

### 5.3 Tolerancia

Una casilla está bien si coincide con la solución **al céntimo**. Se admite una diferencia de **±0,01 €** para absorber diferencias de redondeo en cadenas largas. **[propuesta]** En los tipos de interés, ±0,0001 puntos porcentuales; en los que se piden con 2 decimales (TAE, CEA, efectivo anual de una comparación), ±0,005. El motor necesitará una tolerancia por casilla (plan 3). **[propuesta]**

### 5.4 Puntuación de un ejercicio

- **Nota del ejercicio = 10 × puntos / casillas evaluables**, con dos decimales. Una casilla correcta vale 1 punto.
- **Casillas correctas por arrastre:** el profesorado elige si valen **lo mismo que una correcta** (opción por defecto) o **algo menos**, con el porcentaje que decida (por ejemplo, el 50 %). Esto se fija para el grupo y se puede cambiar en cada examen. **[propuesta: dónde se elige y el formato en porcentaje]**
- Todas las casillas valen lo mismo. Excepción: en los ejercicios cortos (bloques 2 y 4), el resultado final vale lo mismo que la suma de los pasos intermedios, para que el resultado pese. **[propuesta]**

---

## 6. Exámenes y nota

Igual que en meca-rey (diseño de meca-rey, apartados 5.3 y 5.4), con estos cambios:

- **El profesorado crea un examen** eligiendo:
  - uno o varios **tipos de ejercicio** con sus variantes, y cuántos de cada uno;
  - el **peso** de cada ejercicio en la nota del examen (por defecto, todos igual);
  - el **tiempo máximo**, cuándo está disponible, y si se ve la nota al entregar.
- **Por defecto, cada alumno recibe ejercicios distintos** (semillas distintas), del mismo tipo y dificultad. Así no se puede copiar. El profesorado puede elegir **el mismo ejercicio para todo el grupo** (una sola semilla), por ejemplo para corregirlo después en la pizarra.
- **El servidor genera el examen y lo corrige.** El navegador del alumno recibe el enunciado y las casillas vacías, nunca la solución. Al entregar, una función del servidor vuelve a generar el ejercicio con su semilla y corrige con las mismas reglas que la práctica.
- **En examen no hay comprobar, ni pistas, ni ver solución.** La calculadora en pantalla sí está. **[propuesta]**
- El alumno puede ir guardando y se entrega solo al acabarse el tiempo, como en meca-rey.
- **Un solo intento**; el profesorado puede reabrirlo.
- **Se corrige con arrastre**, igual que la práctica (apartado 5.2): un error solo se penaliza una vez.
- **Nota del examen** = media ponderada de las notas de sus ejercicios (apartado 5.4).
- **Nota de la evaluación:** media, mejor nota, última nota o media ponderada de los exámenes y las tareas, como en meca-rey.

### 6.1 Tareas (idea tomada de conta-rey)
- Hay tres formas de practicar: **libre** (lo que el alumno quiera de lo abierto), **por bloques** y **tareas**. **Para la nota solo cuentan las tareas y los exámenes.**
- Una **tarea** la pone el profesorado: tipos de ejercicio y variantes, cuántos ejercicios, fecha límite y peso en la nota de la evaluación.
- A diferencia del examen, en una tarea no hay límite de tiempo, se puede guardar y seguir otro día y se entrega cuando el alumno quiere, antes de la fecha límite. Sin pistas ni ver solución. **[propuesta]**
- Se generan y se corrigen en el servidor, como los exámenes, con el mismo arrastre.
- Una tarea no entregada a tiempo aparece como «No entregada», como el «No presentado» de los exámenes.
- El profesorado ve cada examen corregido, casilla a casilla, y puede corregir la nota a mano con motivo (queda en el registro de cambios).
- Desaparece la configuración de nota por pulsaciones y su simulador, y los valores por defecto del administrador para la nota.

---

## 7. Motivación

Se conserva todo lo de meca-rey (experiencia, niveles, racha, trofeos, objetivos del profesorado, celebraciones, ranking, minijuegos) con **temática financiera en todo**.

### 7.1 Experiencia (XP)
- Cada casilla correcta da experiencia. Terminar un ejercicio con todo bien, más.
- Las pistas reducen la experiencia del ejercicio; «ver solución» la deja en cero. **[propuesta]**
- Los minijuegos también dan experiencia, pero **menos que los ejercicios y con un tope diario** que fija el profesorado (idea de conta-rey).
- **La experiencia se calcula en el servidor** a partir de lo guardado, para que no se pueda inflar desde el navegador (idea de conta-rey).
- **Mejor marca por bloque**: la mejor nota de práctica de cada bloque, que se ve en el inicio y en la ficha del alumno.
- La **carrera** de meca-rey (avanzar hacia el 10 según la nota estimada) se sustituye por una **«barra de ahorro»** que se llena según la media de los últimos ejercicios del bloque que se esté trabajando. **[propuesta]**

### 7.2 Avatar y ascensos: de la hucha al rascacielos del banco

Como conta-rey ya usa una empresa que crece (puesto, tienda, almacén, cadena), **Finan-Rey usa una temática bancaria** (decidido por la responsable). El alumno asciende por experiencia y cada ascenso puede traer una fase nueva del avatar. Empieza por una **hucha**.

| Ascenso | Experiencia **[propuesta]** | Fase del avatar |
|---|---|---|
| Ahorrador/a | 0 | 1. La hucha |
| Cajero/a | 300 | 2. La caja fuerte |
| Gestor/a de cuentas | 900 | 3. La sucursal bancaria |
| Analista financiero/a | 2.000 | 3. La sucursal bancaria (con mejoras) |
| Tesorero/a | 4.000 | 4. El rascacielos del banco |

- El nombre del ascenso se muestra en femenino o masculino según elija el alumno en su avatar, como en meca-rey.
- **Colores**, que pintan la hucha, la caja fuerte, la fachada…
- **Mejoras por fase**, todas financieras: monedas de oro, billetes, lingotes, rueda de combinación, cajero automático, rótulo luminoso, pantalla de bolsa, helipuerto…
- **Pegatinas de texto** sin el nombre del centro: «Ahorro», «Cuadra al céntimo», «Inversión», «Magnate»…
- Galería, «siguiente mejora» y presentación especial al ascender o cambiar de fase, como en meca-rey.

La lista concreta de piezas queda en manos de quien lo programe, siempre con temática bancaria.

### 7.3 Trofeos
Unos 30, ligados a la práctica **[propuesta]**. Por ejemplo: «Presupuesto cuadrado», «10 liquidaciones sin error», «Maestro del francés», «Sin pistas», «Racha de 5 días», «Cazador de errores», un trofeo por bloque completado.

### 7.4 Retos, ranking y competición
- **Retos del profesorado**: los objetivos con premio de meca-rey.
- **Competición opcional y desactivada por defecto** (idea de conta-rey). Si el profesorado la activa, **solo compara la mejora** semanal (casillas correctas y precisión), nunca la nota absoluta.

### 7.5 Minijuegos

Tres minijuegos cortos que entrenan lo que más falla en los ejercicios largos:
1. **¿Cuántos días?** Dos fechas y hay que escribir los días que hay entre ellas, cada vez más rápido. Respeta el año comercial o civil del grupo. Sirve para cuentas corrientes y descuento.
2. **Interés exprés.** Capital, tipo y tiempo; hay que escribir el interés simple antes de que se acabe el tiempo.
3. **Cazador de errores.** Una tabla (cuadro de amortización, liquidación o presupuesto) con una casilla mal: hay que encontrarla.

Los minijuegos solo usan los bloques que el profesorado ha abierto. **[propuesta]**

---

## 8. Seguimiento del profesorado

Igual que en meca-rey (panel, ficha del alumno, «En clase ahora», exportación a Excel), adaptado:
- **Ficha del alumno:** ejercicios hechos por bloque, nota media, precisión, pistas usadas y últimas prácticas, que se pueden abrir para ver las casillas.
- **«En clase ahora»:** quién está conectado, en qué ejercicio está y cuántas casillas lleva bien y mal.
- **Mapa de errores** (nuevo): para cada tipo de ejercicio, qué casillas o pasos falla más el grupo. Por ejemplo: «el 60 % falla los días de la fila 3», «el 40 % se olvida de la retención». **[propuesta]**

---

## 9. Aspecto visual

El mismo sistema visual de meca-rey (temas, tipografías, accesibilidad) con colores y dibujos propios de Finan-Rey, para distinguir las dos aplicaciones a primera vista. **Colores de marca en tonos azules** (decidido por la responsable: conta-rey usa tonos verdes): azul marino `#0F2A4D` en cabeceras, azul `#1B5EAB` en botones y acentos, fondo `#F3F5F8`, y dorado `#E3B341` para monedas y la barra de ahorro. El verde y el rojo se reservan para indicar casilla correcta o incorrecta, como en los bocetos. Las tablas deben poder usarse con teclado: el tabulador pasa a la casilla siguiente y la tecla Intro comprueba. **[propuesta]**

---

## 10. Cómo se construye

### 10.1 Enfoques considerados

**Cómo nace el repositorio**

| Enfoque | Ventajas | Inconvenientes |
|---|---|---|
| **A1. Copiar meca-rey entero y sustituir lo de mecanografía** ✅ elegido | Lo más rápido. Conserva lo ya probado: cuentas, permisos, grupos, notas, Excel, motivación, vista en directo y las pruebas automáticas | Las mejoras de una aplicación no pasan solas a la otra |
| A2. Una base común para meca-rey, conta-rey y Finan-Rey | Una mejora llega a las tres | Obliga a reorganizar meca-rey ahora; retrasa Finan-Rey semanas sin que se note en clase |
| A3. Empezar de cero | Nada que adaptar | Más lento; repite trabajo ya hecho |

**De dónde salen los ejercicios**

| Enfoque | Ventajas | Inconvenientes |
|---|---|---|
| **B1. Generadores automáticos con semilla** ✅ elegido | Ejercicios ilimitados y distintos para cada alumno, sin trabajo del profesorado; cualquier examen se puede volver a generar | Hay que programar y comprobar cada tipo de ejercicio con cuidado |
| B2. Banco de ejercicios escritos por el profesorado | Control total del enunciado | Se acaban, se copian y cuesta muchas horas prepararlos; va contra lo que se busca |

La responsable eligió **A1 + B1**.

### 10.2 Decisiones técnicas
- **Repositorio nuevo y privado** `suruca1122/finan-rey`, creado a partir de una copia del código de meca-rey. **[propuesta: el nombre]**
- **Las mismas tecnologías que meca-rey:** React, TypeScript y Vite, publicado en Cloudflare Pages; Supabase (PostgreSQL, cuentas y funciones del servidor) en Frankfurt, en un **proyecto de Supabase nuevo** y separado del de meca-rey. Ambos en plan gratuito.
  - El plan gratuito de Supabase permite **dos proyectos activos por organización**. Hoy la cuenta tiene uno, así que cabe Finan-Rey. Si más adelante conta-rey u otra aplicación necesitara uno más, habría que usar otra organización de Supabase (también gratuita).
- **Se elimina** lo exclusivo de mecanografía: lecciones, textos, pantalla de escritura, cálculo de pulsaciones, tablas de nota por pulsaciones, precisión mínima y minijuegos de teclear.
- **Motor de ejercicios compartido entre la web y el servidor**, como el motor de corrección de meca-rey (`supabase/functions/_shared/engine.ts`): el mismo código genera y corrige en el navegador (práctica) y en las funciones del servidor (exámenes).
- **Cálculos con céntimos enteros** para los importes, y nunca con números decimales del ordenador, para evitar errores de redondeo. **[propuesta]**
- **Generador de números aleatorios con semilla**, el mismo en la web y en el servidor.
- **Exámenes:** las funciones `exam-start` y `exam-submit` se adaptan. `exam-start` elige la semilla, la guarda y envía el enunciado sin solución. `exam-submit` vuelve a generar el ejercicio, corrige y guarda la nota.
- **Se guarda de cada ejercicio:** tipo, variantes, semilla, ajustes del grupo (año comercial o civil), lo que escribió el alumno y la nota. No hace falta guardar la solución, porque se regenera.
- **Si un generador cambia** después de haber exámenes, los exámenes antiguos deben seguir viéndose igual. Cada generador lleva un número de versión que se guarda con el ejercicio, y las versiones antiguas no se borran. **[propuesta]**

### 10.3 Límites del plan gratuito
Los mismos que meca-rey (diseño de meca-rey, apartado 10.3). Finan-Rey guarda menos datos por ejercicio que meca-rey (no hay registro de pulsaciones), así que cabe con margen.

### 10.4 Comprobación con el libro
- **Cada tipo de ejercicio** tiene pruebas automáticas con **ejemplos resueltos del material de referencia**: con los datos del libro, el generador debe dar exactamente las mismas cifras que la solución del libro.
- Además, pruebas de que los datos generados son siempre razonables (miles de semillas sin resultados absurdos) y de que la corrección con arrastre funciona.
- Para esto hace falta que **la responsable facilite ejemplos resueltos del libro** de cada bloque (apartado 13).

---

## 11. Qué queda en manos de quien lo programa
- La organización interna del código, las tablas de la base de datos y los nombres.
- Los rangos concretos de datos de cada generador, siempre realistas y comprobados con el libro.
- Las redacciones de los enunciados, en español correcto y con lenguaje inclusivo, como en meca-rey.
- El diseño fino de los minijuegos, del avatar y de las animaciones.
- La lista concreta de trofeos y piezas de avatar.
- Adaptar la guía de instalación de meca-rey a Finan-Rey.

## 12. Orden de construcción sugerido
1. **Repositorio nuevo:** copia de meca-rey, cambio de nombre y quitar lo de mecanografía; proyecto de Supabase nuevo; módulo del grupo.
2. **Motor de ejercicios:** semilla, céntimos, redondeo, formato español, corrección con arrastre.
3. **Bloque 1 (presupuesto)** con su pantalla de práctica. Es la prioridad número uno de la responsable y sirve para probar las tablas.
4. **Abrir bloques al grupo** y ajustes del grupo (año comercial o civil).
5. **Bloques 2 a 5**, en este orden.
6. **Exámenes y nota** en el servidor.
7. **Seguimiento:** ficha, «En clase ahora», mapa de errores y Excel.
8. **Motivación:** experiencia, avatar de la hucha al rascacielos, trofeos, ranking.
9. **Minijuegos.**

Dentro del orden anterior, las **tareas** (apartado 6.1) van con los exámenes y los **valores del centro** con los ajustes del grupo.

Después de la primera versión, cada uno con su plan:
- **Enunciados como documentos reales** (idea de conta-rey): extracto bancario para la cuenta corriente, letra de cambio para el descuento, oferta del banco para el préstamo y nóminas para el presupuesto. El profesorado elige si salen como documento, como enunciado o de las dos formas.
- **Biblioteca de ejercicios del profesorado:** guardar un ejercicio generado (su tipo, variantes y semilla) para reutilizarlo en práctica, tareas o exámenes, o ponerlo igual a todo el grupo.
- PIAC (1º GS) y Gestión Financiera (2º GS), con sus propios bloques sobre el mismo motor; rentas variables; negociación de remesas de efectos.


## 13. Preguntas pendientes para la responsable
- Ejemplos resueltos del material de referencia para cada bloque (fotos o páginas), para comprobar que las soluciones coinciden. **Recibidos:** presupuesto (bloque 1), liquidación de cuentas (bloque 3) y préstamos (bloque 5). Faltan capitalización y descuento, y rentas.
- En rentas, si el alumnado usa solo la fórmula o también tablas financieras. Por defecto, solo la fórmula. **[propuesta]**
