# Empréstitos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cuatro ejercicios nuevos de empréstitos (anualidad, títulos amortizados por sorteo y cuadro de amortización) en el bloque de préstamos, con el sistema y los años elegibles por el profesorado.

**Architecture:** Un módulo nuevo `supabase/functions/_shared/finan/emprestitos/`, con modelo, generador, textos, hoja y paso a paso, igual que `leasing/`. Reutiliza la hoja de casillas, `builder`, `forLevel` y `mk`, `present` y la ficha `oferta`. Ajustes nuevos `bonds` en `settings.ts` y su tarjeta en «Configuración de los ejercicios».

**Tech Stack:** TypeScript, React 19, Vitest, Supabase (Postgres, pgTAP, Edge Functions en Deno), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-31-finan-rey-emprestitos-design.md`

## Global Constraints

- **Textos:** en español correcto y con lenguaje inclusivo («el alumno o la alumna»). Ni referencias a libros ni ejemplos copiados de libros; los ejemplos de este plan son inventados.
- **Importes:** en céntimos (`Cents`). Cupones y anualidad teórica se redondean al céntimo. Los títulos son enteros.
- **Anualidad teórica** (solo anualidad constante): `a = Nt · N · i / (1 − (1 + i)^−n)`.
- **Títulos teóricos del primer año:** `M1 = Nt · i / ((1 + i)^n − 1)`; se pide con 2 decimales.
- **Títulos amortizados:** con anualidad constante, `R_k = round(M1 · ((1 + i)^k − 1) / i)` para k < n y `R_n = Nt`; con mismos títulos, `R_k = round(Nt · k / n)`. `m_k = R_k − R_(k−1)`, `R_0 = 0`.
- **Fila del año k:** vivos al final = vivos anteriores − `m_k` (los del año 0 son Nt); cupones = vivos anteriores × N × i; amortización = `m_k` × N; anualidad = cupones + amortización.
- **Datos:** Nt de 2.000 a 20.000 (múltiplos de 500); N ∈ {100, 500, 1.000} €; cupón del 3 % al 8 % (pasos de 0,25).
- **Ajustes (`bonds`):** `system` ∈ {'constante', 'mismos', 'ambos'} (por defecto 'ambos'); `years` de 4 a 10 (por defecto 5); `presentation` (por defecto 'ambos').
- **Documentos y enunciado:** nunca dan la anualidad, M1, títulos amortizados, cupones ni vivos.
- **Fallos:** cada id de fallo tiene un solo mensaje en todo el ejercicio, y no salta si su valor coincide con el correcto.
- **Lo que ya existe no cambia:** los demás ejercicios dan lo mismo con la misma semilla, y los grupos que ya existen no cambian.
- **Igual en cualquier motor:** toda la aleatoriedad sale de `createRng(seed)`; los imports terminan en `.ts`.
- **Ids:** `prestamos.emprestitos.*` (bloque `prestamos`); tema `emprestitos`.
- **Commits:** terminan con:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `emprestitos`. No se fusiona, no se aplican migraciones en producción y no se despliega sin permiso de la responsable.

## Review Focus

1. **Arrastre:** si el alumno o la alumna pone mal M1, los títulos de cada año calculados con su M1 salen `carried`; unos vivos mal en un año arrastran a los cupones y a los vivos del siguiente. Prueba en la Task 5.
2. **Redondeos en casos raros:** en 300 semillas de cada sistema y de 4 a 10 años, los títulos amortizados suman Nt, los últimos vivos son 0, ningún año amortiza 0 o menos títulos, con anualidad constante cada anualidad se aparta de la teórica menos de 1,5 × N, y con la solución verdadera todo sale `ok` sin pistas. Prueba en la Task 5.
3. **M1 redondeado:** con M1 escrito con 2 decimales (o con 4), la casilla sale `ok` y los títulos de cada año, calculados con él, también. Prueba en la Task 5.
4. **Ajustes viejos:** unos ajustes guardados sin `bonds` se leen con los valores por defecto, y en un examen ya creado la presentación es «Enunciado». Prueba en la Task 2.
5. **Móvil:** con 10 años, la página no pasa de 360 px. Prueba en la Task 8.

## Ejemplos resueltos (inventados)

- **E1, anualidad constante:** 10.000 títulos de 1.000 €, cupón 6 %, 5 años. `a` = 2.373.964,00; M1 = 1.773,96.

  | Año | Amortizados | Vivos al final | Cupones | Amortización | Anualidad |
  |---|---|---|---|---|---|
  | 1 | 1.774 | 8.226 | 600.000,00 | 1.774.000,00 | 2.374.000,00 |
  | 2 | 1.880 | 6.346 | 493.560,00 | 1.880.000,00 | 2.373.560,00 |
  | 3 | 1.994 | 4.352 | 380.760,00 | 1.994.000,00 | 2.374.760,00 |
  | 4 | 2.112 | 2.240 | 261.120,00 | 2.112.000,00 | 2.373.120,00 |
  | 5 | 2.240 | 0 | 134.400,00 | 2.240.000,00 | 2.374.400,00 |

- **E2, mismos títulos:** los datos de E1. 2.000 títulos cada año; vivos 8.000, 6.000, 4.000, 2.000, 0; cupones 600.000,00, 480.000,00, 360.000,00, 240.000,00, 120.000,00; anualidades 2.600.000,00, 2.480.000,00, 2.360.000,00, 2.240.000,00, 2.120.000,00.
- **E3, anualidad constante:** 8.000 títulos de 500 €, cupón 5 %, 6 años. `a` = 788.069,87; M1 = 1.176,14; amortizados 1.176, 1.235, 1.297, 1.361, 1.430, 1.501; anualidades 788.000,00, 788.100,00, 788.225,00, 787.800,00, 788.275,00, 788.025,00.

Valores de los fallos en E1 (para las pruebas): cupones del año 2 sobre los emitidos, 600.000,00 (`cupon-sobre-emitidos`); cupones del año 1 sobre los vivos al final, 493.560,00 (`cupon-tras-amortizar`); títulos del año 3 sin acumular, `round(M1 · 1,06²)` = 1.993 (`sin-acumular`); anualidad de un año igual a la teórica, 2.373.964,00 (`anualidad-teorica`); amortización del año 1 sin el nominal, 1.774,00 (`amortizacion-sin-nominal`). En E3, `sin-acumular` en el año 4 da 1.362.

---

### Task 1: Modelo

**Files:**
- Create: `supabase/functions/_shared/finan/emprestitos/model.ts`
- Test: `tests/unit/finan/emprestitos-model.test.ts`, `tests/unit/finan/exampleBonds.ts`

**Interfaces:**
- Produces:
  ```ts
  export type BondSystem = 'constante' | 'mismos';
  export type BondCase = { issuer: string; titles: number /* Nt */; nominal: Cents; couponPct: number; years: number; system: BondSystem };
  export type BondRow = { year: number; amortized: number; alive: number /* al final */; coupons: Cents; amortization: Cents; annuity: Cents };
  export function bondRate(c: BondCase): number;                 // i en tanto por uno
  export function theoreticalAnnuity(c: BondCase): Cents;
  export function firstYearTitles(c: BondCase): number;          // M1 exacto
  export function cumulativeTitles(c: BondCase, m1: number, k: number): number; // R_k con el M1 dado
  export function bondRows(c: BondCase): BondRow[];
  ```
  - `tests/unit/finan/exampleBonds.ts` exporta `e1()`, `e2()`, `e3()`.

- [ ] **Step 1: Write the failing tests.** Las tablas de E1–E3, fila a fila; `theoreticalAnnuity` y `firstYearTitles` (redondeado a 2 decimales) de E1 y E3; `cumulativeTitles(e1(), 1773.96, k)` da 1.774, 3.654, 5.648, 7.760 y, con k = 5, 10.000.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/emprestitos-model.test.ts`. Expected: FAIL (módulo no encontrado).
- [ ] **Step 3: Implement** `model.ts`. `bondRows` usa `cumulativeTitles` con el M1 exacto.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Empréstitos: modelo"`

