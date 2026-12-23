# Finan-Rey · Plan 5: capitalización y descuento — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El alumnado practica la capitalización simple y compuesta y los cuatro descuentos (simple comercial, simple racional, compuesto comercial y compuesto racional), calculando cualquiera de las incógnitas, en tres niveles y con corrección con arrastre, explicación de los fallos típicos y «Ver cómo se calcula». El profesorado abre los ejercicios y elige las variantes del bloque.

**Architecture:** Sigue el patrón de los préstamos (plan 4). Un modelo puro (`capital/model.ts`) describe una operación (ley, incógnita, datos y tiempo) y calcula todos sus valores. Un generador con semilla inventa operaciones cuya incógnita sale «limpia» a partir de los datos ya redondeados. Una hoja de casillas por nivel pide el resultado y los pasos intermedios clave (días, tipo equivalente, intereses o descuento), y los ejercicios paso a paso entrenan las tres destrezas sueltas (días entre fechas, tantos equivalentes y elegir la fórmula). No hay piezas nuevas en el motor: se usan `tolerance`, `accepts` y `weight` de `CellSpec` y `finance.ts`.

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
- Lo que rellena el alumnado (spec 3.2): el resultado pedido y los intermedios clave. En los ejercicios cortos **el resultado final vale lo mismo que la suma de los pasos intermedios** (spec 5.4): `weight` de la casilla final = número de casillas intermedias evaluables (como mínimo 1).
- Notación (la habitual del módulo): C₀ capital inicial, Cₙ capital final, I intereses, i tipo de interés, n tiempo; N nominal, E efectivo, D descuento, d tipo de descuento. Fórmulas:
  - capitalización simple: I = C₀ · i · n; Cₙ = C₀ · (1 + i · n);
  - capitalización compuesta: Cₙ = C₀ · (1 + i)ⁿ;
  - descuento simple comercial: D = N · d · n; E = N − D;
  - descuento simple racional: E = N / (1 + i · n); D = N − E;
  - descuento compuesto comercial: E = N · (1 − d)ⁿ; D = N − E;
  - descuento compuesto racional: E = N · (1 + i)⁻ⁿ; D = N − E;
  - tantos equivalentes: en simple, iₖ = i / k; en compuesta, iₖ = (1 + i)^(1/k) − 1; con el TIN capitalizable k veces, iₖ = jₖ / k y TAE = (1 + iₖ)ᵏ − 1.
- **Sin referencias a libros de texto.** Ni el código, ni los enunciados, ni las pruebas, ni la documentación nombran un libro ni copian sus ejemplos. Los ejemplos de las pruebas son propios y están resueltos aparte en este plan.
- **Criterio didáctico** (mejoras sobre la presentación habitual):
  - en simple, los intereses van antes que el capital final, para que se vea dónde está el fallo;
  - la pista del tipo equivalente explica el porqué: en simple los tantos son proporcionales; en compuesta, no, porque los intereses generan intereses;
  - en el descuento racional, «Ver cómo se calcula» del descuento enseña que es el interés simple del efectivo: D = E · i · n;
  - en la incógnita tiempo, el enunciado pide la unidad (días, meses, años o períodos) y la pista enseña a despejar n; en compuesta, con logaritmos.
- Niveles (spec 3.6): en «Como en el examen» no hay pistas, explicaciones ni «Ver cómo se calcula».
- Sin servicios de pago.

## Ejemplos propios resueltos (fuente de verdad de las pruebas)

Calculados aparte, redondeando cada importe al céntimo. Todos los datos son inventados.

**Capitalización simple**
- **S1 · Capital final, con fechas.** Ferretería Lavandera, S. L. coloca 12.000,00 € al 3,5 % simple anual del 15/03/2027 al 12/08/2027; año comercial. Días 150; I = 175,00; Cₙ = 12.175,00. En el nivel guiado, n = 0,4167 años; con n redondeado, I = 175,01: también vale.
- **S2 · Tipo, en meses.** C₀ = 8.000,00; Cₙ = 8.180,00; 9 meses. I = 180,00; i = 3,0000 %.
- **S3 · Con tantos equivalentes.** 5.000,00 € al 0,4 % mensual durante 2 años: tiempo en meses 24; I = 480,00; Cₙ = 5.480,00. (El 4,8 % anual equivale al 2,4 % semestral en simple.)
- **S4 · Tiempo, en días.** C₀ = 20.000,00 al 4 %; I = 263,01; año civil. Días = 263,01 · 365 / (20.000 · 0,04) = 119,998 → 120.
- **S5 · Divisor.** 9.000,00 € al 3 % del 10/02/2027 al 30/06/2027: 140 días; año civil, I = 103,56; año comercial, I = 105,00.
- **S6 · Capital inicial.** Cₙ = 10.300,00 al 4 % en 9 meses: C₀ = 10.300 / 1,03 = 10.000,00. Fallo típico (restar los intereses del capital final): 10.300 − 10.300 · 0,03 = 9.991,00.

