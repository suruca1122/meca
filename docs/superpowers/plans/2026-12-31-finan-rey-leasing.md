# Leasing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cuatro ejercicios nuevos de leasing (cuota y cuadro con el IVA de cada pago) en el bloque de préstamos, con la entrada y el momento del pago elegibles por el profesorado.

**Architecture:** Un módulo nuevo `supabase/functions/_shared/finan/leasing/`, con modelo, generador, textos, hoja y paso a paso, igual que `financiacion/`. Reutiliza la hoja de casillas, `builder`, `forLevel` y `mk` (de `caja/sheet.ts` y `loans/help.ts`), `present` y la ficha `oferta`. Ajustes nuevos `leasing` en `settings.ts` y su tarjeta en «Configuración de los ejercicios».

**Tech Stack:** TypeScript, React 19, Vitest, Supabase (Postgres, pgTAP, Edge Functions en Deno), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-31-finan-rey-leasing-design.md`

## Global Constraints

- **Textos:** en español correcto y con lenguaje inclusivo («el alumno o la alumna»). Ni referencias a libros ni ejemplos copiados de libros; los ejemplos de este plan son inventados.
- **Importes:** en céntimos (`Cents`). Cada interés, cada IVA y la cuota se redondean al céntimo.
- **Tipo del período:** `i = TIN / k`, con k = 12, 4 o 2.
- **Capital que se financia con las cuotas:** `C = P − E` (sin entrada, `E = 0`). `m = n + 1` cuotas: las n y la opción de compra, que es la última.
- **Cuota:** al final del período `a = C · i / (1 − (1 + i)^−m)`; por adelantado `a = C · i / ((1 − (1 + i)^−m) · (1 + i))`. La última cuota = pendiente anterior + sus intereses, para que el pendiente quede en 0,00 (como `frenchRowsFrom`).
- **Filas:** intereses = pendiente anterior × i (0 en la cuota que se paga al firmar); recuperación = cuota − intereses; pendiente = anterior − recuperación; IVA = 21 % de la cuota; total = cuota + IVA. La entrada, si la hay, va en su fila propia antes de las cuotas: intereses 0, recuperación E, pendiente P − E.
- **Cuándo es cada pago:** por adelantado, cuotas en los pagos 0 a n; al final, en los pagos 1 a n+1. Con entrada, la entrada es el pago 0.
- **IVA:** 21 % sobre la entrada, las cuotas y la opción de compra; nunca entra en el pendiente.
- **Datos:** precio sin IVA de 10.000 € a 80.000 € (múltiplos de 100 €); TIN del 4 % al 10 % (pasos de 0,25); entrada del 5 % al 20 % (múltiplos de 5).
- **Ajustes (`leasing`):** `entry` ∈ {'sin', 'porcentaje', 'ambas'} (por defecto 'ambas'); `timing` ∈ {'adelantado', 'final'} (por defecto 'adelantado'); `frequencies` ⊆ {mensual, trimestral, semestral}, al menos una (por defecto las tres); `periods` de 4 a 12 (por defecto 6), sin contar la opción de compra; `presentation` (por defecto 'ambos').
- **Documentos y enunciado:** nunca dan la cuota, intereses, IVA, totales ni pendientes.
- **Fallos:** cada id de fallo tiene un solo mensaje en todo el ejercicio, y no salta si su valor coincide con el correcto.
- **Lo que ya existe no cambia:** los demás ejercicios dan lo mismo con la misma semilla, y los grupos que ya existen no cambian.
- **Igual en cualquier motor:** nada de `sort` con comparación al azar; toda la aleatoriedad sale de `createRng(seed)`; los imports terminan en `.ts`.
- **Ids:** `prestamos.leasing.*` (bloque `prestamos`); tema `leasing`.
- **Commits:** terminan con:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `leasing`. No se fusiona, no se aplican migraciones en producción y no se despliega sin permiso de la responsable.

## Review Focus

1. **Arrastre del cuadro:** si el alumno o la alumna pone mal la cuota, todas las filas calculadas con sus números salen `carried`, no `wrong`; y un pendiente mal en una fila arrastra a las siguientes. Prueba en la Task 5.
2. **Los cuatro casos de pago:** por adelantado con entrada hay dos filas en el pago 0 (entrada y primera cuota, esta sin intereses); al final sin entrada no hay nada al firmar. Prueba con L1–L4 en las Tasks 1 y 5.
3. **Última cuota y pistas en casos raros:** en 300 semillas de cada combinación de ajustes, el último pendiente es 0, la última cuota se aparta de la normal menos de 0,10 €, y con la solución verdadera todas las casillas salen `ok` y ninguna pista salta. Prueba en la Task 5.
4. **Ajustes viejos:** unos ajustes guardados sin `leasing` se leen con los valores por defecto, y en un examen ya creado la presentación es «Enunciado». Prueba en la Task 2.
5. **Móvil:** con 12 cuotas mensuales y entrada (14 filas), la página no pasa de 360 px. Prueba en la Task 8.

## Ejemplos resueltos (inventados)

Bien de 30.000,00 €, 6 cuotas trimestrales y la opción de compra (m = 7), TIN 8 % → i = 2 %. «Última» es la opción de compra.

| | Cuota | Primera fila con intereses | Última | IVA / total (normal) | IVA / total (última) |
|---|---|---|---|---|---|
| **L1** sin entrada, adelantado | 4.544,47 | pago 1: 509,11 / 4.035,36 / 21.420,17 (pago 0: 0 / 4.544,47 / 25.455,53) | pago 6: 4.544,46, int. 89,11 | 954,34 / 5.498,81 | 954,34 / 5.498,80 |
| **L2** sin entrada, al final | 4.635,36 | pago 1: 600,00 / 4.035,36 / 25.964,64 | pago 7: 4.635,35, int. 90,89 | 973,43 / 5.608,79 | 973,42 / 5.608,77 |
| **L3** entrada 10 %, al final | 4.171,82 | pago 1: 540,00 / 3.631,82 / 23.368,18 | pago 7: 4.171,83 | 876,08 / 5.047,90 | 876,08 / 5.047,91 |
| **L4** entrada 10 %, adelantado | 4.090,02 | pago 1: 458,20 (pago 0: 0 / 4.090,02 / 22.909,98) | pago 6: 4.090,03 | 858,90 / 4.948,92 | 858,91 / 4.948,94 |

En L3 y L4 la entrada es 3.000,00, con IVA 630,00, total 3.630,00 y pendiente 27.000,00.

Valores de los fallos en L1 (para las pruebas): cuota al final 4.635,36 (`forma-pago-contraria`); con m = 6, 5.250,76 (`sin-opcion-compra`); con i = 8 %, cuota 5.335,34 (`tipo-anual`); intereses en el pago 0, 600,00 (`intereses-en-firma`); IVA sobre los intereses del pago 1, 106,91 (`iva-sobre-intereses`). En L3: cuota sobre 30.000, 4.635,36 (`sin-restar-entrada`).

---

### Task 1: Modelo

**Files:**
- Create: `supabase/functions/_shared/finan/leasing/model.ts`
- Test: `tests/unit/finan/leasing-model.test.ts`, `tests/unit/finan/exampleLeasing.ts`

**Interfaces:**
- Produces:
  ```ts
  export type LeasingTiming = 'adelantado' | 'final';
  export type LeasingFrequency = 'mensual' | 'trimestral' | 'semestral';
  export type LeasingCase = { company: string; lessor: string; asset: string; price: Cents; tinPct: number;
    frequency: LeasingFrequency; periods: number /* n */; timing: LeasingTiming; entryPct: number | null };
  export type LeasingRow = { kind: 'entrada' | 'cuota'; pago: number; payment: Cents; interest: Cents;
    recovered: Cents; pending: Cents; vat: Cents; total: Cents };
  export const VAT_PCT = 21;
  export function leasingRate(c: LeasingCase): number;            // i en tanto por uno, exacto
  export function entryAmount(c: LeasingCase): Cents;             // 0 sin entrada
  export function leasingPayment(capital: Cents, i: number, m: number, timing: LeasingTiming): Cents;
  export function leasingRows(c: LeasingCase): LeasingRow[];      // entrada (si la hay) y las m cuotas
  ```
  - `tests/unit/finan/exampleLeasing.ts` exporta `l1()`, `l2()`, `l3()`, `l4()`: `LeasingCase` de los ejemplos.

- [ ] **Step 1: Write the failing tests.** Los números de la tabla de ejemplos, fila a fila (pago, cuota, intereses, recuperación, pendiente, IVA, total), para L1–L4; en L4 las dos primeras filas son `entrada` y `cuota`, ambas con `pago` 0; en L2 la primera fila tiene `pago` 1. `leasingPayment` con los valores de los fallos de L1.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/leasing-model.test.ts`. Expected: FAIL (módulo no encontrado).
- [ ] **Step 3: Implement** `model.ts`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Leasing: modelo"`

