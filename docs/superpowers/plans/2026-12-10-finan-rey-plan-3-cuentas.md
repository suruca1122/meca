# Finan-Rey · Plan 3: liquidación de cuentas corrientes y de crédito (método hamburgués) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El alumnado practica la liquidación de cuentas corrientes a la vista y de cuentas de crédito por el método hamburgués en tres niveles (paso a paso, guiado y como en el examen), con corrección con arrastre, explicación de los fallos típicos y «Ver cómo se calcula». El profesorado abre los ejercicios y elige las variantes del bloque.

**Architecture:** Sigue el patrón del presupuesto (plan 2). Hay un modelo puro de la cuenta (`accounts/model.ts`) que ordena por fecha valor y calcula filas y liquidación con las reglas del libro, y un generador con semilla que inventa cuentas razonables. Una hoja de casillas por nivel añade su ayuda. El motor gana dos piezas comunes: casillas de fecha («dd/mm») y casillas que se dejan en blanco cuando valen 0 (Debe/Haber, números deudores/acreedores). La pantalla de práctica, los ajustes y el catálogo del plan 2 se reutilizan sin cambios de forma.

**Tech Stack:** React 19, TypeScript, Vite, Vitest + Testing Library, Supabase (Postgres, RLS, pgTAP), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-finan-rey-design.md` (apartados 3, 3.3, 3.6, 3.7, 4, 4.1, 5, 10.4). Planes anteriores: plan 1 (motor: `money.ts`, `rng.ts`, `dates.ts`, `sheet.ts`) y plan 2 (`exercise.ts`, `catalog.ts`, `settings.ts`, `budget/`, pantalla de práctica, «Bloques y ajustes»).

**Hoja de ruta:** la responsable ha cambiado el orden del apartado 12: el bloque 3 va antes que el 2 porque ya hay ejemplos resueltos del libro. Planes siguientes: 4 = préstamos (bloque 5, también con ejemplos); capitalización y descuento (bloque 2) y rentas (bloque 4) cuando lleguen sus ejemplos; después, exámenes y nota. La calculadora en pantalla que anunciaba el plan 2 se va con el bloque 2.

## Global Constraints

- Interfaz en español de España, con lenguaje inclusivo (alumnado, profesorado, Administración).
- Colores (spec 9): azul oscuro `#0F2A4D`, azul `#1B5EAB`, fondo `#F3F5F8`, dorado `#E3B341`. El verde solo marca casilla correcta; el rojo, casilla mal o saldo negativo.
- Importes en céntimos enteros, redondeados al céntimo con el medio céntimo hacia arriba (`roundCents`). Tolerancia ±1 céntimo. Los días son enteros.
- El motor no usa `Math.random`, `Date.now` ni el entorno. Misma semilla y mismos ajustes → mismo ejercicio. Los archivos de `_shared/finan/` no tienen dependencias y se importan con extensión `.ts`.
- Año comercial (360), civil (365) o ambos (spec 3): **solo cambia el divisor; los días entre dos fechas se cuentan siempre reales** (sin contar el primero y contando el último). Con «ambos», a cada ejercicio le toca uno al azar y el enunciado dice cuál.
- Convenciones del libro (spec 3.3, copiadas literalmente):
  - las filas se ordenan por **fecha valor**; con la misma fecha valor, en el orden del enunciado (días 0);
  - **días** de una fila = fecha valor de la siguiente − la suya; la liquidación tiene fecha valor el **día 1 del mes siguiente** (fecha de operación, el día 2), y la última fila cuenta los días hasta ella;
  - **números comerciales** = saldo en euros × días; se escriben como importes («5.000», «18.090»);
  - **intereses** = suma de números ÷ divisor fijo (36.500 ÷ tipo, o 36.000 ÷ tipo con año comercial), redondeados al céntimo;
  - **retención** (19 %) solo sobre los intereses acreedores ya redondeados; nunca sobre intereses deudores, excedidos ni comisiones;
  - **cuenta corriente:** comisión de mantenimiento fija al mes y **comisión de descubierto fija** si hubo algún saldo deudor. Orden de la liquidación: intereses acreedores, retención, comisión de mantenimiento, intereses deudores, comisión de descubierto;
  - **cuenta de crédito:** saldo dispuesto en positivo; números deudores = mín(saldo, límite) × días; números excedidos = (saldo − límite) × días; saldo medio = suma de números deudores ÷ días del período; comisión de no disposición = (límite − saldo medio) × tipo ÷ 100; comisión de excedidos fija si hubo excedido; los gastos iniciales (estudio, notario) son un movimiento más;
  - erratas del libro (p. 96): Finan-Rey sigue el texto (6,05 € y 20.313,79 €), no la hoja de cálculo (6,13 € y 20.303,87 €).
- Variantes (spec 3.3): cuenta corriente o de crédito; fecha valor dada (por defecto) o deducida; de 4 a 10 movimientos (por defecto 8, spec 3.6); con o sin saldos deudores; en las de crédito, con o sin excedido.
- Niveles (spec 3.6): en «Como en el examen» no hay pistas, explicaciones ni «Ver cómo se calcula».
- Sin servicios de pago.

## Review Focus

1. **Dos movimientos con la misma fecha valor:** van en el orden del enunciado, el primero tiene 0 días y 0 números, y nada se rompe ni sale «mal» por escribir 0. Prueba en la tarea 3.
2. **Un saldo que queda exactamente en 0,00:** se acepta «D» o «H», los números son 0 en las dos columnas, y la fila siguiente sigue el signo correcto. Prueba en la tarea 7.
3. **Una cuenta de crédito que llega justo al límite, sin pasarse:** no hay números excedidos, no se cobra comisión de excedidos y el saldo medio no supera el límite. Prueba en la tarea 3.
4. **Fecha valor que cae en sábado o domingo, o que pasaría al mes siguiente** (transferencia de otra entidad un viernes, efectivo de una empresa el último día, cheque de otra entidad recibido en firme después de fin de mes): los días hábiles saltan el fin de semana y el generador nunca deja una fecha valor ni una `refDate` fuera del período. Prueba en las tareas 4 y 5.
5. **Febrero, año bisiesto, diciembre y año «ambos»:** los días del período salen de las fechas reales (28, 29, 31), la liquidación de diciembre tiene fecha valor el 1 de enero del año siguiente, y el divisor del enunciado coincide con el de la corrección. Prueba en las tareas 3, 5 y 7.

---

### Task 1: Casillas de fecha y casillas que valen 0 en blanco

**Files:**
- Modify: `supabase/functions/_shared/finan/dates.ts`
- Modify: `supabase/functions/_shared/finan/sheet.ts`
- Modify: `src/finan/ExerciseView.tsx` (vacías y «Ver solución»), `src/finan/SheetTable.tsx` (signo negativo solo en importes)
- Test: `tests/unit/finan/dates.test.ts`, `tests/unit/finan/sheet.test.ts`, `tests/unit/ExerciseView.test.tsx`

**Interfaces:**
- Produces (`dates.ts`):
  - `type DayMonth = number` (mes × 100 + día; el 4 de marzo es `304`);
  - `dayMonth(d: IsoDate): DayMonth`;
  - `parseDayMonth(input: string): DayMonth | null` acepta «4/3», «04/03», «04/03/2027», «4-3» y «4.3»; el año se ignora; da `null` si el mes no está entre 1 y 12 o el día entre 1 y 31;
  - `formatDayMonth(v: DayMonth): string` → «04/03»;
  - `isoFromDayMonth(year: number, periodMonth: number, v: DayMonth): IsoDate`: si el mes de `v` es anterior a `periodMonth`, es del año siguiente (la liquidación de diciembre es el 01/01 del año siguiente);
  - `daysInMonth(year: number, month: number): number`;
  - `isWeekend(d: IsoDate): boolean`;
  - `addBusinessDays(d: IsoDate, n: number): IsoDate` (de lunes a viernes; sin festivos).
- Produces (`sheet.ts`):
  - `CellKind` gana `'date'` (se lee con `parseDayMonth`, tolerancia 0);
  - `CellSpec.blankIsZero?: boolean`: en blanco vale 0, no «vacía»;
  - `readCell(c: CellSpec, text: string): number | null`, que usan `studentGetter`, `gradeSheet` y la pantalla.

