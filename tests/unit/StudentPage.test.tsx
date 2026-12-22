import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { defaultConfig } from '@shared/grade';
import type { Attempt, Exam, StudentExamRow } from '../../src/data/exams';
import type { EvaluationConfig } from '../../src/data/grading';
import type { Group } from '../../src/data/groups';
import type { PracticeResult } from '../../src/data/practice';
import StudentPage, { type StudentData } from '../../src/teacher/StudentPage';

vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ profile: { id: 't1', role: 'teacher', fullName: 'Carmen', username: 'carmen', theme: 'auto', active: true }, signOut: async () => {} }),
}));

const group = { id: 'g1', level: 'medio', number: 1, name: '1º GM Gestión Administrativa', teacherName: 'Carmen', studentCount: 3, createdAt: '2026-09-15T08:00:00Z' } as Group;
const evaluation = {
  id: 'e2', groupId: 'g1', ordinal: 2, name: '2ª evaluación', startsOn: '2027-01-08', endsOn: '2027-03-20',
  config: defaultConfig('medio', 2), method: 'mean', customized: false,
} as EvaluationConfig;
const student = { id: 'lucia', fullName: 'Lucía García', username: 'lucia', active: true, lastSeenAt: new Date().toISOString() };
const res = (id: string, createdAt: string, extra: Partial<PracticeResult> = {}): PracticeResult => ({
  id, studentId: 'lucia', source: 'lesson', lessonNumber: 3, exerciseNumber: 2, title: 'Lección 3', startedAt: createdAt, durationMs: 5 * 60_000,
  keystrokes: 1000, errors: 20, keyErrors: { ñ: 4 }, ppm: 120, accuracy: 0.98, createdAt, ...extra,
});
const exam = { id: 'x1', title: 'Examen 1', evaluationId: 'e2', groupId: 'g1', opensAt: '2027-02-05T08:00:00Z', closesAt: '2027-02-05T09:00:00Z', timeLimitS: 180, weight: 0, source: 'lesson', allowBackspace: false, showGrade: false } as Exam;
const attempt = { id: 'a1', examId: 'x1', studentId: 'lucia', startedAt: '2027-02-05T08:10:00Z', deadline: '2027-02-05T08:13:00Z', submittedAt: '2027-02-05T08:13:00Z',
  keystrokes: 400, errors: 8, durationMs: 180_000, ppm: 133, typed: 'hola mubdo', leftWindow: [], voidedAt: null } as Attempt;
const row: StudentExamRow = { student, attempt, override: null, status: 'submitted', grade: 6.5, reopened: false };

const data = (over: Partial<StudentData> = {}): StudentData => ({
  student, group, evaluation,
  results: [res('r1', '2027-02-10T10:00:00Z'), res('r2', '2027-02-01T10:00:00Z', { source: 'custom', title: 'Carta comercial', lessonNumber: undefined })],
  exams: [{ exam, row }],
  ...over,
});

function renderPage(load: (id: string) => Promise<StudentData | null>, loadText = async () => 'hola mundo') {
  return render(
    <MemoryRouter initialEntries={['/profesor/alumno/lucia']}>
      <Routes><Route path="/profesor/alumno/:studentId" element={<StudentPage load={load} loadText={loadText} />} /></Routes>
    </MemoryRouter>,
  );
}

