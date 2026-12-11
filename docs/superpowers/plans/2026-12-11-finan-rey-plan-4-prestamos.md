# Finan-Rey · Plan 4: préstamos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El alumnado practica los préstamos (tipo del período, término, cuadro de amortización en los sistemas francés, italiano, americano y de reembolso único, carencia, amortización anticipada, tipo variable, TAE y CEA, y comparación de ofertas) en tres niveles, con corrección con arrastre, explicación de los fallos típicos y «Ver cómo se calcula». El profesorado abre los ejercicios y elige las variantes del bloque.

**Architecture:** Sigue el patrón de las cuentas (plan 3). Hay un modelo puro del préstamo (`loans/model.ts`) que calcula el tipo del período, el término y el cuadro fila a fila redondeando cada casilla, más las operaciones sobre un préstamo (anticipada, revisión del tipo, TAE y CEA, ofertas). Un generador con semilla inventa préstamos razonables y una hoja de casillas por nivel añade su ayuda. El motor gana dos piezas comunes: una tolerancia propia por casilla (para los tipos finales con 2 decimales) y un módulo `finance.ts` con las fórmulas financieras sin redondear (tipo equivalente, valor actual de una renta, tipo de rendimiento por bisección).

**Tech Stack:** React 19, TypeScript, Vite, Vitest + Testing Library, Supabase (Postgres, RLS, pgTAP), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-finan-rey-design.md` (apartados 3, 3.5, 3.6, 3.7, 4, 4.1, 5, 10.4). Planes anteriores: plan 1 (motor), plan 2 (`exercise.ts`, `catalog.ts`, `settings.ts`, pantalla de práctica, «Bloques y ajustes») y plan 3 (`accounts/`, casillas `date` y `blankIsZero`, `withGiven` en la ayuda).

**Hoja de ruta:** después de este plan, capitalización y descuento (bloque 2) y rentas (bloque 4), cuando la responsable facilite sus ejemplos resueltos de clase; después, exámenes y nota.

## Global Constraints

- Interfaz en español de España, con lenguaje inclusivo (alumnado, profesorado, Administración).
- Colores (spec 9): azul oscuro `#0F2A4D`, azul `#1B5EAB`, fondo `#F3F5F8`, dorado `#E3B341`. El verde solo marca casilla correcta; el rojo, casilla mal o importe negativo.
- Importes en céntimos enteros, redondeados al céntimo con el medio céntimo hacia arriba (`roundCents`). Tolerancia ±1 céntimo.
- El motor no usa `Math.random`, `Date.now` ni el entorno. Misma semilla y mismos ajustes → mismo ejercicio. Los archivos de `_shared/finan/` no tienen dependencias y se importan con extensión `.ts`.
- Nombres (spec 3.5), siempre estos y nunca «cuota» a secas: **término amortizativo** (aⱼ), **cuota de interés** (Iⱼ), **capital amortizado en el período** (Aⱼ), **total amortizado** (Mⱼ), **capital vivo o pendiente** (Cⱼ). Columnas del cuadro, en este orden: «Período», «Término amortizativo», «Cuota de interés», «Capital amortizado en el período», «Total amortizado», «Capital vivo o pendiente», con la fila 0 (capital inicial) como dato y una fila de totales.
- Redondeo (spec 4.1):
  - cada casilla se redondea al céntimo y la fila siguiente usa el valor redondeado: Iⱼ = Cⱼ₋₁ × i; Aⱼ = aⱼ − Iⱼ; Mⱼ = Mⱼ₋₁ + Aⱼ; Cⱼ = Cⱼ₋₁ − Aⱼ;
  - los factores que no se escriben ((1 + i)ⁿ, el valor actual de la renta) no se redondean;
  - el **último término se ajusta** para que el capital vivo quede en 0,00: Aₙ = Cₙ₋₁ y aₙ = Aₙ + Iₙ;
  - el **tipo del período** se pide en tanto por ciento con **4 decimales** (tolerancia ±0,0001); iₖ = (1 + i)^(1/k) − 1 si se da el efectivo anual, iₖ = jₖ / k si se da el TIN;
  - **todo lo que se calcula con el tipo del período se acepta con el tipo exacto o con el que ha escrito el alumno** (redondeado);
  - TAE, CEA y efectivos anuales de una comparación: tanto por ciento con **2 decimales**, tolerancia ±0,005; son resultados finales.
- Períodos: hasta 12 filas en el cuadro, contando las de carencia (spec 3.5). Por defecto, 6 (spec 3.6, «cuadros de 4 a 6 períodos»).
- **Sin referencias a libros de texto.** Ni el código, ni los enunciados, ni las pruebas, ni la documentación nombran un libro ni copian sus ejemplos. Los ejemplos de las pruebas son propios (empresas, bancos, importes y tipos inventados) y están resueltos aparte en este plan.
- **Criterio didáctico** (mejoras sobre la presentación habitual):
  - la fila de totales comprueba el cuadro: en los sistemas sin carencia total, total de términos = total de cuotas de interés + capital inicial, y «Ver cómo se calcula» de esa casilla lo dice;
  - el tipo del período explica el porqué de cada fórmula: con el efectivo anual hay que capitalizar (no se divide), con el TIN se divide entre k porque el TIN ya es proporcional;
  - el último término tiene una pista propia: «Es el capital vivo que queda más su cuota de interés: por los redondeos puede diferir unos céntimos del término constante»;
  - en la anticipada, «Ver cómo se calcula» del capital vivo enseña las dos formas (por el cuadro y con la fórmula) y por qué pueden diferir 1–3 céntimos;
  - en la TAE, el enunciado dice que se resuelve con la función TASA de la hoja de cálculo o con la calculadora, y la pista enseña qué flujos meter.
- Niveles (spec 3.6): en «Como en el examen» no hay pistas, explicaciones ni «Ver cómo se calcula».
- Sin servicios de pago.

## Ejemplos propios resueltos (fuente de verdad de las pruebas)

Calculados aparte, redondeando cada casilla al céntimo como en papel. Todos los datos son inventados.

**A · Francés.** Talleres Arbeyal, S. L.; 20.000 €; TIN 8 % con pagos trimestrales; 6 trimestres. i₄ = 2,0000 %; a = 3.570,52 €.

| k | aₖ | Iₖ | Aₖ | Mₖ | Cₖ |
|---|---|---|---|---|---|
| 1 | 3.570,52 | 400,00 | 3.170,52 | 3.170,52 | 16.829,48 |
| 2 | 3.570,52 | 336,59 | 3.233,93 | 6.404,45 | 13.595,55 |
| 3 | 3.570,52 | 271,91 | 3.298,61 | 9.703,06 | 10.296,94 |
| 4 | 3.570,52 | 205,94 | 3.364,58 | 13.067,64 | 6.932,36 |
| 5 | 3.570,52 | 138,65 | 3.431,87 | 16.499,51 | 3.500,49 |
| 6 | 3.570,50 | 70,01 | 3.500,49 | 20.000,00 | 0,00 |
| Total | 21.423,10 | 1.423,10 | 20.000,00 | | |

