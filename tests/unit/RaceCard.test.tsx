import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { defaultConfig } from '@shared/grade';
import RaceCard, { raceHeadline } from '../../src/student/RaceCard';
import { pr } from './motivation/fixtures';

const cfg = defaultConfig('medio', 2);

test('frase de la carrera', () => {
  expect(raceHeadline(6.2)).toBe('Vas por el 6,2 · ¡ya has pasado el 5!');
  expect(raceHeadline(3.8)).toBe('Vas por el 3,8 · te faltan 1,2 para el 5');
  expect(raceHeadline(10)).toBe('Vas por el 10 · ¡has llegado a la meta!');
});

function setup(props: Partial<React.ComponentProps<typeof RaceCard>> = {}) {
  render(
    <MemoryRouter>
      <RaceCard evaluationName="2ª evaluación" race={{ grade: 6.2, best: pr('2027-02-01T10:00:00Z', { ppm: 138, errors: 4 }) }}
        config={cfg} avatar={null} board={[]} showCars={false} next="/alumno/leccion/8/1" nextLabel="Seguir practicando · Lección 8" {...props} />
    </MemoryRouter>,
  );
}

test('posición, explicación y compañeros si el profesor lo permite', () => {
  setup({
    showCars: true,
    board: [
      { studentId: 'me', shortName: 'Lucía G.', isMe: true, rankingValue: null, results: [[138, 4]] },
      { studentId: 'i', shortName: 'Iker P.', isMe: false, rankingValue: null, results: [[150, 6]] },
      { studentId: 'a', shortName: 'Aitana S.', isMe: false, rankingValue: null, results: [] },
    ],
  });
  expect(screen.getByText('LA CARRERA · 2ª EVALUACIÓN')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Vas por el 6,2 · ¡ya has pasado el 5!' })).toBeInTheDocument();
  expect(screen.getByText(/Tu posición se calcula/)).toHaveTextContent('Tu posición se calcula con tu mejor práctica: 138 PPM · 4 errores (el 6 admite 7 sin restar). Los exámenes son los que cuentan para la nota.');
  expect(screen.getByRole('img', { name: /Tú: 6,2/ })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Iker P.: 7' })).toBeInTheDocument();
  expect(screen.queryByRole('img', { name: /Aitana/ })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Seguir practicando · Lección 8' })).toHaveAttribute('href', '/alumno/leccion/8/1');
});

test('sin compañeros si el profesor no lo permite, y sin prácticas', () => {
  setup({ race: null, showCars: false, board: [{ studentId: 'i', shortName: 'Iker P.', isMe: false, rankingValue: 3, results: null }] });
  expect(screen.getByText('Haz tu primera práctica para salir a la pista.')).toBeInTheDocument();
  expect(screen.queryByRole('img', { name: /Iker/ })).not.toBeInTheDocument();
});
