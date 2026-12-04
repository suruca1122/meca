# Avatar por fases — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** El avatar evoluciona por nivel (peatón → utilitario → F1), con colores acumulativos, mejoras, pegatinas de
texto, galería, «siguiente mejora» y presentación al cambiar de fase.

**Architecture:** Todo en el cliente: la fase sale de `level` (no se guarda). `src/motivation/avatar.ts` es el catálogo
y la lógica pura; `src/student/AvatarView.tsx` dibuja. `avatars.config` (JSON) admite la parte nueva `upgrade` sin
migración.

**Tech Stack:** React 19, TS, Vitest + Testing Library, SVG.

**Spec:** `docs/superpowers/specs/2026-12-04-avatar-fases-design.md`

## Global Constraints

- Fases: peatón niveles 1–4, utilitario 5–11, fórmula uno ≥ 12.
- Un color por nivel 1–20 (lista del spec, en ese orden); 20 = dorado. Ids existentes conservados (`c-azul` 1,
  `c-verde` 2, `c-amarillo` naranja 3, `c-rojo` 4, `c-negro` 7, `c-plata` 9, `c-turquesa` 10, `c-dorado` 20).
- Mejoras y pegatinas de texto con los niveles/trofeos exactos del spec. Nada con el nombre del centro.
- Orden en el editor: abiertas primero; cerradas de más fácil a más difícil (nivel ascendente, luego trofeos, luego premio).
- Textos en español.

## Review Focus

1. Avatar guardado con un color/pieza que ahora se abre a un nivel mayor → vuelve al de por defecto, sin romper.
2. `config` antiguo sin `upgrade` → se resuelve con «Sin mejora».
3. Mejora de otra fase (p. ej. halo siendo utilitario) → se guarda pero no se dibuja.
4. Nivel ≥ 20 → «Siguiente mejora» dice que lo tiene todo, sin NaN.
5. Subir dos fases de golpe (premio grande de XP) → una sola presentación, la de la fase final.

---

### Task 1: Catálogo, fases, orden y siguiente mejora (lógica pura)

**Files:** Modify `src/data/motivation.ts` (AvatarConfig + `upgrade`), `src/motivation/avatar.ts`; Test
`tests/unit/motivation/avatar.test.ts`.

**Interfaces — Produces:**
- `type Phase = 'walker' | 'car' | 'f1'`; `phaseOf(level: number): Phase`; `PHASES: { id: Phase; name: string; from: number }[]`
  (`Peatón` 1, `Utilitario` 5, `Fórmula uno` 12).
- `Piece` gana `phase?: Phase` (solo mejoras). Parte nueva `upgrade` («Mejoras»); `PART_LABELS.helmet = 'Casco / gorra'`,
  `PART_LABELS.car = 'Color'`.
- `sortPieces(pieces: Piece[], unlocked: Set<string>): Piece[]`.
- `nextUnlock(level: number, xpToNext: number): { text: string } | null` — próxima fase si queda alguna antes que una
  pieza, si no la próxima pieza por nivel: «Siguiente: utilitario en el nivel 5» / «Siguiente: color rosa en el nivel 8».

- [ ] Tests: `phaseOf(4)==='walker'`, `phaseOf(5)==='car'`, `phaseOf(12)==='f1'`; 20 colores `part==='car'`, uno por nivel
  1..20, el del 20 es `c-dorado`; `c-amarillo` sigue naranja a nivel 3; pegatinas `Crack`(L3) `Pro`(L7) `Líder`(T p150)
  `Imparable`(T s20) `Campeón`(T l20) `Leyenda`(L20); mejoras con su fase; `sortPieces` deja visera de espejo (abierta
  por trofeo) antes que la oscura cerrada; `resolveAvatar` de un config sin `upgrade` da `u-ninguna`; `nextUnlock(4, …)`
  habla del utilitario; `nextUnlock(20, …)` es `null`.
- [ ] Implementar; verde; commit.

### Task 2: Dibujo por fases

**Files:** Modify `src/student/AvatarView.tsx`; consumers `PilotCard`, `RaceCard`, `AvatarPage`, `StudentPage`;
Test `tests/unit/AvatarView.test.tsx` (nuevo).

**Interfaces — Produces:** `AvatarView({ config, size, helmetOnly, level = 1 })`; `VehicleShape({ config, level, x, y })`
(sustituye a `CarShape`; el fantasma pasa `level={5}`); `avatarLabel(cfg, level)` empieza por el nombre de la fase.

- [ ] Tests: con `level=1` el `aria-label` empieza «Avatar: peatón»; `level=5` «Avatar: utilitario»; `level=12`
  «Avatar: fórmula uno»; con `upgrade:'u-halo'` y `level=6` no hay elemento `.upgrade-halo`, con `level=15` sí.
- [ ] Implementar: peatón (persona con camiseta del color y gorra del color de casco), utilitario (carrocería alta,
  dos puertas), F1 (bajo, alerón, ruedas grandes); mejoras como capas con clase `upgrade-<valor>`. Pasar `level` desde
  `m.level.level` en todos los consumidores. Verde; commit.

### Task 3: Página Avatar (galería) y «siguiente mejora»

**Files:** Modify `src/student/AvatarPage.tsx`, `src/student/PilotCard.tsx`; Tests `AvatarPage.test.tsx`, `StudentHome.test.tsx`.

- [ ] Tests: la página muestra la lista «Fases» con Peatón (actual), «Utilitario · Nivel 5», «Fórmula uno · Nivel 12»;
  piezas ordenadas con `sortPieces`; la mejora de otra fase dice «Para el utilitario» o «Para el fórmula uno»; la
  tarjeta del piloto muestra «Siguiente: utilitario en el nivel 5».
- [ ] Implementar; verde; commit.

### Task 4: Presentación al cambiar de fase

**Files:** Modify `src/motivation/celebrate.ts`, `src/ui/Celebration.tsx`, `PracticePage.tsx`, `GameShell.tsx`;
Test `tests/unit/motivation/celebrate.test.ts`, `Celebration` test.

**Interfaces:** `Achievement.kind` añade `'phase'`; texto «¡Ya tienes coche!» (car) / «¡Ya tienes un fórmula uno!» (f1);
va primero. `Celebration` acepta `avatar?: AvatarConfig | null` y, si hay logro de fase, dibuja el vehículo nuevo grande.

- [ ] Tests: nivel 4→5 da logro `phase` «¡Ya tienes coche!» el primero; 4→12 da solo «¡Ya tienes un fórmula uno!»;
  5→6 no da `phase`; `Celebration` con logro de fase muestra un `img` «Avatar: utilitario».
- [ ] Implementar; verde; commit.

### Task 5: Guía, suite completa, publicar

- [ ] `docs/instalacion.md` (apartado motivación: fases y piezas). Unit, build, lint, e2e. Commit, push, desplegar,
  verificar, pasar a main.
