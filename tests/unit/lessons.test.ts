import { normalizeText, untypableChars } from '../../src/practice/chars';
import { allowedChars, LESSONS } from '../../src/practice/lessons';

test('hay 20 lecciones numeradas del 1 al 20, cada una con 3 a 6 ejercicios', () => {
  expect(LESSONS.map((l) => l.number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  for (const l of LESSONS) {
    expect(l.exercises.length, `lección ${l.number}`).toBeGreaterThanOrEqual(3);
    expect(l.exercises.length, `lección ${l.number}`).toBeLessThanOrEqual(6);
  }
});

test('cada ejercicio usa solo las teclas enseñadas hasta su lección', () => {
  for (const l of LESSONS) {
    const ok = allowedChars(l.number);
    l.exercises.forEach((e, i) => {
      for (const c of e.text) expect(ok.has(c), `lección ${l.number}, ejercicio ${i + 1}, carácter ${JSON.stringify(c)}`).toBe(true);
    });
  }
});

test('todos los textos son escribibles, sin espacios dobles ni al final de línea, y no empiezan ni terminan en espacio', () => {
  for (const l of LESSONS) {
    l.exercises.forEach((e, i) => {
      const where = `lección ${l.number}, ejercicio ${i + 1}`;
      expect(untypableChars(e.text), where).toEqual([]);
      expect(normalizeText(e.text), where).toBe(e.text);
      expect(e.text, where).not.toMatch(/ {2}/);
    });
  }
});

test('longitud: de 60 a 250 caracteres hasta la lección 9, de 150 a 1100 desde la 10', () => {
  for (const l of LESSONS) {
    const [min, max] = l.number <= 9 ? [60, 250] : [150, 1100];
    l.exercises.forEach((e, i) => {
      expect(e.text.length, `lección ${l.number}, ejercicio ${i + 1}`).toBeGreaterThanOrEqual(min);
      expect(e.text.length, `lección ${l.number}, ejercicio ${i + 1}`).toBeLessThanOrEqual(max);
    });
  }
});

test('la dificultad de los textos reales crece', () => {
  const avg = (n: number) => LESSONS[n - 1].exercises.reduce((a, e) => a + e.text.length, 0) / LESSONS[n - 1].exercises.length;
  expect(avg(20)).toBeGreaterThan(avg(10));
});
