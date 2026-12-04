import { DEFAULT_AVATAR, PIECES, pieceLabel, unlockedPieces } from '../../../src/motivation/avatar';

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
  expect(new Set(PIECES.map((p) => p.part))).toEqual(new Set(['helmet', 'car', 'visor', 'sticker', 'accessory', 'trail']));
  expect(pieceLabel(by('h-negro'))).toBe('Nivel 6');
  expect(pieceLabel(by('s-llama'))).toBe('Trofeo «Racha de 5»');
  expect(pieceLabel(by('t-fuego'))).toBe('Premio de tu profesor/a');
  expect(by('t-fuego').name).toBe('Estela de fuego');
});

test('el coche amarillo pasa a naranja para no confundirse con el dorado (mismo identificador)', () => {
  const car = PIECES.find((p) => p.id === 'c-amarillo')!;
  expect(car).toMatchObject({ name: 'Coche naranja', value: '#F76707' });
  expect(PIECES.some((p) => p.part === 'car' && /amarillo/i.test(p.name))).toBe(false);
});
