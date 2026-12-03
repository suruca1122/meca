import { applyKey, createSession, stats, type KeyInput, type TypingState } from '../../src/practice/engine';

let t = 0;
function type(s: TypingState, ...keys: (string | Partial<KeyInput>)[]): TypingState {
  for (const k of keys) s = applyKey(s, typeof k === 'string' ? { key: k, at: (t += 100) } : { key: '', at: (t += 100), ...k });
  return s;
}

test('escribir el texto entero sin fallos lo termina con precisión 1', () => {
  const s = type(createSession('asdf ñlkj'), ...'asdf ñlkj'.split(''));
  expect(s.finished).toBe(true);
  expect(s.keystrokes).toBe(9);
  expect(s.errors).toBe(0);
  expect(stats(s, t).accuracy).toBe(1);
});

test('un fallo cuenta como error del carácter esperado y queda marcado', () => {
  const s = type(createSession('sala'), 's', 'e');
  expect(s.marks).toEqual(['ok', 'error']);
  expect(s.errors).toBe(1);
  expect(s.keyErrors).toEqual({ a: 1 });
});

test('borrar quita el último carácter pero el error sigue contando', () => {
  const s = type(createSession('sala'), 's', 'e', 'Backspace', 'a', 'l', 'a');
  expect(s.typed).toBe('sala');
  expect(s.finished).toBe(true);
  expect(s.errors).toBe(1);
  expect(s.keystrokes).toBe(5);
});

test('sin permiso para borrar, Backspace no hace nada', () => {
  const s = type(createSession('sala', { allowBackspace: false }), 's', 'e', 'Backspace');
  expect(s.typed).toBe('se');
});

test('las teclas muertas, Shift, CapsLock y Tab no cuentan', () => {
  const s0 = createSession('sala');
  const s = type(s0, 'Dead', 'Shift', 'CapsLock', 'Tab');
  expect(s).toEqual(s0);
});

test('una letra con tilde compuesta con tecla muerta es una pulsación correcta', () => {
  const s = type(createSession('á'), 'Dead', 'á');
  expect(s.keystrokes).toBe(1);
  expect(s.errors).toBe(0);
  expect(s.finished).toBe(true);
});

test('AltGr en Windows (ctrl+alt) escribe @ y €', () => {
  const s = type(createSession('@€'), { key: '@', ctrlKey: true, altKey: true }, { key: '€', ctrlKey: true, altKey: true });
  expect(s.finished).toBe(true);
  expect(s.errors).toBe(0);
});

test('los atajos con Ctrl o Cmd no escriben', () => {
  const s0 = createSession('cv');
  expect(type(s0, { key: 'c', ctrlKey: true }, { key: 'v', metaKey: true })).toEqual(s0);
});

test('Intro escribe el salto de línea', () => {
  const s = type(createSession('a\nb'), 'a', 'Enter', 'b');
  expect(s.finished).toBe(true);
  expect(s.errors).toBe(0);
});

test('después de terminar no se aceptan más teclas', () => {
  const s = type(createSession('a'), 'a');
  expect(type(s, 'b')).toEqual(s);
});

test('PPM y tiempo: 10 pulsaciones en 6 segundos son 100 PPM', () => {
  let s = createSession('abcdefghij');
  'abcdefghij'.split('').forEach((k, i) => (s = applyKey(s, { key: k, at: i === 0 ? 0 : (6000 * i) / 9 })));
  expect(s.finished).toBe(true);
  expect(stats(s, 99999).ppm).toBe(100);
  expect(stats(s, 99999).elapsedMs).toBe(6000);
});

test('el reloj empieza con la primera pulsación', () => {
  let s = createSession('ab');
  s = applyKey(s, { key: 'Shift', at: 10 });
  s = applyKey(s, { key: 'a', at: 500 });
  expect(s.firstAt).toBe(500);
  expect(stats(s, 2500).elapsedMs).toBe(2000);
});
