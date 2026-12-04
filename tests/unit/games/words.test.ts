import { gameLetters, gameWords, officeDocs, openChars, phrase } from '../../../src/games/words';
import { seededRandom } from '../../../src/practice/reinforcement';
import { openUpTo } from './fixtures';

test('con solo la fila guía hay 20 palabras o más, todas con sus letras', () => {
  const words = gameWords(openChars(openUpTo(1)));
  expect(words.length).toBeGreaterThanOrEqual(20);
  for (const w of words) expect(w).toMatch(/^[asdfjklñ]+$/);
  expect(words).toContain('sala');
  expect(words).toContain('falda');
});

test('las tildes solo aparecen con su lección abierta', () => {
  expect(gameWords(openChars(openUpTo(5))).some((w) => /[áéíóú]/.test(w))).toBe(false);
  expect(gameWords(openChars(openUpTo(6)))).toContain('día');
});

test('las palabras no llevan mayúsculas aunque la lección 5 esté abierta', () => {
  expect(gameWords(openChars(openUpTo(9))).every((w) => w === w.toLowerCase())).toBe(true);
});

test('letras sueltas sin espacio ni salto de línea', () => {
  const letters = gameLetters(openChars(openUpTo(1)));
  expect(letters.sort()).toEqual([...'adfjklsñ'].sort());
});

test('documentos de oficina: con la 8 sin símbolos, con la 9 con euros', () => {
  expect(officeDocs(openChars(openUpTo(7)))).toEqual([]);
  const with8 = officeDocs(openChars(openUpTo(8)));
  expect(with8.length).toBeGreaterThan(5);
  expect(with8.some((d) => d.includes('€'))).toBe(false);
  expect(officeDocs(openChars(openUpTo(9))).some((d) => d.includes('€'))).toBe(true);
});

test('frase de unas 120 pulsaciones con las palabras dadas', () => {
  const p = phrase(['sala', 'falda', 'las'], seededRandom(3), 120);
  expect(p.length).toBeGreaterThanOrEqual(100);
  expect(p.length).toBeLessThanOrEqual(140);
  for (const w of p.split(' ')) expect(['sala', 'falda', 'las']).toContain(w);
});