### Task 2: Ajustes

**Files:**
- Modify: `supabase/functions/_shared/finan/settings.ts`, `src/finan/SettingsEditor.tsx`
- Test: `tests/unit/finan/settings.test.ts`, `tests/unit/SettingsEditor.test.tsx`

**Interfaces:**
- Consumes: `BondSystem` (Task 1).
- Produces: `export type BondSystemSetting = BondSystem | 'ambos'`; `export type BondSettings = { system: BondSystemSetting; years: number; presentation: Presentation }`; `GroupSettings.bonds`, con los valores por defecto de Global Constraints; `sameGeneration` deja `bonds.presentation` en `'texto'`.
- Tarjeta «Opciones de los empréstitos», después de «Opciones del leasing»:
  - «Sistema de amortización»: radios «Anualidad constante», «Mismos títulos cada año», «Los dos sistemas».
  - «Años»: número de 4 a 10, como el número de cuotas del leasing.
  - «Cómo se presenta», con `DOC_HELP.bonds` = «Con «Documento», las condiciones llegan en una ficha de la emisión.».

- [ ] **Step 1: Write the failing tests.**
  - Por defecto: `{ system: 'ambos', years: 5, presentation: 'ambos' }`. Valores guardados válidos se leen igual; `years` 3 u 11 y `system` desconocido vuelven al valor por defecto.
  - Unos ajustes sin `bonds` se leen con los valores por defecto, y con la opción de examen con `presentation` `'texto'` (Review Focus 4).
  - `sameGeneration` es verdadero si solo cambia `bonds.presentation` y falso si cambia `bonds.years`.
  - La tarjeta sale después de «Opciones del leasing»; elegir «Mismos títulos cada año» guarda `bonds.system = 'mismos'`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/settings.test.ts tests/unit/SettingsEditor.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement**, como `leasing`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Empréstitos: ajustes y su tarjeta"`

