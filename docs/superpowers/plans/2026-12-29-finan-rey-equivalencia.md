# Equivalencia financiera Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seis ejercicios nuevos de equivalencia financiera (capital común, vencimiento común y vencimiento medio), en descuento comercial simple y en compuesto, al final del bloque de capitalización.

**Architecture:** Un módulo nuevo `supabase/functions/_shared/finan/equivalencia/`, con modelo, generador, textos, hoja y paso a paso, igual que `depositos/`. Reutiliza la hoja de casillas, `builder`, `forLevel` y `mk` (de `caja/sheet.ts` y `loans/help.ts`), las fechas de `dates.ts` y la letra de cambio de las remesas, que pasa a tener la nota del banco opcional. Ajustes nuevos `equivalence` en `settings.ts` y su tarjeta en «Configuración de los ejercicios».

**Tech Stack:** TypeScript, React 19, Vitest, Supabase (Postgres, pgTAP, Edge Functions en Deno), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-29-finan-rey-equivalencia-design.md`

## Global Constraints

- **Textos:** en español correcto y con lenguaje inclusivo («el alumno o la alumna»). Ni referencias a libros ni ejemplos copiados de libros; los ejemplos de este plan son inventados.
- **Importes:** en céntimos (`Cents`). Cada descuento, efectivo y valor actual se redondea al céntimo antes de sumar.
- **Simple:** descuento comercial, año de 360 días, todo valorado en la fecha del acuerdo. Días y vencimientos redondeados al día más cercano.
- **Compuesta:** valorado en el momento 0. Años con dos decimales.
- **Tolerancias:** importes, la habitual (±1 céntimo); días, ±1 (`tolerance: 1`); fecha, exacta, pero con arrastre de los días; años, `tolerance: 0.01`.
- **Datos:**
  - de 2 a 4 capitales; importes de 500 € a 50.000 €, en múltiplos de 100 €;
  - simple: acuerdo en una fecha real; vencimientos entre 10 y 180 días después, distintos; tipo de descuento del 3 % al 12 %, de 0,25 en 0,25;
  - compuesta: vencimientos de 6 meses a 6 años, en años enteros o en múltiplos de 6 meses, distintos; tipo del 2 % al 8 %, de 0,25 en 0,25;
  - vencimiento común: el pago único es mayor que la suma de efectivos (o de valores actuales), en múltiplos de 100 €, y el plazo que sale queda entre 1 y 360 días (simple) o entre 0,5 y 10 años (compuesta);
  - capital común: el pago único vence entre 10 y 180 días (simple) o entre 1 y 8 años (compuesta).
- **La empresa siempre debe los pagos a un proveedor.** En la letra, el proveedor es el librador y la empresa la librada.
- **Documentos y enunciado:** nunca dan descuentos, efectivos, valores actuales ni el resultado (salvo el paso «el pago único», que da la suma o, en el vencimiento medio simple, la tabla de nominales y días).
- **Fallos:** cada id de fallo tiene un solo mensaje en todo el ejercicio.
- **Lo que ya existe no cambia:** los demás ejercicios dan lo mismo con la misma semilla, y los grupos que ya existen no cambian.
- **Igual en cualquier motor:** nada de `sort` con comparación al azar; toda la aleatoriedad sale de `createRng(seed)`.
- **Commits:** terminan con:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `equivalencia`. No se fusiona, no se aplican migraciones en producción y no se despliega sin permiso de la responsable.

## Review Focus

1. **Arrastre:** si el alumno o la alumna pone mal un efectivo, la suma y el pago único calculados con sus números salen `carried`, no `wrong`. Prueba en la Task 5.
2. **Redondeo de los días:** en S1, el vencimiento común da 139,86; 140 está bien, y 139 y 141 también (±1). La fecha se corrige con los días que puso. Prueba en la Task 5.
3. **Cambio de año:** con el acuerdo en diciembre y vencimientos en enero o febrero, los días y la fecha se calculan bien y la fecha se lee como día/mes. Prueba en la Task 3.
4. **Ajustes viejos:** unos ajustes guardados sin `equivalence` se leen con los valores por defecto, y en un examen ya creado la presentación es «Enunciado». Prueba en la Task 2.
5. **Móvil:** con 4 letras, la página no pasa de 360 px. Prueba en la Task 8.

## Ejemplos resueltos (inventados)

**S1, simple.** Acuerdo el 1/3/2027, descuento del 6 %. Letras de 2.400 € (31/3, 30 días), 3.100 € (30/4, 60 días) y 1.500 € (30/5, 90 días).

| Letra | Nominal | Días | Descuento | Efectivo | Nominal × días |
|---|---|---|---|---|---|
| 1 | 2.400,00 | 30 | 12,00 | 2.388,00 | 72.000 |
| 2 | 3.100,00 | 60 | 31,00 | 3.069,00 | 186.000 |
| 3 | 1.500,00 | 90 | 22,50 | 1.477,50 | 135.000 |
| Suma | 7.000,00 | | | 6.934,50 | 393.000 |

- Capital común a 75 días (15/5): 7.022,28 €.
- Vencimiento común con 7.100 €: 139,86 → 140 días, el 19/7.
- Vencimiento medio (7.000 €): 393.000 / 7.000 = 56,14 → 56 días, el 26/4.

**K1, compuesta.** Tipo del 5 %. Deudas de 10.000 € a 1 año, 15.000 € a 3 años y 20.000 € a 5 años.

| Deuda | Nominal | Años | Valor actual |
|---|---|---|---|
| 1 | 10.000,00 | 1 | 9.523,81 |
| 2 | 15.000,00 | 3 | 12.957,56 |
| 3 | 20.000,00 | 5 | 15.670,52 |
| Suma | 45.000,00 | | 38.151,89 |

- Capital común a 4 años: 46.373,86 €.
- Vencimiento común con 46.000 €: 3,83 años.
- Vencimiento medio (45.000 €): 3,38 años.

---

### Task 1: Modelo

**Files:**
- Create: `supabase/functions/_shared/finan/equivalencia/model.ts`
- Create: `tests/unit/finan/exampleEquivalencia.ts`, con S1 (los tres casos) y K1 (los tres casos)
- Test: `tests/unit/finan/equivalencia-model.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type EqLaw = 'simple' | 'compuesta'
  type EqCase = 'capital' | 'comun' | 'medio'
  type Debt = { amount: Cents; due: IsoDate | null; years: number | null }   // simple: due; compuesta: years
  type Equivalence = {
    company: string; supplier: string; law: EqLaw; kind: EqCase;
    agreement: IsoDate | null;          // simple: fecha del acuerdo; compuesta: null
    ratePct: number;                    // tipo de descuento (simple) o de interés (compuesta), en %
    debts: Debt[];
    single: { amount: Cents | null; due: IsoDate | null; years: number | null };   // lo que da el enunciado del pago único
  }
  type EqResult = {
    days: number[];                     // simple: días de cada uno desde el acuerdo; compuesta: []
    discounts: Cents[];                 // simple; compuesta: []
    values: Cents[];                    // efectivos (simple) o valores actuales (compuesta)
    sumValues: Cents; sumNominal: Cents;
    products: number[]; sumProducts: number;   // simple medio: nominal en euros × días
    amount: Cents;                      // el pago único
    exactDays: number | null; dueDays: number | null; due: IsoDate | null;   // simple
    years: number | null;               // compuesta, sin redondear
  }
  ```
  - `equivalenceResult(e: Equivalence): EqResult`
  - `simpleDays(agreement: IsoDate, due: IsoDate): number` (= `daysBetween`)
  - `compoundValue(amount: Cents, ratePct: number, years: number): Cents`
  - `compoundYears(amount: Cents, value: Cents, ratePct: number): number` = `ln(C / V) / ln(1 + i)`

- [ ] **Step 1: Write the failing tests.**
  - S1 capital común (pago único a 75 días, el 15/5): `days` `[30, 60, 90]`, `discounts` `[1200, 3100, 2250]`, `values` `[238800, 306900, 147750]`, `sumValues` 693450, `amount` 702228.
  - S1 común (7.100 €): `exactDays` ≈ 139,86 (a 0,01), `dueDays` 140, `due` `'2027-07-19'`.
  - S1 medio: `amount` 700000, `products` `[72000, 186000, 135000]`, `sumProducts` 393000, `dueDays` 56, `due` `'2027-04-26'`.
  - K1: `values` `[952381, 1295756, 1567052]`, `sumValues` 3815189; capital común a 4 años 4637386; común con 46.000 € `years` 3,83 a 0,005; medio `amount` 4500000, `years` 3,38 a 0,005.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/equivalencia-model.test.ts`. Expected: FAIL, porque el módulo no existe.
