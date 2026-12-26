# Remesas de efectos: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ejercicios de negociación de una remesa de efectos y de efecto devuelto, en el bloque de capitalización y descuento, abiertos por defecto en OAGT, PIAC y GF.

**Architecture:**
- Carpeta nueva `supabase/functions/_shared/finan/remesas/`, con:
  - `model.ts`: cálculo;
  - `scenario.ts`: generador;
  - `text.ts`: enunciado;
  - `sheet.ts`: hoja guiada y de examen;
  - `steps.ts`: paso a paso.
- El documento «Nota de negociación» es un tipo nuevo de `FinanDocument` (`remesa`), con su dibujo en React.
- Una migración añade los ids nuevos a los valores del centro de los tres módulos.

**Tech Stack:** React 19, TypeScript, Vite, Vitest; Supabase (Postgres con pgTAP y Edge Functions en Deno); Playwright.

**Spec:** `docs/superpowers/specs/2026-12-26-finan-rey-remesas-design.md`.

## Global Constraints

- **Textos:** en español correcto y con lenguaje inclusivo («el alumno o la alumna», «el alumnado»).
- **Sin libros:** ni referencias a libros ni ejemplos copiados de libros. Los ejemplos de este plan son inventados.
- **Cálculo:**
  - Días: `daysBetween(negociación, vencimiento)`. Si salen menos de 15, se cobran 15.
  - Descuento: D = N · i · días / 360, al céntimo.
  - Comisión: C = máx(N · c, mínimo), al céntimo. Los no domiciliados tienen otro porcentaje y otro mínimo.
  - Correo: un importe fijo, solo para los no domiciliados.
  - Totales: la suma de los importes ya redondeados. Líquido = total nominal − total descuento − total comisiones − total gastos.
- **Efecto devuelto:** cargo = N + máx(N · c_dev, mínimo_dev) + correo.
- **Ejercicios intactos:** los ejercicios que ya existen no cambian. Con la misma semilla y los mismos ajustes, dan el mismo ejercicio.
- **Grupos intactos:** los grupos que ya existen no cambian. La migración solo añade ids a `module_exercise_defaults`, sin repetirlos y respetando lo que ya haya.
- **Importes:** en céntimos (`Cents`), y las casillas de importe con `kind: 'amount'`.
- **Commits:** terminan con estas dos líneas:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `remesas`. No se fusiona en main, no se aplican migraciones en producción y no se despliega sin permiso de la responsable.

## Review Focus

1. **Fechas raras:** un vencimiento al otro lado de fin de año, o un 29 de febrero (2028). Esperado: los días son los naturales exactos.
2. **Justo en el mínimo:** un efecto con exactamente 15 días cobra 15, y uno con 14 cobra 15. Una comisión con N · c igual al mínimo da ese mínimo. Ningún fallo típico coincide con la respuesta buena.
3. **Valores del centro ya cambiados:** si la lista `open` de un módulo ya tenía uno de los ids nuevos, o el módulo no tenía `open`, la migración no repite ids ni pierde los que había.
4. **Móvil:** una remesa de 5 efectos a 360 px no desborda la pantalla.
5. **Arrastre:** si un alumno o una alumna se equivoca en los días de un efecto, el descuento de ese efecto y los totales se corrigen con su número (arrastre), no con el bueno.

Cada línea tiene su prueba en la tarea que es dueña del código:
- 1 y 2: en la Task 1;
- 3: en la Task 6;
- 4: en la Task 7;
- 5: en la Task 4.

## Ejemplos resueltos (inventados)

**R1.** Negociación el 10-03-2027, al 6 % anual.
- Domiciliados: comisión del 0,4 %, con un mínimo de 3 €.
- No domiciliados: comisión del 0,6 %, con un mínimo de 5 €, y 1,00 € de correo.

| Efecto | Nominal | Vence | Domiciliado | Días (cobrados) | Descuento | Comisión | Correo |
|---|---|---|---|---|---|---|---|
| 1 | 1.200,00 | 18-03-2027 | sí | 8 (15) | 3,00 | 4,80 | 0,00 |
| 2 | 2.500,00 | 29-04-2027 | no | 50 (50) | 20,83 | 15,00 | 1,00 |
| 3 | 480,00 | 24-05-2027 | sí | 75 (75) | 6,00 | 3,00 (mínimo) | 0,00 |

Totales:
- nominal 4.180,00;
- descuento 29,83;
- comisiones 22,80;
- gastos 1,00;
- líquido 4.126,37.