### Task 2: Ajustes

**Files:**
- Modify: `supabase/functions/_shared/finan/settings.ts`, `src/finan/SettingsEditor.tsx`
- Test: `tests/unit/finan/settings.test.ts`, `tests/unit/SettingsEditor.test.tsx`

**Interfaces:**
- Consumes: `LeasingTiming`, `LeasingFrequency` (Task 1).
- Produces: `export type LeasingEntry = 'sin' | 'porcentaje' | 'ambas'`; `export type LeasingSettings = { entry: LeasingEntry; timing: LeasingTiming; frequencies: LeasingFrequency[]; periods: number; presentation: Presentation }`; `GroupSettings.leasing`, con los valores por defecto de Global Constraints; `sameGeneration` deja `leasing.presentation` en `'texto'`.
- Tarjeta «Opciones del leasing», después de la de préstamos:
  - «Entrada»: radios «Sin entrada aparte», «Un porcentaje del precio», «Las dos».
  - «Pago de las cuotas»: radios «Por adelantado», «Al final del período».
  - «Frecuencia de las cuotas»: casillas mensual, trimestral, semestral, con «Marca al menos una frecuencia».
  - «Número de cuotas (sin la opción de compra)»: número de 4 a 12, como el de préstamos.
  - «Cómo se presenta», con `DOC_HELP.leasing` = «Con «Documento», las condiciones del leasing llegan en una oferta de la entidad.».

