import { render, screen } from '@testing-library/react';
import PpmChart from '../../src/teacher/PpmChart';

test('PpmChart resume los datos en su etiqueta', () => {
  render(<PpmChart target={120} points={[
    { label: '01/02', ppm: 98, errors: 9 }, { label: '05/02', ppm: 131, errors: 4 }, { label: '09/02', ppm: 144, errors: 2 },
  ]} />);
  expect(screen.getByRole('img', { name: 'Evolución de 3 prácticas: PPM de 98 a 144, errores de 2 a 9' })).toBeInTheDocument();
  expect(screen.getByText('Aprobado (120 PPM)')).toBeInTheDocument();
  // tabla para lectores de pantalla y para quien no distingue colores
  expect(screen.getByRole('cell', { name: '131' })).toBeInTheDocument();
});

test('PpmChart sin prácticas lo dice con texto', () => {
  render(<PpmChart points={[]} />);
  expect(screen.getByText('Todavía no hay prácticas.')).toBeInTheDocument();
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});
