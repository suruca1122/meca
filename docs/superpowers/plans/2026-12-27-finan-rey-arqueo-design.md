# Libro de caja y arqueo: diseño

## Para qué

El alumnado de OAGT (RA 1 c y d) y de PIAC (RA 7 c) tiene que llevar el libro de caja y hacer el arqueo con sus desviaciones. Hoy la aplicación no tiene nada de caja (ver `2026-12-26-finan-rey-cobertura-normativa.md`).

Es el cuadre que hace un auxiliar al cerrar el día:
1. **Libro de caja:** apuntar los cobros y pagos en efectivo del día y sacar el saldo.
2. **Recuento:** contar los billetes y las monedas que hay en la caja.
3. **Arqueo:** comparar el total contado con el saldo del libro y decir si hay un sobrante, un faltante o si cuadra, y de cuánto.

La profesora eligió que el alumnado **lleve el libro y haga el arqueo** (no solo el arqueo), para cubrir los dos criterios.

## Objetivos

- **Ejercicios:** cuatro nuevos: dos paso a paso, uno guiado y uno de examen.
- **Datos:** un día de caja de una empresa, hecho con la semilla: el saldo inicial, las operaciones en efectivo y el recuento al cierre.
- **Corrección:** cada casilla se corrige con las respuestas anteriores del alumno o la alumna (arrastre). El arqueo usa su saldo del libro y su total contado.
- **Fallos:** los típicos tienen su explicación.

## Fuera de alcance

- Los asientos de la desviación en el libro diario (cuentas de gastos o ingresos excepcionales).
- La caja de varios días, el fondo fijo y la reposición de caja.
- IVA desglosado en las operaciones: los importes son totales.
- Monedas extranjeras y cheques en la caja: solo hay euros en efectivo.
- Ajustes nuevos en «Bloques y ajustes».

## Enfoques

- **Solo el arqueo:** el libro viene hecho y el alumnado solo cuenta y compara. Es más corto, pero deja sin cubrir «libros y registros de tesorería».
- **Libro y arqueo (elegido):** primero el libro de caja desde una lista de operaciones, luego el recuento y el arqueo, con arrastre. Cubre los dos criterios y reutiliza el patrón de la conciliación (documento de libro, casillas, arrastre).

## El ejercicio

### Datos

- **Empresa:** de la lista de empresas inventadas que ya existe. Un día laborable de 2027.
- **Saldo inicial de la caja:** de 100 € a 600 €.
- **Operaciones del día:** de 5 a 8, todas en efectivo y con conceptos inventados. Por ejemplo:
  - cobros: venta al contado, cobro de un cliente, reintegro del banco para la caja;
  - pagos: taxi, material de oficina, sellos y correos, desayunos de una reunión, ingreso de efectivo en el banco, anticipo a un empleado.
- **Importes:** con céntimos, de 2 € a 400 €.
- **Ningún saldo es negativo** en ningún momento del día.
- **Recuento al cierre:** cuántos billetes y monedas hay de cada valor: 500, 200, 100, 50, 20, 10 y 5 € en billetes, y 2, 1, 0,50, 0,20, 0,10, 0,05, 0,02 y 0,01 € en monedas. Solo salen las filas con unidades; entre 6 y 10 valores distintos.
- **Desviación:** el total contado es el saldo del libro más o menos una desviación de 0,01 € a 20 €. Más o menos 1 de cada 4 ejercicios cuadra exactamente. Sobrantes y faltantes salen en partes parecidas.

### Documentos

Como en la conciliación, siguen `settings.accounts.presentation`:
- **Hoja de operaciones de caja:** las operaciones del día con fecha, concepto, si es cobro o pago, e importe. En «texto», es una tabla de datos.
- **Hoja de recuento:** el valor de cada billete y moneda y las unidades contadas, sin subtotales ni total. En «texto», es una tabla de datos.

Ninguno de los dos da el saldo del libro, los subtotales, el total contado ni la desviación.

### Hoja

1. **Libro de caja:** una fila por operación, con la fecha y el concepto dados. Casillas: el importe en el Debe o en el Haber (dos casillas por fila; la que no toca se deja vacía) y el saldo de la fila. Al final, el saldo del libro.
2. **Recuento:** una fila por valor, con las unidades dadas. Casilla: el subtotal (unidades × valor). Al final, el total contado.
3. **Arqueo:**
   - Saldo según el libro (su saldo, con arrastre).
   - Total contado (su total, con arrastre).
   - Resultado: casilla de elegir con «Cuadra», «Sobrante» y «Faltante».
   - Importe de la desviación, en positivo (0 si cuadra).

Cada saldo de fila depende del saldo anterior del alumno o la alumna; el total depende de sus subtotales.

**Sin tolerancia de céntimo** (decisión de quien diseña): las casillas de importe de la caja se corrigen exactas, porque en la caja no hay redondeos y una desviación puede ser de 0,01 €. Con la tolerancia habitual de ±1 céntimo, dejar la desviación en 0 o no ajustar el total se daría por bueno. «Cuadra» exige que el total contado y el saldo del libro sean iguales al céntimo.

### Ejercicios

| Id | Nivel | Qué se pide |
|---|---|---|
| `cuentas.caja.libro` | paso | solo el libro de caja |
| `cuentas.caja.recuento` | paso | el recuento y el arqueo, con el saldo del libro dado |
| `cuentas.caja.guiado` | guiado | libro, recuento y arqueo, con pistas y «Ver cómo se calcula» |
| `cuentas.caja` | examen | libro, recuento y arqueo, sin ayuda |

Van al final del bloque de cuentas, después de la conciliación, en el orden de la tabla. Ese bloque ya reúne los ejercicios de tesorería de OAGT y PIAC, así que no se crea un bloque nuevo.

### Fallos típicos

- **Libro:** un cobro apuntado en el Haber o un pago en el Debe (el saldo sale con el signo cambiado para esa fila); sumar un pago al saldo.
- **Recuento:** contar monedas por su valor en céntimos como si fueran euros (por ejemplo, 3 monedas de 0,20 € como 60 €); olvidar una fila en el total.
- **Arqueo:**
  - llamar sobrante a un faltante, o al revés;
  - poner la desviación con signo;
  - dejar como desviación el total contado o el saldo del libro.

## Grupos

Los cuatro ejercicios se abren por defecto en los grupos nuevos de OAGT y PIAC; en GF están desactivados. Una migración añade los ids al final de la lista `open` de `module_exercise_defaults` de OAGT y PIAC, con la misma sentencia que la conciliación: sin repetir ids, sin tocar el resto de valores ni `group_exercise_settings`.

## Lo que queda para quien lo construya

- Los conceptos, las empresas y los textos concretos, siempre inventados y sin referencias a libros.
- Cómo se reparten las unidades del recuento para llegar al total con la desviación pedida.
- El aspecto de los dos documentos. Deben caber a 360 px dentro de `sheet-wrap`.