- [ ] **Step 1: Write the failing tests.**
  - Por defecto: `{ entry: 'ambas', timing: 'adelantado', frequencies: ['mensual','trimestral','semestral'], periods: 6, presentation: 'ambos' }`. Valores guardados válidos se leen igual; `periods` 3 o 13, `entry` desconocido o `frequencies` vacío vuelven al valor por defecto.
  - Unos ajustes sin `leasing` se leen con los valores por defecto, y con la opción de examen con `presentation` `'texto'` (Review Focus 4).
  - `sameGeneration` es verdadero si solo cambia `leasing.presentation` y falso si cambia `leasing.timing`.
  - La tarjeta sale después de «Opciones de los préstamos» (la prueba del orden de las tarjetas); elegir «Al final del período» guarda `leasing.timing = 'final'`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/settings.test.ts tests/unit/SettingsEditor.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Igual que `loans` para frecuencias y número, y `presentationField('leasing')`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Leasing: ajustes y su tarjeta"`

### Task 3: Generador

**Files:**
- Create: `supabase/functions/_shared/finan/leasing/scenario.ts`
- Test: `tests/unit/finan/leasing-scenario.test.ts`

**Interfaces:**
- Consumes: Tasks 1 y 2.
- Produces: `generateLeasing(seed: number, s: LeasingSettings): LeasingCase`. Empresa de `COMPANIES`; entidad de una lista nueva `LESSORS` de 4 nombres inventados (por ejemplo «Ribera Leasing»); bien de una lista `ASSETS` (máquina, furgoneta, equipos informáticos, mobiliario de oficina, carretilla elevadora…). Con `entry: 'ambas'`, la semilla decide (mitad y mitad); `periods` y `timing` salen de los ajustes; la frecuencia, de `frequencies`.

