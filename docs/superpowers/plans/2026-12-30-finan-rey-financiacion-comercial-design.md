# Comparar la financiación comercial: diseño

## Para qué

El CE c del RA 5 de PIAC pide comparar las formas de financiación comercial más habituales, y la aplicación no lo
cubre. (Del RA 5 tampoco está cubierto el CE b, medios de pago y cobro y sus documentos, que queda fuera de este
diseño.) El alumnado tiene que poder decidir, con números, qué forma de financiación
conviene, desde los dos lados de una venta a plazo.

La responsable ha decidido:

- **Los dos lados**, como dos ejercicios distintos dentro del mismo tema:
  - **quien compra:** pronto pago o pago aplazado, y si conviene pedir el dinero al banco para pagar pronto;
  - **quien vende:** adelantar el cobro de una factura con el descuento de la letra, el factoring o la póliza de
    crédito.
- **La medida:** el coste efectivo anual en simple, con año de 360 días.
- El planteamiento, los niveles, los fallos típicos y el currículo que siguen (los aprobó con «Todo bien.
  Adelante»).

## Objetivos

- Calcular el coste de cada forma en euros, lo que se recibe y el coste efectivo anual, y elegir la que conviene.
- Paso a paso, guiado y como en el examen, igual que el resto de temas.
- Corrección con arrastre: cada casilla se corrige con lo que el alumno o la alumna puso antes; también la elección.
- Pistas que reconocen los fallos típicos.

## Fuera de alcance

- Confirming, leasing, renting y préstamos a largo plazo (los préstamos ya tienen su tema).
- Coste efectivo en compuesta (TAE).
- IVA de las facturas y de las comisiones.
- Riesgo de impago, recurso o no recurso en el factoring (solo se nombra en el enunciado).

## Enfoques

- **A. Solo quien compra.** Lo más corto, pero deja fuera el factoring y la póliza.
- **B. Solo quien vende.** Aprovecha las remesas, pero deja fuera el pronto pago.
- **C. Los dos lados, como dos ejercicios del mismo tema.** Elegido por la responsable: cubre lo que se da en
  clase, a costa de casi el doble de trabajo.

Para la medida se consideraron el coste efectivo anual en simple (elegido), el coste total en euros (no sirve
cuando los pagos caen en fechas distintas) y el coste efectivo en compuesta (con plazos cortos da casi lo mismo y
alarga la cuenta).

Construcción (decisión de quien diseña): un módulo nuevo `financiacion/` junto a `equivalencia/`, con su modelo,
generador, textos, hoja y paso a paso, y las piezas compartidas de siempre (hoja, ayudas, documentos). No se tocan
las remesas ni los préstamos.

## La regla del coste efectivo anual

**Coste efectivo anual (%) = coste en euros / dinero que se recibe × 360 / días × 100**

- **Dinero que se recibe:** lo que llega de verdad al empezar, ya descontado todo lo que se cobra en ese momento.
- **Días:** los que dura la financiación (los que se adelanta el pago o el cobro), no el plazo total de la factura.
- Se pide con dos decimales y admite ±0,005 puntos.
- Cada interés y cada comisión se redondea al céntimo antes de sumar.

## Quien compra: pronto pago o pago aplazado

### Datos

- Una empresa recibe una factura de un proveedor (de 2.000 € a 60.000 €, en múltiplos de 100 €).
- El proveedor ofrece un descuento por pronto pago del 1 % al 3 % (de 0,5 en 0,5) si se paga **n** días antes del
  vencimiento (30, 45, 60 o 90 días).
- El banco presta lo que hace falta para pagar pronto, a **n** días: tipo del 4 % al 12 % (de 0,25 en 0,25) y
  comisión de apertura del 0 % al 1 % (de 0,25 en 0,25) sobre lo prestado.

### Cálculo

