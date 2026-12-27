# Etiquetas de RA y CE y buscador por currículo: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** en la página de Bloques:
- cada ejercicio lleva al lado los RA y CE del módulo del grupo, por ejemplo «OAGT-RA1: c, d»;
- un buscador por RA y CE enseña los ejercicios asociados y el texto oficial del BOE.

**Architecture:**
- **Datos:** dos módulos nuevos en `supabase/functions/_shared/finan/`:
  - `curriculum.ts`: la tabla del diseño, la etiqueta y las búsquedas;
  - `curriculumTexts.ts`: los textos literales del BOE.
- **Pantalla:** en `src/finan/`:
  - `SettingsEditor` recibe el módulo, pinta las etiquetas como botones y filtra los ejercicios;
  - `CurriculumSearch.tsx` es el buscador.
- **Páginas:** la de Bloques pasa el módulo del grupo, y la del administrador, el módulo elegido arriba.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-finan-rey-ra-etiquetas-design.md`.

## Global Constraints

- **Tabla:** la del diseño, sin cambios.
- **Etiqueta:** `<MÓDULO>-RA<n>: <ce>, <ce>`. Con varios RA, el módulo va una vez y los RA se separan con « · », por ejemplo «OAGT-RA3: f · RA4: b». Los módulos se escriben OAGT, PIAC y GF. Si el tema no tiene RA en ese módulo, no se pinta nada.
- **Textos del BOE:** literales, sin resumir, con todos los CE de cada RA guardado:
  - OAGT (RD 1631/2009, BOE-A-2009-19148, módulo 0448): RA1 (a–i), RA2 (a–j), RA3 (a–g), RA4 (a–i);
  - PIAC (RD 1584/2011, BOE-A-2011-19533, módulo 0650): RA5 (a–f), RA7 (a–j);
  - GF (mismo RD, módulo 0653): RA3 (a–i), RA6 (a–h).
- **Recuentos:** cuentan los ejercicios del catálogo, estén abiertos o no.
- **Textos de la pantalla:**
  - «Buscar por currículo», «RA», «CE», «Todos los RA», «Todos»;
  - «sin ejercicios», «1 ejercicio», «N ejercicios»;
  - «Abrir estos», «Cerrar estos», «Quitar filtro».
- **Alumnado:** no ve nada de esto.
- **Lo que ya existe no cambia:** sin módulo, `SettingsEditor` queda igual que hoy; el filtro no se guarda.
- **Commits:** terminan con:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_016MZgttDYGKLTrUKqcbV89k
  ```
- **Rama:** `ra-etiquetas`. No se fusiona ni se publica sin permiso de la responsable.

## Review Focus

1. **Ejercicio nuevo sin tema:** si se añade un ejercicio al catálogo sin tema, una prueba falla. Prueba en la Task 1.
2. **Prefijos que se pisan:** la caja y la conciliación no caen en «Liquidación de cuentas», y las remesas no caen en «Capitalización». Prueba en la Task 1.
3. **Botones de bloque con filtro:** «Abrir todo el bloque» abriría ejercicios escondidos; con filtro no se ven, y «Abrir estos» solo abre los visibles. Prueba en la Task 4.
4. **Cambio de RA con un CE elegido:** al cambiar de RA, el CE vuelve a «Todos» y nunca queda una letra que el nuevo RA no tiene. Prueba en la Task 4.
5. **Móvil:** con el RA2 de OAGT (10 CE) desplegado y la etiqueta más larga, la página no pasa de 360 px. Prueba en la Task 5.

---

### Task 1: La tabla, la etiqueta y las búsquedas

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
  - `refsOf(exerciseId: string, module: CurriculumModule): [number, string[]][]`, que da `[]` si no hay.
  - `curriculumLabel(exerciseId: string, module: CurriculumModule): string | null`
  - `matches(exerciseId: string, module: CurriculumModule, ra: number, ce: string | null): boolean`; con `ce` a `null`, cualquier CE de ese RA.
  - `rasOf(module: CurriculumModule): number[]`: los RA con algún ejercicio del catálogo, de menor a mayor.
  - `ceCounts(module: CurriculumModule, ra: number): Map<string, number>`: los ejercicios del catálogo por CE; solo letras con 1 o más.

