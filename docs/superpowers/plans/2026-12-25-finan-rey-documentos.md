# Enunciados como documentos reales · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que los ejercicios de cuentas, descuento simple, préstamos y presupuesto (nóminas) puedan presentarse como un extracto, una letra con su nota de negociación, una oferta del banco o un resumen de nóminas, a elección del profesorado.

**Architecture:**
- Los constructores de hojas no cambian. Sus enunciados marcan con `data: true` los bloques cuyos datos pasa a dar el documento.
- Cada tipo de documento tiene un constructor puro (escenario + semilla → `DocumentPart`) que saca los datos de más de un generador aparte (`docRng`).
- La función `present` combina el enunciado y el documento según el ajuste `presentation` del bloque. La pantalla dibuja cada tipo con su propio componente.

**Tech Stack:** TypeScript, React 19, Vitest, Testing Library y Playwright. Motor compartido en `supabase/functions/_shared/finan` (alias `@shared`).

**Spec:** `docs/superpowers/specs/2026-12-25-finan-rey-documentos-design.md`

## Global Constraints

- **La hoja no cambia:** ni la corrección, ni la nota, ni la XP, ni el arrastre. No se sube ningún `*_VERSION`.
- **El generador del ejercicio no hace ninguna tirada nueva.** Los datos de más salen solo de `docRng(seed)`.
- **Ningún documento contiene un valor calculado**, es decir, el valor de una casilla con `deps` no vacías, formateado con `formatAmount` o `formatRate`. Se excluyen los enteros menores de 100.
- **Todo inventado:** bancos, empresas y personas. No hay logotipos ni timbre del Estado, y cada documento lleva el texto «Documento de práctica».
- **Ajustes:** `presentation` vale `'texto' | 'documento' | 'ambos'`.
  - Por defecto, `'ambos'` en el grupo.
  - Al crear un examen o una tarea, `'documento'` por defecto.
  - En los ajustes de un examen ya guardado que no tienen el campo, `'texto'`.
