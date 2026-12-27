# Conciliación bancaria: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cuatro ejercicios de conciliación bancaria en el bloque «Cuentas bancarias»: el punteo del extracto con el libro de bancos y el estado de conciliación. Abiertos por defecto en OAGT y PIAC.

**Architecture:**
- Una carpeta nueva, `supabase/functions/_shared/finan/conciliacion/`, con `model.ts`, `scenario.ts`, `text.ts`, `sheet.ts` y `steps.ts`.
- Los documentos, en `documents/conciliacion.ts`:
  - el extracto usa el tipo `extracto`, que ya existe;
  - el libro de bancos es un tipo nuevo de `FinanDocument` (`libro`), con su dibujo en `src/finan/documents/Libro.tsx`.
- Una migración añade los ids a los valores del centro de OAGT y PIAC.

**Tech Stack:** React 19, TypeScript, Vite, Vitest; Supabase (Postgres con pgTAP y Edge Functions en Deno); Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-finan-rey-conciliacion-design.md`.

## Global Constraints

- **Textos:** en español correcto y con lenguaje inclusivo («el alumno o la alumna»). Ni referencias a libros ni ejemplos copiados de libros; los ejemplos de este plan son inventados.
- **Importes:** en céntimos (`Cents`), positivos.
- **Punteo:** las opciones de la casilla, en este orden (índices 0 a 3):
  1. «Está en los dos»
  2. «La empresa no lo ha apuntado»
  3. «El banco no lo ha apuntado»
  4. «Error de importe en el libro»
- **Filas del punteo:** cada fila muestra solo la fecha y el concepto, nunca el importe. Una operación que está en los dos documentos (o es un error de importe) sale una vez y tiene el mismo concepto en los dos.
- **Estado de conciliación:**
  - banco: saldo final según el banco + ingresos sin abonar − pagos sin cargar = saldo conciliado;
  - libro: saldo final según el libro + abonos sin apuntar − comisiones sin apuntar − otros cargos sin apuntar ± errores = saldo conciliado;
  - en la solución, los dos saldos conciliados son iguales.
- **Datos:**
  - mismo saldo inicial en los dos documentos, entre 3.000 y 20.000 €;
  - de 5 a 8 operaciones que coinciden;
  - de 3 a 6 diferencias, con al menos una comisión sin apuntar (1 o 2, de 2 € a 60 €), al menos una diferencia del lado del banco y al menos una del lado de la empresa;
  - un error de importe en uno de cada tres ejercicios, más o menos;
  - las diferencias de la empresa caen en los últimos 5 días del mes;
  - ningún saldo es negativo en ningún momento.
- **Lo que ya existe no cambia:** los ejercicios de cuentas que ya existen dan lo mismo con la misma semilla, y los grupos que ya existen no cambian.
- **Commits:** terminan con:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `conciliacion`. No se fusiona, no se aplican migraciones en producción y no se despliega sin permiso de la responsable.

## Review Focus

1. **Meses cortos:** en febrero (28 días) y en los meses de 30 días, todas las fechas caen dentro del mes. Prueba en la Task 2.
2. **Un error de importe que no cambia el número:** por ejemplo, 1.111 con las cifras cambiadas. El importe del libro tiene que ser siempre distinto del del banco. Prueba en la Task 2.
3. **Conceptos repetidos:** dos filas con el mismo concepto (dos «Comisión de mantenimiento») no se pueden distinguir sin el importe. Los conceptos de las filas del punteo son todos distintos. Prueba en la Task 2.
4. **Arrastre del punteo:** con un apunte mal clasificado, los totales se corrigen con la clasificación del alumno o la alumna, y los saldos conciliados con sus totales. Prueba en la Task 4.
5. **Móvil:** con dos documentos y 14 filas, la página no desborda los 360 px. Prueba en la Task 7.

## Ejemplo resuelto C1 (inventado)

Datos:
- Empresa: Ferretería Lavandera, S. L.
- Banco: Banco Mirador.
- Mes: marzo de 2027.
- Saldo inicial de los dos documentos: 8.000,00 €.

| Fecha | Concepto | Extracto | Libro | Clase (opción) |
|---|---|---|---|---|
| 03/03 | Ingreso en efectivo | +1.200,00 | +1.200,00 | coincide (0) |
| 08/03 | Transferencia a Suministros Bardena | −2.350,00 | −2.350,00 | coincide (0) |
| 10/03 | Comisión de mantenimiento | −15,00 | — | comisión (1) |
| 12/03 | Cobro de Comercial Moncayo | +1.250,00 | +1.520,00 | error (3) |
| 15/03 | Transferencia de Almacenes Iregua | +3.400,00 | +3.400,00 | coincide (0) |
| 18/03 | Recibo de electricidad | −310,40 | −310,40 | coincide (0) |
| 22/03 | Comisión por transferencia | −4,50 | — | comisión (1) |
| 25/03 | Recibo del seguro | −186,20 | — | otro cargo (1) |
| 27/03 | Transferencia de Talleres Cidacos | +950,00 | — | abono (1) |
| 29/03 | Cheque n.º 45 a Distribuciones Arga | — | −830,00 | pago (2) |
| 30/03 | Ingreso de cheque de un cliente | — | +600,00 | ingreso (2) |

Resultado:
- **Saldos finales:** el del banco es 11.933,90 y el del libro, 11.229,60.
- **Lado del banco:** 11.933,90 + ingresos 600,00 − pagos 830,00 = **11.703,90**.
- **Lado del libro:** 11.229,60 + abonos 950,00 − comisiones 19,50 − otros cargos 186,20 + errores (−270,00) = **11.703,90**.

---

### Task 1: Modelo

**Files:**
- Create: `supabase/functions/_shared/finan/conciliacion/model.ts`
- Create: `tests/unit/finan/exampleConciliacion.ts`, con C1
- Test: `tests/unit/finan/conciliacion-model.test.ts`

**Interfaces:**
- Produces:
  - Los tipos de las operaciones:
    ```ts
    type OpKind = 'coincide' | 'comision' | 'cargo' | 'abono' | 'pago' | 'ingreso' | 'error'
    type Op = {
      date: IsoDate;
      concept: string;
      /** 1 = entra dinero en la empresa. */
      sign: 1 | -1;
      /** null si no está en el extracto. */
      bank: Cents | null;
      /** null si no está en el libro. */
      book: Cents | null;
      kind: OpKind;
    }
    type Reconciliation = { company: string; bank: string; year: number; month: number; opening: Cents; ops: Op[] }
    ```
    Las `ops` van en orden de fecha.
  - Las opciones del punteo:
    ```ts
    export const PUNTEO_OPTIONS = ['Está en los dos', 'La empresa no lo ha apuntado', 'El banco no lo ha apuntado', 'Error de importe en el libro']
    ```
  - `answerOf(op: Op): 0 | 1 | 2 | 3`
  - Los saldos de cada documento:
    - `bankRows(r)` y `bookRows(r)`, que devuelven `{ op: Op; amount: Cents; balance: Cents }[]`;
    - `bankFinal(r): Cents` y `bookFinal(r): Cents`.
  - Los totales del estado:
    ```ts
    type Group = 'ingresos' | 'pagos' | 'abonos' | 'comisiones' | 'cargos' | 'errores'
    type Totals = Record<Group, Cents>
    ```
  - `totalsFor(r, classes: number[]): Totals`, con los totales que salen de una clasificación cualquiera:
    - con la clase 1: `abonos` si `sign > 0`; `comisiones` si `kind === 'comision'`; si no, `cargos`. El importe es `bank ?? book`.
    - con la clase 2: `ingresos` si `sign > 0`; si no, `pagos`. El importe es `book ?? bank`.
    - con la clase 3: `errores += sign · ((bank ?? 0) − (book ?? 0))`.
    - con la clase 0: nada.
  - `reconcile(r): { bankFinal; bookFinal; totals: Totals; bankReconciled; bookReconciled }`, con `totalsFor(r, ops.map(answerOf))`.

- [ ] **Step 1: Write the failing tests.**
  - Con C1:
    - `answerOf` da `[0,0,1,3,0,0,1,1,1,2,2]`;
    - `bankFinal` da 1193390 y `bookFinal`, 1122960;
    - los totales son ingresos 60000, pagos 83000, abonos 95000, comisiones 1950, cargos 18620 y errores −27000;
    - los dos saldos conciliados dan 1170390.
  - Con C1, una clasificación con la fila 9 (el cheque) en clase 1: los pagos quedan en 0 y los cargos, en 18620 + 83000.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/conciliacion-model.test.ts`. Expected: FAIL, porque el módulo no existe.
