# Libro de caja y arqueo: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cuatro ejercicios de caja al final del bloque de cuentas: llevar el libro de caja de un día, contar los billetes y monedas y hacer el arqueo. Abiertos por defecto en OAGT y PIAC.

**Architecture:**
- Una carpeta nueva, `supabase/functions/_shared/finan/caja/`, con `model.ts`, `scenario.ts`, `text.ts`, `sheet.ts` y `steps.ts`.
- Los documentos, en `documents/caja.ts`: dos tipos nuevos de `FinanDocument`, `caja` (hoja de operaciones) y `recuento` (hoja de recuento), dibujados en `src/finan/documents/Caja.tsx` y `Recuento.tsx`.
- Una migración añade los ids a los valores del centro de OAGT y PIAC.
- Sigue el patrón de `conciliacion/` en todo: `builder()`, `forLevel`, `mk`, `present(…, settings.accounts.presentation)`.

**Tech Stack:** React 19, TypeScript, Vite, Vitest; Supabase (Postgres con pgTAP y Edge Functions en Deno); Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-finan-rey-arqueo-design.md`.

## Global Constraints

- **Textos:** en español correcto y con lenguaje inclusivo («el alumno o la alumna»). Ni referencias a libros ni ejemplos copiados de libros; los ejemplos de este plan son inventados.
- **Importes:** en céntimos (`Cents`), positivos.
- **Casillas de importe de la caja:** todas con `tolerance: 0`. Se corrigen al céntimo exacto.
- **Valores del recuento**, en céntimos y en este orden: 50000, 20000, 10000, 5000, 2000, 1000, 500 (billetes); 200, 100, 50, 20, 10, 5, 2, 1 (monedas).
- **Opciones del arqueo**, en este orden (índices 0 a 2): «Cuadra», «Sobrante», «Faltante».
- **Datos:**
  - un día laborable de 2027;
  - saldo inicial de 100 € a 600 €;
  - de 5 a 8 operaciones, de 2 € a 400 €;
  - ningún saldo es negativo;
  - el recuento tiene de 6 a 10 valores distintos, cada uno con al menos una unidad;
  - la desviación es de 0,01 € a 20 €, y 0 en uno de cada cuatro ejercicios más o menos;
  - sobrantes y faltantes salen en partes parecidas.
- **Documentos y enunciado:** nunca dan los saldos del libro, los subtotales, el total contado, el resultado ni la desviación.
- **Lo que ya existe no cambia:** los demás ejercicios dan lo mismo con la misma semilla, y los grupos que ya existen no cambian.
- **Commits:** terminan con:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `arqueo`. No se fusiona, no se aplican migraciones en producción y no se despliega sin permiso de la responsable.

## Review Focus

1. **Desviación de un céntimo:** con 0,01 € de faltante, contestar «Cuadra» y 0,00 está mal, y el total contado con un céntimo de más está mal. Prueba en la Task 4.
2. **Recuento imposible:** con un total contado bajo o raro, el generador encuentra siempre de 6 a 10 valores que suman el total exacto. Prueba en la Task 2.
3. **Monedas como euros:** el fallo «3 × 0,20 = 60» solo se ofrece en las monedas de menos de 1 €, y nunca coincide con la respuesta buena. Prueba en la Task 4.
4. **Arrastre:** un saldo mal en la fila 2 arrastra los siguientes y el saldo del libro; un subtotal mal arrastra el total; el resultado y la desviación se corrigen con el saldo y el total del alumno o la alumna. Prueba en la Task 4.
5. **Móvil:** con 8 operaciones y 10 valores de recuento, la página no pasa de 360 px. Prueba en la Task 7.

## Ejemplo resuelto A1 (inventado)

Datos:
- Empresa: Papelería Albelda, S. L.
- Día: miércoles 14 de abril de 2027.
- Saldo inicial de la caja: 250,00 €.

| Concepto | Tipo | Importe | Debe | Haber | Saldo |
|---|---|---|---|---|---|
| Venta al contado | cobro | 86,40 | 86,40 | | 336,40 |
| Taxi a la notaría | pago | 14,50 | | 14,50 | 321,90 |
| Material de oficina | pago | 37,85 | | 37,85 | 284,05 |
| Cobro de Viveros Alhama | cobro | 120,00 | 120,00 | | 404,05 |
| Sellos y correos | pago | 9,20 | | 9,20 | 394,85 |
| Ingreso de efectivo en el banco | pago | 200,00 | | 200,00 | 194,85 |

Recuento:

| Valor | Unidades | Subtotal |
|---|---|---|
| 100 € | 1 | 100,00 |
| 50 € | 1 | 50,00 |
| 20 € | 1 | 20,00 |
| 10 € | 1 | 10,00 |
| 5 € | 2 | 10,00 |
| 2 € | 1 | 2,00 |
| 1 € | 2 | 2,00 |
| 0,20 € | 1 | 0,20 |
| 0,10 € | 1 | 0,10 |
| 0,05 € | 1 | 0,05 |

Resultado:
- **Saldo del libro:** 194,85 €.
- **Total contado:** 194,35 €.
- **Arqueo:** faltante (opción 2) de 0,50 €.

---

### Task 1: Modelo

**Files:**
- Create: `supabase/functions/_shared/finan/caja/model.ts`
- Create: `tests/unit/finan/exampleCaja.ts`, con A1
- Test: `tests/unit/finan/caja-model.test.ts`

**Interfaces:**
- Produces:
  - Los tipos:
    ```ts
    type CashOp = { concept: string; sign: 1 | -1; amount: Cents }   // 1 = cobro
    type CountRow = { value: Cents; units: number }                  // de mayor a menor valor
    type CashDay = { company: string; date: IsoDate; opening: Cents; ops: CashOp[]; count: CountRow[] }
    ```
  - Las constantes:
    ```ts
    export const DENOMINATIONS = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1]
    export const RESULT_OPTIONS = ['Cuadra', 'Sobrante', 'Faltante']
    ```
  - Las funciones:
    - `cashRows(d): { op: CashOp; balance: Cents }[]`
    - `bookBalance(d): Cents`
    - `countedTotal(d): Cents`
    - `resultOf(book: Cents, counted: Cents): 0 | 1 | 2`: 1 si contado > libro, 2 si contado < libro.
    - `deviationOf(book, counted): Cents`: el valor absoluto.

- [ ] **Step 1: Write the failing tests.** Con A1:
  - los saldos de `cashRows` son `[33640, 32190, 28405, 40405, 39485, 19485]`;
  - `bookBalance` da 19485 y `countedTotal`, 19435;
  - `resultOf(19485, 19435)` da 2 y `deviationOf`, 50;
  - `resultOf(100, 100)` da 0 y `resultOf(100, 101)`, 1.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/caja-model.test.ts`. Expected: FAIL, porque el módulo no existe.
