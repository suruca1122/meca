# Finan-Rey · Plan 6: rentas financieras — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El alumnado calcula el valor actual, el valor final o el término de rentas constantes pospagables o prepagables, inmediatas, diferidas o anticipadas, temporales o perpetuas, con pagos anuales o fraccionados. Lo hace en tres niveles, con corrección con arrastre, explicación de los fallos típicos y «Ver cómo se calcula». El profesorado abre los ejercicios y elige las variantes del bloque.

**Architecture:** Sigue el patrón de capitalización (plan 5) y de préstamos (plan 4):
- un modelo puro (`rentas/model.ts`) describe una renta y calcula sus valores;
- un generador con semilla inventa rentas y adapta los ajustes que no casan (una perpetua no tiene valor final);
- una hoja de casillas por nivel pide el tanto del período, el número de términos, los períodos de diferimiento o anticipación, el factor (valor de la renta unitaria), el valor de la renta en su origen o en su final y el resultado;
- cuatro ejercicios paso a paso entrenan las destrezas sueltas.

No hay piezas nuevas en el motor. Se reutilizan:
- `RateGiven` y `periodRate` de `loans/model.ts`;
- `rateHelp`, `mk` y `pct4` de `loans/help.ts`;
- `annuityFactor` de `finance.ts`;
- `ordinal` de `loans/text.ts`.

**Tech Stack:** React 19, TypeScript, Vite, Vitest + Testing Library, Supabase (Postgres, RLS, pgTAP), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-finan-rey-design.md`, apartados 3, 3.4, 3.6, 3.7, 4, 4.1, 5, 5.3 y 5.4.

**Planes anteriores:**
- plan 2: `exercise.ts`, `catalog.ts`, `settings.ts`, la pantalla de práctica y «Bloques y ajustes»;
- plan 4: `loans/`, `finance.ts`, `CellSpec.tolerance` y las casillas `choice`;
- plan 5: `capital/`, el patrón `accepts` con los valores del alumno y el peso de la casilla final.

**Hoja de ruta:** después de este plan, exámenes y nota.

## Global Constraints

- Interfaz en español de España, con lenguaje inclusivo (alumnado, profesorado, Administración).
- Colores (spec 9): azul oscuro `#0F2A4D`, azul `#1B5EAB`, fondo `#F3F5F8`, dorado `#E3B341`. El verde solo marca casilla correcta; el rojo, casilla mal o importe negativo.
- Importes en céntimos enteros, redondeados al céntimo con el medio céntimo hacia arriba (`roundCents`). Tolerancia ±1 céntimo.
- El motor no usa `Math.random`, `Date.now` ni el entorno. Misma semilla y mismos ajustes → mismo ejercicio. Los archivos de `_shared/finan/` no tienen dependencias y se importan con extensión `.ts`.
- **Lo que rellena el alumnado** (spec 3.4): el tanto del período (si es fraccionada), el factor o valor de la renta cuando se calcula aparte, y el resultado final. Además, como en el plan 5, el número de términos n y los períodos de diferimiento o anticipación cuando hay que pasar los años a períodos.
- **Solo la fórmula, sin tablas financieras** (spec 13, valor por defecto).
- **Rentas constantes:** las variables quedan fuera (spec 3.4).
- **Tipo de interés:** como en los préstamos, el enunciado da un efectivo anual o un TIN capitalizable con la misma frecuencia que los pagos (ajuste `rateGiven`).
  - Con pagos fraccionados, el alumnado pasa al tipo del período: iₖ = (1 + i)^(1/k) − 1 con el efectivo, iₖ = j / k con el TIN.
  - Con pagos anuales, el tipo se da siempre efectivo anual y no hay casilla del tipo del período.
- **Tiempo:** la duración, el diferimiento y la anticipación se dan en años. El alumnado los pasa a períodos (n = años · k; d = años · k; h = años · k) y los escribe en su casilla cuando k > 1.
- **Redondeo** (spec 4.1):
  - el tipo del período, en tanto por ciento con 4 decimales (tolerancia ±0,0001);
  - el factor (valor de la renta unitaria), con 4 decimales (tolerancia ±0,0001);
  - los importes, al céntimo; cada cálculo siguiente usa el importe ya redondeado (el valor en el origen antes que el valor actual diferido);
  - **lo que se calcula con el tipo o el factor se acepta con el valor exacto o con el que ha escrito el alumno**, igual que en el plan 5;
  - n, d y h son números enteros.
- **Notación** (la habitual del módulo): a término, i tipo del período, n número de términos, d períodos de diferimiento, h períodos de anticipación, V₀ valor actual, Vₙ valor final. Fórmulas:
  - renta unitaria pospagable: aₙ⌉ᵢ = (1 − (1 + i)⁻ⁿ) / i; sₙ⌉ᵢ = ((1 + i)ⁿ − 1) / i;
  - prepagable: äₙ⌉ᵢ = (1 + i) · aₙ⌉ᵢ; s̈ₙ⌉ᵢ = (1 + i) · sₙ⌉ᵢ;
  - perpetua: a∞ = 1 / i; ä∞ = (1 + i) / i;
  - V₀ = a · aₙ⌉ᵢ (o con el factor que toque); Vₙ = a · sₙ⌉ᵢ;
  - diferida d períodos: V₀ = V · (1 + i)⁻ᵈ, donde V es el valor de la renta en su origen (dentro de d períodos);
  - anticipada h períodos (valor final h períodos después de terminar): V = Vₙ · (1 + i)ʰ;
  - término: a = V / factor, llevando antes el dato al origen o al final de la renta.
- **Diferida y anticipada (decidido para este plan):**
  - la diferida se pide con el valor actual y la anticipada con el valor final, que es como tienen sentido. Una perpetua puede ser diferida, nunca anticipada;
  - el enunciado dice el diferimiento («la renta está diferida 2 años») y, para que no haya dudas, cuándo es el primer pago («el primer pago, al final del tercer año» si es pospagable; «al principio del tercer año» si es prepagable).