- [ ] **Step 3: Implement** `model.ts`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Conciliación: modelo"`

### Task 2: Generador

**Files:**
- Create: `supabase/functions/_shared/finan/conciliacion/scenario.ts`
- Test: `tests/unit/finan/conciliacion-scenario.test.ts`

**Interfaces:**
- Consumes: la Task 1, `COMPANIES`, `BANKS`, `DRAWEES` (de `documents/letra.ts`), `createRng`, `daysInMonth` y `isWeekend`.
- Produces: `generateReconciliation(seed: number): Reconciliation`, con `createRng(seed ^ 0x2545f491)`. El mes, en 2027.

**Reglas:** las de Global Constraints, y además:
- Las comisiones salen de esta lista: «Comisión de mantenimiento», «Comisión por transferencia», «Comisión por ingreso de cheques», «Comisión por devolución de recibo», «Comisión de administración».
- Los conceptos son todos distintos.
- **El error de importe:** el libro lleva las cifras de los euros cambiadas de sitio, o un cero de más o de menos, y siempre distinto del banco.
- **Saldos:** si un saldo sale negativo, se sube el saldo inicial, en pasos de 1.000 €.
- Las fechas son días laborables del mes.

- [ ] **Step 1: Write the failing tests.** Con 500 semillas:
  - El generador es determinista.
  - Hay de 5 a 8 coincidencias y de 3 a 6 diferencias.
  - Hay de 1 a 2 comisiones, entre 200 y 6000 céntimos.
  - Hay al menos una diferencia de clase 1 y una de clase 2.
  - Los saldos de las filas de `bankRows` y `bookRows` son siempre ≥ 0.
  - Todas las fechas son del mes y laborables, también en febrero y en los meses de 30 días. La prueba recorre las semillas hasta encontrar al menos un febrero y un mes de 30 días.
  - Las diferencias de clase 2 caen en los últimos 5 días naturales del mes.
  - En los errores, `book !== bank`.
  - Los conceptos son únicos.
  - Los dos saldos conciliados son iguales.
  - Del 20 % al 50 % de los ejercicios tienen un error de importe.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/conciliacion-scenario.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Conciliación: generador"`

