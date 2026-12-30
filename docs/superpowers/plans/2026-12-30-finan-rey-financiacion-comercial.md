# Financiación comercial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seis ejercicios nuevos para comparar la financiación comercial desde los dos lados de una venta a plazo (quien compra: pronto pago o banco; quien vende: descuento, factoring o póliza), con el coste efectivo anual en simple y año de 360 días.

**Architecture:** Un módulo nuevo `supabase/functions/_shared/finan/financiacion/`, con modelo, generador, textos, hoja y paso a paso, igual que `equivalencia/`. Reutiliza la hoja de casillas, `builder`, `forLevel` y `mk` (de `caja/sheet.ts` y `loans/help.ts`), la casilla de elección con `accepts` de `depositos/sheet.ts` y la ficha `oferta` de los préstamos. Ajustes nuevos `financing` en `settings.ts` y su tarjeta en «Configuración de los ejercicios».

**Tech Stack:** TypeScript, React 19, Vitest, Supabase (Postgres, pgTAP, Edge Functions en Deno), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-30-finan-rey-financiacion-comercial-design.md`

## Global Constraints

- **Textos:** en español correcto y con lenguaje inclusivo («el alumno o la alumna»). Ni referencias a libros ni ejemplos copiados de libros; los ejemplos de este plan son inventados.
- **Importes:** en céntimos (`Cents`). Cada interés y cada comisión se redondea al céntimo antes de sumar.
- **Coste efectivo anual (%) = coste en euros / dinero que se recibe × 360 / días × 100.** «Dinero que se recibe» es lo que llega al empezar, ya descontado lo que se cobra en ese momento. «Días» son los que dura la financiación.
- **Tolerancias:** importes, la habitual (±1 céntimo); coste anual, casilla `rate` con `compute` redondeado a dos decimales y `tolerance: 0.005`.
- **Datos de quien compra:**
  - factura de 2.000 € a 60.000 €, en múltiplos de 100 €;
  - descuento por pronto pago del 1 % al 3 %, de 0,5 en 0,5;
  - días que se adelanta el pago, `n` ∈ {30, 45, 60, 90}; día del pronto pago `p` ∈ {0, 15, 30} (0 es «al contado»); plazo de la factura `T = n + p`, con `T ≤ 120`;
  - préstamo del banco a `n` días por lo que se paga pronto: tipo del 4 % al 12 % (de 0,25 en 0,25), comisión de apertura del 0 % al 1 % (de 0,25 en 0,25) sobre lo prestado.
- **Datos de quien vende:**
  - factura de 5.000 € a 80.000 €, en múltiplos de 100 €, que vence dentro de `n` ∈ {30, 45, 60, 90, 120} días;
  - descuento: tipo del 4 % al 10 % (de 0,25 en 0,25), comisión del 0,2 % al 1 % del nominal (de 0,1 en 0,1), con un mínimo de 3 €;
  - factoring: anticipo del 70 % al 90 % (de 5 en 5), tipo del 5 % al 12 % sobre el anticipo (de 0,25 en 0,25), comisión del 0,5 % al 3 % del nominal (de 0,25 en 0,25);
  - póliza: límite = factura × (1,10 a 1,50, de 0,05 en 0,05), redondeado hacia arriba a 1.000 €; tipo del 5 % al 12 % (de 0,25 en 0,25) sobre lo dispuesto, que es la factura; comisión de apertura del 0,25 % al 1 % (de 0,25 en 0,25) del límite.
- **Generador:**
  - la diferencia entre la mejor opción y la segunda es de al menos 0,25 puntos de coste anual;
  - quien compra: la semilla elige primero si conviene el banco (mitad de las veces);
  - quien vende: la semilla elige primero cuál gana (un tercio cada una) y si la de tipo de interés más bajo es la mejor (mitad de las veces), y repite el sorteo hasta cumplir las dos. Si tras 2.000 intentos no lo consigue, deja de exigir lo del tipo más bajo.
- **Documentos y enunciado:** nunca dan intereses, comisiones en euros, costes, lo que se recibe ni costes anuales.
- **Fallos:** cada id de fallo tiene un solo mensaje en todo el ejercicio.
- **Lo que ya existe no cambia:** los demás ejercicios dan lo mismo con la misma semilla, y los grupos que ya existen no cambian.
- **Igual en cualquier motor:** nada de `sort` con comparación al azar; toda la aleatoriedad sale de `createRng(seed)`.
- **Ids:** `capitalizacion.financiacion.*`, porque el bloque y el tema salen del prefijo del id (como `capitalizacion.equivalencia.*`).
- **Commits:** terminan con:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `financiacion`. No se fusiona, no se aplican migraciones en producción y no se despliega sin permiso de la responsable.

## Review Focus

1. **Arrastre del coste:** si el alumno o la alumna pone mal un interés, el coste, lo que se recibe y el coste anual calculados con sus números salen `carried`, no `wrong`. Prueba en la Task 5.
2. **Arrastre de la elección:** si sus costes anuales (mal calculados) hacen ganar a otra forma, elegir esa sale `carried`/`ok`, y elegir la de verdad sale `wrong`. Prueba en la Task 5.
3. **Reparto de ganadoras:** en 300 semillas, cada forma de quien vende gana entre el 25 % y el 42 % de las veces, el banco gana entre el 40 % y el 60 %, y la de tipo más bajo no es la mejor entre el 35 % y el 65 %. Prueba en la Task 3.
4. **Ajustes viejos:** unos ajustes guardados sin `financing` se leen con «Las dos», y en un examen ya creado la presentación es «Enunciado». Prueba en la Task 2.
5. **Móvil:** con las tres fichas de quien vende, la página no pasa de 360 px. Prueba en la Task 8.

## Ejemplos resueltos (inventados)

**C1, quien compra.** Factura de 10.000 € a 90 días; 2 % de descuento si se paga a los 30 días (n = 60). El banco presta 9.800 € a 60 días al 8 %, con un 0,5 % de comisión.

| | Coste | Se recibe | Coste anual |
|---|---|---|---|
| Renunciar al descuento | 200,00 | 9.800,00 | 12,24 % |
| Préstamo: intereses 130,67 + comisión 49,00 | 179,67 | 9.751,00 | 11,06 % |

Conviene pagar pronto con el préstamo. Fallos: sobre la factura, 12,00 %; con los 90 días, 8,16 %; con 365 días, 12,41 %; el préstamo sin la comisión, 8,00 %.

**V1, quien vende.** Factura de 20.000 € a 60 días.

| | Datos | Intereses | Comisión | Coste | Se recibe | Coste anual |
|---|---|---|---|---|---|---|
| Descuento | 6 %, 0,5 % | 200,00 | 100,00 | 300,00 | 19.700,00 | 9,14 % |
| Factoring | anticipo 80 % (16.000,00) al 7 %, 1,5 % | 186,67 | 300,00 | 486,67 | 15.513,33 | 18,82 % |
| Póliza | límite 25.000 €, 8 %, 0,5 % | 266,67 | 125,00 | 391,67 | 19.875,00 | 11,82 % |

Conviene el descuento. Fallos: intereses del factoring sobre la factura, 233,33; comisión de la póliza sobre lo dispuesto, 100,00; descuento sobre el nominal, 9,00 %.

---

### Task 1: Modelo

**Files:**
- Create: `supabase/functions/_shared/finan/financiacion/model.ts`
- Test: `tests/unit/finan/financiacion-model.test.ts`, `tests/unit/finan/exampleFinanciacion.ts`

**Interfaces:**
- Produces:
  ```ts
  export type FinSide = 'compra' | 'venta';
  export type SellerForm = 'descuento' | 'factoring' | 'poliza';
  export const SELLER_FORMS: readonly SellerForm[]; // en este orden
  export type BuyerCase = { company: string; supplier: string; bank: string; invoice: Cents; discountPct: number;
    payDay: number /* p */; days: number /* n */; loanRatePct: number; loanFeePct: number };
  export type SellerCase = { company: string; client: string; invoice: Cents; days: number;
    discount: { bank: string; ratePct: number; feePct: number };
    factoring: { firm: string; advancePct: number; ratePct: number; feePct: number };
    poliza: { bank: string; limit: Cents; ratePct: number; openingPct: number } };
  export type FormResult = { interest: Cents; fee: Cents; advance?: Cents; cost: Cents; received: Cents; annual: number };
  export type BuyerResult = { discount: Cents; paid: Cents; earlyAnnual: number; loan: FormResult; best: 'banco' | 'vencimiento' };
  export type SellerResult = Record<SellerForm, FormResult> & { best: SellerForm };
  export function annualCost(cost: Cents, received: Cents, days: number): number; // sin redondear
  export function interestOn(base: Cents, ratePct: number, days: number): Cents;  // al céntimo
  export function buyerResult(b: BuyerCase): BuyerResult;
  export function sellerResult(s: SellerCase): SellerResult;
  ```
  - `tests/unit/finan/exampleFinanciacion.ts` exporta `c1(): BuyerCase` y `v1(): SellerCase` con los datos de los ejemplos.

- [ ] **Step 1: Write the failing tests.**
  - `buyerResult(c1())`: `discount` 20000, `paid` 980000, `earlyAnnual` ≈ 12.2449, `loan` { interest 13067, fee 4900, cost 17967, received 975100, annual ≈ 11.0566 }, `best` 'banco'.
  - `sellerResult(v1())`: los números de la tabla V1 (`factoring.advance` 1600000), `best` 'descuento'.
  - La comisión del descuento nunca baja de 300 céntimos: con una factura de 500 € al 0,2 %, `fee` es 300.
  - `annualCost(20000, 980000, 60)` ≈ 12.2449.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/financiacion-model.test.ts`. Expected: FAIL (módulo no encontrado).
