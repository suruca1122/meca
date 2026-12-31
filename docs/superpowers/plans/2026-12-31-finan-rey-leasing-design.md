# Finan-Rey: leasing (arrendamiento financiero) — diseño

Fecha: 2026-12-31. Estado: aprobado en la conversación con la responsable; pendiente de su lectura final.

## Para qué

El RA 3 de Gestión Financiera (GF) pide valorar productos financieros con sus cálculos (CE b) y sus gastos (CE c). Entre sus contenidos están el leasing y los empréstitos, que la aplicación no tiene. Este diseño cubre **solo el leasing**; los empréstitos van después, en un diseño aparte, porque sus cuentas (títulos amortizados por sorteo) no se parecen.

Lo que quiere la responsable: que el alumnado haga el **cuadro de leasing con el IVA de cada pago**, como en clase, y que el profesorado pueda elegir las dos cosas que cambian de un ejercicio de clase a otro: cómo es la entrada y si las cuotas se pagan por adelantado o al final del período.

## Objetivos

- Calcular el tipo del período y la cuota de leasing.
- Rellenar el cuadro: pago, intereses, recuperación del coste, capital pendiente, IVA y total de cada pago.
- Corrección por casillas con arrastre y pistas de fallos típicos, como en el resto de la aplicación.
- Ficha de oferta de leasing con «Cómo se presenta» (Enunciado / Documento / Las dos).

## No objetivos

- Comparar leasing con comprar con un préstamo (CE f). Descartado por la responsable al elegir «el cuadro y el IVA».
- Opción de compra como porcentaje del precio: descartado; **la opción de compra es siempre una cuota más, la última**.
- Fiscalidad del leasing (deducibilidad de la cuota, amortización fiscal), renting, valor residual distinto de una cuota.
- Empréstitos (diseño aparte).

## Antiobjetivos

- Que un fallo en una casilla temprana (la cuota, una fila) tire abajo todo el cuadro: las casillas siguientes se corrigen con los números del alumnado (`carried`).
- Que el enunciado o la ficha muestren algún resultado (cuota, intereses, IVA, totales).
- Referencias a libros o editoriales, o ejemplos copiados de ellos.

## Decisiones de la responsable

1. **Qué se hace:** el cuadro de leasing y el IVA de cada pago (opción B de tres).
2. **Opción de compra:** una cuota más, igual que las demás, en el último pago (opción A).
3. **Entrada:** salen las dos formas, elegibles por el profesorado:
   - **«Sin entrada aparte»**: no hay pago distinto de las cuotas.
   - **«Un porcentaje del precio»**: una entrada del 5 % al 20 % del precio del bien, pagada al firmar; las cuotas se calculan sobre el precio menos la entrada.
   - **«Las dos»** (valor por defecto): cada ejercicio sale de una forma.
4. **Pago de las cuotas:** el profesorado elige **por adelantado** (valor por defecto) o **al final del período**, para cualquier entrada.
5. Con «Sin entrada aparte» y por adelantado, la primera cuota se paga al firmar y hace de entrada. Con «Sin entrada aparte» y al final, al firmar no se paga nada.

## Las cuentas

Notación: `P` precio del bien sin IVA; `E` entrada; `n` número de cuotas (sin contar la opción de compra); `m = n + 1` pagos de cuota en total (las n cuotas y la opción de compra); `k` pagos al año (12, 4 o 2); `i` tipo del período.

- **Tipo del período:** `i = TIN / k`. La oferta da un tipo nominal anual (TIN) del 4 % al 10 %. *(Llamada del diseñador: en las ofertas de leasing se suele dar el nominal; si el profesorado pide TAE, se añade luego como en préstamos.)*
- **Capital que se financia con las cuotas:** `C = P − E` (con «Sin entrada aparte», `E = 0`).
- **Cuota:**
  - al final del período: `a = C · i / (1 − (1 + i)^−m)`;
  - por adelantado: `a = C · i / ((1 − (1 + i)^−m) · (1 + i))`.
  - Redondeada a céntimos. La última cuota (la opción de compra) se ajusta para que el pendiente quede en 0,00, como en el cuadro de préstamos.