Decisión: una casilla `blankIsZero` cuyo valor correcto es 0 lleva `weight: 0`. Dejarla en blanco no da puntos ni los quita. Si el alumno escribe ahí un número por error, se marca mal sin restar, y el arrastre sigue funcionando porque la hoja lee su 0 o su número.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
// dates.test.ts
test('día y mes: se leen las formas habituales y se ignora el año', () => {
  for (const s of ['4/3', '04/03', '04/03/2027', '4-3', '4.3', ' 04/03 ']) expect(parseDayMonth(s)).toBe(304);
  for (const s of ['', '32/03', '04/13', 'abc', '4']) expect(parseDayMonth(s)).toBeNull();
  expect(formatDayMonth(1201)).toBe('01/12');
  expect(dayMonth('2027-03-04')).toBe(304);
});
test('la liquidación de diciembre es del año siguiente', () => {
  expect(isoFromDayMonth(2027, 12, 101)).toBe('2028-01-01');
  expect(isoFromDayMonth(2027, 3, 315)).toBe('2027-03-15');
});
test('días del mes, fin de semana y días hábiles', () => {
  expect([daysInMonth(2027, 2), daysInMonth(2028, 2), daysInMonth(2027, 3), daysInMonth(2027, 4)]).toEqual([28, 29, 31, 30]);
  expect(isWeekend('2027-03-06')).toBe(true);              // sábado
  expect(addBusinessDays('2027-03-04', 2)).toBe('2027-03-08'); // jueves + 2 hábiles = lunes
  expect(addBusinessDays('2027-03-06', 2)).toBe('2027-03-09'); // sábado + 2 hábiles = martes
});

// sheet.test.ts
test('casilla de fecha: «4/3» y «04/03» valen lo mismo', () => {
  const sheet = { cells: [{ id: 'f', kind: 'date' as const, deps: [], compute: () => 304 }] };
  expect(gradeSheet(sheet, { f: '4/3' }).cells.f.status).toBe('ok');
  expect(gradeSheet(sheet, { f: '05/03' }).cells.f.status).toBe('wrong');
});
test('casilla que vale 0 en blanco: no está vacía ni puntúa; si se escribe algo, mal sin restar', () => {
  const sheet = { cells: [
    { id: 'debe', kind: 'amount' as const, deps: [], blankIsZero: true, weight: 0, compute: () => 0 },
    { id: 'haber', kind: 'amount' as const, deps: [], blankIsZero: true, compute: () => 50000 },
    { id: 'saldo', kind: 'amount' as const, deps: ['debe', 'haber'], compute: (g) => g('haber') - g('debe') },
  ] };
  const blank = gradeSheet(sheet, { haber: '500', saldo: '500' });
  expect(blank.cells.debe.status).toBe('ok');
  expect(blank.total).toBe(2);
  expect(blank.grade).toBe(10);
  const wrongSide = gradeSheet(sheet, { debe: '500', saldo: '-500' });
  expect(wrongSide.cells.debe.status).toBe('wrong');
  expect(wrongSide.cells.haber.status).toBe('wrong');   // en blanco = 0, y debía ser 500
  expect(wrongSide.cells.saldo.status).toBe('carried');
});
```

En `ExerciseView.test.tsx`, con un ejercicio de prueba que tenga una casilla `blankIsZero` y otra `date`: «Terminar» con solo la `blankIsZero` en blanco no pide confirmación, y «Ver solución» escribe la fecha como «04/03».

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/dates.test.ts tests/unit/finan/sheet.test.ts tests/unit/ExerciseView.test.tsx`
Expected: FAIL (`parseDayMonth` no existe, `'date'` no es un `CellKind`…).

- [ ] **Step 3: Implementar en `dates.ts`, `sheet.ts`, `ExerciseView.tsx` y `SheetTable.tsx`**

`gradeSheet` y `studentGetter` leen con `readCell`. `ExerciseView` usa `readCell` para contar las vacías y `formatDayMonth` en «Ver solución» para las casillas `date`. En `SheetTable`, el rojo de negativo solo se aplica a las casillas `amount`.

- [ ] **Step 4: Ejecutar todo**

Run: `npm test && npm run lint && npm run build`
Expected: PASS, lint 0, build 0.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Casillas de fecha y casillas que valen 0 en blanco"
```

---

### Task 2: Ajustes del bloque de cuentas

**Files:**
- Modify: `supabase/functions/_shared/finan/settings.ts`
- Test: `tests/unit/finan/settings.test.ts`

**Interfaces:**
- Produces:
  - `type AccountsSettings = { valueDate: 'dada' | 'deducida'; movements: number; debit: boolean; excess: boolean }`;
  - `GroupSettings.accounts: AccountsSettings`;
  - `DEFAULT_SETTINGS.accounts = { valueDate: 'dada', movements: 8, debit: true, excess: true }`;
  - `parseSettings` lee `accounts` sin romper nunca: `movements` debe ser un entero de 4 a 10 y, si no, vale el valor por defecto.

Decisión: el tipo de cuenta (corriente o de crédito) no es un ajuste. Cada tipo tiene sus propias entradas en el catálogo, y el profesorado lo elige abriéndolas (spec 3.7). No hace falta migración: los JSON guardados sin `accounts` se leen con los valores por defecto.

- [ ] **Step 1: Escribir la prueba que falla**

```ts
test('ajustes de cuentas: por defecto, y lo que no vale toma el valor por defecto', () => {
  expect(parseSettings({}).accounts).toEqual({ valueDate: 'dada', movements: 8, debit: true, excess: true });
  expect(parseSettings({ accounts: { valueDate: 'deducida', movements: 4, debit: false, excess: false } }).accounts)
    .toEqual({ valueDate: 'deducida', movements: 4, debit: false, excess: false });
  for (const movements of [3, 11, 6.5, '8', null]) expect(parseSettings({ accounts: { movements } }).accounts.movements).toBe(8);
  expect(parseSettings({ accounts: { valueDate: 'otra', debit: 'sí' } }).accounts).toEqual(DEFAULT_SETTINGS.accounts);
});
```

- [ ] **Step 2: Ejecutar y ver que falla**

Run: `npx vitest run tests/unit/finan/settings.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar en `settings.ts`**

- [ ] **Step 4: Ejecutar todo**

