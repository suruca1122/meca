# Rentas variables y módulos PIAC y GF: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Añadir al bloque de rentas las rentas en progresión aritmética y geométrica, y abrir los módulos PIAC y GF con sus valores por defecto: cada módulo nace con su temario abierto.

**Architecture:**
- Las rentas variables van en archivos propios dentro de `supabase/functions/_shared/finan/rentas/`: `variable.ts`, `variableScenario.ts`, `variableText.ts`, `variableSheet.ts` y `variableSteps.ts`.
- Reutilizan, sin cambiarlos, el tipo del período, el diferimiento y la anticipación, y los textos de las rentas constantes.
- Los ejercicios de rentas constantes no se tocan: mismo generador, mismos textos y `RENTAS_VERSION = 1`.
- Los valores por módulo se cargan con una migración en `module_exercise_defaults`. Esa misma migración hace que el nivel de los grupos de PIAC y GF sea `superior`.

**Tech Stack:**
- React 19, TypeScript, Vite y Vitest;
- Supabase: Postgres con pgTAP y Edge Functions en Deno;
- Playwright para las pruebas en el navegador.

**Spec:** `docs/superpowers/specs/2026-12-26-finan-rey-rentas-variables-design.md`.
- Informe de cobertura del BOE: `docs/superpowers/specs/2026-12-26-finan-rey-cobertura-normativa.md`.
- Spec principal: `docs/superpowers/specs/2026-12-10-finan-rey-design.md`.

## Global Constraints

- **Textos de la interfaz y enunciados:** en español correcto y con lenguaje inclusivo («el alumno o la alumna», «el alumnado»).
- **Sin libros:** ni referencias a libros ni ejemplos copiados de libros. Los ejemplos de prueba son inventados y están resueltos en este plan.
- **Fórmulas directas.** Pospagable e inmediata:
  - geométrica: V₀ = a₁·[1 − qⁿ(1+i)⁻ⁿ]/(1 + i − q) y Vₙ = a₁·[(1+i)ⁿ − qⁿ]/(1 + i − q);
  - geométrica con q = 1 + i: V₀ = n·a₁/(1 + i) y Vₙ = n·a₁·(1+i)ⁿ⁻¹;
  - geométrica perpetua: V₀ = a₁/(1 + i − q), solo si q < 1 + i;
  - aritmética: V₀ = (a₁ + d/i + d·n)·aₙ¬ᵢ − d·n/i y Vₙ = (a₁ + d/i)·sₙ¬ᵢ − d·n/i;
  - aritmética perpetua: V₀ = (a₁ + d/i)/i.
- **Prepagable:** el resultado se multiplica por (1 + i).
- **Diferida y anticipada:** el valor se mueve d períodos, con (1+i)⁻ᵈ o (1+i)ᵈ.
- **Primer término:** a₁ se despeja de la misma fórmula.
- **Redondeo:**
  - qⁿ, (1+i)⁻ⁿ o (1+i)ⁿ, el numerador, el denominador, aₙ¬ᵢ, sₙ¬ᵢ y el factor van en casillas `kind: 'rate'`, con 4 decimales y una tolerancia de 0,0001;
  - d/i, d·n/i y el corchete son importes en céntimos;
  - cada casilla se calcula con las anteriores del alumno o la alumna (arrastre);
  - la solución usa las piezas **sin redondear**;
  - se acepta tanto el resultado exacto como el que sale de las piezas redondeadas del alumno o la alumna.
- **Rentas constantes intactas:**
  - no se cambia `rentas/scenario.ts`, `rentas/sheet.ts`, `rentas/text.ts`, `rentas/steps.ts` ni `RENTAS_VERSION`;
  - la misma semilla con los mismos ajustes da el mismo ejercicio constante que hoy.
- **Grupos existentes intactos:** los valores por módulo solo se copian al crear un grupo.
- **Datos generados:**
  - ningún término de una renta variable es ≤ 0;
  - la perpetua aritmética siempre tiene d > 0;
  - la perpetua geométrica siempre tiene q < 1 + i;
  - el generador nunca da |1 + i − q| < 0,001.
- **Commits:** terminan con estas dos líneas:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `rentas-variables`. No se fusiona en main, no se aplican migraciones en producción y no se despliega sin permiso de la responsable.

## Review Focus

1. **Ajustes antiguos:** un grupo con ajustes guardados sin `rentas.progressions` abre una renta variable. Esperado: se usan las dos progresiones y no falla.
2. **Ajustes que no casan:** un grupo con solo «perpetua» y solo «Progresión geométrica», con un tipo muy bajo. Esperado: el generador da una perpetua geométrica con q < 1 + i, o se adapta a otro caso. Nunca lanza un error ni da un valor infinito o negativo.
3. **Decreciente:** una aritmética con d < 0 y muchos términos. Esperado: el último término sigue siendo > 0.
4. **Fraccionada:** una geométrica mensual con q por período cercano a 1 + i. Esperado: el denominador nunca baja de 0,001 y la solución exacta coincide con la suma término a término.
5. **Grupo nuevo de PIAC:** esperado: se le abren capitalización, presupuesto y cuentas, ninguna renta ni ningún préstamo, y su nivel es `superior`.

Cada línea tiene su prueba en la tarea que es dueña del código:
- 1 en la Task 1;
- 2, 3 y 4 en la Task 3;
- 5 en la Task 7.

---

### Task 1: Ajuste «Progresiones» de las rentas

**Files:**
- Modify: `supabase/functions/_shared/finan/settings.ts`
- Modify: `src/finan/SettingsEditor.tsx`
- Test: `tests/unit/finan/settings.test.ts` (el archivo donde hoy se prueban `parseSettings` y `DEFAULT_SETTINGS`)
- Test: `tests/unit/SettingsEditor.test.tsx`

