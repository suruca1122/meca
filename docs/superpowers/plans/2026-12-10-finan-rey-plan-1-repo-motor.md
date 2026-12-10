# Finan-Rey · Plan 1: repositorio nuevo y motor de ejercicios — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Crear el repositorio `finan-rey` como copia funcional de meca-rey con la marca cambiada, y construir el motor puro de ejercicios (importes en céntimos, formato español, números aleatorios con semilla, fechas y corrección con arrastre) que usarán todos los bloques.

**Architecture:**
- Se copia meca-rey entero (enfoque A1 de la spec) y se cambia solo la marca; lo de mecanografía se sustituye en los planes siguientes, a medida que se construye su reemplazo, para que la aplicación funcione en todo momento.
- El motor vive en `supabase/functions/_shared/finan/`, sin dependencias, para que lo usen igual la web (Vite, alias `@shared`) y las funciones del servidor (Deno), como hace meca-rey con `_shared/engine.ts`.
- La web lo reexporta desde `src/exercises/core.ts`.

**Tech Stack:** Node 22, TypeScript 7, React 19, Vite 8, Vitest 5, Supabase (CLI 3, Edge Functions en Deno). Las mismas versiones que meca-rey: no se cambia ninguna dependencia.

**Spec:** `docs/superpowers/specs/2026-12-10-finan-rey-design.md` (aprobada el 10/12/2026). Bocetos: https://claude.ai/artifact/NZAL1B36bCmsfJPHhNGZ9x

## Hoja de ruta (un plan por fase)

Cada plan se escribe cuando el anterior está terminado, para partir del código real.

| Plan | Contenido | Spec |
|---|---|---|
| **1 · Repositorio y motor** (este) | Repo nuevo, marca, motor puro (céntimos, formato, semilla, fechas, corrección con arrastre) | 4, 4.1, 5.2–5.4, 10.2 |
| 2 · Bloque 1 y práctica | Módulo y código del grupo («OAGT 1»), valores del centro y ajustes del grupo (año 360/365/ambos, arrastre), abrir bloques, generador del presupuesto (IVA trimestral, nóminas de pyme), pantalla de práctica; sustituye lecciones, textos y pantalla de escritura | 2, 3.1, 3.6, 5.1 |
| 3 · Bloques 2 a 5 | Generadores de capitalización y descuento, cuentas (hamburgués), rentas y préstamos | 3.2–3.5 |
| 4 · Exámenes, tareas y nota | Exámenes y tareas generados y corregidos en el servidor (distintos para cada alumno o iguales para el grupo), nota del examen y de la evaluación; sustituye la nota por pulsaciones | 6, 6.1 |
| 5 · Seguimiento | Ficha del alumno, «En clase ahora», mapa de errores, Excel | 8 |
| 6 · Motivación | XP por casillas calculada en el servidor, mejor marca por bloque, ascensos y avatar bancario (hucha → caja fuerte → sucursal → rascacielos), trofeos, barra de ahorro, retos, competición opcional | 7.1–7.4 |
| 7 · Minijuegos | ¿Cuántos días?, Interés exprés, Cazador de errores; menos XP y tope diario | 7.1, 7.5 |
| 8 · Documentos | Enunciados como documentos reales: extracto, letra, oferta de préstamo, nóminas | 12 |
| 9 · Biblioteca | Ejercicios guardados por el profesorado | 12 |

## Global Constraints

- Interfaz en español de España, con lenguaje inclusivo como en meca-rey (alumnado, profesorado, Administración).
- Marca: «Finan-Rey» en lugar de «Meca-Rey»; «IES Rey Don García · Departamento de Administración» se mantiene.
- Colores de marca azules (spec, apartado 9): `#0F2A4D`, `#1B5EAB`, fondo `#F3F5F8`, dorado `#E3B341`. El verde solo indica casilla correcta. Los temas copiados de meca-rey se recolorean en el plan 2, junto con la primera pantalla nueva.
- Dirección ficticia de Auth: `<usuario>@usuarios.finanrey.invalid` (en meca-rey, `mecarey`).
- **Importes siempre en céntimos enteros** (`number` entero). Nunca se suman euros con decimales.
- Redondeo «al más próximo; el medio céntimo, hacia arriba» (en negativos, alejándose de cero).
- Importes con **2 decimales**; tipos en tanto por ciento con **4 decimales**; días enteros.
- Tolerancia: **±1 céntimo** en importes, **±0,0001** puntos porcentuales en tipos; enteros y opciones, exactos.
- Días entre fechas: **reales**, sin contar el primero y contando el último. El año comercial (360) o civil (365) solo cambia el divisor.
- El motor no usa `Math.random`, `Date.now` ni nada del entorno: misma semilla → mismo ejercicio en la web y en el servidor.
- Archivos de `supabase/functions/_shared/finan/` sin dependencias e importando entre sí con extensión `.ts` (Deno).
- Sin servicios de pago. Un proyecto de Supabase nuevo, separado del de meca-rey (se crea al instalar, no en este plan).