Run: `npm test && npm run build`
Expected: PASS. Si alguna prueba compara `DEFAULT_SETTINGS` entero con un objeto literal, añade ahí `accounts`.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Ajustes del bloque de cuentas"
```

---

### Task 3: Modelo de la cuenta: orden por fecha valor, filas y liquidación

**Files:**
- Create: `supabase/functions/_shared/finan/accounts/model.ts`
- Modify: `tsconfig.app.json` (añadir `supabase/functions/_shared/finan/accounts/*.ts`)
- Test: `tests/unit/finan/accounts.test.ts`, `tests/unit/finan/bookAccounts.ts`

**Interfaces:**
- Consumes: `Cents`, `roundCents` (money); `IsoDate`, `YearBasis`, `daysBetween`, `addDays`, `daysInMonth` (dates); `MovementKind` y `Holder` (tarea 4; en esta tarea, decláralos en `model.ts` como `string` y la tarea 4 los estrecha).
- Produces:
  - `type AccountKind = 'corriente' | 'credito'`;
  - `type Movement = { concept: string; kind: MovementKind; date: IsoDate; valueDate: IsoDate; amount: Cents; side: 'D' | 'H'; refDate?: IsoDate }`. `D` = cargo (Debe) y `H` = abono (Haber); `amount` es siempre positivo;
  - `type CurrentTerms = { creditRate: number; debitRate: number; maintenance: Cents; overdraftFee: Cents; withholdingPct: number }` (tipos en %, `withholdingPct` = 19);
  - `type CreditTerms = { limit: Cents; rate: number; excessRate: number; creditRate: number; unusedPct: number; excessFee: Cents }` (`creditRate`: interés de los saldos a favor de la titular, poco habitual; el libro usa 0,5 %);
  - `type Account = { kind: AccountKind; company: string; holder: Holder; bank: string; year: number; month: number; basis: YearBasis; valueDates: 'dada' | 'deducida'; opening: Cents; movements: Movement[]; current: CurrentTerms | null; credit: CreditTerms | null }`. `month` va de 1 a 12. `opening` lleva signo: en la cuenta corriente, positivo = acreedor; en la de crédito, el saldo dispuesto, y en el primer mes son los gastos iniciales (estudio y notario: «el saldo inicial dispuesto será igual a la suma de todos los gastos iniciales»). La fila del saldo anterior se rotula «Saldo inicial mes» en la corriente y «Gastos iniciales» o «Saldo anterior» en la de crédito. `movements` va en el orden del enunciado;
  - `periodStart(a: Account): IsoDate` (día 1 del mes) y `liquidationDate(a: Account): IsoDate` (día 1 del mes siguiente);
  - `periodDays(a: Account): number` = `daysInMonth(a.year, a.month)`;
  - `sortedMovements(a: Account): Movement[]`: ordenación estable por `valueDate`;
  - `signedAmount(a: Account, m: Movement): Cents`: en la cuenta corriente, `H` suma y `D` resta; en la de crédito, `D` suma al dispuesto y `H` resta;
  - `type HamburgRow = { movement: Movement | null; valueDate: IsoDate; balance: Cents; days: number; debtor: Cents; creditor: Cents; drawn: Cents; excess: Cents }`. `movement = null` es la fila del saldo anterior, con fecha valor `periodStart`. `balance` lleva signo. Los números están en céntimos × días: `saldo en céntimos × días` es el número en euros × días expresado en céntimos;
  - `hamburgRows(a: Account): HamburgRow[]`: fila del saldo anterior y una por movimiento ordenado. Cuenta corriente: `debtor = |saldo| × días` si el saldo es < 0 y `creditor = saldo × días` si es > 0. Cuenta de crédito: si el saldo dispuesto es > 0, `drawn = mín(saldo, límite) × días` y `excess = máx(0, saldo − límite) × días`; si es < 0 (a favor de la titular), `creditor = |saldo| × días`. Los números que no tocan valen 0;
  - `interest(numbers: Cents, ratePct: number, basis: YearBasis): Cents` = `roundCents(numbers × ratePct / (basis × 100))`;
  - `type CurrentLiquidation = { creditorSum: Cents; debtorSum: Cents; creditInterest: Cents; withholding: Cents; maintenance: Cents; debitInterest: Cents; overdraftFee: Cents; finalBalance: Cents }`;
  - `liquidateCurrent(a: Account, rows?: HamburgRow[]): CurrentLiquidation`. `finalBalance` = último saldo + intereses acreedores − retención − mantenimiento − intereses deudores − comisión de descubierto. La comisión de descubierto se cobra solo si `debtorSum > 0`;
  - `type CreditLiquidation = { drawnSum: Cents; excessSum: Cents; creditorSum: Cents; drawnInterest: Cents; excessInterest: Cents; creditInterest: Cents; withholding: Cents; averageBalance: Cents; unusedFee: Cents; excessFee: Cents; finalBalance: Cents }`;
  - `liquidateCredit(a: Account, rows?: HamburgRow[]): CreditLiquidation`. `averageBalance = roundCents(drawnSum / periodDays)`; `unusedFee = roundCents(máx(0, límite − saldo medio) × unusedPct / 100)`; la comisión de excedidos se cobra solo si `excessSum > 0`; `finalBalance` = último saldo + intereses del dispuesto + intereses de los excedidos + comisión de no disposición + comisión de excedidos − intereses acreedores + retención (fórmula de la p. 94).

- [ ] **Step 1: Escribir las pruebas con los dos ejemplos del libro (p. 92–96)**

Son los ejemplos de EMPRESA DE EJEMPLO, con sus movimientos, en el orden de fecha valor del libro. El año es 2027 (el libro dice «martes 6 de abril»). Las dos cuentas (`cc`, `cr`) y el ayudante `e` van en `tests/unit/finan/bookAccounts.ts`, exportados, porque las tareas 4, 7 y 8 los reutilizan; las pruebas, en `accounts.test.ts`. En esta tarea `refDate` es un campo opcional de `Movement` (la tarea 4 le da uso).

```ts
const e = (euros: number) => Math.round(euros * 100);
const mv = (concept: string, kind: string, date: string, valueDate: string, euros: number, side: 'D' | 'H', refDate?: string) =>
  ({ concept, kind, date, valueDate, amount: e(euros), side, ...(refDate ? { refDate } : {}) });

// Ejemplo 2 (p. 92–93): cuenta corriente, abril, microempresa; 0,5 % y 18 %, año civil; mantenimiento 5 €, descubierto 20 €.
const cc: Account = {
  kind: 'corriente', company: 'EMPRESA DE EJEMPLO', holder: 'microempresa', bank: 'BANCO DE EJEMPLO', year: 2027, month: 4,
  basis: 365, valueDates: 'dada', opening: e(1000),
  movements: [
    mv('Ingreso efectivo (recibos en efectivo)', 'efectivo', '2027-04-06', '2027-04-06', 5000, 'H'),
    mv('Cheque pago servicio limpieza', 'chequePagado', '2027-04-14', '2027-04-14', 3000, 'D'),
    mv('Ingreso cheque compensado', 'chequeOtra', '2027-04-13', '2027-04-15', 1000, 'H', '2027-04-15'),
    mv('Comisión cobro de cheque anterior', 'gastos', '2027-04-13', '2027-04-15', 30, 'D', '2027-04-15'),
    mv('Ingreso recibos', 'remesaRecibos', '2027-04-15', '2027-04-16', 20000, 'H', '2027-04-16'),
    mv('Devolución recibos', 'reciboDevuelto', '2027-04-27', '2027-04-16', 5000, 'D', '2027-04-16'),
    mv('Compra valores', 'compraValores', '2027-04-16', '2027-04-16', 25000, 'D'),
    mv('Ingresos recibo', 'remesaRecibos', '2027-04-15', '2027-04-19', 10000, 'H', '2027-04-19'),
    mv('Pago nómina', 'transferenciaEmitida', '2027-04-20', '2027-04-20', 5000, 'D'),
  ],
  current: { creditRate: 0.5, debitRate: 18, maintenance: e(5), overdraftFee: e(20), withholdingPct: 19 }, credit: null,
};

test('cuenta corriente del libro: números, intereses, retención y saldo −1.068,80', () => {
  const rows = hamburgRows(cc);
  expect(rows.map((r) => r.days)).toEqual([5, 8, 1, 0, 1, 0, 0, 3, 1, 11]);
  expect(rows.map((r) => r.balance)).toEqual(
    [1000, 6000, 3000, 4000, 3970, 23970, 18970, -6030, 3970, -1030].map(e));
  const l = liquidateCurrent(cc);
  expect(l.creditorSum).toBe(e(63940));
  expect(l.debtorSum).toBe(e(29420));
  expect(l.creditInterest).toBe(88);
  expect(l.withholding).toBe(17);
  expect(l.debitInterest).toBe(1451);
  expect(l.finalBalance).toBe(e(-1068.80));
});

// Ejemplo 3 (p. 95–96): cuenta de crédito, julio. Límite 21.000; 12 %, excedidos 24 %, acreedor 0,5 %,
// no disposición 0,1 %, comisión de excedidos 10 €. Los gastos iniciales (150 €) son el saldo inicial dispuesto.
const cr: Account = {
  kind: 'credito', company: 'EMPRESA DE EJEMPLO', holder: 'microempresa', bank: 'BANCO DE EJEMPLO', year: 2027, month: 7,
  basis: 365, valueDates: 'dada', opening: e(150),
  movements: [
    mv('Pago factura albañil', 'disposicion', '2027-07-02', '2027-07-02', 7000, 'D'),
    mv('Pago factura fontanero', 'disposicion', '2027-07-10', '2027-07-10', 5000, 'D'),
    mv('Pago nómina mes', 'transferenciaEmitida', '2027-07-20', '2027-07-20', 10000, 'D'),
    mv('Cheque a compensar y cobrar', 'chequeOtra', '2027-07-26', '2027-07-28', 2000, 'H', '2027-07-28'),
  ],
  current: null, credit: { limit: e(21000), rate: 12, excessRate: 24, creditRate: 0.5, unusedPct: 0.1, excessFee: e(10) },
};

test('cuenta de crédito del libro: 427.450 y 9.200; 140,53 y 6,05; saldo medio 13.788,71; 20.313,79', () => {
  const rows = hamburgRows(cr);
  expect(rows.map((r) => r.days)).toEqual([1, 8, 10, 8, 4]);
  expect(rows[3].drawn).toBe(e(168000));      // 21.000 × 8: por encima del límite cuenta el límite
  expect(rows[3].excess).toBe(e(9200));       // 1.150 × 8
  const l = liquidateCredit(cr);
  expect(l.drawnSum).toBe(e(427450));
  expect(l.excessSum).toBe(e(9200));
  expect(l.drawnInterest).toBe(e(140.53));
  expect(l.excessInterest).toBe(e(6.05));     // el texto del libro, no la errata de la hoja (6,13)
  expect(l.averageBalance).toBe(e(13788.71));
  expect(l.unusedFee).toBe(e(7.21));
  expect(l.finalBalance).toBe(e(20313.79));   // el texto; la hoja del libro olvida la comisión de excedidos
});
```

Más pruebas en el mismo archivo:
- `'misma fecha valor: orden del enunciado, días 0 y números 0'`: en `cc`, los tres movimientos del 16/04 quedan en el orden del enunciado (ingreso recibos, devolución recibos, compra valores) aunque la devolución se hiciera el 27/04; las dos primeras filas tienen `days = 0`, `debtor = 0` y `creditor = 0`. Con los movimientos de `cc` barajados, `sortedMovements` da el mismo orden por fecha valor.
- `'crédito justo en el límite: sin excedidos ni comisión'`: dispuesto exactamente 21.000 → `excessSum = 0`, `excessFee = 0` y `averageBalance ≤ limit`.
- `'año comercial: divisor 36.000'`: `interest(e(63940), 0.5, 360)` = `roundCents(6394000 × 0,5 / 36000)` = 89.
- `'febrero de 2028 tiene 29 días y diciembre liquida el 1 de enero'`: `periodDays({ ...cr, year: 2028, month: 2 })` = 29; `liquidationDate({ ...cr, month: 12 })` = `'2028-01-01'`.
- `'sin saldo deudor no hay comisión de descubierto'`: la cuenta `cc` sin la compra de valores → `debtorSum = 0` y `overdraftFee = 0`.
- `'crédito con saldo a favor de la titular: números acreedores e intereses acreedores con retención'`: `cr` con un abono que deja el saldo en −500 durante 3 días → `creditorSum = e(1500)`, `creditInterest = interest(e(1500), 0.5, 365)` y la retención del 19 % se resta del saldo final.

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/accounts.test.ts`
Expected: FAIL (no existe `accounts/model.ts`).

- [ ] **Step 3: Implementar `accounts/model.ts` y añadirlo a `tsconfig.app.json`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan/accounts.test.ts && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Modelo de la cuenta: fecha valor, método hamburgués y liquidación"
```

---

### Task 4: Fecha valor según las normas de valoración del libro

**Files:**
- Create: `supabase/functions/_shared/finan/accounts/valueDate.ts`
- Modify: `supabase/functions/_shared/finan/accounts/model.ts` (`MovementKind` pasa a ser el tipo de este archivo; `Movement` gana `refDate`)
- Test: `tests/unit/finan/accounts-valuedate.test.ts`

**Fuente:** libro, tema 5, apartado 1.2 «Normas de valoración de cargos y abonos» (p. 89–90), según la Ley de Servicios de Pagos. Al pagador se le carga cuando paga, nunca antes; a quien cobra se le abona el día hábil en que su entidad recibe el dinero, nunca después.

**Interfaces:**
- Produces:
  - `type MovementKind` con los tipos del libro que usa Finan-Rey:
    - abonos: `'efectivo' | 'chequePropio' | 'chequeOtra' | 'transferenciaPropia' | 'transferenciaOtra' | 'remesaRecibos' | 'ventaDivisas' | 'ventaValores' | 'dividendos'`;
    - cargos: `'chequePagado' | 'disposicion' | 'transferenciaEmitida' | 'recibo' | 'chequeDevuelto' | 'reciboDevuelto' | 'efectoDevuelto' | 'efectoDomiciliado' | 'compraDivisas' | 'compraValores' | 'gastos'`;
  - `type Holder = 'microempresa' | 'empresa'`: quién es la titular. Solo cambia las entregas de efectivo;
  - `Movement.refDate?: IsoDate`: la fecha que da el enunciado cuando la regla depende de ella (día en que la entidad recibe en firme un cheque de otra entidad, día en que se adeudan los recibos a los clientes, vencimiento de un efecto, fecha valor del abono de un cheque o de unos recibos devueltos, fecha valor de la operación a la que va unida una comisión);
  - `valueDateFor(kind: MovementKind, date: IsoDate, opts?: { holder?: Holder; refDate?: IsoDate }): IsoDate`;
  - `VALUE_DATE_RULES: Record<MovementKind, string>`: la regla en una frase, con las palabras del libro, para pistas y enunciados;
  - `INCOME_KINDS` y `CHARGE_KINDS: MovementKind[]`;
  - `CREDIT_KINDS: MovementKind[] = ['disposicion', 'transferenciaEmitida', 'chequePagado', 'recibo', 'gastos', 'efectivo', 'transferenciaOtra', 'chequeOtra', 'remesaRecibos']` (los que tienen sentido en una cuenta de crédito).

**Reglas** (tabla del libro; `date` es la fecha de la operación):

| Tipo | Clase de operación (libro) | Fecha valor |
|---|---|---|
| `efectivo` | Entrega de efectivo, consumidor o microempresa | el mismo día de la entrega |
| `efectivo` | Entrega de efectivo, otras empresas | el día hábil siguiente a la entrega (el máximo que permite la norma; el enunciado lo dice) |
| `chequePropio` | Cheque a cargo de la propia entidad | el mismo día de la entrega |
| `chequeOtra` | Cheque a cargo de otras entidades | el día en que la entidad recibe el importe en firme (`refDate`, lo da el enunciado) |
| `transferenciaPropia` | Transferencia con origen en la propia entidad | el mismo día de su adeudo al ordenante |
| `remesaRecibos` | Cobro de recibos domiciliados (adeudos directos) presentados al cobro | el día en que se adeudan en la cuenta de los clientes (`refDate`; ejemplo de la p. 92) |
| `transferenciaOtra` | Transferencia con origen en otra entidad, por vía electrónica | el día hábil siguiente al que el pagador dio la orden (`date` = día de la orden) |
| `ventaDivisas` | Venta de divisas | el día hábil siguiente a la cesión |
| `ventaValores` | Venta de valores | el día siguiente a la venta |
| `dividendos` | Abono de dividendos | el mismo día del abono |
| `chequePagado` | Cheque pagado (por ventanilla, compensación o en firme por otras oficinas) | el mismo día de su pago |
| `disposicion` | Reintegro o disposición | el mismo día de su pago |
| `transferenciaEmitida` | Orden de transferencia | el mismo día de su adeudo |
| `recibo` | Recibo periódico a cargo del deudor | la fecha del adeudo |
| `chequeDevuelto` | Cheque devuelto | la misma fecha valor que se dio al abonarlo (`refDate`) |
| `reciboDevuelto` | Recibos devueltos que se habían cobrado | la misma fecha valor que se dio al cobrarlos (`refDate`; ejemplo de la p. 92) |
| `efectoDevuelto` | Efecto descontado devuelto | el día de su vencimiento (`refDate`) |
| `efectoDomiciliado` | Efecto domiciliado | el día de su vencimiento (`refDate`) |
| `compraDivisas` | Compra de divisas | el mismo día de la entrega de las divisas |
| `compraValores` | Compra de valores | el mismo día de la compra en bolsa |
| `gastos` | Otras operaciones sin movimiento de fondos fuera de la entidad (comisiones, gastos de estudio) | el mismo día del apunte; la comisión unida a otra operación, la fecha valor de esa operación (`refDate`; comisión del cheque compensado, p. 92) |

Decisiones:
- **Días hábiles = de lunes a viernes, sin festivos.** La nota del libro dice que el sábado es hábil o inhábil según la operación. Finan-Rey lo toma siempre como inhábil para que la regla sea única, y el enunciado lo dice: «Los sábados y domingos no son días hábiles».
- Quedan fuera las clases del libro que no se pueden deducir con una regla fija o que son de otro tema: descuento de efectos, tarjetas de crédito («según contrato») y «otras operaciones con movimiento de fondos».
- Cuando el enunciado da la fecha valor (`valueDate: 'dada'`), las fechas salen igualmente de estas reglas, para que el ejercicio sea coherente con el libro.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('mismo día: efectivo de microempresa, cheque propio, recibos, transferencias emitidas, disposiciones y gastos', () => {
  for (const k of ['chequePropio', 'transferenciaPropia', 'dividendos', 'chequePagado', 'disposicion', 'transferenciaEmitida',
                   'recibo', 'compraDivisas', 'compraValores', 'gastos'] as const) {
    expect(valueDateFor(k, '2027-03-04'), k).toBe('2027-03-04');
  }
  expect(valueDateFor('efectivo', '2027-03-04', { holder: 'microempresa' })).toBe('2027-03-04');
});
test('día hábil siguiente: efectivo de otras empresas, transferencia de otra entidad y venta de divisas', () => {
  expect(valueDateFor('efectivo', '2027-03-04', { holder: 'empresa' })).toBe('2027-03-05');   // jueves → viernes
  expect(valueDateFor('transferenciaOtra', '2027-03-05')).toBe('2027-03-08');                 // viernes → lunes
  expect(valueDateFor('ventaDivisas', '2027-03-06')).toBe('2027-03-08');                      // sábado → lunes
});
test('venta de valores: el día siguiente, aunque sea sábado', () => {
  expect(valueDateFor('ventaValores', '2027-03-05')).toBe('2027-03-06');
});
test('con la fecha que da el enunciado: cheque de otra entidad, devoluciones y efectos', () => {
  expect(valueDateFor('chequeOtra', '2027-03-04', { refDate: '2027-03-08' })).toBe('2027-03-08');
  expect(valueDateFor('chequeDevuelto', '2027-03-12', { refDate: '2027-03-08' })).toBe('2027-03-08');
  expect(valueDateFor('efectoDomiciliado', '2027-03-10', { refDate: '2027-03-15' })).toBe('2027-03-15');
  expect(valueDateFor('remesaRecibos', '2027-04-15', { refDate: '2027-04-19' })).toBe('2027-04-19');
  expect(valueDateFor('reciboDevuelto', '2027-04-27', { refDate: '2027-04-16' })).toBe('2027-04-16');
  expect(valueDateFor('gastos', '2027-04-13', { refDate: '2027-04-15' })).toBe('2027-04-15');
  expect(() => valueDateFor('chequeOtra', '2027-03-04')).toThrow();
  expect(() => valueDateFor('remesaRecibos', '2027-04-15')).toThrow();
});
test('el ejemplo de la cuenta corriente del libro (p. 92) da sus fechas valor', () => {
  // cc viene de tests/unit/finan/bookAccounts.ts
  for (const m of cc.movements) {
    expect(valueDateFor(m.kind, m.date, { holder: cc.holder, refDate: m.refDate }), m.concept).toBe(m.valueDate);
  }
});
test('cada tipo tiene su regla escrita', () => {
  for (const k of [...INCOME_KINDS, ...CHARGE_KINDS]) expect(VALUE_DATE_RULES[k]).toMatch(/\S/);
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/accounts-valuedate.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `valueDate.ts` con `addDays` y `addBusinessDays`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Fecha valor según las normas de valoración del libro"
```

---

### Task 5: Generador de cuentas con semilla

**Files:**
- Create: `supabase/functions/_shared/finan/accounts/scenario.ts`
- Test: `tests/unit/finan/accounts-scenario.test.ts`

**Interfaces:**
- Consumes: `createRng`, `Rng`; `Account`, `Movement`, `hamburgRows`, `sortedMovements` (tarea 3); `valueDateFor`, `INCOME_KINDS`, `CHARGE_KINDS` (tarea 4); `GroupSettings` (tarea 2); `COMPANIES` de `budget/scenario.ts`.
- Produces:
  - `BANKS: string[]`: nombres de banco ficticios;
  - `CONCEPTS: Record<MovementKind, string[]>`: dos o tres redacciones por tipo;
  - `generateAccount(seed: number, settings: GroupSettings, kind: AccountKind): Account`.

Rangos (spec 4 y 11; elegidos para resultados razonables):
- Año 2026–2028 y mes 1–12, al azar. Año comercial, civil o al azar, según `settings.yearBasis`.
- Titular microempresa o empresa, al azar (solo cambia el efectivo).
- Tipos de movimiento: en la cuenta corriente, de `INCOME_KINDS` y `CHARGE_KINDS`; en la de crédito, de `CREDIT_KINDS`. Cuando la regla pide `refDate`, el generador la sortea entre 1 y 4 días hábiles después de la operación (cheque de otra entidad, vencimiento de un efecto), o la toma de un abono anterior de la misma cuenta (cheque o recibos devueltos, comisión de un cheque compensado).
- Cuenta corriente:
  - saldo anterior acreedor de 500 a 6.000 € (paso 10);
  - importes de 100 a 5.000 € (paso 10);
  - tipo acreedor 0,1–1 % (paso 0,1) y deudor 15–25 % (paso 1);
  - mantenimiento 3–10 €, descubierto 15–30 €, retención 19 %.
- Cuenta de crédito:
  - límite de 10.000 a 50.000 € (paso 1.000) y saldo anterior 0;
  - el primer movimiento son los gastos iniciales (estudio o notario, de 50 a 300 €) el día 1, y el resto, disposiciones e ingresos;
  - tipo 8–14 % (paso 1), excedido 20–29 % (paso 1), no disposición 0,1–0,5 % (paso 0,05), comisión de excedidos 10–30 €.

Garantías que se prueban:
- `movements.length === settings.accounts.movements`;
- todas las fechas de operación, fechas valor y `refDate` están dentro del mes;
- cada `valueDate` es `valueDateFor(kind, date, { holder, refDate })`;
- un `chequeDevuelto` devuelve un cheque ingresado antes, por el mismo importe, y su `refDate` es la fecha valor de aquel ingreso; un `reciboDevuelto` devuelve como mucho el importe de una `remesaRecibos` anterior y toma su fecha valor;
- con `valueDate: 'dada'`, las fechas valor salen igualmente de `valueDateFor`;
- con 4 movimientos o más, hay al menos un par cuyo orden por fecha de operación no coincide con su orden por fecha valor, para que ordenar sirva de algo;
- cuenta corriente con `debit: true`: al menos una fila con saldo deudor; con `debit: false`, ninguna;
- cuenta de crédito: saldo siempre ≥ 0; con `excess: true`, al menos una fila por encima del límite; con `excess: false`, ninguna;
- `concept + importe` no se repite (las opciones de la casilla «Movimiento» deben distinguirse);
- determinista.

Algoritmo: construir los movimientos simulando el saldo. Si una garantía no se cumple, se reintenta con el mismo generador hasta `MAX_TRIES = 200`, como en el presupuesto. Las fechas de operación se sortean del día 1 al día del mes que deja al menos 5 días hábiles hasta fin de mes, para que ninguna fecha valor ni `refDate` salga del período.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
const settings = (a: Partial<AccountsSettings> = {}, yearBasis: YearBasisSetting = 'comercial'): GroupSettings =>
  ({ ...DEFAULT_SETTINGS, yearBasis, accounts: { ...DEFAULT_SETTINGS.accounts, ...a } });

for (const kind of ['corriente', 'credito'] as const) {
  test(`${kind}: 500 semillas razonables con todas las garantías`, () => {
    for (let seed = 1; seed <= 500; seed++) {
      for (const s of [settings(), settings({ movements: 4, valueDate: 'deducida' }), settings({ movements: 10, debit: false, excess: false })]) {
        const a = generateAccount(seed, s, kind);
        // …cada garantía de la lista anterior, con el número de semilla en el mensaje
      }
    }
  });
}
test('misma semilla, misma cuenta; «ambos» reparte 360 y 365', () => {
  expect(generateAccount(9, settings(), 'corriente')).toEqual(generateAccount(9, settings(), 'corriente'));
  const bases = new Set(Array.from({ length: 40 }, (_, i) => generateAccount(i + 1, settings({}, 'ambos'), 'credito').basis));
  expect(bases).toEqual(new Set([360, 365]));
});
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/accounts-scenario.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `generateAccount`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan/accounts-scenario.test.ts`
Expected: PASS en menos de 5 s.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Generador de cuentas corrientes y de crédito"
```

---

### Task 6: Enunciado de la cuenta

**Files:**
- Create: `supabase/functions/_shared/finan/accounts/text.ts`
- Test: `tests/unit/finan/accounts-text.test.ts`

**Interfaces:**
- Consumes: `Account` (tarea 3), `VALUE_DATE_RULES` (tarea 4), `StatementBlock`, `formatAmount`, `formatRate`, `formatDayMonth`, `dayMonth`.
- Produces:
  - `movementOption(m: Movement): string` → «Ingreso en efectivo · 2.680,00» (el texto de la opción en la casilla «Movimiento»);
  - `accountStatement(a: Account): StatementBlock[]`;
  - `basisText(a: Account): string` → «Usa el año civil (365 días).» o «Usa el año comercial (360 días).»

Contenido de `accountStatement`:
1. Un párrafo con la empresa, el banco, el período («Liquida la cuenta corriente de marzo de 2027») y `basisText`.
2. Las condiciones:
   - cuenta corriente: tipos acreedor y deudor, mantenimiento, descubierto y retención del 19 % sobre los intereses acreedores;
   - cuenta de crédito: límite, tipo, tipo del excedido, comisión de no disposición sobre el saldo medio no dispuesto y comisión de excedidos.
3. El saldo anterior a 1 de mes (deudor o acreedor; en la de crédito, «dispuesto 0,00»).
4. Una tabla «Movimientos» en el orden del enunciado, con las columnas «Fecha», «Concepto», «Importe», «Cargo o abono» y, solo si `valueDates === 'dada'`, «Fecha valor».
5. Si `valueDates === 'deducida'`, un párrafo «Fechas valor» con las reglas de los tipos que aparecen (`VALUE_DATE_RULES`), la frase «Los sábados y domingos no son días hábiles» y, si hay efectivo y la titular es una empresa (no microempresa), «El banco valora las entregas de efectivo el día hábil siguiente». Los movimientos que necesitan `refDate` la dicen en su concepto: «Ingreso de un cheque de otra entidad (el banco recibe el importe en firme el 08/03)», «Devolución del cheque ingresado el 04/03», «Efecto domiciliado con vencimiento el 15/03».
6. «La liquidación tiene fecha valor el 01/04 (fecha de operación, el 02/04).»

`StatementBlock` de tabla tiene la forma `{ label, values }` por fila: la etiqueta es la fecha de operación y los valores, el resto de columnas.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('con fecha valor dada sale la columna; deducida, las reglas', () => {
  const dada = accountStatement(generateAccount(3, DEFAULT_SETTINGS, 'corriente'));
  const t = dada.find((b) => b.kind === 'table')!;
  expect(t.kind === 'table' && t.columns).toContain('Fecha valor');
  const s = { ...DEFAULT_SETTINGS, accounts: { ...DEFAULT_SETTINGS.accounts, valueDate: 'deducida' as const } };
  const ded = accountStatement(generateAccount(3, s, 'corriente'));
  const t2 = ded.find((b) => b.kind === 'table')!;
  expect(t2.kind === 'table' && t2.columns).not.toContain('Fecha valor');
  expect(JSON.stringify(ded)).toMatch(/Fechas valor/);
});
test('el divisor del enunciado es el del ejercicio', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const a = generateAccount(seed, { ...DEFAULT_SETTINGS, yearBasis: 'ambos' }, 'credito');
    expect(JSON.stringify(accountStatement(a))).toContain(a.basis === 365 ? 'año civil (365 días)' : 'año comercial (360 días)');
  }
});
test('las opciones de movimiento no se repiten', () => {
  const a = generateAccount(5, DEFAULT_SETTINGS, 'corriente');
  const opts = a.movements.map(movementOption);
  expect(new Set(opts).size).toBe(opts.length);
});
```

Prueba también: con `valueDate: 'deducida'`, un `chequeOtra` muestra su `refDate` en el concepto (`/recibe el importe en firme el \d\d\/\d\d/`).

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/accounts-text.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `text.ts`**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan/accounts-text.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Enunciado de las cuentas"
```

---

### Task 7: Hoja «Como en el examen»: el cuadro hamburgués y la liquidación

**Files:**
- Create: `supabase/functions/_shared/finan/accounts/sheet.ts`
- Create: `supabase/functions/_shared/finan/accounts/help.ts`
- Test: `tests/unit/finan/accounts-sheet.test.ts`

**Interfaces:**
- Consumes: tareas 1, 3, 4 y 6; `Exercise`, `CellSpec`, `CellHelp`, `Mistake`, `LayoutTable`.
- Produces:
  - `buildAccountExercise(a: Account, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise` (el nivel guiado lo completa la tarea 8);
  - ids de casilla por fila `i` (0 = saldo anterior; 1…N = movimientos en orden de fecha valor):
    - `fv.i`: `date`, fecha valor;
    - `mov.i`: `choice`; opciones = `movementOption` de cada movimiento en el orden del enunciado; valor = índice del movimiento;
    - `debe.i`, `haber.i`: `amount`, `blankIsZero`;
    - `saldo.i`: `amount`, sin signo;
    - `dh.i`: `choice` `['D', 'H']`, solo en la cuenta corriente;
    - `dias.i`: `integer`;
    - números `amount` `blankIsZero`: en la cuenta corriente, `nd.i` (deudores) y `na.i` (acreedores); en la de crédito, `nd.i` (dispuesto) y `nx.i` (excedidos);
  - liquidación:
    - cuenta corriente: `sumD`, `sumA`, `intA`, `ret`, `mant`, `intD`, `desc`, `saldoFinal`;
    - cuenta de crédito: `sumD`, `sumX`, `intD`, `intX`, `saldoMedio`, `noDisp`, `comX`, `saldoFinal`;
  - `saldoFinal` lleva signo (−1.068,80); el resto, sin signo.

Cómo se calcula cada casilla (con el arrastre del plan 1, siempre con los valores del alumno):
- La fila 0 es dato: fecha valor, «Saldo anterior», saldo y D/H van como `given`; sus casillas son `dias.0` y sus números.
- `debe.i` y `haber.i` son el importe del movimiento elegido en `mov.i`, en su columna; en la otra, 0. La casilla cuyo valor correcto es 0 lleva `weight: 0`.
- El saldo con signo de la fila anterior se calcula con `saldo.(i−1)` y `dh.(i−1)` (D → negativo). El nuevo saldo con signo = anterior + haber − debe; en la cuenta de crédito, anterior + debe − haber. `saldo.i` = su valor absoluto. `dh.i` = D si es negativo, H si es positivo, y acepta las dos si es 0 (`accepts`).
- `dias.i` = días entre `fv.i` y `fv.(i+1)`; la última fila, hasta la fecha de liquidación. Las fechas se pasan a ISO con `isoFromDayMonth(a.year, a.month, …)`.
- Números: `saldo.i × dias.i` en la columna que toque según `dh.i`; en la de crédito, mín y máx con el límite.
- Las sumas, los intereses (`interest`), la retención, las comisiones y `saldoFinal` siguen la tarea 3, con los valores del alumno. `desc` = comisión si alguna `nd.i > 0`; `comX`, si alguna `nx.i > 0`.

Tablas:
- «Método hamburgués», con las columnas «Fecha valor», «Movimiento», «Debe», «Haber», «Saldo», «D/H», «Días», «Números deudores» y «Números acreedores». En la cuenta de crédito: «Saldo dispuesto», «Números del dispuesto» y «Números excedidos», sin D/H.
- «Liquidación»: una fila por casilla, en el orden del libro.

Fallos típicos (`help.ts`; ids estables para el mapa de errores):

| Id | Casilla | Valor que delata el fallo |
|---|---|---|
| `fecha-operacion` | `fv.i` | la fecha de la operación en vez de la fecha valor (solo si son distintas) |
| `dias-contando-primero` | `dias.i` | días + 1 |
| `dias-fin-de-mes` | última `dias.N` | días − 1 (contados hasta el último día del mes, no hasta el día 1 siguiente) |
| `saldo-signo` | `saldo.i` | \|anterior − (haber − debe)\| (suma lo que resta) |
| `numeros-saldo-anterior` | `nd.i`/`na.i` | saldo de la fila anterior × días |
| `intereses-otro-año` | `intA`, `intD`, `intX` | con el divisor del otro año |
| `retencion-sobre-deudores` | `ret` | 19 % de `intD` |
| `retencion-sin-redondear` | `ret` | 19 % de los intereses acreedores sin redondear, redondeado (solo si sale distinto) |
| `descubierto-olvidado` | `saldoFinal` | sin la comisión de descubierto |
| `numeros-sin-tope` | `nd.i` (crédito) | saldo × días, sin tope en el límite |
| `excedido-tipo-normal` | `intX` | números excedidos al tipo normal |
| `saldo-medio-30-dias` | `saldoMedio` | suma ÷ 30 en un mes de 31 o 28/29 días |
| `no-disposicion-sobre-limite` | `noDisp` | límite × tipo ÷ 100 |

La explicación de cada fallo es una frase en español, por ejemplo: «Los días no cuentan el primero: van de una fecha valor a la siguiente.»

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
const solved = (a: Account) => solveSheet(buildAccountExercise(a, 'examen', { seed: 1, exerciseId: 'cuentas.corriente' }).sheet);

test('el cuadro de la cuenta corriente del libro da −1.068,80', () => {
  const t = solved(cc);                // `cc` y `cr` vienen de tests/unit/finan/bookAccounts.ts
  expect([...Array(10).keys()].map((i) => t[`dias.${i}`])).toEqual([5, 8, 1, 0, 1, 0, 0, 3, 1, 11]);
  expect(t['saldo.7']).toBe(e(6030));
  expect(t['dh.7']).toBe(0);           // 0 = D (deudor), 1 = H
  expect(t['sumA']).toBe(e(63940));
  expect(t['sumD']).toBe(e(29420));
  expect(t['saldoFinal']).toBe(e(-1068.80));
});
test('el de la cuenta de crédito del libro da 20.313,79', () => {
  const t = solved(cr);
  expect(t['sumD']).toBe(e(427450));
  expect(t['sumX']).toBe(e(9200));
  expect(t['saldoMedio']).toBe(e(13788.71));
  expect(t['saldoFinal']).toBe(e(20313.79));
});
test('saldo exactamente 0: vale D o H, y la fila siguiente sigue bien', () => {
  const zero: Account = { ...cc, opening: e(1000), movements: [
    mv('Pago', 'chequePagado', '2027-04-05', '2027-04-05', 1000, 'D'), mv('Ingreso', 'efectivo', '2027-04-20', '2027-04-20', 300, 'H')] };
  const ex = buildAccountExercise(zero, 'examen', { seed: 1, exerciseId: 'x' });
  const truth = solveSheet(ex.sheet);
  for (const dh of ['0', '1']) {
    const answers = { ...asAnswers(ex, truth), 'dh.1': dh };
    expect(gradeSheet(ex.sheet, answers).cells['dh.1'].status).toBe('ok');
    expect(gradeSheet(ex.sheet, answers).cells['saldo.2'].status).toBe('ok');
  }
});
test('un movimiento en el orden equivocado: sus casillas mal y el resto con arrastre', () => {
  // intercambiar mov.1 y mov.2 (y sus importes) en las respuestas del alumno → mov.1/mov.2 «wrong», saldos «carried»
});
test('fallos típicos', () => {
  // con la cuenta `cc`: dias.0 = 6 → 'dias-contando-primero'; dias.9 = 10 (hasta el 30/04) → 'dias-fin-de-mes';
  // fv.5 = 27/04 (la devolución de recibos) → 'fecha-operacion';
  // intA calculado con 360 → 'intereses-otro-año'; ret = 19 % de intD → 'retencion-sobre-deudores';
  // con `cr`: saldoMedio = suma ÷ 30 → 'saldo-medio-30-dias'; noDisp = límite × 0,1 % → 'no-disposicion-sobre-limite'.
});
test('diciembre: la última fila cuenta hasta el 01/01', () => {
  const dec = { ...cc, month: 12, movements: cc.movements.map((m) => ({ ...m, date: m.date.replace('-04-', '-12-'), valueDate: m.valueDate.replace('-04-', '-12-'), ...(m.refDate ? { refDate: m.refDate.replace('-04-', '-12-') } : {}) })) };
  expect(solved(dec)['dias.9']).toBe(12);  // del 20/12 al 01/01
});
test('100 semillas de cada tipo se resuelven sin errores y sin números negativos', () => { /* generateAccount + solveSheet */ });
```

`asAnswers(ex, truth)` es una ayuda local de la prueba que escribe cada valor como lo haría el alumno: `formatAmount`, `formatDayMonth` o `String`.

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/accounts-sheet.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `sheet.ts` y `help.ts`**

Cada casilla lleva `label` («Días · fila 3», «Intereses acreedores»…), `hint` y `show(get)` con los números del alumno, igual que en el presupuesto.

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Cuadro hamburgués y liquidación como en el examen"
```

