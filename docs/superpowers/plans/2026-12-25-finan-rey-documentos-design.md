# Finan-Rey · Enunciados como documentos reales

Fecha: 2026-12-25. Plan siguiente a la primera versión (diseño general: `2026-12-10-finan-rey-design.md`, «Enunciados como documentos reales»).

## Para qué

El alumnado de OAGT tendrá que sacar los datos de papeles reales: extractos, letras, ofertas del banco y nóminas. Hoy los ejercicios dan esos datos ya redactados. Este plan permite presentar el mismo ejercicio como el documento del que saldrían los datos, para que practique **leerlo y escoger lo que sirve**.

## Objetivos

- Cuatro documentos, cada uno con su propio dibujo:
  - **Extracto bancario**: cuentas corrientes y de crédito (bloque «cuentas»);
  - **Letra de cambio con la nota de negociación del banco**: descuento simple, comercial y racional (bloque «capitalización»);
  - **Oferta de préstamo** (ficha resumen): bloque «préstamos»;
  - **Resumen mensual de nóminas**: presupuesto de tesorería, cuando los impuestos y las nóminas los calcula el alumnado.
- **Elección del profesorado** por bloque, en los ajustes del grupo: «Cómo se presenta: Enunciado / Documento / Las dos». Por defecto, «Las dos».
- **En los exámenes y las tareas**, una opción propia en el diálogo de creación, con las mismas tres posibilidades. Por defecto, «Documento». Se aplica a los cuatro bloques.
- **Datos de más que no cambian el resultado**, como en un papel real: IBAN, domicilios, número de la letra, NIF, categorías profesionales, etc.

## Lo que no es

- No cambia ninguna hoja de casillas, ni la corrección, la nota, la XP o el arrastre. Solo cambia cómo se presentan los datos.
- No hay datos de más que confundan, como gastos que no entran en el cálculo.
- No hay documentos para las rentas ni para la capitalización compuesta.
- El profesorado no sube documentos propios.

## Lo que lo haría fracasar aunque funcione

- **Que el documento dé la solución.** Ningún valor **calculado** de la hoja puede aparecer en el documento: saldos, números comerciales, intereses, días, descuentos, efectivos, totales, TAE y líquidos. Sí aparecen los datos que el alumnado copia a la hoja, como los importes de los movimientos, la comisión de mantenimiento o la fecha valor «dada». Esos datos también están en el enunciado de siempre. Por ejemplo:
  - el extracto no trae saldos ni intereses;
  - trae la fecha valor solo si los ajustes dicen que es «dada»;
  - la nota de negociación no trae el descuento ni el efectivo;
  - la oferta no trae la TAE cuando se pide;
  - la nómina no trae el líquido, ni la Seguridad Social ni el IRPF en euros.
- **Que imite a una entidad real.** Bancos, empresas y personas son inventados, como hasta ahora; no hay logotipos ni marcas reales. La letra no reproduce el timbre del Estado. Cada documento lleva la marca discreta «Documento de práctica».
- **Que cambie los ejercicios que ya existen.** Una práctica o un examen guardados deben abrirse con los mismos números. Los datos de más salen de un generador aparte, con su propia semilla (ver «Semilla»).
- **Copiar ejemplos de libros.** Nada de textos ni de ejemplos de ningún libro de texto.
- **Que no se pueda leer en el móvil ni con lector de pantalla.** El documento es HTML con tablas y listas de verdad, no una imagen.

## Enfoques considerados

- **A. Un documento propio para cada tipo.** **Elegido.** Cada ejercicio lleva los datos de su documento y la pantalla tiene un dibujo distinto para cada uno. Es lo que más se parece al papel real, y cada documento se mejora por separado. Cuesta cuatro dibujos.
- **B. Una plantilla común** (cabecera de pares «dato: valor» más una tabla). Sale antes, pero la letra y la nómina parecerían fichas. Descartado.
- **C. Imágenes ya rellenas.** No se adaptan al móvil, no las leen los lectores de pantalla y no se puede copiar un dato. Descartado.

## Diseño

### Modelo