- [ ] **Step 3: Implement** `model.ts`. `best` del comprador es 'banco' si `loan.annual < earlyAnnual`; del vendedor, la de `annual` más bajo (empate: la primera de `SELLER_FORMS`).
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Financiación comercial: modelo"`

### Task 2: Ajustes

**Files:**
- Modify: `supabase/functions/_shared/finan/settings.ts`, `src/finan/SettingsEditor.tsx`
- Test: `tests/unit/finan/settings.test.ts`, `tests/unit/finan/SettingsEditor.test.tsx`

**Interfaces:**
- Produces: `export type FinancingSettings = { presentation: Presentation }`; `ExerciseSettings.financing`, por defecto `{ presentation: 'ambos' }`; `sameGeneration` lo deja en `'texto'`, como a los depósitos y la equivalencia.

- [ ] **Step 1: Write the failing tests.**
  - Por defecto, `financing.presentation` es `'ambos'`; un valor guardado `'documento'` se lee igual; uno que no existe vuelve a `'ambos'`.
  - Unos ajustes sin `financing` se leen con `'ambos'`, y con la opción de examen (`opts.presentation`) con `'texto'` (Review Focus 4).
  - La tarjeta «Opciones de la financiación comercial» sale después de «Opciones de la equivalencia» (la prueba del orden de las tarjetas), con su «Cómo se presenta», y cambiarla guarda `financing.presentation`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/settings.test.ts tests/unit/finan/SettingsEditor.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Igual que `equivalence`, con `pres` y `presentationField('financing')`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Financiación comercial: ajustes y su tarjeta"`

