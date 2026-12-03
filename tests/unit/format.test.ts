import { levelName, levelShort, groupCode, formatDate, LEVELS } from '../../src/lib/format';

test('niveles y códigos de grupo', () => {
  expect(LEVELS).toEqual(['basica', 'medio', 'superior']);
  expect(levelName('basica')).toBe('FP Básica');
  expect(levelName('superior')).toBe('Grado Superior');
  expect(levelShort('medio')).toBe('Medio');
  expect(groupCode('medio', 2)).toBe('Medio 2');
  expect(groupCode('basica', 1)).toBe('Básica 1');
});

test('fecha en formato español y hora de Madrid', () => {
  expect(formatDate('2026-09-15T08:00:00Z')).toBe('15/09/2026');
  expect(formatDate('2026-10-05T23:30:00Z')).toBe('06/10/2026'); // ya es día 6 en Madrid
});
