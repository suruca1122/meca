import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { defaultConfig } from '@shared/grade';
import type { Exam, StudentExamRow } from '../../src/data/exams';
import type { EvaluationConfig } from '../../src/data/grading';
import type { Group } from '../../src/data/groups';
import type { PracticeResult } from '../../src/data/practice';
import GroupOverview, { type OverviewData } from '../../src/teacher/GroupOverview';
import { formatDuration } from '../../src/lib/format';

const NOW = Date.parse('2027-02-12T11:00:00Z');
const day = (n: number) => new Date(NOW - n * 86_400_000).toISOString();
const group = { id: 'g1', level: 'medio', number: 1, name: '1º GM Gestión Administrativa', teacherName: 'Carmen', studentCount: 3, createdAt: '2026-09-15T08:00:00Z' } as Group;
const evaluations = [1, 2, 3].map((n) => ({
  id: `e${n}`, groupId: 'g1', ordinal: n, name: `${n}ª evaluación`,
  startsOn: ['2026-09-15', '2027-01-08', '2027-04-05'][n - 1], endsOn: ['2026-12-20', '2027-03-20', '2027-06-20'][n - 1],
  config: defaultConfig('medio', n), method: 'mean', customized: false,
})) as EvaluationConfig[];
const st = (id: string, fullName: string, lastSeenAt: string | null) => ({ id, fullName, username: id, active: true, lastSeenAt });
const students = [st('lucia', 'Lucía García', day(0.1)), st('marcos', 'Marcos Ruiz', day(3)), st('oscar', 'Óscar Benítez', null)];
let n = 0;
const res = (studentId: string, createdAt: string, ppm: number, extra: Partial<PracticeResult> = {}): PracticeResult => ({
  id: `r${n++}`, studentId, source: 'lesson', lessonNumber: 1, exerciseNumber: 1, title: 'x', startedAt: createdAt, durationMs: 30 * 60_000,
  keystrokes: 1000, errors: 21, keyErrors: { p: 3, ñ: 7 }, ppm, accuracy: 0.98, createdAt, ...extra,
});
const results = [
  res('lucia', day(1), 138), res('lucia', day(2), 130), res('lucia', day(60), 100),
  res('marcos', day(2), 90), res('marcos', day(20), 98),
];
const exam = { id: 'x1', title: 'Examen 1', evaluationId: 'e2', groupId: 'g1', opensAt: day(5), closesAt: day(4.9), timeLimitS: 180, weight: 0, source: 'lesson', allowBackspace: false, showGrade: false } as Exam;
const row = (s: (typeof students)[number], grade: number | null, status: StudentExamRow['status']): StudentExamRow =>
  ({ student: s, attempt: null, override: null, status, grade, reopened: false });

function setup(data: Partial<OverviewData> = {}, extra: Partial<React.ComponentProps<typeof GroupOverview>> = {}) {
  const load = vi.fn().mockResolvedValue({
    group, evaluations, evaluation: evaluations[1], students, results, unlocks: { lucia: 8, marcos: 6, oscar: 1 }, groupUnlock: 1, goals: [],
    exams: [exam], examRows: { x1: [row(students[0], 6.5, 'submitted'), row(students[1], 4.5, 'submitted'), row(students[2], null, 'absent')] },
    ...data,
  } satisfies OverviewData);
  render(<MemoryRouter><GroupOverview group={group} load={load} now={NOW} onAdd={() => {}} {...extra} /></MemoryRouter>);
  return { load };
}