## Review Focus

1. **Importes escritos a la española o con punto decimal:** «1.234» es mil doscientos treinta y cuatro; «1,5» es 1,50; «4.728,42», «4728,42» y «4728.42» valen lo mismo. Pruebas en la tarea 2.
2. **Saldos negativos** (déficit): «-1.400,00» y «−1.400,00» (signo menos tipográfico) se leen igual, y se formatean como «-1.400,00». Pruebas en la tarea 2.
3. **Medio céntimo y errores de coma flotante:** 81,335 → 81,34; 1,005 € → 101 céntimos; −0,005 → −1 céntimo. Pruebas en la tarea 2.
4. **Fechas en cambio de mes, de año y en bisiesto:** del 28/02/2028 al 01/03/2028 hay 2 días; del 15/12/2026 al 15/01/2027, 31. Pruebas en la tarea 3.
5. **Casilla de la que dependen otras, vacía o ilegible:** las siguientes se corrigen con el valor correcto en su lugar, sin romperse; dos errores encadenados se marcan bien. Pruebas en la tarea 4.

---

### Task 1: Repositorio `finan-rey` a partir de meca-rey

**Files:**
- Create: repositorio privado `suruca1122/finan-rey` (copia de `suruca1122/meca` sin `.git`, `node_modules`, `bocetos/`, ni las specs y planes de meca-rey)
- Modify (en la copia): `package.json` (`"name": "finan-rey"`), `supabase/config.jsonc` (`"project_id": "finan-rey"`), `index.html` (`<title>Finan-Rey</title>`), y toda aparición de `Meca-Rey`/`mecarey` en `src/`, `supabase/`, `scripts/`, `tests/`, `docs/instalacion.md`
- Create (en la copia): `docs/superpowers/specs/2026-12-10-finan-rey-design.md` y este plan, copiados de meca

**Interfaces:**
- Produces: el repo con `npm test`, `npm run lint` y `npm run build` en verde, igual que meca-rey.

- [ ] **Step 1: Crear el repositorio vacío y adjuntarlo**

Run: `gh api user/repos -f name=finan-rey -F private=true -f description="Prácticas financieras que se corrigen solas"`, después `mcp__claude-code-remote__add_repo` con `owner=suruca1122`, `repo=finan-rey`, `access=push`, y clonar con el comando que devuelva en `/home/user/finan-rey`.
Expected: el clon existe y está vacío.

- [ ] **Step 2: Copiar meca-rey**

Run: `rsync -a --exclude .git --exclude node_modules --exclude bocetos --exclude 'docs/superpowers' /home/user/meca/ /home/user/finan-rey/` y copiar a `docs/superpowers/specs/` y `docs/superpowers/plans/` solo la spec y este plan de Finan-Rey.

- [ ] **Step 3: Cambiar la marca**

Sustituir `Meca-Rey` → `Finan-Rey`, `meca-rey` → `finan-rey`, `mecarey` → `finanrey`, `MecaRey` → `FinanRey` en `src/ scripts/ supabase/ tests/ docs/instalacion.md index.html package.json`. No tocar `package-lock.json` a mano: regenerar el nombre con `npm install --package-lock-only`.
Run: `grep -rniE "meca-?rey" --exclude-dir=node_modules --exclude-dir=docs/superpowers .`
Expected: sin resultados.

- [ ] **Step 4: Comprobar que todo sigue en verde**

Run: `npm ci && npm test && npm run lint && npm run build`
Expected: todas las pruebas unitarias pasan (las que comprueban la marca, como `LoginPage.test.tsx`, `accounts.test.ts` y `exportGroup.test.ts`, ya con «Finan-Rey»/`finanrey`), lint sin errores y build correcto.