- **Cuadro**, fila a fila, con `pendiente` al empezar = `C`:
  - intereses = pendiente anterior × i, redondeados a céntimos; **0 en el pago que coincide con la firma** (la primera cuota por adelantado);
  - recuperación del coste = cuota − intereses;
  - pendiente = pendiente anterior − recuperación;
  - IVA = 21 % de la cuota (redondeado a céntimos); total = cuota + IVA.
- **Entrada** (si la hay): una fila propia «Entrada», antes de las cuotas, con intereses 0, recuperación = E, pendiente = P − E, IVA = 21 % de E y total = E + IVA.
- **IVA:** siempre el 21 %, sobre entrada, cuotas y opción de compra. No se financia: no entra en el pendiente.

### Cuándo es cada pago

| | Por adelantado (por defecto) | Al final del período |
|---|---|---|
| **Sin entrada aparte** | Cuotas en los pagos 0 a n; la del pago 0, al firmar, sin intereses. | Cuotas en los pagos 1 a n+1; al firmar no se paga nada. |
| **Un porcentaje del precio** | Al firmar, la entrada y la primera cuota (dos filas en el pago 0). Cuotas en los pagos 0 a n. | Al firmar, solo la entrada. Cuotas en los pagos 1 a n+1. |

En todos los casos el último pago es la opción de compra.

### Ejemplos (para las pruebas)

Bien de 30.000,00 €, 6 cuotas trimestrales más la opción de compra (m = 7), TIN 8 % → i = 2 %.

El IVA y el total que cierran cada ejemplo son los de la cuota normal; los de la última (la opción de compra ajustada) van entre paréntesis.

- **L1, sin entrada, por adelantado:** cuota 4.544,47. Pago 0: intereses 0,00, recuperación 4.544,47, pendiente 25.455,53. Pago 1: intereses 509,11, recuperación 4.035,36, pendiente 21.420,17. Pago 6 (opción de compra): 4.544,46, intereses 89,11, pendiente 0,00. IVA 954,34, total 5.498,81 (última: 954,34 y 5.498,80).
- **L2, sin entrada, al final:** cuota 4.635,36. Pago 1: intereses 600,00, recuperación 4.035,36, pendiente 25.964,64. Pago 7: 4.635,35, intereses 90,89, pendiente 0,00. IVA 973,43, total 5.608,79 (última: 973,42 y 5.608,77).
- **L3, entrada 10 %, al final:** entrada 3.000,00 (IVA 630,00, total 3.630,00), pendiente 27.000,00. Cuota 4.171,82. Pago 1: intereses 540,00, recuperación 3.631,82, pendiente 23.368,18. Pago 7: 4.171,83, pendiente 0,00. IVA 876,08, total 5.047,90 (última: 876,08 y 5.047,91).
- **L4, entrada 10 %, por adelantado:** entrada 3.000,00; cuota 4.090,02. Pago 0: intereses 0,00, recuperación 4.090,02, pendiente 22.909,98. Pago 1: intereses 458,20. Pago 6: 4.090,03, pendiente 0,00. IVA 858,90, total 4.948,92 (última: 858,91 y 4.948,94).

## Datos de cada ejercicio

- Una empresa (nombres inventados, como en el resto de la aplicación) contrata con una entidad de leasing un bien: una máquina, una furgoneta, equipos informáticos, mobiliario de oficina, una carretilla elevadora…
- Precio sin IVA de 10.000 € a 80.000 €, en múltiplos de 100 €.
- TIN del 4 % al 10 %, en pasos de 0,25.
- Frecuencia y número de cuotas según la configuración.
- Entrada, si toca, del 5 % al 20 % en múltiplos de 5.

## Ejercicios

En el bloque y el tema de préstamos, después de los préstamos. Ids `prestamos.leasing.*`.

| id | nivel | título | qué se hace |
|---|---|---|---|
| `prestamos.leasing.cuota` | paso | Leasing: la cuota | El tipo del período y la cuota. |
| `prestamos.leasing.fila` | paso | Leasing: una fila del cuadro | Con el pendiente anterior dado, una fila: intereses, recuperación, pendiente, IVA y total. |
| `prestamos.leasing.cuadro.guiado` | guiado | Cuadro de leasing, guiado | Tipo, cuota y cuadro completo, con pistas. |
| `prestamos.leasing.cuadro` | examen | Cuadro de leasing | Lo mismo, como en el examen. |

