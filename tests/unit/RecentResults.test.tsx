import { render, screen, within } from '@testing-library/react';
import RecentResults from '../../src/student/RecentResults';
import { pr } from './motivation/fixtures';

test('las prácticas que no cuentan lo dicen, y se ven las PPM netas', () => {
  render(<RecentResults minAccuracy={0.9} results={[
    pr('2026-12-02T10:00:00Z', { title: 'Aporreo', ppm: 743, accuracy: 0.1, keystrokes: 1486, errors: 1337, durationMs: 120_000 }),
    pr('2026-12-01T10:00:00Z', { title: 'Bien', ppm: 120, accuracy: 0.98, keystrokes: 240, errors: 5, durationMs: 120_000 }),
  ]} />);
  expect(screen.getByRole('columnheader', { name: 'PPM netas' })).toBeInTheDocument();
  const bad = screen.getByRole('row', { name: /Aporreo/ });
  expect(within(bad).getByText('No cuenta')).toBeInTheDocument();
  const good = screen.getByRole('row', { name: /Bien/ });
  expect(within(good).queryByText('No cuenta')).not.toBeInTheDocument();
  expect(within(good).getByRole('cell', { name: '108' })).toBeInTheDocument();
});