- **Sin referencias a libros de texto.** Ni el código, ni los enunciados, ni las pruebas, ni la documentación nombran un libro ni copian sus ejemplos. Los ejemplos de las pruebas son propios y están resueltos aparte en este plan.
- **Criterio didáctico** (mejoras sobre la presentación habitual):
  - el factor va en su casilla antes del resultado, para que se vea si el fallo está en la fórmula o en el producto;
  - la pista del factor prepagable explica el porqué: cada pago se adelanta un período, así que gana un período más de intereses, (1 + i);
  - la pista de la diferida enseña a valorar en dos pasos: primero la renta en su origen, como si fuera inmediata, y después se descuenta ese importe d períodos;
  - «Ver cómo se calcula» enseña la cuenta con los números del alumno.
- **Niveles** (spec 3.6): en «Como en el examen» no hay pistas, explicaciones ni «Ver cómo se calcula». La ayuda solo lleva `label` y los fallos típicos, que se registran, como en el plan 5.
- **Peso del resultado** (spec 5.4): `weight` de la casilla final = número de las demás casillas (mínimo 1).
- Sin servicios de pago.

## Ejemplos propios resueltos (fuente de verdad de las pruebas)

Calculados aparte, redondeando cada importe al céntimo. Todos los datos son inventados.

- **R1 · Inmediata, pospagable, anual, valor actual.** 2.000,00 € al final de cada año durante 5 años, al 4 % efectivo anual.
  - Resolución: factor a₅⌉ = 4,4518; V₀ = 8.903,64. Con el factor escrito (4,4518), V₀ = 8.903,60, que también vale.
  - Fallos típicos: prepagable, factor 4,6299 y V₀ 9.259,79; valor final, factor 5,4163; sumar los términos, 10.000,00.
- **R2 · Inmediata, prepagable, mensual, valor final.** 150,00 € al principio de cada mes durante 3 años, TIN del 3 % capitalizable por meses.
  - Resolución: i₁₂ = 0,2500 %; n = 36; factor s̈₃₆⌉ = 37,7146; Vₙ = 5.657,19.
  - Fallos típicos: pospagable, factor 37,6206; n en años, n = 3.
- **R3 · Inmediata, pospagable, trimestral, efectivo anual.** 600,00 € al final de cada trimestre durante 4 años, al 5 % efectivo anual.
  - Resolución: i₄ = 1,2272 %; n = 16; factor 14,4470; V₀ = 8.668,23.
  - Con el factor escrito (14,4470), V₀ = 8.668,20. Con el tipo escrito (1,2272 %), factor 14,4471 y V₀ 8.668,24. Valen todos.
  - Fallo típico (tipo proporcional): 1,2500 %.
- **R4 · Diferida 2 años, pospagable, anual, valor actual.** 3.000,00 € al final de cada año durante 6 años, al 4,5 % efectivo anual. Primer pago al final del tercer año.
  - Resolución: factor a₆⌉ = 5,1579; valor en el origen V = 15.473,62 (con el factor escrito, 15.473,70); V₀ = 15.473,62 · 1,045⁻² = 14.169,66.
  - Fallos típicos: olvidar el diferimiento, 15.473,62; capitalizar en lugar de descontar, 16.897,58; descontar un año de más, 13.559,48.
- **R5 · Anticipada 1 año, prepagable, semestral, valor final.** 1.000,00 € al principio de cada semestre durante 3 años, TIN del 4 % capitalizable por semestres; valor 1 año después de terminar.
  - Resolución: i₂ = 2,0000 %; n = 6; h = 2; factor s̈₆⌉ = 6,4343; V = 6.434,28; valor final = 6.434,28 · 1,02² = 6.694,22.
  - Fallos típicos: olvidar la anticipación, 6.434,28; descontar en lugar de capitalizar, 6.184,43; h en años, 6.562,97.
- **R6 · Perpetua, pospagable, trimestral, TIN.** 1.200,00 € al final de cada trimestre, TIN del 6 % capitalizable por trimestres.
  - Resolución: i₄ = 1,5000 %; factor 66,6667; V₀ = 80.000,00. Si es prepagable, factor 67,6667 y V₀ 81.200,00.
- **R6b · Perpetua con efectivo anual.** 1.200,00 € al final de cada trimestre, al 6 % efectivo anual.
  - Resolución: i₄ = 1,4674 %; V₀ = 81.778,15. Con el tipo escrito (1,4674 %), V₀ = 81.777,29: también vale.
- **R7 · Término a partir del valor actual.** Compra a plazos de 20.000,00 € con pagos al final de cada mes durante 4 años, TIN del 6 % capitalizable por meses.
  - Resolución: i₁₂ = 0,5000 %; n = 48; factor a₄₈⌉ = 42,5803; a = 469,70.
  - Fallos típicos: multiplicar en lugar de dividir, 851.606,36; n en años, 5.062,66.
- **R8 · Término a partir del valor final.** Ahorro de 10.000,00 € en 5 años con ingresos al principio de cada año, al 3 % efectivo anual.
  - Resolución: factor s̈₅⌉ = 5,4684; a = 1.828,69.
  - Fallo típico (pospagable): 1.883,55.
- **R9 · Término de una diferida.** V₀ = 30.000,00 hoy; renta diferida 1 año, pospagable, trimestral, durante 5 años, al 4 % efectivo anual.
  - Resolución: i₄ = 0,9853 %; d = 4; n = 20; factor 18,0722; valor en el origen V = 30.000 · 1,04 = 31.200,00; a = 1.726,41.
  - Fallo típico (olvidar el diferimiento): 1.660,01.

## Review Focus

