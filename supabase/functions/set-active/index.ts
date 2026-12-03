import { canManage, corsHeaders, FORBIDDEN, getCaller, json, readBody, serviceClient } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = serviceClient();
  const caller = await getCaller(req, db);
  const { userId, active } = await readBody(req);
  if (!caller || typeof userId !== 'string' || !/^[0-9a-f-]{36}$/i.test(userId) || typeof active !== 'boolean') return json(403, { error: FORBIDDEN });
  if (userId === caller.id) return json(400, { error: 'No puedes darte de baja a ti mismo' });
  if (!(await canManage(db, caller, userId))) return json(403, { error: FORBIDDEN });

  // Dar de baja no borra nada: bloquea la entrada y marca la cuenta como inactiva.
  const { error } = await db.updateAuthUser(userId, { ban_duration: active ? 'none' : '876000h' });
  if (error) return json(500, { error: 'No se ha podido cambiar el estado de la cuenta' });
  await db.update('profiles', `id=eq.${userId}`, { active });
  return json(200, { active });
});