---

### Task 8: Nivel guiado

**Files:**
- Modify: `supabase/functions/_shared/finan/accounts/sheet.ts`, `accounts/help.ts`
- Test: `tests/unit/finan/accounts-guided.test.ts`

**Interfaces:**
- Produces: `buildAccountExercise(a, 'guiado', …)`. Diferencias con el examen:
  - las filas ya vienen ordenadas: «Fecha valor» y «Movimiento» van como `given` (no hay casillas `fv.i` ni `mov.i`);
  - casillas intermedias propias en la liquidación: `divA` y `divD` en la cuenta corriente, `divD` y `divX` en la de crédito (`amount`; divisor fijo = año ÷ tipo, p. ej. 36.500 ÷ 0,5 = 73.000,00). Se aceptan con ±0,01;
  - los intereses aceptan el resultado con el divisor exacto o con el divisor que ha escrito el alumno (`accepts`), como dice el spec 4.1 para los valores intermedios.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
test('guiado: filas ordenadas como datos, divisor en su casilla', () => {
  const ex = buildAccountExercise(cc, 'guiado', { seed: 1, exerciseId: 'cuentas.corriente.guiado' });
  const ids = ex.sheet.cells.map((c) => c.id);
  expect(ids.some((id) => id.startsWith('fv.') || id.startsWith('mov.'))).toBe(false);
  expect(solveSheet(ex.sheet)['divA']).toBe(e(73000));
});
test('intereses con el divisor escrito por el alumno, redondeado: se aceptan', () => {
  // 18 % → 36.500 ÷ 18 = 2.027,78; 29.420 ÷ 2.027,78 = 14,51 → ok, y también con el exacto
});
test('cada casilla tiene pista y «Ver cómo se calcula»', () => { /* help[c.id].hint y show */ });
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/accounts-guided.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Cuentas: nivel guiado"
```

---

### Task 9: Paso a paso: una fila, la fecha valor y las liquidaciones

**Files:**
- Create: `supabase/functions/_shared/finan/accounts/steps.ts`
- Test: `tests/unit/finan/accounts-steps.test.ts`

**Interfaces:**
- Produces (todas con firma `(seed: number, settings: GroupSettings) => Exercise`, nivel `'paso'`):
  - `rowStep` (`cuentas.fila`, «Una fila del método hamburgués»). Datos: la fila anterior (fecha valor, saldo, D/H), un movimiento con su fecha valor y la fecha valor del siguiente. Casillas: `saldo`, `dh`, `dias`, `nd`, `na` (cuenta corriente). Fallos típicos: los de la tarea 7 que apliquen;
  - `valueDateStep` (`cuentas.fechavalor`, «¿Qué fecha valor?»). Cinco movimientos de tipos distintos con su fecha de operación (y su `refDate` en el concepto cuando haga falta). Casillas `fv.0`…`fv.4` (`date`), con las reglas de la tarea 4 siempre, aunque el grupo tenga «dada». Al menos uno cae en día hábil siguiente sobre un fin de semana;
  - `currentLiquidationStep` (`cuentas.liquidacion`, «Liquidación de una cuenta corriente»). Datos: sumas de números, saldo antes de liquidar y condiciones. Casillas `intA`, `ret`, `mant`, `intD`, `desc`, `saldoFinal`;
  - `creditLiquidationStep` (`cuentas.liquidacion-credito`, «Liquidación de una cuenta de crédito»). Datos: sumas, días del período, saldo y condiciones. Casillas `intD`, `intX`, `saldoMedio`, `noDisp`, `comX`, `saldoFinal`.

Los datos salen de `generateAccount` con la misma semilla, para no duplicar rangos.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
const ROWS: Record<string, string[]> = {
  'cuentas.fila': ['saldo', 'dh', 'dias', 'nd', 'na'],
  'cuentas.fechavalor': ['fv'],
  'cuentas.liquidacion': ['intA', 'ret', 'mant', 'intD', 'desc', 'saldoFinal'],
  'cuentas.liquidacion-credito': ['intD', 'intX', 'saldoMedio', 'noDisp', 'comX', 'saldoFinal'],
};
for (const [id, prefixes] of Object.entries(ROWS)) {
  test(`${id}: 30 semillas válidas, con ayuda y solo sus casillas`, () => { /* como budget-steps.test.ts */ });
}
test('liquidación con las cifras del libro', () => {
  // con datos fijos (63.940 / 29.420 / −1.030; 0,5 % y 18 %; 5 € y 20 €): intA 0,88, ret 0,17, intD 14,51, saldoFinal −1.068,80
});
test('liquidación de crédito con las cifras del libro', () => {
  // con datos fijos (427.450 / 9.200; 31 días; saldo 20.150; límite 21.000; 12 %, 24 %, 0,1 %, 10 €):
  // intD 140,53, intX 6,05, saldoMedio 13.788,71, noDisp 7,21, saldoFinal 20.313,79
});
test('¿Qué fecha valor?: los recibos presentados el 15/04 se valoran el día que se adeudan al cliente (19/04)', () => { /* datos fijos, como cc */ });
test('¿Qué fecha valor?: la transferencia de otra entidad ordenada un viernes se valora el lunes', () => { /* datos fijos */ });
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/accounts-steps.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `steps.ts`**

Separa en funciones `build…(data, seed)` con datos fijos (como `buildVatStep` en el presupuesto), para que las pruebas del libro no dependan del generador.

- [ ] **Step 4: Ejecutar**

Run: `npx vitest run tests/unit/finan`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Cuentas: ejercicios paso a paso"
```

