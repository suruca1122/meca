# Rentabilidad de los depósitos: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** seis ejercicios de depósitos a plazo fijo en el bloque «Capitalización y descuento»: intereses, retención, lo que se cobra, rentabilidad efectiva anual y comparar ofertas. Abiertos por defecto en OAGT y GF.

**Architecture:**
- Una carpeta nueva, `supabase/functions/_shared/finan/depositos/`, con `model.ts`, `scenario.ts`, `text.ts`, `sheet.ts` (con las pistas y los fallos, como la caja) y `steps.ts`.
- La ficha del depósito, en `documents/deposito.ts`, reutiliza el tipo de documento `oferta` que ya existe (`title`, `bank`, `reference`, `client`, `purpose`, `fields`). No hace falta componente nuevo.
- Un grupo de ajustes nuevo, `deposits`, en `settings.ts` y en «Bloques y ajustes».
- Un tema nuevo, `depositos`, en `curriculum.ts`.
- Una migración abre los seis ids en los valores del centro de OAGT y GF.
- Sigue el patrón de `caja/` en todo: `builder()`, `forLevel`, `present(…)`.

**Tech Stack:** React 19, TypeScript, Vite, Vitest; Supabase (Postgres con pgTAP y Edge Functions en Deno); Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-finan-rey-depositos-design.md`.

## Global Constraints

- **Textos:** en español correcto y con lenguaje inclusivo («el alumno o la alumna»). Ni referencias a libros ni ejemplos copiados de libros; los ejemplos de este plan son inventados.
- **Importes:** en céntimos (`Cents`). Cada interés y cada retención se redondean al céntimo antes de sumar.
- **Retención:** 19 % de cada liquidación.
- **Tolerancias:** importes, la habitual (±1 céntimo); rentabilidades, `tolerance: 0.005` (en puntos porcentuales).
- **Rentabilidad efectiva anual:** `((recibe / pone) ** (12 / meses) − 1) × 100`, con «pone» = capital + comisión y «meses» los que duró de verdad. Se llama «rentabilidad efectiva anual», nunca TAE.
- **Datos:**
  - capital de 1.000 € a 50.000 €, en múltiplos de 100 €;
  - plazo de 3, 6, 9 o 12 meses, o de 24 o 36;
  - TIN del 0,50 % al 4,00 %, de 0,05 en 0,05;
  - al vencimiento: simple hasta 12 meses y compuesta anual con 24 o 36;
  - periódicos: solo períodos que dividen el plazo y dan al menos 2 liquidaciones; mensual solo hasta 12 meses;
  - comisión de apertura de 10 € a 60 €, en euros enteros, en 1 de cada 3 más o menos, y nunca más de la mitad del interés neto total (si no cabe una de 10 €, sin comisión);
  - cancelación solo con plazo de hasta 12 meses y al vencimiento, en 1 de cada 4 más o menos: a los meses enteros (menos que el plazo) y a un tipo de cancelación más bajo que el TIN.
- **Comparar:** 2 o 3 ofertas con el mismo capital y plazo, de bancos distintos y sin cancelación.
  - La mejor gana al menos 1 € más que la segunda y su rentabilidad neta supera a la segunda en al menos 0,05 puntos.
  - La mejor por ganancia y por rentabilidad son la misma.
  - Con comisiones, en más o menos la mitad, la oferta de TIN más alto no es la mejor.
- **Documentos y enunciado:** nunca dan intereses, retenciones, lo que se cobra, ganancias ni rentabilidades (salvo en el paso «rentabilidad», que da los intereses).
- **Fallos:** cada id de fallo tiene un solo mensaje en todo el ejercicio.
- **Lo que ya existe no cambia:** los demás ejercicios dan lo mismo con la misma semilla, y los grupos que ya existen no cambian.
- **Commits:** terminan con:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `depositos`. No se fusiona, no se aplican migraciones en producción y no se despliega sin permiso de la responsable.

## Review Focus

1. **Arrastre en comparar:** si el alumno o la alumna calcula mal una ganancia y con sus números conviene otra oferta, elegir esa sale bien (`carried` u `ok`), no `wrong`. Prueba en la Task 5.
2. **Redondeo por liquidación:** con 8 liquidaciones, la retención total es 8 × la retención redondeada de una, no el 19 % del bruto total; el 19 % del total sale mal si difiere en más de 1 céntimo. Prueba en la Task 5.
3. **Rentabilidad con cancelación:** se anualiza con los meses que duró, no con el plazo. Prueba en la Task 5.
4. **Ajustes viejos:** unos ajustes guardados sin `deposits` se leen con los valores por defecto, y en un examen ya creado la presentación es «Enunciado». Prueba en la Task 2.
5. **Móvil:** con 12 liquidaciones mensuales o 3 ofertas, la página no pasa de 360 px. Prueba en la Task 8.

## Ejemplos resueltos (inventados)

Todos con la retención del 19 %. Rentabilidades redondeadas a dos decimales.

| | Capital | Plazo | TIN | Intereses | Comisión | Otros |
|---|---|---|---|---|---|---|
| D1 | 12.000 € | 6 meses | 2,40 % | al vencimiento | 20 € | |
| D2 | 20.000 € | 24 meses | 3,00 % | trimestrales | — | |
| D3 | 5.000 € | 36 meses | 2,00 % | al vencimiento | — | |
| D4 | 10.000 € | 12 meses | 3,00 % | al vencimiento | — | cancela a los 5 meses al 1,00 % |

| | Bruto | Retención | Neto | Se cobra | Ganancia neta | Rent. bruta | Rent. neta |
|---|---|---|---|---|---|---|---|
| D1 | 144,00 | 27,36 | 116,64 | 12.116,64 | 96,64 | 2,07 | 1,61 |
| D2 | 8 × 150,00 = 1.200,00 | 8 × 28,50 = 228,00 | 8 × 121,50 = 972,00 | 20.972,00 | 972,00 | 2,96 | 2,40 |
| D3 | 306,04 | 58,15 | 247,89 | 5.247,89 | 247,89 | 2,00 | 1,63 |
| D4 | 41,67 | 7,92 | 33,75 | 10.033,75 | 33,75 | 1,00 | 0,81 |

**C1**, comparar, 15.000 € a 12 meses:

| Oferta | TIN | Intereses | Comisión | Neto total | Ganancia neta | Rent. neta |
|---|---|---|---|---|---|---|
| A | 2,50 % | al vencimiento | — | 303,75 | 303,75 | 2,03 |
| B | 2,80 % | al vencimiento | 50 € | 340,20 | 290,20 | 1,93 |
| C | 2,60 % | semestrales | — | 2 × 157,95 = 315,90 | 315,90 | 2,11 |

Conviene C, y B, la de TIN más alto, es la peor.

---

### Task 1: Modelo

**Files:**
- Create: `supabase/functions/_shared/finan/depositos/model.ts`
- Create: `tests/unit/finan/exampleDepositos.ts`, con D1–D4 y C1
- Test: `tests/unit/finan/depositos-model.test.ts`

**Interfaces:**
- Produces:
  - Los tipos:
    ```ts
    type Payout = 'vencimiento' | Frequency            // Frequency de settings.ts: mensual | trimestral | semestral | anual
    type Deposit = {
      bank: string; capital: Cents; months: number; tinPct: number; payout: Payout;
      commission: Cents;                                 // 0 si no hay
      cancel: { months: number; ratePct: number } | null;
    }
    type DepositCase = { company: string; deposit: Deposit }
    type Comparison = { company: string; capital: Cents; months: number; offers: Deposit[] }
    type DepositResult = {
      payments: number;                                  // 1 al vencimiento o con cancelación
      grossEach: Cents; taxEach: Cents; netEach: Cents;  // con 1 pago, iguales a los totales
      gross: Cents; tax: Cents; net: Cents;
      received: Cents;                                   // capital + net
      gain: Cents;                                       // net − commission
      grossRatePct: number; netRatePct: number;          // sin redondear
      effectiveMonths: number;
    }
    ```
  - `RETENTION = 0.19`
  - `PAYOUT_K: Record<Frequency, number>` (12, 4, 2, 1).
  - `depositResult(d: Deposit): DepositResult`
  - `effectiveRatePct(put: Cents, get: Cents, months: number): number`
  - `bestOffer(gains: Cents[]): number[]`: los índices con la ganancia más alta (más de uno si empatan).

- [ ] **Step 1: Write the failing tests.**
  - `depositResult` de D1–D4 da los números de las tablas (bruto, retención, neto, se cobra, ganancia; las rentabilidades redondeadas a 2 decimales).
  - D2: `payments` 8, `grossEach` 15000, `taxEach` 2850.
  - D4: `effectiveMonths` 5.
  - C1: las ganancias son `[30375, 29020, 31590]` y `bestOffer` da `[2]`. `bestOffer([100, 100, 50])` da `[0, 1]`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/depositos-model.test.ts`. Expected: FAIL, porque el módulo no existe.
