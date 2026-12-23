# Finan-Rey · Plan 5: capitalización y descuento — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El alumnado practica la capitalización simple y compuesta y los cuatro descuentos (simple comercial, simple racional, compuesto comercial y compuesto racional), calculando cualquiera de las incógnitas, en tres niveles y con corrección con arrastre, explicación de los fallos típicos y «Ver cómo se calcula». El profesorado abre los ejercicios y elige las variantes del bloque.

**Architecture:** Sigue el patrón de los préstamos (plan 4). Un modelo puro (`capital/model.ts`) describe una operación (ley, incógnita, datos y tiempo) y calcula todos sus valores. Un generador con semilla inventa operaciones cuya incógnita sale «limpia» a partir de los datos ya redondeados. Una hoja de casillas por nivel pide el resultado y los pasos intermedios clave (días, tiempo n en el período del tipo, tipo equivalente, intereses o descuento), y los ejercicios paso a paso entrenan las cuatro destrezas sueltas (días entre fechas, pasar el tiempo al período del tipo, tantos equivalentes y elegir la fórmula). No hay piezas nuevas en el motor: se usan `tolerance`, `accepts` y `weight` de `CellSpec` y `finance.ts`.

**Tech Stack:** React 19, TypeScript, Vite, Vitest + Testing Library, Supabase (Postgres, RLS, pgTAP), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-finan-rey-design.md` (apartados 3, 3.2, 3.6, 3.7, 4, 4.1, 5, 5.3, 5.4). Planes anteriores: plan 2 (`exercise.ts`, `catalog.ts`, `settings.ts`, pantalla de práctica, «Bloques y ajustes»), plan 3 (`accounts/`, `basisText`, `withGiven`, casillas `date`) y plan 4 (`loans/`, `finance.ts`, `CellSpec.tolerance`, el patrón `build…(datos, semilla)` de `steps.ts`).

**Hoja de ruta:** después de este plan, rentas (bloque 4); después, exámenes y nota.

## Global Constraints

- Interfaz en español de España, con lenguaje inclusivo (alumnado, profesorado, Administración).
- Colores (spec 9): azul oscuro `#0F2A4D`, azul `#1B5EAB`, fondo `#F3F5F8`, dorado `#E3B341`. El verde solo marca casilla correcta; el rojo, casilla mal o importe negativo.
- Importes en céntimos enteros, redondeados al céntimo con el medio céntimo hacia arriba (`roundCents`). Tolerancia ±1 céntimo.
- El motor no usa `Math.random`, `Date.now` ni el entorno. Misma semilla y mismos ajustes → mismo ejercicio. Los archivos de `_shared/finan/` no tienen dependencias y se importan con extensión `.ts`.
- **Año comercial (360), civil (365) o ambos** (spec 3): el ajuste `yearBasis` del grupo; con «ambos», uno al azar y el enunciado dice cuál (`basisText`). **Solo cambia el divisor: los días entre dos fechas se cuentan siempre reales**, sin contar el primero y contando el último (`daysBetween`). No se usan meses de 30 días.
- Redondeo (spec 4.1):
  - cada importe que escribe el alumno se redondea al céntimo y los cálculos siguientes usan el valor redondeado (I antes que Cₙ: Cₙ = C₀ + I);
  - los factores que no se escriben ((1 + i)ⁿ, 1 + i·n) no se redondean;
  - los **tipos que se usan después** (tipo equivalente, tipo pedido como incógnita) se piden en tanto por ciento con **4 decimales**, tolerancia ±0,0001; **lo que se calcula con ellos se acepta con el tipo exacto o con el que ha escrito el alumno**;
  - la **TAE** es resultado final: tanto por ciento con **2 decimales**, tolerancia ±0,005;
  - los días y los períodos son números enteros.
- **Unidades del tipo (decidido por la responsable):**
  - en capitalización, el tipo i se da en distintas unidades de tiempo: diario, mensual, bimestral, trimestral, cuatrimestral, semestral o anual (k = 360 o 365 según la base, 12, 6, 4, 3, 2, 1). **El alumnado pasa el tiempo n al mismo período que el tipo** (n = años · k; con días, n = días · k / base) y lo escribe en su casilla, en todos los niveles; el tipo diario solo en simple;
  - los tantos equivalentes se practican con k distintas (de trimestral a mensual, de cuatrimestral a anual, de bimestral a semestral…), no solo desde el anual;
  - en descuento, el tipo d (o i en el racional) se da **anual** y el tiempo **en días** entre dos fechas (simple); en el compuesto, anual y en años;
  - n se pide con 4 decimales cuando no es entero (tolerancia ±0,0001) y **lo que se calcula con n se acepta con el n exacto o con el que ha escrito el alumno**, igual que con los tipos.
- Lo que rellena el alumnado (spec 3.2): el resultado pedido y los intermedios clave. En los ejercicios cortos **el resultado final vale lo mismo que la suma de los pasos intermedios** (spec 5.4): `weight` de la casilla final = número de casillas intermedias evaluables (como mínimo 1).
- Notación (la habitual del módulo): C₀ capital inicial, Cₙ capital final, I intereses, i tipo de interés, n tiempo; N nominal, E efectivo, D descuento, d tipo de descuento. Fórmulas:
  - capitalización simple: I = C₀ · i · n; Cₙ = C₀ · (1 + i · n);
  - capitalización compuesta: Cₙ = C₀ · (1 + i)ⁿ;
  - descuento simple comercial: D = N · d · n; E = N − D;
  - descuento simple racional: E = N / (1 + i · n); D = N − E;
  - descuento compuesto comercial: E = N · (1 − d)ⁿ; D = N − E;
  - descuento compuesto racional: E = N · (1 + i)⁻ⁿ; D = N − E;
  - tantos equivalentes entre dos períodos cualesquiera, con k y k′ veces al año: en simple, iₖ′ = iₖ · k / k′; en compuesta, iₖ′ = (1 + iₖ)^(k/k′) − 1; con el TIN capitalizable k veces, iₖ = jₖ / k y TAE = (1 + iₖ)ᵏ − 1.
- **Sin referencias a libros de texto.** Ni el código, ni los enunciados, ni las pruebas, ni la documentación nombran un libro ni copian sus ejemplos. Los ejemplos de las pruebas son propios y están resueltos aparte en este plan.
- **Criterio didáctico** (mejoras sobre la presentación habitual):
  - en simple, los intereses van antes que el capital final, para que se vea dónde está el fallo;
  - la pista del tipo equivalente explica el porqué: en simple los tantos son proporcionales; en compuesta, no, porque los intereses generan intereses;
  - la pista de n recuerda la regla de oro: el tiempo y el tipo, siempre en la misma unidad; «Ver cómo se calcula» enseña la cuenta con los números del alumno (150 días = 150 · 4 / 360 = 1,6667 trimestres);
  - en el descuento racional, «Ver cómo se calcula» del descuento enseña que es el interés simple del efectivo: D = E · i · n;
  - en la incógnita tiempo, el enunciado pide la unidad (días, meses, años o períodos) y la pista enseña a despejar n; en compuesta, con logaritmos.