**Capitalización compuesta**
- **C1 · Anual.** 15.000,00 € al 4 % efectivo anual durante 6 años: Cₙ = 18.979,79; I = 3.979,79. Fallo típico (en simple): 18.600,00.
- **C2 · Fraccionada con TIN.** 10.000,00 € al 6 % nominal capitalizable por trimestres, 3 años: i₄ = 1,5000 %; 12 trimestres; Cₙ = 11.956,18; TAE = 6,14 % (6,1364). Fallos típicos: Cₙ con el 6 % anual, 11.910,16; en simple, 11.800,00.
- **C3 · Tipo.** C₀ = 9.000,00; Cₙ = 11.486,53; 5 años: i = 5,0000 % (4,99999…).
- **C4 · Tiempo.** C₀ = 7.000,00 al 3 %; Cₙ = 8.867,39: n = 7,999998 → 8 años.
- **C5 · Fraccionada con efectivo anual.** 5.000,00 € al 6 % efectivo anual con capitalización semestral, 5 semestres: i₂ = 2,9563 %; Cₙ = 5.784,09 con el tipo exacto y 5.784,08 con el 2,9563 %: valen las dos.

**Descuento** (descuento del 06/05/2027 con vencimiento el 20/07/2027: 75 días; año comercial)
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
3. **Fechas que cruzan el fin de año o febrero de un año bisiesto, con año civil:** los días son los reales (29 en febrero de 2028) y el divisor sigue siendo 365. Prueba en la tarea 2 y en la tarea 6.
4. **Comercial frente a racional en plazos cortos:** el generador garantiza que D comercial y D racional difieren al menos 0,05 €, para que el fallo «has usado la otra fórmula» se pueda explicar; y la explicación nunca sale si el número del alumno también es el correcto. Prueba en la tarea 3 y en la tarea 5.
5. **Peso del resultado final** (spec 5.4): en S1, con los días y los intereses mal (sin relación entre ellos) y el capital final coherente con los intereses del alumno, la nota es 5 (2 de 4 puntos: el final pesa 2); con todo bien, 10. Prueba en la tarea 5.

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
  - `type Compounding = 'anual' | 'fraccionada'`; `COMPOUNDINGS`;
  - `type CapitalSettings = { simpleUnknowns: CapUnknown[]; timeUnits: TimeUnit[]; equivalents: boolean; compoundUnknowns: CompoundUnknown[]; compounding: Compounding[]; discountUnknowns: DiscountUnknown[] }`;
  - `GroupSettings.capital`; `DEFAULT_SETTINGS.capital` = todas las listas completas y `equivalents: true`;
  - `parseSettings`: las listas se filtran con `someOf` (vacías → por defecto); `equivalents` booleano.

Decisiones:
- las unidades de tiempo (días, meses, años) solo se eligen para la capitalización simple, como dice la spec; el descuento simple va siempre en días entre dos fechas (es como se descuenta un efecto) y el compuesto, en años;
- «con tantos equivalentes» en simple: el tipo se da por mes, trimestre o semestre y el tiempo en otra unidad, y se pide el tipo equivalente en la unidad del tiempo;
- en compuesta, «fraccionada» da el tipo como TIN capitalizable k veces o como efectivo anual (al azar) y pide el tipo del período; con el TIN, también la TAE.

Sin migración: los JSON sin `capital` se leen con los valores por defecto.

- [ ] **Step 1: Escribir la prueba que falla**

