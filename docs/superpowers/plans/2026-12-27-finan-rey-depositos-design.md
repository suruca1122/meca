# Rentabilidad de los depósitos: diseño

## Para qué

Hoy la aplicación no tiene ningún ejercicio de depósitos (ver `2026-12-26-finan-rey-cobertura-normativa.md`). El currículo lo pide:
- **OAGT:** RA2 h («Se ha calculado la rentabilidad y coste financiero de algunos instrumentos financieros de inversión») y RA4 h («Se han comparado productos financieros bajo las variables coste/rentabilidad»).
- **GF:** RA3 b (las operaciones para valorar cada producto) y RA3 h («Se han comparado las rentabilidades… de cada una de las formas de ahorro o inversión»).
- **PIAC:** no lo pide.

Es lo que hace quien lleva la tesorería de una empresa con dinero que le sobra unos meses: lo mete en un depósito a plazo fijo y tiene que saber cuánto va a cobrar de verdad y qué oferta de banco le conviene.

La profesora eligió que el alumnado sepa hacer las dos cosas:
- **Intereses y capital final:** el interés bruto, la retención, el interés neto y lo que se cobra.
- **Rentabilidad efectiva:** la rentabilidad anual real, antes y después de la retención y con las comisiones, y comparar ofertas por lo que se gana y por esa rentabilidad.

El profesorado elige en los Bloques qué ejercicios abre.

## Objetivos

- **Ejercicios:** seis nuevos en el bloque «Capitalización y descuento»: dos paso a paso, dos guiados y dos de examen.
- **Datos:** un depósito (o dos o tres ofertas) hecho con la semilla.
- **Corrección:** con arrastre; cada casilla se corrige con las respuestas anteriores del alumno o la alumna.
- **Fallos:** los típicos tienen su explicación, cada uno con un solo mensaje en todo el ejercicio.
- **Etiquetas:** salen en los Bloques: OAGT-RA2: h · RA4: h y GF-RA3: b, h.
- **Por defecto:** abiertos en OAGT y GF, cerrados en PIAC.

## Fuera de alcance

- Depósitos de tipo variable, estructurados o en divisas; fondos, letras del Tesoro y bonos.
- Reinvertir los intereses que se cobran cada cierto tiempo.
- Fechas exactas y años de 360 o 365 días: el plazo va en meses.
- La declaración de la renta y el tratamiento fiscal de la comisión o de la cancelación: solo la retención del 19 % sobre los intereses.
- La TAE oficial del Banco de España (ver «Rentabilidad»).
- Las cuentas remuneradas, que ya están en la liquidación de cuentas.

## Enfoques

**Qué tiene que saber hacer el alumnado:**
- **A. Intereses y capital final:** comparar ofertas solo por lo que se cobra.
- **B. Además, la rentabilidad efectiva anual.**

Eligió A y B, con ejercicios separados para que cada grupo abra lo suyo.

**Cómo calcular la rentabilidad cuando los intereses se cobran cada cierto tiempo:**
- **Exacta:** la TIR de los cobros. Pide una calculadora financiera o tanteo, y no es lo que se trabaja en estos módulos.
- **Sin reinvertir** (la elegida, decisión de quien diseña): se suman los intereses cobrados y se anualiza la ganancia total. Se calcula con la calculadora de la clase. Con comisiones, puede ordenar las ofertas distinto que la ganancia neta, porque la comisión también sube lo que se pone; ver «Hoja de comparar».

**Dónde va el código:** una carpeta nueva `depositos/` con su modelo, generador, textos, hoja, pasos y ayudas, como la caja y la conciliación. La capitalización compuesta y las fórmulas de redondeo que ya existen se reutilizan; el módulo `capital/` no se toca.

## El depósito

### Datos

- **Titular:** una empresa de la lista de empresas inventadas.
- **Banco:** inventado, de la lista que ya usan las ofertas de préstamo. Con dos o tres ofertas, cada una de un banco distinto.
- **Capital:** de 1.000 € a 50.000 €, en múltiplos de 100 €.
- **Plazo:** 3, 6, 9 o 12 meses, o 2 o 3 años.
- **TIN:** del 0,50 % al 4,00 %, de 0,05 en 0,05.
- **Pago de los intereses:**
  - **Al vencimiento:** con plazo de hasta 12 meses, en capitalización simple: interés = capital × TIN × meses / 12. Con 2 o 3 años, en compuesta anual: capital × (1 + TIN)^años − capital.
  - **Cada cierto tiempo** (mensual, trimestral, semestral o anual): cada liquidación es capital × TIN / liquidaciones al año, y se paga a la cuenta de la empresa, sin sumarse al capital. Solo con períodos que dividen el plazo y dan al menos dos liquidaciones. Mensual solo con plazos de hasta 12 meses, para que la hoja no pase de 12 liquidaciones.
