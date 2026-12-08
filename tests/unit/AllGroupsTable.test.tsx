import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import AllGroupsTable from '../../src/admin/AllGroupsTable';
import type { Group } from '../../src/data/groups';

const groups: Group[] = [
  { id: 'g-m1', schoolYearId: 'y', level: 'medio', number: 1, name: '1º GM Gestión Administrativa', teacherId: 't1', teacherName: 'Carmen Navarro', createdAt: '2026-09-15T08:00:00Z', studentCount: 24 },
  { id: 'g-b1', schoolYearId: 'y', level: 'basica', number: 1, name: 'FP Básica Servicios Administrativos', teacherId: 't1', teacherName: 'Carmen Navarro', createdAt: '2026-09-15T09:00:00Z', studentCount: 14 },
];

test('muestra todos los grupos con número, profesor y fecha de creación', () => {
  render(<AllGroupsTable yearName="2026-27" groups={groups} onChangeTeacher={() => {}} />);
  for (const h of ['Grupo', 'Nombre', 'Docente', 'Estudiantes', 'Fecha de creación']) {
    expect(screen.getByRole('columnheader', { name: h })).toBeInTheDocument();
  }
  const rows = screen.getAllByRole('row').slice(1);
  expect(rows[0]).toHaveTextContent('Básica 1');
  expect(rows[1]).toHaveTextContent('Medio 1');
  expect(rows[1]).toHaveTextContent('15/09/2026');
  expect(rows[1]).toHaveTextContent('24');
  expect(screen.getByText('Todos los grupos · curso 2026-27')).toBeInTheDocument();
});

test('cambiar profesor avisa con el id del grupo', async () => {
  const onChangeTeacher = vi.fn();
  render(<AllGroupsTable yearName="2026-27" groups={groups} onChangeTeacher={onChangeTeacher} />);
  const row = screen.getAllByRole('row').find((r) => r.textContent?.includes('Medio 1'))!;
  await userEvent.click(within(row).getByRole('button', { name: 'Cambiar docente' }));
  expect(onChangeTeacher).toHaveBeenCalledWith('g-m1');
});
