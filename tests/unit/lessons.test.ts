import { normalizeText, untypableChars } from '../../src/practice/chars';
import { allowedChars, LESSONS } from '../../src/practice/lessons';
import { LEGACY_EXERCISES } from '../../src/practice/progress';

test('hay 20 lecciones numeradas del 1 al 20, cada una con 8 ejercicios', () => {
  expect(LESSONS.map((l) => l.number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  for (const l of LESSONS) expect(l.exercises.length, `lección ${l.number}`).toBe(8);
});

/** Huella FNV-1a de 32 bits: basta para notar cualquier cambio en un texto. */
function fingerprint(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16);
}

test('los ejercicios de antes siguen igual y en su sitio (el historial y lo superado dependen de ello)', () => {
  const s = LESSONS.map((l) => l.exercises.slice(0, LEGACY_EXERCISES(l.number)).map((e) => `${e.title}\u0000${e.text}`).join('\u0001')).join('\u0002');
  expect(fingerprint(s)).toBe('62b5adde');
});

test('no hay dos ejercicios con el mismo título ni el mismo texto dentro de una lección', () => {
  for (const l of LESSONS) {
    expect(new Set(l.exercises.map((e) => e.title)).size, `lección ${l.number}`).toBe(l.exercises.length);
    expect(new Set(l.exercises.map((e) => e.text)).size, `lección ${l.number}`).toBe(l.exercises.length);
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
