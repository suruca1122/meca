import { measureExam, validateLog, type KeyLog } from '@shared/exam';

const log: KeyLog = [['a', 0], ['s', 1000], ['x', 2000], ['f', 3000]];

test('mide pulsaciones, errores y PPM', () => {
  const m = measureExam('asdf', log, { allowBackspace: false, limitMs: 60000 });
  expect(m).toMatchObject({ keystrokes: 4, errors: 1, durationMs: 3000, ppm: 80, typed: 'asxf', finished: true });
  expect(m.marks).toEqual(['ok', 'ok', 'error', 'ok']);
});

test('ignora las pulsaciones después del límite', () => {
  const m = measureExam('asdf', log, { allowBackspace: false, limitMs: 2000 });
  expect(m.keystrokes).toBe(3);
  expect(m.finished).toBe(false);
});

test('sin borrar, Backspace no hace nada', () => {
  const m = measureExam('asdf', [['a', 0], ['x', 500], ['Backspace', 900], ['d', 1500]], { allowBackspace: false, limitMs: 60000 });
  expect(m.typed).toBe('axd');
  expect(m.keystrokes).toBe(3);
});

test('con borrar permitido, el carácter borrado cuenta como pulsación', () => {
  const m = measureExam('asdf', [['a', 0], ['x', 500], ['Backspace', 900], ['s', 1500]], { allowBackspace: true, limitMs: 60000 });
  expect(m.typed).toBe('as');
  expect(m.keystrokes).toBe(3);
});

test('validateLog rechaza tiempos que retroceden, claves largas y no arrays', () => {
  expect(validateLog([['a', 0], ['s', 10]])).toEqual([['a', 0], ['s', 10]]);
  expect(validateLog([['a', 100], ['s', 10]])).toBeNull();
  expect(validateLog([['Shift', 0]])).toBeNull();
  expect(validateLog([['a', -1]])).toBeNull();
  expect(validateLog([['a', 1.5]])).toBeNull();
  expect(validateLog('a')).toBeNull();
  expect(validateLog([['a']])).toBeNull();
  expect(validateLog(Array.from({ length: 50001 }, (_, i) => ['a', i]))).toBeNull();
  expect(validateLog([['Enter', 0], ['Backspace', 1], ['ñ', 2]])).not.toBeNull();
});

test('sin pulsaciones: 0 PPM', () => {
  expect(measureExam('asdf', [], { allowBackspace: false, limitMs: 60000 })).toMatchObject({ keystrokes: 0, ppm: 0, durationMs: 0, typed: '' });
});