- [ ] **Step 5: Commit y push**

```bash
git add -A
git commit -m "Finan-Rey: punto de partida copiado de meca-rey"
git push -u origin main
```

### Task 2: Importes en céntimos y formato español

**Files:**
- Create: `supabase/functions/_shared/finan/money.ts`
- Create: `src/exercises/core.ts` (reexporta todo `@shared/finan/*`)
- Modify: `tsconfig.app.json` (añadir `"supabase/functions/_shared/finan/*.ts"` a `include`)
- Test: `tests/unit/finan/money.test.ts`

**Interfaces:**
- Produces:
  - `type Cents = number`
  - `roundCents(fractionalCents: number): Cents` — redondeo al entero; medio hacia arriba, en negativos alejándose de cero; corrige el error de coma flotante (p. ej. `100.49999999999999` → 101 si viene de 1,005 €).
  - `eurosToCents(euros: number): Cents`
  - `applyRate(amount: Cents, percent: number): Cents` — `roundCents(amount * percent / 100)`
  - `formatAmount(c: Cents): string` — `"1.234,56"`, `"-1.400,00"`, `"0,00"`; sin símbolo €
  - `parseAmount(input: string): Cents | null`
  - `formatRate(percent: number): string` — 4 decimales: `"0,7500"`
  - `parseRate(input: string): number | null` — devuelve el tanto por ciento (`"0,75"` → `0.75`)
  - `parseInteger(input: string): number | null`

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
import { applyRate, eurosToCents, formatAmount, formatRate, parseAmount, parseInteger, parseRate, roundCents } from '../../../src/exercises/core';