- **Pronto pago:** descuento = factura × %; se paga = factura − descuento.
  - Renunciar al descuento es como pedir prestado lo que se paga durante n días y devolver la factura entera.
  - Coste en euros: el descuento. Se recibe: lo que se paga pronto. Coste anual = descuento / se paga × 360 / n.
- **Banco:** préstamo = lo que se paga pronto.
  - Intereses = préstamo × tipo × n / 360. Comisión = préstamo × %.
  - Coste en euros = intereses + comisión. Se recibe = préstamo − comisión.
- **Qué conviene:** pagar pronto con el dinero del banco si su coste anual es menor que el de renunciar al
  descuento; si no, pagar al vencimiento.

### Ejemplo C1 (inventado)

Factura de 10.000 €, 2 % de descuento pagando 60 días antes. El banco presta 9.800 € a 60 días al 8 % con un 0,5 %
de comisión.

| | Coste | Se recibe | Coste anual |
|---|---|---|---|
| Renunciar al descuento | 200,00 | 9.800,00 | 12,24 % |
| Préstamo del banco | 130,67 + 49,00 = 179,67 | 9.751,00 | 11,06 % |

Conviene pagar pronto con el préstamo del banco.

## Quien vende: adelantar el cobro de una factura

### Datos

- Una empresa tiene una factura a cobrar (de 5.000 € a 80.000 €, en múltiplos de 100 €) que vence dentro de
  **n** días (30, 45, 60, 90 o 120) y necesita el dinero ya. Tiene tres ofertas:
  - **Descuento de la letra:** tipo de descuento del 4 % al 10 % (de 0,25 en 0,25) y comisión del 0,2 % al 1 %
    del nominal (de 0,1 en 0,1), con un mínimo de 3 €.
  - **Factoring:** anticipo del 70 % al 90 % de la factura (de 5 en 5), con un tipo del 5 % al 12 % sobre el
    anticipo, y comisión de factoring del 0,5 % al 3 % del nominal (de 0,25 en 0,25).
  - **Póliza de crédito:** límite mayor que la factura (factura + 10 % a 50 %, redondeado a 1.000 €), tipo del
    5 % al 12 % sobre lo dispuesto, que es la factura, y comisión de apertura del 0,25 % al 1 % del límite.

### Cálculo

- **Descuento:** descuento = nominal × tipo × n / 360; comisión = máx(nominal × %, 3 €). Coste = descuento +
  comisión. Se recibe = nominal − coste.
- **Factoring:** anticipo = nominal × %; intereses = anticipo × tipo × n / 360; comisión = nominal × %.
  Coste = intereses + comisión. Se recibe = anticipo − coste. El resto de la factura llega al vencimiento y no es
  financiación.
- **Póliza:** intereses = dispuesto × tipo × n / 360 (se pagan al final); comisión de apertura = límite × %.
  Coste = intereses + comisión. Se recibe = dispuesto − comisión.
- **Qué conviene:** la de coste anual más bajo.

### Ejemplo V1 (inventado)

Factura de 20.000 € a 60 días.

| | Datos | Coste | Se recibe | Coste anual |
|---|---|---|---|---|
| Descuento | 6 %, comisión 0,5 % | 200,00 + 100,00 = 300,00 | 19.700,00 | 9,14 % |
| Factoring | anticipo 80 % al 7 %, comisión 1,5 % | 186,67 + 300,00 = 486,67 | 15.513,33 | 18,82 % |
| Póliza | límite 25.000 €, 8 %, apertura 0,5 % | 266,67 + 125,00 = 391,67 | 19.875,00 | 11,82 % |

Conviene el descuento de la letra.

## Generador

- Todo con la semilla, sin `sort` con comparación al azar.
- Quien compra: en más o menos la mitad de los casos conviene el banco. La diferencia entre los dos costes anuales
  es de al menos 0,25 puntos.
- Quien vende: la mejor gana a la segunda por al menos 0,25 puntos. En más o menos la mitad de los casos, la de
  tipo de interés más bajo no es la mejor (por sus comisiones o porque se aplica a otra base).