- [ ] **Step 3: Implement** `model.ts`. Al vencimiento con 24 o 36 meses: `roundCents(capital × (1 + tin) ** años) − capital`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Depósitos: modelo"`

### Task 2: Ajustes

**Files:**
- Modify: `supabase/functions/_shared/finan/settings.ts`
- Modify: `src/finan/SettingsEditor.tsx`
- Test: `tests/unit/finan/settings.test.ts`, `tests/unit/SettingsEditor.test.tsx`

**Interfaces:**
- Produces:
  - `GroupSettings.deposits: { presentation: Presentation; commissions: boolean; cancellation: boolean }`.
  - Por defecto: `{ presentation: 'ambos', commissions: true, cancellation: true }`.
  - `parseSettings`: sin `deposits`, los valores por defecto; con `opts.presentation`, esa presentación (como los demás bloques).
  - `sameGeneration` pone también `deposits.presentation` a `'texto'` antes de comparar.
  - En el editor, `DocBlock` incluye `'deposits'`. En la sección de ajustes del bloque «Capitalización y descuento», después de los de capitalización:
    - un encabezado «Depósitos»;
    - `presentationField('deposits')`;
    - dos casillas: «Con comisión de apertura» y «Con cancelación anticipada».

- [ ] **Step 1: Write the failing tests.**
  - `parseSettings({})` tiene `deposits` por defecto.
  - `parseSettings({}, undefined, { presentation: 'texto' }).deposits.presentation` es `'texto'`.
  - `parseSettings({ deposits: { commissions: false, presentation: 'raro' } })` da `commissions: false`, `cancellation: true` y `presentation: 'ambos'`.
  - `sameGeneration` es `true` si solo cambia `deposits.presentation` y `false` si cambia `deposits.commissions`.
  - En el editor, desmarcar «Con comisión de apertura» llama a `onChange` con `deposits.commissions: false`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/settings.test.ts tests/unit/SettingsEditor.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** el mismo comando y `npx tsc -p tsconfig.app.json --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Depósitos: ajustes del bloque"`

