# Conciliación bancaria: diseño

## Para qué

El alumnado de OAGT (RA 1 e) y de PIAC (RA 7 d) tiene que cotejar el extracto del banco con el libro de bancos de la empresa. Hoy la aplicación tiene extractos, pero no los coteja con nada (ver `2026-12-26-finan-rey-cobertura-normativa.md`).

En clase se hace así, y así lo hará la aplicación:
1. **Punteo:** ver qué apuntes están en los dos documentos y cuáles no.
2. **Diferencias:** anotarlas en el lado que corresponde, para que el saldo contable y el bancario cuadren.
3. **Saldo conciliado:** llegar al mismo saldo por los dos lados.

La profesora pidió además que **siempre haya comisiones del banco que la empresa no ha apuntado en su contabilidad**.

## Objetivos

- **Ejercicios:** cuatro nuevos en el bloque «Cuentas bancarias»: dos paso a paso, uno guiado y uno de examen.
- **Documentos:** un extracto y un libro de bancos de un mes, hechos con la semilla, como el resto de ejercicios.
- **Punteo:** con una pregunta por apunte, que se corrige igual en práctica y en examen.
- **Estado de conciliación:** con totales por grupo y el saldo conciliado de los dos lados.
- **Corrección:** cada casilla se corrige con las respuestas anteriores del alumno o la alumna (arrastre).
- **Fallos:** los típicos tienen su explicación.

## Fuera de alcance

- Los asientos contables de ajuste en el libro diario.
- Las partidas pendientes del mes anterior: los dos documentos empiezan el mes con el mismo saldo.
- Errores del banco: los errores de importe solo están en el libro de la empresa, que es lo habitual en clase.
- IVA: las comisiones bancarias están exentas.
- Varias cuentas a la vez, y ajustes nuevos en «Bloques y ajustes».
- Marcar sobre los documentos (se descartó: ver «Enfoques»).

## Lo que no puede pasar

- Que los dos saldos conciliados no coincidan en la solución.
- Que un saldo sea negativo en algún momento del mes.
- Que un ejercicio no tenga ninguna comisión sin apuntar.
- Que el enunciado o los documentos den la clasificación o los totales.
- Que cambien los ejercicios de cuentas que ya existen. Con la misma semilla, tienen que dar lo mismo.
- Que cambien los grupos que ya existen.

## Enfoques

Se consideraron tres maneras de hacer el punteo en pantalla:

- **A. Una pregunta por apunte.** Es la elegida por la profesora.
  - Una tabla con cada apunte y una casilla de elegir.
  - Usa las casillas `choice` que ya existen, y se corrige y se arrastra igual en práctica y en examen.
  - Funciona en el móvil.
- **B. Marcar las líneas sobre los dos documentos.** Es lo más parecido al papel, pero:
  - es una forma de responder nueva en toda la aplicación;
  - es difícil de corregir en el examen;
  - se maneja mal a 360 px.
- **C. Sin punteo en pantalla, solo el estado.** Es lo más sencillo, pero deja sin corregir justo lo que pide el RA.

## Cómo es un ejercicio

### Datos

- **Datos generales:** una empresa (`COMPANIES`), un banco (`BANKS`) y un mes de 2027.
- **Mismo saldo inicial:** el extracto y el libro empiezan el día 1 con el mismo saldo, entre 3.000 y 20.000 €.
- **Apuntes que coinciden:** de 5 a 8, presentes en los dos documentos con el mismo importe (ingresos, pagos, recibos ya apuntados…).
- **Diferencias:** de 3 a 6.

| Clase | Dónde aparece | Ejemplos | Efecto en la conciliación |
|---|---|---|---|
| **Comisión del banco no apuntada** | solo en el extracto (cargo) | mantenimiento, transferencia, ingreso de cheques, devolución de recibo, administración | resta del saldo del libro |
| Otro cargo no apuntado | solo en el extracto (cargo) | recibo domiciliado, efecto devuelto | resta del saldo del libro |
| Abono no apuntado | solo en el extracto (abono) | transferencia recibida, intereses | suma al saldo del libro |
| Pago que el banco no ha cargado | solo en el libro (Haber) | cheque emitido sin cobrar, transferencia emitida pendiente | resta del saldo del banco |
| Ingreso que el banco no ha abonado | solo en el libro (Debe) | ingreso o cheque depositado a fin de mes | suma al saldo del banco |
| Error de importe en el libro | en los dos, con importes distintos | 1.520 apuntado en lugar de 1.250 | corrige el saldo del libro (con signo) |