- **Casillas:** `i` (tipo, porcentaje con tolerancia como en préstamos), `a` (cuota), y por fila: cuota/entrada, intereses, recuperación, pendiente, IVA, total. La fila de la entrada y las cuotas del cuadro son casillas; la columna «Pago» es texto. *(Llamada del diseñador: sin fila de totales.)*
- **Arrastre:** cada casilla se calcula solo con sus dependencias (las de la fila anterior y la cuota del alumnado), así que un fallo arrastra en vez de tumbar las siguientes.
- **Fallos típicos con pista** (solo si el valor del fallo no coincide con el correcto):
  - cuota calculada con la forma de pago contraria (por adelantado ↔ al final);
  - olvidar la opción de compra (usar n en vez de n + 1);
  - no pasar el tipo anual al del período (usar el TIN como i);
  - poner intereses en el pago que coincide con la firma;
  - no restar la entrada (calcular la cuota sobre P);
  - sumar el IVA al pendiente (recuperación o pendiente con IVA);
  - IVA sobre los intereses en vez de sobre la cuota.
- **El enunciado** dice la forma de pago con palabras claras («Las cuotas se pagan por adelantado: la primera, al firmar el contrato» / «Las cuotas se pagan al final de cada trimestre») y que la opción de compra es una cuota más, la última.

## Ficha

Con «Documento» o «Las dos», una ficha «Oferta de leasing» de la entidad: bien, precio sin IVA, entrada (si la hay), número y frecuencia de cuotas, forma de pago, TIN, opción de compra («Una cuota más, al final») e IVA aplicable (21 %). Sin la cuota ni ningún importe calculado. Con «Documento» los datos salen del texto y quedan en la ficha, como en los préstamos.

## Configuración

Tarjeta nueva **«Opciones del leasing»** en la configuración de ejercicios, después de la de préstamos:

- **Entrada:** «Sin entrada aparte», «Un porcentaje del precio», «Las dos» (por defecto «Las dos»).
- **Pago de las cuotas:** «Por adelantado» (por defecto) o «Al final del período».
- **Frecuencia de las cuotas:** mensual, trimestral, semestral (casillas; al menos una; por defecto las tres).
- **Número de cuotas:** de 4 a 12 (por defecto 6), sin contar la opción de compra.
- **Cómo se presenta:** Enunciado / Documento / Las dos (por defecto «Las dos»), con su texto de ayuda.

Los ajustes guardados sin `leasing` se leen con los valores por defecto. En los exámenes ya creados la presentación es «Enunciado», como en el resto. Cambiar estos ajustes cambia la generación de ejercicios (no se excluyen de `sameGeneration`, salvo la presentación si así se hace en los demás bloques).

## Currículo y valores por defecto

- Tema nuevo `leasing` (prefijo `prestamos.leasing`, antes que `prestamos`): **GF RA 3 b, c**. Sin RA en OAGT ni PIAC.
- Migración que añade los cuatro ids al final de la lista «open» de los valores del centro **solo de GF**, sin repetir y sin tocar los grupos que ya existen.

## Enfoques considerados

1. **Como préstamos y financiación** (elegido): modelo que calcula cada caso, generador por semilla, hoja de casillas con arrastre y pistas, ficha y catálogo. Es lo que usa toda la aplicación, y el servidor regenera los ejercicios desde `_shared`.
2. **Reutilizar el cuadro de préstamos con un sistema «leasing»:** ahorraría código, pero el cuadro de préstamos no tiene IVA, ni entrada, ni pagos por adelantado, y meterlos complicaría un módulo que ya funciona.
3. **Ejercicio aparte, sin hoja de casillas:** sin corrección por casillas ni pistas; descartado porque rompe con el resto de la aplicación.

## Lo que queda al constructor

- Nombres de archivos y funciones (siguiendo `financiacion/` y `loans/`).
- El redondeo de la última cuota y la tolerancia del tipo, iguales que en préstamos.
- Cómo se ve la tabla a 360 px (como el cuadro de préstamos).
- Los textos de las pistas, con lenguaje inclusivo.
- Despliegue: las cuatro funciones antes que la web, con permiso de la responsable.
