import { officeGame, type OfficeState } from '../../../src/games/office';

const g = officeGame(['Pedido de 30 sillas', 'Factura 245 de mayo', 'Pago de 75 euros']);
const typeAll = (s: OfficeState, t: string) => [...t].reduce((x, c) => g.key(x, c), s);

test('empieza con un documento en la bandeja y llegan más', () => {
  const s = g.start(1);
  expect(s.tray).toHaveLength(1);
  expect(g.tick(s, 6100).tray).toHaveLength(2);
});

test('escribir el primer documento lo saca y suma su longitud', () => {
  const s0 = g.start(1);
  const doc = s0.tray[0];
  const s = typeAll(s0, doc);
  expect(s.tray).toHaveLength(0);
  expect(g.score(s)).toBe(doc.length);
  expect(s.pos).toBe(0);
});

test('un error cuenta y no avanza', () => {
  const s0 = g.start(1);
  const s = g.key(s0, '#');
  expect(s.pos).toBe(0);
  expect(s.errors).toBe(1);
  expect(g.accuracy(s)).toBe(0);
});

test('con 5 documentos en la bandeja se acaba', () => {
  let s = g.start(1);
  for (let i = 0; i < 4; i++) s = g.tick(s, 6100);
  expect(s.tray).toHaveLength(5);
  expect(g.over(s)).toBe(true);
});