- [ ] **Step 3: Implement** `model.ts` con las fórmulas del diseño. El capital común simple, `roundCents(E / (1 − d · n / 360))`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Equivalencia: modelo"`

### Task 2: Ajustes

**Files:**
- Modify: `supabase/functions/_shared/finan/settings.ts`
- Modify: `src/finan/SettingsEditor.tsx`
- Test: `tests/unit/finan/settings.test.ts`, `tests/unit/SettingsEditor.test.tsx`

**Interfaces:**
- Consumes: `EqLaw`, `EqCase` (Task 1).
- Produces: `type EquivalenceSettings = { laws: EqLaw[]; cases: EqCase[]; presentation: Presentation }`; `GroupSettings.equivalence`; por defecto `{ laws: ['simple', 'compuesta'], cases: ['capital', 'comun', 'medio'], presentation: 'ambos' }`.

- [ ] **Step 1: Write the failing tests.**
  - `parseSettings({})` da los valores por defecto de `equivalence`. Con `{ equivalence: { laws: [], cases: ['x'] } }` vuelve a los de por defecto (lista vacía o valores desconocidos).
  - `sameGeneration` no distingue por `equivalence.presentation`.
  - Un examen ya creado se genera con la presentación «Enunciado» (como los demás temas: en la misma prueba que ya lo comprueba para los otros, añadir `equivalence`).
  - En el editor, con `part="configuracion"`: hay una tarjeta «Opciones de la equivalencia» justo después de «Opciones de los depósitos», con las casillas «Descuento comercial simple», «Descuento compuesto», «Capital común», «Vencimiento común» y «Vencimiento medio» y el grupo «Cómo se presenta».
  - Desmarcar la última ley o el último caso deja la lista como estaba y avisa «Marca al menos una opción».
  - La tarjeta dice: «Los ejercicios guiados y de examen llevan su ley en el nombre: se abren y se cierran en Temas.»
  - La ayuda de «Documento» dice: «Con «Documento», en simple, cada pago llega como una letra de cambio.»
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/settings.test.ts tests/unit/SettingsEditor.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement**, con el mismo patrón que `deposits` y la función `toggle` de las rentas.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Equivalencia: ajustes"`