### Task 3: Enunciado, documentos y libro de bancos

**Files:**
- Create: `supabase/functions/_shared/finan/conciliacion/text.ts`
- Create: `supabase/functions/_shared/finan/documents/conciliacion.ts`
- Modify:
  - `supabase/functions/_shared/finan/exercise.ts`, para añadir el tipo de documento `libro`;
  - `src/finan/documents/DocumentView.tsx`, con el nombre «Libro de bancos» y el caso nuevo.
- Create: `src/finan/documents/Libro.tsx`
- Test:
  - `tests/unit/finan/conciliacion-text.test.ts`
  - `tests/unit/LibroDocument.test.tsx`

**Interfaces:**
- Produces:
  - El documento nuevo:
    ```ts
    { type: 'libro'; holder: DocParty; bank: string; iban: string; period: string; opening: string;
      rows: { date: string; concept: string; debit?: string; credit?: string; balance: string }[] }
    ```
  - `reconciliationStatement(r, seed): StatementBlock[]`:
    - un párrafo de situación;
    - dos tablas de datos (`data: true`): «Extracto del banco» y «Libro de bancos», con fecha, concepto, cargo o abono (Debe o Haber en el libro) y saldo;
    - el párrafo de lo que se pide.
  - `reconciliationDocuments(r, seed): DocumentPart`, con un extracto (tipo `extracto`) y un libro (tipo `libro`):
    - la entrada es «Estos son el extracto del banco y el libro de bancos de la empresa de ese mes.»;
    - el extracto lleva el saldo inicial en `opening` y los cargos y abonos en `debit` y `credit`.

- [ ] **Step 1: Write the failing tests.**
  - En el enunciado de C1 están «8.000,00», «1.520,00», «1.250,00», «Comisión de mantenimiento» y «marzo de 2027».
  - En el enunciado no están «11.703,90» ni «19,50».
  - El documento del libro tiene 7 filas y su último saldo es «11.229,60».
  - El extracto tiene 9 filas.
  - Ni en el JSON de los documentos ni en el del enunciado aparecen «11.703,90» ni las palabras de `PUNTEO_OPTIONS`.
  - El componente pinta una región «Libro de bancos» con una tabla de 7 filas de datos.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/conciliacion-text.test.ts tests/unit/LibroDocument.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Sigue `documents/extracto.ts`, `src/finan/documents/Extracto.tsx` y `remesas/text.ts`. La tabla del libro va en `sheet-wrap` y usa `doc-table`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Conciliación: enunciado y libro de bancos"`

