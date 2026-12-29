# Equivalencia financiera: diseño

## Para qué

La equivalencia financiera de capitales está en los contenidos del RA 5 de PIAC (vencimiento común y vencimiento
medio). La aplicación no la tiene. El alumnado tiene que poder practicar la sustitución de varios pagos aplazados
(letras o deudas) por un pago único equivalente, con el descuento comercial simple de las operaciones a corto plazo
y con el descuento compuesto de las de más de un año.

La responsable ha decidido:

- Las dos leyes: **descuento comercial simple** (año de 360 días) y **descuento compuesto**. El profesorado elige en
  la configuración cuáles salen; por defecto, las dos.
- Etiquetado en **los tres módulos**: PIAC RA5 d, e; OAGT RA3 c; GF RA3 b. Con la regla de los valores del centro
  (abierto lo que tiene RA en el módulo), sale abierto por defecto en los tres.
- El planteamiento, los tres casos, los niveles y los fallos típicos que siguen (los aprobó con «Continúa»).

## Objetivos

- Tres casos: **capital común**, **vencimiento común** y **vencimiento medio**, con las dos leyes.
- Paso a paso, guiado y como en el examen, igual que el resto de temas.
- Corrección con arrastre: cada casilla se corrige con lo que el alumno o la alumna puso antes.
- Pistas que reconocen los fallos típicos.
- Con «Documento», en simple, cada capital llega como una letra de cambio.

## Fuera de alcance

- Descuento racional, simple o compuesto.
- Equivalencia con gastos o comisiones de la sustitución.
- Sustituir un capital por varios (el caso inverso) y rentas: ya están en Rentas.
- Valorar en una fecha distinta de la del acuerdo en simple.

## Enfoques

- **A. Solo descuento comercial simple.** Lo más corto, pero deja fuera los plazos largos.
- **B. Comercial simple y compuesto, a elegir en la configuración.** Elegido por la responsable: cubre el corto y el
  largo plazo, a costa de pedir logaritmos en el vencimiento en compuesta.
- **C. Comercial y racional simple.** Descartado: cuentas incómodas y poco usado para esto.

Construcción (decisión de quien diseña): un módulo nuevo `equivalencia/` junto a `depositos/`, con su modelo,
generador, textos, hoja y paso a paso, y las mismas piezas compartidas de siempre (hoja, ayudas, documentos,
fechas). No se toca el tema de capitalización.

## La operación

### Datos

- Una empresa debe a un proveedor de **2 a 4** capitales con vencimientos distintos y acuerda sustituirlos por
  uno solo. Importes redondos, entre 500 € y 50.000 €, en céntimos en el código.
- **Simple:**
  - Fecha del acuerdo, real, y vencimientos reales entre 10 y 180 días después.
  - Tipo de descuento anual entre el 3 % y el 12 %, en múltiplos de 0,25 %.
  - Todo se valora en la fecha del acuerdo, que da el enunciado.
- **Compuesta:**
  - Vencimientos en años enteros o en meses (entre 6 meses y 6 años), sin fechas.
  - Tipo de interés anual efectivo entre el 2 % y el 8 %, en múltiplos de 0,25 %.
  - Se valora en el momento 0 (da igual el punto de valoración).

### Los tres casos

1. **Capital común:** se da cuándo vence el pago único y se pide su importe.
2. **Vencimiento común:** se da el importe del pago único (mayor que la suma de los efectivos) y se pide cuándo
   vence.
3. **Vencimiento medio:** el pago único es la suma de los nominales y se pide cuándo vence.

### Cálculo

**Simple**, con nᵢ los días desde el acuerdo y d el tipo de descuento:

- Descuento de cada uno: Dᵢ = Cᵢ · d · nᵢ / 360, redondeado al céntimo. Efectivo: Eᵢ = Cᵢ − Dᵢ.
- Suma de efectivos: E = Σ Eᵢ.
- Capital común: C = E / (1 − d · n / 360), al céntimo.
- Vencimiento común: n = (1 − E / C) · 360 / d, redondeado al día más cercano; la fecha es la del acuerdo + n.
- Vencimiento medio: n = Σ Cᵢ · nᵢ / Σ Cᵢ, redondeado al día más cercano (no depende del tipo).

**Compuesta**, con tᵢ en años e i el tipo:

- Valor actual de cada uno: Vᵢ = Cᵢ · (1 + i)^−tᵢ, al céntimo. Suma: V = Σ Vᵢ.
- Capital común: C = V · (1 + i)^t, al céntimo.
- Vencimiento común y medio: t = ln(C / V) / ln(1 + i), en años con dos decimales.

El generador no da casos imposibles: en el vencimiento común, C es mayor que E (o que V) y el plazo que sale queda
entre 1 día y 360 días en simple, y entre 0,5 y 10 años en compuesta.

### Ejemplos resueltos (inventados)

**S1, simple.** Acuerdo el 1/3/2027, descuento del 6 %. Letras de 2.400 € (31/3, 30 días), 3.100 € (30/4, 60 días)
y 1.500 € (30/5, 90 días).

| Letra | Nominal | Días | Descuento | Efectivo |
|---|---|---|---|---|
| 1 | 2.400,00 | 30 | 12,00 | 2.388,00 |
| 2 | 3.100,00 | 60 | 31,00 | 3.069,00 |
| 3 | 1.500,00 | 90 | 22,50 | 1.477,50 |
| Suma | 7.000,00 | | | 6.934,50 |