### Task 3: Generador

**Files:**
- Create: `supabase/functions/_shared/finan/financiacion/scenario.ts`
- Test: `tests/unit/finan/financiacion-scenario.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces: `generateBuyer(seed: number): BuyerCase`, `generateSeller(seed: number): SellerCase`. Empresas de `COMPANIES`, proveedor o clienta de `DRAWEES` (distinta de la empresa), bancos de `BANKS` (de `documents/oferta.ts`); empresas de factoring inventadas en una lista nueva `FACTORS` de 4 nombres.

- [ ] **Step 1: Write the failing tests.**
  - Con 300 semillas, todos los datos están en los rangos de Global Constraints.
  - La diferencia entre la mejor y la segunda es ≥ 0,25 puntos.
  - El reparto del Review Focus 3.
  - La misma semilla da lo mismo.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/financiacion-scenario.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** El orden de los sorteos: la meta (quién gana, y en la venta lo del tipo más bajo), los nombres y, en un bucle, los números hasta cumplir la meta.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Financiación comercial: generador"`

### Task 4: Enunciado y fichas

**Files:**
- Create: `supabase/functions/_shared/finan/financiacion/text.ts`, `supabase/functions/_shared/finan/documents/financiacion.ts`
- Test: `tests/unit/finan/financiacion-text.test.ts`

