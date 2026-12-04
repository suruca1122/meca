import { render, screen, within } from '@testing-library/react';
import RankingCard from '../../src/student/RankingCard';
import type { BoardRow } from '../../src/data/motivation';

const row = (shortName: string, rankingValue: number | null, isMe = false): BoardRow => ({ studentId: shortName, shortName, isMe, rankingValue, results: null });
const board = [row('Marcos R.', 14), row('Iker P.', 31), row('Lucía G.', 26, true), row('Aitana S.', 19), row('Nerea V.', 9), row('Óscar B.', 2), row('Sara M.', null)];

test('ranking de mejora: ordenado, con «(tú)» y la explicación', () => {
  render(<RankingCard comparison="improvement" board={board} />);
  expect(screen.getByRole('heading', { name: 'Ranking de mejora' })).toBeInTheDocument();
  expect(screen.getByText('Esta semana')).toBeInTheDocument();
  const items = screen.getAllByRole('listitem');
  expect(items).toHaveLength(5);
  expect(items[0]).toHaveTextContent('1Iker P.+31 PPM');
  expect(items[1]).toHaveTextContent('2Lucía G. (tú)+26 PPM');
  expect(items[1]).toHaveClass('me');
  expect(screen.getByText('Se ordena por cuánto has mejorado tus PPM, no por quién es más rápido.')).toBeInTheDocument();
});

test('si el alumno no está entre los 5 primeros, aparece al final con su puesto', () => {
  render(<RankingCard comparison="ppm" board={[...board.filter((r) => !r.isMe), row('Lucía G.', 1, true)]} />);
  expect(screen.getByRole('heading', { name: 'Ranking de PPM' })).toBeInTheDocument();
  expect(screen.getByText('Esta evaluación')).toBeInTheDocument();
  const items = screen.getAllByRole('listitem');
  expect(items).toHaveLength(6);
  expect(within(items[5]).getByText('Lucía G. (tú)')).toBeInTheDocument();
  expect(items[5]).toHaveTextContent('6Lucía G. (tú)1 PPM');
});

test('sin datos todavía', () => {
  render(<RankingCard comparison="improvement" board={[row('Lucía G.', null, true)]} />);
  expect(screen.getByText('Todavía no hay mejoras esta semana. ¡Practica para estrenar el ranking!')).toBeInTheDocument();
});
