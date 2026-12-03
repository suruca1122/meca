import { Navigate } from 'react-router';
import AccountUnavailable from './AccountUnavailable';
import { homeFor, useAuth } from './AuthProvider';

export default function Home() {
  const { session, profile, loading } = useAuth();
  if (loading) return <p className="loading">Cargando…</p>;
  if (!session) return <Navigate to="/entrar" replace />;
  if (!profile) return <AccountUnavailable reason="missing" />;
  if (!profile.active) return <AccountUnavailable reason="inactive" />;
  return <Navigate to={homeFor(profile.role)} replace />;
}