test('muestra tarjetas y estados del boceto', async () => {
  setup();
  expect(await screen.findByText('3 estudiantes · 2ª evaluación (hasta el 20 de marzo)')).toBeInTheDocument();
  const media = screen.getByRole('group', { name: 'Media del examen' });
  expect(media).toHaveTextContent('5,5');
  expect(media).toHaveTextContent('Examen 1 · 2 presentados');
  expect(screen.getByRole('group', { name: 'Aprobados' })).toHaveTextContent('1 / 2');
  expect(screen.getByRole('group', { name: 'PPM media' })).toHaveTextContent('118');
  expect(screen.getByRole('group', { name: 'Sin practicar 7 días' })).toHaveTextContent('1');
  const lucia = screen.getByRole('row', { name: /Lucía García/ });
  expect(lucia).toHaveTextContent('Últ. conexión: hoy');
  expect(within(lucia).getByText('6,5')).toBeInTheDocument();
  expect(within(lucia).getByText('138')).toBeInTheDocument();
  expect(within(lucia).getByText('2,1 %')).toBeInTheDocument();
  expect(within(lucia).getByText('1 h')).toBeInTheDocument();
  expect(within(lucia).getByText('1 / 20')).toBeInTheDocument();
  expect(within(lucia).getByText('Al día')).toBeInTheDocument();
  expect(within(screen.getByRole('row', { name: /Marcos Ruiz/ })).getByText('Estancado')).toBeInTheDocument();
  expect(within(screen.getByRole('row', { name: /Óscar Benítez/ })).getByText('Falta examen')).toBeInTheDocument();
});

test('alumno sin prácticas muestra guiones', async () => {
  setup({ exams: [], examRows: {} });
  const oscar = await screen.findByRole('row', { name: /Óscar Benítez/ });
  expect(oscar).toHaveTextContent('Últ. conexión: nunca');
  expect(within(oscar).getByText('No practica')).toBeInTheDocument();
  expect(within(oscar).getAllByText('—').length).toBeGreaterThanOrEqual(3);
  expect(oscar).not.toHaveTextContent(/NaN|Infinity|undefined/);
  expect(screen.getByRole('group', { name: 'Media del examen' })).toHaveTextContent('Sin exámenes todavía');
});

test('al pulsar un alumno se abre su ficha lateral', async () => {
  setup();
  await userEvent.click(await screen.findByRole('button', { name: 'Lucía García' }));
  const aside = screen.getByRole('complementary', { name: 'Ficha de Lucía García' });
  expect(within(aside).getByRole('img', { name: /Evolución de 2 prácticas/ })).toBeInTheDocument();
  expect(within(aside).getByText('Aprobado (120 PPM)')).toBeInTheDocument();
  expect(within(aside).getByRole('img', { name: /Teclas que más falla: Ñ \(14\), P \(6\)/ })).toBeInTheDocument();
  expect(within(aside).getByText('Examen 1')).toBeInTheDocument();
  expect(within(aside).getByRole('link', { name: 'Ver todas las prácticas y exámenes →' })).toHaveAttribute('href', '/profesor/alumno/lucia');
  expect(within(aside).getByRole('button', { name: 'Restablecer clave' })).toBeInTheDocument();
});

test('duraciones en horas y minutos', () => {
  expect(formatDuration(0)).toBe('0 min');
  expect(formatDuration(40 * 60_000)).toBe('40 min');
  expect(formatDuration(220 * 60_000)).toBe('3 h 40 min');
  expect(formatDuration(60 * 60_000)).toBe('1 h');
});

test('exportar a Excel: elige la evaluación y descarga notas y práctica', async () => {
  const download = vi.fn();
  const loadExams = vi.fn().mockResolvedValue({ exams: [], examRows: {} });
  setup({}, { download, loadExams });
  await userEvent.click(await screen.findByRole('button', { name: 'Exportar a Excel' }));
  const dialog = screen.getByRole('dialog', { name: 'Exportar a Excel' });
  expect(within(dialog).getByRole('combobox', { name: 'Evaluación' })).toHaveValue('e2');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Descargar' }));
  expect(loadExams).not.toHaveBeenCalled();
  const [name, sheets] = download.mock.calls[0];
  expect(name).toBe('Meca-Rey Medio 1 - 2a evaluacion.xlsx');
  expect(sheets[0].rows[0]).toEqual(['Estudiante', 'Usuario', 'Examen 1', 'Nota final']);
  expect(sheets[0].rows[1]).toEqual(['Lucía García', 'lucia', 6.5, 6.5]);
  expect(sheets[1].rows[1].slice(0, 4)).toEqual(['Lucía García', 'lucia', 1, 138]);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  // Otra evaluación: carga sus exámenes y cuenta la práctica de sus fechas.
  await userEvent.click(screen.getByRole('button', { name: 'Exportar a Excel' }));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Evaluación' }), 'e1');
  await userEvent.click(screen.getByRole('button', { name: 'Descargar' }));
  expect(loadExams).toHaveBeenCalledWith(evaluations[0], students);
  const [name1, sheets1] = download.mock.calls[1];
  expect(name1).toBe('Meca-Rey Medio 1 - 1a evaluacion.xlsx');
  expect(sheets1[1].rows[1].slice(0, 4)).toEqual(['Lucía García', 'lucia', 1, 100]);
});

