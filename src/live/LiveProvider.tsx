import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';
import { openLiveChannel } from './channel';
import { liveSession, type LiveSession } from './session';
import type { LiveActivity, LiveStatus } from './types';

const SEND_EVERY_MS = 10_000;

/** Conexión del alumno al canal de su grupo. */
export type LiveConn = { send: (s: LiveStatus) => void; onWatchers: (cb: (n: number) => void) => void; close: () => void };

/** Abre el canal del grupo del alumno, se anuncia en la presencia y cuenta quién está mirando (profesor o administrador). */
export function openStudentLive(userId: string, db: SupabaseClient = supabase): LiveConn {
  let ch: RealtimeChannel | null = null;
  let closed = false;
  let watchers: (n: number) => void = () => {};
  void (async () => {
    const { data } = await db.from('enrollments').select('group_id').eq('student_id', userId)
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!data || closed) return;
    await db.realtime.setAuth();
    const channel = openLiveChannel(db, data.group_id, userId);
    ch = channel;
    channel.on('presence', { event: 'sync' }, () => {
      const people = Object.values(channel.presenceState<{ role?: string }>()).flat();
      watchers(people.filter((p) => p.role === 'watcher').length);
    });
    channel.subscribe((status) => { if (status === 'SUBSCRIBED') void channel.track({ role: 'student' }); });
  })().catch(() => {}); // sin canal no pasa nada: el alumno sigue practicando
  return {
    send: (s) => { void ch?.send({ type: 'broadcast', event: 'status', payload: s }); },
    onWatchers: (cb) => { watchers = cb; },
    close: () => {
      closed = true;
      if (ch) void db.removeChannel(ch);
    },
  };
}

const LiveContext = createContext<LiveSession>(liveSession);

/**
 * Para las rutas del alumno: mientras haya alguien mirando «En clase ahora», envía su estado
 * cada 10 s y en cuanto cambia de actividad o termina un ejercicio. Si nadie mira, no envía nada.
 */
export function LiveProvider({ children, open = openStudentLive, session = liveSession }: {
  children: ReactNode; open?: (userId: string) => LiveConn; session?: LiveSession;
}) {
  const { profile } = useAuth();
  const uid = profile?.role === 'student' ? profile.id : null;
  const conn = useRef<LiveConn | null>(null);
  const [watchers, setWatchers] = useState(0);

  useEffect(() => {
    if (!uid) return;
    const c = open(uid);
    conn.current = c;
    c.onWatchers(setWatchers);
    return () => {
      c.close();
      conn.current = null;
      setWatchers(0);
    };
  }, [uid, open]);

  useEffect(() => {
    if (!uid || watchers === 0) return;
    const send = () => conn.current?.send(session.snapshot(uid));
    send();
    const t = setInterval(send, SEND_EVERY_MS);
    const off = session.subscribe(send);
    return () => { clearInterval(t); off(); };
  }, [uid, watchers, session]);

  return <LiveContext.Provider value={session}>{children}</LiveContext.Provider>;
}

export function useLive(): LiveSession {
  return useContext(LiveContext);
}

/** Cada página del alumno dice qué está haciendo. */
export function useLiveActivity(a: LiveActivity): void {
  const s = useLive();
  const key = JSON.stringify(a);
  useEffect(() => { s.setActivity(JSON.parse(key) as LiveActivity); }, [s, key]);
}