**Reglas de la generación:**
- Siempre hay al menos una comisión no apuntada; a veces, dos. Las comisiones van de 2 € a 60 €.
- En cada ejercicio hay diferencias de los dos lados: al menos una en el banco y al menos una en la empresa.
- El error de importe sale en uno de cada tres ejercicios, más o menos. Es una transposición de cifras o un cero de más o de menos.
- Las diferencias de la empresa (pagos sin cargar e ingresos sin abonar) se apuntan en los últimos días del mes.

### Pantalla

- **Documentos:**
  - el extracto, que ya existe como documento `extracto`;
  - el libro de bancos, un documento nuevo con las columnas Fecha, Concepto, Debe, Haber y Saldo.

  Se ven según `settings.accounts.presentation`. En el modo «texto», el enunciado los da como dos tablas de datos.

- **Punteo:** una fila por operación, en orden de fecha.
  - Una operación que está en los dos documentos sale una sola vez, igual que un error de importe.
  - La casilla de elegir tiene estas cuatro opciones:
    1. «Está en los dos»
    2. «La empresa no lo ha apuntado»
    3. «El banco no lo ha apuntado»
    4. «Error de importe en el libro»
  - Cada fila muestra solo la fecha y el concepto, sin importe. Los importes se leen en los documentos. *(Decisión mía: con el importe, o con dos importes en los errores, la fila delataría la respuesta.)*
  - El concepto de una operación que está en los dos documentos es el mismo en los dos.

- **Estado de conciliación:**

```
Saldo según el banco                 [ ]   Saldo según el libro                     [ ]
+ Ingresos que el banco no ha abonado [ ]   + Abonos del banco sin apuntar           [ ]
− Pagos que el banco no ha cargado    [ ]   − Comisiones del banco sin apuntar       [ ]
                                           − Otros cargos del banco sin apuntar     [ ]
                                           ± Errores del libro                      [ ]
Saldo conciliado                     [ ]   Saldo conciliado                         [ ]
```

  - Los saldos de partida se leen de los documentos: son casillas.
  - Cada total suma los importes de las filas que el alumno o la alumna ha clasificado en ese grupo. Así, un punteo mal hecho se arrastra.
  - La casilla de errores lleva signo: es lo que hay que sumar o restar al libro para corregirlo.
  - Los dos saldos conciliados se calculan con las casillas del propio alumno o alumna.
  - El total de comisiones tiene su propia casilla, a petición de la profesora.

### Ejercicios

| Id | Nivel | Qué se pide |
|---|---|---|
| `cuentas.conciliacion.punteo` | paso | solo el punteo |
| `cuentas.conciliacion.estado` | paso | el estado, con el punteo ya hecho (la clasificación se da en la tabla) |
| `cuentas.conciliacion.guiado` | guiado | punteo y estado, con pistas y «Ver cómo se calcula» |
| `cuentas.conciliacion` | examen | punteo y estado, sin ayuda |

Van al final del bloque «Cuentas bancarias», en el orden de la tabla.

### Fallos típicos

- **En el punteo:**
  - Clasificar un apunte del extracto como «El banco no lo ha apuntado», o al revés. El mensaje explica dónde está el apunte.
  - Marcar como «Está en los dos» un error de importe. El mensaje dice que los importes no coinciden.
- **En el estado:**
  - Restar en lugar de sumar, o al revés. Por ejemplo, sumar al banco un cheque sin cobrar.
  - Sumar las comisiones al libro. Se restan, porque el banco ya las ha cobrado.
  - Poner el error del libro con el signo cambiado.
  - Confundir el Debe y el Haber del libro con los del extracto. Para la empresa, un ingreso va al Debe; en el extracto, el banco lo abona en su Haber.
  - Dejar el saldo conciliado igual que el saldo de partida.

## Grupos

Los cuatro ejercicios se abren por defecto en los grupos nuevos de OAGT y PIAC, y en GF están desactivados.

Una migración añade los ids al final de la lista `open` de `module_exercise_defaults` de OAGT y PIAC:
- sin repetir los que ya estén;
- sin tocar el resto de valores;
- sin cambiar `group_exercise_settings`.

Es la misma sentencia que la de las remesas.

## Lo que queda para quien lo construya

- Los conceptos y los textos concretos, siempre inventados y sin referencias a libros.
- Cómo se reparten los importes. La condición es que ningún saldo sea negativo y que los fallos típicos no coincidan con la respuesta buena.
- El aspecto del libro de bancos. Debe parecerse al extracto y caber a 360 px dentro de `sheet-wrap`.