### Task 3: Generador

**Files:**
- Create: `supabase/functions/_shared/finan/emprestitos/scenario.ts`
- Test: `tests/unit/finan/emprestitos-scenario.test.ts`

**Interfaces:**
- Consumes: Tasks 1 y 2.
- Produces: `generateBond(seed: number, s: BondSettings): BondCase`. Emisora de una lista nueva `ISSUERS` de 6 sociedades anónimas inventadas (por ejemplo «Industrias del Moncayo, S. A.»). Con `system: 'ambos'`, la semilla decide (mitad y mitad); `years` sale de los ajustes.

- [ ] **Step 1: Write the failing tests.**
  - Con 300 semillas y cada `system`, los datos están en los rangos de Global Constraints y respetan los ajustes.
  - Con `'ambos'`, entre el 35 % y el 65 % son de anualidad constante.
  - La misma semilla y los mismos ajustes dan lo mismo.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/emprestitos-scenario.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Empréstitos: generador"`

### Task 4: Enunciado y ficha

**Files:**
- Create: `supabase/functions/_shared/finan/emprestitos/text.ts`, `supabase/functions/_shared/finan/documents/emprestitos.ts`
- Test: `tests/unit/finan/emprestitos-text.test.ts`

**Interfaces:**
- Consumes: Tasks 1 y 3.
- Produces:
  - `bondStatement(c: BondCase, ask?: string): StatementBlock[]`: entrada («{emisora} emite un empréstito de {Nt} obligaciones de {N} € de nominal.»), el bloque de condiciones (`data: true`) y lo que se pide. Las condiciones dicen «El cupón es del {x} % anual y se paga al final de cada año, sobre los títulos que siguen vivos.», «El empréstito se amortiza en {n} años.» y, según el sistema, «Los títulos se amortizan por sorteo con anualidad constante; los amortizados acumulados se redondean a la unidad.» o «Cada año se amortiza por sorteo el mismo número de títulos.». Pide por defecto «Calcula la anualidad teórica, los títulos que se amortizan el primer año (con 2 decimales) y el cuadro del empréstito.» (con mismos títulos, solo «Calcula el cuadro del empréstito.»).
  - `bondDocuments(c: BondCase, seed: number): DocumentPart`: una ficha `type: 'oferta'`, título «Condiciones de la emisión», con campos Emisora, Títulos, Nominal, Cupón anual, Plazo («5 años»), Amortización («Por sorteo, con anualidad constante» o «Por sorteo, el mismo número de títulos cada año») y Redondeo («Títulos amortizados acumulados, a la unidad», solo con anualidad constante).

