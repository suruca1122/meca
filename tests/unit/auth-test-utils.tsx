import type { ReactNode } from 'react';
import { AuthContext, type AuthState, type Profile } from '../../src/auth/AuthProvider';

export function profile(role: Profile['role'], extra: Partial<Profile> = {}): Profile {
  return { id: 'u1', role, username: 'lgarcia', fullName: 'Lucía García', theme: 'auto', active: true, ...extra };
}

export function WithAuth({ value, children }: { value: Partial<AuthState>; children: ReactNode }) {
  const full: AuthState = {
    session: null,
    profile: null,
    loading: false,
    signIn: async () => {},
    signOut: async () => {},
    ...value,
  };
  return <AuthContext.Provider value={full}>{children}</AuthContext.Provider>;
}
