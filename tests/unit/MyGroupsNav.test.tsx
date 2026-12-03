import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import MyGroupsNav from '../../src/teacher/MyGroupsNav';
import type { Group } from '../../src/data/groups';

const base = { schoolYearId: 'y', teacherId: 't', teacherName: 'Carmen Navarro', studentCount: 0 };
const groups: Group[] = [
  { ...base, id: 'g1', level: 'medio', number: 1, name: '1º GM Gestión Administrativa', createdAt: '2026-09-15T08:00:00Z' },
  { ...base, id: 'g2', level: 'basica', number: 1, name: 'FP Básica Servicios Administrativos', createdAt: '2026-09-16T08:00:00Z' },
];

test('lista los grupos con código, nombre y fecha, y marca el activo', () => {
  render(<MemoryRouter><MyGroupsNav groups={groups} activeId="g1" linkSuffix="" onCreate={() => {}} /></MemoryRouter>);
  const active = screen.getByRole('link', { current: 'page' });
  expect(within(active).getByText('Medio 1')).toBeInTheDocument();
  expect(active).toHaveTextContent('1º GM Gestión Administrativa');
  expect(active).toHaveTextContent('Creado el 15/09/2026');
  expect(screen.getByRole('link', { name: /Básica 1/ })).toHaveTextContent('Creado el 16/09/2026');
  expect(screen.getByRole('button', { name: '+ Crear grupo' })).toBeInTheDocument();
});