### Task 4: Hojas guiada y de examen

**Files:**
- Create: `supabase/functions/_shared/finan/conciliacion/sheet.ts`
- Test: `tests/unit/finan/conciliacion-sheet.test.ts`

**Interfaces:**
- Consumes: las Tasks 1 y 3.
- Produces:
  - `export const CONCILIACION_VERSION = 1`
  - `buildReconciliationExercise(r, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`
  - `addPunteo(add, r)`, `addStatement(add, r, classes: ((g: Getter) => number[]) | null)` y `builder()`, para la Task 5. Con `classes` a `null`, la clasificación es la buena.

**Casillas, en este orden:**
- `p.0 … p.N-1`: de tipo `choice`, con `options: PUNTEO_OPTIONS` y `compute: answerOf`.
- `sb` y `sl`: los saldos finales según el banco y según el libro.
- `ing`, `pag` y `cb`: los totales del banco y el saldo conciliado del banco.
- `abo`, `com`, `car`, `err` y `cl`: los totales del libro y el saldo conciliado del libro.

Cada total depende de todas las casillas `p.*` y usa `totalsFor` con las respuestas del alumno o la alumna. `cb` depende de `sb`, `ing` y `pag`; `cl`, de `sl`, `abo`, `com`, `car` y `err`. `cb` y `cl` pesan 2.

**Tabla de la hoja:**
- «Punteo»: una fila por operación, con su fecha y su concepto, y la casilla de elegir.
- «Estado de conciliación»: dos columnas, «Banco» y «Libro». En cada fila, la casilla del banco y la del libro; si un lado no tiene casilla, va en blanco.

**Fallos típicos:**
- En `p.x`:
  - `lado-cambiado`: la opción 2 en una operación de clase 1, o la 1 en una de clase 2, con un mensaje que dice en qué documento está;
  - `importes-distintos`: la opción 0 en un error;
  - `esta-en-los-dos`: la opción 1 o la 2 en una que coincide.
- En `sb` y `sl`, `debe-haber`: el saldo con los cargos y los abonos cambiados de signo.
- En `cb`:
  - `signo-cambiado`: sb − ing + pag;
  - `sin-ajustar`: sb.
- En `cl`:
  - `comisiones-sumadas`: con + com;
  - `error-signo`: con − err;
  - `sin-ajustar`: sl.
- En `err`, `error-signo`: −err.

**Pistas:** las del diseño, por ejemplo:
- «Las comisiones ya las ha cobrado el banco: se restan del saldo del libro.»
- «Un ingreso de la empresa va al Debe del libro; en el extracto, el banco lo abona.»

- [ ] **Step 1: Write the failing tests.**
  - La solución de C1 da las respuestas de la Task 1, más `sb` 1193390, `sl` 1122960, `ing` 60000, `pag` 83000, `cb` 1170390, `abo` 95000, `com` 1950, `car` 18620, `err` −27000 y `cl` 1170390.
  - `diagnose`:
    - `p.2` = '2' da `lado-cambiado`;
    - `p.3` = '0' da `importes-distintos`;
    - `cl` con `com` sumado (con el resto bien) da `comisiones-sumadas`;
    - `cb` = '11.933,90' da `sin-ajustar`;
    - `err` = '270,00' da `error-signo`.
  - **Arrastre:** con `p.9` = 1:
    - `p.9` queda `wrong`;
    - `pag` = '0,00' y `car` = '1.016,20' quedan `carried`;
    - `cb` = '12.533,90' y `cl` = '10.873,90' quedan `carried`, nunca `wrong`.
  - El examen no tiene `hint` ni `show`.
  - Con 200 semillas, la solución escrita sale toda bien, en guiado y en examen.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/conciliacion-sheet.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Comprueba cómo se escribe una respuesta de tipo `choice` en `diagnose` y en `gradeSheet` (el índice como texto) y usa la misma forma en las pruebas.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Conciliación: hoja guiada y de examen"`

### Task 5: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/conciliacion/steps.ts`
- Test: `tests/unit/finan/conciliacion-steps.test.ts`

**Interfaces:**
- Produces:
  - `buildPunteoStep(r, seed)` y `punteoStep(seed)`: id `cuentas.conciliacion.punteo`, solo las casillas `p.*`.
  - `buildEstadoStep(r, seed)` y `estadoStep(seed)`: id `cuentas.conciliacion.estado`, solo las casillas del estado, con la clasificación buena.
    - La tabla del punteo va con la clase escrita (dato, `given`).
    - Los totales usan la clasificación buena y no dependen de `p.*`.
  - Nivel `paso`, versión `CONCILIACION_VERSION`.