- [ ] **Step 1: Write the failing tests.**
  - Con 300 semillas y cada combinación de `entry` × `timing`, todos los datos están en los rangos de Global Constraints y respetan los ajustes.
  - Con `entry: 'ambas'`, entre el 35 % y el 65 % llevan entrada.
  - La misma semilla y los mismos ajustes dan lo mismo.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/leasing-scenario.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Leasing: generador"`

### Task 4: Enunciado y ficha

**Files:**
- Create: `supabase/functions/_shared/finan/leasing/text.ts`, `supabase/functions/_shared/finan/documents/leasing.ts`
- Test: `tests/unit/finan/leasing-text.test.ts`

**Interfaces:**
- Consumes: Tasks 1 y 3.
- Produces:
  - `leasingStatement(c: LeasingCase): StatementBlock[]`: entrada de texto, el bloque con las condiciones (`data: true`) y lo que se pide. Dice la forma de pago con estas frases: «Las cuotas se pagan por adelantado: la primera, al firmar el contrato.» o «Las cuotas se pagan al final de cada {mes|trimestre|semestre}.»; y «La opción de compra es una cuota más, la última.». Con entrada: «Al firmar se paga una entrada del {x} % del precio.». Siempre: «A todos los pagos se les suma el 21 % de IVA, que no se financia.».
  - `leasingDocuments(c: LeasingCase, seed: number): DocumentPart`: una ficha `type: 'oferta'`, título «Oferta de leasing», con campos Bien, Precio sin IVA, Entrada (si la hay), Cuotas («6 trimestrales»), Pago de las cuotas, TIN, Opción de compra («Una cuota más, al final»), IVA («21 %»).

- [ ] **Step 1: Write the failing tests.**
  - El enunciado de L1 dice 30.000,00 €, 6 cuotas trimestrales, el 8 % y «por adelantado»; el de L3, «del 10 % del precio» y «al final de cada trimestre».
  - Ningún texto ni ficha de L1–L4 contiene la cuota, los intereses, el IVA ni los pendientes (por ejemplo, ni «4.544,47» ni «954,34» ni «25.455,53»).
  - Con `present(..., 'documento')` las condiciones salen solo en la ficha; con `'texto'`, solo en el texto.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/leasing-text.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** La ficha como `ofertaDocument`, con el cliente de `companyNif` y `fakeAddress`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Leasing: enunciado y ficha"`

### Task 5: Hojas guiada y de examen

