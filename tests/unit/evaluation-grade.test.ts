import { evaluationGrade, type ExamGrade } from '@shared/grade';

const e = (grade: number | null, weight = 0, opensAt = '2027-01-01T09:00:00Z'): ExamGrade => ({ grade, weight, opensAt });

test('media ignora los no presentados', () => {
  expect(evaluationGrade([e(6), e(null), e(8)], 'mean')).toBe(7);
});

test('mejor nota', () => {
  expect(evaluationGrade([e(5.5), e(7.25)], 'best')).toBe(7.25);
});

test('última es la del examen que abre más tarde, no la del orden de la lista', () => {
  expect(evaluationGrade([e(9, 0, '2027-03-01T09:00:00Z'), e(4, 0, '2027-01-01T09:00:00Z')], 'last')).toBe(9);
});

test('ponderada reparte los pesos en proporción si no suman 100', () => {
  expect(evaluationGrade([e(4, 30), e(8, 30)], 'weighted')).toBe(6);
  expect(evaluationGrade([e(4, 30), e(8, 70)], 'weighted')).toBe(6.8);
});

test('ponderada con todos los pesos a 0 hace la media', () => {
  expect(evaluationGrade([e(4, 0), e(8, 0)], 'weighted')).toBe(6);
});

test('todos no presentados → null', () => {
  expect(evaluationGrade([e(null), e(null)], 'mean')).toBeNull();
  expect(evaluationGrade([], 'best')).toBeNull();
});
