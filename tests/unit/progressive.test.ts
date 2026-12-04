import { crossWarnings, DEFAULT_MIN_PPM, defaultConfig, progressionWarnings, type Level } from '@shared/grade';

test('la tabla por defecto de cada nivel y evaluación no da avisos', () => {
  for (const level of Object.keys(DEFAULT_MIN_PPM) as Level[]) {
    for (const ord of [1, 2, 3]) expect(progressionWarnings(defaultConfig(level, ord))).toEqual([]);
  }
});

test('avisa si una nota pide menos PPM que la anterior', () => {
  const cfg = defaultConfig('medio', 2);
  cfg.minPpm[5] = 100;
  expect(progressionWarnings(cfg)).toContain('La nota 6 pide las mismas PPM o menos que la nota 5');
});

test('avisa si una nota perdona más errores', () => {
  const cfg = defaultConfig('medio', 2);
  cfg.allowedErrors[3] = 20;
  expect(progressionWarnings(cfg)).toContain('La nota 4 perdona más errores que la nota 3');
});

test('crossWarnings avisa si la 2ª evaluación pide menos que la 1ª', () => {
  const first = defaultConfig('medio', 1);
  const second = defaultConfig('medio', 2);
  second.minPpm[0] = 30;
  expect(crossWarnings([{ label: '1ª evaluación', cfg: first }, { label: '2ª evaluación', cfg: second }]))
    .toEqual(['2ª evaluación pide menos o igual que 1ª evaluación en la nota 1']);
  expect(crossWarnings([{ label: '1ª', cfg: defaultConfig('medio', 1) }, { label: '2ª', cfg: defaultConfig('medio', 2) }])).toEqual([]);
});