```ts
test('ajustes de capitalización: por defecto, valores válidos y listas vacías', () => {
  expect(parseSettings({}).capital).toEqual(DEFAULT_SETTINGS.capital);
  const s = parseSettings({ capital: { simpleUnknowns: ['tipo', 'otro'], timeUnits: ['dias'], equivalents: false, compoundUnknowns: ['final'], compounding: ['fraccionada'], discountUnknowns: ['nominal'] } }).capital;
  expect(s).toEqual({ simpleUnknowns: ['tipo'], timeUnits: ['dias'], equivalents: false, compoundUnknowns: ['final'], compounding: ['fraccionada'], discountUnknowns: ['nominal'] });
  expect(parseSettings({ capital: { simpleUnknowns: [], timeUnits: [], compoundUnknowns: [], compounding: [], discountUnknowns: [], equivalents: 'sí' } }).capital).toEqual(DEFAULT_SETTINGS.capital);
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
  - `type Time = { unit: 'fechas'; from: IsoDate; to: IsoDate; basis: YearBasis } | { unit: 'dias'; days: number; basis: YearBasis } | { unit: 'meses'; count: number } | { unit: 'anios'; count: number } | { unit: 'periodos'; count: number; k: number }` (`'dias'` es el tiempo pedido como incógnita en días; `'periodos'`, compuesta fraccionada: `count` períodos de 1/k de año);
  - `type RateGiven = { pct: number; k: number; nominal: boolean }`: en simple, tipo de 1/k de año (k = 1 anual, 2 semestral, 4 trimestral, 12 mensual); en compuesta, tipo anual: efectivo (`nominal: false`) o TIN capitalizable k veces (`nominal: true`); en descuento, anual y `k = 1`;
  - `type Operation = { law: Law; unknown: Unknown; company: string; other: string; capital: Cents; result: Cents; rate: RateGiven; time: Time }` (`capital` es C₀ o N; `result` es Cₙ o E; `other`, el banco o la clientela);
  - `days(t: Time): number | null` (fechas → `daysBetween`; `'dias'` → `days`; si no, `null`);
  - `years(t: Time): number` (días / base, meses / 12, años, períodos / k);
  - `periodRate(o: Operation): number` (tanto por uno, exacto, del período en que se cuenta el tiempo: en simple con equivalentes, el tipo equivalente en la unidad del tiempo; en simple sin equivalentes y en los descuentos, el anual; en compuesta, iₖ por la fórmula de su tipo, o el anual si la capitalización es anual);
  - `type Solution = { days: number | null; periodRatePct: number | null; n: number; interest: Cents; capital: Cents; result: Cents; ratePct: number; time: number; taePct: number | null }` (`interest` es I o D; `time`, en la unidad que pide la incógnita: días, meses, años o períodos);
  - `solve(o: Operation, rate?: number): Solution`: todo a partir de los valores «verdaderos» de la operación; con `rate`, usa ese tipo del período (el redondeado del alumno) en lugar del exacto;
  - `LAW_NAMES: Record<Law, string>` = «Capitalización simple», «Capitalización compuesta», «Descuento simple comercial», «Descuento simple racional», «Descuento compuesto comercial», «Descuento compuesto racional».

Reglas:
- simple con tantos equivalentes: el tipo equivalente es el de la unidad del tiempo (`'meses'` → mensual, `'anios'` → anual): iₑ = pct · k / k′ (k′ = 12 o 1); I = C₀ · iₑ · cuenta; sin equivalentes, el tipo es anual (k = 1) y n = `years(t)`;
- simple: I = `roundCents(C₀ · i · n)` y Cₙ = C₀ + I (el capital final usa I redondeado);
- compuesta: Cₙ = `roundCents(C₀ · (1 + iₖ)^m)` con m = períodos (o años si es anual); I = Cₙ − C₀;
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
test('C5: con el tipo exacto y con el 2,9563 %', () => {
  expect(ratePct4(periodRate(C5))).toBe(2.9563);
  expect(solve(C5).result).toBe(e(5784.09));
  expect(solve(C5, 0.029563).result).toBe(e(5784.08));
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
- simple: tipo anual del 1 al 8 % en pasos de 0,25; con equivalentes, tipo mensual del 0,20 al 0,70 %, trimestral del 0,5 al 2 % o semestral del 1 al 4 %, en pasos de 0,05; tiempo: fechas de 30 a 330 días dentro de 2027–2028, de 2 a 18 meses o de 1 a 5 años, según `timeUnits`;
- compuesta: tipo del 1,5 al 7 % en pasos de 0,25; anual, de 2 a 10 años; fraccionada, k entre 2, 4 y 12 y de 1 a 5 años (como mucho 60 períodos);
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
    expect(generateOperation(seed, s, 'compuesta').time.unit).toBe('periodos');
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
  - `rateGivenText(o: Operation): string` (p. ej. «al 3,50 % simple anual», «al 0,40 % mensual», «al 6,00 % nominal anual capitalizable por trimestres», «al 6,00 % efectivo anual», «a un tipo de descuento del 5,00 % anual»);
  - `timeText(t: Time): string` («del 15/03/2027 al 12/08/2027», «durante 9 meses», «durante 3 años», «durante 5 semestres»);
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
| `ie` | Tipo equivalente (%) | simple con equivalentes; compuesta fraccionada | `rate` |
| `n` | Tiempo en años (n) | solo guiado, en simple con fechas o meses y en los descuentos simples | `rate`, 4 decimales |
| `I` / `D` | Intereses / Descuento | siempre, antes del resultado (en el racional, después de `E`) | `amount` |
| incógnita | `Cn`, `C0`, `E`, `N`, `i` (tipo, %), `t` (tiempo, en su unidad) | según `unknown` | `amount`, `rate` o `integer` |
| `tae` | TAE (%) | compuesta fraccionada con TIN | `rate`, tolerancia 0,005 |

  Con incógnita `final` en simple, la incógnita es `Cn`; con `interes`, la casilla `I` es la incógnita y no hay `Cn`. Con `descuento`, `D` es la incógnita; con `efectivo`, la incógnita es `E`.
  - las casillas que dependen de un tipo o de n que escribe el alumno usan `accepts`: valen con el valor exacto o con el del alumno (`ratePct4`, n con 4 decimales);
  - la casilla de la incógnita tiene `weight` = número de las demás casillas (mínimo 1).

Ayuda (`help.ts`), por casilla: `label`, `hint` con la fórmula en la notación del módulo y `show` con los números del alumno. Fallos típicos (id → cálculo):
- `d`: `cuenta-primer-dia` (días + 1); `meses-de-30` (días contando meses de 30);
- `I` simple: `divisor-cambiado` (con la otra base); `tiempo-sin-convertir` (meses o días tomados como años); `tipo-sin-equivalente` (con equivalentes: el tipo dado sin pasar a la unidad del tiempo);
- `Cn` simple: `solo-intereses` (Cₙ = I);
- `C0` simple: `resta-intereses` (Cₙ − Cₙ · i · n);
- `ie`: `proporcional-en-compuesta` (iₖ = i / k con el efectivo anual); `equivalente-con-tin` ((1 + j)^(1/k) − 1 con el TIN);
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
test('S1 examen: días, intereses y capital final', () => {
  const ex = buildCapitalExercise(S1, 'examen', { seed: 1, exerciseId: 'capitalizacion.simple' });
  expect(ex.sheet.cells.map((c) => c.id)).toEqual(['d', 'I', 'Cn']);
  expect(solveSheet(ex.sheet)).toEqual({ d: 150, I: e(175), Cn: e(12175) });
  expect(ex.sheet.cells.find((c) => c.id === 'Cn')!.weight).toBe(2);
  expect(ex.help.I.hint).toBeUndefined(); // sin ayuda en el examen
});
test('S1 guiado: n redondeado también vale', () => {
  const ex = buildCapitalExercise(S1, 'guiado', { seed: 1, exerciseId: 'capitalizacion.simple.guiado' });
  expect(ex.sheet.cells.map((c) => c.id)).toEqual(['d', 'n', 'I', 'Cn']);
  const r = gradeSheet(ex.sheet, { d: '150', n: '0,4167', I: '175,01', Cn: '12175,01' });
  expect(['d', 'n', 'I', 'Cn'].map((id) => r.cells[id].status)).toEqual(['ok', 'ok', 'ok', 'ok']);
});
test('C5: el resultado con el tipo redondeado vale', () => {
  const ex = buildCapitalExercise(C5, 'examen', { seed: 1, exerciseId: 'capitalizacion.compuesta' });
  for (const Cn of ['5784,08', '5784,09']) expect(gradeSheet(ex.sheet, { ie: '2,9563', Cn }).cells.Cn.status, Cn).toBe('ok');
});
test('C2: TAE con 2 decimales', () => {
  const ex = buildCapitalExercise(C2, 'examen', { seed: 1, exerciseId: 'capitalizacion.compuesta' });
  for (const [tae, st] of [['6,14', 'ok'], ['6,1364', 'ok'], ['6,00', 'wrong']]) expect(gradeSheet(ex.sheet, { tae }).cells.tae.status).toBe(st);
});
test('fallos típicos con las cifras de los ejemplos', () => {
  const g = (o: Operation, a: Record<string, string>, id: string) =>
    diagnose(buildCapitalExercise(o, 'guiado', { seed: 1, exerciseId: 'x' }), a, id)?.id;
  expect(g(S1, { d: '151' }, 'd')).toBe('cuenta-primer-dia');
  expect(g(S6, { C0: '9991,00' }, 'C0')).toBe('resta-intereses');
  expect(g(C1, { Cn: '18600,00' }, 'Cn')).toBe('en-simple');
  expect(g(C2, { ie: '1,5', Cn: '11910,16' }, 'Cn')).toBe('tipo-anual');
  expect(g(D1, { d: '75', n: '0,2083', D: '61,86' }, 'D')).toBe('racional');
  expect(g(D5, { d: '60', n: '0,1667', D: '50', i: '7,5949' }, 'i')).toBe('sobre-el-efectivo');
  expect(g(D6, { d: '90', n: '0,25', N: '2994,25' }, 'N')).toBe('suma-descuento-al-efectivo');
});
test('peso del resultado: dos intermedios mal y el final con arrastre', () => {
  const ex = buildCapitalExercise(S1, 'examen', { seed: 1, exerciseId: 'x' });
  expect(gradeSheet(ex.sheet, { d: '150', I: '175', Cn: '12175' }).grade).toBe(10);
  expect(gradeSheet(ex.sheet, { d: '151', I: '180,00', Cn: '12180,00' }).grade).toBe(5); // d e I mal; Cn con arrastre (peso 2)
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
  - `ratesStep` (`capitalizacion.tantos`, «Tantos equivalentes y TAE»): cuatro filas en orden al azar: un tipo simple proporcional, un equivalente compuesto desde el efectivo anual, un tipo del período desde el TIN y una TAE desde el TIN; casillas `t.0`…`t.3` (`rate`; la TAE con tolerancia 0,005); fallos `proporcional-en-compuesta`, `equivalente-con-tin`, `tae-es-el-tin`;
  - `formulaStep` (`capitalizacion.formula`, «¿Qué fórmula aplico?»): cuatro situaciones (`lawSituation`) de cuatro leyes distintas, en orden al azar; casillas `choice` `f.0`…`f.3` con las opciones de `LAW_NAMES`.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
const STEPS: Record<string, [(seed: number, s: GroupSettings) => Exercise, string]> = {
  'capitalizacion.dias': [daysStep, 'd'], 'capitalizacion.tantos': [ratesStep, 't'], 'capitalizacion.formula': [formulaStep, 'f'],
};
// por cada uno: 30 semillas, id y nivel correctos, 4 casillas con su prefijo, ayuda (label y hint), showCalc y diagnose sin lanzar
test('días con las fechas de los ejemplos', () => {
  const ex = buildDaysStep({ pairs: [['2027-03-15', '2027-08-12'], ['2028-02-10', '2028-03-10'], ['2027-12-20', '2028-01-15'], ['2027-05-06', '2027-07-20']] }, 1);
  expect(solveSheet(ex.sheet)).toEqual({ 'd.0': 150, 'd.1': 29, 'd.2': 26, 'd.3': 75 });
  expect(diagnose(ex, { 'd.0': '151' }, 'd.0')?.id).toBe('cuenta-primer-dia');
});
test('tantos: 6 % efectivo semestral → 2,9563; TIN 6 % trimestral → 1,5000 y TAE 6,14', () => { /* buildRatesStep con datos fijos */ });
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
  - «Tiempo en»: casillas Días, Meses, Años;
  - «Con tantos equivalentes» (casilla);
  - «Capitalización compuesta: qué se calcula»: casillas Capital final, Capital inicial, Tipo de interés, Tiempo;
  - «Capitalización»: casillas Anual, Fraccionada;
  - «Descuento: qué se calcula»: casillas Descuento, Efectivo, Nominal, Tipo, Tiempo;
  - si se desmarcan todas las casillas de una lista, se guarda el valor por defecto y se avisa con `<p role="alert" className="error">`: «Marca al menos una opción».

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('el bloque de capitalización está listo: 3 paso a paso, 3 guiados y 6 de examen', () => {
  expect(BLOCKS.filter((b) => b.ready).map((b) => b.id)).toEqual(['presupuesto', 'capitalizacion', 'cuentas', 'prestamos']);
  const c = CATALOG.filter((e) => e.block === 'capitalizacion');
  expect(c.map((e) => e.level)).toEqual(['paso', 'paso', 'paso', 'guiado', 'guiado', 'guiado', 'examen', 'examen', 'examen', 'examen', 'examen', 'examen']);
  for (const e of c) for (let seed = 1; seed <= 5; seed++) {
    const ex = e.generate(seed, DEFAULT_SETTINGS);
    expect([ex.exerciseId, ex.level]).toEqual([e.id, e.level]);
    expect(() => solveSheet(ex.sheet)).not.toThrow();
  }
});
// SettingsEditor: desmarcar «Intereses» → simpleUnknowns sin 'interes'; desmarcar «Con tantos equivalentes» → equivalents false;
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