test('redondeo al céntimo, medio hacia arriba', () => {
  expect(roundCents(8133.5)).toBe(8134);
  expect(roundCents(-0.5)).toBe(-1);
  expect(eurosToCents(1.005)).toBe(101);
  expect(eurosToCents(81.335)).toBe(8134);
  expect(applyRate(800000, 21)).toBe(168000);
  expect(applyRate(300000, 6.47)).toBe(19410);
});
test('formato español', () => {
  expect(formatAmount(472842)).toBe('4.728,42');
  expect(formatAmount(-140000)).toBe('-1.400,00');
  expect(formatAmount(5)).toBe('0,05');
  expect(formatRate(0.75)).toBe('0,7500');
  expect(formatRate(3.0339190664)).toBe('3,0339');
});
test('lee importes escritos de varias formas', () => {
  for (const s of ['4.728,42', '4728,42', '4728.42', ' 4 728,42 € ']) expect(parseAmount(s)).toBe(472842);
  expect(parseAmount('1.234')).toBe(123400);
  expect(parseAmount('1,5')).toBe(150);
  expect(parseAmount('-1.400,00')).toBe(-140000);
  expect(parseAmount('−1.400,00')).toBe(-140000);
  expect(parseAmount('81,335')).toBe(8134);
  for (const s of ['', 'abc', '1,2,3', '--5']) expect(parseAmount(s)).toBeNull();
});
test('lee tipos y enteros', () => {
  expect(parseRate('0,7500')).toBe(0.75);
  expect(parseRate('3,0339 %')).toBeCloseTo(3.0339, 10);
  expect(parseInteger('61')).toBe(61);
  expect(parseInteger('61,5')).toBeNull();
});
```

- [ ] **Step 2: Comprobar que fallan**

Run: `npx vitest run tests/unit/finan/money.test.ts`
Expected: FAIL (no existe `src/exercises/core`).

- [ ] **Step 3: Implementar `money.ts` y `src/exercises/core.ts`**

Reglas de `parseAmount`: quitar espacios y `€`; `−` → `-`; si hay coma, es la decimal y los puntos son de miles (debe quedar como mucho una coma); si no hay coma y hay un único punto seguido de exactamente 3 cifras, es de miles; si no, el punto es decimal. Más de 2 decimales se redondean con `roundCents`. Para el error de coma flotante, `roundCents` redondea primero a 6 decimales (`Math.round(x * 1e6) / 1e6`) y luego aplica el medio hacia arriba sobre el valor absoluto.

- [ ] **Step 4: Comprobar que pasan**

Run: `npx vitest run tests/unit/finan/money.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add supabase/functions/_shared/finan/money.ts src/exercises/core.ts tsconfig.app.json tests/unit/finan/money.test.ts
git commit -m "Motor: importes en céntimos y formato español"
```

### Task 3: Números aleatorios con semilla y fechas

**Files:**
- Create: `supabase/functions/_shared/finan/rng.ts`
- Create: `supabase/functions/_shared/finan/dates.ts`
- Modify: `src/exercises/core.ts` (reexportar)
- Test: `tests/unit/finan/rng.test.ts`, `tests/unit/finan/dates.test.ts`

**Interfaces:**
- Produces:
  - `type Rng = { next(): number; int(min: number, max: number): number; pick<T>(xs: readonly T[]): T; chance(p: number): boolean; amount(minEuros: number, maxEuros: number, stepEuros: number): Cents }` — `next` en [0, 1); `int` incluye los extremos; `amount` devuelve un múltiplo de `stepEuros` en céntimos.
  - `createRng(seed: number): Rng` — mulberry32 sobre `seed >>> 0`.
  - `newSeed(): number` — entero de 32 bits sin signo con `crypto.getRandomValues` (lo único del entorno; solo se llama al pedir un ejercicio nuevo, nunca dentro de un generador).
  - `type IsoDate = string` (`'AAAA-MM-DD'`), `type YearBasis = 360 | 365`
  - `daysBetween(from: IsoDate, to: IsoDate): number` — días reales, cálculo en UTC.
  - `addDays(d: IsoDate, n: number): IsoDate`
  - `formatDate(d: IsoDate, withYear?: boolean): string` — `'15/03'` o `'15/03/2027'`

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
// rng.test.ts
test('misma semilla, misma secuencia', () => {
  const a = createRng(12345), b = createRng(12345);
  expect([a.next(), a.int(1, 6), a.pick(['x', 'y', 'z'])]).toEqual([b.next(), b.int(1, 6), b.pick(['x', 'y', 'z'])]);
  expect(createRng(1).next()).not.toBe(createRng(2).next());
});
test('rangos', () => {
  const r = createRng(7);
  for (let i = 0; i < 2000; i++) {
    const n = r.int(3, 6); expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThanOrEqual(6);
    const c = r.amount(1000, 20000, 500); expect(c % 50000).toBe(0); expect(c).toBeGreaterThanOrEqual(100000); expect(c).toBeLessThanOrEqual(2000000);
  }
});
test('la semilla nueva es un entero de 32 bits', () => {
  const s = newSeed(); expect(Number.isInteger(s)).toBe(true); expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThan(2 ** 32);
});
// dates.test.ts
test('días reales entre fechas', () => {
  expect(daysBetween('2027-03-15', '2027-05-15')).toBe(61);
  expect(daysBetween('2027-07-20', '2027-08-10')).toBe(21);
  expect(daysBetween('2026-12-15', '2027-01-15')).toBe(31);
  expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
  expect(daysBetween('2027-07-01', '2027-09-30')).toBe(91);
});
test('sumar días y formatear', () => {
  expect(addDays('2027-01-31', 30)).toBe('2027-03-02');
  expect(formatDate('2027-03-15')).toBe('15/03');
  expect(formatDate('2027-03-15', true)).toBe('15/03/2027');
});
```

- [ ] **Step 2: Comprobar que fallan**

Run: `npx vitest run tests/unit/finan/rng.test.ts tests/unit/finan/dates.test.ts`
Expected: FAIL

- [ ] **Step 3: Implementar `rng.ts` y `dates.ts`**

mulberry32:

```ts
let a = seed >>> 0;
const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
```

- [ ] **Step 4: Comprobar que pasan**

Run: `npx vitest run tests/unit/finan/rng.test.ts tests/unit/finan/dates.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add supabase/functions/_shared/finan/rng.ts supabase/functions/_shared/finan/dates.ts src/exercises/core.ts tests/unit/finan/rng.test.ts tests/unit/finan/dates.test.ts
git commit -m "Motor: números aleatorios con semilla y fechas"
```

### Task 4: Hoja de casillas y corrección con arrastre

**Files:**
- Create: `supabase/functions/_shared/finan/sheet.ts`
- Modify: `src/exercises/core.ts` (reexportar)
- Test: `tests/unit/finan/sheet.test.ts`