- Niveles (spec 3.6): en «Como en el examen» no hay pistas, explicaciones ni «Ver cómo se calcula».
- Sin servicios de pago.

## Ejemplos propios resueltos (fuente de verdad de las pruebas)

Calculados aparte, redondeando cada importe al céntimo. Todos los datos son inventados.

**Capitalización simple**
- **S1 · Capital final, con fechas.** Ferretería Lavandera, S. L. coloca 12.000,00 € al 3,5 % simple anual del 15/03/2027 al 12/08/2027; año comercial. Días 150; n = 0,4167 años; I = 175,00; Cₙ = 12.175,00. Con n redondeado, I = 175,01: también vale.
- **S2 · Tipo, en meses.** C₀ = 8.000,00; Cₙ = 8.180,00; 9 meses. I = 180,00; i = 3,0000 %.
- **S3 · Tipo mensual, tiempo en años.** 5.000,00 € al 0,4 % mensual durante 2 años: n = 24 meses; I = 480,00; Cₙ = 5.480,00. Equivalente semestral en simple: 2,4000 %.
- **S7 · Tipo trimestral, tiempo con fechas.** 8.000,00 € al 1,2 % trimestral del 01/03/2027 al 29/07/2027; año comercial: 150 días; n = 150 · 4 / 360 = 1,6667 trimestres; I = 160,00; Cₙ = 8.160,00. Equivalente mensual: 0,4000 %.
- **S8 · Tipo diario.** 3.000,00 € al 0,01 % diario durante 45 días: n = 45; I = 13,50.
- **S9 · Tipo cuatrimestral, año civil.** 10.000,00 € al 1,6 % cuatrimestral del 04/04/2027 al 20/11/2027: 230 días; n = 230 · 3 / 365 = 1,8904 cuatrimestres; I = 302,47 (con n = 1,8904, 302,46: también vale); Cₙ = 10.302,47. Con año comercial, n = 1,9167 e I = 306,67. Fallo típico (n en años): 10.000 · 0,016 · 0,6301 = 100,82.
- **S4 · Tiempo, en días.** C₀ = 20.000,00 al 4 %; I = 263,01; año civil. Días = 263,01 · 365 / (20.000 · 0,04) = 119,998 → 120.
- **S5 · Divisor.** 9.000,00 € al 3 % del 10/02/2027 al 30/06/2027: 140 días; año civil, I = 103,56; año comercial, I = 105,00.
- **S6 · Capital inicial.** Cₙ = 10.300,00 al 4 % en 9 meses: C₀ = 10.300 / 1,03 = 10.000,00. Fallo típico (restar los intereses del capital final): 10.300 − 10.300 · 0,03 = 9.991,00.

**Capitalización compuesta**
- **C1 · Anual.** 15.000,00 € al 4 % efectivo anual durante 6 años: Cₙ = 18.979,79; I = 3.979,79. Fallo típico (en simple): 18.600,00.
- **C2 · Fraccionada con TIN.** 10.000,00 € al 6 % nominal capitalizable por trimestres, 3 años: i₄ = 1,5000 %; 12 trimestres; Cₙ = 11.956,18; TAE = 6,14 % (6,1364). Fallos típicos: Cₙ con el 6 % anual, 11.910,16; en simple, 11.800,00.
- **C3 · Tipo.** C₀ = 9.000,00; Cₙ = 11.486,53; 5 años: i = 5,0000 % (4,99999…).
- **C4 · Tiempo.** C₀ = 7.000,00 al 3 %; Cₙ = 8.867,39: n = 7,999998 → 8 años.
- **C6 · Tipo trimestral efectivo, tiempo en meses.** 6.000,00 € al 1,5 % trimestral durante 30 meses: n = 10 trimestres; Cₙ = 6.963,24. Equivalentes: anual 6,1364 %, semestral 3,0225 %, mensual 0,4975 %. Fallo típico (equivalente mensual proporcional): 0,5000 %.
- **C5 · Fraccionada con efectivo anual.** 5.000,00 € al 6 % efectivo anual durante 30 meses (n = 2,5 años), pidiendo el equivalente semestral: i₂ = 2,9563 %; Cₙ = 5.784,09 con el tipo exacto y 5.784,08 con el 2,9563 %: valen las dos (con el equivalente, n = 5 semestres).

**Descuento** (tipo anual y tiempo en días; descuento del 06/05/2027 con vencimiento el 20/07/2027: 75 días; año comercial)
- **D1 · Simple comercial.** N = 6.000,00; d = 5 %: D = 62,50; E = 5.937,50. Con año civil, D = 61,64.
- **D2 · Simple racional.** N = 6.000,00; i = 5 %: E = 5.938,14; D = 61,86.
- **D3 · Compuesto comercial.** N = 10.000,00; d = 4 %; 3 años: E = 8.847,36; D = 1.152,64.
- **D4 · Compuesto racional.** N = 10.000,00; i = 4 %; 3 años: E = 8.889,96; D = 1.110,04.
- **D5 · Tipo (comercial).** N = 4.000,00; E = 3.950,00; del 01/09/2027 al 31/10/2027, 60 días: D = 50,00; d = 7,5000 %. Fallo típico (sobre el efectivo): 7,5949 %.
- **D6 · Nominal (comercial).** E = 2.950,00; d = 6 %; del 01/04/2027 al 30/06/2027, 90 días: N = 2.950 / (1 − 0,015) = 2.994,92; D = 44,92. Fallo típico (sumar el descuento al efectivo): 2.994,25.

**Días entre fechas**: 15/03/2027 → 12/08/2027, 150; 10/02/2028 → 10/03/2028, 29 (año bisiesto); 20/12/2027 → 15/01/2028, 26.

## Review Focus

1. **Tipo equivalente redondeado en compuesta** (C5): quien usa el 2,9563 % llega a 5.784,08 y está bien, igual que quien usa el exacto (5.784,09); nada sale mal solo por usar el tipo escrito. Prueba en la tarea 5.
2. **La incógnita tipo o tiempo debe salir limpia a partir de los datos redondeados:** con 200 semillas de cada ley e incógnita, el tipo despejado de los datos del enunciado está a menos de 0,00005 puntos de un tipo «redondo» y el tiempo a menos de 0,01 de un entero; si no, el generador repite. Prueba en la tarea 3.
3. **n no entero redondeado a 4 decimales** (S9): quien escribe n = 1,8904 y llega a 302,46 está bien, igual que quien usa el exacto (302,47); quien escribe n en años (0,6301) tiene su fallo explicado. Prueba en la tarea 5.
4. **Fechas que cruzan el fin de año o febrero de un año bisiesto, con año civil:** los días son los reales (29 en febrero de 2028) y el divisor sigue siendo 365. Prueba en la tarea 2 y en la tarea 6.
5. **Comercial frente a racional en plazos cortos:** el generador garantiza que D comercial y D racional difieren al menos 0,05 €, para que el fallo «has usado la otra fórmula» se pueda explicar; y la explicación nunca sale si el número del alumno también es el correcto. Prueba en la tarea 3 y en la tarea 5.
6. **Peso del resultado final** (spec 5.4): en S1 (casillas d, n, I y Cₙ; el final pesa 3), con días, n e intereses mal (sin relación entre ellos) y el capital final coherente con los intereses del alumno, la nota es 5 (3 de 6 puntos); con todo bien, 10. Prueba en la tarea 5.

