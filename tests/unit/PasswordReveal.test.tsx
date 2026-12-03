import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import PasswordReveal from '../../src/ui/PasswordReveal';

test('muestra usuario, clave y aviso, y copia los dos', async () => {
  const user = userEvent.setup();
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  render(<PasswordReveal username="lgarcia" password="abcd2345" />);
  expect(screen.getByText('lgarcia')).toBeInTheDocument();
  expect(screen.getByText('abcd2345')).toBeInTheDocument();
  expect(screen.getByText('Apúntala ahora: no se volverá a mostrar.')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Copiar' }));
  expect(writeText).toHaveBeenCalledWith('Usuario: lgarcia\nClave: abcd2345');
});