- [ ] **Step 3: Implement** `model.ts`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Caja: modelo"`

### Task 2: Generador

**Files:**
- Create: `supabase/functions/_shared/finan/caja/scenario.ts`
- Test: `tests/unit/finan/caja-scenario.test.ts`

**Interfaces:**
- Consumes: la Task 1, `COMPANIES` (de `budget/scenario.ts`), `createRng`, `isWeekend`.
- Produces:
  - `generateCashDay(seed: number): CashDay`, con `createRng(seed ^ 0x51ed27c3)`;
  - `countFor(rng, total: Cents): CountRow[]`, el reparto del recuento.

**Reglas:** las de Global Constraints, y además:
- **Conceptos:** inventados y sin repetir en el día. Cobros: «Venta al contado», «Cobro de <cliente>», «Reintegro del banco para la caja». Pagos: «Taxi…», «Material de oficina», «Sellos y correos», «Desayunos de una reunión», «Ingreso de efectivo en el banco», «Anticipo a <empleado o empleada>».
- **Saldos:** un pago que dejaría la caja en negativo se convierte en cobro.
- **Total contado:** al menos 20 €; si no llega, se sube el saldo inicial.
- **Recuento:**
  - Parte de un reparto voraz del total contado.
  - Si salen menos de 6 valores, cambia una unidad de un valor por unidades de valores menores que no estén.
  - Si salen más de 10, cambia la desviación y vuelve a empezar (con un número de intentos acotado).