**Interfaces:**
- Consumes: Tasks 1 y 3.
- Produces:
  - `buyerStatement(b: BuyerCase): StatementBlock[]` y `sellerStatement(s: SellerCase): StatementBlock[]`. Los bloques con las condiciones de cada oferta llevan `data: true`, para que `present` los cambie por las fichas.
  - `buyerDocuments(b, seed): DocumentPart` (una ficha: el préstamo) y `sellerDocuments(s, seed): DocumentPart` (tres fichas, en el orden de `SELLER_FORMS`), con `type: 'oferta'` y `title` «Oferta de préstamo», «Oferta de descuento de efectos», «Oferta de factoring» y «Póliza de crédito».
  - `FORM_NAMES: Record<SellerForm, string>` = «Descuento de la letra», «Factoring», «Póliza de crédito».
  - `BUYER_OPTIONS` = [«Pagar pronto con el préstamo», «Pagar al vencimiento»].

- [ ] **Step 1: Write the failing tests.**
  - El enunciado de C1 dice la factura, el plazo de 90 días, el 2 % a los 30 días y las condiciones del banco; con `p = 0` dice «al contado».
  - El de V1 dice la factura, los 60 días y las tres ofertas.
  - Ningún texto ni ficha contiene los intereses, las comisiones en euros, los costes, lo recibido ni los costes anuales de C1 o V1 (por ejemplo, ni «130,67» ni «12,24»).
  - Con `present(..., 'documento')` las condiciones salen solo en las fichas; con `'texto'`, solo en el texto.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/financiacion-text.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Las fichas, con `fields` (tipo, comisión, anticipo, límite, plazo) y el cliente de `companyNif` y `fakeAddress`, como `ofertaDocument`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Financiación comercial: enunciado y fichas"`

### Task 5: Hojas guiada y de examen