**D1.** Efecto devuelto de 2.500,00 €, con una comisión de devolución del 1,5 % (mínimo 9 €) y 1,00 € de correo:
- comisión 37,50;
- gastos 1,00;
- cargo 2.538,50.

**D2.** El mismo, de 400,00 €:
- comisión 9,00 (mínimo);
- cargo 410,00.

---

### Task 1: Modelo

**Files:**
- Create: `supabase/functions/_shared/finan/remesas/model.ts`
- Create: `tests/unit/finan/exampleRemesas.ts`, con R1, D1 y D2
- Test: `tests/unit/finan/remesas-model.test.ts`

**Interfaces:**
- Produces:
  - `type Fee = { pct: number; min: Cents }`
  - `type Efecto = { amount: Cents; due: IsoDate; domiciled: boolean }`
  - `type Remesa = { company: string; bank: string; date: IsoDate; ratePct: number; domFee: Fee; otherFee: Fee; mail: Cents; efectos: Efecto[] }`
  - `type Devuelto = { company: string; bank: string; drawee: string; amount: Cents; due: IsoDate; fee: Fee; mail: Cents }`
  - `export const MIN_DAYS = 15`
  - `type Line = { natural: number; days: number; discount: Cents; fee: Cents; mail: Cents }`
  - `type Settlement = { lines: Line[]; nominal: Cents; discount: Cents; fees: Cents; mail: Cents; net: Cents }`
  - `feeOf(amount: Cents, f: Fee): Cents`
  - `lineOf(r: Remesa, e: Efecto, days?: number): Line`: con `days`, usa ese número de días (para el arrastre)
  - `settle(r: Remesa): Settlement`
  - `returned(d: Devuelto): { fee: Cents; mail: Cents; charge: Cents }`

- [ ] **Step 1: Write the failing tests**
  - `settle(R1)` da las líneas y los totales de la tabla de R1;
  - `returned(D1)` da { fee: 3750, mail: 100, charge: 253850 }, y `returned(D2)` da { fee: 900, mail: 100, charge: 41000 };
  - fechas:
    - del 20-12-2027 al 04-01-2028, 15 días naturales;
    - del 15-02-2028 al 01-03-2028, 15 días (2028 es bisiesto);
  - mínimo de días: con 14 días naturales se cobran 15; con 15, 15; con 16, 16;
  - `feeOf(75000, { pct: 0.4, min: 300 })` da 300, justo en el mínimo, y `feeOf(75100, …)` da 300.

- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/remesas-model.test.ts`. Expected: FAIL, porque el módulo no existe.
- [ ] **Step 3: Implement** `model.ts` con `roundCents` y `daysBetween`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Remesas: modelo de cálculo"`

### Task 2: Generador

**Files:**
- Create: `supabase/functions/_shared/finan/remesas/scenario.ts`
- Test: `tests/unit/finan/remesas-scenario.test.ts`

**Interfaces:**
- Consumes: los tipos de la Task 1, `COMPANIES` (de `budget/scenario.ts`), `BANKS` (de `accounts/scenario.ts`) y `createRng`.
- Produces:
  - `generateRemesa(seed: number): Remesa`, con `createRng(seed ^ 0x7f4a7c15)`;
  - `generateDevuelto(seed: number): Devuelto`, con `createRng(seed ^ 0x6c8e9cf5)`.

**Reglas:**
- De 3 a 5 efectos.
- Importes entre 300 € y 6.000 €, de 10 € en 10 €.
- Vencimientos entre 5 y 90 días después de la negociación.
- La negociación es un día laborable de 2027.
- Al menos un efecto con menos de 15 días y al menos uno no domiciliado.
- Tipo `rng.int(16, 36) / 4` (del 4 % al 9 %).
- Domiciliados:
  - porcentaje `rng.pick([0.3, 0.4, 0.5])`;
  - mínimo `rng.pick([200, 300, 400])` céntimos.
- No domiciliados:
  - porcentaje: el de los domiciliados más 0,2;
  - mínimo `rng.pick([400, 500, 600])` céntimos.
- Correo `rng.pick([50, 75, 100, 125, 150])` céntimos.
- Devuelto:
  - importe entre 300 € y 6.000 €;
  - porcentaje `rng.pick([1, 1.5, 2])`;
  - mínimo `rng.pick([600, 900, 1200])`;
  - el mismo correo;
  - un librado de la lista `DRAWEES` de `documents/letra.ts`, distinto de la empresa (si hace falta, se exporta la lista).
- Al menos un efecto de cada 4 remesas debe caer en el mínimo de comisión, y al menos un devuelto de cada 4.

