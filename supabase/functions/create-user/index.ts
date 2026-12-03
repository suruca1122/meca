import {
  generatePassword,
  isValidUsername,
  normalizeUsername,
  usernameToEmail,
  USERNAME_RULE_TEXT,
} from '../_shared/accounts.ts';
import { undoCreate } from '../_shared/account-state.ts';
import { activeYearId, corsHeaders, FORBIDDEN, getCaller, json, readBody, serviceClient } from '../_shared/auth.ts';

const UUID = /^[0-9a-f-]{36}$/i;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = serviceClient();
  const caller = await getCaller(req, db);
  if (!caller || !caller.active) return json(403, { error: FORBIDDEN });

  const body = await readBody(req);
  const role = body.role;
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const username = normalizeUsername(typeof body.username === 'string' ? body.username : '');
  const given = typeof body.password === 'string' && body.password !== '' ? body.password : null;
  const groupId = typeof body.groupId === 'string' ? body.groupId : null;

  if (role !== 'teacher' && role !== 'student') return json(400, { error: 'Tipo de cuenta no válido' });
  if (role === 'teacher' && caller.role !== 'admin') return json(403, { error: FORBIDDEN });
  if (role === 'student') {
    if (!groupId) return json(400, { error: 'Falta el grupo del alumno' });
    if (!UUID.test(groupId)) return json(400, { error: 'El grupo no existe' });
    const group = await db.selectOne<{ teacher_id: string; school_year_id: string }>('groups', `select=teacher_id,school_year_id&id=eq.${groupId}`);
    if (!group) return json(400, { error: 'El grupo no existe' });
    if (caller.role !== 'admin' && group.teacher_id !== caller.id) return json(403, { error: FORBIDDEN });
    if (group.school_year_id !== (await activeYearId(db))) return json(400, { error: 'El grupo no es del curso actual' });
  }
  if (fullName.length < 1 || fullName.length > 120) return json(400, { error: 'Escribe el nombre y los apellidos' });
  if (!isValidUsername(username)) return json(400, { error: USERNAME_RULE_TEXT });
  if (given !== null && given.length < 8) return json(400, { error: 'La clave debe tener al menos 8 caracteres' });

  const existing = await db.selectOne('profiles', `select=id&username=eq.${encodeURIComponent(username)}`);
  if (existing) return json(409, { error: 'Ese usuario ya existe' });

  const password = given ?? generatePassword();
  const { data: created, error } = await db.createAuthUser(usernameToEmail(username), password);
  if (error || !created) {
    if (/already/i.test(error?.message ?? '')) return json(409, { error: 'Ese usuario ya existe' });
    return json(500, { error: 'No se ha podido crear la cuenta' });
  }
  const userId = created.id;

  // Si falla un paso posterior se deshace el alta (la cuenta no llegó a existir).
  const { error: pErr } = await db.insert('profiles', { id: userId, role, username, full_name: fullName });
  if (pErr) {
    await undoCreate(db, userId, { profile: false });
    return json(pErr.code === '23505' ? 409 : 500, { error: pErr.code === '23505' ? 'Ese usuario ya existe' : 'No se ha podido crear la cuenta' });
  }
  if (role === 'student') {
    const { error: eErr } = await db.insert('enrollments', { student_id: userId, group_id: groupId });
    if (eErr) {
      await undoCreate(db, userId, { profile: true });
      return eErr.code === '23505'
        ? json(409, { error: 'Este alumno ya está en un grupo este curso' })
        : json(500, { error: 'No se ha podido crear la cuenta' });
    }
  }
  return json(200, { userId, username, password });
});