- [ ] **Step 1: Write the failing tests.**
  - **Temas:**
    - todos los ids de `CATALOG_IDS` tienen tema;
    - `topicOf` da 'caja' para 'cuentas.caja.libro', 'conciliacion' para 'cuentas.conciliacion', 'cuentas' para 'cuentas.fila' y 'remesas' para 'remesas.dias'.
  - **`curriculumLabel`:**
    - ('cuentas.caja.libro', 'oagt') → 'OAGT-RA1: c, d';
    - ('remesas.remesa', 'oagt') → 'OAGT-RA3: f · RA4: b';
    - ('presupuesto.cobros', 'piac') → 'PIAC-RA5: a · RA7: e';
    - ('prestamos.cuadro', 'oagt') → 'OAGT-RA2: h · RA3: e · RA4: c, d, e, f, g, h';
    - ('capitalizacion.simple', 'gf') → 'GF-RA3: b';
    - ('rentas.final', 'oagt'), ('cuentas.fila', 'piac'), ('cuentas.caja', 'gf') y un id desconocido → `null`.
  - **La tabla entera:** las 24 casillas del diseño (8 temas × 3 módulos), escritas en la prueba como texto, coinciden con la etiqueta de un ejercicio de cada tema.
  - **`rasOf`:** 'oagt' → [1, 2, 3, 4]; 'piac' → [5, 7]; 'gf' → [3, 6].
  - **`ceCounts('oagt', 1)`:**
    - las letras son b, c, d, e y f;
    - c y d dan 4 (los ejercicios de caja), e da 4 (conciliación) y b da tantos como ejercicios de presupuesto.
  - **`matches`:**
    - ('cuentas.caja', 'oagt', 1, null) y ('cuentas.caja', 'oagt', 1, 'd') son `true`;
    - ('cuentas.caja', 'oagt', 1, 'e') y ('cuentas.caja', 'piac', 1, null) son `false`.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/curriculum.test.ts`. Expected: FAIL, porque el módulo no existe.
- [ ] **Step 3: Implement** `curriculum.ts`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Tabla de RA y CE de cada tema por módulo"`

### Task 2: Los textos oficiales

**Files:**
- Create: `supabase/functions/_shared/finan/curriculumTexts.ts`
- Test: `tests/unit/finan/curriculumTexts.test.ts`

**Interfaces:**
- Consumes: `CurriculumModule` y `rasOf` de la Task 1.
- Produces: `CURRICULUM_TEXTS: Record<CurriculumModule, Record<number, { text: string; ce: Record<string, string> }>>`, con los RA de Global Constraints.

**Cómo:**
- Copia cada texto literal del apartado «Resultados de aprendizaje y criterios de evaluación» del módulo, en el BOE consolidado (`https://www.boe.es/buscar/act.php?id=<id>`).
- Quita el número del RA («1. ») y la letra del CE («a) »).
- Conserva la puntuación, las mayúsculas y el punto final.
- Encabeza el archivo con las fuentes.

- [ ] **Step 1: Write the failing tests.**
  - Las claves de `CURRICULUM_TEXTS[m]` son las de `rasOf(m)`, para los tres módulos.
  - **Letras de los CE:**
    - OAGT 1: a–i; OAGT 2: a–j; OAGT 3: a–g; OAGT 4: a–i;
    - PIAC 5: a–f; PIAC 7: a–j;
    - GF 3: a–i; GF 6: a–h.
  - **Textos literales:**
    - `CURRICULUM_TEXTS.oagt[1].text` es 'Aplica métodos de control de tesorería describiendo las fases del mismo.';
    - `CURRICULUM_TEXTS.oagt[1].ce.d` es 'Se han ejecutado las operaciones del proceso de arqueo y cuadre de la caja y detectado las desviaciones.';
    - `CURRICULUM_TEXTS.piac[7].ce.c` es 'Se han ejecutado las operaciones del proceso de arqueo y cuadre de la caja y se han detectado las desviaciones.';
    - `CURRICULUM_TEXTS.gf[6].text` es 'Integra los presupuestos parciales de las áreas funcionales y/o territoriales de la empresa/organización, verificando la información que contienen.'
  - **Formato:**
    - todo CE que sale en `CURRICULUM` tiene texto;
    - ningún texto empieza por un número ni por «a)»;
    - todos terminan en punto.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/finan/curriculumTexts.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Textos oficiales de los RA y CE con ejercicios"`