**B · Italiano.** Hornos Castrillón, S. L.; 30.000 €; efectivo anual 6 % con pagos semestrales; 5 semestres. i₂ = 2,9563 %; A = 6.000,00 €. Términos: 6.886,89 · 6.709,51 · 6.532,13 · 6.354,76 · 6.177,38. Cuotas de interés: 886,89 · 709,51 · 532,13 · 354,76 · 177,38. Totales: 32.660,67 · 2.660,67 · 30.000,00.

**C · Americano.** 15.000 €; TIN 6 % semestral; 4 semestres. i₂ = 3,0000 %; Iₖ = 450,00; términos 450,00 · 450,00 · 450,00 · 15.450,00.

**D · Reembolso único.** 10.000 €; efectivo anual 5 %; 3 años. Intereses devengados 500,00 · 525,00 · 551,25; capital debido 10.500,00 · 11.025,00 · 11.576,25; término único al final: 11.576,25.

**E · Carencia parcial.** El préstamo A con 2 trimestres de carencia parcial delante: filas 1–2 con aₖ = Iₖ = 400,00, Aₖ = 0, Mₖ = 0 y Cₖ = 20.000,00; filas 3–8, las del cuadro A.

**F · Carencia total.** El préstamo A con 2 trimestres de carencia total: filas 1–2 con aₖ = 0, Iₖ = 400,00 y 408,00 (se suman al capital), Aₖ = 0, Mₖ = 0, Cₖ = 20.400,00 y 20.808,00. Después, francés sobre 20.808,00: a = 3.714,77; cuotas de interés 416,16 · 350,19 · 282,90 · 214,26 · 144,25 · 72,84; último término 3.714,75. Totales: 22.288,60 · 2.288,60 · 20.808,00.

**G · Amortización anticipada.** El préstamo A; justo después de pagar el 3.er término, se entregan 5.000 € con una comisión del 1 % sobre lo cancelado.
- Capital vivo: 10.296,94 por el cuadro; 10.296,96 con Cⱼ = a · [1 − (1 + i)^−(n−j)] / i. Las dos valen.
- Comisión 50,00; importe pagado 5.050,00; nuevo capital vivo 5.296,94.
- Manteniendo el plazo (3 trimestres): nuevo término 1.836,74; cuotas de interés 105,94 · 71,32 · 36,01; último término 1.836,73.
- Manteniendo el término (3.570,52): el plazo baja a 2 trimestres (n = 1,52 → 2); cuotas de interés 105,94 · 36,65; último término 1.869,01.
- Total: comisión 102,97 (1 % de 10.296,94 o de 10.296,96); importe pagado 10.399,91 (o 10.399,93).

**H · Tipo variable.** Reformas Sobrescobio, S. L.; 18.000 €; 8 semestres; TIN 4 % el primer año; revisión después del 2.º semestre con euríbor 3,10 % + diferencial 1,25 %.
- a = 2.457,18; cuotas de interés 360,00 · 318,06; C₂ = 13.763,70.
- Nuevo TIN 4,35 %; nuevo i₂ = 2,1750 %; nuevo término 2.471,71 para 6 semestres; cuotas de interés 299,36 · 252,11 · 203,84 · 154,51 · 104,11 · 52,61; último término 2.471,69.

**I · TAE y CEA.** 12.000 €; TIN 6 % con pagos mensuales; 12 meses; comisión de apertura 1 %; gastos de notaría 150 €.
- i₁₂ = 0,5000 %; a = 1.032,80; importe neto para la TAE 11.880,00; TAE 8,18 %.
- Importe neto para el CEA 11.730,00; CEA 10,78 %.

**J · Comparar ofertas.** Oferta 1: TIN 5,40 % con pagos mensuales → efectivo anual 5,54 %. Oferta 2: efectivo anual 5,50 %. Conviene la oferta 2.

## Review Focus

1. **El alumno usa el tipo redondeado a 4 decimales en todo el cuadro** (12 filas mensuales): cada casilla se acepta con su tipo y su capital anterior, y nada sale «mal» solo por no usar el tipo exacto. Prueba en la tarea 6.
2. **El último término:** quien escribe el término constante en la última fila tiene su fallo explicado, y quien redondea distinto 1–3 céntimos a lo largo del cuadro llega a capital vivo 0,00 con arrastre, sin penalizar dos veces. Prueba en la tarea 6.
3. **Carencia que empuja el cuadro por encima de 12 filas:** el generador nunca pasa de 12 filas en total, y con carencia total el capital vivo crece en las filas de carencia sin que ninguna casilla sea negativa. Prueba en la tarea 4.
4. **Anticipada manteniendo el término cuando el nuevo plazo sale entero o cuando lo que queda es menos de un término** (n′ ≤ 1): el cuadro tiene las filas justas y el último término se ajusta. Prueba en la tarea 3.
5. **TAE sin comisiones** (sale el efectivo anual) y **TAE en el límite de la tolerancia** (8,175 y 8,185 frente a 8,18): se aceptan los dos extremos y no 8,19. Prueba en la tarea 1 y en la tarea 8.

---

### Task 1: Motor: tolerancia por casilla y fórmulas financieras

**Files:**
- Modify: `supabase/functions/_shared/finan/sheet.ts`, `supabase/functions/_shared/finan/exercise.ts`
- Create: `supabase/functions/_shared/finan/finance.ts`
- Modify: `src/exercises/core.ts`, `tsconfig.app.json` (incluye `loans/*.ts`)
- Test: `tests/unit/finan/sheet.test.ts`, `tests/unit/finan/finance.test.ts`

**Interfaces:**
- Produces:
  - `CellSpec.tolerance?: number`: si está, sustituye a `tolerance(kind)` en `gradeSheet` y en `diagnose`;
  - `finance.ts` (tipos en tanto por uno, sin redondear):
    - `periodRateFromEffective(i: number, k: number): number` = (1 + i)^(1/k) − 1;
    - `periodRateFromNominal(j: number, k: number): number` = j / k;
    - `effectiveFromPeriod(ik: number, k: number): number` = (1 + ik)^k − 1;
    - `annuityFactor(i: number, n: number): number` = (1 − (1 + i)^−n) / i (con i = 0, n);
    - `irr(principal: number, payments: number[]): number`: el tipo del período que iguala `principal` con el valor actual de `payments` (pagos al final de cada período), por bisección entre 0 y 1 hasta 1e−12; lanza si no hay solución en ese intervalo;
    - `ratePct4(x: number): number`: tanto por uno → tanto por ciento redondeado a 4 decimales (`0.0295630141` → `2.9563`).
  - `core.ts` reexporta `finance.ts`.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