---

### Task 10: Catálogo, bloque abierto y opciones en «Bloques y ajustes»

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`
- Modify: `src/finan/SettingsEditor.tsx`
- Test: `tests/unit/finan/catalog.test.ts`, `tests/unit/SettingsEditor.test.tsx`, `tests/unit/ExerciseMap.test.tsx`

**Interfaces:**
- Produces:
  - `BLOCKS`: `cuentas` pasa a `ready: true`;
  - `CATALOG`, a continuación del presupuesto y en este orden:

| Id | Nivel | Título | Genera |
|---|---|---|---|
| `cuentas.fila` | paso | Una fila del método hamburgués | `rowStep` |
| `cuentas.fechavalor` | paso | ¿Qué fecha valor? | `valueDateStep` |
| `cuentas.liquidacion` | paso | Liquidación de una cuenta corriente | `currentLiquidationStep` |
| `cuentas.liquidacion-credito` | paso | Liquidación de una cuenta de crédito | `creditLiquidationStep` |
| `cuentas.corriente.guiado` | guiado | Cuenta corriente guiada | `buildAccountExercise(generateAccount(seed, s, 'corriente'), 'guiado', …)` |
| `cuentas.credito.guiado` | guiado | Cuenta de crédito guiada | ídem con `'credito'` |
| `cuentas.corriente` | examen | Cuenta corriente completa | ídem, `'examen'` |
| `cuentas.credito` | examen | Cuenta de crédito completa | ídem, `'examen'` |

  Cada entrada lleva una descripción de una línea.
- `SettingsEditor`: una sección «Opciones de las cuentas», debajo de «Opciones del presupuesto», con:
  - «Fecha valor»: radios «Dada en el enunciado» / «La deduce el alumnado»;
  - «Número de movimientos»: número de 4 a 10, ajustado al salir del campo, como «Meses del presupuesto»;
  - «Con saldos deudores (números deudores)»: casilla de verificación;
  - «En las de crédito, con excedido»: casilla de verificación.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
// catalog.test.ts
test('el bloque de cuentas está listo: 4 paso a paso, 2 guiados y 2 de examen', () => {
  expect(BLOCKS.find((b) => b.id === 'cuentas')!.ready).toBe(true);
  const c = CATALOG.filter((e) => e.block === 'cuentas');
  expect(c.map((e) => e.level)).toEqual(['paso', 'paso', 'paso', 'paso', 'guiado', 'guiado', 'examen', 'examen']);
  for (const e of c) for (let seed = 1; seed <= 5; seed++) expect(() => solveSheet(e.generate(seed, DEFAULT_SETTINGS).sheet)).not.toThrow();
});
// SettingsEditor.test.tsx
test('opciones de las cuentas: fecha valor, movimientos ajustados de 4 a 10 y casillas', async () => {
  // cambiar a «La deduce el alumnado» → onChange con accounts.valueDate 'deducida';
  // escribir 15 en «Número de movimientos» y salir → 10; desmarcar «Con saldos deudores» → debit false
});
```