### Task 3: Las etiquetas en la página de Bloques

**Files:**
- Modify:
  - `src/finan/SettingsEditor.tsx`: la prop `module?: CurriculumModule`;
  - `src/teacher/BlocksPage.tsx`: pasa `module={data.group.module}`;
  - `src/admin/ModuleDefaultsPage.tsx`: pasa `module={module}`;
  - `src/index.css`: `.ra-tag` pequeña, en gris y con aspecto de enlace.
- Test:
  - `tests/unit/SettingsEditor.test.tsx`
  - `tests/unit/BlocksPage.test.tsx`
  - `tests/unit/ModuleDefaultsPage.test.tsx`

**Interfaces:**
- Consumes: `curriculumLabel` y `refsOf` de la Task 1.
- Produces:
  - la etiqueta es un `<button type="button" className="ra-tag">`, después del título del ejercicio y fuera de la `label`, para no cambiar el nombre accesible de la casilla;
  - su nombre accesible es «Ver <etiqueta> en el buscador»;
  - en `SettingsEditor`, el estado del filtro, `{ ra: number | null; ce: string | null }`, que la Task 4 muestra; pulsar una etiqueta pone `ra` (el primero) y `ce` a `null`.

- [ ] **Step 1: Write the failing tests.**
  - **`SettingsEditor` con `module="oagt"`:**
    - la fila de «Caja: el libro de caja» tiene el botón 'OAGT-RA1: c, d';
    - ninguna fila de rentas tiene `.ra-tag`;
    - `getByRole('checkbox', { name: /Cobros de ventas/ })` sigue encontrando la casilla.
  - Con `module="piac"`, ningún texto empieza por «OAGT-».
  - Sin `module`, no hay ninguna `.ra-tag`.
  - `BlocksPage`, con un grupo de OAGT, muestra 'OAGT-RA1: c, d'.
  - `ModuleDefaultsPage`, al elegir PIAC, muestra 'PIAC-RA7: c'.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/SettingsEditor.test.tsx tests/unit/BlocksPage.test.tsx tests/unit/ModuleDefaultsPage.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Bloques: etiqueta de RA y CE en cada ejercicio"`

### Task 4: El buscador por currículo

**Files:**
- Create: `src/finan/CurriculumSearch.tsx`
- Modify: `src/finan/SettingsEditor.tsx` y `src/index.css`
- Test: `tests/unit/CurriculumSearch.test.tsx`

**Interfaces:**
- Consumes:
  - `rasOf`, `ceCounts` y `matches` de la Task 1;
  - `CURRICULUM_TEXTS` de la Task 2;
  - el estado del filtro de la Task 3.
- Produces:
  - `CurriculumSearch({ module, filter, onFilter, visibleCount, onOpenVisible, onCloseVisible }): JSX.Element`;
  - una `section` con `aria-label="Buscar por currículo"`, que solo sale si `SettingsEditor` tiene módulo.

**Comportamiento:** el del diseño. En concreto:
- **Desplegables:** «RA» (Todos los RA, RA<n>…) y «CE» (Todos y las letras de `ceCounts`). El de CE está desactivado mientras no haya RA. Al cambiar de RA, el CE vuelve a «Todos».
- **Con RA:**
  - el texto oficial del RA, «RA<n>. <texto>»;
  - una lista con todos sus CE, «<letra>) <texto>», cada uno con «sin ejercicios», «1 ejercicio» o «N ejercicios»;
  - los CE con ejercicios son botones que eligen ese CE;
  - con un CE elegido, la lista solo tiene ese CE.