- [ ] **Step 1: Write the failing tests.** Con 3.000 semillas:
  - El generador es determinista.
  - Hay de 5 a 8 operaciones, entre 200 y 40000 céntimos.
  - El saldo inicial va de 10000 a 60000, o más si se ha subido.
  - El día es laborable y de 2027.
  - Ningún saldo de `cashRows` es negativo.
  - El recuento va en orden de `DENOMINATIONS`, sin valores repetidos, con 6 a 10 filas y unidades ≥ 1.
  - El recuento suma `bookBalance` más la desviación, que es ≤ 2000 céntimos.
  - Del 15 % al 35 % de los días cuadran.
  - Sobrantes y faltantes salen cada uno en el 25 % al 50 % de los días.
  - Los conceptos de cada día son únicos.
  - `countFor` con totales de 2000 a 200000 en pasos de 37 céntimos da siempre de 6 a 10 filas que suman el total.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/caja-scenario.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Caja: generador"`

### Task 3: Enunciado y documentos

**Files:**
- Create: `supabase/functions/_shared/finan/caja/text.ts`
- Create: `supabase/functions/_shared/finan/documents/caja.ts`
- Modify:
  - `supabase/functions/_shared/finan/exercise.ts`, con los tipos `caja` y `recuento`;
  - `src/finan/documents/DocumentView.tsx`, con los nombres «Hoja de caja» y «Hoja de recuento» y sus casos.
- Create: `src/finan/documents/Caja.tsx` y `src/finan/documents/Recuento.tsx`
- Test:
  - `tests/unit/finan/caja-text.test.ts`
  - `tests/unit/CajaDocument.test.tsx`

**Interfaces:**
- Produces:
  - Los documentos nuevos:
    ```ts
    { type: 'caja'; holder: DocParty; date: string; opening: string; rows: { concept: string; kind: 'Cobro' | 'Pago'; amount: string }[] }
    { type: 'recuento'; holder: DocParty; date: string; rows: { value: string; units: string }[] }
    ```
    En `recuento`, `value` se escribe como «50 €» o «0,20 €».
  - `cashStatement(d, seed): StatementBlock[]`:
    - un párrafo de situación con la empresa y el día;
    - un párrafo de datos con el saldo inicial;
    - dos tablas de datos (`data: true`): «Operaciones de caja» (Concepto, Tipo, Importe) y «Recuento de caja» (Billete o moneda, Unidades);
    - el párrafo de lo que se pide.
  - `cashDocuments(d, seed): DocumentPart`, con la entrada «Estas son la hoja de caja del día y la hoja de recuento al cierre.»

- [ ] **Step 1: Write the failing tests.**
  - En el enunciado de A1 están «250,00», «86,40», «Ingreso de efectivo en el banco», «14 de abril de 2027» y «0,20 €».
  - En el enunciado no están «194,85», «194,35», «Faltante» ni «Sobrante».
  - Los documentos de A1 son `['caja', 'recuento']`, con 6 y 10 filas.
  - En el JSON de los documentos no están «194,85», «194,35», «100,00» (un subtotal) ni las opciones del arqueo.
  - Los componentes pintan las regiones «Hoja de caja» y «Hoja de recuento», con tablas de 6 y 10 filas de datos.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/caja-text.test.ts tests/unit/CajaDocument.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Sigue `documents/conciliacion.ts` y `src/finan/documents/Libro.tsx`. Las tablas van en `sheet-wrap` con `doc-table`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Caja: enunciado y documentos"`

### Task 4: Hojas guiada y de examen

**Files:**
- Create: `supabase/functions/_shared/finan/caja/sheet.ts`
- Test: `tests/unit/finan/caja-sheet.test.ts`

**Interfaces:**
- Consumes: las Tasks 1 y 3.
- Produces:
  - `export const CAJA_VERSION = 1`
  - `buildCashExercise(d, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`
  - Para la Task 5: `addBook(add, d)`, `addCount(add, d)`, `addArqueo(add, d, book: ((g: Getter) => Cents) | null)`, `builder()`, `bookTable(d)`, `countTable(d)` y `arqueoTable()`. Con `book` a `null`, el saldo del libro es un dato.

**Casillas, en este orden:**
- **Libro**, por cada operación x:
  - `d.x` y `h.x`: el Debe y el Haber, `blankIsZero`; el que no toca vale 0.
  - `s.x`: el saldo, que depende de `s.(x−1)` (o del saldo inicial), `d.x` y `h.x`.