- [ ] **Step 1: Write the failing tests.**
  - El enunciado de E1 dice 10.000 obligaciones, 1.000 €, el 6 % y «anualidad constante»; el de E2, «el mismo número de títulos».
  - Ningún texto ni ficha de E1–E3 contiene la anualidad, M1, los amortizados ni los cupones (por ejemplo, ni «2.373.964,00» ni «1.773,96» ni «1.774» ni «493.560,00»).
  - Con `present(..., 'documento')` las condiciones salen solo en la ficha; con `'texto'`, solo en el texto.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/emprestitos-text.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**, como `leasing/text.ts` y `documents/leasing.ts`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Empréstitos: enunciado y ficha"`

### Task 5: Hojas guiada y de examen

**Files:**
- Create: `supabase/functions/_shared/finan/emprestitos/sheet.ts`
- Test: `tests/unit/finan/emprestitos-sheet.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 3 y 4.
- Produces: `BOND_VERSION = 1`; `BOND_TITLES = { guiado: 'Cuadro de un empréstito, guiado', examen: 'Cuadro de un empréstito' }`; `buildBondExercise(c: BondCase, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`; `addAnnuity(add, c)` (casillas `a` y `m1`) y `addYear(add, c, k, prevAlive: string | number, m: 'cell' | number = 'cell')` para la Task 6.
- Casillas:
  - Solo con anualidad constante: `a` (amount, sin deps) y `m1` (kind `rate`, `tolerance: 0.006`, sin deps).
  - Año k, prefijo `yk`:
    - `yk.m` (integer): con anualidad constante ← `m1` (`cumulativeTitles` con el M1 del alumnado, menos el del año anterior); el último año ← vivos anteriores (son todos los que quedan); con mismos títulos, fijo, y el último ← vivos anteriores.
    - `yk.vivos` (integer) ← vivos anteriores, `yk.m`.
    - `yk.cup` ← vivos anteriores.
    - `yk.am` ← `yk.m`.
    - `yk.an` ← `yk.cup`, `yk.am`.
    - «Vivos anteriores» es `y(k−1).vivos` o, en el año 1, Nt fijo.
  - Tablas: «Anualidad y primer año» (filas «Anualidad teórica» y «Títulos teóricos del primer año», solo con anualidad constante) y «Cuadro del empréstito» (Año, Títulos amortizados, Títulos vivos al final, Cupones, Amortización, Anualidad).
- Fallos (id, casilla, valor):
  - `cupon-sobre-emitidos` en `yk.cup`: Nt × N × i.
  - `cupon-tras-amortizar` en `yk.cup`: (vivos anteriores − `m_k` verdadero) × N × i.
  - `sin-acumular` en `yk.m` (anualidad constante, año < n): `round(m1 · (1 + i)^(k−1))`.
  - `anualidad-teorica` en `yk.an` (anualidad constante): `a` verdadera.
  - `amortizacion-sin-nominal` en `yk.am`: `yk.m` en euros (× 100 céntimos).

- [ ] **Step 1: Write the failing tests.**
  - `solveSheet` de E1–E3 da los números de los ejemplos; con mismos títulos no hay casillas `a` ni `m1`.
  - Cada fallo de los ejemplos da su mensaje.
  - Review Focus 1: en E1 con `m1` = 1.800,00 y los títulos de cada año calculados con él, las casillas `yk.m` salen `carried`; con `y2.vivos` mal, `y3.cup` y `y3.vivos` calculados con ese valor salen `carried`.
  - Review Focus 2: con 300 semillas de cada sistema y `years` de 4 a 10, los amortizados suman Nt, los últimos vivos son 0, cada `m_k` > 0, |anualidad − `a`| < 1,5 × N con anualidad constante, y `gradeSheet` con la solución verdadera da todo `ok` sin diagnóstico.
  - Review Focus 3: con `m1` escrito «1.773,96» y «1.773,9640» sale `ok`, y los títulos verdaderos de cada año salen `ok`.
  - En examen ninguna casilla tiene pista.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/emprestitos-sheet.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** con `builder`, `forLevel` y `mk`, como `leasing/sheet.ts`. La pista de `m1` dice que se escribe con 2 decimales.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Empréstitos: hojas guiada y de examen"`

### Task 6: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/emprestitos/steps.ts`
- Test: `tests/unit/finan/emprestitos-steps.test.ts`

**Interfaces:**
- Consumes: Tasks 3, 4 y 5.
- Produces:
  - `buildAnnuityStep(c: BondCase, seed: number): Exercise` y `annuityStep(seed: number, s: GroupSettings): Exercise`: id `prestamos.emprestitos.anualidad`, título «Empréstito: la anualidad y los primeros títulos». Siempre con anualidad constante (el generador se llama con `{ ...s.bonds, system: 'constante' }`). Casillas `a`, `m1` y `y1.m`. Pide «Calcula la anualidad teórica, los títulos teóricos del primer año (con 2 decimales) y los títulos que se amortizan el primer año.».
  - `buildYearStep(c: BondCase, k: number, seed: number): Exercise` y `yearStep(seed: number, s: GroupSettings): Exercise`: id `prestamos.emprestitos.fila`, título «Empréstito: una fila del cuadro». Elige el año k de 1 a n − 1 con `createRng((seed ^ 0x68e31da4) >>> 0)`; el enunciado da además «Al empezar el año {k} quedan {vivos} títulos vivos, y en el sorteo de ese año se amortizan {m_k}.». Casillas `yk.cup`, `yk.am`, `yk.an`, `yk.vivos`, con los vivos anteriores y `m_k` fijos.

- [ ] **Step 1: Write the failing tests.**
  - Con E1, `buildAnnuityStep` resuelve 2.373.964,00, 1.773,96 (±0,006) y 1.774.
  - Con E1 y k = 2, `buildYearStep` resuelve 493.560,00, 1.880.000,00, 2.373.560,00 y 6.346, y el enunciado dice «quedan 8.226 títulos vivos» y «se amortizan 1.880».
  - Con 60 semillas, `yearStep` nunca elige el último año.
  - La misma semilla da el mismo enunciado (JSON) y la misma solución.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/emprestitos-steps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Con `present` y `s.bonds.presentation`, como `leasing/steps.ts`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Empréstitos: paso a paso"`

### Task 7: Catálogo, currículo y valores del centro

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`, `supabase/functions/_shared/finan/curriculum.ts`
- Create: `supabase/migrations/20270108000001_finan_emprestitos_defaults.sql`
- Create: `supabase/tests/database/36_finan_emprestitos_defaults.test.sql`
- Test: `tests/unit/finan/catalog.test.ts`, `tests/unit/finan/curriculum.test.ts`, `tests/unit/moduleDefaults.test.ts`

**Interfaces:**
- Consumes: Tasks 5 y 6.
- Produces: cuatro entradas después de las del leasing:

  | id | nivel | título | descripción |
  |---|---|---|---|
  | `prestamos.emprestitos.anualidad` | paso | Empréstito: la anualidad y los primeros títulos | La anualidad teórica y los títulos que se amortizan el primer año. |
  | `prestamos.emprestitos.fila` | paso | Empréstito: una fila del cuadro | Cupones, amortización, anualidad y títulos vivos de un año. |
  | `prestamos.emprestitos.cuadro.guiado` | guiado | Cuadro de un empréstito, guiado | La anualidad y el cuadro de un empréstito amortizado por sorteo, con pistas. |
  | `prestamos.emprestitos.cuadro` | examen | Cuadro de un empréstito | La anualidad y el cuadro de un empréstito amortizado por sorteo, como en el examen. |

  - Los dos últimos generan con `generateBond(seed, settings.bonds)` y `present(ex.statement, bondDocuments(c, seed), settings.bonds.presentation)`. En el catálogo los paso a paso se importan con nombres propios (`bondAnnuityStep`, `bondYearStep`).
  - Tema `'emprestitos'`, con el prefijo `['prestamos.emprestitos', 'emprestitos']` antes de `['prestamos', 'prestamos']`.
  - `CURRICULUM.emprestitos = { gf: [[3, ce('b')]] }`. Etiqueta «GF-RA3: b».

- [ ] **Step 1: Write the failing tests.**
  - El orden y los niveles del bloque de préstamos, con las cuatro después del leasing.
  - Las cuatro generan con 8 semillas; con «Documento», el cuadro lleva una ficha.
  - La tabla del currículo con la fila `emprestitos: [null, null, 'RA3: b']`; `topicOf('prestamos.emprestitos.cuadro')` es `'emprestitos'`.
  - La migración añade los cuatro ids, en el orden del catálogo, solo a GF, sin tocar `group_exercise_settings`; las pruebas de las migraciones anteriores excluyen estos ids.
  - pgTAP: GF abre `prestamos.emprestitos.cuadro`; OAGT y PIAC no; repetir la sentencia no duplica ids; un grupo nuevo de GF lo tiene abierto.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/finan/curriculum.test.ts tests/unit/moduleDefaults.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** La migración, copia de la del leasing con los cuatro ids.
- [ ] **Step 4: Run** el mismo comando, y `npx supabase db reset && npx supabase test db`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Empréstitos en el catálogo, con su tema y abiertos por defecto en GF"`

### Task 8: Prueba en el navegador y comprobación final

**Files:**
- Create: `tests/e2e/emprestitos.spec.ts`

- [ ] **Step 1: Write the e2e.** Un grupo nuevo de GF, con los ajustes cambiados por el profesor a `years: 10` y `system: 'constante'`. A 360 px, la alumna ve «Cuadro de un empréstito, guiado» en su Inicio, lo abre, rellena la solución y todo sale en verde, sin pasar de 360 px (Review Focus 5); luego resuelve «Empréstito: una fila del cuadro».
- [ ] **Step 2: Run**: `npx playwright test tests/e2e/emprestitos.spec.ts --trace off --reporter=line`. Expected: PASS.
- [ ] **Step 3: Comprobación completa.** `npx tsc -p tsconfig.app.json --noEmit`; `npm run lint` (0 errores); `npm run build`; `npm test -- --testTimeout=30000`; `npx supabase db reset && npx supabase test db`; `npm run test:integration`; `npm run e2e -- --trace off --reporter=line`. Expected: todo pasa.
- [ ] **Step 4: Commit**: `git commit -m "Empréstitos: prueba en el navegador"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Aplicar la migración en producción, primero con `--dry-run`.
- Desplegar las cuatro funciones antes de publicar la web.
- Publicar la web.