**Interfaces:**
- Produces:
  - `export type Progression = 'aritmetica' | 'geometrica'`;
  - `export const PROGRESSIONS: Progression[] = ['aritmetica', 'geometrica']`;
  - `RentasSettings.progressions: Progression[]`, por defecto `PROGRESSIONS`.

- [ ] **Step 1: Write the failing tests**

```ts
test('progresiones de las rentas: por defecto las dos, y se leen', () => {
  expect(DEFAULT_SETTINGS.rentas.progressions).toEqual(['aritmetica', 'geometrica']);
  expect(parseSettings({}).rentas.progressions).toEqual(['aritmetica', 'geometrica']);
  expect(parseSettings({ rentas: { progressions: ['geometrica'] } }).rentas.progressions).toEqual(['geometrica']);
  expect(parseSettings({ rentas: { progressions: [] } }).rentas.progressions).toEqual(['aritmetica', 'geometrica']);
  expect(parseSettings({ rentas: { progressions: ['x'] } }).rentas.progressions).toEqual(['aritmetica', 'geometrica']);
});
```

En `SettingsEditor.test.tsx`:
- desmarcar «Progresión geométrica» llama a `onChange` con `rentas.progressions: ['aritmetica']`;
- desmarcar también «Progresión aritmética» deja la lista por defecto y muestra «Marca al menos una opción», como las demás listas de las rentas.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/unit/finan/settings.test.ts tests/unit/SettingsEditor.test.tsx`
Expected: FAIL. `progressions` no existe.

- [ ] **Step 3: Implement**
- **En `settings.ts`:**
  - añade el tipo y la constante;
  - en `RentasSettings`, añade `progressions: Progression[]`;
  - en `DEFAULT_SETTINGS.rentas`, añade `progressions: PROGRESSIONS`;
  - en `parseSettings`, añade `progressions: someOf(rt.progressions, PROGRESSIONS, d.rentas.progressions)`.
- **En `SettingsEditor.tsx`:**
  - amplía el tipo de clave de `rentList` a `'timings' | 'deferrals' | 'durations' | 'frequencies' | 'progressions'`;
  - añade `rentList('progressions', PROGRESSIONS, 'Rentas variables', [['aritmetica', 'Progresión aritmética'], ['geometrica', 'Progresión geométrica']])`, después de «Pagos cada».
- Exporta `PROGRESSIONS` y `Progression` en `src/exercises/core.ts`, si ese archivo reexporta los ajustes.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/unit/finan/settings.test.ts tests/unit/SettingsEditor.test.tsx && npx tsc -p tsconfig.app.json --noEmit`
Expected: PASS, y tsc sin errores. Si hay pruebas antiguas que comparan `DEFAULT_SETTINGS.rentas` con `toEqual` exacto, añádeles `progressions`.

- [ ] **Step 5: Commit**

`git commit -m "Rentas: ajuste de progresiones aritmética y geométrica"`

### Task 2: Modelo de las rentas variables

**Files:**
- Create: `supabase/functions/_shared/finan/rentas/variable.ts`
- Create: `tests/unit/finan/exampleVariables.ts`
- Test: `tests/unit/finan/rentas-variable-model.test.ts`

**Interfaces:**
- Consumes:
  - `Annuity`, `rate`, `termsCount` y `shiftPeriods` de `rentas/model.ts`;
  - `annuityFactor` de `finance.ts`;
  - `roundCents` de `money.ts`;
  - `Progression` (Task 1).
- Produces:

```ts
export type Growth = { kind: 'aritmetica'; d: Cents } | { kind: 'geometrica'; q: number };
/** Como una renta constante, pero `term` es a₁, el primer término (o la solución, si unknown === 'termino'). */
export type VariableAnnuity = Annuity & { growth: Growth };
/** a₁, a₂, … aₙ en céntimos (n términos; perpetua: los `count` primeros). */
export function variableTerms(r: VariableAnnuity, count?: number): Cents[];
/** Valor exacto, sin redondear piezas: V₀ o Vₙ de la renta en su origen o al terminar (sin mover). Euros en céntimos, sin redondear. */
export function exactOwnValue(r: VariableAnnuity, i?: number): number;
/** Piezas exactas de la fórmula, para la hoja y la ayuda. */
export type VariablePieces =
  | { kind: 'geometrica'; qn: number | null; vn: number | null; num: number | null; den: number; f: number }
  | { kind: 'aritmetica'; fac: number | null; di: Cents; dni: Cents | null; br: Cents };
export function variablePieces(r: VariableAnnuity, i?: number, n?: number | null): VariablePieces;
/** Resuelve como en clase (importes al céntimo, factores sin redondear): valor propio V, el movido y a₁. */
export type VariableSolution = { ip: number; n: number | null; d: number; pieces: VariablePieces; V: Cents | null; result: Cents };
export function solveVariable(r: VariableAnnuity): VariableSolution;
```

**Reglas de las piezas:**
- **Geométrica:**
  - `qn = qⁿ`;
  - `vn` es (1+i)⁻ⁿ en el valor actual y (1+i)ⁿ en el final;
  - `num` es 1 − qⁿ·(1+i)⁻ⁿ en el actual y (1+i)ⁿ − qⁿ en el final;
  - `den = 1 + i − q`;
  - `f = num/den`, multiplicado por (1 + i) si es prepagable;
  - **perpetua:** `qn`, `vn` y `num` son `null`, y `f = (1/den)·(1+i)^prep`;
  - **caso q = 1 + i** (|den| < 1e-12): `num = null`, `den = 0`, y `f = n/(1+i)` o `n·(1+i)ⁿ⁻¹`, por (1+i) si es prepagable.
- **Aritmética:**
  - `fac` es aₙ¬ᵢ o sₙ¬ᵢ; `null` si es perpetua;
  - `di = roundCents(d/i)`;
  - `dni = roundCents(d·n/i)`; `null` si es perpetua;
  - `br` es `roundCents(a₁ + di + d·n)` en el valor actual y `roundCents(a₁ + di)` en el final y en la perpetua;
  - valor propio: `roundCents((br·fac − dni)·(1+i)^prep)`; perpetua: `roundCents(br/i·(1+i)^prep)`.