- **Recuento**, por cada fila v: `r.v`, el subtotal.
- **Arqueo:**
  - `sl`: el saldo del libro, que depende del último `s`;
  - `tc`: el total contado, que depende de todos los `r.*`;
  - `res`: de tipo `choice`, con `RESULT_OPTIONS` y `compute: resultOf(sl, tc)` con los valores del alumno o la alumna;
  - `desv`: la desviación, `deviationOf(sl, tc)`, `blankIsZero`.
- Todas las casillas de importe con `tolerance: 0`. `res` y `desv` pesan 2.

**Tablas de la hoja:**
- «Libro de caja»: Concepto (dado), Debe, Haber y Saldo.
- «Recuento»: Billete o moneda, Unidades (dado) y Subtotal.
- «Arqueo»: Saldo según el libro, Total contado, Resultado y Desviación.

**Fallos típicos:**
- En `d.x` y `h.x`, `lado-cambiado`: el importe en la columna que no toca.
- En `s.x`, `signo-cambiado`: el saldo anterior − signo · importe.
- En `r.v`, solo si el valor es menor de 100 céntimos, `centimos-como-euros`: unidades · valor · 100.
- En `tc`, `olvida-fila`: el total sin uno de los subtotales del alumno o la alumna, uno por fila.
- En `res`:
  - `lado-cambiado`: sobrante por faltante o al revés;
  - `no-cuadra`: «Cuadra» cuando hay desviación;
  - `si-cuadra`: sobrante o faltante cuando cuadra.
- En `desv`:
  - `con-signo`: tc − sl negativo;
  - `sin-restar`: tc o sl.

**Pistas:** las del diseño, por ejemplo:
- «Un cobro entra en la caja: va al Debe y sube el saldo. Un pago va al Haber y lo baja.»
- «Si hay más dinero contado que en el libro, es un sobrante; si hay menos, un faltante.»

- [ ] **Step 1: Write the failing tests.**
  - La solución de A1 da:
    - los Debe `[8640, 0, 0, 12000, 0, 0]` y los Haber `[0, 1450, 3785, 0, 920, 20000]`;
    - los saldos de la Task 1;
    - los subtotales `[10000, 5000, 2000, 1000, 1000, 200, 200, 20, 10, 5]`;
    - `sl` 19485, `tc` 19435, `res` 2 y `desv` 50.
  - `diagnose`:
    - `h.0` = '86,40' da `lado-cambiado`;
    - `s.1` = '350,90' da `signo-cambiado`;
    - en la fila de 0,20 €, '20,00' da `centimos-como-euros`;
    - `tc` = '194,25' (sin la fila de 0,10 €) da `olvida-fila`;
    - `res` = '1' da `lado-cambiado` y `res` = '0' da `no-cuadra`;
    - `desv` = '-0,50' da `con-signo`.
  - **Un céntimo:** con A1 cambiado para que el último pago sea de 200,49 €, el saldo del libro es 194,36 € y hay un faltante de 0,01 €. Contestar `res` = '0' y `desv` = '0,00' sale `wrong`, y `sl` = '194,35' sale `wrong`.
  - **Arrastre:** con `s.1` = '330,90' (10 € de más), los saldos siguientes con esos 10 € de más y `sl` = '204,85' salen `carried`. Entonces `res` = '2' y `desv` = '10,50' salen `ok` o `carried`, nunca `wrong`.
  - **Monedas:** en las filas de billete y de 1 € o 2 €, `help[…].mistakes` no tiene `centimos-como-euros`.
  - El examen no tiene `hint` ni `show`.
  - Con 200 semillas, la solución escrita sale toda bien, en guiado y en examen.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/caja-sheet.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Caja: hoja guiada y de examen"`

### Task 5: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/caja/steps.ts`
- Test: `tests/unit/finan/caja-steps.test.ts`

**Interfaces:**
- Produces:
  - `buildLibroStep(d, seed)` y `libroStep(seed)`: id `cuentas.caja.libro`, solo las casillas del libro y `sl`.
  - `buildRecuentoStep(d, seed)` y `recuentoStep(seed)`: id `cuentas.caja.recuento`, las casillas del recuento y del arqueo.
    - El saldo del libro va escrito en la tabla del arqueo (dato, `given`), y `sl` no es casilla.
    - `res` y `desv` dependen solo de `tc`.
  - Nivel `paso`, versión `CAJA_VERSION`.