**Interfaces:**
- Consumes: `Cents`, `parseAmount`, `parseRate`, `parseInteger`, `roundCents` (tarea 2).
- Produces (lo usan todos los generadores de los planes 2 y 3 y la corrección de exámenes del plan 4):
  - `type CellKind = 'amount' | 'rate' | 'integer' | 'choice'`
  - `type CellSpec = { id: string; kind: CellKind; deps: string[]; weight?: number; options?: string[]; compute: (get: (id: string) => number) => number; accepts?: (answer: number, get: (id: string) => number) => boolean }` — `compute` devuelve céntimos (`amount`), tanto por ciento (`rate`), entero (`integer`) o el índice de la opción (`choice`). `accepts`, si existe, sustituye a la comparación con `compute` (para «cualquier medida adecuada»). `weight` por defecto 1.
  - `type Sheet = { cells: CellSpec[] }` — en orden: cada casilla solo depende de casillas anteriores.
  - `solveSheet(sheet: Sheet): Record<string, number>` — la solución verdadera.
  - `type CellStatus = 'ok' | 'carried' | 'wrong' | 'empty'`
  - `type CellResult = { status: CellStatus; answer: number | null; expected: number }`
  - `type SheetResult = { cells: Record<string, CellResult>; points: number; total: number; grade: number }`
  - `gradeSheet(sheet: Sheet, answers: Record<string, string>, opts?: { carriedWeight?: number }): SheetResult` — `carriedWeight` entre 0 y 1, por defecto 1 (decisión de la responsable: por defecto puntúa igual).

Reglas de `gradeSheet` (apartados 5.2–5.4 de la spec):
1. Se lee cada respuesta con el lector de su tipo; ilegible o vacía → `empty`, `answer: null`.
2. `trueGet` devuelve la solución verdadera; `studentGet(dep)` devuelve la respuesta legible del alumno para `dep`, o la verdadera si está vacía o es ilegible.
3. Una casilla es **`ok`** si coincide (con tolerancia) con `compute(trueGet)` o con `compute(studentGet)` cuando todas sus dependencias están en `ok`. Lo segundo cubre el «tipo exacto o redondeado»: quien arrastra el tipo que escribió redondeado no comete error.
4. Si no es `ok` y coincide con `compute(studentGet)` → **`carried`** (coherente con un error anterior).
5. Si no → `wrong`.
6. `points` = suma de `weight` de las `ok` + `carriedWeight × weight` de las `carried`; `total` = suma de todos los `weight`; `grade` = `Math.round(1000 * points / total) / 100` (10 × puntos / total, con dos decimales).
7. Tolerancia: `amount` ±1 céntimo; `rate` ±0,0001; `integer` y `choice`, exactos.

- [ ] **Step 1: Escribir las pruebas que fallan**

Hoja de prueba: el presupuesto de un mes de los bocetos, más un segundo mes encadenado.

