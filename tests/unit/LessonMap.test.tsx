import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { LESSONS } from '../../src/practice/lessons';
import { lessonProgress } from '../../src/practice/progress';
import LessonMap from '../../src/student/LessonMap';

const passed1 = LESSONS[0].exercises.map((_, i) => ({ source: 'lesson' as const, lessonNumber: 1, exerciseNumber: i + 1, accuracy: 1 }));

function setup() {
  render(<MemoryRouter><LessonMap statuses={lessonProgress(passed1, 1)} /></MemoryRouter>);
}

test('muestra el estado de cada lección con texto, no solo color', () => {
  setup();
  expect(screen.getAllByText(/Superada/)).toHaveLength(1);
  expect(screen.getAllByText(/Abierta/)).toHaveLength(1);
  expect(screen.getAllByText(/Cerrada/)).toHaveLength(18);
});

test('las lecciones cerradas no son enlaces', () => {
  setup();
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(2);
  expect(links[1]).toHaveAttribute('href', '/alumno/leccion/2/1');
  expect(links[1]).toHaveTextContent('Fila guía completa');
});

test('si una lección abierta se resiste, el mapa muestra sus consejos', () => {
  const rule = { minAccuracy: 0.9, minPpm: () => 80 };
  const fails = Array.from({ length: 5 }, (_, i) => ({
    source: 'lesson' as const, lessonNumber: 2, exerciseNumber: 1 + (i % 2), accuracy: 0.95, ppm: 40, createdAt: '2027-01-10T10:00:00Z', keyErrors: { g: 2 },
  }));
  const results = [...passed1.map((p) => ({ ...p, ppm: 90, createdAt: '2027-01-10T10:00:00Z' })), ...fails];
  render(<MemoryRouter><LessonMap statuses={lessonProgress(results, 1, rule)} results={results} rule={rule} canReinforce={false} /></MemoryRouter>);
  const box = screen.getByRole('region', { name: 'Consejos para esta lección' });
  expect(box).toHaveTextContent('Lección 2');
  expect(screen.queryByRole('link', { name: 'Practicar mis teclas difíciles' })).not.toBeInTheDocument();
});