---

### Task 1: Ajustes del bloque de capitalización y descuento

**Files:**
- Modify: `supabase/functions/_shared/finan/settings.ts`, `tsconfig.app.json` (incluye `supabase/functions/_shared/finan/capital/*.ts`)
- Test: `tests/unit/finan/settings.test.ts`

**Interfaces:**
- Produces:
  - `type Law = 'simple' | 'compuesta' | 'comercial' | 'racional' | 'comercial-compuesto' | 'racional-compuesto'`; `LAWS` en ese orden;
  - `type CapUnknown = 'final' | 'interes' | 'inicial' | 'tipo' | 'tiempo'`; `CAP_UNKNOWNS`;
  - `type CompoundUnknown = Exclude<CapUnknown, 'interes'>`; `COMPOUND_UNKNOWNS`;
  - `type DiscountUnknown = 'descuento' | 'efectivo' | 'nominal' | 'tipo' | 'tiempo'`; `DISCOUNT_UNKNOWNS`;
  - `type TimeUnit = 'dias' | 'meses' | 'anios'`; `TIME_UNITS`;
  - `type RatePeriod = 'diario' | 'mensual' | 'bimestral' | 'trimestral' | 'cuatrimestral' | 'semestral' | 'anual'`; `RATE_PERIODS` en ese orden; `periodK(p: RatePeriod, basis: YearBasis): number` = base, 12, 6, 4, 3, 2, 1;
  - `type Compounding = 'anual' | 'fraccionada'`; `COMPOUNDINGS`;
  - `type CapitalSettings = { simpleUnknowns: CapUnknown[]; timeUnits: TimeUnit[]; ratePeriods: RatePeriod[]; equivalents: boolean; compoundUnknowns: CompoundUnknown[]; compounding: Compounding[]; discountUnknowns: DiscountUnknown[] }`;
  - `GroupSettings.capital`; `DEFAULT_SETTINGS.capital` = todas las listas completas y `equivalents: true`;
  - `parseSettings`: las listas se filtran con `someOf` (vacías → por defecto); `equivalents` booleano.

Decisiones:
- las unidades de tiempo (días, meses, años) solo se eligen para la capitalización simple, como dice la spec; el descuento simple va siempre en días entre dos fechas (es como se descuenta un efecto) y el compuesto, en años;
- `ratePeriods` son las unidades en que puede venir el tipo en capitalización (simple y compuesta; el diario, solo en simple); `timeUnits`, las del tiempo (las fechas, solo en simple). El generador procura que el tiempo y el tipo vengan en unidades distintas, para que haya que pasar n;
- «con tantos equivalentes»: además se pide el tipo equivalente en otro período (k′ distinta de la del tipo, al azar), en simple y en compuesta;
- en compuesta, «fraccionada» da el tipo como TIN capitalizable k veces o como efectivo anual (al azar) y pide el tipo del período; con el TIN, también la TAE.

Sin migración: los JSON sin `capital` se leen con los valores por defecto.

- [ ] **Step 1: Escribir la prueba que falla**

```ts
test('ajustes de capitalización: por defecto, valores válidos y listas vacías', () => {
  expect(parseSettings({}).capital).toEqual(DEFAULT_SETTINGS.capital);
  const s = parseSettings({ capital: { simpleUnknowns: ['tipo', 'otro'], timeUnits: ['dias'], ratePeriods: ['trimestral', 'quincenal'], equivalents: false, compoundUnknowns: ['final'], compounding: ['fraccionada'], discountUnknowns: ['nominal'] } }).capital;
  expect(s).toEqual({ simpleUnknowns: ['tipo'], timeUnits: ['dias'], ratePeriods: ['trimestral'], equivalents: false, compoundUnknowns: ['final'], compounding: ['fraccionada'], discountUnknowns: ['nominal'] });
  expect(parseSettings({ capital: { simpleUnknowns: [], timeUnits: [], ratePeriods: [], compoundUnknowns: [], compounding: [], discountUnknowns: [], equivalents: 'sí' } }).capital).toEqual(DEFAULT_SETTINGS.capital);
});
```

- [ ] **Step 2: Ejecutar y ver que falla**

Run: `npx vitest run tests/unit/finan/settings.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Ejecutar**

Run: `npm test && npx tsc -p tsconfig.app.json --noEmit`
Expected: PASS, tsc sin errores.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Ajustes del bloque de capitalización y descuento"
```

---

### Task 2: Modelo de la operación

**Files:**
- Create: `supabase/functions/_shared/finan/capital/model.ts`
- Create: `tests/unit/finan/exampleCapital.ts` (exporta `e` y las operaciones `S1`–`S6`, `C1`–`C5`, `D1`–`D6` de este plan como `Operation`)
- Test: `tests/unit/finan/capital-model.test.ts`