- **Retención:** 19 % de cada liquidación, redondeada al céntimo en cada una. Es el mismo 19 % que la liquidación de cuentas.
- **Comisión de apertura** (si el grupo las tiene activadas, más o menos en 1 de cada 3 depósitos): de 10 € a 60 €, en euros enteros, pagada al abrir. **Nunca hay pérdidas** (decisión de quien diseña): la comisión no pasa de la mitad del interés neto total (también con cancelación). Si con esos datos no cabe una de 10 €, ese depósito va sin comisión.
- **Cancelación anticipada** (si el grupo la tiene activada, solo en depósitos de hasta 12 meses con intereses al vencimiento, más o menos 1 de cada 4):
  - la empresa cancela al cabo de unos meses enteros, menos que el plazo;
  - el banco paga los intereses de esos meses a un tipo de cancelación más bajo que el TIN, que da la ficha;
  - la retención se calcula sobre lo que se paga.

  Así la penalización es «cobrar menos interés», que es como lo cuentan las fichas de los bancos.
- **Redondeo:** cada interés y cada retención se redondean al céntimo antes de sumar.

### Rentabilidad

- **Importes:**
  - **Lo que pone la empresa:** el capital más la comisión de apertura.
  - **Lo que recibe antes de la retención:** el capital más todos los intereses brutos.
  - **Lo que recibe después de la retención:** el capital más todos los intereses netos.
- **Rentabilidad efectiva anual:** (lo que recibe / lo que pone)^(12 / meses) − 1, en tanto por ciento con dos decimales.
  - **Bruta:** con lo que recibe antes de la retención.
  - **Neta:** con lo que recibe después.
  - **Con cancelación:** «meses» son los meses que duró de verdad.
- **Ganancia neta:** intereses netos − comisión.

En el enunciado y en las pistas se llama «rentabilidad efectiva anual» y no TAE. En la pista se explica que se suman los intereses sin reinvertirlos.

### Documentos

Siguen un ajuste nuevo, `settings.deposits.presentation` («Enunciado», «Documento» o «Las dos», como los demás bloques).
- **Ficha del depósito** (`documents/deposito.ts`, con el estilo de la oferta de préstamo): banco, titular, nombre del producto, importe, plazo, TIN, liquidación de intereses, «Retención a cuenta del IRPF: 19 %», comisión de apertura y condiciones de cancelación anticipada (el tipo de cancelación) cuando las hay.
  - No da intereses, rentabilidades ni TAE.
  - En «Enunciado» los mismos datos van en una tabla de datos.
- **Comparar:** una ficha por oferta.

### Hoja del depósito

1. **Intereses:**
   - **Con liquidaciones periódicas:** número de liquidaciones, interés bruto de cada liquidación, retención de cada liquidación, interés neto de cada liquidación (todas iguales) y, debajo, los totales: bruto, retención y neto.
   - **Al vencimiento o con cancelación:** interés bruto, retención e interés neto.
2. **Lo que se cobra:**
   - capital más intereses netos;
   - si hay comisión, la ganancia neta.
3. **Rentabilidad:** rentabilidad efectiva anual bruta y neta, en %.

**Arrastre y tolerancias:**
- Cada casilla depende de las anteriores del alumno o la alumna.
- Los importes llevan la tolerancia habitual de ±1 céntimo y las rentabilidades, ±0,005 puntos, como la TAE de los tantos equivalentes (que se den con dos decimales bien redondeados).

### Hoja de comparar

Dos o tres ofertas con el mismo capital y el mismo plazo, y distinto TIN, pago de intereses o comisión. No hay cancelación.
- **Por oferta:** interés neto total, ganancia neta y rentabilidad efectiva anual neta.
- **Al final:** casilla de elegir «¿Qué oferta conviene?», con los nombres de los bancos. Se corrige con sus ganancias netas (arrastre). Si dos quedan iguales con sus números, valen las dos.