- **Primer término** (`unknown === 'termino'`):
  - se parte del dato, `given`, llevado al origen o al final de la renta; ese es `V`;
  - geométrica: a₁ = roundCents(V/f);
  - aritmética:
    - valor actual: a₁ = roundCents((V/(1+i)^prep + dni)/fac − di − d·n);
    - valor final: a₁ = roundCents((V/(1+i)^prep + dni)/fac − di);
    - perpetua: a₁ = roundCents(V/(1+i)^prep·i − di).
  - En el primer término, `br` se calcula después, con a₁.
- **Movimiento:** como en `solveAnnuity`. V se redondea al céntimo y después se mueve: `roundCents(V·(1+i)^(∓d))`.

- [ ] **Step 1: Write the worked examples and failing tests**

`exampleVariables.ts` define estos ejemplos. Son inventados y están resueltos aparte. Todos usan `company: 'Talleres Urdiales, S. L.'` y `other: 'Banco Mirador'`, como `exampleRentas.ts`.

| Id | Progresión | Qué | Pago | Momento | Períodos | Tipo | a₁ y variación | Esperado |
|---|---|---|---|---|---|---|---|---|
| G1 | geométrica | V₀ | pospagable | inmediata | anual, 5 años | 5 % efectivo | 2.000 €, q = 1,03 | V₀ = 9.167,84 € |
| G2 | geométrica | Vₙ | prepagable | inmediata | anual, 4 años | 4 % efectivo | 1.500 €, q = 1,02 | Vₙ = 6.819,26 € |
| G3 | geométrica | V₀ | pospagable | perpetua | anual | 6 % efectivo | 1.000 €, q = 1,02 | V₀ = 25.000,00 € |
| G4 | geométrica | V₀ | pospagable | inmediata | anual, 4 años | 5 % efectivo | 1.000 €, q = 1,05 (q = 1 + i) | V₀ = 3.809,52 € |
| G5 | geométrica | V₀ | pospagable | diferida 2 años | anual, 6 años | 4,5 % efectivo | 3.000 €, q = 0,98 | V = 14.758,40 €; V₀ = 13.514,71 € |
| G6 | geométrica | a₁ | pospagable | inmediata | anual, 5 años | 4 % efectivo | dado V₀ = 20.000 €, q = 1,03 | a₁ = 4.240,77 € |
| A1 | aritmética | V₀ | pospagable | inmediata | anual, 5 años | 5 % efectivo | 2.000 €, d = 200 € | V₀ = 10.306,34 €; di = 4.000,00; dni = 20.000,00; br = 7.000,00 |
| A2 | aritmética | Vₙ | prepagable | inmediata | semestral, 3 años | TIN 4 % | 1.000 €, d = 50 € | i = 2 %, n = 6; Vₙ = 7.219,99 € |
| A3 | aritmética | V₀ | pospagable | perpetua | anual | 5 % efectivo | 1.000 €, d = 100 € | V₀ = 60.000,00 € |
| A4 | aritmética | Vₙ | pospagable | anticipada 1 año | anual, 4 años | 3 % efectivo | 500 €, d = 100 € | di = 3.333,33; dni = 13.333,33; br = 3.833,33; V = 2.703,89 €; resultado = 2.785,01 € |
| A5 | aritmética | a₁ | pospagable | inmediata | anual, 4 años | 4 % efectivo | dado V₀ = 10.000 €, d = 100 € | a₁ = 2.609,80 € |
| A6 | aritmética | V₀ | pospagable | inmediata | anual, 5 años | 5 % efectivo | 1.000 €, d = −100 € | br = −1.500,00; V₀ = 3.505,78 € |

Pruebas de `rentas-variable-model.test.ts`:

```ts
test('ejemplos resueltos', () => {
  expect(solveVariable(G1).result).toBe(e(9167.84));
  expect(solveVariable(G2).result).toBe(e(6819.26));
  expect(solveVariable(G3).result).toBe(e(25000));
  expect(solveVariable(G4).result).toBe(e(3809.52));
  expect(solveVariable(G5)).toMatchObject({ V: e(14758.40), result: e(13514.71) });
  expect(solveVariable(G6).result).toBe(e(4240.77));
  expect(solveVariable(A1)).toMatchObject({ result: e(10306.34), pieces: { di: e(4000), dni: e(20000), br: e(7000) } });
  expect(solveVariable(A2)).toMatchObject({ n: 6, result: e(7219.99) });
  expect(solveVariable(A3).result).toBe(e(60000));
  expect(solveVariable(A4)).toMatchObject({ V: e(2703.89), result: e(2785.01), pieces: { di: e(3333.33), dni: e(13333.33), br: e(3833.33) } });
  expect(solveVariable(A5).result).toBe(e(2609.80));
  expect(solveVariable(A6)).toMatchObject({ result: e(3505.78), pieces: { br: e(-1500) } });
});
test('piezas de G1, sin redondear', () => {
  const p = variablePieces(G1) as Extract<VariablePieces, { kind: 'geometrica' }>;
  expect(p.qn).toBeCloseTo(1.159274, 6); expect(p.vn).toBeCloseTo(0.783526, 6);
  expect(p.num).toBeCloseTo(0.091678, 6); expect(p.den).toBeCloseTo(0.02, 9); expect(p.f).toBeCloseTo(4.583921, 6);
});
test('términos', () => {
  expect(variableTerms(A1)).toEqual([e(2000), e(2200), e(2400), e(2600), e(2800)]);
  expect(variableTerms(G1, 3)).toEqual([e(2000), e(2060), e(2121.80)]);
});
test('la fórmula directa es la suma de los términos descontados (200 rentas al azar)', () => {
  // Rentas temporales con n ≤ 40, aritméticas y geométricas, pospagables y prepagables, valor actual y final, q ≠ 1 + i.
  // exactOwnValue(r) == Σ a_k·(1+i)^(−k) (actual pospagable), Σ a_k·(1+i)^(n−k) (final pospagable), por (1+i) si es prepagable,
  // con a_k sin redondear. Igualdad con toBeCloseTo(…, 4) en céntimos.
});
test('el primer término reproduce el dato', () => {
  // Para G6 y A5: con a₁ = solveVariable(r).result, exactOwnValue({ ...r, unknown: 'valor', term: a₁ }) está a menos de 1 € de r.given.
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/unit/finan/rentas-variable-model.test.ts`
Expected: FAIL. `variable.ts` no existe.