// sheet.test.ts
test('tolerancia propia: un tipo final con 2 decimales acepta ±0,005', () => {
  const sheet = { cells: [{ id: 'tae', kind: 'rate' as const, deps: [], tolerance: 0.005, compute: () => 8.1781 }] };
  for (const ok of ['8,18', '8,177', '8,1831']) expect(gradeSheet(sheet, { tae: ok }).cells.tae.status, ok).toBe('ok');
  expect(gradeSheet(sheet, { tae: '8,19' }).cells.tae.status).toBe('wrong');
});
// finance.test.ts
test('tipo del período', () => {
  expect(ratePct4(periodRateFromEffective(0.06, 2))).toBe(2.9563);
  expect(ratePct4(periodRateFromNominal(0.08, 4))).toBe(2);
  expect(effectiveFromPeriod(0.054 / 12, 12)).toBeCloseTo(0.0553568, 6);
});
test('valor actual de una renta unitaria', () => {
  expect(annuityFactor(0.02, 6)).toBeCloseTo(5.6014309, 6);
  expect(annuityFactor(0, 5)).toBe(5);
});
test('tipo de rendimiento: TAE del ejemplo I', () => {
  const im = irr(11880, Array(12).fill(1032.8));
  expect(Math.round(effectiveFromPeriod(im, 12) * 10000) / 100).toBe(8.18);
  const ic = irr(11730, Array(12).fill(1032.8));
  expect(Math.round(effectiveFromPeriod(ic, 12) * 10000) / 100).toBe(10.78);
  expect(() => irr(20000, [100, 100])).toThrow();
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/sheet.test.ts tests/unit/finan/finance.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar**

`gradeSheet` y `diagnose` usan `c.tolerance ?? tolerance(c.kind)`. `ExerciseView` no cambia.

- [ ] **Step 4: Ejecutar todo**

Run: `npm test && npm run lint && npm run build`
Expected: PASS, lint 0, build 0.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Tolerancia por casilla y fórmulas financieras"
```

---

### Task 2: Ajustes del bloque de préstamos

**Files:**
- Modify: `supabase/functions/_shared/finan/settings.ts`
- Test: `tests/unit/finan/settings.test.ts`

**Interfaces:**
- Produces:
  - `type LoanSystem = 'frances' | 'italiano' | 'americano' | 'unico'`; `LOAN_SYSTEMS` en ese orden;
  - `type Frequency = 'mensual' | 'trimestral' | 'semestral'`; `FREQUENCIES`; `FREQUENCY_K: Record<Frequency, number>` = 12, 4, 2;
  - `type PrepaymentKind = 'plazo' | 'termino' | 'total'`; `PREPAYMENT_KINDS`;
  - `type LoansSettings = { systems: LoanSystem[]; rateGiven: 'efectivo' | 'nominal' | 'ambos'; frequencies: Frequency[]; periods: number; carencia: 'no' | 'parcial' | 'total' | 'ambas'; prepayment: PrepaymentKind[]; commission: boolean }`;
  - `GroupSettings.loans`; `DEFAULT_SETTINGS.loans = { systems: LOAN_SYSTEMS, rateGiven: 'ambos', frequencies: FREQUENCIES, periods: 6, carencia: 'no', prepayment: PREPAYMENT_KINDS, commission: true }`;
  - `parseSettings`: `periods` entero de 4 a 12; las listas se filtran a los valores conocidos y, si quedan vacías, toman el valor por defecto (un préstamo necesita al menos un sistema y una frecuencia).

Decisiones:
- comparar ofertas se hace por el tipo efectivo anual, no por el término: es lo que vale para ofertas con plazos o frecuencias distintos;
- el cuadro nunca pasa de 12 filas (spec 3.5); los préstamos de muchos pagos con cuadro parcial («hasta la revisión») quedan para cuando se pida.

Los sistemas y las frecuencias son listas, no un valor, porque el profesorado suele abrir varios a la vez; el generador elige al azar entre los marcados. Sin migración: los JSON sin `loans` se leen con los valores por defecto.

- [ ] **Step 1: Escribir la prueba que falla**

```ts
test('ajustes de préstamos: por defecto, valores válidos y listas vacías', () => {
  expect(parseSettings({}).loans).toEqual(DEFAULT_SETTINGS.loans);
  const s = parseSettings({ loans: { systems: ['italiano', 'otro'], rateGiven: 'nominal', frequencies: ['mensual'], periods: 12, carencia: 'total', prepayment: ['total'], commission: false } }).loans;
  expect(s).toEqual({ systems: ['italiano'], rateGiven: 'nominal', frequencies: ['mensual'], periods: 12, carencia: 'total', prepayment: ['total'], commission: false });
  for (const periods of [3, 13, 6.5, '6']) expect(parseSettings({ loans: { periods } }).loans.periods).toBe(6);
  expect(parseSettings({ loans: { systems: [], frequencies: [], prepayment: [] } }).loans).toEqual(DEFAULT_SETTINGS.loans);
});
```

- [ ] **Step 2: Ejecutar y ver que falla**

Run: `npx vitest run tests/unit/finan/settings.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Ejecutar**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Ajustes del bloque de préstamos"
```

---

### Task 3: Modelo del préstamo: tipo, término y cuadro

**Files:**
- Create: `supabase/functions/_shared/finan/loans/model.ts`
- Create: `tests/unit/finan/exampleLoans.ts` (exporta `e` y los préstamos `A`–`I` de este plan como `Loan`, y las ofertas `J1` y `J2` como `Offer`; F es A con `carencia: { kind: 'total', periods: 2 }`, E con `'parcial'`)
- Test: `tests/unit/finan/loans-model.test.ts`

**Interfaces:**
- Consumes: `finance.ts` (tarea 1); `LoanSystem`, `Frequency`, `FREQUENCY_K` (tarea 2).
- Produces:
  - `type RateGiven = { kind: 'efectivo' | 'nominal'; pct: number }` (tanto por ciento anual: efectivo anual o TIN);
  - `type Carencia = { kind: 'parcial' | 'total'; periods: number } | null`;
  - `type Loan = { company: string; bank: string; principal: Cents; rate: RateGiven; frequency: Frequency; periods: number; system: LoanSystem; carencia: Carencia }` (`periods` sin contar la carencia);
  - `type LoanRow = { k: number; term: Cents; interest: Cents; amortized: Cents; total: Cents; capital: Cents }`;
  - `periodRate(l: Loan): number` (tanto por uno, exacto);
  - `frenchTerm(capital: Cents, i: number, n: number): Cents` = `roundCents(capital × i / (1 − (1 + i)^−n))`;
  - `amortizationRows(l: Loan, i?: number): LoanRow[]` con el tipo dado (por defecto el exacto): primero las filas de carencia y después las del sistema; el último término se ajusta;
  - `frenchRowsFrom(capital: Cents, i: number, n: number, term?: Cents): LoanRow[]` (filas numeradas desde 1; con `term`, el plazo es el que haga falta y el último término se ajusta: lo usa la anticipada manteniendo el término);
  - `remainingCapital(rows: LoanRow[], j: number): Cents` (Cⱼ por el cuadro) y `remainingByFormula(term: Cents, i: number, left: number): Cents` (por la fórmula).

Reglas por sistema (sobre el capital que queda después de la carencia, C):
- francés: aₖ = `frenchTerm(C, i, n)`; Iₖ = Cₖ₋₁ × i; Aₖ = aₖ − Iₖ;
- italiano: Aₖ = `roundCents(C / n)`; aₖ = Aₖ + Iₖ;
- americano: Aₖ = 0 y aₖ = Iₖ hasta la última fila, en la que Aₙ = C;
- reembolso único: Iₖ = Cₖ₋₁ × i se suma al capital (Cₖ = Cₖ₋₁ + Iₖ), aₖ = 0, Aₖ = 0, Mₖ = 0; en la última fila aₙ = Cₙ₋₁ + Iₙ, Aₙ = Cₙ₋₁ + Iₙ, Mₙ = Aₙ y Cₙ = 0 (se devuelven a la vez principal e intereses);
- carencia parcial: aₖ = Iₖ, Aₖ = 0; carencia total: aₖ = 0, Iₖ se suma al capital (como el reembolso único).

- [ ] **Step 1: Escribir las pruebas que fallan**

Una prueba por ejemplo (A, B, C, D, E, F), comparando todas las filas con las tablas de arriba (`expect(rows).toEqual([...])` con `e(…)` de `exampleLoans.ts`), y además:

```ts
test('el tipo del período del ejemplo B', () => expect(ratePct4(periodRate(B))).toBe(2.9563));
test('con el tipo redondeado (2,9563 %) el cuadro italiano sale igual', () => {
  expect(amortizationRows(B, 0.029563)).toEqual(amortizationRows(B));
});
test('reembolso único: capital debido y término al final', () => {
  expect(amortizationRows(D).map((r) => [r.interest, r.capital, r.term])).toEqual(
    [[e(500), e(10500), 0], [e(525), e(11025), 0], [e(551.25), 0, e(11576.25)]]);
});
test('capital vivo del ejemplo A tras el 3.er término: cuadro y fórmula', () => {
  const rows = amortizationRows(A);
  expect(remainingCapital(rows, 3)).toBe(e(10296.94));
  expect(remainingByFormula(e(3570.52), 0.02, 3)).toBe(e(10296.96));
});
test('frenchRowsFrom con término fijo: el plazo justo y el último ajustado', () => {
  const rows = frenchRowsFrom(e(5296.94), 0.02, 3, e(3570.52));
  expect(rows.map((r) => r.term)).toEqual([e(3570.52), e(1869.01)]);
  expect(rows.at(-1)!.capital).toBe(0);
  // lo que queda es menos de un término: una sola fila
  expect(frenchRowsFrom(e(3000), 0.02, 3, e(3570.52)).map((r) => r.term)).toEqual([e(3060)]);
  // plazo exacto: 2 términos de 3.570,52 sobre su valor actual
  expect(frenchRowsFrom(e(6932.36), 0.02, 2, e(3570.52))).toHaveLength(2);
});
test('las filas de cualquier sistema cuadran', () => {
  for (const l of [A, B, C, D, E, F]) {
    const rows = amortizationRows(l);
    expect(rows.at(-1)!.capital, l.company).toBe(0);
    expect(rows.every((r) => r.term >= 0 && r.interest >= 0 && r.amortized >= 0 && r.capital >= 0)).toBe(true);
  }
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/loans-model.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `loans/model.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Modelo del préstamo: tipo, término y cuadro"
```

---

### Task 4: Operaciones sobre un préstamo y generador

**Files:**
- Modify: `supabase/functions/_shared/finan/loans/model.ts`
- Create: `supabase/functions/_shared/finan/loans/scenario.ts`
- Test: `tests/unit/finan/loans-model.test.ts`, `tests/unit/finan/loans-scenario.test.ts`

**Interfaces:**
- Consumes: tarea 3; `COMPANIES` (presupuesto) y `BANKS` (cuentas).
- Produces:
  - `type Prepayment = { after: number; kind: PrepaymentKind; amount: Cents; commissionPct: number }` (`amount` no se usa con `'total'`);
  - `prepay(l: Loan, p: Prepayment): { capital: Cents; capitalFormula: Cents; commission: Cents; paid: Cents; newCapital: Cents; newTerm: Cents | null; rows: LoanRow[] }` (solo para el francés; comisión sobre lo cancelado; con `'plazo'`, nuevo término para los períodos que quedan; con `'termino'`, mismo término y `frenchRowsFrom` con él; con `'total'`, `newCapital = 0` y `rows = []`);
  - `type Revision = { after: number; euriborPct: number; spreadPct: number }`;
  - `revise(l: Loan, r: Revision): { before: LoanRow[]; capital: Cents; newNominalPct: number; newRate: number; newTerm: Cents; after: LoanRow[] }` (francés con TIN; el nuevo tipo del período = (euríbor + diferencial) / k);
  - `costRates(l: Loan, openingPct: number, thirdParty: Cents): { term: Cents; netTae: Cents; netCea: Cents; taePct: number; ceaPct: number }` (francés; `taePct` y `ceaPct` en tanto por ciento sin redondear);
  - `type Offer = { rate: RateGiven; frequency: Frequency }`; `offerEffectivePct(o: Offer): number`;
  - `generateLoan(seed: number, settings: GroupSettings, opts?: { system?: LoanSystem; carencia?: boolean }): Loan`, con `MAX_TRIES = 200`.

Rangos del generador (inventados y razonables):
- principal de 6.000 a 60.000 € en múltiplos de 500;
- TIN o efectivo anual de 3 a 9 % en pasos de 0,05 (se elige el tipo de dato según `rateGiven`; con «ambos», al azar);
- frecuencia entre las marcadas; sistema entre los marcados (o el de `opts.system`);
- períodos = `settings.loans.periods`; con carencia (si `opts.carencia` no es `false` y el ajuste no es «no»), de 1 a 2 períodos y, si pasan de 12 filas en total, se recortan los períodos del sistema;
- banco de `BANKS` y empresa de `COMPANIES`.
- Garantías: todas las casillas del cuadro ≥ 0; en el francés y el italiano, Aₖ > 0 en todas las filas sin carencia; en el reembolso único, como mucho 6 filas (es un cuadro de capital debido).

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('anticipada G: las tres formas', () => {
  const base = { after: 3, amount: e(5000), commissionPct: 1 };
  const plazo = prepay(A, { ...base, kind: 'plazo' });
  expect([plazo.capital, plazo.capitalFormula, plazo.commission, plazo.paid, plazo.newCapital, plazo.newTerm])
    .toEqual([e(10296.94), e(10296.96), e(50), e(5050), e(5296.94), e(1836.74)]);
  expect(plazo.rows.map((r) => r.interest)).toEqual([e(105.94), e(71.32), e(36.01)]);
  expect(plazo.rows.at(-1)!.term).toBe(e(1836.73));
  const termino = prepay(A, { ...base, kind: 'termino' });
  expect(termino.rows.map((r) => r.term)).toEqual([e(3570.52), e(1869.01)]);
  const total = prepay(A, { ...base, kind: 'total' });
  expect([total.commission, total.paid, total.newCapital, total.rows]).toEqual([e(102.97), e(10399.91), 0, []]);
});
test('tipo variable H', () => {
  const r = revise(H, { after: 2, euriborPct: 3.1, spreadPct: 1.25 });
  expect([r.capital, r.newNominalPct, ratePct4(r.newRate), r.newTerm]).toEqual([e(13763.7), 4.35, 2.175, e(2471.71)]);
  expect(r.after.at(-1)!.term).toBe(e(2471.69));
});
test('TAE y CEA del ejemplo I', () => {
  const c = costRates(I, 1, e(150));
  expect([c.term, c.netTae, c.netCea]).toEqual([e(1032.8), e(11880), e(11730)]);
  expect([Math.round(c.taePct * 100) / 100, Math.round(c.ceaPct * 100) / 100]).toEqual([8.18, 10.78]);
  // sin comisiones ni gastos, la TAE es el efectivo anual
  expect(costRates(I, 0, 0).taePct).toBeCloseTo(effectiveFromPeriod(0.005, 12) * 100, 6);
});
test('ofertas J', () => {
  expect(Math.round(offerEffectivePct(J1) * 100) / 100).toBe(5.54);
  expect(offerEffectivePct(J2)).toBe(5.5);
});
// loans-scenario.test.ts
test('500 semillas × ajustes: préstamos razonables', () => {
  // para DEFAULT_SETTINGS, { carencia: 'ambas', periods: 12 }, { frequencies: ['mensual'], rateGiven: 'efectivo' },
  // { systems: ['unico'] }: sistema y frecuencia entre los marcados; filas totales ≤ 12; todas las casillas ≥ 0;
  // capital final 0; Aₖ > 0 fuera de la carencia (francés e italiano); misma semilla → mismo préstamo;
  // reembolso único ≤ 6 filas.
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/loans-model.test.ts tests/unit/finan/loans-scenario.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Anticipada, tipo variable, TAE, ofertas y generador de préstamos"
```

---

### Task 5: Enunciados de los préstamos

**Files:**
- Create: `supabase/functions/_shared/finan/loans/text.ts`
- Test: `tests/unit/finan/loans-text.test.ts`

**Interfaces:**
- Consumes: tareas 3 y 4.
- Produces:
  - `SYSTEM_NAMES: Record<LoanSystem, string>` = «francés (términos constantes)», «italiano (cuotas de amortización constantes)», «americano», «de reembolso único»;
  - `rateText(l: Loan): string` («TIN del 8,00 % con pagos trimestrales» o «tipo efectivo anual del 6,00 %, con pagos semestrales»);
  - `loanStatement(l: Loan): StatementBlock[]` (empresa, banco, importe, tipo, frecuencia, plazo, sistema, carencia; para el reembolso único, «devolverá el principal y los intereses de una vez al final»);
  - `prepaymentText(p: Prepayment): string`, `revisionText(r: Revision): string`, `costText(openingPct: number, thirdParty: Cents): string`.

El enunciado da el plazo en períodos y en años o meses («6 trimestres (un año y medio)») y nunca da el tipo del período ni el término, que calcula el alumnado. Varias redacciones por semilla, elegidas con el `Rng` de la semilla (spec 4).

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('enunciado del ejemplo A', () => {
  const text = loanStatement(A).map((b) => (b.kind === 'text' ? b.text : '')).join(' ');
  for (const s of ['Talleres Arbeyal', '20.000,00 €', 'TIN del 8,00 %', 'trimestrales', '6 trimestres', 'francés']) expect(text).toContain(s);
  expect(text).not.toContain('2,0000');
  expect(text).not.toContain('3.570,52');
});
test('carencia y reembolso único se explican', () => {
  expect(JSON.stringify(loanStatement(F))).toContain('2 trimestres de carencia total');
  expect(JSON.stringify(loanStatement(D))).toContain('de una vez al final');
});
test('no se nombra ningún libro ni editorial', () => {
  // ningún texto generado contiene «libro», «editorial» ni «página»
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/loans-text.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Enunciados de los préstamos"
```

---

### Task 6: Hoja «Como en el examen»: tipo, término y cuadro

**Files:**
- Create: `supabase/functions/_shared/finan/loans/sheet.ts`, `supabase/functions/_shared/finan/loans/help.ts`
- Test: `tests/unit/finan/loans-sheet.test.ts`

**Interfaces:**
- Consumes: tareas 1, 3 y 5; `Exercise`, `CellSpec`, `CellHelp`, `Mistake`, `withGiven` (plan 3).
- Produces:
  - `buildLoanExercise(l: Loan, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise` (el guiado lo completa la tarea 7);
  - ids:
    - `i`: `rate`, tipo del período en %;
    - `a`: `amount`, término constante (solo francés; con carencia, el de después de la carencia);
    - por fila k = 1…N (N = carencia + períodos): `a.k`, `I.k`, `A.k`, `M.k`, `C.k` (`amount`); las que valen 0 en la fila son `blankIsZero` con `weight: 0`;
    - totales: `tot.a`, `tot.I`, `tot.A`;
    - en el reembolso único no hay `A.k` ni `M.k` hasta la última fila (huecos en la tabla);
  - para reutilizar el cuadro en la tarea 8: `type Built = { cells: CellSpec[]; help: Record<string, CellHelp> }` y
    `cuadroSection(b: Built, spec: { prefix: string; rows: LoanRow[]; system: LoanSystem; carencia: Carencia; start: { capital: Cents | string; total: Cents | string }; rate: { exact: number; cell: string }; termCell?: string; totals: boolean }): LayoutTable`,
    que añade a `b` las casillas `${prefix}a.k`… y devuelve la tabla; `start.capital` y `start.total` son un importe dado o el id de la casilla de la que salen (p. ej. `'Cn'` en la anticipada).

Cómo se calcula cada casilla (con los valores del alumno):
- `I.k` = `C.(k−1)` × tipo, y se acepta (`accepts`) con el tipo exacto o con el que ha escrito en `i` (÷ 100); `C.0` es el principal (dato).
- `a` igual: con el tipo exacto o con el escrito.
- Francés: `a.k` = `a` (salvo la última fila, `a.N` = `A.N` + `I.N`); `A.k` = `a.k` − `I.k`; última fila: `A.N` = `C.(N−1)`.
- Italiano: `A.k` = principal ÷ períodos redondeado (última, `C.(N−1)`); `a.k` = `A.k` + `I.k`.
- Americano: `A.k` = 0 y `a.k` = `I.k`; última fila, `A.N` = `C.(N−1)`.
- `M.k` = `M.(k−1)` + `A.k`; `C.k` = `C.(k−1)` − `A.k` (en carencia total y reembolso único, `C.(k−1)` + `I.k`).
- Totales: suma de su columna.
- El orden de las casillas en la hoja sigue las dependencias (en la última fila del francés: `I`, `A`, `a`); el de la tabla, las columnas del cuadro.

Tablas: «Tipo y término» (filas «Tipo de interés del período (%)» y, en el francés, «Término amortizativo») y «Cuadro de amortización» con las columnas de las convenciones, fila 0 con el capital inicial como dato y fila «Total».

Fallos típicos (`help.ts`; ids estables para el mapa de errores):

| Id | Casilla | Valor que delata el fallo |
|---|---|---|
| `tipo-proporcional` | `i` | i ÷ k con el efectivo anual |
| `tipo-equivalente-con-tin` | `i` | (1 + j)^(1/k) − 1 con el TIN |
| `tipo-anual` | `i` | el tipo anual sin pasar al período |
| `tipo-tanto-por-uno` | `i` | el tipo en tanto por uno (0,0200 en vez de 2,0000) |
| `termino-plazo-en-años` | `a` | término con n en años |
| `termino-tipo-anual` | `a` | término con el tipo anual |
| `interes-capital-inicial` | `I.k` (k > 1) | principal × tipo |
| `capital-amortizado-al-reves` | `A.k` | `I.k` − `a.k` |
| `total-sin-acumular` | `M.k` | `A.k` |
| `capital-vivo-sumando` | `C.k` | `C.(k−1)` + `A.k` |
| `ultimo-termino-sin-ajustar` | `a.N` (francés) | el término constante, si difiere |
| `italiano-termino-constante` | `a.k` (italiano) | `A.k` + `I.1` |
| `carencia-total-sin-capitalizar` | `C.k` (carencia total) | `C.(k−1)` |

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
const solved = (l: Loan) => solveSheet(buildLoanExercise(l, 'examen', { seed: 1, exerciseId: 'prestamos.cuadro' }).sheet);
test('cuadro A', () => {
  const t = solved(A);
  expect(t['i']).toBe(2);
  expect(t['a']).toBe(e(3570.52));
  expect([t['I.2'], t['C.3'], t['a.6'], t['tot.a'], t['tot.I']]).toEqual([e(336.59), e(10296.94), e(3570.5), e(21423.1), e(1423.1)]);
});
test('cuadros B, C, D, E y F', () => { /* las cifras de los ejemplos */ });
test('con el tipo redondeado a 4 decimales, todo el cuadro de 12 meses se acepta', () => {
  // préstamo francés de 12 meses con efectivo anual 7 %: el alumno escribe i = ratePct4(...) y calcula a e I.k con
  // ese tipo; gradeSheet → todas 'ok' o 'carried' y nota 10 con carriedWeight 1, ninguna 'wrong'
});
test('último término: el constante se explica; redondear distinto lleva a 0,00 con arrastre', () => {
  // cuadro A con a.6 = '3.570,52' → diagnose 'ultimo-termino-sin-ajustar';
  // con I.2 un céntimo arriba (336,60) y todo lo demás coherente con él: I.2 'ok' (±1 céntimo), C.6 '0,00' 'ok'
});
test('fallos típicos', () => {
  // B con i = 3,0000 → 'tipo-proporcional'; A con i = 2,0201 (o lo que dé (1,08)^(1/4) − 1) → 'tipo-equivalente-con-tin';
  // A con i = 0,02 → 'tipo-tanto-por-uno'; A con a calculado con n = 1,5 → 'termino-plazo-en-años';
  // A con I.2 = 400,00 → 'interes-capital-inicial'; A con M.2 = 3.233,93 → 'total-sin-acumular';
  // A con C.1 = 23.170,52 → 'capital-vivo-sumando'; B con a.2 = 6.886,89 → 'italiano-termino-constante';
  // F con C.2 = 20.000,00 → 'carencia-total-sin-capitalizar'
});
test('casillas en blanco que valen 0 (americano, carencia) no cuentan', () => {
  // C con A.1…A.3 en blanco y el resto bien → nota 10
});
test('100 semillas de cada sistema: se resuelven, todas las casillas tienen etiqueta, ayuda y fallos que solo leen lo que declaran', () => {
  // generateLoan con systems: [s]; showCalc y diagnose no lanzan en ninguna casilla
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/loans-sheet.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `sheet.ts` y `help.ts`**

Etiquetas como «Cuota de interés · período 3», «Tipo de interés del período». Pistas y «Ver cómo se calcula» con los números del alumno («13.595,55 × 2,0000 % = 271,91»), y las del criterio didáctico (totales, último término, porqué del tipo).

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Cuadro de amortización como en el examen"
```

---

### Task 7: Nivel guiado

**Files:**
- Modify: `supabase/functions/_shared/finan/loans/sheet.ts`, `loans/help.ts`
- Test: `tests/unit/finan/loans-guided.test.ts`

**Interfaces:**
- Produces: `buildLoanExercise(l, 'guiado', …)`. Diferencias con el examen:
  - antes de `i`, la casilla `k` (`integer`): pagos al año (12, 4 o 2);
  - en el francés, entre `i` y `a`, la casilla `fa` (`rate`, 4 decimales, tolerancia ±0,0001): valor actual de una renta unitaria, (1 − (1 + i)^−n) / i, con el tipo exacto o con el escrito; `a` se acepta como principal ÷ `fa` del alumno o como el término exacto;
  - en el reembolso único, la casilla `factor` (`rate`): (1 + i)ⁿ;
  - cada casilla tiene pista y «Ver cómo se calcula».

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('guiado A: pagos al año, valor actual de la renta y término', () => {
  const ex = buildLoanExercise(A, 'guiado', { seed: 1, exerciseId: 'prestamos.cuadro.guiado' });
  const t = solveSheet(ex.sheet);
  expect([t['k'], t['i'], t['fa'], t['a']]).toEqual([4, 2, 5.6014, e(3570.52)]);
  // fa escrito 5,6014 → a = 20.000 ÷ 5,6014 = 3.570,51 se acepta; 3.570,52 también
});
test('el examen no tiene k ni fa', () => { /* ids */ });
test('cada casilla tiene pista y «Ver cómo se calcula»', () => { /* A, B, C, D, F */ });
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/loans-guided.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Préstamos: nivel guiado"
```

---

### Task 8: Hojas de anticipada, tipo variable, TAE y ofertas

**Files:**
- Create: `supabase/functions/_shared/finan/loans/operations.ts`
- Modify: `loans/help.ts`
- Test: `tests/unit/finan/loans-operations.test.ts`

**Interfaces:**
- Consumes: tareas 4, 5 y 6 (`cuadroSection` para los cuadros con prefijo `p.` y `r.`).
- Produces (todas `Exercise` de nivel `'examen'`; las tres primeras también sirven para tareas y exámenes):
  - `buildPrepaymentExercise(l: Loan, p: Prepayment, opts)`: casillas `i`, `a`, `Cj` (acepta el valor por el cuadro o por la fórmula, y los dos se explican), `com`, `pago`, `Cn` (nuevo capital), `an` (nuevo término, con `'plazo'`) o `n2` (`integer`, nuevo plazo, con `'termino'`), y el cuadro desde ese período con prefijo `p.` (`p.a.k`, `p.I.k`…). Con `'total'`, sin nuevo cuadro;
  - `buildRevisionExercise(l: Loan, r: Revision, opts)`: casillas `i`, `a`, cuadro hasta la revisión (`a.k`… k ≤ `after`), `Cr` (capital vivo), `tin2` (`rate`, nuevo TIN), `i2` (`rate`), `a2` y el cuadro que queda con prefijo `r.`;
  - `buildCostExercise(l: Loan, openingPct: number, thirdParty: Cents, opts)`: casillas `a`, `netoTae`, `tae` y `netoCea`, `cea` (`rate`, `tolerance: 0.005`);
  - `buildOffersExercise(offers: [Offer, Offer], opts)`: casillas `ef1`, `ef2` (`rate`, `tolerance: 0.005`) y `mejor` (`choice`, opciones «Oferta 1» / «Oferta 2», calculada con los efectivos del alumno).

Fallos típicos nuevos: `comision-sobre-capital-vivo` (`com`, en la parcial), `plazo-original` (`an` calculado con los períodos iniciales), `revision-sin-diferencial` (`tin2` = euríbor), `revision-capital-inicial` (`a2` sobre el principal), `tae-es-el-tin` (`tae` = TIN), `cea-sin-gastos` (`cea` = TAE), `comparar-tin` (`mejor` elegida por el tipo nominal).

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('anticipada G manteniendo el plazo', () => {
  const t = solveSheet(buildPrepaymentExercise(A, { after: 3, kind: 'plazo', amount: e(5000), commissionPct: 1 }, opts).sheet);
  expect([t['Cj'], t['com'], t['pago'], t['Cn'], t['an'], t['p.I.1'], t['p.a.3']])
    .toEqual([e(10296.94), e(50), e(5050), e(5296.94), e(1836.74), e(105.94), e(1836.73)]);
  // Cj = 10.296,96 (fórmula) también 'ok', y com/pago/Cn siguen con arrastre
});
test('anticipada G manteniendo el término y total', () => { /* n2 = 2; p.a.2 = 1.869,01 · com 102,97; pago 10.399,91 */ });
test('tipo variable H', () => { /* Cr 13.763,70; tin2 4,35; i2 2,1750; a2 2.471,71; r.a.6 2.471,69 */ });
test('TAE y CEA I: tolerancia ±0,005', () => {
  // tae: '8,18', '8,175', '8,185' → ok; '8,19' → wrong; '6,00' → 'tae-es-el-tin'; cea = '8,18' → 'cea-sin-gastos'
});
test('ofertas J', () => { /* ef1 5,54; ef2 5,50; mejor = 1 (Oferta 2); si el alumno escribe ef1 = 5,40 elige con sus números (arrastre) */ });
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/loans-operations.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Los cuadros que siguen a la anticipada o a la revisión empiezan en el capital que ha escrito el alumno (`start.capital = 'Cn'` o `'Cr'`) y en un total amortizado que vuelve a 0, con arrastre.

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Préstamos: anticipada, tipo variable, TAE y ofertas"
```

---

### Task 9: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/loans/steps.ts`
- Test: `tests/unit/finan/loans-steps.test.ts`

**Interfaces:**
- Produces (todas `(seed: number, settings: GroupSettings) => Exercise`, nivel `'paso'`, con una función `build…(datos, seed)` de datos fijos cada una):
  - `rateStep` (`prestamos.tipo`, «Tipo de interés del período»): cuatro préstamos con tipo y frecuencia distintos (al menos uno efectivo y uno TIN, aunque el grupo tenga solo uno de los dos); casillas `i.0`…`i.3`;
  - `termStep` (`prestamos.termino`, «Término amortizativo (francés)»): casillas `i`, `a`;
  - `rowStep` (`prestamos.fila`, «Una fila del cuadro»): datos: sistema, tipo del período, `C.(k−1)`, `M.(k−1)` y el término (francés) o el capital amortizado (italiano); casillas `I`, `A` o `a`, `M`, `C`;
  - `systemStep` (`prestamos.sistema`, «¿Qué sistema es?»): cuatro cuadros cortos de 3 filas (dados) y una casilla `choice` por cuadro, `s.0`…`s.3`, con las opciones de `SYSTEM_NAMES`; los cuatro sistemas aparecen una vez cada uno, en orden al azar;
  - `remainingStep` (`prestamos.capitalvivo`, «Capital vivo y amortización anticipada»): francés con término dado; casillas `Cj` (cuadro o fórmula), `com`, `pago`, `Cn`;
  - `costStep` (`prestamos.tae`, «TAE y coste efectivo»): igual que `buildCostExercise` con datos del generador;
  - `offersStep` (`prestamos.ofertas`, «Comparar ofertas»): igual que `buildOffersExercise`.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
const STEPS: Record<string, [(seed: number, s: GroupSettings) => Exercise, string[]]> = {
  'prestamos.tipo': [rateStep, ['i']], 'prestamos.termino': [termStep, ['i', 'a']],
  'prestamos.fila': [rowStep, ['I', 'A', 'a', 'M', 'C']], 'prestamos.sistema': [systemStep, ['s']],
  'prestamos.capitalvivo': [remainingStep, ['Cj', 'com', 'pago', 'Cn']], 'prestamos.tae': [costStep, ['a', 'netoTae', 'tae', 'netoCea', 'cea']],
  'prestamos.ofertas': [offersStep, ['ef1', 'ef2', 'mejor']],
};
// por cada uno: 30 semillas válidas, con ayuda (label y hint), solo sus casillas, showCalc y diagnose sin lanzar
test('una fila con las cifras del ejemplo A (período 3)', () => { /* C.2 13.595,55; M.2 6.404,45; a 3.570,52 → I 271,91; A 3.298,61; M 9.703,06; C 10.296,94 */ });
test('tipo: efectivo 6 % semestral → 2,9563; TIN 8 % trimestral → 2,0000', () => { /* buildRateStep con datos fijos */ });
test('¿Qué sistema es?: los cuatro sistemas, una vez cada uno', () => { /* 30 semillas */ });
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/loans-steps.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `steps.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Préstamos: ejercicios paso a paso"
```

---

### Task 10: Catálogo, bloque abierto y opciones en «Bloques y ajustes»

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`, `src/finan/SettingsEditor.tsx`
- Test: `tests/unit/finan/catalog.test.ts`, `tests/unit/SettingsEditor.test.tsx`, `tests/unit/ExerciseMap.test.tsx`

**Interfaces:**
- Produces:
  - `BLOCKS`: `prestamos` pasa a `ready: true`;
  - `CATALOG`, a continuación de las cuentas y en este orden:

| Id | Nivel | Título | Genera |
|---|---|---|---|
| `prestamos.tipo` | paso | Tipo de interés del período | `rateStep` |
| `prestamos.termino` | paso | Término amortizativo (francés) | `termStep` |
| `prestamos.fila` | paso | Una fila del cuadro | `rowStep` |
| `prestamos.sistema` | paso | ¿Qué sistema es? | `systemStep` |
| `prestamos.capitalvivo` | paso | Capital vivo y amortización anticipada | `remainingStep` |
| `prestamos.tae` | paso | TAE y coste efectivo | `costStep` |
| `prestamos.ofertas` | paso | Comparar ofertas | `offersStep` |
| `prestamos.cuadro.guiado` | guiado | Cuadro de amortización guiado | `buildLoanExercise(generateLoan(seed, s), 'guiado', …)` |
| `prestamos.cuadro` | examen | Cuadro de amortización completo | ídem, `'examen'` |
| `prestamos.anticipada` | examen | Amortización anticipada | `buildPrepaymentExercise` con un francés sin carencia, una forma de `settings.loans.prepayment` y comisión de 0,5 a 2 % si `commission` |
| `prestamos.variable` | examen | Préstamo a tipo variable | `buildRevisionExercise` con un francés con TIN, revisión a mitad del plazo, euríbor de 1 a 4 % y diferencial de 0,5 a 2 % |

  Cada entrada lleva una descripción de una línea.
- `SettingsEditor`: sección «Opciones de los préstamos», debajo de «Opciones de las cuentas», con:
  - «Sistemas»: casillas Francés, Italiano, Americano, Reembolso único;
  - «Tipo de interés dado como»: radios «Efectivo anual», «Nominal (TIN)», «De las dos formas»;
  - «Frecuencia de pago»: casillas Mensual, Trimestral, Semestral;
  - «Número de períodos»: número de 4 a 12, ajustado al salir del campo;
  - «Carencia»: radios «Sin carencia», «Parcial», «Total», «Parcial o total»;
  - «Amortización anticipada»: casillas «Parcial manteniendo el plazo», «Parcial manteniendo el término», «Total», y «Con comisión»;
  - si se desmarcan todos los sistemas o todas las frecuencias, se guarda el valor por defecto y se avisa: «Marca al menos un sistema» / «Marca al menos una frecuencia».

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('el bloque de préstamos está listo: 7 paso a paso, 1 guiado y 3 de examen', () => {
  expect(BLOCKS.filter((b) => b.ready).map((b) => b.id)).toEqual(['presupuesto', 'cuentas', 'prestamos']);
  const c = CATALOG.filter((e) => e.block === 'prestamos');
  expect(c.map((e) => e.level)).toEqual(['paso', 'paso', 'paso', 'paso', 'paso', 'paso', 'paso', 'guiado', 'examen', 'examen', 'examen']);
  for (const e of c) for (let seed = 1; seed <= 5; seed++) {
    const ex = e.generate(seed, DEFAULT_SETTINGS);
    expect([ex.exerciseId, ex.level]).toEqual([e.id, e.level]);
    expect(() => solveSheet(ex.sheet)).not.toThrow();
  }
});
// SettingsEditor: desmarcar «Americano» → systems sin 'americano'; «Nominal (TIN)» → rateGiven 'nominal';
// 20 en «Número de períodos» y salir → 12; «Total» en carencia → 'total'; desmarcar «Con comisión» → commission false.
// ExerciseMap: con open ['prestamos.fila'], apartado «Préstamos» con el enlace «Una fila del cuadro».
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/SettingsEditor.test.tsx tests/unit/ExerciseMap.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Las pruebas que buscan «Abrir todo el bloque» ya lo hacen dentro de la región de cada bloque (plan 3); con tres bloques no cambian.

- [ ] **Step 4: Ejecutar todo**

Run: `npm test && npm run lint && npm run build`
Expected: PASS, lint 0, build 0.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Bloque de préstamos en el catálogo y en «Bloques y ajustes»"
```

---

### Task 11: Prueba de extremo a extremo

**Files:**
- Create: `tests/e2e/prestamos.spec.ts`

**Interfaces:**
- Consumes: las ayudas de `tests/e2e/cuentas.spec.ts` (alta de profesora, grupo y alumno; `findEntry`, `solveSheet`, `diagnose`).

- [ ] **Step 1: Escribir la prueba**

1. Una profesora abre «Una fila del cuadro» y «Cuadro de amortización completo» en «Bloques y ajustes» y guarda.
2. El alumno ve los dos ejercicios en Inicio, bajo «Préstamos».
3. Abre «Una fila del cuadro» con `?semilla=7`. En «Cuota de interés» escribe el principal × tipo cuando la fila no es la primera (o, si la semilla da la fila 1, la cuota de interés con el tipo anual), pulsa «Comprobar» y ve la explicación del fallo que da `diagnose`.
4. Rellena todo con la solución (`solveSheet`; tipos con `formatRate`, importes con `formatAmount`, enteros con `String`, elecciones con el texto de la opción), termina y ve «10,00».
5. Hay una fila en `exercise_practice` con `exercise_id = 'prestamos.fila'`.

- [ ] **Step 2: Ejecutarla**

Run: `npx supabase start -x logflare,vector,studio,imgproxy,realtime,storage-api,mailpit,postgres-meta,supavisor && npx supabase functions serve` (en segundo plano) y `npm run e2e -- tests/e2e/prestamos.spec.ts`
Expected: PASS. Si Docker o las imágenes no están disponibles, anótalo en el informe con la salida del error.

- [ ] **Step 3: Ejecutar todo y commit**

Run: `npm test && npm run lint && npm run build && npx supabase test db && npm run e2e`
Expected: todo en verde; las e2e de mecanografía siguen omitidas.

```bash
git add -A && git commit -m "Prueba de extremo a extremo de los préstamos"
```
