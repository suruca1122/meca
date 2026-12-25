# Rentas variables y módulos PIAC y GF: diseño

Fecha: 26-12-2026 · Estado: para aprobar (revisado).
Spec principal: `docs/superpowers/specs/2026-12-10-finan-rey-design.md` (apartados 3.4 y 12).

## 1. Para qué

El alumnado de **Gestión Financiera (2.º GS)** trabaja rentas variables, en progresión aritmética y geométrica. Finan-Rey solo tiene rentas constantes y solo deja crear grupos de OAGT.

La responsable quiere **un solo catálogo para todos los grupos**: cualquier grupo puede usar cualquier ejercicio. Cada módulo nace con **su temario abierto al alumnado** y lo demás cerrado. El profesorado puede abrir o cerrar lo que quiera.

### Qué se considera un éxito
- Un grupo de GF nace con sus ejercicios abiertos, rentas variables incluidas, sin que el profesorado tenga que hacer nada.
- Las soluciones salen con las **fórmulas directas** que se usan en clase (apartado 4).
- Los grupos y los ejercicios de rentas constantes que ya existen no cambian.

### Qué no es
- No es el módulo de GF completo: solo abre la puerta (crear grupos de GF y sus valores por defecto) y añade las rentas variables. Los demás bloques de GF vendrán con su propio diseño.
- No añade todavía lo que PIAC pide y Finan-Rey no tiene (apartado 6); solo abre PIAC con los bloques que ya existen.
- No incluye la biblioteca de ejercicios, que está aplazada (`2026-12-26-finan-rey-biblioteca-notas.md`).

### Lo que lo convertiría en un fracaso aunque funcione
- Que una solución no coincida con la fórmula directa de clase.
- Que cambie un ejercicio de rentas constantes ya practicado o puesto en un examen: misma semilla y mismos ajustes, otro ejercicio.
- Que un grupo de OAGT que ya existe empiece a ver ejercicios que no ha abierto.

## 2. Decisiones de la responsable
- Las rentas variables son para 2.º GS.
- Todos los grupos tienen todo el catálogo. Lo de su temario, **abierto al alumnado desde que se crea el grupo**; lo demás, cerrado.
- Resolución con **fórmula directa**, como estas:
  - geométrica: V₀ = a₁ · [1 − qⁿ(1+i)⁻ⁿ] / (1 + i − q);
  - aritmética: V₀ = (a₁ + d/i + d·n) · aₙ¬ᵢ − d·n/i.
- Visto bueno al contenido del apartado 4: qué rentas, qué se calcula y qué ejercicios.
- **Enfoque elegido:** las rentas variables van aparte y reutilizan piezas. Las rentas constantes no se tocan (apartado 7).

## 3. Valores por módulo

### Qué cambia
- **Crear grupo:** el diálogo deja elegir **OAGT**, **PIAC** y **GF**. El número se asigna solo, como hoy («PIAC 1», «GF 1»…).
- **«Valores del centro» (Administración):** deja elegir **OAGT**, **PIAC** y **GF**.
- **Al crear un grupo** se siguen copiando los valores de su módulo; este mecanismo ya existe (trigger `copy_module_exercise_defaults`). Lo nuevo es que los valores de cada módulo traen ya una lista de ejercicios abiertos.

### Valores que trae cada módulo de entrada
Se cargan con una migración, solo en los módulos cuyos valores siguen vacíos, como ahora en producción (`{}`):

| Módulo | Ejercicios abiertos | Ajustes |
|---|---|---|
| OAGT | Todos los de hoy, de los cinco bloques. Sin las rentas variables. | Los de siempre. |
| PIAC | Capitalización y descuento, presupuesto de tesorería y liquidación de cuentas corrientes y de crédito. | Los de siempre. |
| GF | Capitalización y descuento, rentas constantes, rentas variables y préstamos. | Rentas: aritmética y geométrica. |

- Administración puede cambiar estos valores después en «Valores del centro», sin tocar el programa.
- **Los grupos que ya existen no cambian.** Sus ajustes ya están copiados y nadie los toca.
- **Mi decisión:** el `level` de los grupos de PIAC y de GF es `superior`.

## 4. Rentas variables

### Qué rentas
- **Progresión aritmética:** cada término suma `d` € al anterior.
- **Progresión geométrica:** cada término se multiplica por la razón `q`.
- **Combinaciones, como en las constantes:**
  - pospagable o prepagable;
  - inmediata, diferida o anticipada;
  - temporal o perpetua;
  - anual o fraccionada.
- **Fraccionada:** el término varía cada período y el tipo del período se obtiene con el tanto equivalente, igual que en las constantes.
- **Perpetua:** la geométrica solo si q < 1 + i; la aritmética, siempre. No hay valor final de una perpetua.
- **Mi decisión sobre el sentido de la variación:** crecientes casi siempre. Alguna vez decrecientes: d negativa, o q < 1. Ningún término puede quedar ≤ 0.