- [ ] **Step 3: Implement `variable.ts`** con las firmas y las reglas de arriba.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/unit/finan/rentas-variable-model.test.ts`
Expected: PASS. Si un ejemplo no coincide, revisa primero las reglas de redondeo de esta tarea. Los valores esperados están calculados aparte, y comprobados también con la suma término a término.

- [ ] **Step 5: Commit**

`git commit -m "Rentas variables: modelo, fórmulas directas y ejemplos resueltos"`

### Task 3: Generador y enunciado de las rentas variables

**Files:**
- Create: `supabase/functions/_shared/finan/rentas/variableScenario.ts`
- Create: `supabase/functions/_shared/finan/rentas/variableText.ts`
- Test: `tests/unit/finan/rentas-variable-scenario.test.ts`
- Test: `tests/unit/finan/rentas-variable-text.test.ts`

**Interfaces:**
- Consumes:
  - `VariableAnnuity` y `solveVariable` (Task 2);
  - `GroupSettings.rentas`, incluido `progressions` (Task 1);
  - `annuityRateText`, `firstPaymentText` y `UNIT` de `rentas/text.ts`;
  - `COMPANIES` y `BANKS`.
- Produces:
  - `export type VariableAsk = 'actual' | 'final' | 'primero'`;
  - `export function generateVariable(seed: number, s: GroupSettings, ask: VariableAsk): VariableAnnuity`;
  - `export function variableStatement(r: VariableAnnuity, seed: number): StatementBlock[]`.

**Reglas del generador:**
- **Semilla propia:** `createRng(seed ^ 0x2545f491)`, distinta de la de las rentas constantes.
- **Lo que se adapta, como en `generateAnnuity`:**
  - momento según el valor: diferida con el actual y anticipada con el final;
  - el valor final siempre es de una temporal;
  - con pagos anuales, el tipo siempre es efectivo;
  - `primero` parte de V₀ o de Vₙ según los ajustes.
- **Progresión:** se elige al azar entre `s.rentas.progressions`.
- **Geométrica perpetua:** la razón se elige de modo que q < 1 + i − 0,001.
- **Aritmética perpetua:** d > 0.
- **Decrecientes:** solo en las temporales, una de cada cinco aproximadamente, y siempre con aₙ > 0.
- **Primer término:** el dato `given` se elige de forma que a₁ salga > 0 y todos los términos salgan > 0. Si no, se vuelve a sortear con el mismo `rng`, hasta 20 veces. Al final, si hace falta, d o q se fuerzan a ser crecientes.
- **Rangos** (los decide quien programa la tarea): realistas, con a₁ como el término de `TERM` de `scenario.ts`, d entre el 2 % y el 10 % de a₁, y q por período cercana a 1 con 1 + i − q fuera de ±0,001.

**Enunciado:**
- Sigue el estilo de `annuityStatement`. Da a₁, cómo varía, la duración, el tipo y cuándo es el primer pago.
- Variación aritmética: «cada pago es X € mayor (o menor) que el anterior».
- Variación geométrica: «cada pago aumenta (o disminuye) un X % respecto al anterior». X es (q − 1)·100, con hasta 2 decimales.
- **Nunca da** el tipo del período, n, las piezas ni el factor.
- En el primer término, da V₀ o Vₙ y pregunta por el importe del primer pago.

- [ ] **Step 1: Write the failing tests**

```ts
test('determinista y dentro de las reglas (500 semillas, cada pregunta)', () => {
  // Misma semilla y ajustes → mismo resultado (toEqual).
  // Todos los variableTerms(r, n ?? 50) > 0.
  // Si es perpetua y geométrica: q < 1 + i − 0,001. Si es perpetua y aritmética: d > 0.
  // Geométrica: |1 + i − q| ≥ 0,001 (i = rate(r)).
  // Number.isFinite(solveVariable(r).result) y el resultado es > 0.
});
test('respeta las progresiones del grupo', () => {
  // Con rentas.progressions ['geometrica'], todas las rentas son geométricas; con ['aritmetica'], todas aritméticas.
});
test('ajustes que no casan: nunca lanza', () => {
  // durations ['perpetua'] + progressions ['geometrica'] + frequencies ['mensual'] + rateGiven 'nominal', para las tres preguntas
  // y 200 semillas: no lanza, y el resultado es finito y > 0. 'final' con solo perpetua → temporal.
});
test('ajustes antiguos sin progresiones', () => {
  // generateVariable(seed, parseSettings({ rentas: { timings: ['pospagable'] } }), 'actual') no lanza y usa las dos progresiones en 100 semillas.
});
test('las rentas constantes no cambian', () => {
  // Para 50 semillas, generateAnnuity(seed, DEFAULT_SETTINGS, ask) da lo mismo con y sin rentas.progressions en los ajustes.
});
```

En `rentas-variable-text.test.ts`:
- G1 dice «2.000,00 €» y «aumenta un 3 %»;
- A6 dice «100,00 € menor»;
- el texto no incluye el tipo del período («0,4074») ni el resultado.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/unit/finan/rentas-variable-scenario.test.ts tests/unit/finan/rentas-variable-text.test.ts`
Expected: FAIL. Los módulos no existen.

- [ ] **Step 3: Implement** `generateVariable` y `variableStatement` según las reglas.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/unit/finan/rentas-variable-scenario.test.ts tests/unit/finan/rentas-variable-text.test.ts tests/unit/finan/rentas-scenario.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

