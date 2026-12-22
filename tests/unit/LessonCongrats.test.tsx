import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { LESSONS } from '../../src/practice/lessons';
import LessonCongrats from '../../src/student/LessonCongrats';

const res = (lesson: number, ppm: number, accuracy: number) =>
  ({ source: 'lesson' as const, lessonNumber: lesson, exerciseNumber: 1, ppm, accuracy, createdAt: '2027-01-10T10:00:00Z' });
const rule = { minAccuracy: 0.9, minPpm: () => 80 };

test('felicita, resume la lección y lleva a la siguiente', () => {
  render(<MemoryRouter><LessonCongrats lesson={3} rule={rule} results={[res(3, 92.4, 0.96), res(3, 85, 0.94), res(3, 130, 0.5), res(2, 200, 1)]} /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: '¡Enhorabuena!' })).toBeInTheDocument();
  expect(screen.getByText(`Has superado la lección 3: ${LESSONS[2].title}.`)).toBeInTheDocument();
  expect(screen.getByText('Tu mejor marca: 92 PPM')).toBeInTheDocument();
  expect(screen.getByText('Precisión media: 95 %')).toBeInTheDocument();
  expect(screen.getByText(`En la siguiente lección: ${LESSONS[3].title} — ${LESSONS[3].description}`)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Empezar la lección 4' })).toHaveAttribute('href', '/alumno/leccion/4/1');
});

test('en la última lección, dice que se han terminado todas', () => {
  render(<MemoryRouter><LessonCongrats lesson={20} rule={rule} results={[res(20, 150, 0.97)]} /></MemoryRouter>);
  expect(screen.getByText('Has terminado todas las lecciones.')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Empezar la lección/ })).not.toBeInTheDocument();
});