test('historial mezcla prácticas y exámenes por fecha', async () => {
  renderPage(async () => data());
  expect(await screen.findByRole('heading', { name: 'Lucía García' })).toBeInTheDocument();
  expect(screen.getByText(/1º GM Gestión Administrativa/)).toBeInTheDocument();
  expect(screen.getByText(/Últ. conexión: hoy/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Restablecer clave' })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /Evolución de 2 prácticas/ })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /Teclas que más falla: Ñ \(8\)/ })).toBeInTheDocument();
  const table = screen.getByRole('table', { name: 'Historial' });
  const rows = within(table).getAllByRole('row').slice(1);
  expect(rows.map((r) => within(r).getAllByRole('cell')[1].textContent)).toEqual(['Práctica', 'Examen', 'Práctica']);
  expect(within(rows[0]).getByText('Lección 3 · ejercicio 2')).toBeInTheDocument();
  expect(within(rows[1]).getByText('Examen 1')).toBeInTheDocument();
  expect(within(rows[1]).getByText('133')).toBeInTheDocument();
  expect(within(rows[1]).getByText('98 %')).toBeInTheDocument();
  expect(within(rows[2]).getByText('Carta comercial')).toBeInTheDocument();
  expect(within(rows[2]).getByText('5 min')).toBeInTheDocument();
});

test('el historial enseña 50 filas y «Ver más» enseña el resto', async () => {
  const many = Array.from({ length: 60 }, (_, i) => res(`m${i}`, new Date(Date.parse('2027-02-10T10:00:00Z') - i * 3_600_000).toISOString()));
  renderPage(async () => data({ results: many, exams: [] }));
  const table = await screen.findByRole('table', { name: 'Historial' });
  expect(within(table).getAllByRole('row')).toHaveLength(51);
  await userEvent.click(screen.getByRole('button', { name: 'Ver más' }));
  expect(within(table).getAllByRole('row')).toHaveLength(61);
  expect(screen.queryByRole('button', { name: 'Ver más' })).not.toBeInTheDocument();
});

test('ver examen corregido', async () => {
  const loadText = vi.fn(async () => 'hola mundo');
  renderPage(async () => data(), loadText);
  const section = await screen.findByRole('region', { name: 'Exámenes corregidos' });
  expect(within(section).getByText('6,5')).toBeInTheDocument();
  await userEvent.click(within(section).getByRole('button', { name: 'Ver examen' }));
  const dialog = await screen.findByRole('dialog', { name: 'Examen 1 · Lucía García' });
  expect(loadText).toHaveBeenCalledWith('x1');
  expect(within(dialog).getByText('Lo que escribió')).toBeInTheDocument();
  expect(within(dialog).getByText('hola mundo')).toBeInTheDocument();
});

test('motivación: partidas y tiempo jugando en la evaluación', async () => {
  const game = (createdAt: string, durationS: number) => ({ id: createdAt, studentId: 'lucia', game: 'rain' as const, score: 50, level: 0, durationS, accuracy: 0.9, createdAt });
  renderPage(async () => data({
    motivation: {
      avatar: null, unlockedUpTo: 1, goals: [],
      games: [game('2027-02-10T10:00:00Z', 60), game('2027-02-11T10:00:00Z', 120), game('2026-11-11T10:00:00Z', 600)],
    },
  }));
  const sec = await screen.findByRole('region', { name: 'Motivación' });
  expect(within(sec).getByText('Partidas: 2 · Tiempo jugando: 3 min')).toBeInTheDocument();
});

test('alumno ajeno muestra aviso', async () => {
  renderPage(async () => null);
  expect(await screen.findByText('Ese estudiante no existe o no es de tus grupos')).toBeInTheDocument();
});

test('motivación: avatar, nivel, trofeos y objetivos cumplidos', async () => {
  renderPage(async () => data({
    motivation: {
      avatar: null, unlockedUpTo: 1,
      goals: [{ id: 'go', groupId: 'g1', title: 'Practicar 5 minutos', kind: 'minutes', target: 5, startsOn: '2027-02-01', dueOn: '2027-02-28', rewardKind: 'xp', rewardValue: '100' }],
    },
  }));
  const sec = await screen.findByRole('region', { name: 'Motivación' });
  expect(within(sec).getByText('Piloto · nivel 1')).toBeInTheDocument();
  expect(within(sec).getByText('250 / 500 XP')).toBeInTheDocument();
  expect(within(sec).getByText('Trofeos: 7 de 37')).toBeInTheDocument();
  expect(within(sec).getByText(/Primera práctica/)).toBeInTheDocument();
  expect(within(sec).getByText('Objetivos cumplidos: Practicar 5 minutos')).toBeInTheDocument();
  expect(within(sec).getByRole('img', { name: /^Avatar:/ })).toBeInTheDocument();
});

test('historial: PPM netas, «No cuenta» y prácticas anómalas en rojo con aviso', async () => {
  const mashed = res('r3', '2027-02-11T10:00:00Z', { ppm: 743, keystrokes: 3700, errors: 3300, accuracy: 0.11 });
  const low = res('r4', '2027-02-09T10:00:00Z', { ppm: 100, keystrokes: 500, errors: 75, accuracy: 0.85 });
  renderPage(async () => data({ results: [mashed, ...data().results, low], exams: [] }));
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('1 práctica anómala en esta evaluación');
  const table = screen.getByRole('table', { name: 'Historial' });
  expect(within(table).getByRole('columnheader', { name: 'PPM netas' })).toBeInTheDocument();
  const rows = within(table).getAllByRole('row').slice(1);
  expect(rows[0]).toHaveClass('row-bad');
  expect(within(rows[0]).getByText('Revisar')).toHaveClass('tag', 'bad');
  expect(within(rows[0]).getByText('No cuenta')).toBeInTheDocument();
  // 1000 pulsaciones, 20 errores, 5 min: (1000 − 100) / 5 = 180 PPM netas.
  expect(within(rows[1]).getAllByRole('cell')[5]).toHaveTextContent('180');
  expect(within(rows[1]).queryByText('No cuenta')).not.toBeInTheDocument();
  expect(rows[1]).not.toHaveClass('row-bad');
  expect(within(rows[2]).getByText('No cuenta')).toBeInTheDocument();
  expect(within(rows[2]).queryByText('Revisar')).not.toBeInTheDocument();
  // La evolución solo cuenta las prácticas válidas.
  expect(screen.getByRole('img', { name: /Evolución de 2 prácticas/ })).toBeInTheDocument();
});

test('con un mínimo del 80 % la práctica al 85 % sí cuenta', async () => {
  const low = res('r4', '2027-02-09T10:00:00Z', { accuracy: 0.85 });
  renderPage(async () => data({ results: [low], exams: [], settings: { comparison: 'improvement', showCars: false, minAccuracy: 0.8, lessonMinPpm: 0 } }));
  const table = await screen.findByRole('table', { name: 'Historial' });
  expect(within(table).queryByText('No cuenta')).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('el historial va justo después de la evolución, antes de motivación y exámenes', async () => {
  renderPage(async () => data());
  const table = await screen.findByRole('table', { name: 'Historial' });
  const exams = screen.getByRole('heading', { name: 'Exámenes corregidos' });
  expect(table.compareDocumentPosition(exams) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