`git commit -m "Rentas variables: generador y enunciado"`

### Task 4: Hoja guiada y de examen

**Files:**
- Create: `supabase/functions/_shared/finan/rentas/variableSheet.ts`
- Create: `supabase/functions/_shared/finan/rentas/variableHelp.ts`
- Test: `tests/unit/finan/rentas-variable-sheet.test.ts`

**Interfaces:**
- Consumes:
  - `variablePieces`, `solveVariable` y `exactOwnValue` (Task 2);
  - `variableStatement` (Task 3);
  - de `rentas/help.ts`: `makeCtx` (sirve con `VariableAnnuity`, porque extiende `Annuity`), `ipHelp`, `nHelp`, `dHelp`, `moveHelp`, `mk`, `eur` y `f4`;
  - `nearCents` de `sheet.ts`.
- Produces:
  - `export const VARIABLE_VERSION = 1`;
  - `export function buildVariableExercise(r: VariableAnnuity, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`.

**Casillas, en este orden:**
- `ip`, si es fraccionada;
- `n`, si es fraccionada y temporal;
- `dp`, si es fraccionada y está diferida o anticipada.

Estas tres van como en `buildAnnuityExercise`.

**Solo en el nivel guiado:**
- **Geométrica:**
  - `qn` («qⁿ»), si es temporal;
  - `vn` («(1 + i)⁻ⁿ» en el valor actual, «(1 + i)ⁿ» en el final), si es temporal;
  - `num` («Numerador»), si es temporal y q ≠ 1 + i;
  - `den` («Denominador (1 + i − q)»), si q ≠ 1 + i;
  - `f` («Factor de la renta geométrica»).
- **Aritmética:**
  - `fac` («aₙ¬ᵢ» o «sₙ¬ᵢ»), si es temporal;
  - `di` («d / i»);
  - `dni` («d · n / i»), si es temporal;
  - en el valor, `br` («Corchete a₁ + d/i + d·n», o «a₁ + d/i» en el final y en la perpetua).
- Todas las piezas sin euros son `kind: 'rate'` con `tolerance: 0.0001`. `di`, `dni` y `br` son `kind: 'amount'`.

**En los dos niveles:**
- `V`, si está diferida o anticipada, como en las rentas constantes;
- el resultado: `V0`, `Vn` o `a1` («Primer término (a₁)»).
- En el examen, el resultado se calcula con las piezas exactas, porque no hay casillas de piezas.

**Corrección con arrastre:**
- Cada pieza acepta el valor exacto o el que sale de las casillas del alumno o la alumna. Ejemplos:
  - `num` acepta 1 − g('qn')·g('vn');
  - `f` acepta g('num')/g('den')·(1+i)^prep;
  - `br` acepta a₁ + g('di') + d·n.
- El resultado acepta el exacto, el de las casillas del alumno o la alumna, y el que sale del tipo y de n del alumno o la alumna (`x.rates`, `x.ns`).
- `compute` usa siempre lo exacto, pero cada casilla toma las anteriores con `g(...)`. Así, la solución que se enseña es la exacta y la del alumno o la alumna se acepta si es coherente.
- El peso del resultado es el número de las demás casillas, con mínimo 1, como en las rentas constantes.

**Fallos típicos**, con estos id:

| Id | Qué detecta | Casilla |
|---|---|---|
| `q-n-menos-1` | qⁿ⁻¹ en lugar de qⁿ | `qn` |
| `prepagable-olvidado` | falta multiplicar por (1 + i) en la prepagable | `f` o resultado |
| `denominador-al-reves` | q − (1 + i) | `den` |
| `dni-sin-dividir` | d·n en lugar de d·n/i | `dni` |
| `sin-restar` | (br·fac) sin restar dni | resultado |
| `diferimiento-olvidado` / `anticipacion-olvidada` | igual que en las rentas constantes | `V0` / `Vn` |

**Ayuda (solo en el guiado):** cada casilla tiene `hint`, con la fórmula, y `show`, con los números del alumno o la alumna. El examen deja solo `label` y `mistakes`, como `buildAnnuityExercise`.

**Tabla:** «Resultados», una fila por casilla, y en negrita el resultado.

- [ ] **Step 1: Write the failing tests**

