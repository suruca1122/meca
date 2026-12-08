import { render, screen } from '@testing-library/react';
import GroupHeader from '../../src/teacher/GroupHeader';
import type { Group } from '../../src/data/groups';

const g: Group = { id: 'g1', schoolYearId: 'y', level: 'medio', number: 1, name: '1º GM Gestión Administrativa', teacherId: 't', teacherName: 'Carmen Navarro', createdAt: '2026-09-15T08:00:00Z', studentCount: 24 };

test('cabecera con código, nivel, profesor y fecha de creación', () => {
  render(<GroupHeader group={g} />);
  expect(screen.getByText('Grupo Medio 1 · Grado Medio · Profesor/a: Carmen Navarro · creado el 15/09/2026')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: '1º GM Gestión Administrativa' })).toBeInTheDocument();
  expect(screen.getByText('24 estudiantes')).toBeInTheDocument();
});

test('sin el número de alumnos cuando el panel ya lo muestra', () => {
  render(<GroupHeader group={g} showCount={false} />);
  expect(screen.queryByText('24 estudiantes')).not.toBeInTheDocument();
});
