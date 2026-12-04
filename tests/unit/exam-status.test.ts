import { defaultConfig } from '@shared/grade';
import { examStatus, myExamStatus, studentExamRow, type Attempt, type Exam } from '../../src/data/exams';

const now = Date.parse('2027-02-12T10:30:00Z');
const exam = { id: 'e', opensAt: '2027-02-12T10:00:00Z', closesAt: '2027-02-12T11:00:00Z', showGrade: false } as Exam;
const attempt = (o: Partial<Attempt> = {}): Attempt => ({
  id: 'a', examId: 'e', studentId: 's', startedAt: '2027-02-12T10:05:00Z', deadline: '2027-02-12T10:08:00Z', submittedAt: null,
  keystrokes: 300, errors: 9, durationMs: 124138, ppm: 145, typed: '', leftWindow: [], voidedAt: null, ...o,
});

test('entregado: con fecha de entrega, o con la hora límite pasada aunque no llegara la entrega', () => {
  expect(examStatus(attempt({ submittedAt: '2027-02-12T10:07:00Z' }), exam, now)).toBe('submitted');
  expect(examStatus(attempt(), exam, now)).toBe('submitted');
});

test('haciéndolo: intento antes de la hora límite', () => {
  expect(examStatus(attempt({ deadline: '2027-02-12T10:40:00Z' }), exam, now)).toBe('in_progress');
});

test('sin intento: pendiente si la franja no ha cerrado, no presentado si ya cerró', () => {
  expect(examStatus(null, exam, now)).toBe('pending');
  expect(examStatus(null, exam, Date.parse('2027-02-12T12:00:00Z'))).toBe('absent');
});

test('la nota se calcula con la tabla actual y la nota a mano manda sobre la calculada', () => {
  const cfg = defaultConfig('medio', 2);
  const student = { id: 's', fullName: 'Ana', username: 'ana', active: true };
  const computed = studentExamRow(student, exam, [attempt()], [], [], cfg, now);
  expect(computed).toMatchObject({ status: 'submitted', grade: 5.67, override: null });
  const manual = studentExamRow(student, exam, [attempt()], [
    { studentId: 's', grade: 4, reason: 'Primero', createdAt: '2027-02-12T12:00:00Z' },
    { studentId: 's', grade: 7.5, reason: 'Revisado', createdAt: '2027-02-13T12:00:00Z' },
  ], [], cfg, now);
  expect(manual).toMatchObject({ grade: 7.5, override: { grade: 7.5, reason: 'Revisado' } });
  const absent = studentExamRow(student, exam, [], [], [], cfg, Date.parse('2027-02-13T00:00:00Z'));
  expect(absent).toMatchObject({ status: 'absent', grade: null });
});

test('un intento anulado con reapertura sin usar deja al alumno pendiente', () => {
  const cfg = defaultConfig('medio', 2);
  const student = { id: 's', fullName: 'Ana', username: 'ana', active: true };
  const row = studentExamRow(student, exam, [attempt({ voidedAt: '2027-02-12T11:00:00Z' })], [], [{ studentId: 's', usedAt: null }], cfg,
    Date.parse('2027-02-13T00:00:00Z'));
  expect(row).toMatchObject({ status: 'pending', reopened: true, attempt: null });
});

test('estado para el alumno: próximo, disponible, entregado, no presentado y reabierto', () => {
  const early = Date.parse('2027-02-12T09:00:00Z');
  const late = Date.parse('2027-02-12T12:00:00Z');
  expect(myExamStatus(exam, [], false, early)).toBe('upcoming');
  expect(myExamStatus(exam, [], false, now)).toBe('available');
  expect(myExamStatus(exam, [{ deadline: '2027-02-12T10:40:00Z', submittedAt: null, voided: false }], false, now)).toBe('in_progress');
  expect(myExamStatus(exam, [{ deadline: '2027-02-12T10:08:00Z', submittedAt: null, voided: false }], false, now)).toBe('submitted');
  expect(myExamStatus(exam, [], false, late)).toBe('absent');
  expect(myExamStatus(exam, [{ deadline: '2027-02-12T10:08:00Z', submittedAt: '2027-02-12T10:07:00Z', voided: false }], true, late)).toBe('available');
});