### Qué se calcula
- el **valor actual** V₀;
- el **valor final** Vₙ, solo si es temporal;
- el **primer término** a₁, conocido V₀ o Vₙ, y d o q.

### Fórmulas (pospagable, inmediata)
**Geométrica**
- V₀ = a₁ · [1 − qⁿ(1+i)⁻ⁿ] / (1 + i − q). Si q = 1 + i: V₀ = n · a₁ / (1 + i).
- Vₙ = a₁ · [(1+i)ⁿ − qⁿ] / (1 + i − q). Si q = 1 + i: Vₙ = n · a₁ · (1+i)ⁿ⁻¹.
- Perpetua: V₀ = a₁ / (1 + i − q).

**Aritmética**
- V₀ = (a₁ + d/i + d·n) · aₙ¬ᵢ − d·n/i.
- Vₙ = (a₁ + d/i) · sₙ¬ᵢ − d·n/i.
- Perpetua: V₀ = (a₁ + d/i) / i.

**Prepagable, diferida y anticipada**
- **Prepagable:** el resultado se multiplica por (1 + i).
- **Diferida y anticipada:** el valor se mueve d períodos con (1 + i)⁻ᵈ o (1 + i)ᵈ, como en las constantes.
- **Primer término:** se despeja a₁ de la misma fórmula.

El generador nunca produce q = 1 + i exacto. El caso se documenta y se prueba en el modelo, por si un ejercicio de la biblioteca lo usa en el futuro.

### Ejercicios nuevos

| Nivel | Identificador | Título |
|---|---|---|
| Paso a paso | `rentas.variable.terminos` | Los términos de una renta variable |
| Paso a paso | `rentas.variable.factor` | El factor de una renta variable |
| Guiado | `rentas.variable.actual.guiado` | Valor actual de una renta variable, guiado |
| Guiado | `rentas.variable.final.guiado` | Valor final de una renta variable, guiado |
| Guiado | `rentas.variable.primero.guiado` | Primer término de una renta variable, guiado |
| Examen | `rentas.variable.actual` | Valor actual de una renta variable |
| Examen | `rentas.variable.final` | Valor final de una renta variable |
| Examen | `rentas.variable.primero` | Primer término de una renta variable |

**Qué rellena el alumnado**
- **Los términos:** a₂, a₃ y el último término aₙ.
- **El factor:** el tipo del período y el factor de la fórmula. En la geométrica es [1 − qⁿ(1+i)⁻ⁿ] / (1 + i − q); en la aritmética, aₙ¬ᵢ y el corchete.
- **Guiado:**
  - el tipo del período, si es fraccionada;
  - n, si es temporal;
  - las piezas de la fórmula: en la geométrica, qⁿ, (1+i)⁻ⁿ (o (1+i)ⁿ), el numerador y el denominador; en la aritmética, aₙ¬ᵢ o sₙ¬ᵢ, a₁ + d/i (+ d·n) y d·n/i;
  - el valor propio, si es diferida o anticipada;
  - el resultado.
  - Cada casilla con su pista y sus errores típicos. Ejemplos: usar qⁿ⁻¹ en lugar de qⁿ, olvidar el (1 + i) de la prepagable, restar d·n/i sin dividir.
- **Examen:** el tipo del período (si es fraccionada), n y el resultado.

**Corrección (decidido con la responsable).**
- qⁿ, (1+i)⁻ⁿ o (1+i)ⁿ, el numerador, el denominador y el factor: 4 decimales, con una diferencia admitida de 0,0001, como el factor de las rentas constantes.
- d/i, d·n/i y el corchete a₁ + d/i (+ d·n): euros con céntimos.
- Cada casilla se corrige con lo que el alumno o la alumna escribió en las anteriores (arrastre), así que redondear no quita puntos.
- La solución que se enseña usa las piezas **sin redondear** (se muestran con 4 decimales), igual que el factor de las rentas constantes. Se admite también el resultado que sale de las piezas redondeadas que escribió el alumno o la alumna.
  - Motivo, visto en los ejemplos resueltos: con el numerador y el denominador redondeados a 4 decimales, una geométrica de 2.000 € a 5 años (q = 1,03, i = 5 %) da 9.170,00 € en lugar de 9.167,84 €. Dar por buena la solución redondeada como única enseñaría un resultado 2 € desviado; con el arrastre, las dos se aceptan.
  - Las pruebas de equivalencia comparan el valor exacto con la suma término a término, al céntimo.

**Mi decisión: mismo bloque.** Las rentas variables van en el bloque `rentas`, no en uno nuevo.
- El trofeo «Rentista» y «bloque completado» cuentan también los ejercicios variables que estén abiertos.
- Mi decisión: una perpetua aritmética siempre es creciente (d > 0).

