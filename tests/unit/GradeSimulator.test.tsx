import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { defaultConfig } from '@shared/grade';
import GradeSimulator from '../../src/teacher/GradeSimulator';

async function simulate(ppm: string, errors: string) {
  render(<GradeSimulator config={defaultConfig('medio', 2)} />);
  await userEvent.clear(screen.getByLabelText('PPM'));
  await userEvent.type(screen.getByLabelText('PPM'), ppm);
  await userEvent.clear(screen.getByLabelText('Errores'));
  await userEvent.type(screen.getByLabelText('Errores'), errors);
}

test('145 PPM y 9 errores con la 2ª de Grado Medio dan 5,67', async () => {
  await simulate('145', '9');
  expect(screen.getByText('6,67')).toBeInTheDocument();
  expect(screen.getByText('Errores de más (9 − 7 permitidos = 2 × 0,5)')).toBeInTheDocument();
  expect(screen.getByTestId('nota-final')).toHaveTextContent('5,67');
});

test('muestra si aprobaría', async () => {
  await simulate('145', '9');
  expect(screen.getByText('Con este resultado, el alumno aprobaría el examen.')).toBeInTheDocument();
  await userEvent.clear(screen.getByLabelText('PPM'));
  await userEvent.type(screen.getByLabelText('PPM'), '80');
  expect(screen.getByText('Con este resultado, el alumno no aprobaría el examen.')).toBeInTheDocument();
});
