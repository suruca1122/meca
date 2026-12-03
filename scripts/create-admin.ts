// Alta del primer administrador (o de otro más) al instalar Meca-Rey.
// Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/create-admin.ts <usuario> "<Nombre Apellidos>"
import { createClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'node:url';
import {
  generatePassword,
  isValidUsername,
  normalizeUsername,
  usernameToEmail,
  USERNAME_RULE_TEXT,
} from '../supabase/functions/_shared/accounts.ts';

export async function createAdmin(
  url: string,
  serviceKey: string,
  rawUsername: string,
  fullName: string,
): Promise<{ userId: string; username: string; password: string }> {
  const username = normalizeUsername(rawUsername);
  if (!isValidUsername(username)) throw new Error(USERNAME_RULE_TEXT);
  if (!fullName.trim()) throw new Error('Escribe el nombre y los apellidos');
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const password = generatePassword(10);
  const { data, error } = await db.auth.admin.createUser({ email: usernameToEmail(username), password, email_confirm: true });
  if (error || !data.user) throw new Error(error?.message ?? 'No se ha podido crear la cuenta');
  const { error: pErr } = await db.from('profiles').insert({ id: data.user.id, role: 'admin', username, full_name: fullName.trim() });
  if (pErr) {
    await db.auth.admin.deleteUser(data.user.id);
    throw new Error(pErr.message);
  }
  return { userId: data.user.id, username, password };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [username, fullName] = process.argv.slice(2);
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!username || !fullName || !url || !key) {
    console.error('Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/create-admin.ts <usuario> "<Nombre Apellidos>"');
    process.exit(1);
  }
  createAdmin(url, key, username, fullName)
    .then((r) => console.log(`Administrador creado.\nUsuario: ${r.username}\nClave: ${r.password}\nApúntala ahora: no se volverá a mostrar.`))
    .catch((e) => {
      console.error(`No se ha podido crear el administrador: ${e.message}`);
      process.exit(1);
    });
}
