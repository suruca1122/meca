import { normalizeText, untypableChars } from '../../src/practice/chars';

test('normalizeText arregla lo que se pega desde Word', () => {
  expect(normalizeText('“Hola”\t—dijo…  \r\n\r\n\r\nFin ')).toBe('"Hola" -dijo...\n\nFin');
});

test('untypableChars señala lo que no está en un teclado español', () => {
  expect(untypableChars('Precio: 5 £ o 6 ¥ ✓')).toEqual(['£', '¥', '✓']);
});

test('las vocales con tilde, diéresis y AltGr son escribibles', () => {
  expect(untypableChars('ÁÉÍÓÚÜñÑç@€#')).toEqual([]);
});