- [ ] **Step 1: Write the failing tests.** Con 500 semillas:
  - el generador es determinista;
  - cumple todas las reglas de arriba;
  - el líquido es > 0;
  - hay un efecto con menos de 15 días y uno no domiciliado;
  - en el 20 % o más de las remesas hay algún efecto en el mínimo de comisión;
  - en el 20 % o más de los devueltos la comisión está en el mínimo.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/remesas-scenario.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Remesas: generador"`

### Task 3: Enunciado y nota de negociación

**Files:**
- Create: `supabase/functions/_shared/finan/remesas/text.ts`
- Create: `supabase/functions/_shared/finan/documents/remesa.ts`
- Modify:
  - `supabase/functions/_shared/finan/exercise.ts`, para añadir el tipo de documento `remesa`;
  - `src/finan/documents/DocumentView.tsx`, para añadir el nombre «Nota de negociación» y el caso nuevo.
- Create: `src/finan/documents/Remesa.tsx`
- Test:
  - `tests/unit/finan/remesas-text.test.ts`
  - `tests/unit/RemesaDocument.test.tsx`

**Interfaces:**
- Produces:
  - `remesaStatement(r: Remesa, seed: number): StatementBlock[]`
    - un párrafo de situación;
    - una tabla de datos (`data: true`) con las columnas «Efecto», «Nominal», «Vencimiento» y «Domiciliado»;
    - un párrafo de datos (`data: true`) con el tipo, las comisiones, los mínimos y el correo;
    - el párrafo de lo que se pide.
  - `devueltoStatement(d: Devuelto, seed: number): StatementBlock[]`
  - `remesaDocument(r: Remesa, seed: number): DocumentPart`
    - documento `{ type: 'remesa'; bank; client: DocParty; date; rate; fees: string; efectos: { number; amount; due; domiciled: 'Sí' | 'No' }[] }`;
    - **nunca** lleva los días, el descuento, las comisiones calculadas ni el líquido.
  - `devueltoDocument(d: Devuelto, seed: number): DocumentPart`: la letra devuelta, con el tipo `letra` que ya existe, con el sello «Devuelta» en el título.

- [ ] **Step 1: Write the failing tests.**
  - El enunciado de R1 contiene:
    - «1.200,00 €»;
    - «18/03/2027» (en el mismo formato que `formatDate(…, true)`);
    - «6 %»;
    - «0,4 %», «3,00 €», «0,6 %», «5,00 €» y «1,00 €».
  - El enunciado de R1 no contiene «4.126,37», «29,83» ni «15 días».
  - El documento de R1:
    - tiene tres efectos;
    - en su JSON no aparece «4.126,37» ni «20,83».
  - El componente pinta una región con el nombre «Nota de negociación» y una tabla con cinco filas para una remesa de 5 efectos.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/remesas-text.test.ts tests/unit/RemesaDocument.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Sigue el estilo de `capital/text.ts`, `documents/letra.ts` y `src/finan/documents/Letra.tsx`. La tabla del documento cabe en 360 px: usa la clase de tabla del extracto.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Remesas: enunciado y nota de negociación"`

### Task 4: Hojas guiada y de examen

**Files:**
- Create: `supabase/functions/_shared/finan/remesas/sheet.ts`
- Test: `tests/unit/finan/remesas-sheet.test.ts`

**Interfaces:**
- Consumes: Tasks 1 y 3.
- Produces:
  - `export const REMESAS_VERSION = 1`;
  - `buildRemesaExercise(r: Remesa, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`;
  - `buildDevueltoExercise(d: Devuelto, level: 'guiado' | 'examen', opts: { seed: number; exerciseId: string }): Exercise`.

**Casillas de la remesa, en este orden:**
- por cada efecto x (desde 0):
  - `dias.x`, de tipo integer: los días cobrados;
  - `desc.x`, de tipo amount;
  - `com.x`, de tipo amount;
  - `gas.x`, de tipo amount, y 0 en los domiciliados (`blankIsZero`);
- después, `td`, `tc`, `tg` y `liq`.

Cada casilla se calcula con las anteriores del alumno o la alumna:
- `desc.x` usa `dias.x`;
- los totales suman las casillas del alumno o la alumna;
- `liq` usa `td`, `tc` y `tg`, y el total nominal, que es un dato.

**Casillas del devuelto:** `com`, `gas` y `cargo`.

**En el examen:** las mismas casillas, con la ayuda reducida a la etiqueta y los fallos típicos, como en el resto de bloques.