**Ofertas sin empate y sin contradicción** (decisión de quien diseña):
- la ganancia neta de la mejor supera a la segunda en al menos 1 €;
- su rentabilidad neta supera a la segunda en al menos 0,05 puntos;
- la mejor por ganancia y la mejor por rentabilidad son la misma oferta. El generador descarta las ofertas en que no coinciden, así que elegir por cualquiera de los dos criterios da la respuesta correcta.

**Trampa:** con las comisiones activadas, más o menos en la mitad de los ejercicios la oferta de TIN más alto no es la que conviene, por la comisión o por el pago de intereses.

### Ejercicios

| Id | Nivel | Título | Qué pide |
|---|---|---|---|
| `capitalizacion.depositos.intereses` | paso | Depósito: intereses y retención | La parte 1 y 2 de la hoja del depósito. |
| `capitalizacion.depositos.rentabilidad` | paso | Depósito: rentabilidad efectiva | Da los intereses ya calculados en el enunciado; pide la parte 3. |
| `capitalizacion.depositos.guiado` | guiado | Depósito a plazo fijo, guiado | La hoja entera, con pistas. |
| `capitalizacion.depositos.comparar.guiado` | guiado | Comparar depósitos, guiado | La hoja de comparar, con pistas. |
| `capitalizacion.depositos` | examen | Depósito a plazo fijo | La hoja entera, sin ayuda. |
| `capitalizacion.depositos.comparar` | examen | Comparar depósitos | La hoja de comparar, sin ayuda. |

`DEPOSITOS_VERSION = 1`.

### Fallos típicos

Cada uno con su id único y un solo mensaje en todo el ejercicio:
- `tin-sin-plazo`: usa el TIN anual entero en un plazo de meses (no multiplica por meses / 12) o no lo divide entre las liquidaciones del año.
- `simple-en-anios`: interés simple en un depósito de 2 o 3 años con intereses al vencimiento.
- `compuesta-en-meses`: interés compuesto en un depósito de hasta 12 meses.
- `liquidaciones-por-meses`: pone como número de liquidaciones los meses del plazo.
- `retencion-sobre-capital`: el 19 % del capital, o del capital más intereses.
- `sin-retencion`: el neto igual al bruto.
- `cancelacion-al-tin`: con cancelación, usa el TIN en lugar del tipo de cancelación, o el plazo entero en lugar de los meses que duró.
- `comision-olvidada`: la rentabilidad sin sumar la comisión a lo que pone la empresa.
- `sin-anualizar`: la rentabilidad del plazo entero, sin elevar a 12 / meses.
- `elige-por-tin`: en comparar, elige la de TIN más alto cuando, con sus propios números, conviene otra.

## Ajustes

Un grupo nuevo `deposits` en los ajustes: `presentation` («Las dos» por defecto), `commissions` (sí por defecto) y `cancellation` (sí por defecto).
- **En los Bloques:** se ven en el bloque «Capitalización y descuento», como los de capitalización.
- **Ajustes guardados sin `deposits`:** se leen con los valores por defecto. En un examen ya creado, la presentación es «Enunciado», como los demás bloques.

## Currículo

- **Tema nuevo:** `depositos`, con el prefijo `capitalizacion.depositos` antes de `capitalizacion` en `PREFIXES`.
- **Tabla:** OAGT: RA2: h · RA4: h | PIAC: — | GF: RA3: b, h.
- **Textos oficiales:** los de esos CE ya están en `curriculumTexts.ts`.
- **Prueba:** la que ya exige que todo ejercicio tenga tema la cubre.

## Grupos

- **Migración** (como la de la caja): añade los seis ids al final de la lista `open` de los valores del centro de OAGT y GF, sin repetir los que ya estén.
- **Grupos que ya existen:** no cambian.
- **Prueba pgTAP:** la migración, como la de la caja.

## Lo que queda para quien lo construya

- Los nombres de los productos («Depósito Plazo 12», «Depósito Creciente»…) y el texto de las condiciones de las fichas, inventados.
- El orden exacto de las casillas dentro de cada parte y los textos de las pistas.
- Cómo se ven los ajustes nuevos en los Bloques, siguiendo los de capitalización.
- Las pruebas: generador con muchas semillas (rangos, sin empates, la trampa más o menos en la mitad), hoja, textos, documentos, catálogo, ajustes, currículo, pgTAP de la migración y una prueba en el navegador.