**Files:**
- Create: `supabase/functions/_shared/finan/financiacion/sheet.ts`
- Test: `tests/unit/finan/financiacion-sheet.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 3 y 4.
- Produces: `FINANCIACION_VERSION = 1`; `buildBuyerExercise(b, seed, level, presentation): Exercise`; `buildSellerExercise(s, seed, level, presentation): Exercise`; `addForm(add, s, form)`, que añade las casillas de una forma (la usa la Task 6).
- Casillas, iguales en guiado y examen (el examen sin pistas ni «Ver cómo se calcula»):
  - Compra: `dto`, `int`, `com`; `pp.coste`, `pp.recibe`, `pp.anual`; `banco.coste`, `banco.recibe`, `banco.anual`; `decision` (choice, `BUYER_OPTIONS`).
  - Venta: por cada forma `x` ∈ {`d`, `f`, `p`}: `x.int`, `x.com` (y `f.ant` antes); luego `x.coste`, `x.recibe`, `x.anual`; al final `mejor` (choice, `FORM_NAMES`).
  - `deps` para el arrastre: `x.coste` ← `x.int`, `x.com`; `x.recibe` ← `x.coste` (y `f.ant`); `x.anual` ← `x.coste`, `x.recibe`; la elección ← las `anual`. `accepts` acepta la que conviene con sus números.
- Fallos (id, casilla, cálculo):
  - `pronto-pago-sobre-factura` en `pp.anual`: descuento / factura × 360 / n.
  - `sobre-nominal` en `x.anual` y `banco.anual`: coste / factura × 360 / n.
  - `sin-comision` en `x.coste`, `banco.coste` (solo los intereses) y en `x.anual`, `banco.anual` (intereses / lo prestado o el nominal).
  - `dias-plazo-total` en `pp.anual`: con T en vez de n.
  - `base-365` en todas las `anual`.
  - `factoring-sobre-factura` en `f.int`: intereses sobre la factura.
  - `poliza-sobre-dispuesto` en `p.com`: comisión sobre la factura.
  - `tipo-mas-bajo` en `mejor`: la forma de tipo de interés más bajo, si no es la que conviene.
  - `compara-porcentajes` en `decision`: «Pagar al vencimiento» si el % de descuento es menor que el tipo del banco, y al revés.

- [ ] **Step 1: Write the failing tests.**
  - `solveSheet` de C1 y V1 da los números de los ejemplos, con las `anual` a dos decimales (12.24, 11.06, 9.14, 18.82, 11.82).
  - Cada fallo de los ejemplos (12,00 %, 8,16 %, 12,41 %, 8,00 %, 233,33, 100,00, 9,00 %) da su mensaje.
  - Review Focus 1: en V1 con `f.int` = 200,00, `f.coste`, `f.recibe` y `f.anual` con sus números salen `carried`.
  - Review Focus 2: en V1 con `d.anual` = 25,00 (y lo demás bien), elegir «Póliza de crédito» no sale `wrong` y elegir «Descuento de la letra» sí.
  - En examen ninguna casilla tiene pista.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/financiacion-sheet.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** con `builder`, `forLevel` y `mk`, como `equivalencia/sheet.ts`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Financiación comercial: hojas guiada y de examen"`

### Task 6: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/financiacion/steps.ts`
- Test: `tests/unit/finan/financiacion-steps.test.ts`

**Interfaces:**
- Consumes: Tasks 3, 4 y 5.
- Produces:
  - `earlyStep(seed, settings): Exercise`: id `capitalizacion.financiacion.prontopago`, título «Financiación: coste del pronto pago». Solo el lado de la factura (sin el banco): casillas `dto`, `pp.coste`, `pp.recibe`, `pp.anual`. Pide «Calcula lo que cuesta, en tipo anual, renunciar al descuento por pronto pago.».
  - `formStep(seed, settings): Exercise`: id `capitalizacion.financiacion.forma`, título «Financiación: coste de una forma de financiación». Una sola forma de quien vende, elegida con `createRng((seed ^ 0x3c6ef372) >>> 0).pick(SELLER_FORMS)`; solo su oferta en el enunciado; sus casillas con `addForm`.

- [ ] **Step 1: Write the failing tests.**
  - Con C1, `earlyStep` resuelve 200,00 / 9.800,00 / 12,24.
  - Con 60 semillas, `formStep` sale con las tres formas, y su enunciado nombra solo la suya.
  - La misma semilla da el mismo enunciado (JSON) y la misma solución.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/financiacion-steps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Financiación comercial: paso a paso"`

