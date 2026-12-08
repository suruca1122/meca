import { DEFAULT_AVATAR, PIECES, nextUnlock, phaseOf, pieceLabel, resolveAvatar, sortPieces, unlockedPieces } from '../../../src/motivation/avatar';
import type { AvatarConfig } from '../../../src/data/motivation';

const by = (id: string) => PIECES.find((p) => p.id === id)!;

test('el avatar por defecto solo usa piezas libres', () => {
  const free = unlockedPieces(1, new Set(), []);
  for (const id of Object.values(DEFAULT_AVATAR)) expect(free.has(id)).toBe(true);
  expect([...free].every((id) => { const u = by(id).unlock; return 'level' in u && u.level === 1; })).toBe(true);
});

test('los colores se abren con el nivel', () => {
  const l5 = unlockedPieces(5, new Set(), []);
  expect(l5.has('h-morado')).toBe(true);
  expect(l5.has('h-negro')).toBe(false);
});

test('piezas por trofeo y por premio de objetivo', () => {
  expect(unlockedPieces(1, new Set(['p150']), []).has('v-espejo')).toBe(true);
  expect(unlockedPieces(20, new Set(), []).has('t-fuego')).toBe(false);
  expect(unlockedPieces(1, new Set(), ['t-fuego']).has('t-fuego')).toBe(true);
});

test('catálogo: ids únicos, todas las partes y etiquetas de desbloqueo', () => {
  expect(new Set(PIECES.map((p) => p.id)).size).toBe(PIECES.length);
  expect(new Set(PIECES.map((p) => p.part))).toEqual(new Set(['body', 'skin', 'helmet', 'car', 'visor', 'sticker', 'accessory', 'trail', 'upgrade']));
  expect(pieceLabel(by('h-negro'))).toBe('Nivel 6');
  expect(pieceLabel(by('s-llama'))).toBe('Trofeo «Racha de 5»');
  expect(pieceLabel(by('t-fuego'))).toBe('Premio de tu profesor/a');
  expect(by('t-fuego').name).toBe('Estela de fuego');
});

test('el coche amarillo pasa a naranja para no confundirse con el dorado (mismo identificador)', () => {
  const car = PIECES.find((p) => p.id === 'c-amarillo')!;
  expect(car).toMatchObject({ name: 'Color naranja', value: '#F76707', unlock: { level: 3 } });
  expect(PIECES.some((p) => p.part === 'car' && /amarillo/i.test(p.name))).toBe(false);
});

test('fases por nivel: peatón, utilitario y fórmula uno', () => {
  expect([1, 4, 5, 11, 12, 30].map(phaseOf)).toEqual(['walker', 'walker', 'car', 'car', 'f1', 'f1']);
});

test('un color por nivel del 1 al 20; el dorado en el 20', () => {
  const colors = PIECES.filter((p) => p.part === 'car');
  expect(colors).toHaveLength(20);
  expect(colors.map((p) => ('level' in p.unlock ? p.unlock.level : 0))).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  expect(colors[19].id).toBe('c-dorado');
  expect(colors[0].id).toBe('c-azul');
  // Acumulativos: a nivel 8 tiene los 8 primeros.
  expect(colors.filter((p) => unlockedPieces(8, new Set(), []).has(p.id))).toHaveLength(8);
});

test('pegatinas de texto sin el nombre del centro', () => {
  const t = (name: string) => PIECES.find((p) => p.part === 'sticker' && p.name === `Pegatina «${name}»`)!;
  expect(t('Crack').unlock).toEqual({ level: 3 });
  expect(t('Pro').unlock).toEqual({ level: 7 });
  expect(t('Líder').unlock).toEqual({ trophy: 'p150' });
  expect(t('Imparable').unlock).toEqual({ trophy: 's20' });
  expect(t('Victoria').unlock).toEqual({ trophy: 'l20' });
  expect(t('Leyenda').unlock).toEqual({ level: 20 });
  expect(PIECES.some((p) => /rey don garc|ies/i.test(p.name + p.value))).toBe(false);
});