### Task 3: Generador

**Files:**
- Create: `supabase/functions/_shared/finan/depositos/scenario.ts`
- Test: `tests/unit/finan/depositos-scenario.test.ts`

**Interfaces:**
- Consumes: la Task 1 y `GroupSettings['deposits']` de la Task 2.
- Produces:
  - `generateDeposit(seed: number, s: GroupSettings['deposits'], opts?: { cancel?: boolean }): DepositCase`.
    - Con `opts.cancel === false`, nunca hay cancelación. El paso «intereses» y «rentabilidad» la permiten.
  - `generateComparison(seed: number, s: GroupSettings['deposits']): Comparison`.
  - Empresas de `COMPANIES` (`budget/scenario.ts`). Bancos: exporta `BANKS` de `documents/oferta.ts` y úsalo.

- [ ] **Step 1: Write the failing tests.** Con 3.000 semillas y los ajustes por defecto:
  - deterministas;
  - todos los datos dentro de los rangos de las Global Constraints;
  - hay depósitos al vencimiento y de cada frecuencia, con comisión (entre el 20 % y el 45 %) y con cancelación (entre el 12 % y el 38 % de los que pueden tenerla);
  - la comisión nunca pasa de la mitad del interés neto, y la ganancia nunca es negativa;
  - con cancelación, `ratePct < tinPct` y `cancel.months < months`;
  - las liquidaciones nunca pasan de 12.

  Con `commissions: false` no hay comisiones, y con `cancellation: false`, ninguna cancelación.

  En comparar, con 2.000 semillas:
  - 2 o 3 ofertas, bancos distintos, mismo capital y plazo, sin cancelación;
  - `bestOffer` de las ganancias da un solo índice, y es también el de la rentabilidad neta más alta;
  - las diferencias con la segunda, de al menos 100 céntimos y 0,05 puntos;
  - con comisiones, la de TIN más alto no es la mejor entre el 35 % y el 65 % de las veces.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/depositos-scenario.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Comparar: genera ofertas y vuelve a sacar (con el mismo `rng`) hasta que se cumplan las reglas. La trampa: decide con `rng` si esta vez la mejor no es la de TIN más alto, y busca hasta cumplirlo.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Depósitos: generador"`