```ts
const ex = (r: VariableAnnuity, level: 'guiado' | 'examen' = 'guiado') => buildVariableExercise(r, level, { seed: 1, exerciseId: 'x' });
test('casillas', () => {
  expect(ex(G1).sheet.cells.map((c) => c.id)).toEqual(['qn', 'vn', 'num', 'den', 'f', 'V0']);
  expect(ex(G1, 'examen').sheet.cells.map((c) => c.id)).toEqual(['V0']);
  expect(ex(G3).sheet.cells.map((c) => c.id)).toEqual(['den', 'f', 'V0']);
  expect(ex(G4).sheet.cells.map((c) => c.id)).toEqual(['qn', 'vn', 'f', 'V0']);
  expect(ex(G5).sheet.cells.map((c) => c.id)).toEqual(['qn', 'vn', 'num', 'den', 'f', 'V', 'V0']);
  expect(ex(A1).sheet.cells.map((c) => c.id)).toEqual(['fac', 'di', 'dni', 'br', 'V0']);
  expect(ex(A2).sheet.cells.map((c) => c.id)).toEqual(['ip', 'n', 'fac', 'di', 'dni', 'br', 'Vn']);
  expect(ex(A3).sheet.cells.map((c) => c.id)).toEqual(['di', 'br', 'V0']);
  expect(ex(A5).sheet.cells.map((c) => c.id)).toEqual(['fac', 'di', 'dni', 'a1']);
});
test('solución: la de los ejemplos resueltos', () => {
  expect(solveSheet(ex(G1).sheet)).toMatchObject({ V0: e(9167.84) });
  expect(solveSheet(ex(G5).sheet)).toMatchObject({ V: e(14758.40), V0: e(13514.71) });
  expect(solveSheet(ex(G6).sheet)).toMatchObject({ a1: e(4240.77) });
  expect(solveSheet(ex(A4).sheet)).toMatchObject({ di: e(3333.33), dni: e(13333.33), br: e(3833.33), V: e(2703.89), Vn: e(2785.01) });
  expect(solveSheet(ex(A5).sheet)).toMatchObject({ a1: e(2609.80) });
  for (const r of [G1, G2, G3, G4, A1, A2, A3, A6]) expect(solveSheet(ex(r, 'examen').sheet)).toMatchObject(solveSheet(ex(r).sheet));
});
test('con las piezas redondeadas a 4 decimales también vale (G1)', () => {
  const a = { qn: '1,1593', vn: '0,7835', num: '0,0917', den: '0,0200', f: '4,5850', V0: '9170,00' };
  const graded = gradeSheet(ex(G1).sheet, a).cells;
  for (const id of Object.keys(a)) expect(graded[id].status, id).toBe('ok');
  expect(gradeSheet(ex(G1).sheet, { ...a, V0: '9167,84' }).cells.V0.status).toBe('ok');
  expect(gradeSheet(ex(G1, 'examen').sheet, { V0: '9167,84' }).cells.V0.status).toBe('ok');
});
test('fallos típicos', () => {
  const g = (r: VariableAnnuity, a: Record<string, string>, id: string) => diagnose(ex(r), a, id)?.id;
  expect(g(G1, { qn: '1,1255' }, 'qn')).toBe('q-n-menos-1');               // 1,03⁴
  expect(g(G1, { qn: '1,1593', vn: '0,7835', num: '0,0917', den: '-0,0200' }, 'den')).toBe('denominador-al-reves');
  expect(g(G2, { qn: '1,0824', vn: '1,1699', num: '0,0875', den: '0,0200', f: '4,3750' }, 'f')).toBe('prepagable-olvidado');
  expect(g(A1, { fac: '4,3295', di: '4000', dni: '1000' }, 'dni')).toBe('dni-sin-dividir');
  expect(g(A1, { fac: '4,3295', di: '4000', dni: '20000', br: '7000', V0: '30306,34' }, 'V0')).toBe('sin-restar');
});
test('la ayuda del guiado y el examen sin ayuda', () => {
  expect(ex(G1).help.qn.hint).toContain('qⁿ');
  expect(ex(G1, 'examen').help.V0.hint).toBeUndefined();
});
test('200 semillas de cada pregunta: la solución es coherente con el modelo', () => {
  // Para cada ask, el resultado de solveSheet(ex(generateVariable(seed, DEFAULT_SETTINGS, ask)).sheet) está a ≤ 1 céntimo
  // de solveVariable(r).result, y gradeSheet con las respuestas de solveSheet (formateadas) da 'ok' en todas las casillas.
});
```

Si alguna cifra de los fallos típicos de arriba no coincide con lo que sale de los ejemplos, recalcúlala aparte y deja una nota en el registro. No ajustes la regla del fallo para que la prueba pase.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/unit/finan/rentas-variable-sheet.test.ts`
Expected: FAIL. `variableSheet.ts` no existe.

- [ ] **Step 3: Implement** `variableSheet.ts` y `variableHelp.ts`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/unit/finan/rentas-variable-sheet.test.ts tests/unit/finan/rentas-sheet.test.ts`
Expected: PASS. Las rentas constantes siguen en verde.

- [ ] **Step 5: Commit**

`git commit -m "Rentas variables: hoja guiada y de examen con arrastre y fallos típicos"`

### Task 5: Paso a paso: términos y factor

**Files:**
- Create: `supabase/functions/_shared/finan/rentas/variableSteps.ts`
- Test: `tests/unit/finan/rentas-variable-steps.test.ts`

**Interfaces:**
- Consumes:
  - `variableTerms` y `variablePieces` (Task 2);
  - `generateVariable` (Task 3);
  - el patrón `exercise`/`builder` de `rentas/steps.ts`, que se copia: no se importa, porque esas funciones no se exportan;
  - `rateHelp`, `UNIT` y `annuityRateText`.
- Produces:
  - `export function termsStep(seed: number, s: GroupSettings): Exercise`, con id `rentas.variable.terminos`;
  - `export function variableFactorStep(seed: number, s: GroupSettings): Exercise`, con id `rentas.variable.factor`;
  - `buildTermsStep(rows, seed)` y `buildVariableFactorStep(rows, seed)`, con datos fijos, para las pruebas.

**Los términos:**
- Tres rentas temporales: una de cada progresión permitida y la tercera al azar.
- Casillas `a2.x`, `a3.x` y `an.x`, de tipo importe al céntimo.
- Tabla con: «Primer pago», «Variación», «Pagos», a₂, a₃ y aₙ.
- Fallos típicos:
  - `an-con-n`: usar a₁ + n·d o a₁·qⁿ en lugar del exponente n − 1;
  - `suma-porcentaje`: en la geométrica, sumar el porcentaje de a₁ en vez de multiplicar.

**El factor:**
- Tres rentas inmediatas, temporales y pospagables, de valor actual.
- Con frecuencia fraccionada, se añade la casilla `ip.x`.
- Geométrica: casilla `f.x`, el factor [1 − qⁿ(1+i)⁻ⁿ]/(1 + i − q).
- Aritmética: casillas `fac.x` (aₙ¬ᵢ) y `br.x`, el corchete en euros.
- Todo con arrastre del tipo.

- [ ] **Step 1: Write the failing tests**