- **Debajo:** «N ejercicios», «Abrir estos», «Cerrar estos» y «Quitar filtro».
- **En `SettingsEditor`, con filtro:**
  - las filas que no cumplen `matches` se esconden, y los niveles y bloques que se quedan vacíos también;
  - los ajustes de cada bloque se siguen viendo;
  - no se ven «Abrir todo el bloque» ni «Cerrar todo».
- **Al pulsar una etiqueta:** el buscador se desplaza a la vista (`scrollIntoView`; en las pruebas, simulado).

- [ ] **Step 1: Write the failing tests.** Con `SettingsEditor`, `module="oagt"` y `DEFAULT_SETTINGS`:
  - **Elegir el RA1:**
    - sale el texto 'RA1. Aplica métodos de control de tesorería describiendo las fases del mismo.';
    - el CE a) sale con «sin ejercicios»;
    - el CE c) sale con «4 ejercicios»;
    - se ve la casilla «Caja: el libro de caja» y no se ve ninguna de préstamos;
    - no hay ningún botón «Abrir todo el bloque».
  - **Elegir el CE e:** solo se ven las cuatro casillas de la conciliación, y la lista de CE solo tiene el e).
  - **Pulsar el CE c) de la lista:** el desplegable de CE pasa a «c».
  - **Cambiar de RA con un CE elegido:** con el RA1 y el CE d, al elegir el RA3 el CE es «Todos» y sus opciones son las de `ceCounts('oagt', 3)`.
  - **Abrir y cerrar:** con el RA1 y el CE c, «Abrir estos» llama a `onChange` con `open` igual a los cuatro ids de la caja, en el orden del catálogo, más los que ya estaban; «Cerrar estos» los quita.
  - **Quitar filtro:** vuelve a «Todos los RA», se ven todos los bloques y vuelven los botones de bloque.
  - **Pulsar una etiqueta:** «Ver OAGT-RA1: c, d en el buscador» pone el RA1 en el desplegable.
  - Con `module="piac"`, el desplegable de RA solo trae RA5 y RA7.
- [ ] **Step 2: Run**: `npx vitest run tests/unit/CurriculumSearch.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** el comando del Step 2 y además `npx vitest run tests/unit/SettingsEditor.test.tsx`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Bloques: buscador por RA y CE con los textos oficiales"`

### Task 5: Móvil y comprobación final

**Files:**
- Create: `tests/e2e/curriculo.spec.ts`, como `tests/e2e/caja.spec.ts`.

- [ ] **Step 1: Write the e2e test.** Una profesora con un grupo nuevo de OAGT, a 360 px, en la página de Bloques:
  1. ve «OAGT-RA2: h · RA3: e · RA4: c, d, e, f, g, h» junto a un ejercicio de préstamos;
  2. elige el RA2 y ve la lista de sus 10 CE, con el texto oficial;
  3. la página no pasa de 360 px;
  4. elige el RA1 y el CE d y pulsa «Abrir estos»;
  5. guarda: la página dice «Guardado.» y, al recargar, las cuatro casillas de la caja están marcadas.
- [ ] **Step 2: Run**: `npm run e2e -- --trace off --reporter=line`. Expected: todas en verde.
- [ ] **Step 3: Comprobación completa.**
  ```
  npx tsc -p tsconfig.app.json --noEmit && npm run lint && npm test -- --testTimeout=30000 && npm run build
  ```
  Expected: todo en verde y sin errores de lint.
- [ ] **Step 4: Commit**: `git commit -m "Bloques: prueba del buscador en el móvil"`

## Después del plan (necesita permiso de la responsable)

- Fusionar en main.
- Publicar la web. No hay migración ni cambios en las funciones.