**Interfaces:**
- Consumes: `Law`, `CapUnknown`, `DiscountUnknown` (tarea 1); `daysBetween`, `IsoDate`, `YearBasis` (`dates.ts`); `finance.ts`.
- Produces:
  - `type Unknown = CapUnknown | DiscountUnknown`;
  - `type Time = { unit: 'fechas'; from: IsoDate; to: IsoDate; basis: YearBasis } | { unit: 'dias'; days: number; basis: YearBasis } | { unit: 'meses'; count: number } | { unit: 'anios'; count: number }` (`'dias'` es el tiempo cuando la incógnita es el tiempo y se pide en días);
  - `type RateGiven = { pct: number; period: RatePeriod; nominal: boolean }`: en capitalización, el tipo efectivo del período (`nominal: false`: «1,5 % trimestral») o el TIN anual capitalizable en ese período (`nominal: true`, solo compuesta); en descuento, `period: 'anual'`;
  - `rateK(o: Operation): number` = `periodK(o.rate.period, base)` (la base del tiempo, o 360 si no hay días);
  - `nInRatePeriod(o: Operation): number` = `years(o.time) · rateK(o)` (con días, días · k / base): el n que escribe el alumno;
  - `equivalent(o: Operation, to: RatePeriod): number`: el tipo equivalente (tanto por uno) en `to`, proporcional en simple y compuesto en compuesta;
  - `type Operation = { law: Law; unknown: Unknown; company: string; other: string; capital: Cents; result: Cents; rate: RateGiven; time: Time; equivalentTo: RatePeriod | null }` (`capital` es C₀ o N; `result` es Cₙ o E; `other`, el banco o la clientela);
  - `days(t: Time): number | null` (fechas → `daysBetween`; `'dias'` → `days`; si no, `null`);
  - `years(t: Time): number` (días / base, meses / 12, años);
  - `periodRate(o: Operation): number` (tanto por uno, exacto, del período del tipo: el dado; con TIN, jₖ / k);
  - `type Solution = { days: number | null; periodRatePct: number | null; equivalentPct: number | null; n: number; interest: Cents; capital: Cents; result: Cents; ratePct: number; time: number; taePct: number | null }` (`interest` es I o D; `time`, en la unidad que pide la incógnita: días, meses, años o períodos);
  - `solve(o: Operation, use?: { rate?: number; n?: number }): Solution`: todo a partir de los valores «verdaderos» de la operación; con `use`, emplea ese tipo del período o ese n (los redondeados del alumno) en lugar de los exactos;
  - `LAW_NAMES: Record<Law, string>` = «Capitalización simple», «Capitalización compuesta», «Descuento simple comercial», «Descuento simple racional», «Descuento compuesto comercial», «Descuento compuesto racional».

Reglas:
- n se cuenta siempre en el período del tipo: n = `nInRatePeriod(o)`;
- simple: I = `roundCents(C₀ · i · n)` y Cₙ = C₀ + I (el capital final usa I redondeado);
- compuesta: Cₙ = `roundCents(C₀ · (1 + iₖ)ⁿ)`; I = Cₙ − C₀;
- descuentos simples: comercial D = `roundCents(N · d · n)`, E = N − D; racional E = `roundCents(N / (1 + i · n))`, D = N − E;
- descuentos compuestos: comercial E = `roundCents(N · (1 − d)^n)`; racional E = `roundCents(N · (1 + i)^−n)`; D = N − E;
- `taePct` solo con compuesta fraccionada y TIN: (1 + iₖ)ᵏ − 1, en tanto por ciento sin redondear.

- [ ] **Step 1: Escribir las pruebas que fallan**

Una prueba por ejemplo con `solve` (todas las cifras de la sección de ejemplos), y además:

```ts
test('días reales, sin contar el primero', () => {
  expect(days({ unit: 'fechas', from: '2027-03-15', to: '2027-08-12', basis: 360 })).toBe(150);
  expect(days({ unit: 'fechas', from: '2028-02-10', to: '2028-03-10', basis: 365 })).toBe(29);
  expect(days({ unit: 'fechas', from: '2027-12-20', to: '2028-01-15', basis: 365 })).toBe(26);
});
test('solo cambia el divisor (S5)', () => {
  expect(solve({ ...S5, time: { ...S5.time, basis: 365 } as Time }).interest).toBe(e(103.56));
  expect(solve({ ...S5, time: { ...S5.time, basis: 360 } as Time }).interest).toBe(e(105));
});
test('C5: con el tipo exacto y con el equivalente 2,9563 %', () => {
  expect(ratePct4(equivalent(C5, 'semestral'))).toBe(2.9563);
  expect(solve(C5).result).toBe(e(5784.09));
  expect(roundCents(500000 * 1.029563 ** 5)).toBe(e(5784.08));
});
test('n en el período del tipo', () => {
  expect(nInRatePeriod(S7)).toBeCloseTo(1.66667, 5);
  expect(nInRatePeriod(S9)).toBeCloseTo(1.89041, 5);
  expect(nInRatePeriod(S3)).toBe(24);
  expect(nInRatePeriod(C6)).toBe(10);
  expect(solve(S9, { n: 1.8904 }).interest).toBe(e(302.46));
});
test('tantos equivalentes con k distintas (C6, S7)', () => {
  expect([ratePct4(equivalent(C6, 'anual')), ratePct4(equivalent(C6, 'semestral')), ratePct4(equivalent(C6, 'mensual'))]).toEqual([6.1364, 3.0225, 0.4975]);
  expect(ratePct4(equivalent(S7, 'mensual'))).toBe(0.4);
  expect(ratePct4(equivalent(S3, 'semestral'))).toBe(2.4);
});
test('C2: TAE', () => expect(Math.round(solve(C2).taePct! * 100) / 100).toBe(6.14));
test('el descuento racional es el interés simple del efectivo (D2)', () => {
  const s = solve(D2);
  expect(Math.abs(s.interest - s.result * 0.05 * 75 / 360)).toBeLessThanOrEqual(1);
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/capital-model.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `capital/model.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Capitalización y descuento: modelo de la operación"
```

---

### Task 3: Generador

**Files:**
- Create: `supabase/functions/_shared/finan/capital/scenario.ts`
- Test: `tests/unit/finan/capital-scenario.test.ts`

**Interfaces:**
- Consumes: tareas 1 y 2; `COMPANIES` (presupuesto), `BANKS` (cuentas), `createRng`.
- Produces: `generateOperation(seed: number, settings: GroupSettings, law: Law): Operation`, con `MAX_TRIES = 200` (si se agotan, lanza: es un fallo del generador, no del alumno).

Rangos (inventados y razonables):
- capital inicial y nominal: de 1.000 a 30.000 € en múltiplos de 50;
- período del tipo, entre los marcados en `ratePeriods` (el diario solo en simple; en compuesta, el anual si `compounding` es solo «anual» y los demás si es solo «fraccionada»); tipos efectivos del período en pasos de 0,05 (el diario, de 0,001): anual 1–8 %, semestral 0,5–4 %, cuatrimestral 0,4–2,7 %, trimestral 0,25–2 %, bimestral 0,2–1,3 %, mensual 0,1–0,7 %, diario 0,005–0,025 %; en compuesta fraccionada, la mitad de las veces se da el TIN anual (del 1,5 al 8 %) capitalizable en ese período;
- tiempo, entre los marcados en `timeUnits`, procurando que no coincida con el período del tipo (se repite si coincide, salvo que no haya otra opción): fechas de 30 a 330 días dentro de 2027–2028 (solo simple), de 2 a 36 meses o de 1 a 8 años; en compuesta, n ≤ 120;
- con `equivalents`, `equivalentTo` es otro período de `RATE_PERIODS` distinto del del tipo (sin el diario en compuesta); si no, `null`;
- descuento simple: fechas con 15 a 180 días; tipo del 3 al 12 % en pasos de 0,25;
- descuento compuesto: de 2 a 8 años; tipo del 2 al 8 % en pasos de 0,25;
- base: `yearBasis` del grupo (con «ambos», al azar);
- incógnita: entre las marcadas de su ley (`simpleUnknowns`, `compoundUnknowns` o `discountUnknowns`); compuesta anual o fraccionada según `compounding`;
- empresa de `COMPANIES`; `other`, de `BANKS`.

Garantías (si no se cumplen, se repite con el siguiente número de la secuencia):
- con incógnita tipo, el tipo despejado de los datos ya redondeados del enunciado está a menos de 0,00005 puntos del tipo elegido; con incógnita tiempo, a menos de 0,01 de un entero;
- intereses o descuento de al menos 1,00 €; efectivo positivo;
- en los descuentos simples, |D comercial − D racional| ≥ 5 céntimos.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
for (const law of LAWS) test(`generador ${law}: 200 semillas válidas`, () => {
  for (let seed = 1; seed <= 200; seed++) {
    const o = generateOperation(seed, DEFAULT_SETTINGS, law);
    expect(o.law).toBe(law);
    const s = solve(o);
    expect(s.interest).toBeGreaterThanOrEqual(100);
    expect(s.result).toBeGreaterThan(0);
    if (o.unknown === 'tipo') expect(Math.abs(s.ratePct - Math.round(s.ratePct * 100) / 100)).toBeLessThan(0.00005);
    if (o.unknown === 'tiempo') expect(Math.abs(s.time - Math.round(s.time))).toBeLessThan(0.01);
  }
});
test('misma semilla, misma operación', () => {
  expect(generateOperation(7, DEFAULT_SETTINGS, 'simple')).toEqual(generateOperation(7, DEFAULT_SETTINGS, 'simple'));
});
test('respeta los ajustes', () => {
  const s = parseSettings({ yearBasis: 'civil', capital: { simpleUnknowns: ['tiempo'], timeUnits: ['dias'], compounding: ['fraccionada'] } });
  for (let seed = 1; seed <= 30; seed++) {
    const o = generateOperation(seed, s, 'simple');
    expect([o.unknown, o.time.unit]).toEqual(['tiempo', 'dias']);
    expect((o.time as { basis: number }).basis).toBe(365);
    expect(generateOperation(seed, s, 'compuesta').rate.period).not.toBe('anual');
  }
});
test('el tipo de capitalización sale en distintas unidades y n hay que pasarlo', () => {
  const periods = new Set<string>();
  for (let seed = 1; seed <= 200; seed++) {
    const o = generateOperation(seed, DEFAULT_SETTINGS, 'simple');
    periods.add(o.rate.period);
    expect(o.time.unit === 'anios' && o.rate.period === 'anual').toBe(false);
  }
  expect(periods.size).toBe(7);
  for (let seed = 1; seed <= 50; seed++) for (const law of ['comercial', 'racional'] as const) {
    const o = generateOperation(seed, DEFAULT_SETTINGS, law);
    expect([o.rate.period, o.time.unit]).toEqual(['anual', 'fechas']);
  }
});
test('comercial y racional se distinguen', () => {
  for (let seed = 1; seed <= 100; seed++) for (const law of ['comercial', 'racional'] as const) {
    const o = generateOperation(seed, DEFAULT_SETTINGS, law);
    const other = solve({ ...o, law: law === 'comercial' ? 'racional' : 'comercial' });
    expect(Math.abs(solve(o).interest - other.interest)).toBeGreaterThanOrEqual(5);
  }
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/capital-scenario.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `capital/scenario.ts`**

Para las incógnitas tipo y tiempo, se genera la operación con el tipo y el tiempo «redondos», se redondea el importe que se da en el enunciado y se comprueba que al despejar sale limpio.

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Capitalización y descuento: generador"
```