```ts
const amt = (id: string, deps: string[], f: (g: (id: string) => number) => number): CellSpec => ({ id, kind: 'amount', deps, compute: f });
const k = (c: number) => () => c;
const sheet: Sheet = { cells: [
  amt('ini1', [], k(500000)),
  amt('cob1', [], k(1024000)),
  amt('pag1', [], k(1280000)),
  amt('fin1', ['ini1', 'cob1', 'pag1'], (g) => g('ini1') + g('cob1') - g('pag1')),
  amt('ini2', ['fin1'], (g) => g('fin1')),
  amt('cob2', [], k(1306800)),
  amt('pag2', [], k(2067500)),
  amt('fin2', ['ini2', 'cob2', 'pag2'], (g) => g('ini2') + g('cob2') - g('pag2')),
] };
const right = { ini1: '5.000,00', cob1: '10.240,00', pag1: '12.800,00', fin1: '2.440,00', ini2: '2.440,00', cob2: '13.068,00', pag2: '20.675,00', fin2: '-5.167,00' };

test('la solución verdadera', () => { expect(solveSheet(sheet).fin2).toBe(-516700); });
test('todo bien → 10', () => { expect(gradeSheet(sheet, right).grade).toBe(10); });
test('un error arrastrado solo se penaliza una vez', () => {
  const r = gradeSheet(sheet, { ...right, pag1: '12.300,00', fin1: '2.940,00', ini2: '2.940,00', fin2: '-4.667,00' });
  expect(r.cells.pag1.status).toBe('wrong');
  expect(r.cells.fin1.status).toBe('carried');
  expect(r.cells.ini2.status).toBe('carried');
  expect(r.cells.fin2.status).toBe('carried');
  expect(r.grade).toBe(8.75);
  expect(gradeSheet(sheet, { ...right, pag1: '12.300,00', fin1: '2.940,00', ini2: '2.940,00', fin2: '-4.667,00' }, { carriedWeight: 0.5 }).grade).toBe(6.88);
});
test('dos errores encadenados', () => {
  const r = gradeSheet(sheet, { ...right, pag1: '12.300,00', fin1: '3.000,00', ini2: '3.000,00', fin2: '-4.607,00' });
  expect([r.cells.pag1.status, r.cells.fin1.status, r.cells.ini2.status, r.cells.fin2.status]).toEqual(['wrong', 'wrong', 'carried', 'carried']);
});
test('casilla vacía o ilegible: las siguientes se corrigen con el valor verdadero', () => {
  const r = gradeSheet(sheet, { ...right, fin1: '', ini2: 'abc' });
  expect(r.cells.fin1.status).toBe('empty');
  expect(r.cells.ini2.status).toBe('empty');
  expect(r.cells.fin2.status).toBe('ok');
});
test('tolerancia de un céntimo', () => {
  expect(gradeSheet(sheet, { ...right, fin2: '-5.167,01' }).cells.fin2.status).toBe('ok');
  expect(gradeSheet(sheet, { ...right, fin2: '-5.167,02' }).cells.fin2.status).toBe('wrong');
});
test('tipo redondeado arrastrado: no es error', () => {
  const s: Sheet = { cells: [
    { id: 'i4', kind: 'rate', deps: [], compute: () => 100 * (Math.pow(1.03, 1 / 4) - 1) },
    { id: 'cn', kind: 'amount', deps: ['i4'], compute: (g) => roundCents(500000 * Math.pow(1 + g('i4') / 100, 16)) },
  ] };
  const exact = solveSheet(s).cn;
  const viaRounded = roundCents(500000 * Math.pow(1 + 0.7417 / 100, 16));
  expect(gradeSheet(s, { i4: '0,7417', cn: formatAmount(exact) }).cells.cn.status).toBe('ok');
  expect(gradeSheet(s, { i4: '0,7417', cn: formatAmount(viaRounded) }).cells.cn.status).toBe('ok');
});
test('opción con varias respuestas válidas', () => {
  const s: Sheet = { cells: [{ id: 'medida', kind: 'choice', deps: [], options: ['Póliza de crédito', 'Depósito', 'Descuento de efectos'], compute: () => 0, accepts: (a) => a === 0 || a === 2 }] };
  expect(gradeSheet(s, { medida: '2' }).cells.medida.status).toBe('ok');
  expect(gradeSheet(s, { medida: '1' }).cells.medida.status).toBe('wrong');
});
test('pesos', () => {
  const s: Sheet = { cells: [amt('paso', [], k(100)), { ...amt('resultado', ['paso'], (g) => g('paso') * 2), weight: 1 }] };
  expect(gradeSheet(s, { paso: '1,00', resultado: '9,99' }).grade).toBe(5);
});
```

- [ ] **Step 2: Comprobar que fallan**

Run: `npx vitest run tests/unit/finan/sheet.test.ts`
Expected: FAIL

- [ ] **Step 3: Implementar `sheet.ts`**

`choice` se lee con `parseInteger` (la pantalla envía el índice). Si una casilla declara en `deps` un id que no existe antes que ella, `solveSheet` lanza un error con el id: así un generador mal escrito se detecta en sus pruebas.

- [ ] **Step 4: Comprobar que pasan, y toda la batería**

Run: `npx vitest run tests/unit/finan && npm test && npm run lint && npm run build`
Expected: PASS en todo.

- [ ] **Step 5: Commit y push**

```bash
git add supabase/functions/_shared/finan/sheet.ts src/exercises/core.ts tests/unit/finan/sheet.test.ts
git commit -m "Motor: hoja de casillas y corrección con arrastre"
git push
```
