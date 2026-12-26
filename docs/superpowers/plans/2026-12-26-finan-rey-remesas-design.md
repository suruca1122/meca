# Remesas de efectos: diseño

**Estado:** aprobado por la responsable el 26-12-2026.
**Informe de la normativa:** `docs/superpowers/specs/2026-12-26-finan-rey-cobertura-normativa.md`.

## Para qué

El alumnado tiene que saber liquidar una remesa de efectos descontados, como la nota que manda el banco: intereses, comisiones, gastos y líquido abonado. Y también el cargo de un efecto devuelto.

Es el primer hueco que comparten los tres módulos:
- OAGT: RA 4 b, el líquido de una negociación de efectos.
- PIAC: RA 5 e y f, la liquidación de efectos descontados y las comisiones y gastos del descuento.
- GF: RA 3.

Hoy solo existe el descuento de una letra suelta (bloque de capitalización), sin días mínimos, sin comisiones y sin remesa.

## Objetivos

- Ejercicios de una remesa de 3 a 5 efectos, con:
  - los días de cada efecto;
  - el descuento;
  - la comisión, con mínimo;
  - los gastos de correo;
  - los totales y el líquido.
- Un ejercicio de efecto devuelto: lo que el banco carga.
- Los tres niveles de siempre: paso a paso, guiado (con pistas y fallos típicos) y «como en el examen».
- Arrastre: cada casilla se corrige con lo que el alumno o la alumna ha escrito antes.
- Enunciado como texto, como documento (la nota de negociación del banco) o los dos, según el ajuste de presentación del grupo, como en el resto.

## Fuera de alcance

- Protesto, intereses de demora y gastos notariales del efecto devuelto.
- Timbre (AJD): lo paga quien emite la letra, no entra en la negociación.
- IVA: los servicios financieros están exentos.
- Coste efectivo o TAE de la remesa.
- Líneas de descuento o pólizas.
- Ajustes nuevos para el profesorado: los valores de la remesa salen del generador.

## Lo que no puede pasar

- Que un ejercicio dé un líquido negativo o un efecto con 0 días.
- Que la solución dependa de un redondeo distinto del que se hace en clase: cada importe se redondea al céntimo efecto a efecto, y los totales son la suma de los importes ya redondeados.
- Que cambien los ejercicios que ya existen del bloque de capitalización: misma semilla, mismo ejercicio.

## Reglas de cálculo

Son llamadas mías, que la responsable ha aprobado en conjunto.

- **Días:**
  - días naturales desde la fecha de negociación hasta el vencimiento: no cuenta el día de negociación y sí el de vencimiento, como `daysBetween`;
  - si salen menos de 15, se cobran 15 (días mínimos).
- **Descuento:** comercial simple, año comercial de 360 días: D = N · i · días / 360, redondeado al céntimo.
- **Comisión:**
  - un porcentaje del importe, con un mínimo en euros: C = máx(N · c, mínimo);
  - los no domiciliados tienen un porcentaje y un mínimo más altos.
- **Gastos de correo:** un importe fijo por efecto, solo en los no domiciliados.
- **Totales:**
  - total nominal, total descuento, total comisiones y total gastos;
  - el líquido es el total nominal menos el total descuento, menos el total comisiones y menos el total gastos.
- **Efecto devuelto:**
  - el banco carga el nominal más la comisión de devolución (un porcentaje con mínimo) más los gastos de correo;
  - el cargo es la suma.

## Datos generados

Son llamadas mías; el plan las fija.

- De 3 a 5 efectos, con importes entre 300 € y 6.000 € y vencimientos entre 5 y 90 días después de la negociación.
- Al menos un efecto con menos de 15 días y al menos uno no domiciliado, para que salgan el mínimo de días y el de comisión.
- El tipo anual entre el 4 % y el 9 %, en cuartos de punto.
- Comisión de los domiciliados entre el 0,3 % y el 0,5 % (mínimo de 2 a 4 €). La de los no domiciliados, 0,2 puntos más (mínimo de 4 a 6 €).
- Correo, entre 0,50 € y 1,50 €.
- Devolución: entre el 1 % y el 2 %, con un mínimo de 6 a 12 €.
- Empresas y bancos inventados, de las listas que ya tiene el programa.

## Ejercicios

Todos van en el bloque «Capitalización y descuento», después de los que ya hay, en el apartado «Remesas de efectos».

| Id | Nivel | Qué se pide |
|---|---|---|
| `remesas.dias` | paso | Días y descuento de cada efecto (con días mínimos) |
| `remesas.comisiones` | paso | Comisión y gastos de cada efecto (con mínimo) |
| `remesas.remesa.guiado` | guiado | Por efecto: días, descuento, comisión y gastos. Después, los totales y el líquido |
| `remesas.remesa` | examen | Lo mismo, sin pistas |
| `remesas.devuelto.guiado` | guiado | Comisión de devolución, gastos y cargo total |
| `remesas.devuelto` | examen | Lo mismo, sin pistas |

Fallos típicos que se explican:
- olvidar los días mínimos;
- dividir entre 365;
- contar el día de negociación;
- olvidar el mínimo de la comisión;
- poner el correo a un domiciliado;
- sumar el descuento en vez de restarlo;
- en el devuelto, olvidar el nominal.

## Módulos y grupos

- Los seis ejercicios se abren por defecto en los tres módulos.
- Una migración los añade al final de la lista `open` de los valores del centro de OAGT, PIAC y GF. Solo los añade si no están ya, para no deshacer lo que el centro haya cambiado.
- Los grupos que ya existen no cambian: el profesorado los abre en «Bloques y ajustes».

## Enfoques considerados

1. **Un bloque nuevo, «Remesas».** Queda más visible, pero obliga a tocar los bloques, los trofeos por bloque y la presentación del mapa del alumnado. Además, separa el descuento de su base.
2. **Dentro del bloque de capitalización y descuento (elegido).** Es donde está el descuento de una letra. No toca la estructura de bloques y los trofeos del bloque lo cuentan solos.
3. **Ampliar el ejercicio de descuento que ya existe con comisiones.** Lo descarté porque cambiaría ejercicios que ya existen (misma semilla, otro ejercicio) y no permite la remesa.

## Lo que queda para quien lo construya

- Estructura de archivos: carpeta `remesas/` como las demás, con modelo, generador, texto, hoja y pasos.
- El dibujo de la nota de negociación, siguiendo el de la letra (`documents/letra.ts`).
- Las etiquetas exactas de las casillas, los textos de las pistas y el orden de las casillas en la hoja guiada.
