import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import ResultPanel from '../../src/practice/ResultPanel';
import { defaultConfig } from '@shared/grade';

const cfg = defaultConfig('medio', 1);
// 100 pulsaciones en 60 000 / ppm ms → exactamente `ppm` PPM.
const props = (ppm: number) => ({ keystrokes: 100, errors: 0, durationMs: (100 * 60000) / ppm, gradeConfig: cfg, lesson: true, minPpm: 80 });

test('el aviso de velocidad usa la misma cifra que la casilla de PPM', () => {
  render(<ResultPanel {...props(54.6)} />);
  expect(screen.getAllByText('55', { selector: 'dd' }).length).toBeGreaterThan(0);
  expect(screen.getByText(/has hecho 55 PPM y hacen falta 80/)).toBeInTheDocument();
});

test('si al redondear se llega al mínimo, el aviso muestra un decimal', () => {
  render(<ResultPanel {...props(79.6)} />);
  expect(screen.getByText(/has hecho 79,6 PPM y hacen falta 80/)).toBeInTheDocument();
});
