import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import { useExamClock } from '../../src/practice/useExamClock';

afterEach(() => vi.useRealTimers());

test('corrige el desfase con el reloj del servidor', () => {
  vi.useFakeTimers();
  const server = Date.parse('2027-02-12T09:00:00Z');
  vi.setSystemTime(server + 60_000); // el navegador va 60 s adelantado
  const { result } = renderHook(() => useExamClock(new Date(server + 180_000).toISOString(), new Date(server).toISOString()));
  expect(result.current).toBe(180);
  act(() => { vi.advanceTimersByTime(30_000); });
  expect(result.current).toBe(150);
  act(() => { vi.advanceTimersByTime(600_000); });
  expect(result.current).toBe(0);
});
