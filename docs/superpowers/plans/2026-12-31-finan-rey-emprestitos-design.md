# Finan-Rey: empréstitos — diseño

Fecha: 2026-12-31. Estado: propuesto; la responsable pidió el plan directamente, así que las decisiones de este diseño son del diseñador y se le presentan con el plan para que las revise.

## Para qué

El RA 3 de Gestión Financiera (GF) pide valorar productos financieros con sus cálculos (CE b). El leasing ya está; falta el otro contenido nuevo del RA 3: los **empréstitos** (una empresa emite obligaciones y las amortiza por sorteo). Lo que se hace en clase es el **cuadro de amortización del empréstito**: títulos vivos, cupones, títulos amortizados, amortización en euros y anualidad de cada año.

## Objetivos

- Calcular la anualidad teórica y los títulos teóricos del primer año (anualidad constante).
- Rellenar el cuadro, año a año: títulos amortizados, títulos vivos al final, cupones, amortización y anualidad.
- Corrección por casillas con arrastre y pistas de fallos típicos, como en el resto de la aplicación.
- Ficha «Condiciones de la emisión» con «Cómo se presenta» (Enunciado / Documento / Las dos).

## No objetivos

- Primas de amortización o de emisión, lotes, gastos de emisión, cupón cero, cupones fraccionados (semestrales).
- Rentabilidad de quien compra las obligaciones, valor de un título, usufructo y nuda propiedad.
- Empréstitos con amortización única al final (sin sorteo).

## Antiobjetivos

- Que un fallo en los títulos de un año tumbe el resto del cuadro: las casillas siguientes se corrigen con los números del alumnado.
- Que el enunciado o la ficha den algún resultado.
- Referencias a libros o editoriales, o ejemplos copiados de ellos.

## Decisiones (del diseñador; para revisar)

1. **Dos sistemas**, elegibles por el profesorado como el leasing:
   - **«Anualidad constante»** (francés): la anualidad teórica es constante y los títulos amortizados crecen.
   - **«Mismos títulos cada año»**: se amortiza la misma cantidad de títulos cada año (Nt / n) y la anualidad baja.
   - **«Los dos sistemas»** (por defecto): cada ejercicio sale de uno. El paso a paso de la anualidad es siempre de anualidad constante.
2. **Cupón anual**, pagado al final de cada año sobre los títulos vivos al empezar el año. Sin primas ni lotes.
3. **Redondeo de los títulos** (anualidad constante): se redondean los **títulos amortizados acumulados** teóricos a la unidad, y los de cada año son la diferencia. El último año amortiza todos los que quedan. Así la anualidad real se aparta poco de la teórica y el total cuadra siempre. Con «Mismos títulos cada año», igual: acumulados = redondeo de Nt × k / n.
4. **Datos:** Nt de 2.000 a 20.000 títulos (múltiplos de 500); nominal de 100, 500 o 1.000 €; cupón del 3 % al 8 % (pasos de 0,25); duración de 4 a 10 años (ajuste, por defecto 5).

## Las cuentas

Notación: `Nt` títulos emitidos; `N` nominal de un título; `i` cupón anual en tanto por uno; `n` años.

- **Anualidad teórica** (anualidad constante): `a = Nt · N · i / (1 − (1 + i)^−n)`, en céntimos.
- **Títulos teóricos del primer año:** `M1 = Nt · i / ((1 + i)^n − 1)` (con dos decimales).
- **Acumulados teóricos** del año k: `M1 · ((1 + i)^k − 1) / i`; redondeados a la unidad = `R_k`; el último, `Nt`.
- **Títulos amortizados** del año k: `m_k = R_k − R_(k−1)` (con «Mismos títulos cada año», `R_k = round(Nt · k / n)`).
- **Títulos vivos** al final del año k: los del año anterior − `m_k`.
- **Cupones** del año k: títulos vivos al empezar el año × N × i, redondeados al céntimo.
- **Amortización** del año k: `m_k × N`.
- **Anualidad** del año k: cupones + amortización.

### Ejemplos (para las pruebas)

- **E1, anualidad constante:** 10.000 títulos de 1.000 €, cupón 6 %, 5 años. Anualidad teórica 2.373.964,00 €; M1 = 1.773,96.

  | Año | Vivos al empezar | Cupones | Amortizados | Amortización | Anualidad | Vivos al final |
  |---|---|---|---|---|---|---|
  | 1 | 10.000 | 600.000,00 | 1.774 | 1.774.000,00 | 2.374.000,00 | 8.226 |
  | 2 | 8.226 | 493.560,00 | 1.880 | 1.880.000,00 | 2.373.560,00 | 6.346 |
  | 3 | 6.346 | 380.760,00 | 1.994 | 1.994.000,00 | 2.374.760,00 | 4.352 |
  | 4 | 4.352 | 261.120,00 | 2.112 | 2.112.000,00 | 2.373.120,00 | 2.240 |
  | 5 | 2.240 | 134.400,00 | 2.240 | 2.240.000,00 | 2.374.400,00 | 0 |

