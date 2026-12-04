import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { defaultConfig } from '@shared/grade';
import { madridToIso } from '../../src/lib/madrid';
import { LESSONS } from '../../src/practice/lessons';
import ExamDialog from '../../src/teacher/ExamDialog';

const evaluation = { id: 'e1', groupId: 'g1', ordinal: 1, name: '1ª evaluación', startsOn: null, endsOn: null, config: defaultConfig('medio', 1), method: 'mean' as const, customized: false };

function setup(method: 'mean' | 'weighted' = 'mean') {
  const create = vi.fn().mockResolvedValue({ id: 'x' });
  render(<ExamDialog evaluation={evaluation} method={method} texts={[]} create={create} onClose={() => {}} onCreated={() => {}} />);
  return create;
}

async function fillWindow(from: string, to: string) {
  await userEvent.type(screen.getByLabelText('Título'), 'Examen 1');
  fireEvent.change(screen.getByLabelText('Día'), { target: { value: '2027-02-12' } });
  fireEvent.change(screen.getByLabelText('Desde'), { target: { value: from } });
  fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: to } });
}

test('crea un examen con un ejercicio de lección y la franja en hora de Madrid', async () => {
  const create = setup();
  await fillWindow('10:00', '11:00');
  expect(screen.queryByLabelText('Peso (%)')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Crear examen' }));
  expect(create).toHaveBeenCalledWith({
    evaluationId: 'e1', title: 'Examen 1', source: 'lesson', lessonNumber: 1, exerciseNumber: 1, customTextId: undefined,
    timeLimitS: 180, opensAt: madridToIso('2027-02-12', '10:00'), closesAt: madridToIso('2027-02-12', '11:00'),
    weight: 0, allowBackspace: false, showGrade: false, body: LESSONS[0].exercises[0].text,
  });
});

test('con media ponderada pide el peso', async () => {
  const create = setup('weighted');
  await fillWindow('10:00', '11:00');
  await userEvent.type(screen.getByLabelText('Peso (%)'), '30');
  await userEvent.click(screen.getByLabelText('Los alumnos ven su nota'));
  await userEvent.click(screen.getByRole('button', { name: 'Crear examen' }));
  expect(create.mock.calls[0][0]).toMatchObject({ weight: 30, showGrade: true });
});

test('no deja cerrar antes de abrir', async () => {
  const create = setup();
  await fillWindow('11:00', '10:00');
  expect(screen.getByText('La hora de cierre debe ser posterior a la de apertura')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Crear examen' })).toBeDisabled();
  expect(create).not.toHaveBeenCalled();
});
