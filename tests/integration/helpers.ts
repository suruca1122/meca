import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { usernameToEmail, normalizeUsername } from '../../supabase/functions/_shared/accounts';
import { createAdmin } from '../../scripts/create-admin';
import { localEnv } from './env';

const opts = { auth: { persistSession: false, autoRefreshToken: false } };

/** Cliente con la clave maestra: solo para preparar las pruebas. */
export function adminClient(): SupabaseClient {
  const { API_URL, SERVICE_ROLE_KEY } = localEnv();
  return createClient(API_URL, SERVICE_ROLE_KEY, opts);
}

export async function signIn(username: string, password: string): Promise<SupabaseClient> {
  const { API_URL, ANON_KEY } = localEnv();
  const client = createClient(API_URL, ANON_KEY, opts);
  const { error } = await client.auth.signInWithPassword({ email: usernameToEmail(normalizeUsername(username)), password });
  if (error) throw error;
  return client;
}

export async function callFn(client: SupabaseClient, name: string, body: unknown): Promise<{ status: number; body: any }> {
  const { API_URL, ANON_KEY } = localEnv();
  const { data } = await client.auth.getSession();
  const res = await fetch(`${API_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${data.session?.access_token}`, apikey: ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

let counter = 0;
/** Crea un administrador nuevo con el script de instalación. */
export async function seedAdmin(): Promise<{ username: string; password: string }> {
  const { API_URL, SERVICE_ROLE_KEY } = localEnv();
  const username = `admin${Date.now() % 100000}${counter++}`;
  const { password } = await createAdmin(API_URL, SERVICE_ROLE_KEY, username, 'Administración Centro');
  return { username, password };
}

/** Crea el curso activo si no existe y devuelve su id. */
export async function ensureYear(): Promise<string> {
  const db = adminClient();
  const { data } = await db.from('school_years').select('id').eq('status', 'active').maybeSingle();
  if (data) return data.id;
  const { data: created, error } = await db.from('school_years').insert({ name: '2026-27' }).select('id').single();
  if (error) throw error;
  return created.id;
}
