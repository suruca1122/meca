import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import type { GradeConfig } from '@shared/grade';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useAuth } from '../auth/AuthProvider';
import { listEvaluations } from '../data/grading';
import { getGroup, type Group } from '../data/groups';
import { listStudents, type Person } from '../data/people';
import { listResultsOfStudents, type PracticeResult } from '../data/practice';
import { cardState, liveAlerts, mergeStatus, normalizeClock, type CardState } from '../live/alerts';
import { openLiveChannel } from '../live/channel';
import type { LiveStatus } from '../live/types';
import { toSpanishError } from '../lib/errors';
import { groupCode } from '../lib/format';
import { madridToIso, todayInMadrid } from '../lib/madrid';
import { supabase } from '../lib/supabase';
import { currentConfig } from '../practice/estimate';
import { getGroupSettings, type GroupSettings } from '../data/motivation';
import { counts, DEFAULT_MIN_ACCURACY } from '../practice/quality';
import AppShell from '../ui/AppShell';
import LiveCard from './LiveCard';
import LiveSheet from './LiveSheet';
import { isLiveStatus, isToday, todayExercises } from './liveView';

export type LiveData = {
  group: Group; students: Person[]; config: GradeConfig; results: PracticeResult[];
  /** Ajustes del grupo (precisión mínima). Sin ellos, los de por defecto. */
  settings?: GroupSettings;
};
export type WatchConn = { onStatus: (cb: (s: LiveStatus) => void) => void; close: () => void };

const REFRESH_SAVED_MS = 60_000;

export async function loadLive(groupId: string): Promise<LiveData | null> {
  const group = await getGroup(groupId);
  if (!group) return null;
  const [students, evaluations, settings] = await Promise.all([listStudents(groupId), listEvaluations(groupId), getGroupSettings(groupId)]);
  const results = await listResultsOfStudents(students.map((s) => s.id));
  return { group, students, config: currentConfig(evaluations, todayInMadrid()), results, settings };
}

/** Se une al canal del grupo y se anuncia como «watcher»: los alumnos empiezan a enviar su estado. */
export function openWatch(groupId: string, userId: string, db: SupabaseClient = supabase): WatchConn {
  let cb: (s: LiveStatus) => void = () => {};
  const ch = openLiveChannel(db, groupId, userId);
  ch.on('broadcast', { event: 'status' }, ({ payload }) => { if (isLiveStatus(payload)) cb(payload); });
  void db.realtime.setAuth().then(() => ch.subscribe((st) => { if (st === 'SUBSCRIBED') void ch.track({ role: 'watcher' }); }));
  return { onStatus: (f) => { cb = f; }, close: () => { void db.removeChannel(ch); } };
}

type Filter = 'all' | 'attention' | 'offline';