### Task 4: Enunciado y ficha

**Files:**
- Create: `supabase/functions/_shared/finan/depositos/text.ts`
- Create: `supabase/functions/_shared/finan/documents/deposito.ts`
- Modify: `supabase/functions/_shared/finan/documents/oferta.ts`, para exportar `BANKS`
- Test: `tests/unit/finan/depositos-text.test.ts`

**Interfaces:**
- Produces:
  - `depositStatement(c: DepositCase, seed: number, given?: DepositResult): StatementBlock[]`:
    - un párrafo de situación;
    - una tabla de datos «Condiciones del depósito» (`data: true`);
    - con `given`, una tabla de datos «Intereses del depósito» con bruto, retención y neto totales (para el paso «rentabilidad»);
    - el párrafo de lo que se pide.
  - `comparisonStatement(c: Comparison, seed: number): StatementBlock[]`, con una tabla de datos «Ofertas» (una columna por banco).
  - `depositDocument(d: Deposit, holder: string, seed: number): FinanDocument`, de tipo `oferta`, con `title: 'Ficha del depósito'` y estos campos en orden:
    - Importe, Plazo, TIN, Liquidación de intereses («Al vencimiento», «Mensual»…);
    - «Retención a cuenta del IRPF»: «19 %»;
    - si hay, «Comisión de apertura» y «Cancelación anticipada» («Se pagan los intereses de los meses transcurridos al 1,00 % TIN»).
  - `depositDocuments(c: DepositCase, seed): DocumentPart` y `comparisonDocuments(c: Comparison, seed): DocumentPart`, una ficha por oferta.
  - Con cancelación, la frase de situación dice a cuántos meses se cancela.

- [ ] **Step 1: Write the failing tests.**
  - En el enunciado de D1 están «12.000,00», «2,40 %», «6 meses» y «20,00».
  - En el de D4 están «5 meses» y «1,00 %».
  - Ni en el enunciado ni en la ficha de D1–D4 están el bruto, la retención, el neto, lo que se cobra, la ganancia ni las rentabilidades de la tabla de ejemplos, ni la palabra «TAE».
  - La ficha de D1 tiene los campos en el orden de arriba; la de D2, sin comisión ni cancelación.
  - `comparisonDocuments(C1)` da 3 fichas de bancos distintos.
  - Con `given`, el enunciado de D1 lleva «144,00», «27,36» y «116,64».
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/depositos-text.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Sigue `caja/text.ts` y `documents/oferta.ts`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Depósitos: enunciado y ficha"`

### Task 5: Hojas guiada y de examen

**Files:**
- Create: `supabase/functions/_shared/finan/depositos/sheet.ts`
- Test: `tests/unit/finan/depositos-sheet.test.ts`

**Interfaces:**
- Consumes: las Tasks 1, 3 y 4.
- Produces:
  - `export const DEPOSITOS_VERSION = 1`
  - `buildDepositExercise(c: DepositCase, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`, títulos «Depósito a plazo fijo, guiado» y «Depósito a plazo fijo».
  - `buildComparisonExercise(c: Comparison, level, opts): Exercise`, títulos «Comparar depósitos, guiado» y «Comparar depósitos».
  - Para la Task 6: `addInterest(add, c)`, `addReceived(add, c)`, `addRates(add, c, given: DepositResult | null)` y las tablas `interestTable(c)`, `receivedTable(c)`, `ratesTable(c)`.

**Casillas del depósito, en este orden:**
- **Intereses:**
  - con liquidaciones periódicas: `np` (número), `be`, `re`, `ne` (de cada una) y `b`, `r`, `n` (totales);
  - si no: `b`, `r`, `n`.
- **Lo que se cobra:** `cobra` (capital + `n`) y, si hay comisión, `gan` (`n` − comisión).
- **Rentabilidad:** `rb` y `rn`, de tipo `rate`, `tolerance: 0.005`.
- Cada una depende de las anteriores del alumno o la alumna: `b` = `np` × `be`; `r` = `np` × `re`; `rb` con capital + `b`, y `rn` con capital + `n`.

**Casillas de comparar**, por oferta i: `n.i`, `gan.i`, `rn.i`; al final `mejor`, de tipo `choice`, con los nombres de los bancos y `compute: bestOffer` con los `gan.i` del alumno o la alumna (vale cualquiera de los empatados).

