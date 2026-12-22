// Administración, o el docente que creó la competición, da (o anula) la salida de una ronda: el servidor fija la hora, 10 s después, con su propio reloj.
import { corsHeaders, FORBIDDEN, getCaller, json, readBody, serviceClient } from '../_shared/auth.ts';
import { MAX_RIDERS, MIN_RIDERS, START_DELAY_MS } from '../_shared/competition.ts';
import { ROUND_COLS, type RoundRow } from '../_shared/competitions-server.ts';
import { GRACE_MS, UUID } from '../_shared/exams-server.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = serviceClient();
  const caller = await getCaller(req, db);
  const { roundId, action } = await readBody(req);
  if (!caller || !caller.active || (caller.role !== 'admin' && caller.role !== 'teacher') || typeof roundId !== 'string' || !UUID.test(roundId)
    || (action !== 'start' && action !== 'cancel')) {
    return json(403, { error: FORBIDDEN });
  }
  const round = await db.selectOne<RoundRow>('competition_rounds', `select=${ROUND_COLS}&id=eq.${roundId}`);
  if (!round) return json(404, { error: 'Esa ronda no existe' });
  if (caller.role === 'teacher') {
    const comp = await db.selectOne<{ created_by: string | null }>('competitions', `select=created_by&id=eq.${round.competition_id}`);
    if (comp?.created_by !== caller.id) return json(403, { error: FORBIDDEN });
  }
  const now = Date.now();

  if (action === 'cancel') {
    if (!round.starts_at || now >= Date.parse(round.starts_at)) return json(409, { error: 'La salida ya se ha dado' });
    const u = await db.update('competition_rounds', `id=eq.${round.id}&starts_at=gt.${new Date(now).toISOString()}`, { starts_at: null, ends_at: null });
    return u.error ? json(500, { error: 'No se ha podido anular la salida' }) : json(200, {});
  }

  if (round.starts_at) return json(409, { error: 'Esta ronda ya ha empezado' });
  const { data: entries } = await db.select<{ student_id: string }>('competition_entries', `select=student_id&round_id=eq.${round.id}`);
  const riders = entries?.length ?? 0;
  if (riders < MIN_RIDERS || riders > MAX_RIDERS) return json(400, { error: 'Una ronda admite de 2 a 50 participantes' });
  const { data: others } = await db.select<{ ends_at: string }>('competition_rounds',
    `select=ends_at&competition_id=eq.${round.competition_id}&id=neq.${round.id}&starts_at=not.is.null`);
  if ((others ?? []).some((o) => now < Date.parse(o.ends_at) + GRACE_MS)) return json(409, { error: 'Ya hay otra ronda en curso' });

  const startsAt = new Date(now + START_DELAY_MS).toISOString();
  const endsAt = new Date(now + START_DELAY_MS + round.duration_s * 1000).toISOString();
  const u = await db.update('competition_rounds', `id=eq.${round.id}&starts_at=is.null`, { starts_at: startsAt, ends_at: endsAt });
  if (u.error) return json(500, { error: 'No se ha podido dar la salida' });
  return json(200, { startsAt, endsAt, serverNow: new Date(now).toISOString() });
});
