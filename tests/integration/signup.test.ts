import { createClient } from '@supabase/supabase-js';
import { expect, test } from 'vitest';
import { localEnv } from './env';

test('nadie puede registrarse por su cuenta', async () => {
  const { API_URL, ANON_KEY } = localEnv();
  const anon = createClient(API_URL, ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await anon.auth.signUp({ email: 'okupa@usuarios.mecarey.invalid', password: 'clave-segura-123' });
  expect(data.user).toBeNull();
  expect(error).not.toBeNull();
});