### Task 7: Catálogo, currículo y valores del centro

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`, `supabase/functions/_shared/finan/curriculum.ts`
- Create: `supabase/migrations/20270106000001_finan_financiacion_defaults.sql`
- Create: `supabase/tests/database/34_finan_financiacion_defaults.test.sql`
- Test: `tests/unit/finan/catalog.test.ts`, `tests/unit/finan/curriculum.test.ts`, `tests/unit/moduleDefaults.test.ts`

**Interfaces:**
- Consumes: Tasks 5 y 6.
- Produces: seis entradas al final del bloque de capitalización, después de la equivalencia:

  | id | nivel | título | descripción |
  |---|---|---|---|
  | `capitalizacion.financiacion.prontopago` | paso | Financiación: coste del pronto pago | Lo que cuesta, en tipo anual, no aprovechar un descuento por pronto pago. |
  | `capitalizacion.financiacion.forma` | paso | Financiación: coste de una forma de financiación | El coste, lo que se recibe y el coste anual de un descuento, un factoring o una póliza. |
  | `capitalizacion.financiacion.compra.guiado` | guiado | Pronto pago o banco, guiado | Si conviene pedir un préstamo para pagar pronto, con pistas. |
  | `capitalizacion.financiacion.venta.guiado` | guiado | Adelantar el cobro, guiado | Descuento, factoring o póliza para cobrar antes una factura, con pistas. |
  | `capitalizacion.financiacion.compra` | examen | Pronto pago o banco | Si conviene pedir un préstamo para pagar pronto, como en el examen. |
  | `capitalizacion.financiacion.venta` | examen | Adelantar el cobro | Descuento, factoring o póliza para cobrar antes una factura, como en el examen. |

  - Tema `'financiacion'`, con el prefijo `['capitalizacion.financiacion', 'financiacion']` antes de `['capitalizacion', 'capitalizacion']`.
  - `CURRICULUM.financiacion = { piac: [[5, ['c', 'f']]], gf: [[3, ['f']]] }`. Etiquetas: «PIAC-RA5: c, f», «GF-RA3: f».

- [ ] **Step 1: Write the failing tests.**
  - El orden y los niveles del bloque de capitalización, con las seis al final.
  - Los seis generan con 8 semillas; con «Documento», el de compra lleva una ficha y el de venta tres.
  - La tabla del currículo con la fila `financiacion`; `topicOf('capitalizacion.financiacion.venta')` es `'financiacion'`.
  - La migración añade los seis ids, en el orden del catálogo, a PIAC y GF (no a OAGT), sin tocar `group_exercise_settings`.
  - Las pruebas de las migraciones anteriores excluyen estos seis ids (como ya excluyen los de la equivalencia).
  - pgTAP: PIAC y GF abren `capitalizacion.financiacion.compra`; OAGT no; repetir la sentencia no duplica ids; un grupo nuevo de PIAC lo tiene abierto.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/finan/curriculum.test.ts tests/unit/moduleDefaults.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** La migración, copia de la de la equivalencia con `where m.module in ('piac', 'gf')`.
- [ ] **Step 4: Run** el mismo comando, y `npx supabase db reset && npx supabase test db`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Financiación comercial en el catálogo, con su tema y abierta por defecto en PIAC y GF"`

### Task 8: Prueba en el navegador y comprobación final

**Files:**
- Create: `tests/e2e/financiacion.spec.ts`

- [ ] **Step 1: Write the e2e.** Un grupo nuevo de PIAC. La alumna ve «Adelantar el cobro, guiado» en su Inicio. A 360 px y con «Las dos»:
  - abre «Adelantar el cobro, guiado», rellena la solución y todo sale en verde; la página no pasa de 360 px (Review Focus 5);
  - lo mismo con «Pronto pago o banco, guiado».
- [ ] **Step 2: Run**: `npx playwright test tests/e2e/financiacion.spec.ts --trace off --reporter=line`. Expected: PASS.
- [ ] **Step 3: Comprobación completa.** `npx tsc -p tsconfig.app.json --noEmit`; `npm run lint` (0 errores); `npm run build`; `npm test -- --testTimeout=30000`; `npx supabase db reset && npx supabase test db`; `npm run test:integration`; `npm run e2e -- --trace off --reporter=line`. Expected: todo pasa.
- [ ] **Step 4: Commit**: `git commit -m "Financiación comercial: prueba en el navegador"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Aplicar la migración en producción, primero con `--dry-run`.
- Desplegar las cuatro funciones antes de publicar la web.
- Publicar la web.
