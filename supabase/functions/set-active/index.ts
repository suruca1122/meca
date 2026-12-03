import { changeActive } from '../_shared/account-state.ts';
import { corsHeaders, FORBIDDEN, manageStatus, NOT_FOUND, getCaller, json, readBody, serviceClient } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = serviceClient();
  const caller = await getCaller(req, db);
  const { userId, active } = await readBody(req);
  if (!caller || typeof userId !== 'string' || !/^[0-9a-f-]{36}$/i.test(userId) || typeof active !== 'boolean') return json(403, { error: FORBIDDEN });
  if (userId === caller.id) return json(400, { error: 'No puedes darte de baja a ti mismo' });
  const status = await manageStatus(db, caller, userId);
  if (status !== 200) return json(status, { error: status === 404 ? NOT_FOUND : FORBIDDEN });

  // Dar de baja no borra nada: bloquea la entrada y marca la cuenta como inactiva.
  if (!(await changeActive(db, userId, active))) return json(500, { error: 'No se ha podido cambiar el estado de la cuenta' });
  return json(200, { active });
});