**Tabla de la hoja:**
- una fila por efecto, con las columnas «Nominal», «Días», «Descuento», «Comisión» y «Correo»;
- debajo, la fila de totales, y la del líquido en negrita.

**Fallos típicos (`mk(id, mensaje, compute)`):**
- `dias`:
  - `sin-minimo`: los días naturales cuando son menos de 15;
  - `cuenta-negociacion`: los días naturales + 1.
- `desc`:
  - `año-365`: con 365;
  - `sin-minimo`: con los días naturales.
- `com`:
  - `sin-minimo-comision`: N · c, cuando queda por debajo del mínimo;
  - `comision-cambiada`: con el porcentaje del otro tipo de efecto.
- `gas`:
  - `correo-domiciliado`: el correo en un domiciliado;
  - `sin-correo`: 0 en un no domiciliado.
- `liq`:
  - `suma-descuento`: nominal + descuento − comisiones − gastos.
- devuelto:
  - `sin-minimo-comision`;
  - `sin-nominal`: el cargo sin el nominal.

Ningún fallo típico se ofrece si coincide con la respuesta buena; `diagnose` ya lo filtra.

- [ ] **Step 1: Write the failing tests.**
  - Las casillas de R1 son `dias.0 … gas.2, td, tc, tg, liq`, y `solveSheet` da los valores de la tabla de R1.
  - D1 y D2 dan sus valores.
  - `diagnose`:
    - `dias.0` = '8' da `sin-minimo`;
    - `desc.1` = '20,55' da `año-365`;
    - `com.2` = '1,92' da `sin-minimo-comision`;
    - `gas.0` = '1,00' da `correo-domiciliado`;
    - `liq` con '4.186,03' (con el resto de casillas buenas) da `suma-descuento`;
    - en D1, `cargo` = '38,50' da `sin-nominal`.
  - **Arrastre:** con `dias.1` = '49', `desc.1` = '20,42' (2.500 · 0,06 · 49 / 360) queda `carried`. Y `td` = '29,42', `tc`, `tg` y `liq` = '4.126,78', escritos con ese descuento, quedan bien o en arrastre, nunca mal.
  - El examen no tiene `hint` ni `show` en ninguna casilla.
  - Con 200 semillas, la solución escrita con el formato de cada casilla sale toda bien, en guiado y en examen.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/remesas-sheet.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Pistas al estilo de `capital/help.ts`:
  - «Días naturales desde la negociación hasta el vencimiento; si son menos de 15, se cobran 15.»
  - «D = N · i · días / 360. Redondea al céntimo.»
  - «Comisión: N por el porcentaje; si sale menos que el mínimo, se cobra el mínimo.»
  - …
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Remesas: hoja guiada y de examen"`

### Task 5: Paso a paso

**Files:**
- Create: `supabase/functions/_shared/finan/remesas/steps.ts`
- Test: `tests/unit/finan/remesas-steps.test.ts`

**Interfaces:**
- Produces:
  - `diasStep(seed: number): Exercise`, con id `remesas.dias`: los cuatro efectos de una remesa generada, con las casillas `dias.x` y `desc.x`;
  - `comisionesStep(seed: number): Exercise`, con id `remesas.comisiones`: las casillas `com.x` y `gas.x`;
  - `buildDiasStep(r: Remesa, seed)` y `buildComisionesStep(r: Remesa, seed)`, con datos fijos.
- El nivel es `paso` y la versión 1. Los fallos típicos son los de la Task 4 para esas casillas.

- [ ] **Step 1: Write the failing tests.**
  - `buildDiasStep(R1)` da `dias` 15, 50 y 75, y `desc` 300, 2083 y 600.
  - `buildComisionesStep(R1)` da `com` 480, 1500 y 300, y `gas` 0, 100 y 0.
  - Los generadores son deterministas: compara las tablas y `solveSheet`, no el objeto entero, porque las casillas llevan funciones.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/remesas-steps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**, con el patrón `exercise`/`builder` de `rentas/variableSteps.ts`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Remesas: paso a paso"`

### Task 6: Catálogo y valores del centro

**Files:**
- Modify: `supabase/functions/_shared/finan/catalog.ts`
- Create: `supabase/migrations/20261231000001_finan_remesas_defaults.sql`
- Create: `supabase/tests/database/28_finan_remesas_defaults.test.sql`
- Test:
  - `tests/unit/finan/catalog.test.ts`
  - `tests/unit/moduleDefaults.test.ts`

**Entradas del bloque `capitalizacion`, al final del bloque y en este orden:**