test('«Abrir bloques al grupo» abre el diálogo con lo que tiene abierto el grupo', async () => {
  setup({ groupUnlock: 3 });
  await userEvent.click(await screen.findByRole('button', { name: 'Abrir bloques al grupo' }));
  expect(screen.getByText(/Ahora el grupo tiene abierto hasta: 3 · /)).toBeInTheDocument();
});

test('la ficha lateral dice el nivel de piloto', async () => {
  setup();
  await userEvent.click(await screen.findByRole('button', { name: 'Lucía García' }));
  expect(screen.getByRole('complementary', { name: 'Ficha de Lucía García' })).toHaveTextContent('Usuario: lucia · Piloto nivel 3');
});

test('el nivel de piloto de la ficha cuenta la XP de los juegos', async () => {
  // 20 días con 100 XP de juegos: 2.000 XP más.
  const games = Array.from({ length: 20 }, (_, i) => ({
    id: `g${i}`, studentId: 'lucia', game: 'rain' as const, score: 10, level: 0, durationS: 1800, accuracy: 0.9,
    createdAt: `2027-01-${String(i + 10).padStart(2, '0')}T10:00:00Z`,
  })).flatMap((g) => [g, { ...g, id: `${g.id}b` }, { ...g, id: `${g.id}c` }, { ...g, id: `${g.id}d` }]);
  setup({ games });
  await userEvent.click(await screen.findByRole('button', { name: 'Lucía García' }));
  expect(screen.getByRole('complementary', { name: 'Ficha de Lucía García' })).toHaveTextContent('Usuario: lucia · Piloto nivel 4');
});

test('las prácticas por debajo del mínimo no cuentan y las anómalas se avisan en rojo', async () => {
  const mashed = res('lucia', day(0.5), 743, { accuracy: 0.1, errors: 900 });
  setup({ results: [...results, mashed] });
  const row = await screen.findByRole('row', { name: /Lucía García/ });
  expect(row.getElementsByTagName('td')[2]).toHaveTextContent('138');
  const tag = within(row).getByText('Revisar prácticas');
  expect(tag).toHaveClass('tag', 'bad');
});

test('con un mínimo del 80 % cuenta una práctica al 85 %', async () => {
  const at85 = res('marcos', day(1), 150, { accuracy: 0.85 });
  setup({ results: [...results, at85], settings: { comparison: 'improvement', showCars: false, minAccuracy: 0.8, lessonMinPpm: 0 } });
  const row = await screen.findByRole('row', { name: /Marcos Ruiz/ });
  expect(row.getElementsByTagName('td')[2]).toHaveTextContent('150');
  expect(within(row).queryByText('Revisar prácticas')).not.toBeInTheDocument();
});

test('la ficha lateral enseña las últimas prácticas, también las que no cuentan', async () => {
  const mashed = res('lucia', day(0.5), 743, { accuracy: 0.1, errors: 900, title: 'Aporreo' });
  setup({ results: [...results, mashed] });
  await userEvent.click(await screen.findByRole('button', { name: 'Lucía García' }));
  const aside = screen.getByRole('complementary', { name: 'Ficha de Lucía García' });
  const table = within(aside).getByRole('table', { name: 'Últimas prácticas' });
  const rows = within(table).getAllByRole('row').slice(1);
  expect(rows).toHaveLength(3); // solo las de la evaluación
  expect(rows[0]).toHaveTextContent('Aporreo');
  expect(rows[0]).toHaveClass('row-bad');
  expect(within(rows[0]).getByText('Revisar')).toHaveClass('tag', 'bad');
  expect(within(rows[0]).getByText('No cuenta')).toBeInTheDocument();
  // La gráfica solo usa las que cuentan.
  expect(within(aside).getByRole('img', { name: /Evolución de 2 prácticas/ })).toBeInTheDocument();
});