En `ExerciseMap.test.tsx`: con `open: ['cuentas.fila']`, sale el apartado «Liquidación de cuentas corrientes y de crédito» con el enlace «Una fila del método hamburgués».

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/SettingsEditor.test.tsx tests/unit/ExerciseMap.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Ejecutar todo**

Run: `npm test && npm run lint && npm run build`
Expected: PASS, lint 0, build 0.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "Bloque de cuentas en el catálogo y en «Bloques y ajustes»"
```

---

### Task 11: Prueba de extremo a extremo

**Files:**
- Create: `tests/e2e/cuentas.spec.ts`

**Interfaces:**
- Consumes: las ayudas de `tests/e2e/presupuesto.spec.ts` (alta de profesora, grupo y alumno; `findEntry`, `solveSheet`, `diagnose`).

- [ ] **Step 1: Escribir la prueba**

1. Una profesora abre «Una fila del método hamburgués» y «Cuenta corriente completa» en «Bloques y ajustes» y guarda.
2. El alumno ve los dos ejercicios en Inicio, bajo «Liquidación de cuentas corrientes y de crédito».
3. Abre «Una fila del método hamburgués» con `?semilla=7`. En «Días» escribe los días correctos + 1, pulsa «Comprobar» y ve la explicación de `dias-contando-primero`.
4. Rellena todo con la solución (`solveSheet`; las fechas, con `formatDayMonth`; las elecciones, con el texto de la opción), termina y ve «10,00».
5. Hay una fila en `exercise_practice` con `exercise_id = 'cuentas.fila'`.

- [ ] **Step 2: Ejecutarla**

Run: `npx supabase start -x logflare,vector,studio,imgproxy,realtime,storage-api,mailpit,postgres-meta,supavisor && npx supabase functions serve` (en segundo plano) y `npm run e2e -- tests/e2e/cuentas.spec.ts`
Expected: PASS. Si Docker o las imágenes no están disponibles, anótalo en el informe con la salida del error.

- [ ] **Step 3: Ejecutar todo y commit**

Run: `npm test && npm run lint && npm run build && npx supabase test db && npm run e2e`
Expected: todo en verde; las e2e de mecanografía siguen omitidas.

```bash
git add -A && git commit -m "Prueba de extremo a extremo de las cuentas"
```