### Ajuste nuevo del grupo
- En «Opciones de las rentas», una casilla por progresión: **«Progresión aritmética»** y **«Progresión geométrica»**. Por defecto, las dos.
- Las demás opciones de las rentas (pospagable o prepagable, diferimiento, duración, frecuencia y tipo dado) valen también para las variables.
- **Mi decisión:** «constante» no va en este ajuste. Las rentas constantes y las variables son ejercicios distintos del catálogo, y se abren o se cierran como cualquier ejercicio. En el diálogo avancé un ajuste «Variación» con «constante»; lo cambio por esto, que da lo mismo sin duplicar la lista de ejercicios abiertos.

## 5. Lo que no cambia
- **Los ejercicios de rentas constantes:**
  - siguen con el mismo generador, los mismos textos y la misma versión (`RENTAS_VERSION`);
  - las prácticas guardadas y los exámenes ya creados salen igual.
- **El resto de pantallas:** los exámenes, las tareas, el seguimiento, la motivación y los minijuegos usan el catálogo como hoy, así que verán los ejercicios nuevos sin cambios. Los minijuegos no usan las rentas.

## 6. PIAC

Decidido con la responsable: PIAC se puede elegir al crear un grupo y trae abiertos los bloques del apartado 3.

**Por qué esos bloques.** Salen del módulo 0650 del Real Decreto 1584/2011 (título de Técnico Superior en Administración y Finanzas). Solo dos de sus siete resultados de aprendizaje son financieros:
- **RA 5, gestión de cobros y pagos:**
  - flujos de tesorería;
  - medios de cobro y pago;
  - formas de financiación comercial;
  - capitalización simple y compuesta;
  - liquidación de efectos descontados;
  - comisiones y gastos bancarios.
  - Contenidos: capitalización, descuento simple, equivalencia financiera, tanto nominal y TAE, productos financieros básicos.
- **RA 7, gestión y control de la tesorería:**
  - cotejar el extracto con el libro de bancos;
  - calendario de vencimientos;
  - hoja de cálculo.
  - Contenidos: gestión de cuentas bancarias, presupuesto de tesorería.

Los RA 1, 2, 3, 4 y 6 son de patrimonio, contabilidad, IVA y documentación; no son financieros. Las rentas y los préstamos no aparecen en PIAC, por eso quedan cerrados.

**Fuera de este diseño.** Lo que PIAC pide y Finan-Rey aún no tiene irá en un diseño aparte:
1. Negociación de remesas de efectos, con comisiones, gastos y efectos devueltos (RA 5 e y f).
2. Equivalencia financiera: vencimiento común y vencimiento medio.
3. Conciliación bancaria: el extracto frente al libro de bancos (RA 7 d).
4. Comparar formas de financiación comercial (RA 5 c).
5. Arqueo de caja (RA 7 c).

## 7. Enfoques considerados
1. **Las rentas variables aparte, reutilizando piezas** (elegido). Tienen su modelo, su generador, su hoja y sus pistas propios. Reutilizan lo que ya existe en las constantes: el tipo del período, los períodos de diferimiento y anticipación, la equivalencia de tipos y los textos de pospagable y prepagable.
   - A favor: las rentas constantes no se tocan.
   - En contra: algo de código parecido en dos sitios.
2. **Ampliar el modelo de las rentas constantes** para que el término pueda variar.
   - A favor: menos repetición.
   - En contra: se tocan todos los ejercicios de rentas actuales y se arriesga que la misma semilla dé otro ejercicio.
   - Descartado por eso.
3. **Para los valores por módulo, fijarlos en el código** en lugar de en «Valores del centro».
   - En contra: obligaría a cambiar el programa cada vez que el centro quiera otra cosa.
   - Descartado.

## 8. Comprobación
- **Ejemplos resueltos propios**, hechos aparte, para cada fórmula del apartado 4:
  - aritmética y geométrica;
  - V₀, Vₙ, a₁ y perpetua;
  - pospagable y prepagable;
  - inmediata, diferida y anticipada;
  - el caso q = 1 + i.
  - Como en el resto de bloques (apartado 10.4 de la spec principal), sin usar ejemplos de libros.
- **Pruebas de equivalencia:** el V₀ de la fórmula directa coincide con la suma de los términos descontados uno a uno, con muchas semillas.
- **Pruebas de los valores por módulo:**
  - un grupo de GF recién creado ve abiertas las rentas variables;
  - uno de OAGT recién creado, no;
  - uno de PIAC recién creado abre capitalización, presupuesto y cuentas, pero no rentas ni préstamos;
  - un grupo que ya existía conserva sus ajustes.

## 9. Lo que queda en manos de quien lo programa
- Rangos de datos realistas: a₁, d, q, tipos y años.
- Redacción de los enunciados, en español correcto y con lenguaje inclusivo, siguiendo el estilo de las rentas constantes.
- Organización interna del código y nombres, siguiendo `supabase/functions/_shared/finan/rentas/`.
- La lista exacta de ejercicios que abre cada módulo, a partir de la tabla del apartado 3.