### Task 3: Generador

**Files:**
- Create: `supabase/functions/_shared/finan/equivalencia/scenario.ts`
- Test: `tests/unit/finan/equivalencia-scenario.test.ts`

**Interfaces:**
- Consumes: Task 1 y `EquivalenceSettings` (Task 2).
- Produces: `generateEquivalence(seed: number, s: EquivalenceSettings, opts?: { law?: EqLaw; kinds?: EqCase[] }): Equivalence`. Sin `law`, la ley sale de la semilla entre `s.laws`; el caso, entre `opts.kinds ?? s.cases`.

- [ ] **Step 1: Write the failing tests.**
  - Con 2.000 semillas y cada ley: cumple todos los rangos de «Datos» de las Global Constraints; vencimientos distintos; nominales en múltiplos de 10000 céntimos; el caso está en `s.cases`.
  - Con `law: 'compuesta'` siempre sale compuesta; con `s.laws = ['simple']` y sin `law`, siempre simple.
  - Hay semillas con el acuerdo en diciembre y algún vencimiento en el año siguiente; en ellas, los días de `equivalenceResult` coinciden con `daysBetween` y `due` es una fecha real del año siguiente.
  - La misma semilla da lo mismo dos veces, y lo mismo con `Array.prototype.sort` cambiado por otra ordenación (como en la prueba de los depósitos).
  - Salen los tres casos y de 2 a 4 pagos, cada cosa en al menos el 15 % de 600 semillas.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/equivalencia-scenario.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Empresas de `COMPANIES` (budget/scenario.ts), proveedores de `DRAWEES` (documents/letra.ts), distintos de la empresa. El acuerdo, en 2027, con cualquier mes. Repetir con la misma semilla (más intentos) hasta cumplir los rangos del vencimiento común.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Equivalencia: generador"`