| Id | Nivel | Título | Descripción |
|---|---|---|---|
| `remesas.dias` | paso | Remesa: días y descuento | Los días de cada efecto, con el mínimo, y su descuento. |
| `remesas.comisiones` | paso | Remesa: comisiones y gastos | La comisión de cada efecto, con su mínimo, y el correo. |
| `remesas.remesa.guiado` | guiado | Negociación de una remesa, guiada | Días, descuento, comisiones, gastos y líquido, con pistas. |
| `remesas.devuelto.guiado` | guiado | Efecto devuelto, guiado | Lo que carga el banco por un efecto impagado, con pistas. |
| `remesas.remesa` | examen | Negociación de una remesa | El líquido de una remesa de efectos, como en el examen. |
| `remesas.devuelto` | examen | Efecto devuelto | El cargo de un efecto devuelto, como en el examen. |

- Los guiados y los de examen pasan por `present(…, remesaDocument | devueltoDocument, settings.capital.presentation)`.
- Los títulos empiezan por «Remesa» o «Efecto» para que se vean juntos en el mapa del alumnado. No se añade un subapartado en la interfaz.

**Migración:** añade los seis ids al final de `settings->'open'` de los tres módulos.
- No repite los que ya estén.
- Si no hay `open`, lo crea con los seis.
- No toca `group_exercise_settings`.

- [ ] **Step 1: Write the failing tests.**
  - En el catálogo, los seis ids, en el orden de la tabla, son los últimos del bloque `capitalizacion`. Cada uno genera con 7 semillas sin lanzar y con su `exerciseId`.
  - Las 10 primeras entradas del bloque siguen iguales.
  - En `moduleDefaults.test.ts`, la lista resultante de cada módulo es la de la migración anterior más los seis ids nuevos.
    - Ajusta su prueba de «coinciden con el catálogo»: ahora compara con el catálogo sin los ids `remesas.*`, más esos seis al final.
  - pgTAP, archivo 28:
    - el centro de PIAC con `open` = `["remesas.dias"]`, tras aplicar la sentencia de la migración otra vez dentro de la prueba, queda con los seis y sin repetir `remesas.dias`;
    - un módulo con `{}` queda con los seis;
    - un grupo nuevo de GF tiene `remesas.remesa` en su `open`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/catalog.test.ts tests/unit/moduleDefaults.test.ts && npx supabase db reset && npx supabase test db`. Expected: FAIL.
- [ ] **Step 3: Implement.** La sentencia de la migración:
  ```sql
  update public.module_exercise_defaults m
     set settings = jsonb_set(m.settings, '{open}', coalesce(m.settings->'open', '[]'::jsonb) || coalesce((
       select jsonb_agg(x order by o) from jsonb_array_elements_text('<los seis ids>'::jsonb) with ordinality as t(x, o)
        where not coalesce(m.settings->'open', '[]'::jsonb) ? x), '[]'::jsonb));
  ```
- [ ] **Step 4: Run** el comando del Step 2 y además `npm test`. Expected: todo en verde.
- [ ] **Step 5: Commit**: `git commit -m "Remesas en el catálogo, abiertas por defecto en los tres módulos"`

### Task 7: Prueba en el navegador y comprobación final

**Files:**
- Create: `tests/e2e/remesas.spec.ts`, siguiendo el patrón de `tests/e2e/rentas.spec.ts`.

- [ ] **Step 1: Write the e2e test.** Una alumna de un grupo nuevo de PIAC:
  1. ve «Negociación de una remesa, guiada» en su Inicio;
  2. lo abre a 360 px con `?semilla=` fija, buscando una semilla de 5 efectos;
  3. rellena la solución, calculada con `solveSheet`;
  4. lo ve todo en verde;
  5. comprueba que `document.documentElement.scrollWidth <= 360`.

  Antes de dar de alta a la alumna, la profesora vuelve a entrar, porque «Salir» cierra todas sus sesiones.
- [ ] **Step 2: Run**: `npm run e2e -- --trace off --reporter=line`. Expected: todas en verde.
- [ ] **Step 3: Comprobación completa.**
  ```
  npx tsc -p tsconfig.app.json --noEmit && npm run lint && npm test && npm run build
  npx supabase db reset && npx supabase test db && npm run test:integration
  ```
  Expected: todo en verde.
- [ ] **Step 4: Commit**: `git commit -m "Remesas: prueba en el navegador"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Aplicar la migración en producción, primero con `--dry-run`.
- Desplegar `exam-start`, `exam-submit`, `practice-submit` y `game-submit`.
- Publicar la web.
