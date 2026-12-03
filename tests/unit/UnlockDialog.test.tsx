import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import UnlockDialog from '../../src/teacher/UnlockDialog';

test('abre hasta la lección elegida', async () => {
  const setUnlock = vi.fn().mockResolvedValue(undefined);
  const onDone = vi.fn();
  render(<UnlockDialog studentId="s1" studentName="Lucía García" current={1} setUnlock={setUnlock} onClose={() => {}} onDone={onDone} />);
  expect(screen.getByText('El alumno podrá practicar esas lecciones. No cuenta como superadas.')).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText('Abrir hasta la lección'), '7');
  await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));
  expect(setUnlock).toHaveBeenCalledWith('s1', 7);
  expect(onDone).toHaveBeenCalled();
});