- **Todo en español**, con lenguaje inclusivo (alumnado, profesorado). Nada copiado de libros de texto.
- **Pie de cada commit:**
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```

## Review Focus

1. **Ajustes de examen ya guardados sin `presentation`:** el examen debe seguir saliendo como enunciado. Lo prueba la Tarea 8.
2. **Letra con la incógnita en el nominal o en el tiempo:** debe salir como enunciado aunque el ajuste diga «documento». Lo prueba la Tarea 4.
3. **Importe en letras en los casos límite:** 1 €, 21 €, 100 €, 101 €, 1.000 €, 21.000 €, 1.000.000 € y 0,01 €. Lo prueba la Tarea 2.
4. **Nóminas:** el reparto de la plantilla debe sumar exactamente el bruto, con cualquier semilla. Lo prueba la Tarea 6, con 200 semillas.
5. **Pantalla estrecha (360 px):** el documento no puede desbordar la página. Las tablas van dentro de `.sheet-wrap` y lo comprueba la Tarea 9.

---

## Estructura de archivos

| Archivo | Responsabilidad |
|---|---|
| `supabase/functions/_shared/finan/exercise.ts` | `StatementBlock` con `data?: true` y el nuevo `{ kind: 'document'; doc }`; tipos `FinanDocument` y `DocParty` |
| `supabase/functions/_shared/finan/settings.ts` | `Presentation`, campo `presentation` en `budget`, `accounts`, `capital` y `loans`; opción de `parseSettings` |
| `supabase/functions/_shared/finan/documents/present.ts` | `present`, `docRng` y `DocumentPart` |
| `supabase/functions/_shared/finan/documents/extras.ts` | IBAN, NIF, domicilios, nombres, categorías, número de letra e importe en letras |
| `supabase/functions/_shared/finan/documents/extracto.ts` | `extractoDocument` |
| `supabase/functions/_shared/finan/documents/letra.ts` | `letraDocument` |
| `supabase/functions/_shared/finan/documents/oferta.ts` | `ofertaDocument` y `ofertasDocument` |
| `supabase/functions/_shared/finan/documents/nominas.ts` | `nominasDocument` |
| `src/finan/documents/*.tsx` | `DocumentView` y un componente por tipo |
| `src/index.css` | estilos `.doc*` |

---

### Tarea 1: Modelo, ajustes y `present`

**Files:**
- Modify: `supabase/functions/_shared/finan/exercise.ts`, `supabase/functions/_shared/finan/settings.ts`
- Create: `supabase/functions/_shared/finan/documents/present.ts`
- Test: `tests/unit/finan/documents-present.test.ts`, `tests/unit/finan/settings.test.ts` (añadir)

**Interfaces:**
- Produces:
  ```ts
  // exercise.ts
  export type DocParty = { name: string; nif: string; address: string };
  export type FinanDocument =
    | { type: 'extracto'; bank: string; branch: string; holder: DocParty; iban: string; account: string; period: string;
        limit?: string; opening: { date: string; amount: string; side: 'Cargo' | 'Abono' };
        rows: { date: string; concept: string; valueDate?: string; debit?: string; credit?: string }[]; conditions: string[] }
    | { type: 'letra'; number: string; place: string; issueDate: string; amount: string; amountWords: string; dueDate: string;
        drawer: DocParty; drawee: DocParty; domicile: string;
        note: { bank: string; date: string; rate: string; basis: string; reference: string } }
    | { type: 'oferta'; bank: string; reference: string; client: DocParty; purpose: string; fields: { label: string; value: string }[] }
    | { type: 'nominas'; company: DocParty; month: string; staff: { name: string; category: string; gross: string }[];
        total: string; rates: { label: string; value: string }[] };
  export type StatementBlock =
    | { kind: 'text'; text: string; data?: true }
    | { kind: 'table'; ...lo de ahora...; data?: true }
    | { kind: 'document'; doc: FinanDocument };

  // settings.ts
  export type Presentation = 'texto' | 'documento' | 'ambos';
  export const PRESENTATIONS: readonly Presentation[];
  // BudgetSettings, AccountsSettings, CapitalSettings y LoansSettings ganan presentation: Presentation
  export function parseSettings(raw: unknown, knownIds?: readonly string[], opts?: { presentation?: Presentation }): GroupSettings;

  // documents/present.ts
  export type DocumentPart = { lead: string; docs: FinanDocument[] };
  export function docRng(seed: number): Rng; // createRng((seed ^ 0x9e3779b9) >>> 0)
  export function present(statement: StatementBlock[], part: DocumentPart | null, mode: Presentation): StatementBlock[];
  ```

**Reglas de `present`:**
- `part === null` o `mode === 'texto'`: devuelve `statement` tal cual.
- `'ambos'`: inserta los documentos (`{ kind: 'document', doc }`, en orden) justo después del último bloque con `data`, o al final si no hay ninguno.
- `'documento'`: quita los bloques con `data`. Donde estaba el primero, pone `{ kind: 'text', text: part.lead }` y después los documentos. Si `part.lead` es `''`, no pone el párrafo.

- [ ] **Step 1: Escribir las pruebas que fallan**
  - `documents-present.test.ts`, con `S = [t('A'), t('B', data), t('C', data), t('D')]`:
    - `present(S, null, 'documento')` es `S`;
    - `present(S, P, 'texto')` es `S`;
    - `present(S, P, 'ambos')` es `[A, B, C, doc1, doc2, D]`;
    - `present(S, P, 'documento')` es `[A, lead, doc1, doc2, D]`;
    - con `lead: ''`, es `[A, doc1, doc2, D]`;
    - sin bloques `data`, en `'ambos'` los documentos van al final;
    - `docRng(7).next()` no es igual a `createRng(7).next()`, y `docRng(7)` se repite igual dos veces.
  - `settings.test.ts`:
    - `parseSettings({}).accounts.presentation` es `'ambos'`;
    - `parseSettings({}, undefined, { presentation: 'texto' }).loans.presentation` es `'texto'`;
    - `parseSettings({ capital: { presentation: 'documento' } }).capital.presentation` es `'documento'`;
    - un valor desconocido usa el valor por defecto;
    - `DEFAULT_SETTINGS.budget.presentation` es `'ambos'`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/finan/documents-present.test.ts tests/unit/finan/settings.test.ts`. Expected: FAIL (módulo inexistente o campo `undefined`).
- [ ] **Step 3: Implementar**
  - Los tipos, `present` y `docRng`.
  - En `parseSettings`, `oneOf(x.presentation, PRESENTATIONS, opts?.presentation ?? 'ambos')`, en los cuatro bloques.
  - Revisar que `publicExercise` y `sameSettings` (`settings.ts:229`) siguen funcionando: el campo nuevo forma parte de los ajustes.
- [ ] **Step 4:** Run `npx vitest run tests/unit/finan/ && npx tsc -p tsconfig.app.json --noEmit`. Expected: PASS y tsc sin errores.
- [ ] **Step 5:** Commit «Documentos: modelo, ajuste de presentación y present».

### Tarea 2: Datos de más

**Files:**
- Create: `supabase/functions/_shared/finan/documents/extras.ts`
- Test: `tests/unit/finan/documents-extras.test.ts`

**Interfaces:**
- Consumes: `Rng` (`rng.ts`) y `Cents` (`money.ts`).
- Produces:
  ```ts
  export function fakeIban(rng: Rng): string;           // 'ES' + 2 dígitos de control + entidad '0000' + oficina + DC + cuenta, en grupos de 4
  export function companyNif(rng: Rng): string;          // 'B' + 7 dígitos + dígito de control de CIF
  export function personNif(rng: Rng): string;           // 8 dígitos + letra (módulo 23)
  export function fakeAddress(rng: Rng): string;         // 'C/ <calle> <n.º>, <CP> <localidad>', con listas propias inventadas
  export function personName(rng: Rng): string;          // nombre y dos apellidos, de listas propias
  export function letterNumber(rng: Rng): string;        // p. ej. 'OA 1234567'
  export function amountInWords(c: Cents): string;       // importe en letras, con «euros» y «céntimos»
  export const CATEGORIES: readonly string[];            // 'Oficial administrativo/a', 'Auxiliar administrativo/a', 'Técnico/a de ventas', ...
  ```

- [ ] **Step 1: Escribir las pruebas que fallan**
  - **IBAN:** para 50 semillas, empieza por `ES` y lleva `0000` en la entidad. Al quitar los espacios, pasar las 4 primeras posiciones al final y cambiar las letras por números (A=10…), el resultado módulo 97 es 1.
  - **NIF de persona:** `personNif` cumple que la letra es `'TRWAGMYFPDXBNJZSQVHLCKE'[n % 23]`.
  - **NIF de empresa:** `companyNif` cumple `/^B\d{8}$/`.
  - **Repetible:** la misma semilla da la misma salida en todas las funciones.
  - **`amountInWords`:**
    - 100 → `'un euro'`;
    - 2100 → `'veintiún euros'`;
    - 10000 → `'cien euros'`;
    - 10100 → `'ciento un euros'`;
    - 100000 → `'mil euros'`;
    - 2100000 → `'veintiún mil euros'`;
    - 250050 → `'dos mil quinientos euros con cincuenta céntimos'`;
    - 100000000 → `'un millón de euros'`;
    - 1 → `'cero euros con un céntimo'`;
    - 1234567 → `'doce mil trescientos cuarenta y cinco euros con sesenta y siete céntimos'`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/finan/documents-extras.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implementar**
  - El dígito de control nacional del IBAN sigue el algoritmo español (pesos 1, 2, 4, 8, 5, 10, 9, 7, 3, 6).
  - El dígito de control de CIF es el numérico.
  - En `amountInWords`, «un/veintiún» delante de «euros», «mil» y «millón»; «cien» solo y «ciento» seguido de algo; «millón» y «millones», seguidos de «de euros» si no hay nada más.
- [ ] **Step 4:** Run lo del Step 2. Expected: PASS.
- [ ] **Step 5:** Commit «Documentos: datos de más e importe en letras».

### Tarea 3: Extracto bancario (cuentas)

**Files:**
- Create: `supabase/functions/_shared/finan/documents/extracto.ts`
- Modify: `supabase/functions/_shared/finan/accounts/text.ts` (marcas `data`), `supabase/functions/_shared/finan/catalog.ts` (`account(...)`)
- Test: `tests/unit/finan/documents-extracto.test.ts`, más un ayudante compartido `tests/unit/finan/documentChecks.ts`

**Interfaces:**
- Consumes: `docRng`, `present`, `DocumentPart` (Tarea 1) y los datos de más (Tarea 2).
- Produces:
  - `export function extractoDocument(a: Account, seed: number): DocumentPart`;
  - en el ayudante de pruebas, `computedValues(ex: Exercise): string[]` (los valores formateados de las casillas con `deps` no vacías, sin los enteros < 100) y `docText(doc: FinanDocument): string` (todas las cadenas, unidas con espacios). Lo usan las Tareas 3 a 6.

**Contenido:**
- **Cabecera:** `bank` = `a.bank`. `branch`, `holder.nif`, `holder.address` e `iban` salen de `docRng`; `holder.name` = `a.company`. `account` = «Cuenta corriente» o «Cuenta de crédito». `period` = «del 01/MM/AAAA al <fecha de liquidación>».
- **Cuenta de crédito:** `limit` = `formatAmount(a.credit.limit)` + « €».
- **`opening`:** fecha `01/MM/AAAA`, `formatAmount(|a.opening|)` y `'Abono'` si el saldo es acreedor. En crédito, siempre `'Cargo'`.
- **`rows`:** una por movimiento, en el orden del enunciado: fecha, concepto, `valueDate` solo si `a.valueDates === 'dada'`, e importe en `debit` (D) o `credit` (H).
  - Concepto: el mismo que en el enunciado; con fecha valor «deducida», el de `deducedConcept`.
- **`conditions`:** el texto de `conditions(a)`, el de `basisText(a)` y el de `liquidationText(a)`, exportando esas funciones.
- **`lead`:** «`<empresa>` recibe el extracto de `<la cuenta…>` de `<periodo>`. Liquídala por el método hamburgués.»
- **Marcas `data` en `accountStatement`:** las condiciones, el saldo anterior, la tabla de movimientos y la liquidación. No se marcan el primer párrafo ni las normas de valoración.
- **En el catálogo:** `account(...)` aplica `present(ex.statement, extractoDocument(a, seed), settings.accounts.presentation)` a los cuatro ejercicios guiados y de examen.
- **Pasos a paso:** «liquidación» y «liquidación de crédito» no llevan documento, porque dan sumas de números y no movimientos. Es un ajuste del diseño, y se cuenta en el mensaje final.

- [ ] **Step 1: Escribir las pruebas que fallan** (semillas 1–20, cuenta corriente y de crédito, con fecha valor dada y deducida):
  - ningún `computedValues(ex)` aparece en `docText(doc)`;
  - `solveSheet(ex.sheet)` es el mismo con `presentation` `'texto'` y `'documento'`;
  - en `'documento'`, `ex.statement` contiene un bloque `document` de tipo `'extracto'` y ninguno con `data`;
  - con fecha valor dada, las filas tienen `valueDate`, y con deducida, no;
  - hay tantas filas como `a.movements`;
  - la cuenta de crédito tiene `limit`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/finan/documents-extracto.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Run `npx vitest run tests/unit/finan/`. Expected: PASS, incluidas `catalog-help.test.ts` y las de cuentas, sin cambios.
- [ ] **Step 5:** Commit «Documentos: extracto bancario en las cuentas».

### Tarea 4: Letra de cambio y nota de negociación (descuento simple)

**Files:**
- Create: `supabase/functions/_shared/finan/documents/letra.ts`
- Modify: `supabase/functions/_shared/finan/capital/text.ts` (marca `data` en el primer bloque de `operationStatement` cuando es descuento), `supabase/functions/_shared/finan/catalog.ts` (`capitalEntries`)
- Test: `tests/unit/finan/documents-letra.test.ts`

**Interfaces:**
- Produces: `export function letraDocument(o: Operation, seed: number): DocumentPart | null`.
  - Devuelve `null` salvo que `o.law` sea `'comercial'` o `'racional'`, `o.unknown` sea `'descuento'` o `'efectivo'` y `o.time.unit === 'fechas'`.

**Contenido:**
- **`amount`:** `formatAmount(o.capital)` + « €», y `amountWords` = `amountInWords(o.capital)`.
- **`dueDate`:** `formatDate(o.time.to)`. `issueDate` es entre 30 y 90 días antes de `o.time.from`, con `docRng`.
- **`drawer`:** `o.company` con NIF y domicilio. `drawee` es otra empresa inventada, de una lista propia de `letra.ts`. `domicile` es un IBAN. `place` es la localidad del domicilio del librador. `number` = `letterNumber`.
- **`note`:**
  - `bank` = `o.other`;
  - `date` = `formatDate(o.time.from)`;
  - `rate`: «Tipo de descuento: X % anual» en comercial, «Tipo de interés: X % anual» en racional;
  - `basis`: el texto de `basisText`;
  - `reference`: un número.
- **`lead`:** «`<empresa>` lleva a `<banco>` esta letra para descontarla.» La pregunta no va aquí: ya es el último bloque.
- **Marca `data`:** solo el primer bloque de `operationStatement`, y solo en descuento.
- **En el catálogo:** el `entry` de capitalización aplica `present(ex.statement, letraDocument(o, seed), settings.capital.presentation)`.

- [ ] **Step 1: Escribir las pruebas que fallan**
  - Para `capitalizacion.comercial`, `.racional` y `.descuento.guiado`, semillas 1–40:
    - si hay documento, ningún valor calculado aparece en `docText`;
    - la hoja es la misma en `'texto'` y en `'documento'`.
  - Para operaciones fijas con `unknown: 'nominal'` y `'tiempo'`, `letraDocument` es `null`, y con `'documento'` el enunciado es igual que con `'texto'`.
  - `letraDocument` con una operación compuesta es `null`.
  - `amountWords` coincide con `amountInWords(o.capital)`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/finan/documents-letra.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Run `npx vitest run tests/unit/finan/`. Expected: PASS.
- [ ] **Step 5:** Commit «Documentos: letra de cambio en el descuento simple».

### Tarea 5: Oferta de préstamo

**Files:**
- Create: `supabase/functions/_shared/finan/documents/oferta.ts`
- Modify:
  - `supabase/functions/_shared/finan/loans/text.ts`: marca `data` en los bloques de `loanStatement`;
  - `catalog.ts`: cuadro guiado y de examen, `prepaymentEntry` y `revisionEntry`;
  - `loans/steps.ts`: `costStep` y `offersStep`.
- Test: `tests/unit/finan/documents-oferta.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type OfferExtras = { prepaymentPct?: number; spreadPct?: number; openingPct?: number; thirdParty?: Cents };
  export function ofertaDocument(l: Loan, seed: number, extras?: OfferExtras): DocumentPart;
  export function ofertasDocument(offers: [Offer, Offer], banks: [string, string], seed: number): DocumentPart; // dos fichas
  ```

**Contenido de `fields`, en este orden:**
- Importe: `formatAmount(l.principal)` + « €».
- Plazo: `termText` / `periodsText`.
- Frecuencia de pago.
- Sistema de amortización (`SYSTEM_NAMES`).
- Tipo: «TIN» o «Tipo efectivo anual», según `l.rate.kind`, con `formatRate`.
- Carencia, si la hay.
- Diferencial (`spreadPct`), si lo hay.
- Comisión de apertura (`openingPct`), si la hay.
- Comisión por amortización anticipada (`prepaymentPct`), si la hay.
- Gastos de notaría (`thirdParty > 0`).

**Lo que no lleva:** nunca la TAE ni el término, y nunca gastos que el ejercicio no use.

**Datos de más:** `reference`, `client.nif`, `client.address` y `purpose`. El destino sale de una lista: «Compra de maquinaria», «Reforma del local», «Vehículo de reparto»…

**`lead`:** «`<empresa>` recibe esta oferta de `<banco>` y la acepta.» En `ofertasDocument`: «`<empresa>` recibe dos ofertas de préstamo.»

- [ ] **Step 1: Escribir las pruebas que fallan**
  - Para `prestamos.cuadro`, `.cuadro.guiado`, `.anticipada`, `.variable`, `.tae` y `.ofertas`, semillas 1–20:
    - ningún valor calculado aparece en `docText`;
    - la hoja es la misma en `'texto'` y en `'documento'`;
    - ningún campo se llama «TAE».
  - `ofertasDocument` devuelve 2 documentos.
  - Con un `thirdParty` de 0, no hay campo de notaría.
- [ ] **Step 2:** Run `npx vitest run tests/unit/finan/documents-oferta.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implementar. `costText` y `prepaymentText` no se marcan `data`, porque llevan la pregunta o el suceso.
- [ ] **Step 4:** Run `npx vitest run tests/unit/finan/`. Expected: PASS.
- [ ] **Step 5:** Commit «Documentos: oferta de préstamo».

### Tarea 6: Resumen mensual de nóminas (presupuesto)

**Files:**
- Create: `supabase/functions/_shared/finan/documents/nominas.ts`
- Modify:
  - `budget/text.ts`: el párrafo de personal se parte en dos bloques; la primera frase, con el bruto y los porcentajes, va marcada `data`, y el resto (calendario y pendientes) no;
  - `budget/steps.ts`: `payrollStep(seed, settings)` y su primer bloque, marcado `data`;
  - `catalog.ts`: el guiado y el completo del presupuesto, y el paso de la nómina.
- Test: `tests/unit/finan/documents-nominas.test.ts`

**Interfaces:**
- Produces:
  - `export function nominasDocument(p: { company: string; gross: Cents; ssCompanyPct: number; ssWorkerPct: number; irpfPct: number }, month: string, seed: number): DocumentPart`;
  - `export function splitGross(gross: Cents, n: number, rng: Rng): Cents[]`, que da n importes positivos que suman `gross`.

**Contenido:**
- **`staff`:** entre 3 y 6 personas, con `personName`, una de `CATEGORIES` y su bruto (`splitGross`).
- **`total`:** el bruto.
- **`rates`:** SS a cargo de la empresa, SS del trabajador e IRPF, con sus porcentajes.
- **`company`:** con NIF y domicilio.
- **`month`:** el primer mes del presupuesto, o del trimestre en el paso.
- **`lead`:** «El departamento de personal pasa el resumen de nóminas del mes. Es igual todos los meses.»
- **Cuándo no hay documento:** el presupuesto sin `payroll` (impuestos dados) devuelve `null` desde el catálogo.

- [ ] **Step 1: Escribir las pruebas que fallan**
  - `splitGross`, con 200 semillas y valores entre 3.000 € y 60.000 €: suma exacta y todos > 0.
  - Para `presupuesto.guiado`, `.completo` y `.nomina`, semillas 1–20:
    - ningún valor calculado en `docText`;
    - la hoja es la misma;
    - con `taxes: 'dados'`, no hay bloque `document`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/finan/documents-nominas.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Run `npx vitest run tests/unit/finan/`. Expected: PASS.
- [ ] **Step 5:** Commit «Documentos: resumen de nóminas en el presupuesto».

### Tarea 7: Pantalla de los documentos

**Files:**
- Create: `src/finan/documents/DocumentView.tsx`, `Extracto.tsx`, `Letra.tsx`, `Oferta.tsx`, `Nominas.tsx`
- Modify: `src/finan/Statement.tsx` (bloque `document` → `<DocumentView doc>`) y `src/index.css` (clases `.doc`, `.doc-head`, `.doc-mark`, `.doc-letra`…)
- Test: `tests/unit/documents.test.tsx`

**Interfaces:**
- Consumes: `FinanDocument` (Tarea 1).
- Produces: `export default function DocumentView({ doc }: { doc: FinanDocument }): JSX.Element`.

**Cómo se dibuja cada uno:**
- **Contenedor:** `<section className="doc doc-<type>" aria-label="Extracto bancario" | "Letra de cambio" | "Oferta de préstamo" | "Resumen de nóminas">`. Dentro lleva `<p className="doc-mark">Documento de práctica</p>`.
- **Datos sueltos** en `<dl>`. **Tablas** dentro de `.sheet-wrap`, con `<th scope="col">`.
- **Letra:** la propia letra arriba (importe, «Por esta LETRA DE CAMBIO pagará usted el día…», importe en letras, librado, librador y domiciliación). Debajo, en un `<section aria-label="Nota de negociación">`, la nota.
- **Aspecto:** fondo `#fffdf7`, borde de 1 px, sombra suave y cabecera en serif. Sin colores de marca reales. Se imprime en blanco y negro.

- [ ] **Step 1: Escribir las pruebas que fallan** (Testing Library, con un documento fijo de cada tipo):
  - `getByRole('region', { name: 'Extracto bancario' })`, y lo mismo con los otros tres nombres;
  - cada uno muestra sus importes, fechas y nombres;
  - «Documento de práctica» aparece una vez por documento;
  - el extracto tiene una tabla con encabezados Fecha, Concepto, (Fecha valor), Cargo y Abono;
  - la letra contiene `amountWords`;
  - `Statement` con un bloque `document` dibuja la región.
- [ ] **Step 2:** Run `npx vitest run tests/unit/documents.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Run `npx vitest run tests/unit/documents.test.tsx && npm run lint`. Expected: PASS y lint sin errores.
- [ ] **Step 5:** Commit «Documentos: pantalla de los cuatro documentos».

### Tarea 8: Elegir la presentación: ajustes del grupo y exámenes

**Files:**
- Modify:
  - `src/finan/SettingsEditor.tsx`: un `<fieldset>` «Cómo se presenta» en presupuesto, cuentas, capitalización y préstamos, con tres botones de opción: «Enunciado», «Documento» y «Las dos»;
  - `src/teacher/ExamDialog.tsx`;
  - `src/data/exams.ts:42`, `supabase/functions/exam-start/index.ts:57` y `supabase/functions/exam-submit/index.ts:35`: `parseSettings(exam.settings, undefined, { presentation: 'texto' })`.
- Test: `tests/unit/SettingsEditor.test.tsx`, `tests/unit/ExamDialog.test.tsx` y `tests/unit/exams-data.test.ts` (o el archivo que ya pruebe `src/data/exams.ts`)

**Interfaces:**
- Consumes: `Presentation` y `PRESENTATIONS` (Tarea 1).
- Produces: en ExamDialog, un `<select aria-label="Enunciados">` con «Documento» (por defecto), «Enunciado» y «Las dos». Al crear el examen, escribe ese valor en `budget`, `accounts`, `capital` y `loans` de la copia de los ajustes.

- [ ] **Step 1: Escribir las pruebas que fallan**
  - **Editor:** marcar «Documento» en cuentas deja `last(spy).accounts.presentation === 'documento'`, sin tocar los demás bloques.
  - **Diálogo:** al crear sin tocar nada, `create` recibe `settings.loans.presentation === 'documento'`. Con «Las dos», recibe `'ambos'` en los cuatro bloques.
  - **Datos de examen:** una fila con `settings` sin `presentation` da `'texto'`.
- [ ] **Step 2:** Run las tres pruebas. Expected: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Run `npm test && npx tsc -p tsconfig.app.json --noEmit && npm run lint`. Expected: PASS.
- [ ] **Step 5:** Commit «Documentos: elegir la presentación en los ajustes y en los exámenes».

### Tarea 9: Prueba de extremo a extremo y verificación completa

**Files:**
- Modify: `tests/e2e/cuentas.spec.ts`

- [ ] **Step 1: Prueba E2E** (siguiendo el patrón de alta de grupo y alumno de esa misma especificación):
  - el profesor marca «Documento» en las cuentas;
  - el alumno abre «Cuenta corriente guiada» y ve la región «Extracto bancario» con «Documento de práctica»;
  - con la ventana a 360 px de ancho, `document.documentElement.scrollWidth <= 360`.
- [ ] **Step 2:** Run `npm run e2e -- --trace off --reporter=line tests/e2e/cuentas.spec.ts`. Expected: la prueba nueva FALLA antes del Step 3 solo si falta algo de las tareas anteriores. Si pasa a la primera, comprobar que falla con `presentation: 'texto'`.
- [ ] **Step 3: Verificación completa.** Expected: todo en verde.
  - `npx tsc -p tsconfig.app.json --noEmit`, `npm test`, `npm run lint` y `npm run build`;
  - `npx supabase db reset && npx supabase test db`;
  - reiniciar `functions serve` y luego `npm run test:integration`;
  - `npm run e2e -- --trace off --reporter=line`.
- [ ] **Step 4:** Commit «Documentos: prueba de extremo a extremo».

## Despliegue (pedir permiso antes)

- No hay migraciones.
- Hay que desplegar `exam-start` y `exam-submit`, porque cambian cómo leen los ajustes, y publicar la web. Primero las funciones y después la web.
