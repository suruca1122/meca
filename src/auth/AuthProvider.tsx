import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { normalizeUsername, usernameToEmail, type Role } from '@shared/accounts';
import { touchLastSeen } from '../data/presence';
import { supabase } from '../lib/supabase';
import type { ThemeId } from '../theme/themes';

export type Profile = { id: string; role: Role; username: string; fullName: string; theme: ThemeId; active: boolean };

export type AuthState = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthState | null>(null);

async function loadProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('id, role, username, full_name, theme, active').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data ? { id: data.id, role: data.role, username: data.username, fullName: data.full_name, theme: data.theme, active: data.active } : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      setProfile(data.session ? await loadProfile(data.session.user.id).catch(() => null) : null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (!s) setProfile(null);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Si el administrador da de baja una cuenta con la sesión abierta, se nota al volver a la ventana.
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    const refresh = () => {
      loadProfile(userId).then((p) => setProfile(p)).catch(() => {});
    };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [userId]);

  // Última conexión (apartado 7): al tener sesión y cada 5 minutos mientras siga abierta.
  useEffect(() => {
    if (!userId) return;
    void touchLastSeen();
    const t = setInterval(() => void touchLastSeen(), 5 * 60_000);
    return () => clearInterval(t);
  }, [userId]);

  const signIn = useCallback(async (username: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: usernameToEmail(normalizeUsername(username)), password });
    if (error) throw error;
    setSession(data.session);
    setProfile(await loadProfile(data.user.id));
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  return <AuthContext.Provider value={{ session, profile, loading, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth fuera de AuthProvider');
  return ctx;
}

export function homeFor(role: Role): string {
  return role === 'admin' ? '/admin' : role === 'teacher' ? '/profesor' : '/alumno';
}