---

### Task 4: Enunciados

**Files:**
- Create: `supabase/functions/_shared/finan/capital/text.ts`
- Test: `tests/unit/finan/capital-text.test.ts`

**Interfaces:**
- Consumes: tareas 2 y 3; `basisText` (`accounts/text.ts`); `formatAmount`, `formatRate`, `formatDate`.
- Produces:
  - `rateGivenText(o: Operation): string` (p. ej. «al 3,50 % simple anual», «al 0,40 % mensual», «al 1,20 % trimestral», «al 0,01 % diario», «al 6,00 % nominal anual capitalizable por trimestres», «al 1,50 % trimestral compuesto», «a un tipo de descuento del 5,00 % anual»);
  - `timeText(t: Time): string` («del 15/03/2027 al 12/08/2027», «durante 9 meses», «durante 3 años»);
  - `PERIOD_NAMES: Record<RatePeriod, { adj: string; plural: string }>` («trimestral» / «trimestres»…), para las etiquetas de n y del tipo equivalente;
  - `askText(o: Operation): string`: qué se pide, con la unidad si es el tiempo («Calcula cuántos días…», «… en años»);
  - `operationStatement(o: Operation, seed: number): StatementBlock[]`: tres redacciones por ley (inversión en un depósito, préstamo entre empresas, descuento de un efecto o de una factura en el banco…), con lenguaje inclusivo; omite el dato que es la incógnita; termina con `basisText` cuando el tiempo va en días;
  - `lawSituation(law: Law, seed: number): string`: una frase corta que describe una operación de esa ley sin nombrarla (para «¿Qué fórmula aplico?»).

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('enunciado de S1', () => {
  const t = operationStatement(S1, 1).map((b) => (b.kind === 'text' ? b.text : '')).join(' ');
  for (const s of ['Ferretería Lavandera, S. L.', '12.000,00 €', '3,50 %', '15/03/2027', '12/08/2027', 'año comercial (360 días)']) expect(t).toContain(s);
});
test('el dato que se pide no aparece', () => {
  const t = operationStatement(S6, 1).map((b) => (b.kind === 'text' ? b.text : '')).join(' ');
  expect(t).toContain('10.300,00 €');
  expect(t).not.toContain('10.000,00 €');
});
test('tres redacciones distintas y sin repetir datos', () => {
  const texts = new Set([1, 2, 3, 4, 5, 6].map((seed) => JSON.stringify(operationStatement(D1, seed))));
  expect(texts.size).toBe(3);
});
test('situaciones: cada ley tiene la suya y no se nombra', () => {
  for (const law of LAWS) for (let seed = 1; seed <= 6; seed++) {
    const t = lawSituation(law, seed).toLowerCase();
    expect(t).not.toMatch(/comercial|racional|compuest|simple/);
  }
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/capital-text.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `capital/text.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Capitalización y descuento: enunciados"
```

---

### Task 5: Hojas «Como en el examen» y guiada, con su ayuda

**Files:**
- Create: `supabase/functions/_shared/finan/capital/help.ts`, `supabase/functions/_shared/finan/capital/sheet.ts`
- Test: `tests/unit/finan/capital-sheet.test.ts`

**Interfaces:**
- Consumes: tareas 2–4; `mk`, `pct4`, `Help` (`loans/help.ts`); `ratePct4`.
- Produces:
  - `CAPITAL_VERSION = 1`;
  - `buildCapitalExercise(o: Operation, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`: una tabla «Resultados» con una fila por casilla, en este orden (solo las que aplican):

| Id | Casilla | Cuándo | Tipo |
|---|---|---|---|
| `d` | Días | tiempo con fechas | `integer` |
| `ip` | Tipo del período (%) | compuesta con TIN (jₖ / k) | `rate` |
| `n` | Tiempo en el período del tipo (n) | siempre, salvo que la incógnita sea el tiempo (entonces es la incógnita `t`); en descuento, en años | `rate`, 4 decimales, tolerancia 0,0001 |
| `ie` | Tipo equivalente (%) en `equivalentTo` | con `equivalentTo` | `rate` |
| `I` / `D` | Intereses / Descuento | siempre, antes del resultado (en el racional, después de `E`) | `amount` |
| incógnita | `Cn`, `C0`, `E`, `N`, `i` (tipo, %), `t` (tiempo, en su unidad) | según `unknown` | `amount`, `rate` o `integer` |
| `tae` | TAE (%) | compuesta fraccionada con TIN | `rate`, tolerancia 0,005 |

  Con incógnita `final` en simple, la incógnita es `Cn`; con `interes`, la casilla `I` es la incógnita y no hay `Cn`. Con `descuento`, `D` es la incógnita; con `efectivo`, la incógnita es `E`.
  - las casillas que dependen de un tipo o de n que escribe el alumno usan `accepts`: valen con el valor exacto o con el del alumno (`ratePct4`, n con 4 decimales); el resultado también vale si se calcula con el tipo equivalente del alumno y el tiempo en ese período (C5: 5.784,08);
  - la etiqueta de `n` dice la unidad: «Tiempo en trimestres (n)», «Tiempo en días (n)», «Tiempo en años (n)»…;
  - la casilla de la incógnita tiene `weight` = número de las demás casillas (mínimo 1).

Ayuda (`help.ts`), por casilla: `label`, `hint` con la fórmula en la notación del módulo y `show` con los números del alumno. Fallos típicos (id → cálculo):
- `d`: `cuenta-primer-dia` (días + 1); `meses-de-30` (días contando meses de 30);
- `n`: `n-en-anios` (el tiempo en años cuando el tipo es de otro período); `n-sin-convertir` (el número del enunciado tal cual: días, meses o años); `k-al-reves` (años / k en lugar de años · k); `divisor-cambiado` (días con la otra base);
- `I` simple: `divisor-cambiado` (con la otra base); `n-en-anios` (con el tipo del período y el tiempo en años: S9, 100,82);
- `Cn` simple: `solo-intereses` (Cₙ = I);
- `C0` simple: `resta-intereses` (Cₙ − Cₙ · i · n);
- `ip`: `equivalente-con-tin` ((1 + j)^(1/k) − 1 con el TIN);
- `ie`: `proporcional-en-compuesta` (iₖ · k / k′ en compuesta: C6, 0,5000 %); `compuesto-en-simple` ((1 + iₖ)^(k/k′) − 1 en simple); `k-al-reves` (iₖ · k′ / k);
- `Cn` compuesta: `en-simple` (C₀ · (1 + i · n)); `tipo-anual` (con el tipo anual y los períodos); `periodos-en-anios` (con iₖ y los años como exponente);
- `C0` compuesta: `multiplica` (Cₙ · (1 + i)ⁿ);
- `tae`: `tae-es-el-tin`;
- `D` comercial: `racional` (con la fórmula racional); `divisor-cambiado`;
- `E` racional: `comercial` (N · (1 − i · n));
- `E`: `suma-descuento` (N + D);
- `N` comercial: `suma-descuento-al-efectivo` (E · (1 + d · n));
- `E` compuesto comercial: `racional-compuesto` (N · (1 + d)⁻ⁿ); `E` compuesto racional: `comercial-compuesto` (N · (1 − i)ⁿ);
- `i` tipo: `sobre-el-final` (en simple, I / (Cₙ · n)); `sobre-el-efectivo` (en el comercial, D / (E · n));
- `t` tiempo: `divisor-cambiado`.

Cada mensaje es una frase en segunda persona («Has contado el primer día: se cuenta el último y no el primero.»).

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('S1 examen: días, n, intereses y capital final', () => {
  const ex = buildCapitalExercise(S1, 'examen', { seed: 1, exerciseId: 'capitalizacion.simple' });
  expect(ex.sheet.cells.map((c) => c.id)).toEqual(['d', 'n', 'I', 'Cn']);
  expect(solveSheet(ex.sheet)).toMatchObject({ d: 150, I: e(175), Cn: e(12175) });
  expect(ex.sheet.cells.find((c) => c.id === 'Cn')!.weight).toBe(3);
  expect(ex.help.I.hint).toBeUndefined(); // sin ayuda en el examen
});
test('n redondeado también vale (S1, S9)', () => {
  const ex = buildCapitalExercise(S1, 'guiado', { seed: 1, exerciseId: 'capitalizacion.simple.guiado' });
  const r = gradeSheet(ex.sheet, { d: '150', n: '0,4167', I: '175,01', Cn: '12175,01' });
  expect(['d', 'n', 'I', 'Cn'].map((id) => r.cells[id].status)).toEqual(['ok', 'ok', 'ok', 'ok']);
  const ex9 = buildCapitalExercise(S9, 'examen', { seed: 1, exerciseId: 'x' });
  expect(ex9.help.n.label).toBe('Tiempo en cuatrimestres (n)');
  for (const I of ['302,46', '302,47']) expect(gradeSheet(ex9.sheet, { d: '230', n: '1,8904', I }).cells.I.status, I).toBe('ok');
});
test('S7: n en trimestres y equivalente mensual', () => {
  const ex = buildCapitalExercise({ ...S7, equivalentTo: 'mensual' }, 'examen', { seed: 1, exerciseId: 'x' });
  expect(ex.sheet.cells.map((c) => c.id)).toEqual(['d', 'n', 'ie', 'I', 'Cn']);
  expect(solveSheet(ex.sheet)).toMatchObject({ d: 150, ie: 0.4, I: e(160), Cn: e(8160) });
});
test('C5: el resultado con el tipo redondeado vale', () => {
  const ex = buildCapitalExercise(C5, 'examen', { seed: 1, exerciseId: 'capitalizacion.compuesta' });
  for (const Cn of ['5784,08', '5784,09']) expect(gradeSheet(ex.sheet, { n: '2,5', ie: '2,9563', Cn }).cells.Cn.status, Cn).toBe('ok');
});
test('C2: TAE con 2 decimales', () => {
  const ex = buildCapitalExercise(C2, 'examen', { seed: 1, exerciseId: 'capitalizacion.compuesta' });
  expect(solveSheet(ex.sheet)).toMatchObject({ ip: 1.5, n: 12, Cn: e(11956.18) });
  for (const [tae, st] of [['6,14', 'ok'], ['6,1364', 'ok'], ['6,00', 'wrong']]) expect(gradeSheet(ex.sheet, { tae }).cells.tae.status).toBe(st);
});
test('fallos típicos con las cifras de los ejemplos', () => {
  const g = (o: Operation, a: Record<string, string>, id: string) =>
    diagnose(buildCapitalExercise(o, 'guiado', { seed: 1, exerciseId: 'x' }), a, id)?.id;
  expect(g(S1, { d: '151' }, 'd')).toBe('cuenta-primer-dia');
  expect(g(S6, { C0: '9991,00' }, 'C0')).toBe('resta-intereses');
  expect(g(C1, { Cn: '18600,00' }, 'Cn')).toBe('en-simple');
  expect(g(C2, { ip: '1,5', n: '12', Cn: '11910,16' }, 'Cn')).toBe('tipo-anual');
  expect(g(S9, { d: '230', n: '0,6301' }, 'n')).toBe('n-en-anios');
  expect(g({ ...C6, equivalentTo: 'mensual' }, { n: '10', ie: '0,5' }, 'ie')).toBe('proporcional-en-compuesta');
  expect(g(D1, { d: '75', n: '0,2083', D: '61,86' }, 'D')).toBe('racional'); // en descuento, n en años
  expect(g(D5, { d: '60', n: '0,1667', D: '50', i: '7,5949' }, 'i')).toBe('sobre-el-efectivo');
  expect(g(D6, { d: '90', n: '0,25', N: '2994,25' }, 'N')).toBe('suma-descuento-al-efectivo');
});
test('peso del resultado: dos intermedios mal y el final con arrastre', () => {
  const ex = buildCapitalExercise(S1, 'examen', { seed: 1, exerciseId: 'x' });
  expect(gradeSheet(ex.sheet, { d: '150', n: '0,4167', I: '175', Cn: '12175' }).grade).toBe(10);
  expect(gradeSheet(ex.sheet, { d: '151', n: '0,5', I: '180,00', Cn: '12180,00' }).grade).toBe(5); // d, n e I mal; Cn con arrastre (peso 3)
});
test('todas las leyes e incógnitas: hojas que se resuelven y ayuda completa', () => {
  for (const law of LAWS) for (let seed = 1; seed <= 40; seed++) {
    const o = generateOperation(seed, DEFAULT_SETTINGS, law);
    const ex = buildCapitalExercise(o, 'guiado', { seed, exerciseId: 'x' });
    const sol = solveSheet(ex.sheet);
    for (const c of ex.sheet.cells) {
      expect(ex.help[c.id].hint, `${law} ${c.id}`).toBeTruthy();
      expect(() => showCalc(ex, {}, c.id)).not.toThrow();
      expect(gradeSheet(ex.sheet, Object.fromEntries(Object.entries(sol).map(([k, v]) => [k, String(c.kind === 'amount' ? v / 100 : v)]))).cells[c.id].status).toBe('ok');
    }
  }
});
```

(En la última prueba, el importe se pasa a texto en euros; usa el mismo ayudante de texto que `loans-sheet.test.ts`.)

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/capital-sheet.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `capital/help.ts` y `capital/sheet.ts`**

En «Como en el examen» la ayuda solo lleva `label` (como en los préstamos).

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Capitalización y descuento: hojas guiada y de examen"
```

---

### Task 6: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/capital/steps.ts`
- Test: `tests/unit/finan/capital-steps.test.ts`

**Interfaces:**
- Consumes: tareas 2–5.
- Produces (todas `(seed: number, settings: GroupSettings) => Exercise`, nivel `'paso'`, con una función `build…(datos, seed)` de datos fijos cada una):
  - `daysStep` (`capitalizacion.dias`, «Días entre dos fechas»): cuatro pares de fechas (al menos uno que cruza el fin de año y, una de cada cuatro semillas, uno con febrero de un año bisiesto); casillas `d.0`…`d.3`; fallos `cuenta-primer-dia` y `meses-de-30`;
  - `periodsStep` (`capitalizacion.periodos`, «El tiempo en el período del tipo»): cuatro filas con un tiempo (fechas y base, meses o años) y un período del tipo distinto, de `RATE_PERIODS`; casillas `n.0`…`n.3` (`rate`, 4 decimales); fallos `n-en-anios`, `n-sin-convertir`, `k-al-reves`, `divisor-cambiado`;
  - `ratesStep` (`capitalizacion.tantos`, «Tantos equivalentes y TAE»): cuatro filas en orden al azar, con k distintas en cada una (no siempre desde el anual): un equivalente simple (iₖ → iₖ′), dos equivalentes compuestos (iₖ → iₖ′, al menos uno de ellos sin el anual en ningún lado) y una TAE desde un TIN; casillas `t.0`…`t.3` (`rate`; la TAE con tolerancia 0,005); fallos `proporcional-en-compuesta`, `compuesto-en-simple`, `k-al-reves`, `tae-es-el-tin`;
  - `formulaStep` (`capitalizacion.formula`, «¿Qué fórmula aplico?»): cuatro situaciones (`lawSituation`) de cuatro leyes distintas, en orden al azar; casillas `choice` `f.0`…`f.3` con las opciones de `LAW_NAMES`.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
const STEPS: Record<string, [(seed: number, s: GroupSettings) => Exercise, string]> = {
  'capitalizacion.dias': [daysStep, 'd'], 'capitalizacion.periodos': [periodsStep, 'n'], 'capitalizacion.tantos': [ratesStep, 't'], 'capitalizacion.formula': [formulaStep, 'f'],
};
// por cada uno: 30 semillas, id y nivel correctos, 4 casillas con su prefijo, ayuda (label y hint), showCalc y diagnose sin lanzar
test('días con las fechas de los ejemplos', () => {
  const ex = buildDaysStep({ pairs: [['2027-03-15', '2027-08-12'], ['2028-02-10', '2028-03-10'], ['2027-12-20', '2028-01-15'], ['2027-05-06', '2027-07-20']] }, 1);
  expect(solveSheet(ex.sheet)).toEqual({ 'd.0': 150, 'd.1': 29, 'd.2': 26, 'd.3': 75 });
  expect(diagnose(ex, { 'd.0': '151' }, 'd.0')?.id).toBe('cuenta-primer-dia');
});
test('tiempo en el período del tipo: 150 días comercial → 1,6667 trimestres; 230 días civil → 1,8904 cuatrimestres; 2 años → 24 meses; 30 meses → 10 trimestres', () => { /* buildPeriodsStep con datos fijos */ });
test('tantos: 1,5 % trimestral compuesto → 0,4975 mensual y 3,0225 semestral; 1,2 % trimestral simple → 0,4000 mensual; TIN 6 % trimestral → TAE 6,14', () => { /* buildRatesStep con datos fijos */ });
test('tantos: en 30 semillas, al menos una fila sin el anual ni como origen ni como destino', () => { /* … */ });
test('¿Qué fórmula aplico?: cuatro leyes distintas', () => { /* 30 semillas: las 4 respuestas correctas son distintas */ });
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/capital-steps.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `capital/steps.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Capitalización y descuento: ejercicios paso a paso"
```

---

### Task 7: Catálogo, bloque abierto y opciones en «Bloques y ajustes»

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`, `src/finan/SettingsEditor.tsx`
- Test: `tests/unit/finan/catalog.test.ts`, `tests/unit/SettingsEditor.test.tsx`, `tests/unit/ExerciseMap.test.tsx`

**Interfaces:**
- Produces:
  - `BLOCKS`: `capitalizacion` pasa a `ready: true`;
  - `CATALOG`: las entradas del bloque, después de las del presupuesto (orden de `BLOCKS`) y en este orden:

| Id | Nivel | Título | Genera |
|---|---|---|---|
| `capitalizacion.dias` | paso | Días entre dos fechas | `daysStep` |
| `capitalizacion.periodos` | paso | El tiempo en el período del tipo | `periodsStep` |
| `capitalizacion.tantos` | paso | Tantos equivalentes y TAE | `ratesStep` |
| `capitalizacion.formula` | paso | ¿Qué fórmula aplico? | `formulaStep` |
| `capitalizacion.simple.guiado` | guiado | Capitalización simple guiada | `buildCapitalExercise(generateOperation(seed, s, 'simple'), 'guiado', …)` |
| `capitalizacion.compuesta.guiado` | guiado | Capitalización compuesta guiada | ídem, `'compuesta'` |
| `capitalizacion.descuento.guiado` | guiado | Descuento guiado | ídem, con una ley de descuento al azar (de la semilla) |
| `capitalizacion.simple` | examen | Capitalización simple | ídem, `'examen'` |
| `capitalizacion.compuesta` | examen | Capitalización compuesta | ídem |
| `capitalizacion.comercial` | examen | Descuento simple comercial | ídem, `'comercial'` |
| `capitalizacion.racional` | examen | Descuento simple racional | ídem, `'racional'` |
| `capitalizacion.comercial-compuesto` | examen | Descuento compuesto comercial | ídem |
| `capitalizacion.racional-compuesto` | examen | Descuento compuesto racional | ídem |

  Cada entrada lleva una descripción de una línea. Así el profesorado abre por separado cada uno de los seis tipos de la spec en el nivel de examen.
- `SettingsEditor`: sección «Opciones de capitalización y descuento», entre «Opciones del presupuesto» y «Opciones de las cuentas», con:
  - «Capitalización simple: qué se calcula»: casillas Capital final, Intereses, Capital inicial, Tipo de interés, Tiempo;
  - «Tipo de interés dado por»: casillas Día, Mes, Bimestre, Trimestre, Cuatrimestre, Semestre, Año;
  - «Tiempo en»: casillas Días (con fechas), Meses, Años;
  - «Pedir también un tanto equivalente» (casilla);
  - «Capitalización compuesta: qué se calcula»: casillas Capital final, Capital inicial, Tipo de interés, Tiempo;
  - «Capitalización»: casillas Anual, Fraccionada;
  - «Descuento: qué se calcula»: casillas Descuento, Efectivo, Nominal, Tipo, Tiempo;
  - si se desmarcan todas las casillas de una lista, se guarda el valor por defecto y se avisa con `<p role="alert" className="error">`: «Marca al menos una opción».

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('el bloque de capitalización está listo: 4 paso a paso, 3 guiados y 6 de examen', () => {
  expect(BLOCKS.filter((b) => b.ready).map((b) => b.id)).toEqual(['presupuesto', 'capitalizacion', 'cuentas', 'prestamos']);
  const c = CATALOG.filter((e) => e.block === 'capitalizacion');
  expect(c.map((e) => e.level)).toEqual(['paso', 'paso', 'paso', 'paso', 'guiado', 'guiado', 'guiado', 'examen', 'examen', 'examen', 'examen', 'examen', 'examen']);
  for (const e of c) for (let seed = 1; seed <= 5; seed++) {
    const ex = e.generate(seed, DEFAULT_SETTINGS);
    expect([ex.exerciseId, ex.level]).toEqual([e.id, e.level]);
    expect(() => solveSheet(ex.sheet)).not.toThrow();
  }
});
// SettingsEditor: desmarcar «Intereses» → simpleUnknowns sin 'interes'; desmarcar «Pedir también un tanto equivalente» → equivalents false; desmarcar «Día» → ratePeriods sin 'diario';
// desmarcar Anual y Fraccionada → aviso «Marca al menos una opción» y compounding por defecto.
// ExerciseMap: con open ['capitalizacion.dias'], apartado «Capitalización y descuento» con el enlace «Días entre dos fechas».
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/SettingsEditor.test.tsx tests/unit/ExerciseMap.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Revisa las pruebas que cuentan bloques listos o entradas del catálogo (presupuesto, cuentas, préstamos) y actualízalas al nuevo orden.

- [ ] **Step 4: Ejecutar todo**

Run: `npm test && npm run lint && npm run build && npx tsc -p tsconfig.app.json --noEmit`
Expected: PASS, lint 0 errores, build 0, tsc sin errores.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Capitalización y descuento: catálogo y opciones del bloque"
```

---

### Task 8: Prueba de extremo a extremo y publicación

**Files:**
- Create: `tests/e2e/capitalizacion.spec.ts`
- Modify: `docs/instalacion.md` (5 ter: tras este plan hay que volver a subir las funciones `exam-start` y `exam-submit`, porque corrigen con el catálogo)

**Interfaces:**
- Consumes: todo lo anterior.

- [ ] **Step 1: Escribir la prueba**

Sigue `tests/e2e/prestamos.spec.ts`: un docente abre en su grupo `capitalizacion.simple.guiado` y `capitalizacion.comercial`; una alumna entra, abre «Capitalización simple guiada», escribe la solución de cada casilla (calculada con `solveSheet` del ejercicio que ve, con su semilla) y comprueba que todas salen en verde; después escribe mal los días (uno más) y ve la explicación «Has contado el primer día…»; abre «Descuento simple comercial» y comprueba que no hay botones de pista ni de «Ver cómo se calcula».

- [ ] **Step 2: Ejecutar**

Run (con Supabase local, como en el plan 4): `npm run e2e`
Expected: PASS (las pruebas que necesitan el servidor de funciones se saltan si no está).

- [ ] **Step 3: Ejecutar todo**

Run: `npm test && npm run lint && npm run build && npx supabase test db`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "Capitalización y descuento: prueba de extremo a extremo"
```

Después de fusionar en `main` (con permiso de la responsable): subir `exam-start` y `exam-submit` al proyecto de Supabase de Finan-Rey y volver a publicar la web con `./scripts/deploy-pages.sh`.
