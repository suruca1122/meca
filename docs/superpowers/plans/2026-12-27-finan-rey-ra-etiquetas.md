# Etiquetas de RA y CE en la página de Bloques: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** en la página de Bloques, cada ejercicio lleva al lado los RA y CE del módulo del grupo, por ejemplo «OAGT-RA1: c, d», o nada si el tema no es de ese módulo.

**Architecture:**
- Un módulo nuevo, `supabase/functions/_shared/finan/curriculum.ts`, con la tabla del diseño y una función que da la etiqueta de un ejercicio para un módulo.
- `SettingsEditor` recibe el módulo (opcional) y pinta la etiqueta junto al título de cada ejercicio.
- La página de Bloques le pasa el módulo del grupo, y la del administrador, el módulo elegido arriba.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-finan-rey-ra-etiquetas-design.md`.

## Global Constraints

- **Tabla:** la del diseño, sin cambios.
- **Formato:** `<MÓDULO>-RA<n>: <ce>, <ce>`, y con varios RA el módulo va una vez y los RA van separados por « · ». Por ejemplo, «OAGT-RA3: f · RA4: b». Los módulos van en mayúsculas: OAGT, PIAC y GF.
- **Sin etiqueta:** si el tema no tiene RA en ese módulo, no se pinta nada, ni un guion.
- **Alumnado:** no ve nada de esto.
- **Lo que ya existe no cambia:** sin módulo, `SettingsEditor` queda igual que hoy.
- **Commits:** terminan con:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `ra-etiquetas`. No se fusiona ni se publica sin permiso de la responsable.

## Review Focus

1. **Ejercicio nuevo sin tema:** si mañana se añade un ejercicio al catálogo, una prueba falla hasta que tenga tema. Prueba en la Task 1.
2. **Prefijos que se pisan:** los de `cuentas.caja` y `cuentas.conciliacion` no caen en «Liquidación de cuentas», y las remesas no caen en «Capitalización». Prueba en la Task 1.
3. **Módulo equivocado:** en un grupo de PIAC no aparece ninguna etiqueta de OAGT. Prueba en la Task 2.
4. **Nombre accesible de la casilla:** la etiqueta no rompe las búsquedas de casillas por título, que usan expresiones regulares. Prueba en la Task 2.
5. **Móvil:** con la etiqueta más larga (la de los préstamos de OAGT), la página de Bloques no pasa de 360 px. Prueba en la Task 3.

---

### Task 1: La tabla y la etiqueta

**Files:**
- Create: `supabase/functions/_shared/finan/curriculum.ts`
- Test: `tests/unit/finan/curriculum.test.ts`

**Interfaces:**
- Produces:
  - `type CurriculumModule = 'oagt' | 'piac' | 'gf'`
  - `type Topic = 'presupuesto' | 'capitalizacion' | 'remesas' | 'cuentas' | 'conciliacion' | 'caja' | 'rentas' | 'prestamos'`
  - `topicOf(exerciseId: string): Topic | null`, por prefijo de id, en este orden:
    1. `presupuesto`
    2. `remesas.`
    3. `capitalizacion`
    4. `cuentas.conciliacion`
    5. `cuentas.caja`
    6. `cuentas`
    7. `rentas`
    8. `prestamos`
  - `CURRICULUM: Record<Topic, Partial<Record<CurriculumModule, [ra: number, ce: string[]][]>>>`, con la tabla del diseño.
  - `curriculumLabel(exerciseId: string, module: CurriculumModule): string | null`

- [ ] **Step 1: Write the failing tests.**
  - Todos los ids de `CATALOG_IDS` tienen tema (`topicOf` no da `null`).
  - `topicOf('cuentas.caja.libro')` es 'caja'; `topicOf('cuentas.conciliacion')`, 'conciliacion'; `topicOf('cuentas.fila')`, 'cuentas'; `topicOf('remesas.dias')`, 'remesas'.
  - `curriculumLabel`:
    - `('cuentas.caja.libro', 'oagt')` da 'OAGT-RA1: c, d';
    - `('remesas.remesa', 'oagt')` da 'OAGT-RA3: f · RA4: b';
    - `('presupuesto.cobros', 'piac')` da 'PIAC-RA5: a · RA7: e';
    - `('prestamos.cuadro', 'oagt')` da 'OAGT-RA2: h · RA3: e · RA4: c, d, e, f, g, h';
    - `('capitalizacion.simple', 'gf')` da 'GF-RA3: b';
    - `('rentas.final', 'oagt')`, `('cuentas.fila', 'piac')` y `('cuentas.caja', 'gf')` dan `null`;
    - un id desconocido da `null`.
  - La tabla entera: para cada tema y módulo, la etiqueta de un ejercicio del tema coincide con la casilla del diseño (8 temas × 3 módulos, escritas en la prueba como texto).
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/curriculum.test.ts`. Expected: FAIL, porque el módulo no existe.
- [ ] **Step 3: Implement** `curriculum.ts`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Tabla de RA y CE de cada tema por módulo"`

