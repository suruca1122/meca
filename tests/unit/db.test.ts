import { afterEach, expect, test, vi } from 'vitest';
import { Db } from '@shared/db';

afterEach(() => vi.unstubAllGlobals());

test('un error del servidor que no es JSON se devuelve como error, sin romper la función', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>502 Bad Gateway</html>', { status: 502, statusText: 'Bad Gateway' })));
  const r = await new Db('http://x', 'k').select('profiles', 'select=id');
  expect(r).toEqual({ data: null, error: { code: undefined, message: 'Bad Gateway' } });
});

test('una respuesta correcta se devuelve como datos', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('[{"id":"a"}]', { status: 200 })));
  expect(await new Db('http://x', 'k').select('profiles', 'select=id')).toEqual({ data: [{ id: 'a' }], error: null });
});