- *(Decisión de quien diseña.)* Quien vende: la mejor sale de la semilla entre las tres, más o menos un tercio de
  las veces cada una, para que la respuesta no se aprenda de memoria. Con los rangos de arriba sorteados al azar,
  el factoring casi nunca gana (un 3 %); el generador elige primero cuál debe ganar y repite el sorteo hasta que
  gane esa.

## Hojas

**Quien compra:**

```
                          Coste      Se recibe    Coste anual
Renunciar al descuento    [      ]   [        ]   [     ] %
Préstamo del banco        [      ]   [        ]   [     ] %
¿Qué conviene?   [ Pagar pronto con el préstamo / Pagar al vencimiento ▾ ]
```

En el guiado, antes de esas filas: el descuento, los intereses y la comisión del banco, cada uno en su casilla.

**Quien vende:**

```
               Coste      Se recibe    Coste anual
Descuento      [      ]   [        ]   [     ] %
Factoring      [      ]   [        ]   [     ] %
Póliza         [      ]   [        ]   [     ] %
¿Cuál conviene?  [ elegir ▾ ]
```

En el guiado, antes: los intereses y la comisión de cada forma (y el anticipo del factoring), cada uno en su
casilla.

En el examen, las mismas casillas que en el guiado, sin pistas ni «Ver cómo se calcula». La elección acepta la
que conviene con los números del alumno o la alumna (arrastre), como en comparar depósitos.

## Ejercicios

En el bloque de capitalización, después de la equivalencia:

- Paso a paso:
  - **«Financiación: coste del pronto pago»**: el descuento, lo que se paga y el coste anual de renunciar a él;
  - **«Financiación: coste de una forma de financiación»**: una sola forma de quien vende (descuento, factoring o
    póliza, según la semilla), con su coste, lo que se recibe y su coste anual.
- Guiados: **«Pronto pago o banco, guiado»** y **«Adelantar el cobro, guiado»**.
- Examen: **«Pronto pago o banco»** y **«Adelantar el cobro»**.

## Fallos típicos (una pista para cada uno)

- Dividir el coste entre el nominal o la factura en vez de entre lo que se recibe.
- Olvidar la comisión en el coste.
- Usar los días del plazo total de la factura, o 365 días, en vez de los días que dura la financiación.
- En el pronto pago, dividir entre la factura (2 % × 360 / 60 = 12 %, en vez de 12,24 %).
- En el factoring, calcular los intereses sobre la factura entera en vez de sobre el anticipo.
- En la póliza, calcular la comisión sobre lo dispuesto en vez de sobre el límite.
- Elegir la forma de tipo de interés más bajo en vez de la de coste anual más bajo.

## Configuración

Nueva tarjeta **«Opciones de la financiación comercial»** en «Configuración de los ejercicios», con
**«Cómo se presenta»**: Enunciado, Documento o los dos.

*(Decisión de quien diseña.)* Con «Documento», cada oferta de financiación llega en una ficha de oferta (la de los
préstamos): el préstamo del banco para quien compra; el descuento de la letra, el factoring y la póliza para quien
vende. Los datos de la factura y el descuento por pronto pago del proveedor se quedan en el texto del enunciado. Unos ajustes guardados sin esta
opción se leen con «Las dos»; en un examen ya creado, con «Enunciado».

## Currículo

- Tema nuevo `financiacion`.
- PIAC: RA5 c, f. GF: RA3 f. OAGT: nada.

## Grupos

Una migración añade los seis ejercicios al final de la lista de abiertos de los valores del centro de PIAC y GF,
sin repetir. Los grupos que ya existen no cambian.

## Lo que queda para quien lo construya

- Los ids (`financiacion.*`), los textos de los enunciados y los nombres de los bancos y de la empresa de
  factoring se inventan; nada copiado de libros.
- Si se despliega, primero las cuatro funciones y después la web, porque el servidor regenera los ejercicios.
