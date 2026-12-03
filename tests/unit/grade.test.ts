import { DEFAULT_MIN_PPM, defaultConfig, formatGrade, gradeExercise, type GradeConfig } from '@shared/grade';

// Tabla con el 6 en 100 PPM y el 7 en 110 PPM, como en el ejemplo de la responsable.
const cfg: GradeConfig = {
  minPpm: [50, 60, 70, 80, 90, 100, 110, 120, 130, 140],
  allowedErrors: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3],
  penalty: 0.5,
};

test('ejemplo de la responsable: 104 PPM entre 100 (6) y 110 (7) da 6,4 por pulsaciones', () => {
  expect(gradeExercise(104, 0, cfg).ppmGrade).toBe(6.4);
});

test('ejemplo de la responsable con errores: 9 errores, el 6 admite 7, resta 0,5 → 5,4', () => {
  expect(gradeExercise(104, 9, cfg)).toEqual({ grade: 5.4, ppmGrade: 6.4, step: 6, allowed: 7, excess: 2 });
});

test('ejemplo completo de la spec: Medio 2ª, 145 PPM y 9 errores → 5,67', () => {
  const r = gradeExercise(145, 9, defaultConfig('medio', 2));
  expect(r.ppmGrade).toBe(6.67);
  expect(r.grade).toBe(5.67);
});

test('por debajo del 1 la nota es 1 y se permiten los errores del 1', () => {
  const r = gradeExercise(10, 12, defaultConfig('basica', 1));
  expect(r.grade).toBe(1);
  expect(r.allowed).toBe(12);
});

test('desde el escalón del 10 la nota es 10 y se permiten los del 10', () => {
  expect(gradeExercise(150, 3, defaultConfig('basica', 1)).grade).toBe(10);
  expect(gradeExercise(150, 5, defaultConfig('basica', 1)).grade).toBe(9);
});

test('la nota nunca baja de 1', () => {
  expect(gradeExercise(45, 40, defaultConfig('medio', 1)).grade).toBe(1);
});

test('las tablas por defecto son progresivas', () => {
  const levels = ['basica', 'medio', 'superior'] as const;
  for (const l of levels) {
    for (const row of DEFAULT_MIN_PPM[l]) {
      for (let i = 1; i < 10; i++) expect(row[i]).toBeGreaterThan(row[i - 1]);
    }
    for (let e = 1; e < 3; e++) {
      for (let i = 0; i < 10; i++) expect(DEFAULT_MIN_PPM[l][e][i]).toBeGreaterThan(DEFAULT_MIN_PPM[l][e - 1][i]);
    }
  }
  for (let e = 0; e < 3; e++) {
    for (let i = 0; i < 10; i++) {
      expect(DEFAULT_MIN_PPM.medio[e][i]).toBeGreaterThan(DEFAULT_MIN_PPM.basica[e][i]);
      expect(DEFAULT_MIN_PPM.superior[e][i]).toBeGreaterThan(DEFAULT_MIN_PPM.medio[e][i]);
    }
  }
});

test('formatGrade usa coma y quita ceros', () => {
  expect(formatGrade(6.4)).toBe('6,4');
  expect(formatGrade(5.67)).toBe('5,67');
  expect(formatGrade(10)).toBe('10');
  expect(formatGrade(7.5)).toBe('7,5');
});