```ts
test('términos de A1 y G1', () => {
  const ex = buildTermsStep([A1, G1], 1);
  expect(solveSheet(ex.sheet)).toMatchObject({ 'a2.0': e(2200), 'a3.0': e(2400), 'an.0': e(2800), 'a2.1': e(2060), 'a3.1': e(2121.80), 'an.1': e(2251.02) });
  expect(diagnose(ex, { 'an.0': '3000' }, 'an.0')?.id).toBe('an-con-n');
});
test('factor de G1 y A1', () => {
  const ex = buildVariableFactorStep([G1, A1], 1);
  const s = solveSheet(ex.sheet);
  expect(s['f.0']).toBeCloseTo(4.583921, 4); expect(s['fac.1']).toBeCloseTo(4.329477, 4); expect(s['br.1']).toBe(e(7000));
});
test('generadores deterministas y respetan las progresiones', () => {
  // termsStep y variableFactorStep: misma semilla → mismo ejercicio. Con progressions ['aritmetica'], todas las filas son aritméticas.
});
```

(aₙ de G1: 2.000 · 1,03⁴ = 2.251,02 €.)

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/unit/finan/rentas-variable-steps.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement** `variableSteps.ts`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/unit/finan/rentas-variable-steps.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

`git commit -m "Rentas variables: paso a paso de términos y factor"`

