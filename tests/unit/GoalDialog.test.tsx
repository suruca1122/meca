import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import GoalDialog from '../../src/teacher/GoalDialog';

function setup(save = vi.fn().mockImplementation(async (g) => ({ ...g, id: 'new' }))) {
  const onDone = vi.fn();
  render(<GoalDialog groupId="g1" save={save} onClose={() => {}} onDone={onDone} />);
  return { save, onDone };
}

test('crea un objetivo de PPM con trofeo de premio', async () => {
  const { save, onDone } = setup();
  await userEvent.type(screen.getByLabelText('Título'), 'Llegar a 150 PPM');
  await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'ppm');
  await userEvent.clear(screen.getByLabelText('Meta (PPM)'));
  await userEvent.type(screen.getByLabelText('Meta (PPM)'), '150');
  await userEvent.clear(screen.getByLabelText('Desde'));
  await userEvent.type(screen.getByLabelText('Desde'), '2027-02-01');
  await userEvent.clear(screen.getByLabelText('Hasta'));
  await userEvent.type(screen.getByLabelText('Hasta'), '2027-03-01');
  await userEvent.selectOptions(screen.getByLabelText('Premio'), 'trophy');
  await userEvent.type(screen.getByLabelText('Nombre del trofeo'), 'Velocista');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(save).toHaveBeenCalledWith({
    groupId: 'g1', title: 'Llegar a 150 PPM', kind: 'ppm', target: 150, startsOn: '2027-02-01', dueOn: '2027-03-01',
    rewardKind: 'trophy', rewardValue: 'Velocista',
  });
  expect(onDone).toHaveBeenCalled();
});

test('valida fechas, meta y lecciones', async () => {
  const { save } = setup();
  await userEvent.type(screen.getByLabelText('Título'), 'Algo');
  await userEvent.clear(screen.getByLabelText('Desde'));
  await userEvent.type(screen.getByLabelText('Desde'), '2027-03-01');
  await userEvent.clear(screen.getByLabelText('Hasta'));
  await userEvent.type(screen.getByLabelText('Hasta'), '2027-02-01');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(screen.getByRole('alert')).toHaveTextContent('La fecha de fin no puede ser anterior a la de inicio.');
  await userEvent.clear(screen.getByLabelText('Hasta'));
  await userEvent.type(screen.getByLabelText('Hasta'), '2027-03-10');
  await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'lessons');
  await userEvent.clear(screen.getByLabelText('Meta (hasta la lección)'));
  await userEvent.type(screen.getByLabelText('Meta (hasta la lección)'), '25');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(screen.getByRole('alert')).toHaveTextContent('La meta tiene que ser un número entre 1 y 20.');
  expect(save).not.toHaveBeenCalled();
});

test('premio de pieza: solo las piezas de premio', async () => {
  setup();
  await userEvent.selectOptions(screen.getByLabelText('Premio'), 'piece');
  const options = screen.getAllByRole('option', { name: /Estela de fuego|Corona/ });
  expect(options).toHaveLength(2);
});