### Task 4: Enunciado y letras

**Files:**
- Create: `supabase/functions/_shared/finan/equivalencia/text.ts`
- Create: `supabase/functions/_shared/finan/documents/equivalencia.ts`
- Modify: `supabase/functions/_shared/finan/exercise.ts` (la `note` de la letra pasa a opcional)
- Modify: `src/finan/documents/Letra.tsx` (sin `note`, no hay nota)
- Test: `tests/unit/finan/equivalencia-text.test.ts`, `tests/unit/documents.test.tsx`

**Interfaces:**
- Produces:
  - `equivalenceStatement(e: Equivalence, seed: number, given?: { sum: Cents } | { products: true }): StatementBlock[]`
  - `equivalenceDocuments(e: Equivalence, seed: number): DocumentPart | null` (null en compuesta)

- [ ] **Step 1: Write the failing tests.**
  - Simple: una tabla de datos «Pagos que se sustituyen» (columnas Nominal y Vencimiento, una fila por pago, «Letra 1», «Letra 2»…); el texto da la fecha del acuerdo (1/3/2027) y el tipo («6,00 %»).
  - Compuesta: la misma tabla con «Deuda 1»… y la columna «Vence dentro de» («1 año», «3 años», «18 meses»).
  - Según el caso, el texto da el vencimiento del pago único (capital común), su importe (común) o dice que su importe es la suma de los nominales (medio).
  - La última frase pide lo del caso: «Calcula el importe del pago único.», «Calcula cuándo vence el pago único.»
  - Ni el enunciado ni las letras contienen descuentos, efectivos, valores actuales ni el resultado (comprobado con los números de S1 y K1).
  - Con `given: { sum }`, una tabla que no es de datos, «Suma de efectivos» o «Suma de valores actuales»; con `given: { products: true }`, la tabla de los días de cada letra.
  - `equivalenceDocuments` de S1: 3 letras con librador el proveedor, librada la empresa, el importe y el vencimiento de cada una, y sin nota del banco. En compuesta, `null`.
  - La letra sin `note` se dibuja sin «Nota de negociación»; las de las remesas siguen igual.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/equivalencia-text.test.ts tests/unit/documents.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** La tabla de pagos lleva `data: true`, para que «Documento» la sustituya por las letras; la fecha del acuerdo y el tipo van en el texto, que no es dato.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Equivalencia: enunciado y letras"`

### Task 5: Hojas guiada y de examen