test('mejoras de cada fase', () => {
  const u = (id: string) => by(id);
  expect(u('u-llantas')).toMatchObject({ phase: 'car', unlock: { level: 6 } });
  expect(u('u-faros')).toMatchObject({ phase: 'car', unlock: { level: 8 } });
  expect(u('u-escape')).toMatchObject({ phase: 'car', unlock: { level: 10 } });
  expect(u('u-dorsal')).toMatchObject({ phase: 'car', unlock: { trophy: 's10' } });
  expect(u('u-aleron')).toMatchObject({ phase: 'f1', unlock: { level: 13 } });
  expect(u('u-halo')).toMatchObject({ phase: 'f1', unlock: { level: 15 } });
  expect(u('u-lluvia')).toMatchObject({ phase: 'f1', unlock: { trophy: 'net150' } });
});

test('orden: primero las abiertas y luego las cerradas de más fácil a más difícil', () => {
  const visors = PIECES.filter((p) => p.part === 'visor');
  const open = unlockedPieces(1, new Set(['p150']), []);
  expect(sortPieces(visors, open).map((p) => p.id)).toEqual(['v-clara', 'v-espejo', 'v-oscura']);
  const stickers = sortPieces(PIECES.filter((p) => p.part === 'sticker'), unlockedPieces(1, new Set(), []));
  const firstLocked = stickers.findIndex((p) => !unlockedPieces(1, new Set(), []).has(p.id));
  const levels = stickers.slice(firstLocked).filter((p) => 'level' in p.unlock).map((p) => ('level' in p.unlock ? p.unlock.level : 0));
  expect(levels).toEqual([...levels].sort((a, b) => a - b));
  expect('goal' in stickers[stickers.length - 1].unlock).toBe(true);
});

test('un avatar guardado antes, sin mejora, sigue valiendo', () => {
  const old = { helmet: 'h-rojo', car: 'c-rojo', visor: 'v-clara', sticker: 's-ninguna', accessory: 'a-ninguno', trail: 't-ninguna' } as AvatarConfig;
  expect(resolveAvatar(old).upgrade).toBe('u-ninguna');
  // El rojo ahora es de nivel 4: a nivel 1 vuelve al azul.
  expect(resolveAvatar(old, unlockedPieces(1, new Set(), [])).car).toBe('c-azul');
});

test('siguiente mejora', () => {
  expect(nextUnlock(4)).toEqual({ text: 'Siguiente: utilitario en el nivel 5', level: 5 });
  expect(nextUnlock(5)).toEqual({ text: 'Siguiente: color morado en el nivel 6', level: 6 });
  expect(nextUnlock(11)).toEqual({ text: 'Siguiente: fórmula uno en el nivel 12', level: 12 });
  expect(nextUnlock(20)).toBeNull();
});

test('chica o chico y color de piel: libres desde el nivel 1, sin elegir sexo por defecto', () => {
  const free = unlockedPieces(1, new Set(), []);
  const body = PIECES.filter((p) => p.part === 'body');
  const skin = PIECES.filter((p) => p.part === 'skin');
  expect(body.map((p) => p.name)).toEqual(['Sin indicar', 'Chica', 'Chico']);
  expect(skin.map((p) => p.name)).toEqual(['Piel muy clara', 'Piel clara', 'Piel media', 'Piel morena', 'Piel oscura']);
  for (const p of [...body, ...skin]) expect(free.has(p.id)).toBe(true);
  expect(DEFAULT_AVATAR.body).toBe('b-neutro');
});

test('un avatar guardado antes de existir sexo y piel recibe los valores por defecto', () => {
  const old = { helmet: 'h-rojo', car: 'c-azul', visor: 'v-clara', sticker: 's-ninguna', accessory: 'a-ninguno', trail: 't-ninguna', upgrade: 'u-ninguna' } as unknown as AvatarConfig;
  expect(resolveAvatar(old)).toMatchObject({ helmet: 'h-rojo', body: 'b-neutro', skin: DEFAULT_AVATAR.skin });
  expect(resolveAvatar({ ...old, body: 'b-chica', skin: 'k-oscura' })).toMatchObject({ body: 'b-chica', skin: 'k-oscura' });
});