- **Bloque nuevo del enunciado** (`StatementBlock` en `supabase/functions/_shared/finan/exercise.ts`):
  ```ts
  | { kind: 'document'; doc: FinanDocument }
  ```
- **`FinanDocument`** es una unión discriminada por `type`: `'extracto' | 'letra' | 'oferta' | 'nominas'`. Cada tipo lleva sus campos ya formateados en texto (importes, fechas y tipos a la española), igual que las tablas actuales. Así la pantalla no calcula nada.
- **Viaja con el ejercicio.** El bloque forma parte de `statement`, así que pasa por `publicExercise` hasta el examen y la práctica sin más cambios. Hay que comprobar que `publicExercise` no lo filtra.

### Ajustes

- **Campo nuevo** `presentation: 'texto' | 'documento' | 'ambos'` en `budget`, `accounts`, `capital` y `loans` (`settings.ts`). `parseSettings` lo valida y, si falta, usa `'ambos'`: los ajustes guardados siguen valiendo.
- **Qué muestra cada valor** en los ejercicios que tienen documento:
  - `texto`: el enunciado de siempre;
  - `documento`: un párrafo corto de situación más el documento, y la pregunta («Calcula…») en texto;
  - `ambos`: el enunciado de siempre y, debajo, el documento.
- **Los ejercicios sin documento** (rentas, capitalización compuesta, descuento compuesto, pasos que no lo admiten) ignoran el ajuste.
- **Ajustes guardados sin el campo** (cálculo mío): en un grupo valen «Las dos». En la copia de ajustes de un examen o tarea ya creados valen «Enunciado», para que un examen ya puesto no cambie de aspecto a mitad. `parseSettings` recibe el valor por defecto que toca.
- **En el editor de ajustes** (`SettingsEditor.tsx`): un grupo de opciones «Cómo se presenta» en cada uno de los cuatro bloques.
- **En el diálogo de exámenes y tareas** (`ExamDialog.tsx`): un selector «Enunciados» (Enunciado / Documento / Las dos), con «Documento» por defecto. Escribe el mismo valor en los cuatro bloques de la copia de los ajustes que guarda el examen.

### Semilla de los datos de más

- **Generador aparte.** Los datos de más (IBAN, NIF, domicilios, número de letra, nombres y categorías) salen de un generador propio: `createRng(mezcla(seed, 'doc'))`, nunca del que crea el ejercicio.
- **Por qué:** el generador del ejercicio no hace ni una tirada más, y los ejercicios de una semilla dada no cambian. Por eso no se sube ninguna versión (`*_VERSION`).
- **Una prueba lo fija:** con documento o sin él, la misma semilla da la misma hoja (`solveSheet`).

### Los cuatro documentos

Ninguno contiene un valor calculado. Cada constructor lleva una prueba que lo comprueba: ningún valor de `solveSheet` de una casilla calculada (las que tienen `deps` no vacías) aparece formateado en el texto del documento. Quedan fuera los enteros pequeños (menos de 100), que coinciden con cualquier día o número de orden. Es cálculo mío.

**1. Extracto bancario (cuentas)**
- **Cabecera:** banco inventado, oficina y domicilio, titular, NIF, IBAN, tipo de cuenta y periodo (las fechas de la liquidación).
- **Tabla:** primero el saldo anterior, que es un dato del enunciado y no un cálculo. Después, por movimiento: fecha de operación, concepto, fecha valor (solo con `valueDate: 'dada'`) e importe en su columna de cargo o abono. Los cheques y los efectos llevan su fecha de referencia en el concepto.
- **Lo que no trae:** saldo ni intereses.
- **Cuenta de crédito:** además, el límite de la cuenta.
- **Condiciones de la liquidación**, al pie, en el mismo estilo del banco: los tipos, las comisiones, la fecha de liquidación y la base del año que ya da el enunciado.
- **En el texto de situación** (cálculo mío): las normas de valoración (cuando la fecha valor es «deducida») y el tipo de titular.
- **Ejercicios:** liquidación de cuenta corriente y de crédito, en paso a paso, guiado y examen. Los pasos de una fila o de «¿Qué fecha valor?» no llevan documento.

