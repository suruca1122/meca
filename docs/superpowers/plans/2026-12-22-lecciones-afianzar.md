# Lecciones: afianzar antes de avanzar — plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 8 ejercicios por lección, velocidad mínima por grupo (por defecto la del 5), respeto de lo superado,
enhorabuena al superar y consejos cuando una lección se resiste.

**Architecture:** La regla de «superar» vive en `src/practice/progress.ts` como `PassRule`; todas las vistas la reciben
en lugar del número de precisión. La velocidad es un ajuste del grupo (`group_settings.lesson_min_ppm`, `null` = la del
5 de la evaluación de cada práctica, `0` = sin mínimo). Los consejos son funciones puras en `src/practice/tips.ts`.

**Tech Stack:** React 19, TypeScript, Vitest, Supabase (migración + pgTAP), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-lecciones-afianzar-design.md`

## Global Constraints

- Lenguaje inclusivo: palabras neutras o colectivas; «/a» solo si no hay otra; nunca «@» ni «x».
- Los ejercicios existentes no cambian ni de texto ni de posición; los nuevos van al final.
- Textos: solo teclas enseñadas hasta la lección; 60–250 caracteres en 1–9, 150–1100 en 10–20.
- `LEGACY_CUTOFF` = fecha de publicación (ISO, UTC); se fija al publicar.
- Ejercicios originales: 4 en 1–9, 3 en 10–20.

## Review Focus

1. Estudiante con una lección superada antes del cambio: sigue superada y las siguientes siguen abiertas.
2. Cambio de evaluación (sube el 5): lo superado con el 5 anterior no se pierde.
3. Grupo sin evaluaciones con fechas: se usa la 1ª.
4. El profesorado ve el mismo estado de lección que el alumnado (panel del grupo, ficha, objetivos).
5. «Sin mínimo» vuelve al comportamiento de antes (solo precisión).

---

### Task 1: Regla de superar (`PassRule`) con velocidad y respeto de lo superado

**Files:** Modify `src/practice/progress.ts`; Create `src/practice/passRule.ts`; Test `tests/unit/progress.test.ts`, `tests/unit/passRule.test.ts`

**Interfaces:**
- Produces: `type PassRule = { minAccuracy: number; minPpm: (createdAt: string) => number }`;
  `lessonProgress(results, unlockedUpTo, rule: number | PassRule = PASS_ACCURACY)` (número = solo precisión, como antes);
  `exerciseVerdict(r: {accuracy, ppm, createdAt}, rule) => { passed: boolean; slow: boolean; inaccurate: boolean; minPpm: number }`;
  `LEGACY_CUTOFF`, `LEGACY_EXERCISES(lesson)`;
  `passRuleOf(settings: {minAccuracy, lessonMinPpm}, evaluations: (EvaluationDates & {config})[], level) => PassRule`;
  `ResultLike` gana `ppm` y `createdAt`.

- [ ] Tests (RED): lección superada antes del corte con sus ejercicios originales sigue superada aunque haya 8; práctica
  posterior al corte por debajo de la velocidad no supera; práctica anterior al corte supera sin velocidad; con
  `null` se usa `minPpm[4]` de la evaluación del día de la práctica; sin evaluaciones con fechas, la 1ª; `0` = sin mínimo.
- [ ] Implementar; tests GREEN; commit.

### Task 2: Ajuste del grupo y propagación a todas las vistas

**Files:** Create `supabase/migrations/20261222000001_lesson_min_ppm.sql`, `supabase/tests/database/16_lesson_min_ppm.test.sql`;
Modify `src/data/motivation.ts`, `src/teacher/GroupSettingsPage.tsx`, `src/student/context.ts`, `src/motivation/summary.ts`,
`src/motivation/goals.ts`, `src/student/{PracticePage,GamesPage,GamePage}.tsx`, `src/teacher/{GroupOverview,StudentPage,GoalsPage}.tsx`

**Interfaces:**
- Consumes: Task 1.
- Produces: `GroupSettings.lessonMinPpm: number | null` (default `null`); `StudentContext.passRule: PassRule`;
  `MotivationCtx` acepta `passRule?`; `goalProgress(..., rule: number | PassRule)`; `pilotLevel(..., rule)`.

- [ ] pgTAP (RED): columna `lesson_min_ppm int null check (lesson_min_ppm between 0 and 400)`; el docente del grupo la guarda.
- [ ] Tests unitarios (RED) de `GroupSettingsPage`: tres opciones «La del 5 de la evaluación (N PPM)», «Un número fijo»,
  «Sin mínimo»; guarda `null`, el número o `0`; rechaza fuera de 10–400 con «La velocidad mínima tiene que estar entre 10 y 400 PPM.».
- [ ] Implementar y pasar la regla a cada llamada; suite unitaria verde; commit.

### Task 3: 8 ejercicios por lección

**Files:** Modify `src/practice/lessons.ts`, `tests/unit/lessons.test.ts`

- [ ] Test (RED): cada lección tiene exactamente 8 ejercicios; los 4 (1–9) o 3 (10–20) primeros conservan su título y texto
  (huella fija en el test).
- [ ] Escribir los 91 textos; tests de teclas, longitud y formato verdes; commit.

### Task 4: Requisitos visibles, motivo del fallo y consejos

**Files:** Create `src/practice/tips.ts`, `src/student/LessonTips.tsx`; Modify `src/practice/ResultPanel.tsx`,
`src/student/PracticePage.tsx`, `src/student/LessonMap.tsx`; Test `tests/unit/tips.test.ts`, `tests/unit/PracticePage*.test.tsx`, `tests/unit/LessonMap.test.tsx`

**Interfaces:**
- Produces: `RESIST_ATTEMPTS = 5`; `resists(results, lesson, rule) => boolean` (≥5 intentos en la lección sin superarla);
  `failTip(verdict) => string`; `lessonTips(lesson: number) => string[]`; `lessonWeakKeys(results, lesson) => string[]`.

- [ ] Tests (RED): antes de empezar se lee «Para superarlo: 90 % de precisión y 80 PPM»; al fallar por velocidad,
  «No llegas a la velocidad mínima: has hecho 62 PPM y hacen falta 80.» y un consejo; por precisión, el mensaje de siempre;
  con 5 intentos sin superar, recuadro «Consejos para esta lección» con los consejos de la lección y el enlace
  «Practicar mis teclas difíciles» cuando hay teclas falladas; el recuadro también en el mapa de lecciones.
- [ ] Implementar; GREEN; commit.

### Task 5: Enhorabuena

**Files:** Create `src/student/LessonCongrats.tsx`; Modify `src/student/PracticePage.tsx`; Test `tests/unit/LessonCongrats.test.tsx`

- [ ] Test (RED): al superar la lección N, encabezado «¡Enhorabuena!», «Has superado la lección N: <título>.», mejor PPM y
  precisión de la lección, «En la siguiente lección: <título> — <descripción>», botón «Empezar la lección N+1»; en la 20,
  «Has terminado todas las lecciones.».
- [ ] Implementar; GREEN; commit.

### Task 6: Guía, e2e y suite completa

**Files:** Modify `docs/instalacion.md`, el e2e de prácticas que supere lecciones si lo hay.

- [ ] Sección «Velocidad mínima y ejercicios de lección» en la guía.
- [ ] `npm test && npx tsc -b && npm run lint && npx supabase test db && npm run test:integration && npm run e2e` verde; commit.
