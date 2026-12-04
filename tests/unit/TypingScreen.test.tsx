import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { defaultConfig } from '@shared/grade';
import TypingScreen from '../../src/practice/TypingScreen';

beforeEach(() => localStorage.clear());

function setup(onFinish = vi.fn()) {
  const r = render(<TypingScreen title="Lección 1" subtitle="Ejercicio 1 de 4" text="sala" gradeConfig={defaultConfig('medio', 1)} onFinish={onFinish} />);
  const area = screen.getByRole('application', { name: 'Zona de escritura' });
  return { ...r, area, onFinish, press: (...keys: string[]) => keys.forEach((key) => fireEvent.keyDown(area, { key })) };
}

const chars = () => [...screen.getByTestId('texto').querySelectorAll('span[data-i]')];

test('colorea aciertos y errores y marca la siguiente letra', () => {
  const { press } = setup();
  press('s', 'e');
  const c = chars();
  expect(c[0]).toHaveClass('ok');
  expect(c[1]).toHaveClass('error');
  expect(c[2]).toHaveClass('next');
  expect(screen.getByText(/1 de 12 sin restar/)).toBeInTheDocument();
});

test('llama a onFinish con las pulsaciones al terminar el texto', () => {
  const { press, onFinish } = setup();
  press('s', 'a', 'l', 'a');
  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(onFinish.mock.calls[0][0]).toMatchObject({ keystrokes: 4, errors: 0, keyErrors: {} });
  expect(typeof onFinish.mock.calls[0][0].startedAt).toBe('string');
});

test('ocultar el teclado se recuerda', () => {
  const { unmount } = setup();
  expect(screen.getByRole('img', { name: /Teclado/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Ocultar teclado' }));
  unmount();
  setup();
  expect(screen.queryByRole('img', { name: /Teclado/ })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Mostrar teclado' })).toBeInTheDocument();
});

test('Ctrl+V no escribe y pegar no hace nada', () => {
  const { area } = setup();
  fireEvent.keyDown(area, { key: 'v', ctrlKey: true });
  expect(chars()[0]).toHaveClass('next');
  expect(fireEvent.paste(area)).toBe(false);
});

test('enseña la siguiente tecla y el dedo', () => {
  setup();
  expect(screen.getByText('Siguiente tecla: s · usa el anular izquierdo')).toBeInTheDocument();
});

test('informa del progreso en cada tecla', () => {
  const onProgress = vi.fn();
  render(<TypingScreen title="L" subtitle="E" text="sala" onFinish={() => {}} onProgress={onProgress} />);
  const area = screen.getByRole('application', { name: 'Zona de escritura' });
  fireEvent.keyDown(area, { key: 's' });
  fireEvent.keyDown(area, { key: 'e' });
  expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ keystrokes: 2, errors: 1, progress: 0.5 }));
});