- Capital común a 75 días (15/5/2027): 7.022,28 €.
- Vencimiento común con 7.100 €: 139,86 → 140 días, el 19/7/2027.
- Vencimiento medio (7.000 €): 56,14 → 56 días, el 26/4/2027.

**K1, compuesta.** Tipo del 5 %. Deudas de 10.000 € a 1 año, 15.000 € a 3 años y 20.000 € a 5 años.

| Deuda | Nominal | Años | Valor actual |
|---|---|---|---|
| 1 | 10.000,00 | 1 | 9.523,81 |
| 2 | 15.000,00 | 3 | 12.957,56 |
| 3 | 20.000,00 | 5 | 15.670,52 |
| Suma | 45.000,00 | | 38.151,89 |

- Capital común a 4 años: 46.373,86 €.
- Vencimiento común con 46.000 €: 3,83 años.
- Vencimiento medio (45.000 €): 3,38 años.

## Hojas

**Simple, capital común y vencimiento común:** una fila por letra (días, descuento, efectivo), la suma de
efectivos y, según el caso, el importe o los días y la fecha.

**Simple, vencimiento medio** *(decisión de quien diseña)*: no hace falta descontar. Una fila por letra con los días
y el producto nominal × días; la suma de nominales, la suma de productos, los días y la fecha.

**Compuesta:** una fila por deuda (valor actual), la suma y, según el caso, el importe o los años (en el medio,
también la suma de nominales).

En el guiado, cada casilla tiene su pista y «Ver cómo se calcula» con la fórmula y los números del alumno o la
alumna. En el examen, solo el texto de cada casilla y los fallos.

## Ejercicios

En el bloque de capitalización, después de los depósitos:

- Paso a paso:
  - **«Equivalencia: valor actual de varios pagos»**, solo las filas y la suma;
  - **«Equivalencia: el pago único»**, con la suma de efectivos ya dada en el enunciado.
- Guiados: **«Equivalencia en simple, guiada»** y **«Equivalencia en compuesta, guiada»**.
- Examen: **«Equivalencia en simple»** y **«Equivalencia en compuesta»**.

El caso (capital común, vencimiento común o medio) sale de la semilla, entre los que permita la configuración.

*(Decisiones de quien diseña.)*

- Las casillas de las leyes deciden qué ley usan los dos paso a paso (si están las dos, sale de la semilla). Los
  guiados y los de examen llevan su ley en el nombre y se abren o cierran en «Temas», como cualquier ejercicio; la
  tarjeta de la configuración lo dice en una línea.
- «Valor actual de varios pagos» no sale con el vencimiento medio en simple, que no descuenta: con ese caso usa el
  capital común. «El pago único» da como datos lo que necesita cada caso: la suma de efectivos o de valores
  actuales, o, en el vencimiento medio simple, la tabla de nominales y días.

## Fallos típicos (una pista para cada uno)

- Sumar los nominales sin descontarlos (el pago único igual a la suma de nominales en el capital común).
- Usar 365 días en vez de 360.
- Contar los días desde el vencimiento anterior o desde otra fecha, no desde el acuerdo.
- En simple, poner el descuento como efectivo, o restar mal.
- En el vencimiento medio, hacer la media de los días sin ponderar por los nominales.
- En compuesta, usar el descuento simple (Cᵢ · (1 − i · tᵢ)).
- En compuesta, dividir C / V entre i en vez de usar logaritmos, o calcular ln(C − V).
- En el vencimiento común, sumar los días a la fecha equivocada.

## Configuración

Nueva tarjeta **«Opciones de la equivalencia»** en «Configuración de los ejercicios»:

- casillas **«Descuento comercial simple»** y **«Descuento compuesto»** (al menos una);
- casillas **«Capital común»**, **«Vencimiento común»** y **«Vencimiento medio»** (al menos uno);
- **«Cómo se presenta»**: Enunciado, Documento o los dos (Documento solo afecta a la simple).

*(Decisión de quien diseña.)* Con «Documento», cada capital es una letra de cambio: el proveedor es el librador y la
empresa la librada, con su importe y su vencimiento. Se reutiliza el dibujo de la letra de las remesas en una
variante sin nota del banco. La fecha del acuerdo y el tipo se quedan en el texto del enunciado.

Unos ajustes guardados sin estas opciones se leen con los valores por defecto. En un examen ya creado, la
presentación es «Enunciado», como en el resto.

## Currículo

- Tema nuevo `equivalencia`, con su prefijo antes del de capitalización.
- PIAC: RA5 d, e. OAGT: RA3 c. GF: RA3 b.

## Grupos

Una migración añade los seis ejercicios al final de la lista de abiertos de los valores del centro de los tres
módulos, sin repetir. Los grupos que ya existen no cambian.

## Lo que queda para quien lo construya

- Las casillas de fecha usan el tipo de fecha que ya existe; la de días admite ±1 día.
- Los años en compuesta se piden con dos decimales y admiten ±0,01.
- Los textos de los enunciados (empresa, proveedor, motivo del acuerdo) se inventan; nada copiado de libros.
- Si se despliega, primero las cuatro funciones y después la web, porque el servidor regenera los ejercicios.