**2. Letra de cambio y nota de negociación (descuento simple)**
- **Letra:** formato apaisado, con lugar y fecha de libramiento, importe en cifras y en letras, vencimiento, librador, librado con domicilio, domiciliación de pago (IBAN) y número de la letra.
- **Nota de negociación del banco:** fecha de negociación, tipo de descuento o de interés y base del año.
- **Lo que no trae la nota:** días, descuento ni efectivo.
- **Solo cuando el documento no da la solución:** es decir, cuando se pide el descuento o el efectivo. Si se pide el nominal o el tiempo, el ejercicio sale como enunciado aunque el ajuste diga «documento», porque el importe o el vencimiento serían la solución.
- **Ejercicios:** descuento simple comercial y racional, guiado y examen.

**3. Oferta de préstamo (préstamos)**
- **Ficha resumen:**
  - banco, cliente y finalidad;
  - importe, plazo, frecuencia de pago y sistema de amortización;
  - tipo (TIN o efectivo, según el ejercicio) y euríbor y diferencial en el variable;
  - carencia;
  - comisiones de apertura y de amortización anticipada, y gastos (notaría, tasación).
- **TAE:** solo cuando no se pide.
- **Gastos de terceros:** entran en la ficha solo si el ejercicio ya los usa (CEA). No se inventan gastos que no entren en el cálculo, porque serían de los que confunden (cálculo mío, siguiendo «Lo que no es»).
- **Ejercicios:** cuadro, anticipada, variable y TAE. «Comparar ofertas» lleva dos fichas, una por oferta.

**4. Resumen mensual de nóminas (presupuesto, con `taxes: 'calcula'`)**
- **Tabla de la plantilla:** nombre inventado, categoría y bruto mensual. El total de los brutos es la nómina bruta del enunciado. El reparto por personas sale del generador de datos de más y siempre suma exactamente el total.
- **Pie:** porcentajes de Seguridad Social (empresa y trabajador) e IRPF.
- **Lo que no trae:** importes de SS ni de IRPF, ni líquido.
- **Pendiente del mes anterior:** la SS y el IRPF pendientes siguen en el texto de situación.
- **Ejercicios:** el paso «Nómina de una pyme», el guiado y el completo. Con `taxes: 'dados'`, no hay documento.

### Pantalla

- **Componente nuevo** `src/finan/documents/`, con un componente por tipo. `Statement.tsx` delega en él los bloques `document`.
- **Aspecto de papel:** fondo claro, borde y sombra suaves, tipografía de impreso para la cabecera y del sistema para los datos, y la cabecera con el nombre del banco inventado.
- **Móvil:** se ajusta al ancho. Las tablas se desplazan en horizontal, como las de ahora.
- **Accesibilidad:** cada documento es un `<section aria-label="Extracto bancario">` (o el tipo que sea). Los datos van en `<dl>` y en tablas con encabezados.
- **Marca** «Documento de práctica» en la esquina.
- **Impresión:** queda bien en blanco y negro.

### Pruebas

- **Unitarias**, por constructor:
  - forma del documento con una semilla fija;
  - ningún valor de la solución aparece en él;
  - la hoja no cambia (misma `solveSheet` con y sin documento);
  - en la nómina, el reparto suma el bruto.
- **Ajustes:** `parseSettings` con ajustes antiguos da `'ambos'`. El editor y el diálogo de exámenes guardan el valor elegido.
- **Pantalla:** cada componente muestra sus datos, con su `aria-label`.
- **E2E:** un alumno abre un ejercicio de cuentas con «Documento» y ve el extracto.

## Decisiones ya tomadas por la responsable

- Hay datos de más que no cambian el resultado.
- Enfoque A: un documento propio para cada tipo.
- La elección es por bloque, «Enunciado / Documento / Las dos», según la hoja de ruta.

## Lo que decide quien lo construya (mis propuestas)

- Que por defecto el grupo use «Las dos» y el examen, «Documento».
- Nombres de campos y tipos, el orden de las tareas y la mezcla exacta de la semilla.
- Detalles visuales dentro de «aspecto de papel», y los textos de las cabeceras.
- El formato del IBAN inventado: con estructura española y dígitos de control válidos, pero con un código de entidad que no exista.