1. **Perpetua con el tipo del período redondeado (R6b):** el resultado es muy sensible al tipo. Quien usa el 1,4674 % y llega a 81.777,29 está bien, igual que quien usa el exacto (81.778,15). Prueba en la tarea 5.
2. **Factor redondeado a 4 decimales (R3, R4):** el resultado calculado con el factor escrito vale (8.668,20, 15.473,70 y lo que sigue de él), y también el calculado con el tipo escrito. Prueba en la tarea 5.
3. **Ajustes que no casan:** el generador nunca lanza, con ninguna combinación de una sola opción que permita el editor. Se adapta así:
   - el valor final siempre es de una temporal;
   - el valor actual usa inmediata si solo está marcada la anticipada;
   - el valor final usa inmediata si solo está marcada la diferida;
   - una perpetua nunca es anticipada;
   - con pagos solo anuales y TIN, el tipo se da efectivo.
   Prueba en la tarea 3.
4. **Prepagable diferida:** el enunciado dice cuándo es el primer pago, y el valor actual es V · (1 + i)⁻ᵈ con la renta prepagable valorada en su origen. No se descuenta un período de más ni de menos. Prueba en las tareas 4 y 5.
5. **Peso del resultado (spec 5.4):** en R3 (casillas ip, n, f y V₀; el final pesa 3), con el tipo, n y el factor mal y V₀ coherente con el factor del alumno, la nota es 5. Con todo bien, 10. Prueba en la tarea 5.

---

### Task 1: Ajustes del bloque de rentas

**Files:**
- Modify: `supabase/functions/_shared/finan/settings.ts`, `tsconfig.app.json` (incluye `supabase/functions/_shared/finan/rentas/*.ts`)
- Test: `tests/unit/finan/settings.test.ts`

**Interfaces:**
- Produces:
  - `type AnnuityTiming = 'pospagable' | 'prepagable'`; `ANNUITY_TIMINGS`;
  - `type Deferral = 'inmediata' | 'diferida' | 'anticipada'`; `DEFERRALS`;
  - `type Duration = 'temporal' | 'perpetua'`; `DURATIONS`;
  - `type RentasSettings = { timings: AnnuityTiming[]; deferrals: Deferral[]; durations: Duration[]; frequencies: Frequency[]; rateGiven: 'efectivo' | 'nominal' | 'ambos' }`;
  - `GroupSettings.rentas`;
  - `DEFAULT_SETTINGS.rentas` = todas las listas completas, `frequencies: FREQUENCIES` (anual incluida: la spec pide períodos anuales o fraccionados) y `rateGiven: 'ambos'`;
  - `parseSettings`: listas con `someOf`; `rateGiven` con `oneOf`.

Qué se calcula (valor actual, valor final o término) no es un ajuste: es el ejercicio que abre el profesorado (tarea 7).

Sin migración: los JSON sin `rentas` se leen con los valores por defecto.

- [ ] **Step 1: Escribir la prueba que falla**

```ts
test('ajustes de rentas: por defecto, valores válidos y listas vacías', () => {
  expect(parseSettings({}).rentas).toEqual(DEFAULT_SETTINGS.rentas);
  expect(parseSettings({ rentas: { timings: ['prepagable', 'otra'], deferrals: ['diferida'], durations: ['perpetua'], frequencies: ['mensual'], rateGiven: 'nominal' } }).rentas)
    .toEqual({ timings: ['prepagable'], deferrals: ['diferida'], durations: ['perpetua'], frequencies: ['mensual'], rateGiven: 'nominal' });
  expect(parseSettings({ rentas: { timings: [], deferrals: [], durations: [], frequencies: [], rateGiven: 'x' } }).rentas).toEqual(DEFAULT_SETTINGS.rentas);
});
```

- [ ] **Step 2: Ejecutar y ver que falla**