**Files:**
- Create: `supabase/functions/_shared/finan/leasing/sheet.ts`
- Test: `tests/unit/finan/leasing-sheet.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 3 y 4.
- Produces: `LEASING_VERSION = 1`; `LEASING_TITLES = { guiado: 'Cuadro de leasing, guiado', examen: 'Cuadro de leasing' }`; `buildLeasingExercise(c: LeasingCase, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`; `addRate(add, c)` y `addPayment(add, c)` (casillas `i` y `a`) y `addRow(add, c, row, prev)` para la Task 6.
- Casillas:
  - `i` (rate, `compute` = i × 100, como `i` de préstamos); `a` (cuota) ← `i`.
  - Fila de la entrada, prefijo `e`: `e.q`, `e.iva`, `e.tot` (sin deps más que `e.q`); intereses 0 y recuperación = entrada no son casillas; `e.pend` ← `e.q`.
  - Fila de cada cuota `j` (1..m, en orden), prefijo `cj`: `cj.q` ← `a` (la última ← pendiente anterior y `cj.int`), `cj.int` ← pendiente anterior (en la cuota al firmar, casilla fija 0 sin deps), `cj.rec` ← `cj.q`, `cj.int`; `cj.pend` ← pendiente anterior, `cj.rec`; `cj.iva` ← `cj.q`; `cj.tot` ← `cj.q`, `cj.iva`. «Pendiente anterior» es la casilla `pend` de la fila anterior o, en la primera, un valor fijo (C, o P − E si no hay casilla de entrada).
  - Tablas: «Tipo y cuota» (`i`, `a`) y «Cuadro de leasing» (Pago, Cuota, Intereses, Recuperación, Pendiente, IVA 21 %, Total), con «Entrada» en la columna Pago de su fila.
- Fallos (id, casilla, valor):
  - `forma-pago-contraria` en `a`: la cuota con el otro `timing`.
  - `sin-opcion-compra` en `a`: con m = n.
  - `tipo-anual` en `i` (el TIN) y en `a` (la cuota con i = TIN).
  - `sin-restar-entrada` en `a`: la cuota sobre P.
  - `intereses-en-firma` en `c1.int` cuando se paga por adelantado: pendiente inicial × i.
  - `iva-en-pendiente` en `cj.rec` (cuota + IVA − intereses) y `cj.pend` (anterior − (cuota + IVA − intereses)).
  - `iva-sobre-intereses` en `cj.iva`: 21 % de los intereses.

- [ ] **Step 1: Write the failing tests.**
  - `solveSheet` de L1–L4 da los números de los ejemplos (Review Focus 2).
  - Cada fallo de los ejemplos da su mensaje.
  - Review Focus 1: en L1 con `a` = 4.600,00, las casillas del cuadro calculadas con 4.600,00 salen `carried`; con `c2.pend` mal, `c3.int` calculado con ese pendiente sale `carried`.
  - Review Focus 3: con 300 semillas de cada combinación `entry` × `timing`, último pendiente 0, |última cuota − `a`| < 10 céntimos, y `gradeSheet` con la solución verdadera da todo `ok` sin diagnóstico.
  - En examen ninguna casilla tiene pista.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/leasing-sheet.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** con `builder`, `forLevel` y `mk`, como `financiacion/sheet.ts`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Leasing: hojas guiada y de examen"`

### Task 6: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/leasing/steps.ts`
- Test: `tests/unit/finan/leasing-steps.test.ts`

**Interfaces:**
- Consumes: Tasks 3, 4 y 5.
- Produces:
  - `paymentStep(seed: number, s: GroupSettings): Exercise`: id `prestamos.leasing.cuota`, título «Leasing: la cuota». Casillas `i` y `a`. Pide «Calcula el tipo de interés del período y la cuota del leasing.».
  - `rowStep(seed: number, s: GroupSettings): Exercise`: id `prestamos.leasing.fila`, título «Leasing: una fila del cuadro». Elige con `createRng((seed ^ 0x2545f491) >>> 0)` una cuota con intereses que no sea la última; el enunciado da además la cuota y el pendiente después del pago anterior («Después del pago {k − 1}, quedan {pendiente} € por recuperar.»). Casillas de esa fila: `int`, `rec`, `pend`, `iva`, `tot`, con la cuota y el pendiente anterior como valores fijos.

- [ ] **Step 1: Write the failing tests.**
  - Con L1, `paymentStep` resuelve 2,00 y 4.544,47.
  - Con 60 semillas, `rowStep` nunca elige la última cuota ni la de la firma, y su enunciado da el pendiente de la fila anterior.
  - La misma semilla da el mismo enunciado (JSON) y la misma solución.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/leasing-steps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Con `present` y `s.leasing.presentation`, como `formStep` de la financiación.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Leasing: paso a paso"`

### Task 7: Catálogo, currículo y valores del centro

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`, `supabase/functions/_shared/finan/curriculum.ts`
- Create: `supabase/migrations/20270107000001_finan_leasing_defaults.sql`
- Create: `supabase/tests/database/35_finan_leasing_defaults.test.sql`
- Test: `tests/unit/finan/catalog.test.ts`, `tests/unit/finan/curriculum.test.ts`, `tests/unit/moduleDefaults.test.ts`

**Interfaces:**
- Consumes: Tasks 5 y 6.
- Produces: cuatro entradas al final del bloque de préstamos, después de `prestamos.variable`:

  | id | nivel | título | descripción |
  |---|---|---|---|
  | `prestamos.leasing.cuota` | paso | Leasing: la cuota | El tipo del período y la cuota de un leasing. |
  | `prestamos.leasing.fila` | paso | Leasing: una fila del cuadro | Intereses, recuperación del coste, pendiente e IVA de una cuota. |
  | `prestamos.leasing.cuadro.guiado` | guiado | Cuadro de leasing, guiado | La cuota y el cuadro de leasing con el IVA de cada pago, con pistas. |
  | `prestamos.leasing.cuadro` | examen | Cuadro de leasing | La cuota y el cuadro de leasing con el IVA de cada pago, como en el examen. |

  - Los dos últimos generan con `generateLeasing(seed, settings.leasing)` y `present(ex.statement, leasingDocuments(c, seed), settings.leasing.presentation)`.
  - Tema `'leasing'`, con el prefijo `['prestamos.leasing', 'leasing']` antes de `['prestamos', 'prestamos']`.
  - `CURRICULUM.leasing = { gf: [[3, ce('bc')]] }`. Etiqueta «GF-RA3: b, c».

- [ ] **Step 1: Write the failing tests.**
  - El orden y los niveles del bloque de préstamos, con las cuatro al final.
  - Las cuatro generan con 8 semillas; con «Documento», el cuadro lleva una ficha.
  - La tabla del currículo con la fila `leasing: [null, null, 'RA3: b, c']`; `topicOf('prestamos.leasing.cuadro')` es `'leasing'` y `topicOf('prestamos.cuadro')` sigue siendo `'prestamos'`.
  - La migración añade los cuatro ids, en el orden del catálogo, solo a GF, sin tocar `group_exercise_settings`.
  - Las pruebas de las migraciones anteriores excluyen estos cuatro ids (como ya excluyen los de la financiación).
  - pgTAP: GF abre `prestamos.leasing.cuadro`; OAGT y PIAC no; repetir la sentencia no duplica ids; un grupo nuevo de GF lo tiene abierto.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/finan/curriculum.test.ts tests/unit/moduleDefaults.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** La migración, copia de la de la financiación con los cuatro ids y `where m.module = 'gf'`.
- [ ] **Step 4: Run** el mismo comando, y `npx supabase db reset && npx supabase test db`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Leasing en el catálogo, con su tema y abierto por defecto en GF"`

### Task 8: Prueba en el navegador y comprobación final

**Files:**
- Create: `tests/e2e/leasing.spec.ts`

- [ ] **Step 1: Write the e2e.** Un grupo nuevo de GF. La alumna ve «Cuadro de leasing, guiado» en su Inicio. A 360 px y con «Las dos»:
  - con los ajustes del grupo cambiados por el profesor a 12 cuotas, solo mensual y `entry: 'porcentaje'`, abre «Cuadro de leasing, guiado», rellena la solución y todo sale en verde; la página no pasa de 360 px (Review Focus 5);
  - abre «Leasing: la cuota» y la resuelve.
- [ ] **Step 2: Run**: `npx playwright test tests/e2e/leasing.spec.ts --trace off --reporter=line`. Expected: PASS.
- [ ] **Step 3: Comprobación completa.** `npx tsc -p tsconfig.app.json --noEmit`; `npm run lint` (0 errores); `npm run build`; `npm test -- --testTimeout=30000`; `npx supabase db reset && npx supabase test db`; `npm run test:integration`; `npm run e2e -- --trace off --reporter=line`. Expected: todo pasa.
- [ ] **Step 4: Commit**: `git commit -m "Leasing: prueba en el navegador"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Aplicar la migración en producción, primero con `--dry-run`.
- Desplegar las cuatro funciones antes de publicar la web.
- Publicar la web.