**Fallos típicos**, con los ids del diseño:
- `b`, `be`: `tin-sin-plazo`, `simple-en-anios`, `compuesta-en-meses`, `cancelacion-al-tin`;
- `np`: `liquidaciones-por-meses`;
- `r`, `re`: `retencion-sobre-capital`;
- `n`, `ne`: `sin-retencion`;
- `rb`, `rn`: `comision-olvidada`, `sin-anualizar`;
- `mejor`: `elige-por-tin`.

Solo se ofrece un fallo si su valor no coincide con la respuesta buena.

**Pistas** (guiado): una por casilla. La de `rn` dice que se suman los intereses cobrados sin reinvertirlos y se anualiza con 12 / meses.

- [ ] **Step 1: Write the failing tests.**
  - La solución de D1–D4 da los números de la tabla de ejemplos, y la de C1, `n` `[30375, 34020, 31590]`, `gan` `[30375, 29020, 31590]` y `mejor` 2.
  - `diagnose`:
    - D1 `b` = '288,00' da `tin-sin-plazo`;
    - D3 `b` = '300,00' da `simple-en-anios`;
    - D2 `np` = '24' da `liquidaciones-por-meses`;
    - D1 `r` = '2.280,00' da `retencion-sobre-capital`;
    - D1 `n` = '144,00' da `sin-retencion`;
    - D4 `b` = '125,00' da `cancelacion-al-tin`;
    - D1 `rn` = '1,95' da `comision-olvidada` (sin sumar la comisión);
    - D1 `rn` = '0,80' da `sin-anualizar`;
    - C1 `mejor` = '1' da `elige-por-tin`.
  - **Arrastre en comparar:** en C1 con `gan.0` = '320,00', elegir `mejor` = '0' no sale `wrong`.
  - **Redondeo por liquidación:** un depósito de 10.100 €, 12 meses, 1,15 %, mensual (`be` = 9,68, `re` = 1,84): `r` = '22,07' (19 % del bruto total) sale `wrong` y '22,08' sale bien.
  - **Cancelación:** en D4, `rn` anualizado con 12 meses ('0,34') sale `wrong`.
  - **Un solo mensaje:** en cada ejercicio de 300 semillas, cada id de fallo tiene un solo texto.
  - El examen no tiene `hint` ni `show`.
  - Con 300 semillas, la solución escrita sale toda bien, en guiado y en examen, en las dos hojas.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/depositos-sheet.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Depósitos: hojas guiada y de examen"`

### Task 6: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/depositos/steps.ts`
- Test: `tests/unit/finan/depositos-steps.test.ts`

**Interfaces:**
- Produces:
  - `buildInterestStep(c, seed)` y `interestStep(seed, s: GroupSettings)`: id `capitalizacion.depositos.intereses`, título «Depósito: intereses y retención». Casillas de intereses y de lo que se cobra.
  - `buildRatesStep(c, seed)` y `ratesStep(seed, s)`: id `capitalizacion.depositos.rentabilidad`, título «Depósito: rentabilidad efectiva». El enunciado lleva `given`; solo las casillas `rb` y `rn`, que dependen de los datos.
  - Nivel `paso`, versión `DEPOSITOS_VERSION`.
  - Las dos pasan por `present(…, depositDocuments(c, seed), s.deposits.presentation)`.

- [ ] **Step 1: Write the failing tests.**
  - `buildInterestStep(D1)` da `b`, `r`, `n`, `cobra` y `gan` de la tabla, sin `rb` ni `rn`.
  - `buildRatesStep(D1)` da `rb` 2,07 y `rn` 1,61 (con la tolerancia), sin otras casillas.
  - Los dos son deterministas: compara enunciados y `solveSheet`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/depositos-steps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Depósitos: paso a paso"`

