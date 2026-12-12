import { renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import { pollDelay, skewFrom, useServerNow } from '../../src/competition/useServerClock';

test('desfase con el reloj del servidor, corrigiendo la mitad de la ida y vuelta', () => {
  const t = Date.parse('2026-01-01T00:00:00.000Z');
  expect(skewFrom('2026-01-01T00:00:10.000Z', t, t + 200)).toBe(9900);
});

test('cada cuánto se consulta la pantalla', () => {
  expect(pollDelay('countdown', 5000)).toBe(1000);
  expect(pollDelay('ready', 30_000)).toBe(1000);
  expect(pollDelay('racing', null)).toBe(2000);
  expect(pollDelay('ready', null)).toBe(5000);
  expect(pollDelay('none', null)).toBe(5000);
});

test('al cambiar el desfase, la hora del servidor cambia en el mismo render (sin parpadeo)', () => {
  const seen: { skew: number; now: number }[] = [];
  const { rerender } = renderHook(({ skew }) => { const now = useServerNow(skew); seen.push({ skew, now }); }, { initialProps: { skew: 0 } });
  rerender({ skew: 300_000 });
  const first = seen.find((x) => x.skew === 300_000)!;
  expect(Math.abs(first.now - (Date.now() + 300_000))).toBeLessThan(1000);
});