- [ ] **Step 1: Write the failing tests.**
  - `buildLibroStep(A1)` da los Debe, Haber y saldos de la Task 4, y `sl` 19485, sin casillas `r.*`, `tc`, `res` ni `desv`.
  - `buildRecuentoStep(A1)` da los subtotales, `tc` 19435, `res` 2 y `desv` 50, sin casillas del libro ni `sl`. Sus tablas llevan «194,85».
  - Los generadores son deterministas: compara las tablas, los enunciados y `solveSheet`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/caja-steps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Caja: paso a paso"`

### Task 6: Catálogo y valores del centro

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`
- Create: `supabase/migrations/20270102000001_finan_caja_defaults.sql`
- Create: `supabase/tests/database/30_finan_caja_defaults.test.sql`
- Test:
  - `tests/unit/finan/catalog.test.ts`
  - `tests/unit/moduleDefaults.test.ts`

**Entradas del bloque `cuentas`, después de la conciliación y en este orden:**

| Id | Nivel | Título | Descripción |
|---|---|---|---|
| `cuentas.caja.libro` | paso | Caja: el libro de caja | Los cobros y pagos del día en el Debe y el Haber, con su saldo. |
| `cuentas.caja.recuento` | paso | Caja: recuento y arqueo | Los billetes y monedas de la caja frente al saldo del libro. |
| `cuentas.caja.guiado` | guiado | Libro de caja y arqueo, guiado | El libro, el recuento y el arqueo, con pistas. |
| `cuentas.caja` | examen | Libro de caja y arqueo | El cierre de caja de un día, como en el examen. |

Todos pasan por `present(…, cashDocuments(d, seed), settings.accounts.presentation)`.

**Migración:** la sentencia de `20270101000001_finan_conciliacion_defaults.sql`, con los cuatro ids y `where m.module in ('oagt', 'piac')`.

- [ ] **Step 1: Write the failing tests.**
  - En el catálogo:
    - el bloque `cuentas` termina con los cuatro ids de la conciliación y después estos cuatro;
    - cada uno genera con 8 semillas.
  - Con «documento», `cuentas.caja` lleva `['caja', 'recuento']`; con «texto», ninguno.
  - En `moduleDefaults.test.ts`:
    - `old` excluye también `cuentas.caja*`;
    - una prueba nueva compara los ids de la migración con el catálogo y comprueba `module in ('oagt', 'piac')`.
  - pgTAP 30:
    - OAGT y PIAC tienen los cuatro y GF ninguno;
    - repetir la sentencia no repite ids;
    - un grupo nuevo de OAGT abre `cuentas.caja` y uno de GF no.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/moduleDefaults.test.ts && npx supabase db reset && npx supabase test db`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** el comando del Step 2 y además `npm test`. Expected: todo en verde.
- [ ] **Step 5: Commit**: `git commit -m "Caja en el catálogo, abierta por defecto en OAGT y PIAC"`

### Task 7: Prueba en el navegador y comprobación final

**Files:**
- Create: `tests/e2e/caja.spec.ts`, como `tests/e2e/conciliacion.spec.ts`.

- [ ] **Step 1: Write the e2e test.** Una alumna de un grupo nuevo de PIAC:
  1. ve «Libro de caja y arqueo, guiado» en su Inicio;
  2. abre a 360 px la semilla con más filas (operaciones + recuento) de las 400 primeras;
  3. rellena la solución: en `res`, elige la opción por su texto;
  4. lo ve todo en verde;
  5. la página no pasa de 360 px.
- [ ] **Step 2: Run**: `npm run e2e -- --trace off --reporter=line`. Expected: todas en verde.
- [ ] **Step 3: Comprobación completa.**
  ```
  npx tsc -p tsconfig.app.json --noEmit && npm run lint && npm test && npm run build
  npx supabase db reset && npx supabase test db && npm run test:integration
  ```
  Expected: todo en verde.
- [ ] **Step 4: Commit**: `git commit -m "Caja: prueba en el navegador"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Aplicar la migración en producción, primero con `--dry-run`.
- Desplegar las cuatro funciones antes de publicar la web.
- Publicar la web.