### Task 6: Catálogo

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`
- Test: `tests/unit/finan/catalog.test.ts`

**Interfaces:**
- Consumes: `buildVariableExercise`, `generateVariable`, `termsStep` y `variableFactorStep`.
- Produces: estas 8 entradas del bloque `rentas`, después de las 10 de las rentas constantes y en este orden.

| Id | Nivel | Título | Descripción |
|---|---|---|---|
| `rentas.variable.terminos` | paso | Los términos de una renta variable | Calcular a₂, a₃ y el último término de rentas en progresión aritmética y geométrica. |
| `rentas.variable.factor` | paso | El factor de una renta variable | El tipo del período y el factor de la fórmula de una renta aritmética o geométrica. |
| `rentas.variable.actual.guiado` | guiado | Valor actual de una renta variable, guiado | Las piezas de la fórmula y el valor actual, con pistas. |
| `rentas.variable.final.guiado` | guiado | Valor final de una renta variable, guiado | Las piezas de la fórmula y el valor final, con pistas. |
| `rentas.variable.primero.guiado` | guiado | Primer término de una renta variable, guiado | Despejar el primer pago de la fórmula, con pistas. |
| `rentas.variable.actual` | examen | Valor actual de una renta variable | El valor actual de una renta variable, como en el examen. |
| `rentas.variable.final` | examen | Valor final de una renta variable | El valor final de una renta variable, como en el examen. |
| `rentas.variable.primero` | examen | Primer término de una renta variable | El primer pago de una renta variable, como en el examen. |

- [ ] **Step 1: Write the failing test**

```ts
test('rentas variables en el catálogo', () => {
  const ids = CATALOG.filter((e) => e.block === 'rentas').map((e) => e.id);
  expect(ids.slice(10)).toEqual(['rentas.variable.terminos', 'rentas.variable.factor', 'rentas.variable.actual.guiado',
    'rentas.variable.final.guiado', 'rentas.variable.primero.guiado', 'rentas.variable.actual', 'rentas.variable.final', 'rentas.variable.primero']);
  for (const id of ids.slice(10)) {
    const ex = findEntry(id)!.generate(7, DEFAULT_SETTINGS);
    expect(ex.exerciseId).toBe(id);
    expect(ex.sheet.cells.length).toBeGreaterThan(0);
  }
  expect(findEntry('rentas.variable.actual')!.generate(7, DEFAULT_SETTINGS).version).toBe(1);
});
```

Si el catálogo tiene pruebas que cuentan los ejercicios o comparan la lista entera de ids, actualízalas.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/unit/finan/catalog.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**
- Añade `variableEntries()` a `rentasEntries()`, después de las constantes.
- Actualiza el comentario: «Ejercicios de rentas: 6 paso a paso, 6 guiados y 6 de examen».

- [ ] **Step 4: Run the whole unit suite**

Run: `npm test && npx tsc -p tsconfig.app.json --noEmit && npm run lint`
Expected: todo en verde.
- Los trofeos «Rentista» y «bloque completado» cuentan las variables sin tocarlos, porque van por bloque.
- Si una prueba de trofeos compara la lista exacta de ejercicios del bloque, actualízala.

- [ ] **Step 5: Commit**

`git commit -m "Rentas variables en el catálogo"`

### Task 7: Módulos PIAC y GF con sus valores por defecto

**Files:**
- Modify: `src/lib/format.ts`, para que `AVAILABLE_MODULES = MODULES` (`['oagt', 'piac', 'gf']`)
- Create: `supabase/migrations/20261230000001_finan_module_defaults.sql`
- Create: `supabase/tests/database/27_finan_module_defaults.test.sql`
- Test: `tests/unit/format.test.ts`
- Test: `tests/unit/moduleDefaults.test.ts` (nuevo)
- Test: `tests/unit/CreateGroupDialog.test.tsx`
- Test: `tests/unit/ModuleDefaultsPage.test.tsx`
- Test: `tests/integration/moduleDefaults.test.ts` (nuevo)

**Interfaces:**
- Consumes: `CATALOG` (Task 6).
- Produces:
  - el nivel `superior` en los grupos de PIAC y GF;
  - el JSON de `open` (y de `rentas.progressions`) en `module_exercise_defaults`, para `oagt`, `piac` y `gf`.

**Migración:**
1. Cambia `public.assign_group_number()`, el trigger BEFORE INSERT que ya asigna el número. Además del número, pone `new.level := case when new.module = 'oagt' then 'medio' else 'superior' end`.
2. Rellena `module_exercise_defaults` con `update public.module_exercise_defaults set settings = '<json>'::jsonb where module = '<m>' and settings = '{}'::jsonb;` para cada módulo:
   - **oagt:** `{"open": [todos los ids del catálogo que no empiezan por "rentas.variable."]}`;
   - **piac:** `{"open": [ids de los bloques capitalizacion, presupuesto y cuentas]}`;
   - **gf:** `{"open": [ids de los bloques capitalizacion, rentas (los 18) y prestamos], "rentas": {"progressions": ["aritmetica", "geometrica"]}}`.

   Los ids se escriben en el orden del catálogo. Los ajustes que no se mencionan quedan por defecto, porque `parseSettings` los rellena.
3. No toca `group_exercise_settings` de los grupos que ya existen.

- [ ] **Step 1: Write the failing tests**

`tests/unit/moduleDefaults.test.ts` lee el SQL de la migración y saca el JSON de cada `update ... where module = '<m>'`:

```ts
test('las listas de la migración coinciden con el catálogo', () => {
  const ids = (blocks: string[]) => CATALOG.filter((e) => blocks.includes(e.block)).map((e) => e.id);
  expect(open('oagt')).toEqual(CATALOG_IDS.filter((id) => !id.startsWith('rentas.variable.')));
  expect(open('piac')).toEqual(ids(['presupuesto', 'capitalizacion', 'cuentas']));
  expect(open('gf')).toEqual(ids(['capitalizacion', 'rentas', 'prestamos']));
  expect(parseSettings(json('gf'), CATALOG_IDS).rentas.progressions).toEqual(['aritmetica', 'geometrica']);
});
```

(`ids(...)` sigue el orden del catálogo, no el de la lista de bloques.)

Otras pruebas:
- **`format.test.ts`:** `expect(AVAILABLE_MODULES).toEqual(['oagt', 'piac', 'gf'])`.
- **`CreateGroupDialog.test.tsx`:**
  - el diálogo muestra un botón por módulo (OAGT, PIAC y GF), con el texto de `moduleName`;
  - al elegir GF, `createGroup` recibe `module: 'gf'`;
  - la pista dice «GF 1».
- **`ModuleDefaultsPage.test.tsx`:** el selector de módulo tiene las tres opciones.
- **pgTAP, archivo 27:**
  - un grupo insertado con `module = 'gf'` y `level = 'medio'` queda con `level = 'superior'`;
  - uno de `oagt`, con `medio`;
  - `group_exercise_settings.settings->'open'` del grupo de PIAC contiene `"capitalizacion.simple"` y no contiene `"rentas.actual"` ni `"prestamos.cuadro"`;
  - el de GF contiene `"rentas.variable.actual"`;
  - el de OAGT no contiene `"rentas.variable.actual"` y sí `"rentas.actual"`.
- **Integración:**
  - `createGroup({ module: 'piac', … })` devuelve `level: 'superior'`;
  - `getGroupSettings(groupId)` da `open` sin ninguna entrada de rentas ni de préstamos.

- [ ] **Step 2: Run the tests to verify they fail**

Run:
```
npx vitest run tests/unit/format.test.ts tests/unit/moduleDefaults.test.ts tests/unit/CreateGroupDialog.test.tsx tests/unit/ModuleDefaultsPage.test.tsx
cd /home/user/finan-rey && npx supabase db reset && npx supabase test db
```
Expected: FAIL. La migración no existe y `AVAILABLE_MODULES` vale `['oagt']`.

- [ ] **Step 3: Implement** la migración y el cambio en `format.ts`. Revisa que `CreateGroupDialog` y `ModuleDefaultsPage` ya muestran los selectores cuando hay más de un módulo.

- [ ] **Step 4: Run the tests to verify they pass**

Run:
```
npx vitest run tests/unit && npx supabase db reset && npx supabase test db && npm run test:integration
```
Expected: todo en verde.
- Antes, levanta la pila local con `bash /tmp/claude-0/s/329372111447/scratchpad/up.sh` y reinicia las funciones.
- Las pruebas de integración que crean grupos de OAGT siguen igual. Si alguna espera `open: []` en un grupo nuevo, actualízala: ahora OAGT nace con todo abierto.

- [ ] **Step 5: Commit**

`git commit -m "Módulos PIAC y GF: se pueden crear, con su nivel y su temario abierto por defecto"`

### Task 8: Prueba en el navegador y comprobación final

**Files:**
- Modify: `tests/e2e/rentas.spec.ts`, siguiendo el patrón de las pruebas que ya tiene.

- [ ] **Step 1: Write the e2e test**

Un estudiante de un grupo de GF recién creado:
1. Ve «Valor actual de una renta variable, guiado» en su Inicio.
2. Lo abre a 360 px de ancho con `?semilla=` fija.
3. Rellena las casillas con la solución, calculada en la prueba con `solveSheet` a partir de `findEntry(id).generate(semilla, ajustes)`.
4. Ve todas las casillas en verde.

Además, el profesor o la profesora:
- crea un grupo de GF desde el diálogo y ve el código «GF 1»;
- en «Bloques y ajustes», la opción «Progresión geométrica» está marcada.

- [ ] **Step 2: Run it**

Run: `npm run e2e -- --trace off --reporter=line`
Expected: todas las pruebas en verde, también las que ya existían.

- [ ] **Step 3: Comprobación completa**

Run:
```
npx tsc -p tsconfig.app.json --noEmit && npm run lint && npm test && npm run build
npx supabase db reset && npx supabase test db && npm run test:integration
```
Expected: tsc sin errores, lint sin errores, todas las pruebas en verde y build correcto.

- [ ] **Step 4: Commit**

`git commit -m "Rentas variables: prueba en el navegador"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Aplicar la migración en producción: `NODE_USE_ENV_PROXY=1 SUPABASE_ACCESS_TOKEN=sbp_000… node scripts/supabase-apply.mjs ogqvwxwxykagtcmllqvx`, primero con `--dry-run`.
- Desplegar las funciones `exam-start`, `exam-submit`, `practice-submit` y `game-submit`, que usan el catálogo compartido.
- Publicar la web.
- **Ojo con OAGT en producción:** sus valores del centro están vacíos (`{}`). Con la migración, los grupos nuevos de OAGT nacerán con todos los ejercicios abiertos, salvo las rentas variables. Es lo decidido en el diseño (apartado 3).