### Task 2: La etiqueta en la página de Bloques

**Files:**
- Modify:
  - `src/finan/SettingsEditor.tsx`, con la prop `module?: CurriculumModule`;
  - `src/teacher/BlocksPage.tsx`, que pasa `module={data.group.module}`;
  - `src/admin/ModuleDefaultsPage.tsx`, que pasa `module={module}`;
  - `src/index.css`, con `.ra-tag`: pequeña, en gris y sin romper la línea del título si cabe.
- Test:
  - `tests/unit/SettingsEditor.test.tsx`
  - `tests/unit/BlocksPage.test.tsx`
  - `tests/unit/ModuleDefaultsPage.test.tsx`

**Interfaces:**
- Consumes: `curriculumLabel` y `CurriculumModule` de la Task 1.
- Produces: la etiqueta, `<span className="ra-tag">…</span>`, después del título del ejercicio y dentro de la misma `label`.

- [ ] **Step 1: Write the failing tests.**
  - `SettingsEditor` con `module="oagt"`:
    - la casilla «Caja: el libro de caja» tiene la etiqueta 'OAGT-RA1: c, d' en su misma fila;
    - ninguna fila de rentas tiene etiqueta (`.ra-tag`);
    - `getByRole('checkbox', { name: /Cobros de ventas/ })` sigue encontrando la casilla.
  - Con `module="piac"`, no hay ningún texto que empiece por «OAGT-».
  - Sin `module`, no hay ninguna `.ra-tag`.
  - `BlocksPage`, con un grupo de OAGT, muestra 'OAGT-RA1: c, d'.
  - `ModuleDefaultsPage`: al elegir PIAC, muestra 'PIAC-RA7: c'.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/SettingsEditor.test.tsx tests/unit/BlocksPage.test.tsx tests/unit/ModuleDefaultsPage.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Bloques: etiqueta de RA y CE en cada ejercicio"`

### Task 3: Móvil y comprobación final

**Files:**
- Modify: `tests/e2e/cuentas.spec.ts`, la prueba en la que la profesora abre ejercicios en la página de Bloques; o, si no la hay, una prueba nueva `tests/e2e/ra-etiquetas.spec.ts`, como `tests/e2e/caja.spec.ts`.

- [ ] **Step 1: Write the e2e test.** Una profesora con un grupo nuevo de OAGT:
  1. abre la página de Bloques a 360 px;
  2. ve «OAGT-RA2: h · RA3: e · RA4: c, d, e, f, g, h» junto a un ejercicio de préstamos;
  3. la página no pasa de 360 px.
- [ ] **Step 2: Run**: `npm run e2e -- --trace off --reporter=line`. Expected: todas en verde.
- [ ] **Step 3: Comprobación completa.**
  ```
  npx tsc -p tsconfig.app.json --noEmit && npm run lint && npm test -- --testTimeout=30000 && npm run build
  ```
  Expected: todo en verde y sin errores de lint.
- [ ] **Step 4: Commit**: `git commit -m "Bloques: prueba de las etiquetas en el móvil"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Publicar la web. No hay migración ni cambios en las funciones.