- [ ] **Step 1: Write the failing tests.**
  - `buildPunteoStep(C1)` da `[0,0,1,3,0,0,1,1,1,2,2]`.
  - `buildEstadoStep(C1)` da los valores del estado de la Task 4, y no tiene casillas `p.*`.
  - Los generadores son deterministas: compara las tablas, los enunciados y `solveSheet`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/conciliacion-steps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Conciliación: paso a paso"`

### Task 6: Catálogo y valores del centro

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`
- Create: `supabase/migrations/20270101000001_finan_conciliacion_defaults.sql`
- Create: `supabase/tests/database/29_finan_conciliacion_defaults.test.sql`
- Test:
  - `tests/unit/finan/catalog.test.ts`
  - `tests/unit/moduleDefaults.test.ts`

**Entradas del bloque `cuentas`, al final del bloque y en este orden:**

| Id | Nivel | Título | Descripción |
|---|---|---|---|
| `cuentas.conciliacion.punteo` | paso | Conciliación: el punteo | Qué apuntes están en el extracto y en el libro, y cuáles no. |
| `cuentas.conciliacion.estado` | paso | Conciliación: el estado | Con el punteo hecho, las diferencias y el saldo conciliado. |
| `cuentas.conciliacion.guiado` | guiado | Conciliación bancaria, guiada | Punteo, diferencias y saldo conciliado, con pistas. |
| `cuentas.conciliacion` | examen | Conciliación bancaria | El extracto frente al libro de bancos, como en el examen. |

El guiado y el de examen pasan por `present(…, reconciliationDocuments(r, seed), settings.accounts.presentation)`. Los paso a paso también, porque necesitan los importes de los documentos.

**Migración:** la sentencia de `20261231000001_finan_remesas_defaults.sql`, con los cuatro ids y `where m.module in ('oagt', 'piac')`.

- [ ] **Step 1: Write the failing tests.**
  - En el catálogo:
    - los cuatro ids van, en orden, al final del bloque `cuentas`;
    - las 8 entradas de antes siguen iguales;
    - cada uno genera con 8 semillas.
  - Con «documento», `cuentas.conciliacion` lleva los documentos `['extracto', 'libro']`.
  - En `moduleDefaults.test.ts`:
    - `old` excluye también los ids `cuentas.conciliacion*`;
    - una prueba nueva lee los ids de la migración, los compara con el catálogo y comprueba `module in ('oagt', 'piac')`.
  - pgTAP 29:
    - OAGT y PIAC tienen los cuatro y GF ninguno;
    - repetir la sentencia sobre `{"open": ["cuentas.conciliacion"]}` no repite ese id;
    - un grupo nuevo de PIAC abre `cuentas.conciliacion`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/moduleDefaults.test.ts && npx supabase db reset && npx supabase test db`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** el comando del Step 2 y además `npm test`. Expected: todo en verde.
- [ ] **Step 5: Commit**: `git commit -m "Conciliación en el catálogo, abierta por defecto en OAGT y PIAC"`

### Task 7: Prueba en el navegador y comprobación final

**Files:**
- Create: `tests/e2e/conciliacion.spec.ts`, como `tests/e2e/remesas.spec.ts`.

- [ ] **Step 1: Write the e2e test.** Una alumna de un grupo nuevo de OAGT:
  1. ve «Conciliación bancaria, guiada» en su Inicio;
  2. abre a 360 px una semilla con 14 filas en el punteo, o con el máximo que dé el generador;
  3. rellena la solución: en las casillas de elegir, elige la opción por su texto;
  4. lo ve todo en verde;
  5. la página no pasa de 360 px (`scrollWidth <= 360`).
- [ ] **Step 2: Run**: `npm run e2e -- --trace off --reporter=line`. Expected: todas en verde.
- [ ] **Step 3: Comprobación completa.**
  ```
  npx tsc -p tsconfig.app.json --noEmit && npm run lint && npm test && npm run build
  npx supabase db reset && npx supabase test db && npm run test:integration
  ```
  Expected: todo en verde.
- [ ] **Step 4: Commit**: `git commit -m "Conciliación: prueba en el navegador"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Aplicar la migración en producción, primero con `--dry-run`.
- Desplegar las cuatro funciones antes de publicar la web.
- Publicar la web.
