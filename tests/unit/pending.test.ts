import { vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { flushPending, savePractice, type NewPractice } from '../../src/data/practice';

const p: NewPractice = {
  source: 'lesson', lessonNumber: 1, exerciseNumber: 1, title: 'Dedos en su sitio', startedAt: '2026-12-04T10:00:00Z',
  durationMs: 60000, keystrokes: 100, errors: 2, keyErrors: { a: 2 },
};

function client(results: { error: { message: string; code?: string } | null }[]) {
  const insert = vi.fn(async () => results.shift() ?? { error: null });
  return { db: { from: () => ({ insert }) } as unknown as SupabaseClient, insert };
}

beforeEach(() => localStorage.clear());

test('sin conexión el resultado queda pendiente', async () => {
  const { db } = client([{ error: { message: 'TypeError: Failed to fetch' } }]);
  expect(await savePractice(p, db)).toBe('pending');
  expect(JSON.parse(localStorage.getItem('meca.pending')!)).toHaveLength(1);
});

test('flushPending envía y vacía la cola cuando vuelve la conexión', async () => {
  localStorage.setItem('meca.pending', JSON.stringify([p, p]));
  const { db, insert } = client([]);
  expect(await flushPending(db)).toBe(2);
  expect(insert).toHaveBeenCalledTimes(2);
  expect(JSON.parse(localStorage.getItem('meca.pending') ?? '[]')).toEqual([]);
});

test('un rechazo de la base de datos se descarta y no bloquea la cola', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  localStorage.setItem('meca.pending', JSON.stringify([p, p]));
  const { db } = client([{ error: { message: 'violates check constraint', code: '23514' } }, { error: null }]);
  expect(await flushPending(db)).toBe(1);
  expect(JSON.parse(localStorage.getItem('meca.pending') ?? '[]')).toEqual([]);
});
