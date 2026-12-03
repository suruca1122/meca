import { TYPEABLE } from '../../src/practice/chars';
import { keyFor, ROWS } from '../../src/practice/keyboard';

const allKeys = new Set(ROWS.flat().map((k) => k.key));

test('cada carácter de TYPEABLE tiene tecla y dedo', () => {
  for (const c of TYPEABLE) {
    const k = keyFor(c);
    expect(k.keys.length, JSON.stringify(c)).toBeGreaterThan(0);
    for (const key of k.keys) expect(allKeys.has(key), `${JSON.stringify(c)} → ${key}`).toBe(true);
    expect(k.fingerName).toBeTruthy();
  }
});

test('mayúscula con la Mayús contraria', () => {
  expect(keyFor('A').keys).toEqual(['Mayús derecha', 'a']);
  expect(keyFor('L').keys).toEqual(['Mayús izquierda', 'l']);
  expect(keyFor('A').fingerName).toBe('meñique izquierdo');
});

test('tilde con tecla muerta', () => {
  expect(keyFor('é').keys).toEqual(['´', 'e']);
  expect(keyFor('é').fingerName).toBe('corazón izquierdo');
});

test('AltGr para @ y €', () => {
  expect(keyFor('@').keys).toEqual(['AltGr', '2']);
  expect(keyFor('€').keys).toEqual(['AltGr', '5']);
  expect(keyFor(' ')).toMatchObject({ keys: ['Espacio'], finger: 'pulgar' });
  expect(keyFor('\n').keys).toEqual(['Intro']);
});
