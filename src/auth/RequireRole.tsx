import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import type { Role } from '@shared/accounts';
import AccountUnavailable from './AccountUnavailable';
import { homeFor, useAuth } from './AuthProvider';

export default function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { session, profile, loading } = useAuth();
  if (loading) return <p className="loading">Cargando…</p>;
  if (!session) return <Navigate to="/entrar" replace />;
  if (!profile) return <AccountUnavailable reason="missing" />;
  if (!profile.active) return <AccountUnavailable reason="inactive" />;
  if (!roles.includes(profile.role)) return <Navigate to={homeFor(profile.role)} replace />;
  return <>{children}</>;
}