/** «En clase ahora» (boceto 4): qué hace cada alumno del grupo y cómo le va en la sesión de hoy. */
export default function LivePage({ load = loadLive, open = openWatch, refreshSaved = (ids: string[], since: string) => listResultsOfStudents(ids, supabase, since) }: {
  load?: (groupId: string) => Promise<LiveData | null>;
  open?: (groupId: string, userId: string) => WatchConn;
  refreshSaved?: (ids: string[], since: string) => Promise<PracticeResult[]>;
}) {
  const { groupId = '' } = useParams();
  const [search] = useSearchParams();
  const { profile } = useAuth();
  const [data, setData] = useState<LiveData | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<Record<string, LiveStatus>>({});
  const [lastMsg, setLastMsg] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [filter, setFilter] = useState<Filter>('all');
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => { load(groupId).then(setData, (e) => setError(toSpanishError(e))); }, [groupId, load]);

  // Solo cambia si cambian los alumnos (no al refrescar las prácticas), para no reabrir el canal.
  const idKey = data ? data.students.map((s) => s.id).join(',') : null;
  const ids = useMemo(() => new Set(idKey ? idKey.split(',') : []), [idKey]);
  const uid = profile?.id;

  useEffect(() => {
    if (idKey === null || !uid) return;
    const conn = open(groupId, uid);
    conn.onStatus((s) => {
      const at = Date.now();
      setStatuses((prev) => mergeStatus(prev, normalizeClock(s, at), ids));
      if (ids.has(s.studentId)) setLastMsg(at);
    });
    return () => conn.close();
  }, [idKey, uid, groupId, open, ids]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Las prácticas guardadas hoy se vuelven a leer cada minuto (teclas falladas, ejercicios de quien no está conectado).
  useEffect(() => {
    if (!data || data.students.length === 0) return;
    const t = setInterval(() => {
      const since = madridToIso(todayInMadrid(), '00:00');
      refreshSaved(data.students.map((s) => s.id), since).then((fresh) => {
        setData((d) => d && { ...d, results: [...fresh, ...d.results.filter((r) => r.createdAt < since)] });
      }, () => {});
    }, REFRESH_SAVED_MS);
    return () => clearInterval(t);
  }, [data?.group.id, data?.students.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const view = useMemo(() => {
    if (!data) return null;
    const today = todayInMadrid();
    const min = data.settings?.minAccuracy ?? DEFAULT_MIN_ACCURACY;
    return data.students.map((student) => {
      const mine = data.results.filter((r) => r.studentId === student.id);
      const savedToday = mine.filter((r) => isToday(r.createdAt, today));
      // La mejor marca solo cuenta las prácticas que llegan a la precisión mínima.
      const before = mine.filter((r) => !isToday(r.createdAt, today) && counts(r, min));
      const best = before.length ? Math.max(...before.map((r) => r.ppm)) : null;
      const status = statuses[student.id] ?? null;
      const state: CardState = cardState(status, now);
      const exercises = todayExercises(state === 'offline' ? null : status, savedToday, min);
      const alerts = status && state !== 'offline' ? liveAlerts({ ...status, exercisesToday: exercises }, { now, bestPpm: best, passAccuracy: min }) : [];
      return { student, status, state, best, savedToday, exercises, alerts };
    });
  }, [data, statuses, now]);

  const como = search.get('como');
  const back = `/profesor/${groupId}${como ? `?como=${como}` : ''}`;

  if (data === undefined || !view) {
    return <AppShell>{error ? <p role="alert" className="error">{error}</p> : <p className="loading">Cargando…</p>}</AppShell>;
  }
  if (data === null) return <AppShell><div className="card"><p>Ese grupo no existe o no es tuyo.</p></div></AppShell>;

  const online = view.filter((v) => v.state !== 'offline');
  const typing = view.filter((v) => v.state === 'typing');
  const paused = view.filter((v) => v.state === 'paused');
  const games = view.filter((v) => v.state === 'game');
  const ppms = view.filter((v) => (v.state === 'typing' || v.state === 'exam') && v.status?.ppm != null && v.status.keystrokes > 0).map((v) => v.status!.ppm!);
  const ppmMean = ppms.length ? Math.round(ppms.reduce((a, b) => a + b, 0) / ppms.length) : null;
  const needs = view.filter((v) => v.alerts.some((a) => a.tone !== 'good'));
  const shown = filter === 'attention' ? needs : filter === 'offline' ? view.filter((v) => v.state === 'offline') : view;
  const allAlerts = view.flatMap((v) => v.alerts.map((a) => ({ ...a, who: v.student.fullName })));
  const sel = view.find((v) => v.student.id === openId);
  const ago = lastMsg === null ? null : Math.max(0, Math.round((now - lastMsg) / 1000));

  return (
    <AppShell>
      <div className="stack" style={{ gap: 20 }}>
        <p><Link to={back}>← Alumnos y progreso</Link></p>
        <div className="section-head">
          <div>
            <h1>En clase ahora</h1>
            <p className="muted">{`${groupCode(data.group.level, data.group.number)} · ${data.group.name}`}</p>
          </div>
          <p className="live-badge" aria-live="off">
            <span className="live-dot" aria-hidden="true" />
            {ago === null ? 'EN VIVO · esperando a los alumnos' : `EN VIVO · actualizado hace ${ago} s`}
          </p>
        </div>
        <div className="row" role="group" aria-label="Filtro" style={{ gap: 8 }}>
          {([['all', 'Todos'], ['attention', 'Necesitan atención'], ['offline', 'Sin conectar']] as [Filter, string][]).map(([f, label]) => (
            <button key={f} type="button" className={`btn${filter === f ? ' btn-primary' : ''}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>{label}</button>
          ))}
        </div>
        <div className="kpis">
          {([
            ['Conectados', `${online.length} / ${view.length}`],
            ['Escribiendo ahora', String(typing.length)],
            ['En minijuego', String(games.length)],
            ['En pausa', String(paused.length)],
            ['PPM media ahora', ppmMean === null ? '—' : String(ppmMean)],
          ] as [string, string][]).map(([label, value]) => (
            <div key={label} className="card" role="group" aria-label={label}>
              <div className="kpi-label">{label}</div>
              <div className="kpi-value">{value}</div>
            </div>
          ))}
        </div>
        <div className="card live-alerts-strip">
          <strong>Avisos:</strong>{' '}
          {allAlerts.length === 0 ? <span className="muted">ninguno ahora mismo.</span> : allAlerts.map((a, i) => (
            <span key={`${a.who}-${a.text}`} className={a.tone === 'good' ? 'ok' : a.tone === 'bad' ? 'error alert-bad' : 'error'}>{`${i ? ' · ' : ''}${a.who}: ${a.text}`}</span>
          ))}
        </div>
        {shown.length === 0 ? <p className="muted">Ningún alumno en este filtro.</p> : (
          <div className="live-grid">
            {shown.map((v) => (
              <LiveCard key={v.student.id} student={v.student} status={v.status} state={v.state} now={now} best={v.best}
                config={data.config} exercises={v.exercises} alerts={v.alerts} onOpen={() => setOpenId(v.student.id)} />
            ))}
          </div>
        )}
      </div>
      {sel && (
        <LiveSheet student={sel.student} status={sel.status} online={sel.state !== 'offline'} now={now} best={sel.best}
          exercises={sel.exercises} savedToday={sel.savedToday} onClose={() => setOpenId(null)} />
      )}
    </AppShell>
  );
}