Run: `npx vitest run tests/unit/finan/settings.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan/settings.test.ts && npx tsc -p tsconfig.app.json --noEmit`
Expected: PASS, sin errores de tipos.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Rentas: ajustes del bloque"
```

---

### Task 2: Modelo de la renta

**Files:**
- Create: `supabase/functions/_shared/finan/rentas/model.ts`
- Create: `tests/unit/finan/exampleRentas.ts` (exporta `e` y las rentas `R1`–`R9` y `R6b` de este plan como `Annuity`)
- Test: `tests/unit/finan/rentas-model.test.ts`

**Interfaces:**
- Consumes: `RateGiven` y `periodRate` (`loans/model.ts`); `annuityFactor` (`finance.ts`); `Frequency` y `FREQUENCY_K` (`settings.ts`).
- Produces:
  - el tipo de la renta:
    ```ts
    type AnnuityValue = 'actual' | 'final';
    type Annuity = {
      company: string; other: string;
      value: AnnuityValue;            // qué valor se calcula o se da
      unknown: 'valor' | 'termino';
      timing: AnnuityTiming; deferral: Deferral;
      shiftYears: number;             // años de diferimiento o anticipación; 0 si es inmediata
      years: number | null;           // null = perpetua
      frequency: Frequency; rate: RateGiven;
      term: Cents;                    // a: dato, o la solución si es la incógnita
      given: Cents;                   // V₀ o Vₙ dado si la incógnita es el término; si no, 0
    };
    ```
  - `rate(r: Annuity): number`: el tipo del período en tanto por uno (`periodRate` de los préstamos);
  - `termsCount(r): number | null` = years · k;
  - `shiftPeriods(r): number` = shiftYears · k;
  - `unitFactor(r, i = rate(r)): number`: valor de la renta unitaria (de su valor y de su tipo de pago; perpetua 1 / i o (1 + i) / i);
  - `solveAnnuity(r, use: { rate?: number; factor?: number } = {}): { ip: number; n: number | null; d: number; f: number; V: Cents | null; result: Cents }`:
    - `ip` en tanto por ciento;
    - `f` el factor, con el tipo `use.rate` si se da;
    - `use.factor` sustituye al factor en los importes;
    - `V` es el valor en el origen (diferida) o en el final (anticipada), redondeado al céntimo, y `null` si es inmediata;
    - `result`: V₀, Vₙ o a, calculado desde `V` ya redondeado.
  - `ANNUITY_NAMES`: nombres para los textos («renta pospagable», «diferida», «perpetua»…).

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('R1–R9: factores y resultados', () => {
  const s = (r: Annuity) => solveAnnuity(r);
  expect(s(R1)).toMatchObject({ f: expect.closeTo(4.4518, 4), V: null, result: e(8903.64) });
  expect(s(R2)).toMatchObject({ ip: 0.25, n: 36, f: expect.closeTo(37.7146, 4), result: e(5657.19) });
  expect(s(R3)).toMatchObject({ n: 16, result: e(8668.23) });
  expect(s(R3).ip).toBeCloseTo(1.2272, 4);
  expect(s(R4)).toMatchObject({ d: 2, V: e(15473.62), result: e(14169.66) });
  expect(s(R5)).toMatchObject({ n: 6, d: 2, V: e(6434.28), result: e(6694.22) });
  expect(s(R6)).toMatchObject({ n: null, f: expect.closeTo(66.6667, 4), result: e(80000) });
  expect(s({ ...R6, timing: 'prepagable' }).result).toBe(e(81200));
  expect(s(R6b).result).toBe(e(81778.15));
  expect(s(R7)).toMatchObject({ n: 48, result: e(469.7) });
  expect(s(R8).result).toBe(e(1828.69));
  expect(s(R9)).toMatchObject({ d: 4, n: 20, V: e(31200), result: e(1726.41) });
});
test('con el factor o el tipo del alumno', () => {
  expect(solveAnnuity(R1, { factor: 4.4518 }).result).toBe(e(8903.6));
  expect(solveAnnuity(R3, { factor: 14.447 }).result).toBe(e(8668.2));
  expect(solveAnnuity(R3, { rate: 0.012272 }).result).toBe(e(8668.24));
  expect(solveAnnuity(R4, { factor: 5.1579 }).V).toBe(e(15473.7));
  expect(solveAnnuity(R6b, { rate: 0.014674 }).result).toBe(e(81777.29));
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/rentas-model.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `rentas/model.ts` y `exampleRentas.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Rentas: modelo de la renta"
```

---

### Task 3: Generador

**Files:**
- Create: `supabase/functions/_shared/finan/rentas/scenario.ts`
- Test: `tests/unit/finan/rentas-scenario.test.ts`

**Interfaces:**
- Consumes: tareas 1 y 2; `createRng`; las listas de nombres de empresas y bancos que ya usa `capital/scenario.ts`.
- Produces:
  - `type AnnuityAsk = 'actual' | 'final' | 'termino'`;
  - `generateAnnuity(seed: number, s: GroupSettings, ask: AnnuityAsk): Annuity`.

Reglas:
- **Qué se pide:**
  - `actual`: valor actual, con inmediata o diferida (de los ajustes; si no queda ninguna, inmediata) y temporal o perpetua;
  - `final`: valor final, siempre temporal, con inmediata o anticipada (si no queda ninguna, inmediata);
  - `termino`: el término a partir de V₀ o de Vₙ (al azar entre los que permitan los ajustes, con las reglas anteriores; una perpetua, solo desde V₀).
- **Frecuencia y tipo:**
  - frecuencia de los ajustes;
  - tipo efectivo o TIN según `rateGiven`; con pagos anuales, siempre efectivo;
  - tipos del 2,00 % al 7,00 %, de 0,25 en 0,25.
- **Duración y desplazamiento:**
  - duración de 2 a 10 años (mensual, como mucho 6);
  - diferimiento de 1 a 3 años; anticipación de 1 a 2 años.
- **Término:**
  - anual, de 1.000 a 6.000 €, de 50 en 50;
  - semestral, de 500 a 3.000;
  - trimestral, de 200 a 1.500, de 10 en 10;
  - mensual, de 50 a 600, de 10 en 10.
- **Dato cuando la incógnita es el término:**
  - V₀ de 5.000 a 60.000 €, de 500 en 500;
  - Vₙ de 3.000 a 30.000 €, de 500 en 500.
- **Variedad:**
  - pospagable o prepagable, de los ajustes;
  - en 60 semillas con los ajustes por defecto, cada combinación de valor (actual o final) y momento (inmediata, diferida o anticipada) que tenga sentido sale al menos una vez.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('determinista y dentro de los rangos', () => {
  for (const ask of ['actual', 'final', 'termino'] as const) for (let seed = 1; seed <= 200; seed++) {
    const r = generateAnnuity(seed, DEFAULT_SETTINGS, ask);
    expect(generateAnnuity(seed, DEFAULT_SETTINGS, ask)).toEqual(r);
    if (r.value === 'final') expect(r.years).not.toBeNull();
    if (r.value === 'final') expect(r.deferral).not.toBe('diferida');
    if (r.value === 'actual') expect(r.deferral).not.toBe('anticipada');
    if (r.frequency === 'anual') expect(r.rate.kind).toBe('efectivo');
    expect(r.unknown).toBe(ask === 'termino' ? 'termino' : 'valor');
  }
});
test('ajustes que no casan: nunca lanza', () => {
  const lists = { timings: ANNUITY_TIMINGS, deferrals: DEFERRALS, durations: DURATIONS, frequencies: FREQUENCIES } as const;
  for (const [key, values] of Object.entries(lists)) for (const v of values) for (const rateGiven of ['efectivo', 'nominal', 'ambos'] as const)
    for (const ask of ['actual', 'final', 'termino'] as const) for (let seed = 1; seed <= 20; seed++) {
      const s = parseSettings({ rentas: { [key]: [v], rateGiven } });
      expect(() => generateAnnuity(seed, s, ask), `${key}=${v} ${rateGiven} ${ask}`).not.toThrow();
    }
  const r = generateAnnuity(1, parseSettings({ rentas: { durations: ['perpetua'], deferrals: ['anticipada'] } }), 'final');
  expect([r.years !== null, r.deferral]).toEqual([true, 'anticipada']);
});
test('variedad con los ajustes por defecto', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 60; seed++) for (const ask of ['actual', 'final'] as const) {
    const r = generateAnnuity(seed, DEFAULT_SETTINGS, ask);
    seen.add(`${r.value}-${r.deferral}-${r.years === null ? 'perpetua' : 'temporal'}`);
  }
  for (const k of ['actual-inmediata-temporal', 'actual-diferida-temporal', 'actual-inmediata-perpetua', 'actual-diferida-perpetua', 'final-inmediata-temporal', 'final-anticipada-temporal']) expect(seen).toContain(k);
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/rentas-scenario.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `rentas/scenario.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Rentas: generador"
```

---

### Task 4: Enunciados

**Files:**
- Create: `supabase/functions/_shared/finan/rentas/text.ts`
- Test: `tests/unit/finan/rentas-text.test.ts`

**Interfaces:**
- Consumes: tareas 2 y 3; `formatAmount`; `pct` y `ordinal` (`loans/text.ts`); `PERIOD_NAMES` (`capital/text.ts`).
- Produces:
  - `annuityRateText(r: Annuity): string`: «al 4,00 % efectivo anual», «con un TIN del 3,00 % capitalizable por meses»;
  - `firstPaymentText(r: Annuity): string`:
    - «el primer pago, al final del tercer año»;
    - «el primer pago, al principio del quinto trimestre» (diferida, con el número de período d + 1);
    - «el primer pago, al final del primer mes» (inmediata pospagable);
  - `annuityStatement(r: Annuity, seed: number): StatementBlock[]`:
    - tres redacciones por situación, con lenguaje inclusivo: actual (alquiler cobrado por adelantado, compra a plazos, cesión de un derecho de cobro, renta vitalicia o beca perpetua), final (plan de ahorro, fondo para renovar una máquina) y término (cuota de una compra a plazos, aportación para reunir un importe);
    - dice si los pagos son al final o al principio de cada período, la duración en años (o «de forma indefinida» si es perpetua), el diferimiento o la anticipación en años, el tipo y `firstPaymentText`;
    - el dato que es la incógnita no aparece;
    - termina con lo que se pide («Calcula el valor actual de la renta», «… el valor de la renta 1 año después del último pago», «Calcula el importe de cada pago»);
  - `annuitySituation(r: Pick<Annuity, 'timing' | 'deferral' | 'years' | 'frequency'>, seed: number): string`: una frase corta que describe la renta sin nombrar su clase, para «¿Qué renta es?».

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
const txt = (r: Annuity, seed = 1) => annuityStatement(r, seed).map((b) => (b.kind === 'text' ? b.text : '')).join(' ');
test('enunciado de R4: diferida, con el primer pago', () => {
  for (const s of ['3.000,00 €', '6 años', '4,50 % efectivo anual', 'diferida 2 años', 'el primer pago, al final del tercer año', 'valor actual']) expect(txt(R4)).toContain(s);
});
test('prepagable diferida: el primer pago al principio', () => {
  expect(firstPaymentText({ ...R9, timing: 'prepagable' })).toBe('el primer pago, al principio del quinto trimestre');
  expect(firstPaymentText(R9)).toBe('el primer pago, al final del quinto trimestre');
});
test('el dato que se pide no aparece; la perpetua no tiene duración', () => {
  expect(txt(R7)).toContain('20.000,00 €');
  expect(txt(R7)).not.toContain('469,70');
  expect(txt(R6)).toMatch(/indefinida/);
  expect(txt(R6)).not.toMatch(/durante \d+ años/);
});
test('tres redacciones distintas', () => {
  expect(new Set([1, 2, 3, 4, 5, 6].map((seed) => txt(R1, seed))).size).toBe(3);
});
test('situaciones: no nombran la clase', () => {
  for (let seed = 1; seed <= 30; seed++) for (const r of [R1, R2, R4, R5, R6])
    expect(annuitySituation(r, seed).toLowerCase()).not.toMatch(/pospagable|prepagable|inmediata|diferida|anticipada|perpetua|temporal/);
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/rentas-text.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `rentas/text.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Rentas: enunciados"
```

---

### Task 5: Hojas «Como en el examen» y guiada, con su ayuda

**Files:**
- Create: `supabase/functions/_shared/finan/rentas/help.ts`, `supabase/functions/_shared/finan/rentas/sheet.ts`
- Test: `tests/unit/finan/rentas-sheet.test.ts`

**Interfaces:**
- Consumes: tareas 2–4; `rateHelp`, `mk`, `pct4` y `Help` (`loans/help.ts`); `ratePct4`.
- Produces:
  - `RENTAS_VERSION = 1`;
  - `buildAnnuityExercise(r: Annuity, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`: una tabla «Resultados» con una fila por casilla, en este orden (solo las que aplican):

| Id | Casilla | Cuándo | Tipo |
|---|---|---|---|
| `ip` | Tipo del período (%) | pagos no anuales | `rate`, 4 decimales |
| `n` | Número de términos (n) | temporal y pagos no anuales | `integer` |
| `dp` | Períodos de diferimiento (d) / de anticipación (h) | diferida o anticipada, pagos no anuales | `integer` |
| `f` | Valor actual (o final) de la renta unitaria | siempre; la etiqueta dice cuál y si es prepagable («Valor actual de la renta unitaria prepagable (ä)») | `rate`, 4 decimales, tolerancia 0,0001 |
| `V` | Valor de la renta en su origen / al terminar | diferida o anticipada | `amount` |
| resultado | `V0` (Valor actual), `Vn` (Valor final; con anticipada, «Valor 1 año después del último pago»), `a` (Término) | según lo que se pide | `amount` |

  Con la incógnita término, `V` es el dato llevado al origen (diferida: V₀ · (1 + i)ᵈ) o al final de la renta (anticipada: dato · (1 + i)⁻ʰ).
  - `accepts`:
    - `f` vale con el tipo exacto o con el del alumno, y con n o d del alumno;
    - `V` y el resultado valen con el factor exacto o con el del alumno, y con el tipo exacto o con el del alumno;
    - el resultado de una diferida o anticipada se calcula desde el `V` del alumno (arrastre).
  - Peso: la casilla del resultado tiene `weight` = número de las demás casillas (mínimo 1).

Ayuda (`help.ts`), por casilla: `label`, `hint` con la fórmula en la notación del módulo y `show` con los números del alumno. Fallos típicos (id → cálculo):
- `ip`: los de `rateHelp` (`tipo-proporcional`, `tipo-equivalente-con-tin`, `tipo-anual`, `tipo-tanto-por-uno`);
- `n`: `n-en-anios` (los años);
- `dp`: `d-en-anios` (los años);
- `f`:
  - `pospagable-por-prepagable` (el factor del otro tipo de pago);
  - `actual-por-final` (el factor del otro valor);
  - `n-en-anios` (con n = años);
  - `tipo-anual` (con el tipo anual y los n períodos);
- `V0` inmediata temporal: `suma-terminos` (a · n);
- `V0` diferida: `diferimiento-olvidado` (V); `capitaliza` (V · (1 + i)ᵈ); `un-periodo-de-mas` (V · (1 + i)^−(d+1));
- `Vn` anticipada: `anticipacion-olvidada` (V); `descuenta` (V · (1 + i)⁻ʰ); `h-en-anios` (V · (1 + i)^años);
- `a`: `multiplica` (V · factor); con diferida o anticipada, `diferimiento-olvidado` (el dato ÷ factor).

Cada fallo que depende de una casilla anterior se calcula con los valores del alumno (como `withN` en el plan 5). Cada mensaje es una frase en segunda persona.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
const ex = (r: Annuity, level: 'guiado' | 'examen' = 'examen') => buildAnnuityExercise(r, level, { seed: 1, exerciseId: 'x' });
test('casillas de cada ejemplo', () => {
  expect(ex(R1).sheet.cells.map((c) => c.id)).toEqual(['f', 'V0']);
  expect(ex(R2).sheet.cells.map((c) => c.id)).toEqual(['ip', 'n', 'f', 'Vn']);
  expect(ex(R4).sheet.cells.map((c) => c.id)).toEqual(['f', 'V', 'V0']);
  expect(ex(R5).sheet.cells.map((c) => c.id)).toEqual(['ip', 'n', 'dp', 'f', 'V', 'Vn']);
  expect(ex(R6).sheet.cells.map((c) => c.id)).toEqual(['ip', 'f', 'V0']);
  expect(ex(R9).sheet.cells.map((c) => c.id)).toEqual(['ip', 'n', 'dp', 'f', 'V', 'a']);
  expect(solveSheet(ex(R9).sheet)).toMatchObject({ n: 20, dp: 4, V: e(31200), a: e(1726.41) });
  expect(ex(R3).sheet.cells.find((c) => c.id === 'V0')!.weight).toBe(3);
  expect(ex(R2).help.f.label).toBe('Valor final de la renta unitaria prepagable (s̈)');
  expect(ex(R1).help.f.hint).toBeUndefined(); // sin ayuda en el examen
});
test('factor y tipo redondeados también valen (R3, R4, R6b)', () => {
  for (const V0 of ['8668,20', '8668,23', '8668,24']) expect(gradeSheet(ex(R3).sheet, { ip: '1,2272', n: '16', f: V0 === '8668,24' ? '14,4471' : '14,4470', V0 }).cells.V0.status, V0).toBe('ok');
  expect(gradeSheet(ex(R4).sheet, { f: '5,1579', V: '15473,70', V0: '14169,73' }).cells.V0.status).toBe('ok');
  for (const V0 of ['81777,29', '81778,15']) expect(gradeSheet(ex(R6b).sheet, { ip: '1,4674', V0 }).cells.V0.status, V0).toBe('ok');
});
test('fallos típicos con las cifras de los ejemplos', () => {
  const g = (r: Annuity, a: Record<string, string>, id: string) => diagnose(ex(r, 'guiado'), a, id)?.id;
  expect(g(R1, { f: '4,6299' }, 'f')).toBe('pospagable-por-prepagable');
  expect(g(R1, { f: '5,4163' }, 'f')).toBe('actual-por-final');
  expect(g(R1, { f: '4,4518', V0: '10000' }, 'V0')).toBe('suma-terminos');
  expect(g(R2, { ip: '0,25', n: '3' }, 'n')).toBe('n-en-anios');
  expect(g(R3, { ip: '1,25' }, 'ip')).toBe('tipo-proporcional');
  expect(g(R4, { f: '5,1579', V: '15473,62', V0: '15473,62' }, 'V0')).toBe('diferimiento-olvidado');
  expect(g(R4, { f: '5,1579', V: '15473,62', V0: '16897,58' }, 'V0')).toBe('capitaliza');
  expect(g(R4, { f: '5,1579', V: '15473,62', V0: '13559,48' }, 'V0')).toBe('un-periodo-de-mas');
  expect(g(R5, { ip: '2', n: '6', dp: '2', f: '6,4343', V: '6434,28', Vn: '6184,43' }, 'Vn')).toBe('descuenta');
  expect(g(R7, { ip: '0,5', n: '48', f: '42,5803', a: '851606,36' }, 'a')).toBe('multiplica');
  expect(g(R9, { ip: '0,9853', n: '20', dp: '4', f: '18,0722', V: '31200', a: '1660,01' }, 'a')).toBe('diferimiento-olvidado');
});
test('peso del resultado (R3)', () => {
  expect(gradeSheet(ex(R3).sheet, { ip: '1,2272', n: '16', f: '14,4470', V0: '8668,23' }).grade).toBe(10);
  expect(gradeSheet(ex(R3).sheet, { ip: '1,25', n: '4', f: '3,9', V0: '2340' }).grade).toBe(5); // ip, n y f mal; V0 = 600 · 3,9 con arrastre
});
test('todo lo que se genera se resuelve, con ayuda completa', () => {
  for (const ask of ['actual', 'final', 'termino'] as const) for (let seed = 1; seed <= 60; seed++) {
    const x = buildAnnuityExercise(generateAnnuity(seed, DEFAULT_SETTINGS, ask), 'guiado', { seed, exerciseId: 'x' });
    const sol = solveSheet(x.sheet);
    const answers = Object.fromEntries(x.sheet.cells.map((c) => [c.id, c.kind === 'amount' ? formatAmount(sol[c.id]) : formatRate(sol[c.id])]));
    for (const c of x.sheet.cells) {
      expect(x.help[c.id].hint, `${ask} ${seed} ${c.id}`).toBeTruthy();
      expect(() => showCalc(x, {}, c.id)).not.toThrow();
      expect(gradeSheet(x.sheet, answers).cells[c.id].status, `${ask} ${seed} ${c.id}`).toBe('ok');
    }
  }
});
```

(Si `formatRate` no escribe enteros sin decimales, usa para `n` y `dp` `String(sol[id])`, como en `capital-sheet.test.ts`.)

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/rentas-sheet.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `rentas/help.ts` y `rentas/sheet.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Rentas: hojas guiada y de examen"
```

---

### Task 6: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/rentas/steps.ts`
- Test: `tests/unit/finan/rentas-steps.test.ts`

**Interfaces:**
- Consumes: tareas 2–5.
- Produces, con el patrón `build…(datos, semilla)` + `…Step(seed, settings)` de `capital/steps.ts`:
  - **«El tipo y el número de términos»**: `buildPeriodStep(rows: { frequency: Frequency; rate: RateGiven; years: number }[], seed)` y `periodStep(seed, s)`.
    - 4 filas con las casillas `ip.r` y `n.r`;
    - de las frecuencias de los ajustes sin la anual (si quedan menos de dos, mensual, trimestral y semestral);
    - al menos una fila con efectivo y otra con TIN;
    - fallos de `rateHelp` y `n-en-anios`.
  - **«Valor de la renta unitaria»**: `buildFactorStep(rows: { pct: number; n: number | null; value: AnnuityValue; timing: AnnuityTiming }[], seed)` y `factorStep(seed, s)`.
    - 4 filas con la casilla `f.r`: tipo del período, n (o «perpetua»), qué valor y qué pago;
    - una de las filas es perpetua;
    - fallos `pospagable-por-prepagable` y `actual-por-final`.
  - **«Diferir y anticipar un valor»**: `buildShiftStep(rows: { amount: Cents; pct: number; periods: number; dir: 'descontar' | 'capitalizar' }[], seed)` y `shiftStep(seed, s)`.
    - 3 filas con la casilla `v.r`;
    - la pregunta de cada fila dice el porqué: «el valor de una renta diferida en su origen, llevado a hoy» o «el valor final de una renta anticipada, llevado a la fecha de valoración»;
    - fallos `capitaliza`, `descuenta` y `un-periodo-de-mas`.
  - **«¿Qué renta es?»**: `classifyStep(seed, s)`.
    - 3 situaciones (`annuitySituation`), cada una con tres casillas `choice`:
      - pagos: «Pospagable», «Prepagable»;
      - momento: «Inmediata», «Diferida», «Anticipada»;
      - duración: «Temporal», «Perpetua»;
    - cada casilla con una pista que explica la clave («¿Se paga al principio o al final de cada período?»).

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('tipo y n: 5 % efectivo trimestral → 1,2272 y 16; TIN 3 % mensual → 0,25 y 36', () => {
  const sol = solveSheet(buildPeriodStep([
    { frequency: 'trimestral', rate: { pct: 5, kind: 'efectivo' }, years: 4 },
    { frequency: 'mensual', rate: { pct: 3, kind: 'nominal' }, years: 3 },
  ], 1).sheet);
  expect(sol['ip.0']).toBeCloseTo(1.2272, 4);
  expect([sol['n.0'], sol['ip.1'], sol['n.1']]).toEqual([16, 0.25, 36]);
});
test('factores: 4 % y 5 → 4,4518, 4,6299 y 5,4163; perpetua 1,5 % → 66,6667', () => {
  const sol = solveSheet(buildFactorStep([
    { pct: 4, n: 5, value: 'actual', timing: 'pospagable' }, { pct: 4, n: 5, value: 'actual', timing: 'prepagable' },
    { pct: 4, n: 5, value: 'final', timing: 'pospagable' }, { pct: 1.5, n: null, value: 'actual', timing: 'pospagable' },
  ], 1).sheet);
  [4.4518, 4.6299, 5.4163, 66.6667].forEach((v, r) => expect(sol[`f.${r}`]).toBeCloseTo(v, 4));
});
test('diferir y anticipar: 15.473,62 al 4,5 % 2 períodos → 14.169,66; 6.434,28 al 2 % → 6.694,22', () => {
  const sol = solveSheet(buildShiftStep([
    { amount: e(15473.62), pct: 4.5, periods: 2, dir: 'descontar' }, { amount: e(6434.28), pct: 2, periods: 2, dir: 'capitalizar' },
  ], 1).sheet);
  expect([sol['v.0'], sol['v.1']]).toEqual([e(14169.66), e(6694.22)]);
});
test('¿Qué renta es?: en 30 semillas salen todas las respuestas', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 30; seed++) {
    const x = classifyStep(seed, DEFAULT_SETTINGS);
    const sol = solveSheet(x.sheet);
    for (const c of x.sheet.cells) seen.add(c.options![sol[c.id]]);
  }
  for (const o of ['Pospagable', 'Prepagable', 'Inmediata', 'Diferida', 'Anticipada', 'Temporal', 'Perpetua']) expect(seen).toContain(o);
});
test('los cuatro pasos: deterministas y con pista en cada casilla', () => {
  for (const f of [periodStep, factorStep, shiftStep, classifyStep]) for (let seed = 1; seed <= 10; seed++) {
    const x = f(seed, DEFAULT_SETTINGS);
    expect(JSON.stringify(f(seed, DEFAULT_SETTINGS))).toBe(JSON.stringify(x));
    for (const c of x.sheet.cells) expect(x.help[c.id].hint).toBeTruthy();
  }
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/rentas-steps.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `rentas/steps.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Rentas: ejercicios paso a paso"
```

---

### Task 7: Catálogo, bloque abierto y opciones en «Bloques y ajustes»

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`, `src/finan/SettingsEditor.tsx`
- Test: `tests/unit/finan/catalog.test.ts`, `tests/unit/SettingsEditor.test.tsx`, `tests/unit/ExerciseMap.test.tsx`

**Interfaces:**
- Produces:
  - `BLOCKS`: `rentas` pasa a `ready: true`, y ya no queda ningún bloque «Próximamente».
  - `CATALOG`: las entradas del bloque, después de las de cuentas (orden de `BLOCKS`) y en este orden:

| Id | Nivel | Título | Genera |
|---|---|---|---|
| `rentas.tipo` | paso | El tipo y el número de términos | `periodStep` |
| `rentas.factor` | paso | Valor de la renta unitaria | `factorStep` |
| `rentas.mover` | paso | Diferir y anticipar un valor | `shiftStep` |
| `rentas.clase` | paso | ¿Qué renta es? | `classifyStep` |
| `rentas.actual.guiado` | guiado | Valor actual guiado | `buildAnnuityExercise(generateAnnuity(seed, s, 'actual'), 'guiado', …)` |
| `rentas.final.guiado` | guiado | Valor final guiado | ídem, `'final'` |
| `rentas.termino.guiado` | guiado | Término de una renta guiado | ídem, `'termino'` |
| `rentas.actual` | examen | Valor actual de una renta | ídem, `'examen'` |
| `rentas.final` | examen | Valor final de una renta | ídem |
| `rentas.termino` | examen | Término de una renta | ídem |

  Cada entrada lleva una descripción de una línea.
- `SettingsEditor`: sección «Opciones de las rentas», entre «Opciones de las cuentas» y «Opciones de los préstamos», con:
  - «Pagos»: casillas «Al final de cada período (pospagable)» y «Al principio (prepagable)»;
  - «Momento»: casillas Inmediata, Diferida y Anticipada;
  - «Duración»: casillas Temporal y Perpetua;
  - «Pagos cada»: casillas Mes, Trimestre, Semestre y Año;
  - «Tipo de interés dado como»: el mismo selector que en los préstamos (efectivo anual, TIN o los dos);
  - si se desmarcan todas las casillas de una lista, se guarda el valor por defecto y se avisa con `<p role="alert" className="error">`: «Marca al menos una opción» (el `capList` del plan 5).

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('el bloque de rentas está listo: 4 paso a paso, 3 guiados y 3 de examen', () => {
  expect(BLOCKS.every((b) => b.ready)).toBe(true);
  const c = CATALOG.filter((e) => e.block === 'rentas');
  expect(c.map((e) => e.level)).toEqual(['paso', 'paso', 'paso', 'paso', 'guiado', 'guiado', 'guiado', 'examen', 'examen', 'examen']);
  for (const e of c) for (let seed = 1; seed <= 5; seed++) {
    const ex = e.generate(seed, DEFAULT_SETTINGS);
    expect([ex.exerciseId, ex.level]).toEqual([e.id, e.level]);
    expect(() => solveSheet(ex.sheet)).not.toThrow();
  }
});
// SettingsEditor:
//   desmarcar «Perpetua» → durations ['temporal'];
//   desmarcar «Año» → frequencies sin 'anual';
//   desmarcar las dos casillas de «Pagos» → aviso «Marca al menos una opción» y timings por defecto.
// ExerciseMap: con open ['rentas.factor'], apartado «Rentas financieras» con el enlace «Valor de la renta unitaria».
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/SettingsEditor.test.tsx tests/unit/ExerciseMap.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar**

Revisa las pruebas que cuentan bloques listos, entradas del catálogo o el texto «Próximamente». La prueba de «Próximamente» del `SettingsEditor` usaba rentas: si ya no queda ningún bloque sin hacer, cámbiala para que compruebe que no sale «Próximamente» con los bloques de ahora y que sí sale con un bloque `ready: false` de prueba, si el componente lo permite. Si no, que compruebe solo que no sale.

- [ ] **Step 4: Ejecutar todo**

Run: `npm test && npm run lint && npm run build && npx tsc -p tsconfig.app.json --noEmit`
Expected: PASS, lint 0 errores, build 0, tsc sin errores.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Rentas: catálogo y opciones del bloque"
```

---

### Task 8: Prueba de extremo a extremo

**Files:**
- Create: `tests/e2e/rentas.spec.ts`

**Interfaces:**
- Consumes: todo lo anterior.

- [ ] **Step 1: Escribir la prueba**

Sigue `tests/e2e/capitalizacion.spec.ts`:
1. un docente abre en su grupo `rentas.actual.guiado` y `rentas.termino`;
2. una alumna entra, abre «Valor actual guiado», escribe la solución de cada casilla (calculada con `solveSheet` del ejercicio que ve, con su semilla) y comprueba que todas salen en verde;
3. después escribe en el factor el de la renta del otro tipo de pago y ve la explicación del fallo;
4. abre «Término de una renta» y comprueba que no hay botones de pista ni de «Ver cómo se calcula».

- [ ] **Step 2: Ejecutar**

Run (con Supabase local, como en el plan 5): `npm run e2e`
Expected: PASS (las pruebas que necesitan el servidor de funciones se saltan si no está).

- [ ] **Step 3: Ejecutar todo**

Run: `npm test && npm run lint && npm run build && npx supabase test db`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "Rentas: prueba de extremo a extremo"
```

Después de fusionar en `main` (con permiso de la responsable), volver a publicar la web con `./scripts/deploy-pages.sh`, en el entorno «meca», que tiene la clave de Cloudflare.

No hace falta subir `exam-start` ni `exam-submit`: todavía no usan el catálogo. En el plan de exámenes y nota se corregirá la nota de `docs/instalacion.md` que dice lo contrario.