### Task 7: Catálogo, currículo y valores del centro

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`
- Modify: `supabase/functions/_shared/finan/curriculum.ts`
- Create: `supabase/migrations/20270103000001_finan_depositos_defaults.sql`
- Create: `supabase/tests/database/31_finan_depositos_defaults.test.sql`
- Test:
  - `tests/unit/finan/catalog.test.ts`
  - `tests/unit/finan/curriculum.test.ts`
  - `tests/unit/moduleDefaults.test.ts`

**Entradas del bloque `capitalizacion`, al final y en este orden:**

| Id | Nivel | Título | Descripción |
|---|---|---|---|
| `capitalizacion.depositos.intereses` | paso | Depósito: intereses y retención | El interés bruto, la retención del 19 % y lo que se cobra. |
| `capitalizacion.depositos.rentabilidad` | paso | Depósito: rentabilidad efectiva | La rentabilidad efectiva anual, antes y después de la retención. |
| `capitalizacion.depositos.guiado` | guiado | Depósito a plazo fijo, guiado | Intereses, retención y rentabilidad de un depósito, con pistas. |
| `capitalizacion.depositos.comparar.guiado` | guiado | Comparar depósitos, guiado | Dos o tres ofertas de banco y cuál conviene, con pistas. |
| `capitalizacion.depositos` | examen | Depósito a plazo fijo | Un depósito a plazo fijo completo, como en el examen. |
| `capitalizacion.depositos.comparar` | examen | Comparar depósitos | Elegir la mejor oferta de depósito, como en el examen. |

Las guiadas y de examen pasan por `present(…, depositDocuments | comparisonDocuments, settings.deposits.presentation)`.

**Currículo:**
- `Topic` añade `'depositos'`;
- `PREFIXES` lleva `['capitalizacion.depositos', 'depositos']` justo antes de `['capitalizacion', 'capitalizacion']`;
- `CURRICULUM.depositos = { oagt: [[2, ['h']], [4, ['h']]], gf: [[3, ['b', 'h']]] }`, sin PIAC.

**Migración:** la sentencia de `20270102000001_finan_caja_defaults.sql`, con los seis ids y `where m.module in ('oagt', 'gf')`.

- [ ] **Step 1: Write the failing tests.**
  - En el catálogo:
    - el bloque `capitalizacion` termina con los seis ids;
    - cada uno genera con 8 semillas;
    - con «documento», `capitalizacion.depositos.comparar` lleva 2 o 3 documentos `oferta`; con «texto», ninguno.
  - En el currículo:
    - `curriculumLabel('capitalizacion.depositos', 'oagt')` es «OAGT-RA2: h · RA4: h»;
    - en GF es «GF-RA3: b, h»;
    - en PIAC es `null`;
    - `topicOf('capitalizacion.simple')` sigue siendo `capitalizacion`.
  - En `moduleDefaults.test.ts`:
    - `old` excluye también `capitalizacion.depositos*`;
    - una prueba compara los ids de la migración con el catálogo y comprueba `module in ('oagt', 'gf')`.
  - pgTAP 31:
    - OAGT y GF tienen los seis y PIAC ninguno;
    - repetir la sentencia no repite ids;
    - un grupo nuevo de GF abre `capitalizacion.depositos` y uno de PIAC no.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/finan/curriculum.test.ts tests/unit/moduleDefaults.test.ts && npx supabase db reset && npx supabase test db`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** el comando del Step 2 y además `npm test -- --testTimeout=30000`. Expected: todo en verde (incluidas las pruebas de `rasOf`/`ceCounts` que cambien porque ahora hay más ejercicios: actualiza los números esperados y anótalo).
- [ ] **Step 5: Commit**: `git commit -m "Depósitos en el catálogo, con su tema y abiertos por defecto en OAGT y GF"`

### Task 8: Prueba en el navegador y comprobación final

**Files:**
- Create: `tests/e2e/depositos.spec.ts`, como `tests/e2e/caja.spec.ts`.

- [ ] **Step 1: Write the e2e test.**
  - Un alumno de un grupo nuevo de GF:
    1. ve «Comparar depósitos, guiado» en su Inicio;
    2. abre a 360 px la semilla con 3 ofertas;
    3. rellena la solución y elige la oferta por el nombre del banco;
    4. lo ve todo en verde;
    5. la página no pasa de 360 px.
  - Lo mismo con «Depósito a plazo fijo, guiado» y la primera semilla con 12 liquidaciones de las 2.000 primeras.
- [ ] **Step 2: Run**: `npm run e2e -- --trace off --reporter=line`. Expected: todas en verde.
- [ ] **Step 3: Comprobación completa.**
  ```
  npx tsc -p tsconfig.app.json --noEmit && npm run lint && npm test -- --testTimeout=30000 && npm run build
  npx supabase db reset && npx supabase test db && npm run test:integration
  ```
  Expected: todo en verde.
- [ ] **Step 4: Commit**: `git commit -m "Depósitos: prueba en el navegador"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Aplicar la migración en producción, primero con `--dry-run`.
- Desplegar las cuatro funciones antes de publicar la web.
- Publicar la web.
