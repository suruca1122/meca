import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import StudentHome from '../../src/student/StudentHome';
import { WithAuth, profile } from './auth-test-utils';
import { pr } from './motivation/fixtures';
import { studentCtx } from './studentCtx';
import type { StudentContext } from '../../src/student/context';

function setup(ctx: StudentContext) {
  render(
    <MemoryRouter>
      <WithAuth value={{ session: {} as never, profile: profile('student', { fullName: 'Lucía García López' }) }}>
        <StudentHome load={() => Promise.resolve(ctx)} today="2027-02-12" />
      </WithAuth>
    </MemoryRouter>,
  );
}

test('alumno sin prácticas: ficha, carrera y tarjetas vacías sin fallar', async () => {
  setup(studentCtx());
  expect(await screen.findByText('PILOTO · NIVEL 1')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '¡Hola, Lucía!' })).toBeInTheDocument();
  expect(screen.getByText('0 / 500 XP')).toBeInTheDocument();
  expect(screen.getByText('Siguiente: color verde en el nivel 2 · te faltan 500 XP')).toBeInTheDocument();
  expect(screen.getByText('0 días')).toBeInTheDocument();
  expect(screen.getByText('Haz tu primera práctica para salir a la pista.')).toBeInTheDocument();
  expect(screen.getByText('Tu profesor/a todavía no ha puesto objetivos.')).toBeInTheDocument();
  expect(screen.getByText('0 de 37 conseguidos')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Personalizar avatar' })).toHaveAttribute('href', '/alumno/avatar');
});

test('con prácticas y un objetivo con trofeo', async () => {
  const results = [pr('2027-02-11T10:00:00Z', { ppm: 138, errors: 4, accuracy: 0.96 }), pr('2027-02-12T09:00:00Z', { ppm: 120, accuracy: 0.96 })];
  setup(studentCtx({
    results,
    goals: [{ id: 'g', groupId: 'g1', title: 'Llegar a 150 PPM', kind: 'ppm', target: 150, startsOn: '2027-02-01', dueOn: '2027-03-01', rewardKind: 'trophy', rewardValue: 'Velocista' }],
  }));
  expect(await screen.findByText('2 días')).toBeInTheDocument();
  const pilot = screen.getByRole('region', { name: '¡Hola, Lucía!' });
  expect(within(pilot).getByText('138')).toBeInTheDocument();
  expect(within(pilot).getByText('96%')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Vas por el 6,2 · ¡ya has pasado el 5!' })).toBeInTheDocument();
  expect(screen.getByText('138 / 150 PPM')).toBeInTheDocument();
  expect(screen.getByText('Premio: Trofeo «Velocista»')).toBeInTheDocument();
  expect(screen.getByText('5 de 38 conseguidos')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Ranking de mejora' })).toBeInTheDocument();
});

test('sin comparación no hay ranking', async () => {
  setup(studentCtx({ settings: { comparison: 'none', showCars: false, minAccuracy: 0.9, lessonMinPpm: 0 } }));
  await screen.findByText('PILOTO · NIVEL 1');
  expect(screen.queryByRole('heading', { name: /Ranking/ })).not.toBeInTheDocument();
});
