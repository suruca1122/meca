import { achievementsOf, type MotivationSnapshot } from '../../../src/motivation/celebrate';

const snap = (over: Partial<MotivationSnapshot> = {}): MotivationSnapshot =>
  ({ trophies: new Set(), level: 1, bestPpm: 100, goalsDone: new Map(), ...over });

test('récord, trofeo, nivel y objetivo a la vez: todo en una lista', () => {
  const a = achievementsOf(
    snap({ trophies: new Set(['n1']), level: 7, bestPpm: 130 }),
    snap({ trophies: new Set(['n1', 's5']), level: 8, bestPpm: 141.6, goalsDone: new Map([['g', 'Practicar 2 horas esta semana']]) }),
  );
  expect(a.map((x) => x.text)).toEqual([
    '¡Trofeo nuevo: Racha de 5!', '¡Subes a nivel 8!', '¡Nuevo récord personal: 142 PPM!', '¡Objetivo cumplido: Practicar 2 horas esta semana!',
  ]);
});

test('la primera práctica no es un récord, y sin cambios no hay nada que celebrar', () => {
  expect(achievementsOf(snap({ bestPpm: null }), snap({ bestPpm: 90 })).map((x) => x.kind)).toEqual([]);
  expect(achievementsOf(snap(), snap())).toEqual([]);
});

test('un objetivo ya cumplido antes no se vuelve a celebrar', () => {
  const done = new Map([['g', 'Objetivo']]);
  expect(achievementsOf(snap({ goalsDone: done }), snap({ goalsDone: done }))).toEqual([]);
});

test('cambio de fase: presentación especial, la primera de la lista', () => {
  const a = achievementsOf(snap({ level: 4 }), snap({ level: 5 }));
  expect(a[0]).toEqual({ kind: 'phase', text: '¡Ya tienes coche!', level: 5 });
  expect(a.map((x) => x.kind)).toEqual(['phase', 'level']);
  expect(achievementsOf(snap({ level: 4 }), snap({ level: 12 })).filter((x) => x.kind === 'phase').map((x) => x.text)).toEqual(['¡Ya tienes un fórmula uno!']);
  expect(achievementsOf(snap({ level: 5 }), snap({ level: 6 })).some((x) => x.kind === 'phase')).toBe(false);
});