- **E2, mismos títulos cada año:** los mismos datos. 2.000 títulos cada año; anualidades 2.600.000,00, 2.480.000,00, 2.360.000,00, 2.240.000,00 y 2.120.000,00.
- **E3, anualidad constante:** 8.000 títulos de 500 €, cupón 5 %, 6 años. Anualidad teórica 788.069,87; M1 = 1.176,14; amortizados 1.176, 1.235, 1.297, 1.361, 1.430, 1.501; anualidades 788.000,00, 788.100,00, 788.225,00, 787.800,00, 788.275,00, 788.025,00.

## Ejercicios

En el bloque y el tema de préstamos, después del leasing. Ids `prestamos.emprestitos.*`.

| id | nivel | título | qué se hace |
|---|---|---|---|
| `prestamos.emprestitos.anualidad` | paso | Empréstito: la anualidad y los primeros títulos | Anualidad teórica, M1 y los títulos amortizados el primer año (siempre con anualidad constante). |
| `prestamos.emprestitos.fila` | paso | Empréstito: una fila del cuadro | Con los vivos al empezar y los títulos amortizados del año dados: cupones, amortización, anualidad y vivos al final. |
| `prestamos.emprestitos.cuadro.guiado` | guiado | Cuadro de un empréstito, guiado | La anualidad, M1 (si es de anualidad constante) y el cuadro, con pistas. |
| `prestamos.emprestitos.cuadro` | examen | Cuadro de un empréstito | Lo mismo, como en el examen. |

- **Casillas:** `a` (importe) y `m1` (con dos decimales) solo con anualidad constante; por año k: `yk.m` (entero), `yk.vivos` (entero), `yk.cup`, `yk.am`, `yk.an` (importes).
- **Arrastre:** los títulos de cada año salen del `m1` del alumnado (acumulados redondeados); los vivos, de los vivos anteriores y los amortizados; los cupones, de los vivos al empezar el año; la amortización, de los amortizados; la anualidad, de cupones y amortización.
- **Fallos típicos con pista** (solo si el valor del fallo no es el correcto):
  - `cupon-sobre-emitidos`: cupones sobre todos los títulos emitidos, no sobre los vivos;
  - `cupon-tras-amortizar`: cupones sobre los vivos al final del año, después del sorteo;
  - `sin-acumular`: con anualidad constante, redondear los títulos teóricos de cada año en vez de los acumulados;
  - `anualidad-teorica`: poner la anualidad teórica en la anualidad del año, sin sumar cupones y amortización;
  - `amortizacion-sin-nominal`: la amortización en títulos, sin multiplicar por el nominal.
- **El enunciado** dice el sistema con palabras claras y cómo se redondean los títulos: «Los títulos se amortizan por sorteo con anualidad constante; los amortizados acumulados se redondean a la unidad.» o «Cada año se amortiza por sorteo el mismo número de títulos.».

## Ficha

Con «Documento» o «Las dos», una ficha «Condiciones de la emisión» de la entidad que coloca la emisión: empresa emisora, títulos, nominal, cupón anual, plazo, sistema de amortización y redondeo. Sin la anualidad ni ningún importe calculado.

## Configuración

Tarjeta **«Opciones de los empréstitos»**, después de la del leasing:

- **Sistema de amortización:** «Anualidad constante», «Mismos títulos cada año», «Los dos sistemas» (por defecto «Los dos sistemas»).
- **Años:** de 4 a 10 (por defecto 5).
- **Cómo se presenta:** Enunciado / Documento / Las dos (por defecto «Las dos»).

Los ajustes guardados sin `bonds` se leen con los valores por defecto; en los exámenes ya creados la presentación es «Enunciado».

## Currículo y valores por defecto

- Tema nuevo `emprestitos` (prefijo `prestamos.emprestitos`, antes que `prestamos`): **GF RA 3 b**.
- Migración que añade los cuatro ids al final de la lista «open» de los valores del centro **solo de GF**, sin tocar los grupos que ya existen.

## Enfoques considerados

1. **Como el leasing** (elegido): modelo, generador por semilla, hoja de casillas con arrastre y pistas, ficha y catálogo. Es lo que usa toda la aplicación y lo que regenera el servidor.
2. **Reutilizar el cuadro de préstamos:** no cuenta títulos ni redondeos, y forzarlo complicaría un módulo que funciona.
3. **Solo la anualidad y el primer año, sin cuadro:** más corto, pero el cuadro es lo que se hace en clase.

## Lo que queda al constructor

- Nombres de archivos y funciones (siguiendo `leasing/`).
- Los textos de las pistas, con lenguaje inclusivo.
- Cómo se ve la tabla a 360 px (como el cuadro de leasing).
- Despliegue: las cuatro funciones antes que la web, con permiso de la responsable.
