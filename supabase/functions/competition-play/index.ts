// El alumnado entra en una ronda y guarda lo escrito cada 2 s. El servidor reaplica el registro de pulsaciones con el
// mismo motor que la web, corta en la hora de fin según su reloj y calcula las PPM netas. Las cifras del navegador no cuentan.
import { corsHeaders, FORBIDDEN, getCaller, json, readBody, serviceClient } from '../_shared/auth.ts';
import { accuracyOf, netPpm, rank } from '../_shared/competition.ts';
import { ENTRY_COLS, type EntryRow, ROUND_COLS, type RoundRow } from '../_shared/competitions-server.ts';
import { measureExam, validateLog } from '../_shared/exam.ts';
import { GRACE_MS, UUID } from '../_shared/exams-server.ts';

/** Margen por la latencia entre el navegador y el servidor. */
const LATENCY_MS = 2000;

function validLeftWindow(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length > 1000) return null;
  return v.every((t) => Number.isInteger(t) && t >= 0) ? (v as number[]) : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = serviceClient();
  const caller = await getCaller(req, db);
  const { roundId, action, keyLog, leftWindow } = await readBody(req);
  if (!caller || !caller.active || caller.role !== 'student' || typeof roundId !== 'string' || !UUID.test(roundId)
    || (action !== 'join' && action !== 'save')) {
    return json(403, { error: FORBIDDEN });
  }
  const round = await db.selectOne<RoundRow>('competition_rounds', `select=${ROUND_COLS}&id=eq.${roundId}`);
  // Pasado el margen, quien no entregó cuenta sobre la duración completa (lo mismo que hace la pantalla).
  if (round?.ends_at && Date.now() > Date.parse(round.ends_at) + GRACE_MS) {
    await db.insert('rpc/competition_close', { comp: round.competition_id });
  }
  const entry = round && await db.selectOne<EntryRow>('competition_entries', `select=${ENTRY_COLS}&round_id=eq.${roundId}&student_id=eq.${caller.id}`);
  if (!round || !entry) return json(403, { error: FORBIDDEN });
  const now = Date.now();
  const stamp = new Date(now).toISOString();
  const durationMs = round.duration_s * 1000;

  if (action === 'join') {
    if (!entry.joined_at) await db.update('competition_entries', `round_id=eq.${round.id}&student_id=eq.${caller.id}`, { joined_at: stamp });
    let position: number | null = null;
    if (round.ends_at && now >= Date.parse(round.ends_at) + GRACE_MS && !entry.disqualified_reason) {
      const { data: all } = await db.select<EntryRow>('competition_entries', `select=${ENTRY_COLS}&round_id=eq.${round.id}`);
      position = rank((all ?? []).map((e) => ({
        studentId: e.student_id, netPpm: e.net_ppm, accuracy: Number(e.accuracy), errors: e.errors, disqualified: !!e.disqualified_reason,
      }))).find((r) => r.studentId === caller.id)?.position ?? null;
    }
    const comp = await db.selectOne<{ name: string }>('competitions', `select=name&id=eq.${round.competition_id}`);
    return json(200, {
      serverNow: stamp, startsAt: round.starts_at, endsAt: round.ends_at, durationS: round.duration_s, name: round.name,
      competitionName: comp?.name ?? '', allowBackspace: round.allow_backspace, text: round.starts_at ? round.body : null,
      keyLog: entry.key_log ?? [], leftWindow: entry.left_window ?? [], submitted: !!entry.submitted_at, position,
      mine: entry.submitted_at ? { netPpm: entry.net_ppm, keystrokes: entry.keystrokes, errors: entry.errors, accuracy: Number(entry.accuracy) } : null,
    });
  }

  if (!round.starts_at || !round.ends_at || now < Date.parse(round.starts_at)) return json(409, { error: 'La ronda aún no ha empezado' });
  if (entry.submitted_at) return json(409, { error: 'Ya está entregada' });
  // Pasado el margen ya no se acepta nada nuevo: se entrega lo último que se guardó a tiempo.
  const late = now > Date.parse(round.ends_at) + GRACE_MS;
  const log = late ? (validateLog(entry.key_log) ?? []) : validateLog(keyLog);
  const left = late ? (validLeftWindow(entry.left_window ?? []) ?? []) : validLeftWindow(leftWindow ?? []);
  if (!log || !left) return json(400, { error: 'El registro de pulsaciones no es válido' });

  const elapsed = now - Date.parse(round.starts_at);
  const m = measureExam(round.body, log, { allowBackspace: round.allow_backspace, limitMs: Math.min(durationMs, elapsed + LATENCY_MS) });
  const submitted = now >= Date.parse(round.ends_at);
  const net = netPpm(m.keystrokes, m.errors, submitted ? durationMs : Math.min(elapsed, durationMs));
  const accuracy = accuracyOf(m.keystrokes, m.errors);
  const upd = await db.update('competition_entries', `round_id=eq.${round.id}&student_id=eq.${caller.id}&submitted_at=is.null`, {
    key_log: log, keystrokes: m.keystrokes, errors: m.errors, net_ppm: net, ppm: m.ppm, accuracy, left_window: left, saved_at: stamp,
    ...(entry.joined_at ? {} : { joined_at: stamp }), ...(submitted ? { submitted_at: stamp } : {}),
  });
  if (upd.error) return json(500, { error: 'No se ha podido guardar' });
  return json(200, { submitted, netPpm: net, accuracy, errors: m.errors, keystrokes: m.keystrokes });
});