**Files:**
- Create: `supabase/functions/_shared/finan/equivalencia/sheet.ts`
- Test: `tests/unit/finan/equivalencia-sheet.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 3 y 4; `builder`, `forLevel` (caja/sheet.ts), `mk` (loans/help.ts).
- Produces:
  - `EQUIVALENCIA_VERSION = 1`
  - `buildEquivalenceExercise(e: Equivalence, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`
  - Para la Task 6: `addValues(add, e)`, `addSingle(add, e, given: { sum: Cents } | null)`, `valuesTable(e)`, `singleTable(e)`.
  - Casillas:
    - simple, capital y común: `n.i` (integer, `tolerance: 1`), `d.i`, `e.i` (amount), `e` (suma);
    - simple, medio: `n.i`, `p.i` (amount: nominal × días en euros, sin decimales), `sc` (suma de nominales), `sp`;
    - compuesta: `v.i`, `v`; en el medio, también `sc`;
    - el pago único: `c` (amount) en el capital común; `n` (integer, `tolerance: 1`) y `f` (date) en simple, común y medio; `t` (kind `rate`, `tolerance: 0.01`) en compuesta, común y medio.
  - Títulos: «Equivalencia en simple, guiada», «Equivalencia en simple», «Equivalencia en compuesta, guiada», «Equivalencia en compuesta».

- [ ] **Step 1: Write the failing tests.**
  - Las soluciones de S1 (los tres casos) y K1 (los tres casos) son las de las tablas.
  - En S1 común, `n` = '139', '140' y '141' salen `ok`; '138' sale `wrong`. Con `n` = '141', `f` = '20/07' sale `ok` o `carried`.
  - Con `e.0` = '2.380,00' en S1 capital, `e` y `c` calculados con ese número salen `carried`, no `wrong`.
  - Fallos (el id que da `diagnose`):
    - S1 capital, `c` = '7.000,00' → `suma-nominales`;
    - S1, `d.0` = '11,84' (365 días) → `base-365`;
    - S1, `n.1` = '30' (desde el vencimiento anterior) → `dias-desde-otro`;
    - S1, `e.0` = '12,00' → `descuento-como-efectivo`;
    - S1 medio, `n` = '60' (media de 30, 60 y 90) → `media-sin-ponderar`;
    - K1, `v.0` = '9.500,00' (simple: 10.000 × (1 − 0,05)) → `compuesta-con-simple`;
    - K1 común, `t` = '4,11' ((46.000 / 38.151,89 − 1) / 0,05) → `sin-logaritmos`;
    - S1 común, `f` con 140 días contados desde la primera letra → `fecha-desde-otra`.
  - En el examen no hay `hint` ni `show`.
  - 300 semillas de cada ley: la solución sale toda `ok` y cada id de fallo tiene un solo mensaje.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/equivalencia-sheet.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Cada fallo devuelve NaN si su valor coincide con la respuesta buena. «Ver cómo se calcula» enseña la fórmula con los números del alumno o la alumna.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Equivalencia: hojas guiada y de examen"`

### Task 6: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/equivalencia/steps.ts`
- Test: `tests/unit/finan/equivalencia-steps.test.ts`

**Interfaces:**
- Consumes: Tasks 3–5; `present` y `docRng` (documents/present.ts).
- Produces:
  - `buildValuesStep(e, seed)` y `valuesStep(seed, s: GroupSettings)`: id `capitalizacion.equivalencia.actual`, título «Equivalencia: valor actual de varios pagos». Solo las filas y la suma; nunca sale el vencimiento medio en simple (`kinds` sin `medio` si la ley es simple; si `s.cases` es solo `['medio']`, usa `capital`).
  - `buildSingleStep(e, seed)` y `singleStep(seed, s)`: id `capitalizacion.equivalencia.unico`, título «Equivalencia: el pago único». Da la suma, o la tabla de días en el medio simple, y pide el pago único (en el medio simple, también `sc` y `sp`).
  - Los dos, nivel `paso`, con la ley de `s.equivalence.laws` y la presentación de `s.equivalence.presentation`.

- [ ] **Step 1: Write the failing tests.**
  - Paso del valor actual con S1: las casillas son `n.i`, `d.i`, `e.i` y `e`, y nada del pago único.
  - Paso del pago único con S1 capital: el enunciado contiene «6.934,50» y la única casilla es `c`.
  - Paso del pago único con S1 medio: el enunciado da los días; las casillas son `p.i`, `sc`, `sp`, `n` y `f`.
  - Con `cases: ['medio']` y `laws: ['simple']`, `valuesStep` sale con el capital común.
  - Deterministas con 30 semillas.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/equivalencia-steps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Equivalencia: paso a paso"`

### Task 7: Catálogo, currículo y valores del centro

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`, `supabase/functions/_shared/finan/curriculum.ts`
- Create: `supabase/migrations/20270105000001_finan_equivalencia_defaults.sql`
- Create: `supabase/tests/database/33_finan_equivalencia_defaults.test.sql`
- Test: `tests/unit/finan/catalog.test.ts`, `tests/unit/finan/curriculum.test.ts`, `tests/unit/moduleDefaults.test.ts`

**Interfaces:**
- Consumes: Tasks 5 y 6.
- Produces: seis entradas al final del bloque de capitalización, después de los depósitos:

  | id | nivel | título | descripción |
  |---|---|---|---|
  | `capitalizacion.equivalencia.actual` | paso | Equivalencia: valor actual de varios pagos | Lo que valen hoy varios pagos aplazados, y su suma. |
  | `capitalizacion.equivalencia.unico` | paso | Equivalencia: el pago único | Con lo que valen hoy los pagos, el importe o el vencimiento del pago único. |
  | `capitalizacion.equivalencia.simple.guiado` | guiado | Equivalencia en simple, guiada | Sustituir varias letras por una, en descuento comercial simple, con pistas. |
  | `capitalizacion.equivalencia.compuesta.guiado` | guiado | Equivalencia en compuesta, guiada | Sustituir varias deudas por una, en compuesta, con pistas. |
  | `capitalizacion.equivalencia.simple` | examen | Equivalencia en simple | Capital común, vencimiento común o medio en simple, como en el examen. |
  | `capitalizacion.equivalencia.compuesta` | examen | Equivalencia en compuesta | Capital común, vencimiento común o medio en compuesta, como en el examen. |

  - Tema `'equivalencia'`, con el prefijo `['capitalizacion.equivalencia', 'equivalencia']` antes de `['capitalizacion', 'capitalizacion']`.
  - `CURRICULUM.equivalencia = { oagt: [[3, ['c']]], piac: [[5, ['d', 'e']]], gf: [[3, ['b']]] }`. Etiquetas: «OAGT-RA3: c», «PIAC-RA5: d, e», «GF-RA3: b».

- [ ] **Step 1: Write the failing tests.**
  - El orden y los niveles del bloque de capitalización, con las seis al final.
  - Los seis generan con 8 semillas; los guiados y de examen de simple son siempre simple y los de compuesta siempre compuesta, aunque `laws` sea solo la otra.
  - Con «Documento», el de simple lleva de 2 a 4 letras; el de compuesta, ninguna.
  - La tabla del currículo con la fila `equivalencia`; `topicOf('capitalizacion.equivalencia.simple')` es `'equivalencia'`.
  - La migración añade los seis ids, en el orden del catálogo, a los tres módulos, sin tocar `group_exercise_settings`.
  - Las pruebas de las migraciones anteriores excluyen estos seis ids (como `old` ya excluye los depósitos). La del currículo de ayer (`20270104000001`) compara con el catálogo sin `capitalizacion.equivalencia*`.
  - pgTAP: los tres módulos abren `capitalizacion.equivalencia.simple`; repetir la sentencia no duplica ids; un grupo nuevo de PIAC lo tiene abierto.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/finan/curriculum.test.ts tests/unit/moduleDefaults.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** La migración, copia de la de los depósitos con `where m.module in ('oagt', 'piac', 'gf')`.
- [ ] **Step 4: Run** el mismo comando, y `npx supabase db reset && npx supabase test db`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Equivalencia en el catálogo, con su tema y abierta por defecto en los tres módulos"`

### Task 8: Prueba en el navegador y comprobación final

**Files:**
- Create: `tests/e2e/equivalencia.spec.ts`

- [ ] **Step 1: Write the e2e.** Un grupo nuevo de PIAC. La alumna ve «Equivalencia en simple, guiada» en su Inicio. A 360 px:
  - abre una semilla con 4 letras y el vencimiento común, rellena la solución y todo sale en verde; la página no pasa de 360 px;
  - lo mismo con «Equivalencia en compuesta, guiada» y una semilla del vencimiento medio.
- [ ] **Step 2: Run**: `npx playwright test tests/e2e/equivalencia.spec.ts --trace off --reporter=line`. Expected: PASS.
- [ ] **Step 3: Comprobación completa.** `npx tsc -p tsconfig.app.json --noEmit`; `npm run lint` (0 errores); `npm run build`; `npm test -- --testTimeout=30000`; `npx supabase db reset && npx supabase test db`; `npm run test:integration`; `npm run e2e -- --trace off --reporter=line`. Expected: todo pasa.
- [ ] **Step 4: Commit**: `git commit -m "Equivalencia: prueba en el navegador"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Aplicar la migración en producción, primero con `--dry-run`.
- Desplegar las cuatro funciones antes de publicar la web.
- Publicar la web.
