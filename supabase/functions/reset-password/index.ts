import { generatePassword } from '../_shared/accounts.ts';
import { canManage, corsHeaders, FORBIDDEN, getCaller, json, readBody, serviceClient } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = serviceClient();
  const caller = await getCaller(req, db);
  const { userId } = await readBody(req);
  if (!caller || typeof userId !== 'string' || !/^[0-9a-f-]{36}$/i.test(userId) || !(await canManage(db, caller, userId))) return json(403, { error: FORBIDDEN });

  const password = generatePassword();
  const { error } = await db.updateAuthUser(userId, { password });
  if (error) return json(500, { error: 'No se ha podido cambiar la clave' });
  return json(200, { password });
});
