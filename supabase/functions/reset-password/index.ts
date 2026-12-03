import { generatePassword } from '../_shared/accounts.ts';
import { corsHeaders, FORBIDDEN, manageStatus, NOT_FOUND, getCaller, json, readBody, serviceClient } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = serviceClient();
  const caller = await getCaller(req, db);
  const { userId } = await readBody(req);
  if (!caller || typeof userId !== 'string' || !/^[0-9a-f-]{36}$/i.test(userId)) return json(403, { error: FORBIDDEN });
  const status = await manageStatus(db, caller, userId);
  if (status !== 200) return json(status, { error: status === 404 ? NOT_FOUND : FORBIDDEN });

  const password = generatePassword();
  const { error } = await db.updateAuthUser(userId, { password });
  if (error) return json(500, { error: 'No se ha podido cambiar la clave' });
  return json(200, { password });
});
